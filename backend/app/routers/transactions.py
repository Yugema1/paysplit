import uuid

from uuid import UUID
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, Wallet, Beneficiary, Transaction
from app.routers.auth import get_current_user
from app.schemas import TransactionCreate, TransactionResponse


router = APIRouter(
    prefix="/api/transactions",
    tags=["Transactions"]
)


@router.post(
    "",
    response_model=TransactionResponse,
    status_code=status.HTTP_201_CREATED
)
def create_transaction(
    transaction_data: TransactionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail=(
            "Payment processing is not enabled. "
            "Transactions can only be created through an approved "
            "payment-provider sandbox integration."
        ),
    )

    destination = None
    destination_type = None
    wallet_id = None
    beneficiary_id = None

    # Validate wallet destination
    if transaction_data.wallet_id is not None:
        wallet = db.scalar(
            select(Wallet).where(
                Wallet.id == transaction_data.wallet_id,
                Wallet.user_id == current_user.id
            )
        )

        if wallet is None:
            raise HTTPException(
                status_code=404,
                detail="Wallet not found."
            )

        destination = wallet.name
        destination_type = "Wallet"
        wallet_id = wallet.id

    # Validate beneficiary destination
    elif transaction_data.beneficiary_id is not None:
        beneficiary = db.scalar(
            select(Beneficiary).where(
                Beneficiary.id == transaction_data.beneficiary_id,
                Beneficiary.user_id == current_user.id
            )
        )

        if beneficiary is None:
            raise HTTPException(
                status_code=404,
                detail="Beneficiary not found."
            )

        destination = beneficiary.name
        destination_type = "Beneficiary"
        beneficiary_id = beneficiary.id

    transaction = Transaction(
        user_id=current_user.id,
        wallet_id=wallet_id,
        beneficiary_id=beneficiary_id,
        reference=f"PS-{uuid.uuid4().hex[:16].upper()}",
        destination=destination,
        destination_type=destination_type,
        category=transaction_data.category,
        status="Completed",
        amount=transaction_data.amount,
        settlement_reference=None
    )

    db.add(transaction)
    db.commit()
    db.refresh(transaction)

    return transaction


@router.get(
    "",
    response_model=list[TransactionResponse]
)
def get_transactions(
    transaction_status: str | None = Query(
        default=None,
        alias="status",
        min_length=2,
        max_length=30
    ),
    category: str | None = Query(
        default=None,
        min_length=2,
        max_length=100
    ),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = select(Transaction).where(
        Transaction.user_id == current_user.id
    )

    if transaction_status:
        query = query.where(
            Transaction.status.ilike(transaction_status)
        )

    if category:
        query = query.where(
            Transaction.category.ilike(category)
        )

    query = (
        query
        .order_by(Transaction.timestamp.desc())
        .offset(offset)
        .limit(limit)
    )

    transactions = db.scalars(query).all()

    return transactions


@router.get(
    "/{transaction_id}",
    response_model=TransactionResponse
)
def get_transaction(
    transaction_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    transaction = db.scalar(
        select(Transaction).where(
            Transaction.id == transaction_id,
            Transaction.user_id == current_user.id
        )
    )

    if transaction is None:
        raise HTTPException(
            status_code=404,
            detail="Transaction not found."
        )

    return transaction
