"""Тесты корзины."""
from app.models import UserRole
from app.tests.conftest import login_as, make_user


def test_cart_requires_auth(client, seed_catalog):
    response = client.get("/cart")
    assert response.status_code == 401


def test_empty_cart_initially(client, db_session, seed_catalog):
    make_user(db_session, "user1@test.ru")
    headers = login_as(client, "user1@test.ru")

    response = client.get("/cart", headers=headers)
    assert response.status_code == 200
    body = response.json()
    assert body["items"] == []
    assert float(body["total"]) == 0


def test_add_to_cart_creates_item(client, db_session, seed_catalog):
    make_user(db_session, "user1@test.ru")
    headers = login_as(client, "user1@test.ru")
    gift_set_id = seed_catalog["gift_set"].id

    response = client.post(
        "/cart/items",
        json={"gift_set_id": gift_set_id, "quantity": 2},
        headers=headers,
    )
    assert response.status_code == 201
    body = response.json()
    assert len(body["items"]) == 1
    assert body["items"][0]["quantity"] == 2
    assert float(body["total"]) == 2000  # 2 × 1000


def test_add_same_item_twice_increases_quantity(client, db_session, seed_catalog):
    make_user(db_session, "user1@test.ru")
    headers = login_as(client, "user1@test.ru")
    gift_set_id = seed_catalog["gift_set"].id

    client.post(
        "/cart/items",
        json={"gift_set_id": gift_set_id, "quantity": 1},
        headers=headers,
    )
    response = client.post(
        "/cart/items",
        json={"gift_set_id": gift_set_id, "quantity": 3},
        headers=headers,
    )
    body = response.json()
    assert len(body["items"]) == 1  # одна позиция
    assert body["items"][0]["quantity"] == 4  # 1 + 3


def test_update_quantity(client, db_session, seed_catalog):
    make_user(db_session, "user1@test.ru")
    headers = login_as(client, "user1@test.ru")
    gift_set_id = seed_catalog["gift_set"].id
    client.post(
        "/cart/items",
        json={"gift_set_id": gift_set_id, "quantity": 1},
        headers=headers,
    )

    response = client.put(
        f"/cart/items/{gift_set_id}",
        json={"quantity": 5},
        headers=headers,
    )
    assert response.status_code == 200
    assert response.json()["items"][0]["quantity"] == 5


def test_update_quantity_to_zero_removes_item(client, db_session, seed_catalog):
    make_user(db_session, "user1@test.ru")
    headers = login_as(client, "user1@test.ru")
    gift_set_id = seed_catalog["gift_set"].id
    client.post(
        "/cart/items",
        json={"gift_set_id": gift_set_id, "quantity": 1},
        headers=headers,
    )

    response = client.put(
        f"/cart/items/{gift_set_id}",
        json={"quantity": 0},
        headers=headers,
    )
    assert response.status_code == 200
    assert response.json()["items"] == []


def test_remove_from_cart(client, db_session, seed_catalog):
    make_user(db_session, "user1@test.ru")
    headers = login_as(client, "user1@test.ru")
    gift_set_id = seed_catalog["gift_set"].id
    client.post(
        "/cart/items",
        json={"gift_set_id": gift_set_id, "quantity": 2},
        headers=headers,
    )

    response = client.delete(f"/cart/items/{gift_set_id}", headers=headers)
    assert response.status_code == 200
    assert response.json()["items"] == []


def test_clear_cart(client, db_session, seed_catalog):
    make_user(db_session, "user1@test.ru")
    headers = login_as(client, "user1@test.ru")
    gift_set_id = seed_catalog["gift_set"].id
    client.post(
        "/cart/items",
        json={"gift_set_id": gift_set_id, "quantity": 2},
        headers=headers,
    )

    response = client.delete("/cart", headers=headers)
    assert response.status_code == 204

    response = client.get("/cart", headers=headers)
    assert response.json()["items"] == []


def test_cart_is_isolated_per_user(client, db_session, seed_catalog):
    make_user(db_session, "alice@test.ru")
    make_user(db_session, "bob@test.ru")
    gift_set_id = seed_catalog["gift_set"].id

    headers_alice = login_as(client, "alice@test.ru")
    client.post(
        "/cart/items",
        json={"gift_set_id": gift_set_id, "quantity": 5},
        headers=headers_alice,
    )

    headers_bob = login_as(client, "bob@test.ru")
    response = client.get("/cart", headers=headers_bob)
    assert response.json()["items"] == []  # Bob свою корзину видит, не Alice

    response = client.get("/cart", headers=headers_alice)
    assert len(response.json()["items"]) == 1


def test_add_unpublished_set_fails(client, db_session, seed_catalog):
    seed_catalog["gift_set"].is_published = False
    db_session.commit()

    make_user(db_session, "user1@test.ru")
    headers = login_as(client, "user1@test.ru")

    response = client.post(
        "/cart/items",
        json={"gift_set_id": seed_catalog["gift_set"].id, "quantity": 1},
        headers=headers,
    )
    assert response.status_code == 400
