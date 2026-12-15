from pydantic import BaseModel, EmailStr, Field, ConfigDict, model_validator
from decimal import Decimal
from datetime import datetime
from uuid import UUID
from typing import Literal


# ==============================
# Authentication schemas
# ==============================

class UserRegister(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: str
    full_name: str
    email: EmailStr
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ==============================
# Transaction schemas
# ==============================

class TransactionCreate(BaseModel):
    wallet_id: UUID | None = None
    beneficiary_id: UUID | None = None

    category: str = Field(min_length=2, max_length=100)
    amount: Decimal = Field(
        gt=0,
        max_digits=14,
        decimal_places=2
    )

    @model_validator(mode="after")
    def validate_destination(self):
        if (self.wallet_id is None) == (self.beneficiary_id is None):
            raise ValueError(
                "Select exactly one destination: wallet or beneficiary."
            )
        return self


class TransactionResponse(BaseModel):
    id: UUID
    reference: str
    destination: str
    destination_type: str
    category: str
    status: str
    amount: Decimal
    settlement_reference: str | None
    timestamp: datetime

    model_config = ConfigDict(from_attributes=True)


# ==============================
# Wallet schemas
# ==============================

class WalletCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    category: str = Field(min_length=2, max_length=50)
    target: Decimal | None = Field(default=None, gt=0)
    description: str | None = Field(default=None, max_length=500)


class WalletUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    category: str | None = Field(default=None, min_length=2, max_length=50)
    target: Decimal | None = Field(default=None, gt=0)
    description: str | None = Field(default=None, max_length=500)


class WalletResponse(BaseModel):
    id: UUID
    name: str
    category: str
    target: Decimal | None
    description: str | None
    balance: Decimal
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ==============================
# Beneficiary schemas
# ==============================

class BeneficiaryCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    category: str = Field(min_length=2, max_length=50)
    bank_name: str = Field(min_length=2, max_length=100)
    account_number: str = Field(min_length=4, max_length=34)
    account_name: str = Field(min_length=2, max_length=150)
    narration: str | None = Field(default=None, max_length=250)


class BeneficiaryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    category: str | None = Field(default=None, min_length=2, max_length=50)
    bank_name: str | None = Field(default=None, min_length=2, max_length=100)
    account_number: str | None = Field(default=None, min_length=4, max_length=34)
    account_name: str | None = Field(default=None, min_length=2, max_length=150)
    narration: str | None = Field(default=None, max_length=250)


class BeneficiaryResponse(BaseModel):
    id: UUID
    name: str
    category: str
    bank_name: str
    account_name: str
    account_number_masked: str
    narration: str | None
    created_at: datetime


# ==============================
# Split Rule schemas
# ==============================

class SplitRuleCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    wallet_id: UUID | None = None
    beneficiary_id: UUID | None = None
    method: Literal["Fixed amount", "Percentage"]
    value: Decimal = Field(gt=0, max_digits=14, decimal_places=2)
    priority: int = Field(default=1, ge=1, le=10)
    status: Literal["Active", "Paused", "Draft"] = "Draft"

    @model_validator(mode="after")
    def validate_destination(self):
        if (self.wallet_id is None) == (self.beneficiary_id is None):
            raise ValueError(
                "Select exactly one destination: wallet or beneficiary."
            )

        if self.method == "Percentage" and self.value > 100:
            raise ValueError("Percentage cannot exceed 100.")

        return self


class SplitRuleUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    method: Literal["Fixed amount", "Percentage"] | None = None
    value: Decimal | None = Field(
        default=None, gt=0, max_digits=14, decimal_places=2
    )
    priority: int | None = Field(default=None, ge=1, le=10)
    status: Literal["Active", "Paused", "Draft"] | None = None


class SplitRuleResponse(BaseModel):
    id: UUID
    name: str
    wallet_id: UUID | None
    beneficiary_id: UUID | None
    method: str
    value: Decimal
    priority: int
    status: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ==============================
# KYC schemas - DEMO ONLY
# ==============================

KYCStatus = Literal[
    "Not started",
    "In progress",
    "Pending review",
    "Action required",
    "Approved",
    "Rejected",
    "Re-verification required"
]


class KYCProfileUpdate(BaseModel):
    country_code: str | None = Field(
        default=None,
        min_length=2,
        max_length=2
    )

    demo_phone_reference: str | None = Field(
        default=None,
        max_length=50
    )

    identity_method: Literal["BVN", "NIN", "Passport"] | None = None

    # Fictional demo reference only.
    # Never submit actual identity numbers or documents.


class KYCProfileResponse(BaseModel):
    id: UUID
    user_id: UUID
    country_code: str | None
    demo_phone_reference: str | None
    identity_method: str | None

    profile_status: KYCStatus
    identity_status: KYCStatus
    liveness_status: KYCStatus
    liveness_required: bool
    overall_status: KYCStatus

    demo_verification_reference: str | None

    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class KYCStatusUpdate(BaseModel):
    profile_status: KYCStatus | None = None
    identity_status: KYCStatus | None = None
    liveness_status: KYCStatus | None = None
    overall_status: KYCStatus | None = None

    demo_verification_reference: str | None = Field(
        default=None,
        max_length=100
    )


# ==============================
# Salary Account schemas - DEMO ONLY
# ==============================

SalaryAccountStatus = Literal[
    "Not started",
    "Pending",
    "Active",
    "Failed",
]


class SalaryAccountCreate(BaseModel):
    # Fictional demonstration information only.
    employer_name: str = Field(
        min_length=2,
        max_length=150
    )

    demo_monthly_salary_amount: Decimal = Field(
        gt=0,
        max_digits=14,
        decimal_places=2
    )

    expected_salary_day: int = Field(ge=1, le=31)


class SalaryAccountUpdate(BaseModel):
    employer_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=150
    )

    demo_monthly_salary_amount: Decimal | None = Field(
        default=None,
        gt=0,
        max_digits=14,
        decimal_places=2
    )

    expected_salary_day: int | None = Field(
        default=None,
        ge=1,
        le=31
    )


class SalaryAccountResponse(BaseModel):
    id: UUID
    demo_bank_name: str
    demo_account_name: str
    demo_account_reference: str
    status: SalaryAccountStatus

    employer_name: str | None
    demo_monthly_salary_amount: Decimal | None
    expected_salary_day: int | None

    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)