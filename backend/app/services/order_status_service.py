"""
Сервис управления статусом заказа.

Жизненный цикл состояний:
    new → paid → assembly → packed → shipped → delivered
                          ↘ awaiting_components ↗
    * → cancelled (из любого нефинального статуса)

Финальные статусы (из них переходов нет): delivered, cancelled.

Переход admin может выполнить любой допустимый. Переход assembly → packed
выполняется сборщиком (warehouse) через отдельный эндпоинт /warehouse.
"""
from sqlalchemy.orm import Session

from app.models import (
    Order,
    OrderStatus,
    OrderStatusHistory,
    User,
    UserRole,
)


# Граф допустимых переходов: ключ — текущий статус, значение — множество разрешённых следующих.
ALLOWED_TRANSITIONS: dict[OrderStatus, set[OrderStatus]] = {
    OrderStatus.NEW: {OrderStatus.ASSEMBLY, OrderStatus.CANCELLED},
    OrderStatus.ASSEMBLY: {
        OrderStatus.AWAITING_COMPONENTS,
        OrderStatus.PACKED,
        OrderStatus.CANCELLED,
    },
    OrderStatus.AWAITING_COMPONENTS: {
        OrderStatus.ASSEMBLY,
        OrderStatus.CANCELLED,
    },
    OrderStatus.PACKED: {OrderStatus.SHIPPED, OrderStatus.CANCELLED},
    OrderStatus.SHIPPED: {OrderStatus.DELIVERED, OrderStatus.CANCELLED},
    # Финальные: переходов нет
    OrderStatus.DELIVERED: set(),
    OrderStatus.CANCELLED: set(),
}


class OrderStatusError(Exception):
    """Базовая ошибка перехода статуса."""


class InvalidTransition(OrderStatusError):
    pass


class OrderNotFound(OrderStatusError):
    pass


def is_transition_allowed(from_status: OrderStatus, to_status: OrderStatus) -> bool:
    return to_status in ALLOWED_TRANSITIONS.get(from_status, set())


def transition_order(
    db: Session,
    order_id: int,
    new_status: OrderStatus,
    by_user: User,
    note: str | None = None,
) -> Order:
    """
    Переводит заказ в новый статус.
    - Проверяет существование заказа.
    - Проверяет допустимость перехода.
    - Записывает строку в историю статусов с указанием пользователя.

    Бросает OrderNotFound или InvalidTransition.
    """
    order = db.query(Order).filter(Order.id == order_id).first()
    if order is None:
        raise OrderNotFound(f"Заказ id={order_id} не найден")

    if not is_transition_allowed(order.status, new_status):
        raise InvalidTransition(
            f"Недопустимый переход: {order.status.value} → {new_status.value}"
        )

    order.status = new_status
    db.add(
        OrderStatusHistory(
            order_id=order.id,
            status=new_status,
            changed_by_user_id=by_user.id,
            note=note,
        )
    )
    db.commit()
    db.refresh(order)
    return order
