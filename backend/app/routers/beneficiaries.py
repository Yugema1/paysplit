from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.encryption import (
    encrypt_account_number,
    decrypt_account_number,
)
from app.models import User, Beneficiary
from app.routers.auth import get_current_user
from app.schemas import (
    BeneficiaryCreate,
    BeneficiaryUpdate,
    BeneficiaryResponse,
)


router = APIRouter(
    prefix="/api/beneficiaries",
    tags=["Beneficiaries"],
)


def format_beneficiary(beneficiary: Beneficiary):
    account_number = decrypt_account_number(
        beneficiary.account_number
    )

    masked_number = (
        "*" * max(0, len(account_number) - 4)
        + account_number[-4:]
    )

    return {
        "id": beneficiary.id,
        "name": beneficiary.name,
        "category": beneficiary.category,
        "bank_name": beneficiary.bank_name,
        "account_name": beneficiary.account_name,
        "account_number_masked": masked_number,
        "narration": beneficiary.narration,
        "created_at": beneficiary.created_at,
    }


@router.post(
    "",
    response_model=BeneficiaryResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_beneficiary(
    beneficiary_data: BeneficiaryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    beneficiary = Beneficiary(
        user_id=current_user.id,
        name=beneficiary_data.name,
        category=beneficiary_data.category,
        bank_name=beneficiary_data.bank_name,
        account_number=encrypt_account_number(
            beneficiary_data.account_number
        ),
        account_name=beneficiary_data.account_name,
        narration=beneficiary_data.narration,
    )

    db.add(beneficiary)

    try:
        db.commit()
        db.refresh(beneficiary)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="Could not create beneficiary.",
        )

    return format_beneficiary(beneficiary)


@router.get("", response_model=list[BeneficiaryResponse])
def get_beneficiaries(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    statement = select(Beneficiary).where(
        Beneficiary.user_id == current_user.id
    )

    beneficiaries = db.scalars(statement).all()

    return [
        format_beneficiary(beneficiary)
        for beneficiary in beneficiaries
    ]


@router.get(
    "/{beneficiary_id}",
    response_model=BeneficiaryResponse,
)
def get_beneficiary(
    beneficiary_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    beneficiary = db.scalar(
        select(Beneficiary).where(
            Beneficiary.id == beneficiary_id,
            Beneficiary.user_id == current_user.id,
        )
    )

    if not beneficiary:
        raise HTTPException(
            status_code=404,
            detail="Beneficiary not found.",
        )

    return format_beneficiary(beneficiary)


@router.patch(
    "/{beneficiary_id}",
    response_model=BeneficiaryResponse,
)
def update_beneficiary(
    beneficiary_id: UUID,
    beneficiary_data: BeneficiaryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    beneficiary = db.scalar(
        select(Beneficiary).where(
            Beneficiary.id == beneficiary_id,
            Beneficiary.user_id == current_user.id,
        )
    )

    if not beneficiary:
        raise HTTPException(
            status_code=404,
            detail="Beneficiary not found.",
        )

    updates = beneficiary_data.model_dump(exclude_unset=True)

    for field, value in updates.items():
        if field == "account_number" and value is not None:
            value = encrypt_account_number(value)

        setattr(beneficiary, field, value)

    try:
        db.commit()
        db.refresh(beneficiary)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="Could not update beneficiary.",
        )

    return format_beneficiary(beneficiary)


@router.delete(
    "/{beneficiary_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_beneficiary(
    beneficiary_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    beneficiary = db.scalar(
        select(Beneficiary).where(
            Beneficiary.id == beneficiary_id,
            Beneficiary.user_id == current_user.id,
        )
    )

    if not beneficiary:
        raise HTTPException(
            status_code=404,
            detail="Beneficiary not found.",
        )

    db.delete(beneficiary)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This beneficiary has an associated split rule. Remove the split rule first.",
        )

    return None