"""
Сервис резервирования наборов.

Терминология:
    «Бронь» (reservation) — набор записей StockReservation, объединённых
    общим reservation_token. Одна бронь на корзину.

При создании брони:
    1. Проверяем доступность каждого набора в корзине (учитываем чужие активные брони).
    2. Если все доступны — создаём по записи на каждый набор + общий токен.
    3. Возвращаем токен и время истечения.
"""
import secrets
from datetime import datetime, timedelta, timezone
from typing import Iterable

from sqlalchemy.orm import Session

from app.models import (
    GiftSet,
    StockReservation,
    ReservationStatus,
    User,
)
from app.services import stock_service

RESERVATION_LIFETIME_MINUTES = 20


class ReservationError(Exception):
    """Базовая ошибка операций с бронью."""


class InsufficientStock(ReservationError):
    """Недостаточно остатков для брони."""

    def __init__(self, gift_set_id: int, gift_set_name: str, requested: int, available: int):
        self.gift_set_id = gift_set_id
        self.gift_set_name = gift_set_name
        self.requested = requested
        self.available = available
        super().__init__(
            f"Недостаточно остатков для набора '{gift_set_name}': "
            f"запрошено {requested}, доступно {available}"
        )


class ReservationNotFound(ReservationError):
    pass


class ReservationNotActive(ReservationError):
    """Бронь существует, но уже неактивна (истекла, отменена, исполнена)."""


def generate_token() -> str:
    """Криптостойкий случайный токен длиной 32 символа hex."""
    return secrets.token_hex(16)


def create_reservation(
    db: Session,
    user: User,
    items: list[dict],
) -> tuple[str, datetime]:
    """
    Создаёт бронь для пользователя по списку позиций корзины.

    items — список словарей вида [{"gift_set_id": 1, "quantity": 2}, ...]

    Возвращает (reservation_token, expires_at).
    Бросает InsufficientStock, если хоть одного набора не хватает.
    """
    # Валидация: пустой список
    if not items:
        raise ReservationError("Корзина пуста")

    # Проверка существования всех наборов и их публикации
    gift_set_ids = [it["gift_set_id"] for it in items]
    gift_sets = {
        gs.id: gs
        for gs in db.query(GiftSet)
        .filter(GiftSet.id.in_(gift_set_ids), GiftSet.is_published.is_(True))
        .all()
    }
    for it in items:
        if it["gift_set_id"] not in gift_sets:
            raise ReservationError(
                f"Набор с id={it['gift_set_id']} не найден или не опубликован"
            )

    # Проверка доступности
    for it in items:
        gs = gift_sets[it["gift_set_id"]]
        available = stock_service.gift_set_availability(db, gs.id)
        if available < it["quantity"]:
            raise InsufficientStock(
                gift_set_id=gs.id,
                gift_set_name=gs.name,
                requested=it["quantity"],
                available=available,
            )

    # Всё ок — создаём бронь
    token = generate_token()
    expires_at = datetime.now(timezone.utc) + timedelta(
        minutes=RESERVATION_LIFETIME_MINUTES
    )
    for it in items:
        db.add(
            StockReservation(
                reservation_token=token,
                user_id=user.id,
                gift_set_id=it["gift_set_id"],
                quantity=it["quantity"],
                status=ReservationStatus.ACTIVE,
                expires_at=expires_at,
            )
        )
    db.commit()
    return token, expires_at


def get_reservation_items(
    db: Session, token: str, user: User
) -> list[StockReservation]:
    """
    Возвращает все позиции брони. Проверяет, что бронь принадлежит пользователю.
    Не проверяет статус — это задача вызывающего кода.
    """
    items = (
        db.query(StockReservation)
        .filter(
            StockReservation.reservation_token == token,
            StockReservation.user_id == user.id,
        )
        .all()
    )
    if not items:
        raise ReservationNotFound("Бронь не найдена")
    return items


def get_active_reservation(
    db: Session, token: str, user: User
) -> list[StockReservation]:
    """
    Как get_reservation_items, но дополнительно проверяет, что бронь активна
    (статус = ACTIVE и время не истекло).
    """
    items = get_reservation_items(db, token, user)
    now = datetime.now(timezone.utc)
    for r in items:
        if r.status != ReservationStatus.ACTIVE:
            raise ReservationNotActive(
                f"Бронь имеет статус '{r.status.value}'"
            )
        # SQLite теряет tz, добавим UTC если её нет
        expires_at = r.expires_at if r.expires_at.tzinfo else r.expires_at.replace(tzinfo=timezone.utc)
        if expires_at <= now:
            raise ReservationNotActive("Время брони истекло")
    return items


def cancel_reservation(db: Session, token: str, user: User) -> int:
    """
    Отменяет бронь (помечает все её позиции как CANCELLED).
    Возвращает количество отменённых позиций.
    """
    items = get_reservation_items(db, token, user)
    cancelled = 0
    for r in items:
        if r.status == ReservationStatus.ACTIVE:
            r.status = ReservationStatus.CANCELLED
            cancelled += 1
    db.commit()
    return cancelled


def expire_outdated_reservations(db: Session) -> int:
    """
    Помечает все просроченные активные брони как EXPIRED.
    Используется фоновой задачей или в эндпоинте /admin/cleanup-reservations.
    """
    now = datetime.now(timezone.utc)
    candidates = (
        db.query(StockReservation)
        .filter(StockReservation.status == ReservationStatus.ACTIVE)
        .all()
    )
    count = 0
    for r in candidates:
        expires_at = r.expires_at if r.expires_at.tzinfo else r.expires_at.replace(tzinfo=timezone.utc)
        if expires_at <= now:
            r.status = ReservationStatus.EXPIRED
            count += 1
    db.commit()
    return count
