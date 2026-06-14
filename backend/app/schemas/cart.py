"""Схемы для корзины."""
from decimal import Decimal
from pydantic import BaseModel, Field


class CartItemRequest(BaseModel):
    gift_set_id: int = Field(gt=0)
    quantity: int = Field(default=1, ge=1, le=999)


class CartItemUpdateRequest(BaseModel):
    quantity: int = Field(ge=0, le=999)  # 0 = удалить позицию


class CartItemResponse(BaseModel):
    gift_set_id: int
    gift_set_name: str
    gift_set_slug: str
    quantity: int
    unit_price: Decimal
    line_total: Decimal


class CartResponse(BaseModel):
    items: list[CartItemResponse]
    total: Decimal
