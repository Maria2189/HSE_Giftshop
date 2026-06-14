"""Тесты CRUD-эндпоинтов админки."""
from app.models import UserRole
from app.tests.conftest import login_as, make_user


# ====== Категории ======

def test_create_category_requires_admin(client, db_session):
    make_user(db_session, "buyer@test.ru")
    headers = login_as(client, "buyer@test.ru")
    response = client.post(
        "/admin/categories",
        json={"name": "Тест", "slug": "test"},
        headers=headers,
    )
    assert response.status_code == 403


def test_admin_can_create_category(client, db_session):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    response = client.post(
        "/admin/categories",
        json={"name": "Новая", "slug": "new", "description": "Описание"},
        headers=headers,
    )
    assert response.status_code == 201
    assert response.json()["slug"] == "new"


def test_create_category_with_duplicate_slug_fails(client, db_session, seed_catalog):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    response = client.post(
        "/admin/categories",
        json={"name": "Дубль", "slug": "for-couple"},
        headers=headers,
    )
    assert response.status_code == 409


def test_update_category(client, db_session, seed_catalog):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    cat_id = seed_catalog["category"].id
    response = client.put(
        f"/admin/categories/{cat_id}",
        json={"name": "Изменённое название"},
        headers=headers,
    )
    assert response.status_code == 200
    assert response.json()["name"] == "Изменённое название"


def test_delete_category_with_sets_fails(client, db_session, seed_catalog):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    cat_id = seed_catalog["category"].id
    response = client.delete(f"/admin/categories/{cat_id}", headers=headers)
    assert response.status_code == 409  # на категорию ссылается набор


# ====== Поставщики ======

def test_admin_can_create_supplier(client, db_session):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    response = client.post(
        "/admin/suppliers",
        json={
            "name": "Тестовый поставщик",
            "contact_email": "supp@test.ru",
            "contact_phone": "+7 999 000 00 00",
        },
        headers=headers,
    )
    assert response.status_code == 201
    assert response.json()["name"] == "Тестовый поставщик"


def test_list_suppliers(client, db_session):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    client.post(
        "/admin/suppliers",
        json={"name": "Поставщик А"},
        headers=headers,
    )
    client.post(
        "/admin/suppliers",
        json={"name": "Поставщик Б"},
        headers=headers,
    )
    response = client.get("/admin/suppliers", headers=headers)
    assert response.status_code == 200
    assert len(response.json()) == 2


# ====== Компоненты ======

def test_admin_can_create_component(client, db_session):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    response = client.post(
        "/admin/components",
        json={
            "sku": "TEST-01",
            "name": "Тестовый компонент",
            "unit": "шт",
            "unit_cost": "100.00",
        },
        headers=headers,
    )
    assert response.status_code == 201
    body = response.json()
    assert body["sku"] == "TEST-01"
    assert body["current_stock"] == 0  # пока нет приходов


def test_create_stock_movement_increases_stock(client, db_session, seed_catalog):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    pled_id = seed_catalog["pled"].id

    response = client.post(
        "/admin/stock-movements",
        json={
            "component_id": pled_id,
            "movement_type": "incoming",
            "quantity": 20,
            "note": "Поставка от 30.04",
        },
        headers=headers,
    )
    assert response.status_code == 201

    # Теперь у компонента 50 + 20 = 70
    response = client.get("/admin/components", headers=headers)
    pled = next(c for c in response.json() if c["sku"] == "PLED-T")
    assert pled["current_stock"] == 70


def test_incoming_with_negative_quantity_rejected(client, db_session, seed_catalog):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    response = client.post(
        "/admin/stock-movements",
        json={
            "component_id": seed_catalog["pled"].id,
            "movement_type": "incoming",
            "quantity": -5,
        },
        headers=headers,
    )
    assert response.status_code == 400


# ====== Сценарии ======

def test_admin_can_create_scenario(client, db_session):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    response = client.post(
        "/admin/scenarios",
        json={
            "title": "Новый сценарий",
            "external_url": "https://example.com/new",
            "description": "Описание",
        },
        headers=headers,
    )
    assert response.status_code == 201


