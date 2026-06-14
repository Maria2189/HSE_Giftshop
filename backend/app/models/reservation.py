"""
StockReservation — временное резервирование набора на время оформления заказа.

Логика:
    1. Пользователь нажимает «Перейти к оформлению» в корзине.
    2. Backend создаёт ОДНУ запись StockReservation на КАЖДЫЙ набор в корзине,
       объединяя их по reservation_token (общий для всех позиций).
    3. Пока бронь активна (status = ACTIVE и expires_at > now()),
       её количество вычитается из доступного остатка набора, чтобы
       другие покупатели не могли «увести» товар.
    4. По истечении 20 минут или при отмене статус меняется на EXPIRED/CANCELLED.
    5. При успешном оформлении заказа статус меняется на CONVERTED.

reservation_token — общий идентификатор ВСЕЙ брони (строка из 32 символов).
Один токен может объединять несколько StockReservation (по одной на набор).
"""
import enum
from datetime import datetime
from typing import TYPE_CHECKING
from sqlalchemy import ForeignKey, String, DateTime, Enum as SQLEnum, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.user import User
    from app.models.gift_set import GiftSet


class ReservationStatus(str, enum.Enum):
    ACTIVE = "active"        # бронь действует (по времени и явному статусу)
    CONVERTED = "converted"  # бронь успешно превратилась в заказ
    CANCELLED = "cancelled"  # пользователь отменил оформление
    EXPIRED = "expired"      # время вышло, бронь снята автоматически


class StockReservation(Base, TimestampMixin):
    __tablename__ = "stock_reservations"
    __table_args__ = (
        CheckConstraint("quantity > 0", name="ck_reservation_quantity_positive"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    reservation_token: Mapped[str] = mapped_column(
        String(64), nullable=False, index=True
    )
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    gift_set_id: Mapped[int] = mapped_column(
        ForeignKey("gift_sets.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    quantity: Mapped[int] = mapped_column(nullable=False)
    status: Mapped[ReservationStatus] = mapped_column(
        SQLEnum(ReservationStatus, name="reservation_status"),
        nullable=False,
        default=ReservationStatus.ACTIVE,
        index=True,
    )
    expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, index=True
    )

    user: Mapped["User"] = relationship()
    gift_set: Mapped["GiftSet"] = relationship()
