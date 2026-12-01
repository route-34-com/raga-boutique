"""Product codes: every piece gets a short code (R1001, R1002…) shoppers can search after an Instagram video

Revision ID: c4d9a2e6f8b1
Revises: b8e2d5f1c9a4
Create Date: 2026-12-01 20:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "c4d9a2e6f8b1"
down_revision: str | Sequence[str] | None = "b8e2d5f1c9a4"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("products", sa.Column("code", sa.String(12), nullable=True))
    op.execute(
        "UPDATE products SET code = 'R' || (1000 + n.rn) "
        "FROM (SELECT id, row_number() OVER (ORDER BY sort, id) AS rn FROM products) n WHERE products.id = n.id"
    )
    op.alter_column("products", "code", nullable=False)
    op.create_unique_constraint("uq_products_code", "products", ["code"])


def downgrade() -> None:
    op.drop_constraint("uq_products_code", "products", type_="unique")
    op.drop_column("products", "code")
