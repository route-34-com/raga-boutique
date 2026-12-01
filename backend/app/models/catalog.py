from datetime import datetime

from sqlalchemy import (
    JSON,
    Boolean,
    ColumnElement,
    DateTime,
    ForeignKey,
    Integer,
    LargeBinary,
    String,
    Text,
    UniqueConstraint,
    event,
    func,
    select,
)
from sqlalchemy.orm import Mapped, Session, mapped_column, relationship

from app.core.db import Base, TimestampMixin
from app.models.settings import StoreSettings

ONE_SIZE = "ONE"  # variant size for pieces that aren't sized (sarees)
CODE_PREFIX = "R"


class Category(Base):
    __tablename__ = "categories"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)  # slug, e.g. "sarees"
    name: Mapped[str] = mapped_column(String(80))
    sort: Mapped[int] = mapped_column(Integer, default=0)
    active: Mapped[bool] = mapped_column(Boolean, default=True)


class Product(TimestampMixin, Base):
    __tablename__ = "products"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(80), unique=True, index=True)
    code: Mapped[str] = mapped_column(String(12), unique=True)
    name: Mapped[str] = mapped_column(String(160))
    raga: Mapped[str] = mapped_column(String(60), default="")
    category_id: Mapped[str] = mapped_column(ForeignKey("categories.id"), index=True)
    mood: Mapped[str] = mapped_column(String(20), default="festive")
    price: Mapped[int] = mapped_column(Integer)  # whole rupees
    mrp: Mapped[int | None] = mapped_column(Integer)
    tag: Mapped[str] = mapped_column(String(30), default="")
    swatch: Mapped[str] = mapped_column(String(9), default="#c08040")
    raga_note: Mapped[str] = mapped_column(Text, default="")
    details: Mapped[list[str]] = mapped_column(JSON, default=list)
    care: Mapped[str] = mapped_column(Text, default="")
    # Shop filters. Free text so the owner can add new values; the shop lists whatever is in use.
    color: Mapped[str] = mapped_column(String(30), default="")
    material: Mapped[str] = mapped_column(String(40), default="")
    work: Mapped[str] = mapped_column(String(40), default="")
    pattern: Mapped[str] = mapped_column(String(40), default="")
    occasions: Mapped[list[str]] = mapped_column(JSON, default=list)
    active: Mapped[bool] = mapped_column(Boolean, default=True, index=True)
    # Starter catalogue pieces with stock photos; shown only while Admin → Settings → "Show demo pieces" is on.
    demo: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    sort: Mapped[int] = mapped_column(Integer, default=0)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    category: Mapped[Category] = relationship()
    images: Mapped[list["ProductImage"]] = relationship(order_by="ProductImage.position", cascade="all, delete-orphan")
    variants: Mapped[list["Variant"]] = relationship(order_by="Variant.sort", cascade="all, delete-orphan")

    @property
    def sized(self) -> bool:
        return any(v.size != ONE_SIZE for v in self.variants)

    @property
    def total_stock(self) -> int:
        return sum(v.stock for v in self.variants)


def next_code(db: Session, taken: list[str] = ()) -> str:
    """The next free product code (R1001, R1002…), said in videos and typed into the shop search."""
    with db.no_autoflush:
        codes = [*db.scalars(select(Product.code).where(Product.code.like(f"{CODE_PREFIX}%"))), *taken]
    nums = [int(c[len(CODE_PREFIX) :]) for c in codes if c and c[len(CODE_PREFIX) :].isdigit()]
    return f"{CODE_PREFIX}{max(nums, default=1000) + 1}"


@event.listens_for(Session, "before_flush")
def _give_codes(db: Session, *_):
    """New pieces saved without a code (the seed, imports, tests) get the next free one."""
    given: list[str] = []
    for p in db.new:
        if isinstance(p, Product) and not p.code:
            p.code = next_code(db, given)
            given.append(p.code)


def demo_shown() -> ColumnElement[bool]:
    """True while the shop's "Show demo" switch is on."""
    return func.coalesce(select(StoreSettings.show_demo).where(StoreSettings.id == 1).scalar_subquery(), True)


def shown(model) -> ColumnElement[bool]:
    """Rows to show: real ones always, sample (demo) ones only while "Show demo" is on."""
    return model.demo.is_(False) | demo_shown()


def on_sale() -> ColumnElement[bool]:
    """Pieces shoppers can see and buy: switched on, and not a demo piece while demo pieces are hidden."""
    show_demo = select(StoreSettings.show_demo).where(StoreSettings.id == 1).scalar_subquery()
    return Product.active.is_(True) & (Product.demo.is_(False) | func.coalesce(show_demo, True))


class ProductImage(Base):
    __tablename__ = "product_images"

    id: Mapped[int] = mapped_column(primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id", ondelete="CASCADE"), index=True)
    url: Mapped[str] = mapped_column(String(300))
    position: Mapped[int] = mapped_column(Integer, default=0)


class ImageFile(Base):
    """Photo bytes, used when IMAGE_STORE=db (hosts without a lasting disk). Served at /uploads/products/{name}."""

    __tablename__ = "image_files"

    name: Mapped[str] = mapped_column(String(80), primary_key=True)
    data: Mapped[bytes] = mapped_column(LargeBinary)


class Variant(Base):
    __tablename__ = "variants"
    __table_args__ = (UniqueConstraint("product_id", "size"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id", ondelete="CASCADE"), index=True)
    size: Mapped[str] = mapped_column(String(10), default=ONE_SIZE)
    stock: Mapped[int] = mapped_column(Integer, default=0)
    sort: Mapped[int] = mapped_column(Integer, default=0)
