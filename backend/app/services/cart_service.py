"""
Сервис управления корзиной пользователя.

Корзина живёт в БД (cart_items) и привязана к user_id. Каждая позиция —
уникальная пара (user_id, gift_set_id) с количеством.
"""
from sqlalchemy.orm import Session

from app.models import CartItem, GiftSet, User


class CartError(Exception):
    pass


def get_cart(db: Session, user: User) -> list[CartItem]:
    """Текущая корзина пользователя."""
    return (
        db.query(CartItem)
        .filter(CartItem.user_id == user.id)
        .order_by(CartItem.id)
        .all()
    )


def add_item(
    db: Session, user: User, gift_set_id: int, quantity: int = 1
) -> CartItem:
    """
    Добавить набор в корзину. Если он уже там — увеличить количество.
    """
    if quantity < 1:
        raise CartError("Количество должно быть положительным")

    gift_set = db.query(GiftSet).filter(GiftSet.id == gift_set_id).first()
    if gift_set is None or not gift_set.is_published:
        raise CartError("Набор не найден или не опубликован")

    item = (
        db.query(CartItem)
        .filter(
            CartItem.user_id == user.id,
            CartItem.gift_set_id == gift_set_id,
        )
        .first()
    )
    if item is None:
        item = CartItem(user_id=user.id, gift_set_id=gift_set_id, quantity=quantity)
        db.add(item)
    else:
        item.quantity += quantity

    db.commit()
    db.refresh(item)
    return item


def update_item_quantity(
    db: Session, user: User, gift_set_id: int, quantity: int
) -> CartItem | None:
    """
    Установить точное количество. Если quantity = 0 — удалить позицию.
    Возвращает None при удалении.
    """
    item = (
        db.query(CartItem)
        .filter(
            CartItem.user_id == user.id,
            CartItem.gift_set_id == gift_set_id,
        )
        .first()
    )
    if item is None:
        raise CartError("Позиция не найдена в корзине")

    if quantity <= 0:
        db.delete(item)
        db.commit()
        return None

    item.quantity = quantity
    db.commit()
    db.refresh(item)
    return item


def remove_item(db: Session, user: User, gift_set_id: int) -> bool:
    """Удалить позицию из корзины. True если что-то удалили."""
    item = (
        db.query(CartItem)
        .filter(
            CartItem.user_id == user.id,
            CartItem.gift_set_id == gift_set_id,
        )
        .first()
    )
    if item is None:
        return False
    db.delete(item)
    db.commit()
    return True


def clear_cart(db: Session, user: User) -> int:
    """Полностью очистить корзину. Возвращает количество удалённых позиций."""
    count = db.query(CartItem).filter(CartItem.user_id == user.id).delete()
    db.commit()
    return count
