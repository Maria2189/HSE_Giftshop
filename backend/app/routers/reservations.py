"""
Бронирование наборов на время оформления заказа.

POST   /reservations              — создать бронь (на ВСЮ корзину)
GET    /reservations/{token}      — статус брони (для таймера на фронте)
DELETE /reservations/{token}      — отменить бронь (отказ от оформления)
"""
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models import User, ReservationStatus
from app.schemas.reservation import (
    ReservationItemResponse,
    ReservationResponse,
    ReservationStatusResponse,
)
from app.services import cart_service, reservation_service

router = APIRouter(prefix="/reservations", tags=["reservations"])


@router.post("", response_model=ReservationResponse, status_code=status.HTTP_201_CREATED)
def create_reservation(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Создаёт бронь на основе текущей корзины пользователя.
    Если корзина пуста или какой-то набор недоступен — вернёт 400.
    """
    cart = cart_service.get_cart(db, user)
    if not cart:
        raise HTTPException(status_code=400, detail="Корзина пуста")

    items = [
        {"gift_set_id": it.gift_set_id, "quantity": it.quantity}
        for it in cart
    ]

    try:
        token, expires_at = reservation_service.create_reservation(db, user, items)
    except reservation_service.InsufficientStock as e:
        raise HTTPException(status_code=409, detail=str(e))
    except reservation_service.ReservationError as e:
        raise HTTPException(status_code=400, detail=str(e))

    # Получим созданные позиции для ответа
    created = reservation_service.get_reservation_items(db, token, user)
    return ReservationResponse(
        reservation_token=token,
        expires_at=expires_at,
        items=[
            ReservationItemResponse(
                gift_set_id=r.gift_set_id,
                gift_set_name=r.gift_set.name,
                quantity=r.quantity,
            )
            for r in created
        ],
    )


def _ensure_utc(dt):
    """Если datetime «наивный» (без tz) — считаем, что это UTC. Нужно для SQLite."""
    from datetime import timezone as _tz
    if dt.tzinfo is None:
        return dt.replace(tzinfo=_tz.utc)
    return dt


@router.get("/{token}", response_model=ReservationStatusResponse)
def get_reservation_status(
    token: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        items = reservation_service.get_reservation_items(db, token, user)
    except reservation_service.ReservationNotFound:
        raise HTTPException(status_code=404, detail="Бронь не найдена")

    # Все позиции одного токена имеют одинаковые expires_at и status
    first = items[0]
    now = datetime.now(timezone.utc)
    expires_at = _ensure_utc(first.expires_at)
    seconds_left = max(0, int((expires_at - now).total_seconds()))
    # Если время вышло, но статус ещё ACTIVE — отдадим клиенту EXPIRED
    effective_status = first.status.value
    if first.status == ReservationStatus.ACTIVE and seconds_left == 0:
        effective_status = "expired"

    return ReservationStatusResponse(
        reservation_token=token,
        expires_at=expires_at,
        status=effective_status,
        seconds_left=seconds_left,
        items=[
            ReservationItemResponse(
                gift_set_id=r.gift_set_id,
                gift_set_name=r.gift_set.name,
                quantity=r.quantity,
            )
            for r in items
        ],
    )


@router.delete("/{token}", status_code=status.HTTP_204_NO_CONTENT)
def cancel_reservation(
    token: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        reservation_service.cancel_reservation(db, token, user)
    except reservation_service.ReservationNotFound:
        raise HTTPException(status_code=404, detail="Бронь не найдена")
