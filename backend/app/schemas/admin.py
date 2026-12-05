from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

from app.schemas.order import OrderSummary

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
Short = Annotated[str, StringConstraints(strip_whitespace=True, max_length=60)]
Attr = Annotated[str, StringConstraints(strip_whitespace=True, max_length=40)]
PhotoUrl = Annotated[str, StringConstraints(pattern=r"^(/uploads/products/[0-9a-f]{32}\.jpg)?$")]
HomeText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=400)]


class AdminOrderRow(OrderSummary):
    customer_name: str
    address: dict
    phone: str
    payment_method: str
    payment_status: str
    payment_ref: str = ""


class StatusChange(BaseModel):
    status: str
    note: Annotated[str, StringConstraints(strip_whitespace=True, max_length=300)] = ""
    courier: Short = ""
    tracking_id: Short = ""


class DispatchItem(BaseModel):
    order_id: int
    courier: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]
    tracking_id: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]


class DispatchIn(BaseModel):
    items: list[DispatchItem] = Field(min_length=1, max_length=100)


class DispatchResult(BaseModel):
    order_id: int
    order_no: str
    ok: bool
    error: str = ""
    whatsapp_link: str = ""


class VariantIn(BaseModel):
    size: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=10)]
    stock: int = Field(ge=0, le=100_000)


class ProductIn(BaseModel):
    code: Annotated[str, StringConstraints(strip_whitespace=True, to_upper=True, max_length=20)]
    name: Name
    raga: Short = ""
    category_id: str
    mood: str = "festive"
    price: int = Field(gt=0)
    mrp: int | None = Field(default=None, ge=0)
    tag: Annotated[str, StringConstraints(strip_whitespace=True, max_length=30)] = ""
    swatch: Annotated[str, StringConstraints(pattern=r"^#[0-9a-fA-F]{6}$")] = "#c08040"
    raga_note: Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)] = ""
    details: list[Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)]] = []
    care: Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)] = ""
    active: bool = True
    color: Attr = ""
    material: Attr = ""
    work: Attr = ""
    pattern: Attr = ""
    occasions: list[Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=30)]] = Field(
        default=[], max_length=8
    )
    variants: list[VariantIn] = Field(min_length=1, max_length=12)
    images: list[Annotated[str, StringConstraints(pattern=r"^/uploads/products/[\w.-]+$")]] = Field(
        min_length=1, max_length=12
    )  # first is the cover


class StockAdjust(BaseModel):
    size: str
    delta: int = Field(ge=-1000, le=1000)


class ActiveToggle(BaseModel):
    active: bool


class ProductOrder(BaseModel):
    ids: list[int] = Field(min_length=1, max_length=5000)


class HomePicks(BaseModel):
    """Admin → Home page. Empty slots, photos and text fall back to the built-in home page."""

    # Five slots each; None lets the shop order fill that slot.
    just_in: list[int | None] = Field(default_factory=list, max_length=5)
    edit: list[int | None] = Field(default_factory=list, max_length=5)
    band: list[int | None] = Field(default_factory=list, max_length=5)
    band_category: Annotated[str, StringConstraints(max_length=40)] = ""
    moods: dict[Literal["dawn", "festive", "dusk", "bridal", "night", "monsoon"], int] = Field(default_factory=dict)
    hero_image: PhotoUrl = ""
    hero_inset_image: PhotoUrl = ""
    hero_piece: int | None = None
    feature_image: PhotoUrl = ""
    feature_piece: int | None = None
    # Headings and paragraphs by key, e.g. {"hero_eyebrow": "Pongal edit"}; see TEXT in pages/store/Home.tsx.
    text: dict[Annotated[str, StringConstraints(pattern=r"^[a-z0-9_]{1,40}$")], HomeText] = Field(
        default_factory=dict, max_length=80
    )

    def piece_ids(self) -> set[int]:
        return {i for i in (*self.just_in, *self.edit, *self.band, *self.moods.values()) if i} | {
            i for i in (self.hero_piece, self.feature_piece) if i
        }


class CategoryIn(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    active: bool = True


class CategoryPatch(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)] | None = None
    active: bool | None = None


class Reorder(BaseModel):
    ids: list[str]


Mobile10 = Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^(\d{10})?$")]
SocialUrl = Annotated[str, StringConstraints(strip_whitespace=True, max_length=200, pattern=r"^(https://\S+)?$")]


class CourierIn(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]
    # Where the tracking ID goes, e.g. https://www.dtdc.in/tracking?awb={id}. Empty = no link in messages.
    track_url: Annotated[
        str, StringConstraints(strip_whitespace=True, max_length=300, pattern=r"^(https?://\S*\{id\}\S*)?$")
    ] = ""


class SettingsIn(BaseModel):
    free_ship_above: int = Field(ge=0)
    ship_fee: int = Field(ge=0)
    low_stock_at: int = Field(ge=0)
    contact_phone: Mobile10 = ""
    contact_whatsapp: Mobile10 = ""
    contact_email: Annotated[
        str, StringConstraints(strip_whitespace=True, max_length=120, pattern=r"^([^@\s]+@[^@\s]+\.[^@\s]+)?$")
    ] = ""
    contact_address: Annotated[str, StringConstraints(strip_whitespace=True, max_length=300)] = ""
    contact_hours: Annotated[str, StringConstraints(strip_whitespace=True, max_length=120)] = ""
    instagram_url: SocialUrl = ""
    facebook_url: SocialUrl = ""
    youtube_url: SocialUrl = ""
    couriers: list[CourierIn] = Field(default_factory=list, max_length=20)
    brand_theme: Literal["plum", "cocoa"] = "plum"
    upi_id: Annotated[
        str, StringConstraints(strip_whitespace=True, max_length=60, pattern=r"^([\w.\-]{2,}@[A-Za-z]{2,})?$")
    ] = ""
    upi_name: Annotated[str, StringConstraints(strip_whitespace=True, max_length=60)] = ""


class AdminPhone(BaseModel):
    phone: Annotated[str, StringConstraints(pattern=r"^[6-9]\d{9}$")]
