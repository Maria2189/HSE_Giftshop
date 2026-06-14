"""Тесты управления заказами в админке и интерфейса сборщика."""
from app.models import UserRole
from app.tests.conftest import login_as, make_user


def _make_order(client, db_session, seed_catalog, buyer_email="buyer@test.ru"):
    """Создаёт тестовый заказ от имени покупателя. Возвращает order_id."""
    make_user(db_session, buyer_email)
    headers = login_as(client, buyer_email)
    gift_set_id = seed_catalog["gift_set"].id

    client.post(
        "/cart/items",
        json={"gift_set_id": gift_set_id, "quantity": 1},
        headers=headers,
    )
    token = client.post("/reservations", headers=headers).json()["reservation_token"]
    response = client.post(
        "/orders",
        json={
            "reservation_token": token,
            "full_name": "Иван Иванов",
            "email": "ivan@test.ru",
            "phone": "+7 999 000 00 00",
            "delivery_address": "Москва, ул. Тестовая, 1",
            "delivery_method": "sdek",
        },
        headers=headers,
    )
    assert response.status_code == 201, response.text
    return response.json()["id"]


# ====== Список заказов ======

def test_admin_list_orders(client, db_session, seed_catalog):
    order_id = _make_order(client, db_session, seed_catalog)

    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")

    response = client.get("/admin/orders", headers=headers)
    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["id"] == order_id


def test_admin_filter_orders_by_status(client, db_session, seed_catalog):
    _make_order(client, db_session, seed_catalog)

    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")

    response = client.get("/admin/orders?status=new", headers=headers)
    assert len(response.json()) == 1

    response = client.get("/admin/orders?status=delivered", headers=headers)
    assert len(response.json()) == 0


def test_buyer_cannot_list_all_orders(client, db_session, seed_catalog):
    make_user(db_session, "buyer@test.ru")
    headers = login_as(client, "buyer@test.ru")
    response = client.get("/admin/orders", headers=headers)
    assert response.status_code == 403


# ====== Смена статуса ======

def test_admin_can_transition_new_to_assembly(client, db_session, seed_catalog):
    order_id = _make_order(client, db_session, seed_catalog)

    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")

    response = client.patch(
        f"/admin/orders/{order_id}/status",
        json={"new_status": "assembly", "note": "Готов к сборке"},
        headers=headers,
    )
    assert response.status_code == 200
    assert response.json()["status"] == "assembly"


def test_admin_cannot_skip_to_delivered(client, db_session, seed_catalog):
    order_id = _make_order(client, db_session, seed_catalog)

    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")

    response = client.patch(
        f"/admin/orders/{order_id}/status",
        json={"new_status": "delivered"},
        headers=headers,
    )
    assert response.status_code == 409  # переход не разрешён


def test_admin_can_cancel_from_new(client, db_session, seed_catalog):
    order_id = _make_order(client, db_session, seed_catalog)

    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")

    response = client.patch(
        f"/admin/orders/{order_id}/status",
        json={"new_status": "cancelled", "note": "Отменён по запросу клиента"},
        headers=headers,
    )
    assert response.status_code == 200


def test_status_history_records_transitions(client, db_session, seed_catalog):
    order_id = _make_order(client, db_session, seed_catalog)

    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")

    client.patch(
        f"/admin/orders/{order_id}/status",
        json={"new_status": "assembly"},
        headers=headers,
    )
    client.patch(
        f"/admin/orders/{order_id}/status",
        json={"new_status": "cancelled"},
        headers=headers,
    )

    response = client.get(f"/admin/orders/{order_id}/history", headers=headers)
    assert response.status_code == 200
    history = response.json()
    # 1 запись от создания + 2 от админа
    assert len(history) == 3
    statuses = [h["status"] for h in history]
    assert statuses == ["new", "assembly", "cancelled"]


# ====== Интерфейс сборщика ======

