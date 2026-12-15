import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import SalaryAccount, User
from app.schemas import (
    SalaryAccountCreate,
    SalaryAccountUpdate,
    SalaryAccountResponse,
)
from app.routers.auth import get_current_user


router = APIRouter(
    prefix="/api/salary-account",
    tags=["Salary Account Demo"],
)


def get_user_salary_account(
    db: Session,
    user_id: uuid.UUID,
):
    return db.scalar(
        select(SalaryAccount).where(
            SalaryAccount.user_id == user_id
        )
    )


@router.get(
    "/me",
    response_model=SalaryAccountResponse,
)
def get_salary_account(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    account = get_user_salary_account(db, current_user.id)

    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No salary account has been created yet.",
        )

    return account


@router.post(
    "/me",
    response_model=SalaryAccountResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_salary_account(
    data: SalaryAccountCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    existing_account = get_user_salary_account(
        db,
        current_user.id,
    )

    if existing_account:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A salary account already exists.",
        )

    account = SalaryAccount(
        user_id=current_user.id,
        demo_bank_name="PaySplit Demo Bank",
        demo_account_name="DEMO USER",
        demo_account_reference=(
            f"DEMO-SAL-{uuid.uuid4().hex[:12].upper()}"
        ),
        status="Pending",
        employer_name=data.employer_name.strip(),
        demo_monthly_salary_amount=data.demo_monthly_salary_amount,
        expected_salary_day=data.expected_salary_day,
    )

    db.add(account)

    try:
        db.commit()
        db.refresh(account)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not create salary account.",
        )

    return account


@router.patch(
    "/me",
    response_model=SalaryAccountResponse,
)
def update_salary_account(
    data: SalaryAccountUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    account = get_user_salary_account(
        db,
        current_user.id,
    )

    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No salary account has been created yet.",
        )

    update_data = data.model_dump(exclude_unset=True)

    if "employer_name" in update_data:
        employer_name = update_data["employer_name"]

        if employer_name is not None:
            update_data["employer_name"] = employer_name.strip()

    for field, value in update_data.items():
        setattr(account, field, value)

    try:
        db.commit()
        db.refresh(account)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not update salary account.",
        )

    return account