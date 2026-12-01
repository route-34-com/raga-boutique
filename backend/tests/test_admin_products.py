from io import BytesIO

from PIL import Image


def jpeg_bytes():
    buf = BytesIO()
    Image.new("RGB", (2400, 3000), "pink").save(buf, "JPEG")
    return buf.getvalue()


def test_upload_create_and_adjust_stock(admin):
    r = admin.post("/api/admin/products/upload", files={"file": ("p.jpg", jpeg_bytes(), "image/jpeg")})
    assert r.status_code == 200, r.text
    url = r.json()["url"]
    body = {
        "code": "R900",
        "name": "Rani Pink Dupatta",
        "raga": "Kalyani",
        "category_id": "sarees",
        "price": 2400,
        "variants": [{"size": "ONE", "stock": 5}],
        "images": [url],
    }
    p = admin.post("/api/admin/products", json=body).json()
    assert p["slug"] == "kalyani" and p["total_stock"] == 5
    p = admin.post(f"/api/admin/products/{p['id']}/stock", json={"size": "ONE", "delta": -2}).json()
    assert p["total_stock"] == 3
    assert any(x["slug"] == "kalyani" for x in admin.get("/api/products").json())
    admin.patch(f"/api/admin/products/{p['id']}/active", json={"active": False})
    assert not any(x["slug"] == "kalyani" for x in admin.get("/api/products").json())


def test_mrp_below_price_rejected(admin):
    body = {
        "code": "R901",
        "name": "X",
        "category_id": "sarees",
        "price": 2400,
        "mrp": 2000,
        "variants": [{"size": "ONE", "stock": 1}],
        "images": ["/uploads/products/x.jpg"],
    }
    assert admin.post("/api/admin/products", json=body).status_code == 422


def test_non_image_upload_rejected(admin):
    r = admin.post("/api/admin/products/upload", files={"file": ("a.txt", b"hello", "text/plain")})
    assert r.status_code == 415


def test_product_codes(admin):
    first = admin.get("/api/admin/products").json()
    assert all(p["code"] for p in first) and len({p["code"] for p in first}) == len(first)
    suggested = admin.get("/api/admin/products/next-code").json()["code"]
    assert suggested not in {p["code"] for p in first}
    body = {
        "code": f" {suggested.lower()} ",
        "name": "Mango Yellow Kanjivaram",
        "category_id": "sarees",
        "price": 9000,
        "variants": [{"size": "ONE", "stock": 1}],
        "images": ["/uploads/products/x.jpg"],
    }
    made = admin.post("/api/admin/products", json=body)
    assert made.status_code == 201, made.text
    p = made.json()
    assert p["code"] == suggested
    assert admin.post("/api/admin/products", json=body | {"name": "Copy"}).status_code == 409
    assert admin.post("/api/admin/products", json=body | {"code": "R 1!"}).status_code == 422
    assert admin.post("/api/admin/products", json={k: v for k, v in body.items() if k != "code"}).status_code == 422
    put = admin.put(f"/api/admin/products/{p['id']}", json=body | {"code": suggested})
    assert put.status_code == 200, put.text
    found = admin.get("/api/products", params={"q": suggested.lower()}).json()
    assert [x["slug"] for x in found] == [p["slug"]]
    assert admin.get(f"/api/products/{p['slug']}").json()["code"] == suggested
