from sqlalchemy import JSON, Boolean, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class StoreSettings(Base):
    """Single row (id = 1)."""

    __tablename__ = "store_settings"

    id: Mapped[int] = mapped_column(primary_key=True, default=1)
    free_ship_above: Mapped[int] = mapped_column(Integer, default=5000)
    ship_fee: Mapped[int] = mapped_column(Integer, default=150)
    low_stock_at: Mapped[int] = mapped_column(Integer, default=2)
    # Shown in the footer, the Story page and on orders. Edited under Admin → Settings.
    contact_phone: Mapped[str] = mapped_column(String(20), default="")
    contact_whatsapp: Mapped[str] = mapped_column(String(20), default="")
    contact_email: Mapped[str] = mapped_column(String(120), default="")
    contact_address: Mapped[str] = mapped_column(String(300), default="")
    contact_hours: Mapped[str] = mapped_column(String(120), default="")
    instagram_url: Mapped[str] = mapped_column(String(200), default="")
    facebook_url: Mapped[str] = mapped_column(String(200), default="")
    # [{"name": "DTDC", "track_url": "https://www.dtdc.in/tracking?awb={id}"}], edited under Admin → Settings.
    couriers: Mapped[list] = mapped_column(JSON, default=list, server_default="[]")
    # "plum" (the Instagram logo colour) or "cocoa" (the original brown). Switched under Admin → Settings.
    brand_theme: Mapped[str] = mapped_column(String(10), default="plum", server_default="plum")
    # The shop's UPI ID and payee name for "Pay now with UPI" at checkout. Empty = the option is hidden.
    upi_id: Mapped[str] = mapped_column(String(60), default="", server_default="")
    upi_name: Mapped[str] = mapped_column(String(60), default="", server_default="")
    # Off hides the starter catalogue's demo pieces from the shop; the shop's own pieces always show.
    show_demo: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    # Pieces the admin pinned to the home page: {"just_in": [ids], "edit": [ids], "moods": {"dawn": id}}.
    # Anything left empty, hidden or deleted falls back to the shop order.
    home_picks: Mapped[dict] = mapped_column(JSON, default=dict, server_default="{}")
