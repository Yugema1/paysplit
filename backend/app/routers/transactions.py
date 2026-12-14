from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, Transaction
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

    return db.scalars(query).all()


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