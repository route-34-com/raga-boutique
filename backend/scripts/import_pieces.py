"""Adds the shop's own pieces from new_pieces.json and a folder of their photos. Dry run unless --apply.

    uv run python -m scripts.import_pieces "C:/path/to/photos"                                    # local, show the plan
    uv run python -m scripts.import_pieces "C:/path/to/photos" --apply                            # local, do it
    uv run python -m scripts.import_pieces "C:/path/to/photos" --env ../.env.production.local --apply   # live database

Pieces already in the database (same slug) are left alone, so prices and details edited in the admin panel are kept.
"""

import argparse
import json
import re
from datetime import UTC, datetime, timedelta
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageOps

from scripts.sync_catalog import load_env

HERE = Path(__file__).parent


def slug_of(raga: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", raga.lower()).strip("-")


def upload_ready(path: Path) -> bytes:
    """Camera originals are 8-12 MB; shrink to the store's 1600px first so the upload stays small."""
    img = Image.open(path)
    img.draft("RGB", (3200, 3200))
    img = ImageOps.exif_transpose(img).convert("RGB")
    img.thumbnail((1600, 1600), Image.LANCZOS)
    out = BytesIO()
    img.save(out, "JPEG", quality=92)
    return out.getvalue()


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("photos", type=Path, help="folder with the photos named in new_pieces.json")
    ap.add_argument("--env", type=Path, help="env file with the target DATABASE_URL (default: backend/.env)")
    ap.add_argument("--apply", action="store_true", help="make the changes (default: only show the plan)")
    args = ap.parse_args()
    if args.env:
        load_env(args.env)

    from sqlalchemy import select

    from app.core.db import SessionLocal
    from app.models import Category, Product, ProductImage, Variant
    from app.services.images import save_product_image

    pieces = json.loads((HERE / "new_pieces.json").read_text(encoding="utf-8"))
    missing = [f"{p['photo_no']}: {n}" for p in pieces for n in p["photos"] if not (args.photos / n).is_file()]
    if missing:
        raise SystemExit("Photos not found:\n  " + "\n  ".join(missing))

    with SessionLocal() as db:
        existing = set(db.scalars(select(Product.slug)))
        cats = set(db.scalars(select(Category.id)))
        add = [p for p in pieces if slug_of(p["raga"]) not in existing]
        bad = {p["category"] for p in add} - cats
        if bad:
            raise SystemExit(f"Unknown categories: {', '.join(sorted(bad))}")
        print(f"In new_pieces.json: {len(pieces)}; already in the database: {len(pieces) - len(add)}")
        print(f"Add {len(add)} pieces with {sum(len(p['photos']) for p in add)} photos")
        for p in add:
            print(
                f"  {p['photo_no']}  {slug_of(p['raga']):<20} Rs {p['price']:>5}  {p['name']}  ({len(p['photos'])} photos)"
            )
        if not args.apply:
            print("\nDry run. Nothing changed. Add --apply to do it.")
            return

        now = datetime.now(UTC)
        for i, raw in enumerate(pieces):
            if slug_of(raw["raga"]) in existing:
                continue
            urls = [save_product_image(upload_ready(args.photos / n)) for n in raw["photos"]]
            db.add(
                Product(
                    slug=slug_of(raw["raga"]),
                    name=raw["name"],
                    raga=raw["raga"],
                    category_id=raw["category"],
                    mood=raw["mood"],
                    price=raw["price"],
                    tag="New",
                    swatch=raw["swatch"],
                    raga_note=raw["raga_note"],
                    details=raw["details"],
                    care=raw["care"],
                    color=raw["color"],
                    material=raw["material"],
                    work=raw["work"],
                    pattern=raw["pattern"],
                    occasions=raw["occasions"],
                    sort=i - 1000,
                    created_at=now - timedelta(seconds=i),
                    images=[ProductImage(url=u, position=j) for j, u in enumerate(urls)],
                    variants=[Variant(stock=raw["stock"])],
                )
            )
            db.commit()
            print(f"  added {raw['photo_no']} {raw['name']}")
    print("\nDone.")


if __name__ == "__main__":
    main()
