import uuid

from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import (
    String,
    Boolean,
    DateTime,
    ForeignKey,
    Numeric,
    Integer,
    CheckConstraint,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def current_time():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=current_time
    )

    wallets: Mapped[list["Wallet"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    beneficiaries: Mapped[list["Beneficiary"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    split_rules: Mapped[list["SplitRule"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    transactions: Mapped[list["Transaction"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    kyc_profile: Mapped["KYCProfile | None"] = relationship(
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
    )
    salary_account: Mapped["SalaryAccount | None"] = relationship(
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
    )


class Wallet(Base):
    __tablename__ = "wallets"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE")
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False)
    target: Mapped[Decimal | None] = mapped_column(Numeric(14, 2), nullable=True)
    description: Mapped[str] = mapped_column(String(500), default="")
    balance: Mapped[Decimal] = mapped_column(Numeric(14, 2), default=0)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=current_time
    )

    user: Mapped["User"] = relationship(back_populates="wallets")
    split_rule: Mapped["SplitRule | None"] = relationship(
        back_populates="wallet", uselist=False
    )


class Beneficiary(Base):
    __tablename__ = "beneficiaries"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE")
    )
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False)
    bank_name: Mapped[str] = mapped_column(String(150), nullable=False)
    account_number: Mapped[str] = mapped_column(String(255), nullable=False)
    account_name: Mapped[str] = mapped_column(String(150), nullable=False)
    narration: Mapped[str] = mapped_column(String(500), default="")

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=current_time
    )

    user: Mapped["User"] = relationship(back_populates="beneficiaries")
    split_rule: Mapped["SplitRule | None"] = relationship(
        back_populates="beneficiary", uselist=False
    )


class SplitRule(Base):
    __tablename__ = "split_rules"

    __table_args__ = (
        CheckConstraint(
            "(wallet_id IS NOT NULL AND beneficiary_id IS NULL) OR "
            "(wallet_id IS NULL AND beneficiary_id IS NOT NULL)",
            name="exactly_one_destination",
        ),
        CheckConstraint(
            "method IN ('Fixed amount', 'Percentage')",
            name="valid_allocation_method",
        ),
        CheckConstraint(
            "status IN ('Active', 'Paused', 'Draft')",
            name="valid_rule_status",
        ),
        UniqueConstraint("wallet_id", name="unique_wallet_rule"),
        UniqueConstraint("beneficiary_id", name="unique_beneficiary_rule"),
        CheckConstraint("priority BETWEEN 1 AND 10", name="valid_priority"),
        CheckConstraint("value > 0", name="positive_rule_value"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE")
    )
    wallet_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("wallets.id", ondelete="CASCADE"),
        nullable=True,
    )
    beneficiary_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("beneficiaries.id", ondelete="CASCADE"),
        nullable=True,
    )

    name: Mapped[str] = mapped_column(String(100), nullable=False)
    method: Mapped[str] = mapped_column(String(30), nullable=False)
    value: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    priority: Mapped[int] = mapped_column(Integer, default=1)
    status: Mapped[str] = mapped_column(String(20), default="Draft")

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=current_time
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=current_time, onupdate=current_time
    )

    user: Mapped["User"] = relationship(back_populates="split_rules")
    wallet: Mapped["Wallet | None"] = relationship(back_populates="split_rule")
    beneficiary: Mapped["Beneficiary | None"] = relationship(
        back_populates="split_rule"
    )


class Transaction(Base):
    __tablename__ = "transactions"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE")
    )

    # Optional links preserve history even if a destination is deleted.
    wallet_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("wallets.id", ondelete="SET NULL"),
        nullable=True,
    )
    beneficiary_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("beneficiaries.id", ondelete="SET NULL"),
        nullable=True,
    )

    reference: Mapped[str] = mapped_column(
        String(100), unique=True, index=True, nullable=False
    )
    destination: Mapped[str] = mapped_column(String(150), nullable=False)
    destination_type: Mapped[str] = mapped_column(String(30), nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False)
    status: Mapped[str] = mapped_column(String(30), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    settlement_reference: Mapped[str | None] = mapped_column(
        String(100), nullable=True
    )

    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=current_time
    )

    user: Mapped["User"] = relationship(back_populates="transactions")


