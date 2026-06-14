"""
CartItem — позиция в корзине покупателя.

Корзина хранится в БД (а не в localStorage), что даёт:
    1. Синхронизацию между устройствами (телефон ↔ компьютер)
    2. Историю незавершённых корзин для аналитики
    3. Возможность пересчёта актуальных цен и доступности

Уникальное ограничение (user_id, gift_set_id) гарантирует, что один и тот
же набор не может быть в корзине дважды — добавление уже существующей
позиции просто увеличивает quantity.
"""
from typing import TYPE_CHECKING
from sqlalchemy import ForeignKey, UniqueConstraint, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.user import User
    from app.models.gift_set import GiftSet


class CartItem(Base, TimestampMixin):
    __tablename__ = "cart_items"
    __table_args__ = (
        UniqueConstraint("user_id", "gift_set_id", name="uq_cart_user_set"),
        CheckConstraint("quantity > 0", name="ck_cart_item_quantity_positive"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    gift_set_id: Mapped[int] = mapped_column(
        ForeignKey("gift_sets.id", ondelete="CASCADE"), nullable=False
    )
    quantity: Mapped[int] = mapped_column(nullable=False, default=1)

    user: Mapped["User"] = relationship()
    gift_set: Mapped["GiftSet"] = relationship()
