from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import String, case, cast, func, or_, select
from sqlalchemy.orm import selectinload

from app.core.deps import DB
from app.models import Category, Order, OrderItem, Product, on_sale, shown
from app.schemas.catalog import CategoryOut, ProductCard, ProductDetail, PublicSettings
from app.schemas.review import ReviewList, ReviewOut
from app.services import payments, reviews, search
from app.services.orders import store_settings

router = APIRouter(prefix="/api", tags=["catalog"])
LOAD = (selectinload(Product.images), selectinload(Product.variants))


@router.get("/categories", response_model=list[CategoryOut])
def categories(db: DB):
    return db.scalars(select(Category).where(Category.active.is_(True)).order_by(Category.sort)).all()


@router.get("/products", response_model=list[ProductCard])
def products(
    db: DB,
    cat: str | None = None,
    mood: str | None = None,
    sort: Literal["featured", "popular", "new", "discount", "low", "high"] = "featured",
    q: Annotated[str | None, Query(max_length=80)] = None,
):
    query = select(Product).join(Category).where(on_sale(), Category.active.is_(True)).options(*LOAD)
    if cat:
        query = query.where(Product.category_id == cat)
    if mood:
        query = query.where(Product.mood == mood)
    # Every word must match somewhere: "red silk" finds red pieces that are also silk.
    # A word matches any of its spellings: "sari", "pattu" and "kanchipuram" find sarees, silk and Kanjivaram.
    fields = (
        Product.code,
        Product.name,
        Product.raga,
        Product.mood,
        Product.tag,
        Product.color,
        Product.material,
        Product.work,
        Product.pattern,
        cast(Product.details, String),
        cast(Product.occasions, String),
        Category.name,
    )
    for word in search.words(q):
        query = query.where(or_(*(f.ilike(f"%{t}%") for t in search.terms(word) for f in fields)))
    if sort == "popular":
        # Units ordered, cancelled orders excluded; never-ordered pieces fall back to the shop's own order.
        sold = (
            select(OrderItem.product_id, func.sum(OrderItem.qty).label("units"))
            .join(Order)
            .where(Order.status != "cancelled", shown(Order))
            .group_by(OrderItem.product_id)
            .subquery()
        )
        query = query.outerjoin(sold, sold.c.product_id == Product.id)
        order = (func.coalesce(sold.c.units, 0).desc(), Product.sort, Product.id)
    elif sort == "discount":
        saving = case((Product.mrp > Product.price, (Product.mrp - Product.price) * 1.0 / Product.mrp), else_=0)
        order = (saving.desc(), Product.sort)
    else:
        order = {
            "featured": (Product.sort, Product.id),
            "new": (Product.created_at.desc(), Product.id.desc()),
            "low": (Product.price,),
            "high": (Product.price.desc(),),
        }[sort]
    return db.scalars(query.order_by(*order)).all()


@router.get("/products/{slug}", response_model=ProductDetail)
def product(slug: str, db: DB):
    p = db.scalar(select(Product).where(Product.slug == slug, on_sale()).options(*LOAD))
    if not p:
        raise HTTPException(404, {"message": "Product not found."})
    return p


@router.get("/settings", response_model=PublicSettings)
def public_settings(db: DB):
    out = PublicSettings.model_validate(store_settings(db))
    out.online_payments = "" if payments.provider() == "off" else payments.provider()
    return out


@router.get("/products/{slug}/reviews", response_model=ReviewList)
def product_reviews(slug: str, db: DB):
    p = db.scalar(select(Product).where(Product.slug == slug, on_sale()))
    if not p:
        raise HTTPException(404, {"message": "Product not found."})
    average, count = reviews.summary(db, p.id)
    return {
        "average": average,
        "count": count,
        "reviews": [ReviewOut.model_validate(r) for r in reviews.latest(db, 50, p.id, best=True)],
    }


@router.get("/reviews", response_model=ReviewList)
def shop_reviews(db: DB, limit: Annotated[int, Query(ge=1, le=24)] = 8):
    """Shop-wide rating and the best reviews, for the home page."""
    average, count = reviews.summary(db)
    return {
        "average": average,
        "count": count,
        "reviews": [reviews.with_product(r) for r in reviews.latest(db, limit, best=True)],
    }
