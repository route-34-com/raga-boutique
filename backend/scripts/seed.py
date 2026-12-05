"""Sets up an empty shop: the categories, the store's contact details and the first admin.

uv run python -m scripts.seed --admin 98XXXXXXXX            # first admin's 10-digit mobile
uv run python -m scripts.seed --admin 98XXXXXXXX --reset    # wipe everything first (refused when ENV=prod)

The shop's own pieces are added in Admin → Products, or in bulk with scripts.import_pieces.
"""

import argparse
import shutil
import subprocess
import sys
from pathlib import Path

from sqlalchemy import select, text

from app.core.config import get_settings
from app.core.db import SessionLocal
from app.models import Category, StoreSettings, User

HERE = Path(__file__).parent
CATEGORIES = [
    ("sarees", "Sarees"),
    ("ethnic", "Anarkalis & dresses"),
    ("lehengas", "Lehengas"),
    ("materials", "Dress materials"),
]
# The store's details from its Google Maps listing; edited later under Admin → Settings.
CONTACT = dict(
    contact_phone="9715093999",
    contact_whatsapp="9715093999",
    contact_email="boutiqueraga@gmail.com",
    contact_address="No.21,22,23, Municipality Building, Santhaipettai Bus Stop, Erode Main Road, Tiruchengode, Tamil Nadu 637211",
    contact_hours="Mon–Sat 10 am – 8 pm · Sunday closed",
    instagram_url="https://www.instagram.com/ragaboutique_/",
    facebook_url="https://www.facebook.com/ragatheboutique/",
    youtube_url="https://www.youtube.com/@RagatheBoutique",
)


def seed_settings(db) -> None:
    s = db.get(StoreSettings, 1)
    if not s:
        db.add(StoreSettings(id=1, free_ship_above=5000, ship_fee=150, low_stock_at=2, **CONTACT))
        return
    for k, v in CONTACT.items():
        if not getattr(s, k):
            setattr(s, k, v)


def seed_categories(db) -> None:
    for i, (cid, name) in enumerate(CATEGORIES):
        if not db.get(Category, cid):
            db.add(Category(id=cid, name=name, sort=i, active=True))


def make_admin(db, mobile: str) -> None:
    phone = "+91" + mobile
    u = db.scalar(select(User).where(User.phone == phone)) or User(phone=phone, name="Store owner")
    u.is_admin = True
    db.add(u)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--admin", required=True, help="10-digit mobile of the first admin")
    ap.add_argument("--reset", action="store_true", help="drop all data and uploads first (refused when ENV=prod)")
    args = ap.parse_args()
    if args.reset:
        if get_settings().env == "prod":
            raise SystemExit("Refusing to reset a production database.")
        with SessionLocal() as db:
            db.execute(text("DROP SCHEMA public CASCADE; CREATE SCHEMA public"))
            db.commit()
        if get_settings().image_store == "disk":
            shutil.rmtree(get_settings().uploads_dir / "products", ignore_errors=True)
        subprocess.run([sys.executable, "-m", "alembic", "upgrade", "head"], check=True, cwd=HERE.parent)
    with SessionLocal() as db:
        seed_categories(db)
        seed_settings(db)
        make_admin(db, args.admin)
        db.commit()
    print(f"Set up categories, store details and admin +91{args.admin}")


if __name__ == "__main__":
    main()
