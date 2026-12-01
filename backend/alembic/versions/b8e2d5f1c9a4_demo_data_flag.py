"""Demo data: the "Show demo" switch covers sample customers, orders, reviews and business entries too

Revision ID: b8e2d5f1c9a4
Revises: a1c5e8f3b7d2
Create Date: 2026-12-01 15:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "b8e2d5f1c9a4"
down_revision: str | Sequence[str] | None = "a1c5e8f3b7d2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TABLES = ("users", "orders", "reviews", "purchases", "expenses", "staff")
SEED_SUPPLIERS = (
    "Kanchi Silk Weavers",
    "Jaipur Bridal House",
    "Sanganer Prints",
    "Surat Fabric Mart",
    "Erode Packaging",
)
SEED_EXPENSES = (
    ("Rent", "Showroom rent"),
    ("Electricity", "EB bill"),
    ("Packing & courier", "Boxes, tissue, pickups"),
    ("Packing & courier", "Delhivery pickups"),
    ("Transport", "Auto to Erode market"),
    ("Tailoring", "Fall and pico, 6 sarees"),
    ("Tailoring", "Fall and pico"),
    ("Tailoring", "Blouse stitching"),
    ("Maintenance", "Trial room light fixed"),
    ("Maintenance", "AC compressor repair"),
    ("Marketing", "Instagram ads"),
    ("Marketing", "Diwali flyers"),
)
SEED_STAFF_PHONES = ("9842011223", "9842011224", "9842011225", "9842011226")


def upgrade() -> None:
    for t in TABLES:
        op.add_column(t, sa.Column("demo", sa.Boolean(), nullable=False, server_default=sa.false()))
    # What the seed script's sample data looks like: sample shoppers on +91 90000 00002–00199, test orders,
    # the sample suppliers, expenses and staff.
    op.execute("UPDATE users SET demo = true WHERE phone BETWEEN '+919000000002' AND '+919000000199' AND NOT is_admin")
    op.execute(
        "UPDATE orders SET demo = true WHERE user_id IN (SELECT id FROM users WHERE demo) "
        "OR customer_name ILIKE '%test order%'"
    )
    op.execute("UPDATE reviews SET demo = true WHERE user_id IN (SELECT id FROM users WHERE demo)")
    suppliers = ", ".join(f"'{s}'" for s in SEED_SUPPLIERS)
    op.execute(
        f"UPDATE purchases SET demo = true WHERE supplier IN ({suppliers}) "
        "AND (product_id IS NULL OR product_id IN (SELECT id FROM products WHERE demo))"
    )
    pairs = ", ".join(f"('{c}', '{n}')" for c, n in SEED_EXPENSES)
    op.execute(f"UPDATE expenses SET demo = true WHERE (category, note) IN ({pairs})")
    phones = ", ".join(f"'{p}'" for p in SEED_STAFF_PHONES)
    op.execute(f"UPDATE staff SET demo = true WHERE phone IN ({phones})")


def downgrade() -> None:
    for t in reversed(TABLES):
        op.drop_column(t, "demo")
