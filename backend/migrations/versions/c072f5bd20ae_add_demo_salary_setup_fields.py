"""add demo salary setup fields

Revision ID: c072f5bd20ae
Revises: c045b51545a7
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "c072f5bd20ae"
down_revision: Union[str, Sequence[str], None] = "c045b51545a7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "salary_accounts",
        sa.Column("employer_name", sa.String(length=150), nullable=True),
    )

    op.add_column(
        "salary_accounts",
        sa.Column(
            "demo_monthly_salary_amount",
            sa.Numeric(precision=14, scale=2),
            nullable=True,
        ),
    )

    op.create_check_constraint(
        "positive_demo_monthly_salary_amount",
        "salary_accounts",
        "demo_monthly_salary_amount IS NULL "
        "OR demo_monthly_salary_amount > 0",
    )


def downgrade() -> None:
    op.drop_constraint(
        "positive_demo_monthly_salary_amount",
        "salary_accounts",
        type_="check",
    )

    op.drop_column(
        "salary_accounts",
        "demo_monthly_salary_amount",
    )

    op.drop_column(
        "salary_accounts",
        "employer_name",
    )