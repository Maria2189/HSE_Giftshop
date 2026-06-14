"""
Этот файл собирает все модели в одном месте.

Когда Alembic будет генерировать миграции, ему нужно увидеть ВСЕ модели,
чтобы понять, какие таблицы создавать. Импортируем их сюда — и всё
подтягивается автоматически.
"""
from app.models.base import Base
from app.models.user import User, UserRole
from app.models.category import Category
from app.models.supplier import Supplier
from app.models.component import Component, ComponentStockMovement, StockMovementType
from app.models.scenario import Scenario
from app.models.gift_set import GiftSet, GiftSetComponent
from app.models.customer import Customer
from app.models.order import (
    Order,
    OrderItem,
    OrderStatusHistory,
    OrderStatus,
    DeliveryMethod,
)
from app.models.cart import CartItem
from app.models.reservation import StockReservation, ReservationStatus

__all__ = [
    "Base",
    "User",
    "UserRole",
    "Category",
    "Supplier",
    "Component",
    "ComponentStockMovement",
    "StockMovementType",
    "Scenario",
    "GiftSet",
    "GiftSetComponent",
    "Customer",
    "Order",
    "OrderItem",
    "OrderStatusHistory",
    "OrderStatus",
    "DeliveryMethod",
    "CartItem",
    "StockReservation",
    "ReservationStatus",
]
