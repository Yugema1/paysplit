"""Encrypt existing beneficiary account numbers.

Revision ID: 7f3c9a1b2d4e
Revises: ae2458a22257
"""

from alembic import op
import sqlalchemy as sa

from cryptography.fernet import Fernet, InvalidToken

from app.database import settings


revision = "7f3c9a1b2d4e"
down_revision = "ae2458a22257"
branch_labels = None
depends_on = None


def upgrade() -> None:
    encryption = Fernet(settings.encryption_key.encode())

    # Expand the column to accommodate encrypted values.
    op.alter_column(
        "beneficiaries",
        "account_number",
        existing_type=sa.String(length=30),
        type_=sa.String(length=255),
        existing_nullable=False,
    )

    connection = op.get_bind()

    records = connection.execute(
        sa.text(
            "SELECT id, account_number FROM beneficiaries"
        )
    ).fetchall()

    for record in records:
        account_number = record.account_number

        # Skip values that are already encrypted with this key.
        try:
            encryption.decrypt(account_number.encode())
            continue
        except InvalidToken:
            pass

        encrypted_value = encryption.encrypt(
            account_number.encode()
        ).decode()

        connection.execute(
            sa.text(
                """
                UPDATE beneficiaries
                SET account_number = :encrypted_value
                WHERE id = :record_id
                """
            ),
            {
                "encrypted_value": encrypted_value,
                "record_id": record.id,
            },
        )


def downgrade() -> None:
    raise RuntimeError(
        "This migration cannot be safely reversed automatically. "
        "Do not downgrade because that could restore plaintext data."
    )