# ====== Наборы ======

def test_admin_can_create_set(client, db_session, seed_catalog):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    response = client.post(
        "/admin/sets",
        json={
            "name": "Новый набор",
            "slug": "new-set",
            "category_id": seed_catalog["category"].id,
            "scenario_id": seed_catalog["scenario"].id,
            "price": "1500.00",
            "is_published": False,
        },
        headers=headers,
    )
    assert response.status_code == 201
    assert response.json()["is_published"] is False


def test_admin_list_sets_includes_drafts(client, db_session, seed_catalog):
    """В отличие от публичного каталога — здесь видны и черновики."""
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")

    # Создадим черновик
    client.post(
        "/admin/sets",
        json={
            "name": "Черновик",
            "slug": "draft-set",
            "category_id": seed_catalog["category"].id,
            "scenario_id": seed_catalog["scenario"].id,
            "price": "100.00",
            "is_published": False,
        },
        headers=headers,
    )

    response = client.get("/admin/sets", headers=headers)
    assert response.status_code == 200
    bodies = response.json()
    # Опубликованный + черновик
    assert len(bodies) == 2


def test_update_set_bom_replaces_components(client, db_session, seed_catalog):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    set_id = seed_catalog["gift_set"].id
    pled_id = seed_catalog["pled"].id

    # Заменяем состав на «только плед, 3 шт»
    response = client.put(
        f"/admin/sets/{set_id}/components",
        json={"components": [{"component_id": pled_id, "quantity": 3}]},
        headers=headers,
    )
    assert response.status_code == 200
    body = response.json()
    assert len(body["components"]) == 1
    assert body["components"][0]["quantity"] == 3


def test_update_bom_with_duplicate_components_rejected(client, db_session, seed_catalog):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    set_id = seed_catalog["gift_set"].id
    pled_id = seed_catalog["pled"].id

    response = client.put(
        f"/admin/sets/{set_id}/components",
        json={
            "components": [
                {"component_id": pled_id, "quantity": 1},
                {"component_id": pled_id, "quantity": 2},
            ]
        },
        headers=headers,
    )
    assert response.status_code == 400


def test_set_with_invalid_category_rejected(client, db_session, seed_catalog):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    response = client.post(
        "/admin/sets",
        json={
            "name": "Невалидный",
            "slug": "invalid-cat",
            "category_id": 99999,
            "scenario_id": seed_catalog["scenario"].id,
            "price": "100.00",
        },
        headers=headers,
    )
    assert response.status_code == 400


def test_warehouse_cannot_use_admin_endpoints(client, db_session, seed_catalog):
    make_user(db_session, "wh@test.ru", role=UserRole.WAREHOUSE)
    headers = login_as(client, "wh@test.ru")
    response = client.post(
        "/admin/categories",
        json={"name": "X", "slug": "x"},
        headers=headers,
    )
    assert response.status_code == 403


# ====== OWNER может всё ======

def test_owner_can_manage_catalog(client, db_session, seed_catalog):
    """Владелец имеет полные права на каталог наравне с админом."""
    make_user(db_session, "owner@test.ru", role=UserRole.OWNER)
    headers = login_as(client, "owner@test.ru")

    # Создание категории
    response = client.post(
        "/admin/categories",
        json={"name": "Владелец создал", "slug": "owner-created"},
        headers=headers,
    )
    assert response.status_code == 201

    # Создание компонента
    response = client.post(
        "/admin/components",
        json={"sku": "OWN-01", "name": "Компонент владельца", "unit_cost": "50.00"},
        headers=headers,
    )
    assert response.status_code == 201

    # Регистрация прихода на склад
    component_id = response.json()["id"]
    response = client.post(
        "/admin/stock-movements",
        json={"component_id": component_id, "movement_type": "incoming", "quantity": 100},
        headers=headers,
    )
    assert response.status_code == 201
