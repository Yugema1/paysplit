from pydantic import BaseModel, EmailStr, Field, ConfigDict
from decimal import Decimal
from datetime import datetime
from uuid import UUID
from typing import Literal
from pydantic import model_validator

# Transaction schemas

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


# Wallet schemas

from decimal import Decimal
from datetime import datetime
from uuid import UUID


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


# Beneficiary schemas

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

# Split Rule schemas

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