class KYCProfile(Base):
    """
    Stores simulated KYC progress for the PaySplit demonstration.

    Do not store real identity numbers, identity documents,
    phone numbers, or biometric information here.
    """

    __tablename__ = "kyc_profiles"

    __table_args__ = (
        CheckConstraint(
            "profile_status IN "
            "('Not started', 'In progress', 'Pending review', "
            "'Approved', 'Action required', 'Rejected', "
            "'Re-verification required')",
            name="valid_kyc_profile_status",
        ),
        CheckConstraint(
            "identity_status IN "
            "('Not started', 'In progress', 'Pending review', "
            "'Action required', 'Approved', 'Rejected', "
            "'Re-verification required')",
            name="valid_kyc_identity_status",
        ),
        CheckConstraint(
            "liveness_status IN "
            "('Not started', 'In progress', 'Pending review', "
            "'Action required', 'Approved', 'Rejected', "
            "'Re-verification required')",
            name="valid_kyc_liveness_status",
        ),
        CheckConstraint(
            "overall_status IN "
            "('Not started', 'In progress', 'Pending review', "
            "'Action required', 'Approved', 'Rejected', "
            "'Re-verification required')",
            name="valid_kyc_overall_status",
        ),
        CheckConstraint(
            "identity_method IS NULL OR "
            "identity_method IN ('BVN', 'NIN', 'Passport')",
            name="valid_kyc_identity_method",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )

    # Country selection for the demonstration.
    country_code: Mapped[str | None] = mapped_column(
        String(2), nullable=True
    )

    # Fictional reference only — never a real phone number.
    demo_phone_reference: Mapped[str | None] = mapped_column(
        String(50), nullable=True
    )

    # Selection label only; no identity number or document is stored.
    identity_method: Mapped[str | None] = mapped_column(
        String(20), nullable=True
    )

    profile_status: Mapped[str] = mapped_column(
        String(30), default="Not started", nullable=False
    )
    identity_status: Mapped[str] = mapped_column(
        String(30), default="Not started", nullable=False
    )
    liveness_status: Mapped[str] = mapped_column(
        String(30), default="Not started", nullable=False
    )

    # Controlled by backend verification rules, not the client.
    liveness_required: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
    )

    overall_status: Mapped[str] = mapped_column(
        String(30), default="Not started", nullable=False
    )

    # Fictional sandbox reference for simulated verification.
    demo_verification_reference: Mapped[str | None] = mapped_column(
        String(100), nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=current_time
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=current_time,
        onupdate=current_time,
    )

    user: Mapped["User"] = relationship(back_populates="kyc_profile")


class SalaryAccount(Base):
    """
    Stores fictional salary account details for the PaySplit demo.

    These references cannot receive real bank deposits or transfers.
    """

    __tablename__ = "salary_accounts"

    __table_args__ = (
        CheckConstraint(
            "status IN ('Not started', 'Pending', 'Active', 'Failed')",
            name="valid_salary_account_status",
        ),
        CheckConstraint(
            "expected_salary_day IS NULL OR "
            "expected_salary_day BETWEEN 1 AND 31",
            name="valid_expected_salary_day",
        ),
        CheckConstraint(
            "demo_monthly_salary_amount IS NULL OR "
            "demo_monthly_salary_amount > 0",
            name="positive_demo_monthly_salary_amount",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )

    demo_bank_name: Mapped[str] = mapped_column(
        String(100),
        default="PaySplit Demo Bank",
        nullable=False,
    )

    demo_account_name: Mapped[str] = mapped_column(
        String(100),
        default="DEMO USER",
        nullable=False,
    )

    demo_account_reference: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(20),
        default="Not started",
        nullable=False,
    )

    # Fictional employer label for demonstration purposes only.
    employer_name: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True,
    )

    # Fictional salary amount; never use actual income information.
    demo_monthly_salary_amount: Mapped[Decimal | None] = mapped_column(
        Numeric(14, 2),
        nullable=True,
    )

    expected_salary_day: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=current_time,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=current_time,
        onupdate=current_time,
    )

    user: Mapped["User"] = relationship(
        back_populates="salary_account"
    )