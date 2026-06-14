"""
Component         — атомарный компонент (плед, какао, печенье и т.д.).
ComponentStockMovement — движение остатков (приход/расход/корректировка).

Текущий остаток компонента = SUM(quantity) по всем его движениям.
"""
import enum
from typing import TYPE_CHECKING, List
from decimal import Decimal
from sqlalchemy import String, Numeric, ForeignKey, Enum as SQLEnum, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.supplier import Supplier
    from app.models.gift_set import GiftSetComponent
    from app.models.user import User


class StockMovementType(str, enum.Enum):
    INCOMING = "incoming"      # приход от поставщика
    OUTGOING = "outgoing"      # расход (отгрузка в заказ, списание брака)
    ADJUSTMENT = "adjustment"  # корректировка (инвентаризация)


class Component(Base, TimestampMixin):
    __tablename__ = "components"
    __table_args__ = (
        CheckConstraint("unit_cost >= 0", name="ck_component_unit_cost_nonneg"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    sku: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    unit: Mapped[str] = mapped_column(String(20), nullable=False, default="шт")
    unit_cost: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=0)
    supplier_id: Mapped[int | None] = mapped_column(
        ForeignKey("suppliers.id", ondelete="RESTRICT")
    )
    description: Mapped[str | None] = mapped_column(String(1000))

    supplier: Mapped["Supplier | None"] = relationship(back_populates="components")
    stock_movements: Mapped[List["ComponentStockMovement"]] = relationship(
        back_populates="component", cascade="all, delete-orphan"
    )
    gift_set_components: Mapped[List["GiftSetComponent"]] = relationship(
        back_populates="component"
    )


class ComponentStockMovement(Base, TimestampMixin):
    __tablename__ = "component_stock_movements"

    id: Mapped[int] = mapped_column(primary_key=True)
    component_id: Mapped[int] = mapped_column(
        ForeignKey("components.id", ondelete="CASCADE"), index=True, nullable=False
    )
    movement_type: Mapped[StockMovementType] = mapped_column(
        SQLEnum(StockMovementType, name="stock_movement_type"), nullable=False
    )
    # quantity со знаком: приход +N, расход -N, корректировка ±N
    quantity: Mapped[int] = mapped_column(nullable=False)
    note: Mapped[str | None] = mapped_column(String(500))
    created_by_user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL")
    )

    component: Mapped["Component"] = relationship(back_populates="stock_movements")
    created_by: Mapped["User | None"] = relationship()
