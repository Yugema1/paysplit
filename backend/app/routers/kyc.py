import re
import secrets

from sqlalchemy.orm import Session
from fastapi import APIRouter, Depends, HTTPException, status

from app.database import get_db
from app.models import KYCProfile, User
from app.schemas import KYCProfileUpdate, KYCProfileResponse
from app.routers.auth import get_current_user


router = APIRouter(prefix="/api/kyc", tags=["KYC Demo"])


def get_or_create_profile(
    db: Session,
    user: User,
) -> KYCProfile:
    profile = db.query(KYCProfile).filter(
        KYCProfile.user_id == user.id
    ).first()

    if not profile:
        profile = KYCProfile(user_id=user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)

    return profile


def update_overall_status(profile: KYCProfile):
    """
    Calculate overall KYC status using only required verification stages.
    """

    statuses = [
        profile.profile_status,
        profile.identity_status,
    ]

    # Liveness only affects approval when required.
    if profile.liveness_required:
        statuses.append(profile.liveness_status)

    if "Rejected" in statuses:
        profile.overall_status = "Rejected"

    elif "Action required" in statuses:
        profile.overall_status = "Action required"

    elif "Re-verification required" in statuses:
        profile.overall_status = "Re-verification required"

    elif all(value == "Approved" for value in statuses):
        profile.overall_status = "Approved"

    elif "Pending review" in statuses:
        profile.overall_status = "Pending review"

    elif "In progress" in statuses or "Approved" in statuses:
        profile.overall_status = "In progress"

    else:
        profile.overall_status = "Not started"


@router.get(
    "/me",
    response_model=KYCProfileResponse,
)
def get_my_kyc_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = get_or_create_profile(db, current_user)

    update_overall_status(profile)

    db.commit()
    db.refresh(profile)

    return profile


@router.patch(
    "/me",
    response_model=KYCProfileResponse,
)
def update_my_kyc_profile(
    data: KYCProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = get_or_create_profile(db, current_user)

    updates = data.model_dump(exclude_unset=True)

    if "country_code" in updates:
        country = updates["country_code"]

        if country is not None:
            country = country.upper()

            if not re.fullmatch(r"[A-Z]{2}", country):
                raise HTTPException(
                    status_code=400,
                    detail="Country must be a two-letter country code.",
                )

            profile.country_code = country

        else:
            profile.country_code = None

    if "demo_phone_reference" in updates:
        reference = updates["demo_phone_reference"]

        if reference is not None:
            reference = reference.strip().upper()

            if not re.fullmatch(
                r"DEMO-[A-Z0-9-]{3,40}",
                reference,
            ):
                raise HTTPException(
                    status_code=400,
                    detail="Use a fictional reference such as DEMO-USER-001.",
                )

            profile.demo_phone_reference = reference

        else:
            profile.demo_phone_reference = None

    if "identity_method" in updates:
        profile.identity_method = updates["identity_method"]

        # A new identity method requires fresh demo verification.
        profile.identity_status = "Not started"
        profile.liveness_status = "Not started"
        profile.demo_verification_reference = None

    if profile.country_code and profile.demo_phone_reference:
        profile.profile_status = "Approved"
    else:
        profile.profile_status = "In progress"

    # Changes to profile basics invalidate dependent demo checks.
    if (
        "country_code" in updates
        or "demo_phone_reference" in updates
    ):
        profile.identity_status = "Not started"
        profile.liveness_status = "Not started"
        profile.demo_verification_reference = None

    update_overall_status(profile)

    db.commit()
    db.refresh(profile)

    return profile


@router.post(
    "/simulate/identity",
    response_model=KYCProfileResponse,
)
def simulate_identity_verification(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = get_or_create_profile(db, current_user)

    if profile.profile_status != "Approved":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Complete profile basics before identity verification.",
        )

    if not profile.identity_method:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Select an identity method first.",
        )

    # Fictional sandbox outcome. No identity information is collected.
    profile.identity_status = "Approved"

    profile.demo_verification_reference = (
        f"DEMO-KYC-{secrets.token_hex(6).upper()}"
    )

    update_overall_status(profile)

    db.commit()
    db.refresh(profile)

    return profile


@router.post(
    "/simulate/liveness",
    response_model=KYCProfileResponse,
)
def simulate_liveness_verification(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = get_or_create_profile(db, current_user)

    if not profile.liveness_required:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Liveness verification is not required for this demo profile.",
        )

    if profile.identity_status != "Approved":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Complete identity verification first.",
        )

    # Fictional simulation only. No camera or biometric data is used.
    profile.liveness_status = "Approved"

    update_overall_status(profile)

    db.commit()
    db.refresh(profile)

    return profile