"""Brings the shop's own pieces in line with new_pieces.json and the shop's photo folders. Dry run unless --apply.

    uv run python -m scripts.import_pieces "C:/path/to/photos"                                    # local, show the plan
    uv run python -m scripts.import_pieces "C:/path/to/photos" --apply                            # local, do it
    uv run python -m scripts.import_pieces "C:/path/to/photos" --env ../.env.production.local --apply   # live database

Photo paths in new_pieces.json are relative to the folder given, e.g. "S12/13a.jpg" (the shop's sorted folders).
A piece already in the database keeps its name, price, stock and text, which may have been edited in the admin
panel; it gets the listed photos only when their number differs from what it has (or with --replace-photos), and
its names and text only with --update-details.
Pieces listed under "retired" are deleted; past orders keep their own copy of name, price and photo.
"""

import argparse
import json
import os
import re
import sys
from datetime import UTC, datetime, timedelta
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageOps

HERE = Path(__file__).parent
TEXT_FIELDS = (
    "name",
    "category_id",
    "mood",
    "swatch",
    "raga_note",
    "details",
    "care",
    "color",
    "material",
    "work",
    "pattern",
    "occasions",
)


def load_env(path: Path) -> None:
    values = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, v = line.split("=", 1)
            v = v.strip().strip('"')
            # `vercel env pull` writes "[SENSITIVE]" in place of values it won't reveal; treat those as missing.
            if not v.startswith("[SENSITIVE"):
                values[k.strip()] = v
    url = values.get("DATABASE_URL_UNPOOLED") or values.get("DATABASE_URL")
    if not url:
        sys.exit(f"No readable DATABASE_URL in {path}")
    os.environ["DATABASE_URL"] = url
    # A live database pairs with photos kept in that database (Vercel has no lasting disk).
    os.environ["IMAGE_STORE"] = values.get("IMAGE_STORE", "db")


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
    ap.add_argument("photos", type=Path, help="folder the photo paths in new_pieces.json are relative to")
    ap.add_argument("--env", type=Path, help="env file with the target DATABASE_URL (default: backend/.env)")
    ap.add_argument("--apply", action="store_true", help="make the changes (default: only show the plan)")
    ap.add_argument("--replace-photos", action="store_true", help="give every listed piece exactly its listed photos")
    ap.add_argument(
        "--update-details", action="store_true", help="also reset existing pieces' names and text (not price or stock)"
    )
    args = ap.parse_args()
    if args.env:
        load_env(args.env)

    from sqlalchemy import select
    from sqlalchemy.orm import selectinload

    from app.core.db import SessionLocal
    from app.models import Category, Product, ProductImage, Variant
    from app.services.images import delete_product_image, save_product_image

    manifest = json.loads((HERE / "new_pieces.json").read_text(encoding="utf-8"))
    pieces, retired = manifest["pieces"], manifest.get("retired", [])
    missing = [f"{p['ref']}: {n}" for p in pieces for n in p["photos"] if not (args.photos / n).is_file()]
    if missing:
        raise SystemExit("Photos not found:\n  " + "\n  ".join(missing))

    with SessionLocal() as db:
        live = {p.slug: p for p in db.scalars(select(Product).options(selectinload(Product.images)))}
        cats = set(db.scalars(select(Category.id)))
        bad = {p["category"] for p in pieces} - cats
        if bad:
            raise SystemExit(f"Unknown categories: {', '.join(sorted(bad))}")
        add = [p for p in pieces if slug_of(p["raga"]) not in live]
        swap = [
            p
            for p in pieces
            if (q := live.get(slug_of(p["raga"]))) and (args.replace_photos or len(q.images) != len(p["photos"]))
        ]
        drop = [s for s in retired if s in live]
        print(f"In new_pieces.json: {len(pieces)}; already in the database: {len(pieces) - len(add)}")
        print(f"Add {len(add)} pieces with {sum(len(p['photos']) for p in add)} photos")
        for p in add:
            print(f"  {p['ref']:<4} {slug_of(p['raga']):<20} Rs {p['price']:>5}  {p['name']}  ({len(p['photos'])})")
        print(f"New photos for {len(swap)}: {', '.join(p['ref'] for p in swap) or '-'}")
        print(f"Delete {len(drop)}: {', '.join(drop) or '-'}")
        if not args.apply:
            print("\nDry run. Nothing changed. Add --apply to do it.")
            return

        now = datetime.now(UTC)
        for i, raw in enumerate(pieces):
            slug = slug_of(raw["raga"])
            if p := live.get(slug):
                p.sort = i - 1000
                if args.update_details:
                    for field in TEXT_FIELDS:
                        setattr(p, field, raw["category" if field == "category_id" else field])
                if raw in swap:
                    old = [im.url for im in p.images]
                    urls = [save_product_image(upload_ready(args.photos / n)) for n in raw["photos"]]
                    p.images = [ProductImage(url=u, position=j) for j, u in enumerate(urls)]
                    db.commit()
                    for u in old:
                        delete_product_image(u)
                    print(f"  new photos {raw['ref']} {p.name}")
                db.commit()
                continue
            urls = [save_product_image(upload_ready(args.photos / n)) for n in raw["photos"]]
            db.add(
                Product(
                    slug=slug,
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
            print(f"  added {raw['ref']} {raw['name']}")
        for slug in drop:
            p = live[slug]
            urls = [im.url for im in p.images]
            db.delete(p)
            db.commit()
            for u in urls:
                delete_product_image(u)
            print(f"  deleted {slug}")
    print("\nDone.")


if __name__ == "__main__":
    main()