def test_warehouse_sees_assembly_queue(client, db_session, seed_catalog):
    order_id = _make_order(client, db_session, seed_catalog)

    # Админ переводит в сборку
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers_admin = login_as(client, "admin@test.ru")
    client.patch(
        f"/admin/orders/{order_id}/status",
        json={"new_status": "assembly"},
        headers=headers_admin,
    )

    # Сборщик заходит на свой интерфейс
    make_user(db_session, "wh@test.ru", role=UserRole.WAREHOUSE)
    headers_wh = login_as(client, "wh@test.ru")
    response = client.get("/warehouse/assembly", headers=headers_wh)
    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["id"] == order_id


def test_warehouse_pack_assembly_order(client, db_session, seed_catalog):
    order_id = _make_order(client, db_session, seed_catalog)

    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers_admin = login_as(client, "admin@test.ru")
    client.patch(
        f"/admin/orders/{order_id}/status",
        json={"new_status": "assembly"},
        headers=headers_admin,
    )

    make_user(db_session, "wh@test.ru", role=UserRole.WAREHOUSE)
    headers_wh = login_as(client, "wh@test.ru")
    response = client.post(
        f"/warehouse/assembly/{order_id}/pack",
        json={"note": "Упаковано в коробку №42"},
        headers=headers_wh,
    )
    assert response.status_code == 200
    assert response.json()["status"] == "packed"


def test_warehouse_cannot_pack_new_order(client, db_session, seed_catalog):
    """Заказ в статусе NEW (не assembly) — нельзя сразу упаковать."""
    order_id = _make_order(client, db_session, seed_catalog)

    make_user(db_session, "wh@test.ru", role=UserRole.WAREHOUSE)
    headers = login_as(client, "wh@test.ru")
    response = client.post(
        f"/warehouse/assembly/{order_id}/pack",
        json={},
        headers=headers,
    )
    assert response.status_code == 409


def test_warehouse_cannot_change_status_directly(client, db_session, seed_catalog):
    """Сборщик не имеет доступа к /admin/orders/{id}/status."""
    order_id = _make_order(client, db_session, seed_catalog)

    make_user(db_session, "wh@test.ru", role=UserRole.WAREHOUSE)
    headers = login_as(client, "wh@test.ru")
    response = client.patch(
        f"/admin/orders/{order_id}/status",
        json={"new_status": "shipped"},
        headers=headers,
    )
    assert response.status_code == 403


def test_buyer_cannot_access_warehouse(client, db_session, seed_catalog):
    make_user(db_session, "buyer@test.ru")
    headers = login_as(client, "buyer@test.ru")
    response = client.get("/warehouse/assembly", headers=headers)
    assert response.status_code == 403


# ====== Тесты роли OWNER (владелец имеет полный доступ) ======

def test_owner_can_change_order_status(client, db_session, seed_catalog):
    """Владелец имеет те же полномочия по статусам, что и админ."""
    order_id = _make_order(client, db_session, seed_catalog)

    make_user(db_session, "owner@test.ru", role=UserRole.OWNER)
    headers = login_as(client, "owner@test.ru")

    response = client.patch(
        f"/admin/orders/{order_id}/status",
        json={"new_status": "assembly"},
        headers=headers,
    )
    assert response.status_code == 200
    assert response.json()["status"] == "assembly"


def test_owner_can_list_orders(client, db_session, seed_catalog):
    _make_order(client, db_session, seed_catalog)

    make_user(db_session, "owner@test.ru", role=UserRole.OWNER)
    headers = login_as(client, "owner@test.ru")

    response = client.get("/admin/orders", headers=headers)
    assert response.status_code == 200
    assert len(response.json()) == 1


def test_owner_can_pack_order(client, db_session, seed_catalog):
    """Владелец может выполнять и операции сборщика."""
    order_id = _make_order(client, db_session, seed_catalog)

    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers_admin = login_as(client, "admin@test.ru")
    client.patch(
        f"/admin/orders/{order_id}/status",
        json={"new_status": "assembly"},
        headers=headers_admin,
    )

    make_user(db_session, "owner@test.ru", role=UserRole.OWNER)
    headers_owner = login_as(client, "owner@test.ru")
    response = client.post(
        f"/warehouse/assembly/{order_id}/pack",
        json={"note": "Лично проверил"},
        headers=headers_owner,
    )
    assert response.status_code == 200
    assert response.json()["status"] == "packed"
