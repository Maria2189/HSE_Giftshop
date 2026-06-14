"""Тесты импорта и экспорта CSV."""
from io import BytesIO

from app.models import Component, UserRole
from app.tests.conftest import login_as, make_user


# ====== Экспорт компонентов ======

def test_export_components_requires_admin(client, db_session, seed_catalog):
    make_user(db_session, "buyer@test.ru")
    headers = login_as(client, "buyer@test.ru")
    response = client.get("/admin/exports/components.csv", headers=headers)
    assert response.status_code == 403


def test_export_components_returns_csv(client, db_session, seed_catalog):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    response = client.get("/admin/exports/components.csv", headers=headers)
    assert response.status_code == 200
    assert "text/csv" in response.headers["content-type"]
    # Проверим что в теле есть наши тестовые компоненты
    body = response.text
    assert "PLED-T" in body
    assert "KAKAO-T" in body
    # И заголовок таблицы есть
    assert "SKU" in body


def test_export_components_format(client, db_session, seed_catalog):
    make_user(db_session, "owner@test.ru", role=UserRole.OWNER)
    headers = login_as(client, "owner@test.ru")
    response = client.get("/admin/exports/components.csv", headers=headers)
    body = response.text
    # Разделитель — точка с запятой (для Excel-RU)
    lines = body.strip().split("\n")
    assert ";" in lines[0]
    # Первая строка — заголовок, дальше — данные
    assert len(lines) >= 3  # шапка + 2 компонента


# ====== Экспорт заказов ======

def test_export_orders_returns_csv(client, db_session, seed_catalog):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    response = client.get("/admin/exports/orders.csv", headers=headers)
    assert response.status_code == 200
    assert "Номер заказа" in response.text


# ====== Импорт компонентов ======

def _make_csv(rows: list[list[str]]) -> bytes:
    """Создаёт CSV-файл в виде bytes для отправки."""
    text = "\n".join(";".join(r) for r in rows)
    return text.encode("utf-8")


def test_import_components_requires_admin(client, db_session):
    make_user(db_session, "buyer@test.ru")
    headers = login_as(client, "buyer@test.ru")
    csv_data = _make_csv([
        ["SKU", "Название", "Единица", "Цена"],
        ["NEW-01", "Тест", "шт", "10"],
    ])
    response = client.post(
        "/admin/imports/components",
        files={"file": ("test.csv", csv_data, "text/csv")},
        headers=headers,
    )
    assert response.status_code == 403


def test_import_creates_new_components(client, db_session):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    csv_data = _make_csv([
        ["SKU", "Название", "Единица", "Цена"],
        ["IMP-01", "Импортированный 1", "шт", "100.00"],
        ["IMP-02", "Импортированный 2", "пакет", "50.50"],
    ])
    response = client.post(
        "/admin/imports/components",
        files={"file": ("import.csv", csv_data, "text/csv")},
        headers=headers,
    )
    assert response.status_code == 200
    body = response.json()
    assert body["created"] == 2
    assert body["skipped"] == 0
    assert body["errors"] == []

    # Проверим, что компоненты реально появились в БД
    assert db_session.query(Component).filter(Component.sku == "IMP-01").first() is not None
    assert db_session.query(Component).filter(Component.sku == "IMP-02").first() is not None


def test_import_skips_existing_sku(client, db_session, seed_catalog):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    # PLED-T уже есть в seed_catalog
    csv_data = _make_csv([
        ["SKU", "Название", "Единица", "Цена"],
        ["PLED-T", "Дубликат", "шт", "999.00"],
        ["NEW-X", "Новый", "шт", "50.00"],
    ])
    response = client.post(
        "/admin/imports/components",
        files={"file": ("import.csv", csv_data, "text/csv")},
        headers=headers,
    )
    body = response.json()
    assert body["created"] == 1  # только NEW-X
    assert body["skipped"] == 1  # PLED-T


def test_import_reports_errors_per_row(client, db_session):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    csv_data = _make_csv([
        ["SKU", "Название", "Единица", "Цена"],
        ["GOOD-01", "Хороший", "шт", "100"],
        ["", "Без SKU", "шт", "50"],         # ошибка: пустой SKU
        ["BAD-PRICE", "Без цены", "шт", "abc"],  # ошибка: цена не число
        ["GOOD-02", "Тоже хороший", "шт", "200"],
    ])
    response = client.post(
        "/admin/imports/components",
        files={"file": ("import.csv", csv_data, "text/csv")},
        headers=headers,
    )
    body = response.json()
    assert body["created"] == 2  # GOOD-01 и GOOD-02
    assert len(body["errors"]) == 2  # 2 строки с ошибками


def test_import_rejects_non_csv_extension(client, db_session):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    response = client.post(
        "/admin/imports/components",
        files={"file": ("test.txt", b"some content", "text/plain")},
        headers=headers,
    )
    assert response.status_code == 400
