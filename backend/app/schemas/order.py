"""Схемы для заказов."""
from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, EmailStr, Field

from app.models import DeliveryMethod, OrderStatus


class OrderCreateRequest(BaseModel):
    reservation_token: str = Field(min_length=8, max_length=64)
    full_name: str = Field(min_length=1, max_length=255)
    email: EmailStr
    phone: str = Field(min_length=5, max_length=50)
    delivery_address: str = Field(min_length=1, max_length=1000)
    delivery_method: DeliveryMethod
    notes: str | None = Field(default=None, max_length=2000)


class OrderItemResponse(BaseModel):
    gift_set_id: int
    gift_set_name: str
    quantity: int
    unit_price_snapshot: Decimal
    line_total: Decimal


class OrderResponse(BaseModel):
    id: int
    order_number: str
    status: OrderStatus
    delivery_method: DeliveryMethod
    delivery_address: str
    total_amount: Decimal
    notes: str | None = None
    items: list[OrderItemResponse]
    created_at: datetime


class OrderSummary(BaseModel):
    """Краткая карточка для списка заказов."""
    id: int
    order_number: str
    status: OrderStatus
    total_amount: Decimal
    items_count: int
    created_at: datetime
