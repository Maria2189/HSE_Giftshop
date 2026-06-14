"""Тесты эндпоинтов отчётов."""
from datetime import date, timedelta
from decimal import Decimal

from app.models import (
    Customer,
    Order,
    OrderItem,
    OrderStatus,
    DeliveryMethod,
    UserRole,
)
from app.tests.conftest import login_as, make_user


def _create_order_in_db(db, user, gift_set, quantity=1, price=Decimal("1000")):
    """Хелпер: создаёт заказ напрямую в БД, минуя бронь и оформление."""
    customer = Customer(
        user_id=user.id,
        full_name=user.full_name,
        email=user.email,
        phone="+7 999 000 00 00",
    )
    db.add(customer)
    db.flush()

    order = Order(
        order_number=f"TEST-{customer.id}-{gift_set.id}-{quantity}",
        customer_id=customer.id,
        status=OrderStatus.NEW,
        delivery_method=DeliveryMethod.SDEK,
        delivery_address="Тестовый адрес",
        total_amount=price * quantity,
    )
    db.add(order)
    db.flush()

    db.add(OrderItem(
        order_id=order.id,
        gift_set_id=gift_set.id,
        quantity=quantity,
        unit_price_snapshot=price,
    ))
    db.commit()
    db.refresh(order)
    return order


# ====== Доступ ======

def test_revenue_report_requires_owner(client, db_session):
    make_user(db_session, "admin@test.ru", role=UserRole.ADMIN)
    headers = login_as(client, "admin@test.ru")
    response = client.get("/reports/revenue", headers=headers)
    assert response.status_code == 403  # admin не имеет доступа, только OWNER


def test_revenue_report_forbids_buyer(client, db_session):
    make_user(db_session, "buyer@test.ru")
    headers = login_as(client, "buyer@test.ru")
    response = client.get("/reports/revenue", headers=headers)
    assert response.status_code == 403


def test_revenue_report_forbids_warehouse(client, db_session):
    make_user(db_session, "wh@test.ru", role=UserRole.WAREHOUSE)
    headers = login_as(client, "wh@test.ru")
    response = client.get("/reports/revenue", headers=headers)
    assert response.status_code == 403


# ====== Базовые сценарии ======

def test_revenue_report_empty(client, db_session):
    make_user(db_session, "owner@test.ru", role=UserRole.OWNER)
    headers = login_as(client, "owner@test.ru")
    response = client.get("/reports/revenue", headers=headers)
    assert response.status_code == 200
    body = response.json()
    assert float(body["total_revenue"]) == 0
    assert body["orders_count"] == 0


def test_revenue_report_with_orders(client, db_session, seed_catalog):
    user = make_user(db_session, "buyer@test.ru")
    _create_order_in_db(db_session, user, seed_catalog["gift_set"], 2, Decimal("1000"))
    _create_order_in_db(db_session, user, seed_catalog["gift_set"], 3, Decimal("1000"))

    make_user(db_session, "owner@test.ru", role=UserRole.OWNER)
    headers = login_as(client, "owner@test.ru")
    response = client.get("/reports/revenue", headers=headers)
    body = response.json()
    assert float(body["total_revenue"]) == 5000  # 2×1000 + 3×1000
    assert body["orders_count"] == 2
    assert float(body["average_check"]) == 2500


def test_revenue_excludes_cancelled_orders(client, db_session, seed_catalog):
    user = make_user(db_session, "buyer@test.ru")
    o1 = _create_order_in_db(db_session, user, seed_catalog["gift_set"], 1, Decimal("1000"))
    o2 = _create_order_in_db(db_session, user, seed_catalog["gift_set"], 1, Decimal("2000"))
    o2.status = OrderStatus.CANCELLED
    db_session.commit()

    make_user(db_session, "owner@test.ru", role=UserRole.OWNER)
    headers = login_as(client, "owner@test.ru")
    response = client.get("/reports/revenue", headers=headers)
    body = response.json()
    assert float(body["total_revenue"]) == 1000  # только не отменённый
    assert body["orders_count"] == 1


def test_revenue_invalid_date_range(client, db_session):
    make_user(db_session, "owner@test.ru", role=UserRole.OWNER)
    headers = login_as(client, "owner@test.ru")
    response = client.get(
        "/reports/revenue?date_from=2026-12-31&date_to=2026-01-01",
        headers=headers,
    )
    assert response.status_code == 400


# ====== Топ наборов ======

def test_top_sets_report(client, db_session, seed_catalog):
    user = make_user(db_session, "buyer@test.ru")
    _create_order_in_db(db_session, user, seed_catalog["gift_set"], 5, Decimal("1000"))

    make_user(db_session, "owner@test.ru", role=UserRole.OWNER)
    headers = login_as(client, "owner@test.ru")
    response = client.get("/reports/top-sets", headers=headers)
    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["units_sold"] == 5
    assert float(body[0]["revenue"]) == 5000
