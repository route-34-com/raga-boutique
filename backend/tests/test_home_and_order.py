from fastapi.testclient import TestClient

from app.main import app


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
