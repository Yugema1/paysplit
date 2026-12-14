from uuid import UUID
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, Wallet, Beneficiary, SplitRule
from app.routers.auth import get_current_user
from app.schemas import (
    SplitRuleCreate,
    SplitRuleUpdate,
    SplitRuleResponse,
)

router = APIRouter(
    prefix="/api/split-rules",
    tags=["Split Rules"]
)


def validate_rule_value(method: str, value: Decimal):
    if value <= 0:
        raise HTTPException(
            status_code=422,
            detail="Split rule value must be greater than zero."
        )

    if method == "Percentage" and value > Decimal("100"):
        raise HTTPException(
            status_code=422,
            detail="Percentage cannot exceed 100."
        )


def verify_destination(
    db: Session,
    user_id: UUID,
    wallet_id: UUID | None,
    beneficiary_id: UUID | None,
):
    if wallet_id is not None:
        wallet = db.scalar(
            select(Wallet).where(
                Wallet.id == wallet_id,
                Wallet.user_id == user_id
            )
        )

        if wallet is None:
            raise HTTPException(
                status_code=404,
                detail="Wallet not found."
            )

    if beneficiary_id is not None:
        beneficiary = db.scalar(
            select(Beneficiary).where(
                Beneficiary.id == beneficiary_id,
                Beneficiary.user_id == user_id
            )
        )

        if beneficiary is None:
            raise HTTPException(
                status_code=404,
                detail="Beneficiary not found."
            )


def get_user_rule(
    db: Session,
    rule_id: UUID,
    user_id: UUID
):
    rule = db.scalar(
        select(SplitRule).where(
            SplitRule.id == rule_id,
            SplitRule.user_id == user_id
        )
    )

    if rule is None:
        raise HTTPException(
            status_code=404,
            detail="Split rule not found."
        )

    return rule


@router.post(
    "",
    response_model=SplitRuleResponse,
    status_code=status.HTTP_201_CREATED
)
def create_split_rule(
    rule_data: SplitRuleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    verify_destination(
        db,
        current_user.id,
        rule_data.wallet_id,
        rule_data.beneficiary_id
    )

    validate_rule_value(
        rule_data.method,
        rule_data.value
    )

    rule = SplitRule(
        user_id=current_user.id,
        wallet_id=rule_data.wallet_id,
        beneficiary_id=rule_data.beneficiary_id,
        name=rule_data.name,
        method=rule_data.method,
        value=rule_data.value,
        priority=rule_data.priority,
        status=rule_data.status
    )

    db.add(rule)

    try:
        db.commit()
        db.refresh(rule)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A split rule already exists for this destination, or the rule violates a database constraint."
        )

    return rule


@router.get(
    "",
    response_model=list[SplitRuleResponse]
)
def get_split_rules(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.scalars(
        select(SplitRule)
        .where(SplitRule.user_id == current_user.id)
        .order_by(SplitRule.priority.asc())
    ).all()


@router.get(
    "/{rule_id}",
    response_model=SplitRuleResponse
)
def get_split_rule(
    rule_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_user_rule(db, rule_id, current_user.id)


@router.patch(
    "/{rule_id}",
    response_model=SplitRuleResponse
)
def update_split_rule(
    rule_id: UUID,
    rule_data: SplitRuleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rule = get_user_rule(db, rule_id, current_user.id)

    updates = rule_data.model_dump(exclude_unset=True)

    if not updates:
        raise HTTPException(
            status_code=400,
            detail="Provide at least one field to update."
        )

    if any(value is None for value in updates.values()):
        raise HTTPException(
            status_code=422,
            detail="Update fields cannot be null."
        )

    new_method = updates.get("method", rule.method)
    new_value = updates.get("value", rule.value)

    validate_rule_value(
        new_method,
        Decimal(str(new_value))
    )

    for field, value in updates.items():
        setattr(rule, field, value)

    try:
        db.commit()
        db.refresh(rule)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="The update violates a database constraint."
        )

    return rule


@router.delete(
    "/{rule_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def delete_split_rule(
    rule_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rule = get_user_rule(db, rule_id, current_user.id)

    db.delete(rule)
    db.commit()

    return None