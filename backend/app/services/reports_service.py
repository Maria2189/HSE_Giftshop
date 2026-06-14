"""
Сервис аналитических отчётов.

Все отчёты строятся за период [date_from, date_to]. По умолчанию учитываются
заказы, которые НЕ были отменены (статус != cancelled). Это сделано потому,
что отменённый заказ не приносит выручку и не должен попадать в аналитику.
"""
from datetime import date, datetime, timezone
from decimal import Decimal

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models import (
    ComponentStockMovement,
    GiftSet,
    GiftSetComponent,
    Order,
    OrderItem,
    OrderStatus,
    StockMovementType,
    Component,
)


def _to_utc_datetime(d: date, end_of_day: bool = False) -> datetime:
    """Превращает date в datetime UTC. end_of_day=True даёт конец дня (23:59:59)."""
    if end_of_day:
        return datetime.combine(
            d, datetime.max.time().replace(microsecond=0)
        ).replace(tzinfo=timezone.utc)
    return datetime.combine(d, datetime.min.time()).replace(tzinfo=timezone.utc)


def revenue_summary(
    db: Session, date_from: date, date_to: date
) -> dict:
    """
    Суммарная выручка и количество заказов за период.
    Возвращает: {"total_revenue": ..., "orders_count": ..., "average_check": ...}
    """
    start = _to_utc_datetime(date_from)
    end = _to_utc_datetime(date_to, end_of_day=True)

    orders = (
        db.query(Order)
        .filter(
            Order.created_at >= start,
            Order.created_at <= end,
            Order.status != OrderStatus.CANCELLED,
        )
        .all()
    )

    total_revenue = sum((o.total_amount for o in orders), Decimal("0"))
    orders_count = len(orders)
    average_check = (
        total_revenue / orders_count if orders_count > 0 else Decimal("0")
    )

    return {
        "date_from": date_from,
        "date_to": date_to,
        "total_revenue": total_revenue,
        "orders_count": orders_count,
        "average_check": average_check,
    }


def top_sets_by_revenue(
    db: Session, date_from: date, date_to: date, limit: int = 10
) -> list[dict]:
    """
    Топ наборов по выручке за период. Возвращает список словарей:
    [{"gift_set_id", "gift_set_name", "units_sold", "revenue"}, ...]
    """
    start = _to_utc_datetime(date_from)
    end = _to_utc_datetime(date_to, end_of_day=True)

    rows = (
        db.query(
            OrderItem.gift_set_id,
            GiftSet.name,
            func.sum(OrderItem.quantity).label("units_sold"),
            func.sum(OrderItem.unit_price_snapshot * OrderItem.quantity).label(
                "revenue"
            ),
        )
        .join(GiftSet, GiftSet.id == OrderItem.gift_set_id)
        .join(Order, Order.id == OrderItem.order_id)
        .filter(
            Order.created_at >= start,
            Order.created_at <= end,
            Order.status != OrderStatus.CANCELLED,
        )
        .group_by(OrderItem.gift_set_id, GiftSet.name)
        .order_by(func.sum(
            OrderItem.unit_price_snapshot * OrderItem.quantity
        ).desc())
        .limit(limit)
        .all()
    )

    return [
        {
            "gift_set_id": r.gift_set_id,
            "gift_set_name": r.name,
            "units_sold": int(r.units_sold or 0),
            "revenue": Decimal(r.revenue or 0),
        }
        for r in rows
    ]


def component_usage(
    db: Session, date_from: date, date_to: date
) -> list[dict]:
    """
    Расход компонентов за период (по движениям типа OUTGOING).
    Возвращает: [{"component_id", "sku", "name", "unit", "total_used"}, ...]
    """
    start = _to_utc_datetime(date_from)
    end = _to_utc_datetime(date_to, end_of_day=True)

    rows = (
        db.query(
            ComponentStockMovement.component_id,
            Component.sku,
            Component.name,
            Component.unit,
            func.sum(ComponentStockMovement.quantity).label("net_change"),
        )
        .join(Component, Component.id == ComponentStockMovement.component_id)
        .filter(
            ComponentStockMovement.created_at >= start,
            ComponentStockMovement.created_at <= end,
            ComponentStockMovement.movement_type == StockMovementType.OUTGOING,
        )
        .group_by(
            ComponentStockMovement.component_id,
            Component.sku,
            Component.name,
            Component.unit,
        )
        .order_by(func.sum(ComponentStockMovement.quantity))  # отрицательные суммы, ASC = больше расход
        .all()
    )

    return [
        {
            "component_id": r.component_id,
            "sku": r.sku,
            "name": r.name,
            "unit": r.unit,
            # net_change у OUTGOING отрицательный → берём abs для удобства чтения
            "total_used": abs(int(r.net_change or 0)),
        }
        for r in rows
    ]
