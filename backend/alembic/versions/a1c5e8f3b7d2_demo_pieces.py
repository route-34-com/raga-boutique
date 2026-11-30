"""Demo pieces: a flag on the starter catalogue and a switch to hide them; home page picks

Revision ID: a1c5e8f3b7d2
Revises: f7b1d4e8a2c6
Create Date: 2026-11-30 18:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "a1c5e8f3b7d2"
down_revision: str | Sequence[str] | None = "f7b1d4e8a2c6"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

STARTER_SLUGS = [
    "bhairavi",
    "hindol",
    "neelambari",
    "hamsadhwani",
    "kambhoji",
    "bageshri",
    "sohini",
    "kalyani",
    "malhar",
    "darbari",
    "durga",
    "bihag",
    "basant",
    "abhogi",
    "malkauns",
    "sarang",
    "megh-malhar",
    "lalit",
    "saveri",
    "kanada",
    "shree",
    "gaud-malhar",
    "bhimpalasi",
    "yaman",
    "kalavati",
    "vrindavani",
    "ahir-bhairav",
    "jog",
    "charukesi",
    "marwa",
    "kafi",
    "shuddh-kalyan",
    "bhupali",
    "gaud-sarang",
]


def upgrade() -> None:
    op.add_column("products", sa.Column("demo", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.add_column("store_settings", sa.Column("show_demo", sa.Boolean(), nullable=False, server_default=sa.true()))
    op.add_column("store_settings", sa.Column("home_picks", sa.JSON(), nullable=False, server_default="{}"))
    products = sa.table("products", sa.column("slug", sa.String), sa.column("demo", sa.Boolean))
    op.execute(products.update().where(products.c.slug.in_(STARTER_SLUGS)).values(demo=True))


def downgrade() -> None:
    op.drop_column("store_settings", "home_picks")
    op.drop_column("store_settings", "show_demo")
    op.drop_column("products", "demo")
