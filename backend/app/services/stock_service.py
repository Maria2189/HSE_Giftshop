"""
Сервис расчёта остатков и доступности наборов.

Текущий остаток компонента = SUM(quantity по всем его движениям).
Активно зарезервировано = SUM(quantity по броням, которые сейчас активны).
Реально доступно = SUM(движений) − SUM(активных броней по этому компоненту).

Доступность набора = MIN(доступный_остаток_компонента / qty_в_наборе)
по всем компонентам набора.
"""
from datetime import datetime, timezone
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models import (
    Component,
    ComponentStockMovement,
    GiftSet,
    GiftSetComponent,
    StockReservation,
    ReservationStatus,
)


def current_stock(db: Session, component_id: int) -> int:
    """Текущий физический остаток компонента (без учёта броней)."""
    total = db.query(
        func.coalesce(func.sum(ComponentStockMovement.quantity), 0)
    ).filter(ComponentStockMovement.component_id == component_id).scalar()
    return int(total or 0)


def reserved_stock_for_component(
    db: Session,
    component_id: int,
    exclude_reservation_token: str | None = None,
) -> int:
    """
    Сколько единиц компонента сейчас активно забронировано.

    Считаем так: для каждой активной брони `R` смотрим, какие наборы в ней
    забронированы и какое количество. Берём состав набора (BOM) и для нашего
    компонента умножаем (qty_в_наборе × qty_в_брони).

    exclude_reservation_token — позволяет исключить «свою» бронь при пересчёте,
    например, чтобы пересчитать доступность для уже существующего токена,
    не вычитая саму себя.
    """
    now = datetime.now(timezone.utc)
    query = (
        db.query(StockReservation, GiftSetComponent)
        .join(
            GiftSetComponent,
            GiftSetComponent.gift_set_id == StockReservation.gift_set_id,
        )
        .filter(
            GiftSetComponent.component_id == component_id,
            StockReservation.status == ReservationStatus.ACTIVE,
        )
    )
    if exclude_reservation_token:
        query = query.filter(
            StockReservation.reservation_token != exclude_reservation_token
        )

    total = 0
    for r, gsc in query.all():
        # Фильтр по времени делаем в Python — SQLite не хранит tzinfo надёжно
        expires_at = r.expires_at if r.expires_at.tzinfo else r.expires_at.replace(tzinfo=timezone.utc)
        if expires_at > now:
            total += r.quantity * gsc.quantity
    return total


def available_stock_for_component(
    db: Session,
    component_id: int,
    exclude_reservation_token: str | None = None,
) -> int:
    """Доступный остаток компонента = физический минус зарезервированный."""
    physical = current_stock(db, component_id)
    reserved = reserved_stock_for_component(db, component_id, exclude_reservation_token)
    return physical - reserved


def gift_set_availability(
    db: Session,
    gift_set_id: int,
    exclude_reservation_token: str | None = None,
) -> int:
    """
    Сколько штук набора прямо сейчас можно собрать.

    Берёт состав набора, для каждого компонента считает
    available_stock / qty_в_наборе и возвращает минимум по всем компонентам.
    Если у набора нет компонентов — возвращает 0 (это аномалия данных).
    """
    components = (
        db.query(GiftSetComponent)
        .filter(GiftSetComponent.gift_set_id == gift_set_id)
        .all()
    )
    if not components:
        return 0

    available_per_component = []
    for gsc in components:
        avail = available_stock_for_component(
            db, gsc.component_id, exclude_reservation_token
        )
        available_per_component.append(avail // gsc.quantity)
    return max(0, min(available_per_component))


def gift_set_is_available(
    db: Session,
    gift_set_id: int,
    needed_quantity: int = 1,
    exclude_reservation_token: str | None = None,
) -> bool:
    """Хватит ли остатков на N наборов."""
    return gift_set_availability(
        db, gift_set_id, exclude_reservation_token
    ) >= needed_quantity
