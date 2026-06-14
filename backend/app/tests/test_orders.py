"""Тесты оформления заказа."""
from app.models import ComponentStockMovement, StockMovementType
from app.tests.conftest import login_as, make_user


def _make_active_reservation(client, headers, gift_set_id, qty=1):
    client.post(
        "/cart/items",
        json={"gift_set_id": gift_set_id, "quantity": qty},
        headers=headers,
    )
    response = client.post("/reservations", headers=headers)
    return response.json()["reservation_token"]


def _order_payload(token: str) -> dict:
    return {
        "reservation_token": token,
        "full_name": "Иван Иванов",
        "email": "ivan@buyer.ru",
        "phone": "+7 999 123 45 67",
        "delivery_address": "г. Москва, ул. Тверская, д.1, кв.10",
        "delivery_method": "sdek",
        "notes": "Позвонить за час до доставки",
    }


def test_create_order_requires_auth(client, seed_catalog):
    response = client.post(
        "/orders",
        json=_order_payload("fake-token-12345678"),
    )
    assert response.status_code == 401


def test_create_order_invalid_token_404(client, db_session, seed_catalog):
    make_user(db_session, "user@test.ru")
    headers = login_as(client, "user@test.ru")

    response = client.post(
        "/orders",
        json=_order_payload("invalid-token-1234"),
        headers=headers,
    )
    assert response.status_code == 404


def test_create_order_success(client, db_session, seed_catalog):
    make_user(db_session, "user@test.ru")
    headers = login_as(client, "user@test.ru")
    token = _make_active_reservation(client, headers, seed_catalog["gift_set"].id, 2)

    response = client.post("/orders", json=_order_payload(token), headers=headers)
    assert response.status_code == 201
    body = response.json()

    assert body["status"] == "new"
    assert float(body["total_amount"]) == 2000  # 2 × 1000
    assert len(body["items"]) == 1
    assert body["items"][0]["quantity"] == 2
    assert body["order_number"].startswith("ORD-")


def test_create_order_writes_off_components(client, db_session, seed_catalog):
    """После оформления заказа на 5 наборов остатки компонентов −5."""
    make_user(db_session, "user@test.ru")
    headers = login_as(client, "user@test.ru")
    token = _make_active_reservation(client, headers, seed_catalog["gift_set"].id, 5)

    client.post("/orders", json=_order_payload(token), headers=headers)

    pled_id = seed_catalog["pled"].id
    sum_pled = (
        db_session.query(ComponentStockMovement)
        .filter(ComponentStockMovement.component_id == pled_id)
        .all()
    )
    total_pled = sum(m.quantity for m in sum_pled)
    assert total_pled == 45  # было 50, оформили 5 наборов с 1 пледом


def test_create_order_clears_cart(client, db_session, seed_catalog):
    make_user(db_session, "user@test.ru")
    headers = login_as(client, "user@test.ru")
    token = _make_active_reservation(client, headers, seed_catalog["gift_set"].id, 1)

    client.post("/orders", json=_order_payload(token), headers=headers)

    response = client.get("/cart", headers=headers)
    assert response.json()["items"] == []


def test_create_order_marks_reservation_converted(client, db_session, seed_catalog):
    make_user(db_session, "user@test.ru")
    headers = login_as(client, "user@test.ru")
    token = _make_active_reservation(client, headers, seed_catalog["gift_set"].id, 1)

    client.post("/orders", json=_order_payload(token), headers=headers)

    # Получим статус брони
    response = client.get(f"/reservations/{token}", headers=headers)
    assert response.json()["status"] == "converted"


def test_cannot_use_same_reservation_twice(client, db_session, seed_catalog):
    make_user(db_session, "user@test.ru")
    headers = login_as(client, "user@test.ru")
    token = _make_active_reservation(client, headers, seed_catalog["gift_set"].id, 1)

    response = client.post("/orders", json=_order_payload(token), headers=headers)
    assert response.status_code == 201

    response = client.post("/orders", json=_order_payload(token), headers=headers)
    assert response.status_code == 409  # бронь уже не активна


def test_my_orders_returns_only_mine(client, db_session, seed_catalog):
    make_user(db_session, "alice@test.ru")
    make_user(db_session, "bob@test.ru")
    gift_set_id = seed_catalog["gift_set"].id

    # Алиса оформляет один заказ
    headers_alice = login_as(client, "alice@test.ru")
    token = _make_active_reservation(client, headers_alice, gift_set_id, 1)
    client.post("/orders", json=_order_payload(token), headers=headers_alice)

    # Боб оформляет другой
    headers_bob = login_as(client, "bob@test.ru")
    token_bob = _make_active_reservation(client, headers_bob, gift_set_id, 2)
    client.post("/orders", json=_order_payload(token_bob), headers=headers_bob)

    # Алиса видит только свой
    response = client.get("/me/orders", headers=headers_alice)
    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1


def test_my_order_detail_404_for_others(client, db_session, seed_catalog):
    make_user(db_session, "alice@test.ru")
    make_user(db_session, "bob@test.ru")

    headers_alice = login_as(client, "alice@test.ru")
    token = _make_active_reservation(client, headers_alice, seed_catalog["gift_set"].id, 1)
    response = client.post("/orders", json=_order_payload(token), headers=headers_alice)
    order_id = response.json()["id"]

    headers_bob = login_as(client, "bob@test.ru")
    response = client.get(f"/me/orders/{order_id}", headers=headers_bob)
    assert response.status_code == 404
