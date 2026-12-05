"""YouTube link: the shop's channel, shown with Instagram and Facebook

Revision ID: a7c9e1b3d5f4
Revises: d7e3b9a1c5f2
Create Date: 2026-12-05 15:30:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "a7c9e1b3d5f4"
down_revision: str | Sequence[str] | None = "d7e3b9a1c5f2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("store_settings", sa.Column("youtube_url", sa.String(200), nullable=False, server_default=""))


def downgrade() -> None:
    op.drop_column("store_settings", "youtube_url")
