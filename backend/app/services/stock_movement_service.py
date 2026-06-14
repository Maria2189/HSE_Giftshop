"""
Сервис ручных движений остатков.

Используется администратором для:
    - регистрации приходов от поставщиков (INCOMING)
    - корректировки остатков по результатам инвентаризации (ADJUSTMENT)

Списания (OUTGOING) делаются автоматически при оформлении заказов —
здесь руками не создаются.
"""
from sqlalchemy.orm import Session

from app.models import (
    Component,
    ComponentStockMovement,
    StockMovementType,
    User,
)


class StockMovementError(Exception):
    pass


def create_movement(
    db: Session,
    component_id: int,
    movement_type: StockMovementType,
    quantity: int,
    by_user: User,
    note: str | None = None,
) -> ComponentStockMovement:
    """
    Создаёт движение остатков.

    Для INCOMING ожидаем quantity > 0 (приход).
    Для ADJUSTMENT — может быть и >0 и <0 (нашли излишек или недостачу).
    Для OUTGOING — только < 0 (списание).
    """
    component = db.query(Component).filter(Component.id == component_id).first()
    if component is None:
        raise StockMovementError(f"Компонент id={component_id} не найден")

    if quantity == 0:
        raise StockMovementError("Количество не может быть нулевым")

    if movement_type == StockMovementType.INCOMING and quantity < 0:
        raise StockMovementError("Приход должен иметь положительное количество")
    if movement_type == StockMovementType.OUTGOING and quantity > 0:
        raise StockMovementError("Расход должен иметь отрицательное количество")

    movement = ComponentStockMovement(
        component_id=component_id,
        movement_type=movement_type,
        quantity=quantity,
        note=note,
        created_by_user_id=by_user.id,
    )
    db.add(movement)
    db.commit()
    db.refresh(movement)
    return movement
