"""
GiftSet         — подарочный набор (карточка товара).
GiftSetComponent — состав набора (BOM, связь "многие-ко-многим" с количеством).

GiftSet привязан к Scenario (внешнему цифровому сервису) — связь M:1.
Доступность набора рассчитывается как min(текущий_остаток_i / qty_i)
по всем компонентам набора.
"""
from typing import TYPE_CHECKING, List
from decimal import Decimal
from sqlalchemy import String, Numeric, ForeignKey, Boolean, UniqueConstraint, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.category import Category
    from app.models.scenario import Scenario
    from app.models.component import Component
    from app.models.order import OrderItem


class GiftSet(Base, TimestampMixin):
    __tablename__ = "gift_sets"
    __table_args__ = (
        CheckConstraint("price >= 0", name="ck_gift_set_price_nonneg"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    slug: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    category_id: Mapped[int] = mapped_column(
        ForeignKey("categories.id", ondelete="RESTRICT"), nullable=False
    )
    scenario_id: Mapped[int] = mapped_column(
        ForeignKey("scenarios.id", ondelete="RESTRICT"), nullable=False
    )
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    description: Mapped[str | None] = mapped_column(String(5000))
    image_url: Mapped[str | None] = mapped_column(String(500))
    is_published: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    category: Mapped["Category"] = relationship(back_populates="gift_sets")
    scenario: Mapped["Scenario"] = relationship(back_populates="gift_sets")
    components: Mapped[List["GiftSetComponent"]] = relationship(
        back_populates="gift_set", cascade="all, delete-orphan"
    )
    order_items: Mapped[List["OrderItem"]] = relationship(back_populates="gift_set")


class GiftSetComponent(Base, TimestampMixin):
    __tablename__ = "gift_set_components"
    __table_args__ = (
        UniqueConstraint("gift_set_id", "component_id", name="uq_giftset_component"),
        CheckConstraint("quantity > 0", name="ck_giftset_component_quantity_positive"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    gift_set_id: Mapped[int] = mapped_column(
        ForeignKey("gift_sets.id", ondelete="CASCADE"), nullable=False
    )
    component_id: Mapped[int] = mapped_column(
        ForeignKey("components.id", ondelete="RESTRICT"), nullable=False
    )
    quantity: Mapped[int] = mapped_column(nullable=False)

    gift_set: Mapped["GiftSet"] = relationship(back_populates="components")
    component: Mapped["Component"] = relationship(back_populates="gift_set_components")
