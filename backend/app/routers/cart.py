"""
Корзина пользователя. Только для авторизованных.

GET    /cart                 — посмотреть корзину
POST   /cart/items           — добавить набор (или увеличить количество)
PUT    /cart/items/{set_id}  — изменить количество (0 = удалить)
DELETE /cart/items/{set_id}  — удалить позицию
DELETE /cart                 — очистить корзину
"""
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models import User
from app.schemas.cart import (
    CartItemRequest,
    CartItemResponse,
    CartItemUpdateRequest,
    CartResponse,
)
from app.services import cart_service

router = APIRouter(prefix="/cart", tags=["cart"])


def _to_response(items) -> CartResponse:
    response_items = []
    total = Decimal("0")
    for it in items:
        line_total = it.gift_set.price * it.quantity
        total += line_total
        response_items.append(
            CartItemResponse(
                gift_set_id=it.gift_set_id,
                gift_set_name=it.gift_set.name,
                gift_set_slug=it.gift_set.slug,
                quantity=it.quantity,
                unit_price=it.gift_set.price,
                line_total=line_total,
            )
        )
    return CartResponse(items=response_items, total=total)


@router.get("", response_model=CartResponse)
def get_cart(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    items = cart_service.get_cart(db, user)
    return _to_response(items)


@router.post(
    "/items",
    response_model=CartResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_to_cart(
    payload: CartItemRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        cart_service.add_item(db, user, payload.gift_set_id, payload.quantity)
    except cart_service.CartError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return _to_response(cart_service.get_cart(db, user))


@router.put("/items/{gift_set_id}", response_model=CartResponse)
def update_quantity(
    gift_set_id: int,
    payload: CartItemUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        cart_service.update_item_quantity(db, user, gift_set_id, payload.quantity)
    except cart_service.CartError as e:
        raise HTTPException(status_code=404, detail=str(e))
    return _to_response(cart_service.get_cart(db, user))


@router.delete("/items/{gift_set_id}", response_model=CartResponse)
def remove_from_cart(
    gift_set_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    removed = cart_service.remove_item(db, user, gift_set_id)
    if not removed:
        raise HTTPException(status_code=404, detail="Позиция не найдена")
    return _to_response(cart_service.get_cart(db, user))


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def clear_cart(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    cart_service.clear_cart(db, user)
