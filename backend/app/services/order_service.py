"""
Сервис оформления и просмотра заказов.

create_order_from_reservation: атомарно создаёт заказ из активной брони:
    1. Проверяет, что бронь активна и принадлежит пользователю
    2. Создаёт запись Customer (с привязкой к user)
    3. Создаёт Order и OrderItem (фиксирует цены наборов на момент заказа)
    4. Реально списывает компоненты — создаёт ComponentStockMovement со
       знаком минус для каждого компонента каждого набора
    5. Создаёт первую запись OrderStatusHistory (статус NEW)
    6. Помечает бронь как CONVERTED
    7. Очищает корзину (удаляет позиции)
"""
import secrets
import string
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy.orm import Session

from app.models import (
    Customer,
    Order,
    OrderItem,
    OrderStatus,
    OrderStatusHistory,
    DeliveryMethod,
    ComponentStockMovement,
    StockMovementType,
    GiftSetComponent,
    GiftSet,
    CartItem,
    StockReservation,
    ReservationStatus,
    User,
)
from app.services import reservation_service


class OrderError(Exception):
    """Базовая ошибка оформления заказа."""


def generate_order_number() -> str:
    """Человеко-читаемый номер заказа: 8 заглавных букв и цифр."""
    alphabet = string.ascii_uppercase + string.digits
    return "ORD-" + "".join(secrets.choice(alphabet) for _ in range(8))


def create_order_from_reservation(
    db: Session,
    user: User,
    reservation_token: str,
    full_name: str,
    email: str,
    phone: str,
    delivery_address: str,
    delivery_method: DeliveryMethod,
    notes: str | None = None,
) -> Order:
    """
    Создаёт заказ на основе активной брони. Атомарная операция:
    либо всё проходит, либо ничего не записано (rollback).
    """
    # 1. Валидация брони
    reservations = reservation_service.get_active_reservation(
        db, reservation_token, user
    )

    # 2. Создаём customer (записи покупателя для конкретного заказа)
    customer = Customer(
        user_id=user.id,
        full_name=full_name,
        email=email,
        phone=phone,
    )
    db.add(customer)
    db.flush()  # чтобы получить customer.id

    # 3. Создаём заказ с пока что нулевой суммой — досчитаем после позиций
    order = Order(
        order_number=generate_order_number(),
        customer_id=customer.id,
        status=OrderStatus.NEW,
        delivery_method=delivery_method,
        delivery_address=delivery_address,
        notes=notes,
        total_amount=Decimal("0"),
    )
    db.add(order)
    db.flush()

    # 4. Создаём позиции заказа и считаем общую сумму
    total = Decimal("0")
    for r in reservations:
        gift_set = db.get(GiftSet, r.gift_set_id)
        if gift_set is None:
            raise OrderError(f"Набор id={r.gift_set_id} не найден")
        # Зафиксируем текущую цену
        unit_price = gift_set.price
        line_total = unit_price * r.quantity
        total += line_total

        db.add(
            OrderItem(
                order_id=order.id,
                gift_set_id=gift_set.id,
                quantity=r.quantity,
                unit_price_snapshot=unit_price,
            )
        )

        # 5. Списываем компоненты со склада
        bom_entries = (
            db.query(GiftSetComponent)
            .filter(GiftSetComponent.gift_set_id == gift_set.id)
            .all()
        )
        for bom in bom_entries:
            db.add(
                ComponentStockMovement(
                    component_id=bom.component_id,
                    movement_type=StockMovementType.OUTGOING,
                    quantity=-(bom.quantity * r.quantity),
                    note=f"Заказ {order.order_number}, набор '{gift_set.name}'",
                    created_by_user_id=user.id,
                )
            )

    order.total_amount = total

    # 6. Первая запись истории статусов
    db.add(
        OrderStatusHistory(
            order_id=order.id,
            status=OrderStatus.NEW,
            changed_by_user_id=user.id,
            note="Заказ оформлен покупателем",
        )
    )

    # 7. Помечаем бронь как CONVERTED
    for r in reservations:
        r.status = ReservationStatus.CONVERTED

    # 8. Чистим корзину пользователя
    db.query(CartItem).filter(CartItem.user_id == user.id).delete()

    db.commit()
    db.refresh(order)
    return order


def get_user_orders(db: Session, user: User) -> list[Order]:
    """История заказов пользователя, новые сверху."""
    return (
        db.query(Order)
        .join(Customer, Customer.id == Order.customer_id)
        .filter(Customer.user_id == user.id)
        .order_by(Order.created_at.desc())
        .all()
    )


def get_user_order(db: Session, user: User, order_id: int) -> Order | None:
    """Один заказ пользователя по id. None если не существует или не его."""
    return (
        db.query(Order)
        .join(Customer, Customer.id == Order.customer_id)
        .filter(Order.id == order_id, Customer.user_id == user.id)
        .first()
    )
