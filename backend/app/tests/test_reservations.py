"""Тесты бронирования и резервирования остатков."""
from datetime import datetime, timedelta, timezone

from app.models import StockReservation, ReservationStatus
from app.tests.conftest import login_as, make_user


def _add_to_cart(client, headers, gift_set_id, quantity=1):
    response = client.post(
        "/cart/items",
        json={"gift_set_id": gift_set_id, "quantity": quantity},
        headers=headers,
    )
    assert response.status_code == 201, response.text


def test_reservation_requires_auth(client):
    response = client.post("/reservations")
    assert response.status_code == 401


def test_reservation_empty_cart_400(client, db_session, seed_catalog):
    make_user(db_session, "user@test.ru")
    headers = login_as(client, "user@test.ru")
    response = client.post("/reservations", headers=headers)
    assert response.status_code == 400


def test_create_reservation_success(client, db_session, seed_catalog):
    make_user(db_session, "user@test.ru")
    headers = login_as(client, "user@test.ru")
    _add_to_cart(client, headers, seed_catalog["gift_set"].id, 3)

    response = client.post("/reservations", headers=headers)
    assert response.status_code == 201
    body = response.json()
    assert "reservation_token" in body
    assert "expires_at" in body
    assert len(body["items"]) == 1
    assert body["items"][0]["quantity"] == 3


def test_reservation_blocks_others_availability(client, db_session, seed_catalog):
    """
    Алиса бронирует 30 наборов из 50. Доступность для Боба становится 20.
    """
    make_user(db_session, "alice@test.ru")
    make_user(db_session, "bob@test.ru")

    headers_alice = login_as(client, "alice@test.ru")
    _add_to_cart(client, headers_alice, seed_catalog["gift_set"].id, 30)
    response = client.post("/reservations", headers=headers_alice)
    assert response.status_code == 201

    # Боб смотрит каталог
    response = client.get("/catalog/sets")
    assert response.json()[0]["available"] == 20


def test_reservation_fails_when_insufficient_stock(client, db_session, seed_catalog):
    """Алиса забронировала 50 (всё). Боб пробует 1 — должен получить 409."""
    make_user(db_session, "alice@test.ru")
    make_user(db_session, "bob@test.ru")

    headers_alice = login_as(client, "alice@test.ru")
    _add_to_cart(client, headers_alice, seed_catalog["gift_set"].id, 50)
    client.post("/reservations", headers=headers_alice)

    headers_bob = login_as(client, "bob@test.ru")
    _add_to_cart(client, headers_bob, seed_catalog["gift_set"].id, 1)
    response = client.post("/reservations", headers=headers_bob)
    assert response.status_code == 409


def test_get_reservation_status_returns_seconds_left(client, db_session, seed_catalog):
    make_user(db_session, "user@test.ru")
    headers = login_as(client, "user@test.ru")
    _add_to_cart(client, headers, seed_catalog["gift_set"].id, 1)
    response = client.post("/reservations", headers=headers)
    token = response.json()["reservation_token"]

    response = client.get(f"/reservations/{token}", headers=headers)
    assert response.status_code == 200
    body = response.json()
    # 20 минут = 1200 секунд, минус доли секунд на тест
    assert 1100 < body["seconds_left"] <= 1200
    assert body["status"] == "active"


def test_cancel_reservation_releases_stock(client, db_session, seed_catalog):
    make_user(db_session, "alice@test.ru")
    headers_alice = login_as(client, "alice@test.ru")
    _add_to_cart(client, headers_alice, seed_catalog["gift_set"].id, 30)

    response = client.post("/reservations", headers=headers_alice)
    token = response.json()["reservation_token"]

    # Доступно 20
    response = client.get("/catalog/sets")
    assert response.json()[0]["available"] == 20

    # Отменили — доступно снова 50
    response = client.delete(f"/reservations/{token}", headers=headers_alice)
    assert response.status_code == 204

    response = client.get("/catalog/sets")
    assert response.json()[0]["available"] == 50


def test_cannot_access_other_users_reservation(client, db_session, seed_catalog):
    make_user(db_session, "alice@test.ru")
    make_user(db_session, "bob@test.ru")

    headers_alice = login_as(client, "alice@test.ru")
    _add_to_cart(client, headers_alice, seed_catalog["gift_set"].id, 1)
    token = client.post("/reservations", headers=headers_alice).json()[
        "reservation_token"
    ]

    headers_bob = login_as(client, "bob@test.ru")
    response = client.get(f"/reservations/{token}", headers=headers_bob)
    assert response.status_code == 404  # для Боба этой брони не существует


def test_expired_reservation_does_not_block_stock(client, db_session, seed_catalog):
    """Просроченная бронь не должна вычитаться из доступного остатка."""
    user = make_user(db_session, "alice@test.ru")
    # Создаём бронь напрямую в БД с истёкшим временем
    expired_reservation = StockReservation(
        reservation_token="EXPIRED-TOKEN-XX",
        user_id=user.id,
        gift_set_id=seed_catalog["gift_set"].id,
        quantity=30,
        status=ReservationStatus.ACTIVE,
        expires_at=datetime.now(timezone.utc) - timedelta(minutes=1),
    )
    db_session.add(expired_reservation)
    db_session.commit()

    response = client.get("/catalog/sets")
    # Хотя статус всё ещё ACTIVE, время истекло — должно быть 50, не 20
    assert response.json()[0]["available"] == 50


def test_cleanup_expired_marks_reservations(client, db_session, seed_catalog):
    user = make_user(db_session, "alice@test.ru")
    admin = make_user(db_session, "admin@test.ru", role=__import__("app.models", fromlist=["UserRole"]).UserRole.ADMIN)

    db_session.add(StockReservation(
        reservation_token="OLD-1",
        user_id=user.id,
        gift_set_id=seed_catalog["gift_set"].id,
        quantity=5,
        status=ReservationStatus.ACTIVE,
        expires_at=datetime.now(timezone.utc) - timedelta(minutes=5),
    ))
    db_session.commit()

    headers = login_as(client, "admin@test.ru")
    response = client.post("/admin/cleanup-reservations", headers=headers)
    assert response.status_code == 200
    assert response.json()["expired_count"] == 1


def test_cleanup_requires_admin(client, db_session, seed_catalog):
    make_user(db_session, "user@test.ru")
    headers = login_as(client, "user@test.ru")
    response = client.post("/admin/cleanup-reservations", headers=headers)
    assert response.status_code == 403
