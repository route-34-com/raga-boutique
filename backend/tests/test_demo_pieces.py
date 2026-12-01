from fastapi.testclient import TestClient
from sqlalchemy import select

from app.core.db import SessionLocal
from app.main import app
from app.models import Product
from tests.test_orders import place

SETTINGS = {"free_ship_above": 5000, "ship_fee": 150, "low_stock_at": 2}


def make_yaman_demo():
    with SessionLocal() as db:
        db.get(Product, 1).demo = True
        db.commit()


def shop_slugs():
    return {p["slug"] for p in TestClient(app).get("/api/products").json()}


def test_demo_pieces_show_until_switched_off(admin, customer):
    make_yaman_demo()
    assert shop_slugs() == {"yaman", "megh"}
    assert admin.get("/api/admin/settings").json()["show_demo"] is True

    assert admin.put("/api/admin/settings", json={**SETTINGS, "show_demo": False}).status_code == 200
    assert shop_slugs() == {"megh"}
    assert TestClient(app).get("/api/products/yaman").status_code == 404
    assert TestClient(app).get("/p/yaman").status_code == 404
    assert place(customer, [{"product_id": 1, "qty": 1}]).status_code == 409
    assert {p["slug"]: p["demo"] for p in admin.get("/api/admin/products").json()} == {"yaman": True, "megh": False}

    admin.put("/api/admin/settings", json={**SETTINGS, "show_demo": True})
    assert shop_slugs() == {"yaman", "megh"}


def test_admin_sets_the_shop_order(admin):
    assert [p["slug"] for p in TestClient(app).get("/api/products").json()] == ["yaman", "megh"]
    assert admin.put("/api/admin/products/order", json={"ids": [2]}).status_code == 204
    assert [p["slug"] for p in TestClient(app).get("/api/products").json()] == ["megh", "yaman"]


def test_customers_cannot_set_the_order(customer):
    assert customer.put("/api/admin/products/order", json={"ids": [2, 1]}).status_code == 403


def test_home_picks_are_checked_and_published(admin):
    picks = {
        "edit": [2, None, 1],
        "moods": {"festive": 1},
        "hero_piece": 2,
        "band_category": "sarees",
        "text": {"feature_title": "Rain songs"},
    }
    r = admin.put("/api/admin/home", json=picks)
    assert r.status_code == 200, r.text
    home = TestClient(app).get("/api/settings").json()["home_picks"]
    assert (
        home["edit"] == [2, None, 1]
        and home["moods"] == {"festive": 1}
        and home["text"] == {"feature_title": "Rain songs"}
    )

    assert admin.put("/api/admin/home", json={"edit": [99]}).status_code == 422
    assert admin.put("/api/admin/home", json={"moods": {"dawn": 1}}).status_code == 422
    assert admin.put("/api/admin/home", json={"hero_image": "https://elsewhere.example/x.jpg"}).status_code == 422
    assert admin.put("/api/admin/home", json={"band_category": "nope"}).status_code == 422
    assert admin.put("/api/admin/home", json={"text": {"Bad Key!": "x"}}).status_code == 422


def test_demo_switch_hides_all_sample_data(admin, customer):
    from datetime import date

    from sqlalchemy import update

    from app.models import Expense, Order, Purchase, Review, Staff, User
    from tests.conftest import login

    today = date.today().isoformat()
    place(customer, [{"product_id": 1, "qty": 1}])
    real = login(TestClient(app), "9123456780")
    place(real, [{"product_id": 1, "qty": 1}])
    admin.post("/api/admin/expenses", json={"spent_on": today, "category": "Rent", "amount": 1500})
    admin.post(
        "/api/admin/purchases",
        json={"bought_on": today, "supplier": "Weavers", "product_id": 1, "qty": 1, "unit_cost": 5000},
    )
    admin.post("/api/admin/staff", json={"name": "Kala", "monthly_salary": 12000})
    with SessionLocal() as db:
        sample = db.scalar(select(User.id).where(User.phone == "+919876543210"))
        db.add(Review(product_id=1, user_id=sample, rating=5, comment="Lovely", name="Priya", city="Madurai"))
        db.flush()
        db.execute(update(User).where(User.id == sample).values(demo=True))
        db.execute(update(Order).where(Order.user_id == sample).values(demo=True))
        db.execute(update(Review).values(demo=True))
        for model in (Expense, Purchase, Staff):
            db.execute(update(model).values(demo=True))
        db.commit()

    def seen():
        month = today[:7]
        return {
            "orders": [o["phone"] for o in admin.get("/api/admin/orders").json()],
            "counts": admin.get("/api/admin/orders/counts").json()["all"],
            "today": admin.get("/api/admin/dashboard").json()["today"]["count"],
            "customers": {c["phone"] for c in admin.get("/api/admin/customers").json()} - {"+919000000001"},
            "reviews": len(admin.get("/api/admin/reviews").json()),
            "rating": TestClient(app).get("/api/products/yaman/reviews").json()["count"],
            "expenses": len(admin.get(f"/api/admin/expenses?month={month}").json()["items"]),
            "purchases": len(admin.get(f"/api/admin/purchases?month={month}").json()),
            "staff": len(admin.get("/api/admin/staff").json()),
        }

    everything = seen()
    assert everything == {
        "orders": ["+919123456780", "+919876543210"],
        "counts": 2,
        "today": 2,
        "customers": {"+919123456780", "+919876543210"},
        "reviews": 1,
        "rating": 1,
        "expenses": 1,
        "purchases": 1,
        "staff": 1,
    }
    admin.put("/api/admin/settings", json={**SETTINGS, "show_demo": False})
    assert seen() == {
        "orders": ["+919123456780"],
        "counts": 1,
        "today": 1,
        "customers": {"+919123456780"},
        "reviews": 0,
        "rating": 0,
        "expenses": 0,
        "purchases": 0,
        "staff": 0,
    }
    admin.put("/api/admin/settings", json={**SETTINGS, "show_demo": True})
    assert seen() == everything
