from datetime import datetime

from app.schemas.common import Out


class CategoryOut(Out):
    id: str
    name: str
    sort: int
    active: bool


class ImageOut(Out):
    id: int
    url: str


class VariantOut(Out):
    size: str
    stock: int


class ProductCard(Out):
    id: int
    slug: str
    code: str = ""
    name: str
    raga: str
    category_id: str
    mood: str
    price: int
    mrp: int | None
    tag: str
    swatch: str
    images: list[ImageOut]
    variants: list[VariantOut]
    total_stock: int
    color: str = ""
    material: str = ""
    work: str = ""
    pattern: str = ""
    occasions: list[str] = []
    created_at: datetime


class ProductDetail(ProductCard):
    raga_note: str
    details: list[str]
    care: str


class PublicSettings(Out):
    free_ship_above: int
    ship_fee: int
    contact_phone: str = ""
    contact_whatsapp: str = ""
    contact_email: str = ""
    contact_address: str = ""
    contact_hours: str = ""
    instagram_url: str = ""
    facebook_url: str = ""
    youtube_url: str = ""
    brand_theme: str = "plum"
    upi_id: str = ""
    upi_name: str = ""
    online_payments: str = ""  # "razorpay", "demo" or "" (off)
    home_picks: dict = {}  # pieces the admin pinned to the home page
    couriers: list[dict] = []  # [{name, track_url}], so a customer's order page can link to the courier's tracking
