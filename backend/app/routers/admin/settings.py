from fastapi import APIRouter, HTTPException
from sqlalchemy import select

from app.core.deps import DB, Admin, SuperAdmin, is_super_admin
from app.models import Category, Product, ProductImage, StoreSettings, User
from app.schemas.admin import AdminPhone, HomePicks, SettingsIn
from app.services import payments
from app.services.images import delete_product_image
from app.services.orders import store_settings

router = APIRouter()


@router.get("/settings")
def get_settings(_: Admin, db: DB):
    s = store_settings(db)
    empty = {
        "free_ship_above": 0,
        "ship_fee": 0,
        "low_stock_at": 0,
        "couriers": [],
        "brand_theme": "plum",
        "show_demo": False,
    }
    return {
        **{k: getattr(s, k) or empty.get(k, "") for k in SettingsIn.model_fields},
        "online_payments": payments.mode(),
    }


@router.put("/settings")
def put_settings(body: SettingsIn, _: Admin, db: DB):
    s = db.get(StoreSettings, 1) or StoreSettings(id=1)
    for k, v in body.model_dump().items():
        setattr(s, k, v)
    db.merge(s)
    db.commit()
    return body


@router.get("/home", response_model=HomePicks)
def get_home(_: Admin, db: DB):
    return HomePicks.model_validate(store_settings(db).home_picks or {})


@router.put("/home", response_model=HomePicks)
def put_home(body: HomePicks, _: Admin, db: DB):
    ids = body.piece_ids()
    if body.band_category and not db.get(Category, body.band_category):
        raise HTTPException(422, {"message": "Pick a valid category for the last row."})
    found = {p.id: p for p in db.scalars(select(Product).where(Product.id.in_(ids)))}
    if missing := ids - found.keys():
        raise HTTPException(422, {"message": f"Piece {min(missing)} no longer exists. Reload and pick again."})
    for mood, pid in body.moods.items():
        if found[pid].mood != mood:
            raise HTTPException(422, {"message": f"{found[pid].name} isn't a {mood} piece. Change its mood first."})
    s = db.get(StoreSettings, 1) or StoreSettings(id=1)
    old = {v for k, v in (s.home_picks or {}).items() if k.endswith("_image") and v}
    s.home_picks = body.model_dump()
    db.merge(s)
    db.commit()
    in_use = {v for k, v in body.model_dump().items() if k.endswith("_image") and v}
    shared = set(db.scalars(select(ProductImage.url).where(ProductImage.url.in_(old - in_use))))
    for url in old - in_use - shared:
        delete_product_image(url)
    return body


@router.get("/admins")
def list_admins(me: Admin, db: DB):
    return [
        {"id": u.id, "phone": u.phone, "name": u.name, "is_you": u.id == me.id, "is_super": is_super_admin(u)}
        for u in db.scalars(select(User).where(User.is_admin.is_(True)).order_by(User.id))
    ]


@router.post("/admins", status_code=201)
def add_admin(body: AdminPhone, _: SuperAdmin, db: DB):
    phone = "+91" + body.phone
    user = db.scalar(select(User).where(User.phone == phone)) or User(phone=phone)
    user.is_admin = True
    db.add(user)
    db.commit()
    return {"ok": True}


@router.delete("/admins/{user_id}", status_code=204)
def remove_admin(user_id: int, me: SuperAdmin, db: DB):
    if user_id == me.id:
        raise HTTPException(409, {"message": "You can't remove yourself."})
    if u := db.get(User, user_id):
        if is_super_admin(u):
            raise HTTPException(409, {"message": "Super admins can't be removed."})
        u.is_admin = False
        db.commit()
