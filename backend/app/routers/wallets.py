from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, Wallet
from app.routers.auth import get_current_user
from app.schemas import WalletCreate, WalletUpdate, WalletResponse


router = APIRouter(prefix="/api/wallets", tags=["Wallets"])


@router.post(
    "",
    response_model=WalletResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_wallet(
    wallet_data: WalletCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    wallet = Wallet(
        user_id=current_user.id,
        name=wallet_data.name,
        category=wallet_data.category,
        target=wallet_data.target,
        description=wallet_data.description,
    )

    db.add(wallet)
    db.commit()
    db.refresh(wallet)

    return wallet


@router.get("", response_model=list[WalletResponse])
def get_wallets(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    statement = select(Wallet).where(
        Wallet.user_id == current_user.id
    )

    return db.scalars(statement).all()


@router.get("/{wallet_id}", response_model=WalletResponse)
def get_wallet(
    wallet_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    wallet = db.scalar(
        select(Wallet).where(
            Wallet.id == wallet_id,
            Wallet.user_id == current_user.id,
        )
    )

    if not wallet:
        raise HTTPException(
            status_code=404,
            detail="Wallet not found.",
        )

    return wallet


@router.patch("/{wallet_id}", response_model=WalletResponse)
def update_wallet(
    wallet_id: UUID,
    wallet_data: WalletUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    wallet = db.scalar(
        select(Wallet).where(
            Wallet.id == wallet_id,
            Wallet.user_id == current_user.id,
        )
    )

    if not wallet:
        raise HTTPException(
            status_code=404,
            detail="Wallet not found.",
        )

    updates = wallet_data.model_dump(exclude_unset=True)

    for field, value in updates.items():
        setattr(wallet, field, value)

    db.commit()
    db.refresh(wallet)

    return wallet


@router.delete("/{wallet_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_wallet(
    wallet_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    wallet = db.scalar(
        select(Wallet).where(
            Wallet.id == wallet_id,
            Wallet.user_id == current_user.id,
        )
    )

    if not wallet:
        raise HTTPException(
            status_code=404,
            detail="Wallet not found.",
        )

    db.delete(wallet)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This wallet has an associated split rule. Remove the split rule first.",
        )

    return None
