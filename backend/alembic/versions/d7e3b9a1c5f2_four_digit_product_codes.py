"""Product codes get four digits: R101 becomes R1001

Revision ID: d7e3b9a1c5f2
Revises: c4d9a2e6f8b1
Create Date: 2026-12-01 21:00:00.000000

"""

from collections.abc import Sequence

from alembic import op

revision: str = "d7e3b9a1c5f2"
down_revision: str | Sequence[str] | None = "c4d9a2e6f8b1"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("UPDATE products SET code = 'R' || (substr(code, 2)::int + 900) WHERE code ~ '^R[0-9]{3}$'")


def downgrade() -> None:
    op.execute("UPDATE products SET code = 'R' || (substr(code, 2)::int - 900) WHERE code ~ '^R1[0-9]{3}$'")
