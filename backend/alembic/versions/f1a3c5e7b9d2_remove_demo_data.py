"""Remove demo data: the shop runs on its own catalogue, so the demo flags and the "Show demo" switch go

Revision ID: f1a3c5e7b9d2
Revises: a7c9e1b3d5f4
Create Date: 2026-12-05 15:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "f1a3c5e7b9d2"
down_revision: str | Sequence[str] | None = "a7c9e1b3d5f4"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TABLES = ("products", "orders", "reviews", "users", "purchases", "expenses", "staff")


def upgrade() -> None:
    # Sample rows first (orders before the customers who placed them), then the flags themselves.
    for table in ("orders", "reviews", "purchases", "expenses", "staff", "products"):
        op.execute(f"DELETE FROM {table} WHERE demo")
    op.execute("DELETE FROM users WHERE demo AND NOT is_admin")
    for table in TABLES:
        op.drop_column(table, "demo")
    op.drop_column("store_settings", "show_demo")


def downgrade() -> None:
    op.add_column("store_settings", sa.Column("show_demo", sa.Boolean(), nullable=False, server_default=sa.true()))
    for table in TABLES:
        op.add_column(table, sa.Column("demo", sa.Boolean(), nullable=False, server_default=sa.false()))
