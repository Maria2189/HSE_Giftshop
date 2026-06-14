"""Схемы для админских CRUD-эндпоинтов."""
from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, Field, EmailStr

from app.models import OrderStatus, DeliveryMethod, StockMovementType


# ====== Категории ======

class CategoryCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    slug: str = Field(min_length=1, max_length=100, pattern=r"^[a-z0-9-]+$")
    description: str | None = Field(default=None, max_length=500)


class CategoryUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=500)


# ====== Поставщики ======

class SupplierCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    contact_email: EmailStr | None = None
    contact_phone: str | None = Field(default=None, max_length=50)
    notes: str | None = Field(default=None, max_length=1000)


class SupplierUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    contact_email: EmailStr | None = None
    contact_phone: str | None = Field(default=None, max_length=50)
    notes: str | None = Field(default=None, max_length=1000)


class SupplierResponse(BaseModel):
    id: int
    name: str
    contact_email: str | None = None
    contact_phone: str | None = None
    notes: str | None = None

    model_config = {"from_attributes": True}


# ====== Компоненты ======

class ComponentCreateRequest(BaseModel):
    sku: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=255)
    unit: str = Field(default="шт", max_length=20)
    unit_cost: Decimal = Field(ge=0)
    supplier_id: int | None = None
    description: str | None = Field(default=None, max_length=1000)


class ComponentUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    unit: str | None = Field(default=None, max_length=20)
    unit_cost: Decimal | None = Field(default=None, ge=0)
    supplier_id: int | None = None
    description: str | None = Field(default=None, max_length=1000)


class ComponentResponse(BaseModel):
    id: int
    sku: str
    name: str
    unit: str
    unit_cost: Decimal
    supplier_id: int | None = None
    description: str | None = None
    current_stock: int  # текущий физический остаток

    model_config = {"from_attributes": True}


# ====== Сценарии ======

class ScenarioCreateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    external_url: str = Field(min_length=1, max_length=500)
    description: str | None = Field(default=None, max_length=2000)


class ScenarioUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    external_url: str | None = Field(default=None, min_length=1, max_length=500)
    description: str | None = Field(default=None, max_length=2000)


class ScenarioResponse(BaseModel):
    id: int
    title: str
    external_url: str
    description: str | None = None

    model_config = {"from_attributes": True}


# ====== Наборы ======

class GiftSetCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    slug: str = Field(min_length=1, max_length=255, pattern=r"^[a-z0-9-]+$")
    category_id: int
    scenario_id: int
    price: Decimal = Field(ge=0)
    description: str | None = Field(default=None, max_length=5000)
    image_url: str | None = Field(default=None, max_length=500)
    is_published: bool = False


class GiftSetUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    category_id: int | None = None
    scenario_id: int | None = None
    price: Decimal | None = Field(default=None, ge=0)
    description: str | None = Field(default=None, max_length=5000)
    image_url: str | None = Field(default=None, max_length=500)
    is_published: bool | None = None


class BomEntry(BaseModel):
    component_id: int
    quantity: int = Field(gt=0)


class GiftSetBomRequest(BaseModel):
    components: list[BomEntry]


class GiftSetAdminResponse(BaseModel):
    id: int
    name: str
    slug: str
    category_id: int
    scenario_id: int
    price: Decimal
    description: str | None = None
    image_url: str | None = None
    is_published: bool
    components: list[BomEntry]


# ====== Движения остатков ======

class StockMovementRequest(BaseModel):
    component_id: int
    movement_type: StockMovementType
    quantity: int = Field(description="Положительное для прихода, отрицательное для расхода/корректировки")
    note: str | None = Field(default=None, max_length=500)


class StockMovementResponse(BaseModel):
    id: int
    component_id: int
    movement_type: StockMovementType
    quantity: int
    note: str | None = None
    created_by_user_id: int | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


# ====== Управление заказами ======

class OrderStatusChangeRequest(BaseModel):
    new_status: OrderStatus
    note: str | None = Field(default=None, max_length=1000)


class OrderAdminItemResponse(BaseModel):
    gift_set_id: int
    gift_set_name: str
    quantity: int
    unit_price_snapshot: Decimal
    line_total: Decimal


class OrderAdminCustomerResponse(BaseModel):
    full_name: str
    email: str
    phone: str
    user_id: int | None = None


class OrderAdminResponse(BaseModel):
    id: int
    order_number: str
    status: OrderStatus
    delivery_method: DeliveryMethod
    delivery_address: str
    total_amount: Decimal
    notes: str | None = None
    customer: OrderAdminCustomerResponse
    items: list[OrderAdminItemResponse]
    created_at: datetime


class OrderAdminSummary(BaseModel):
    """Краткая карточка для списка заказов в админке."""
    id: int
    order_number: str
    status: OrderStatus
    customer_name: str
    customer_email: str
    total_amount: Decimal
    items_count: int
    created_at: datetime


class OrderStatusHistoryEntry(BaseModel):
    status: OrderStatus
    changed_by_user_id: int | None = None
    changed_by_name: str | None = None
    note: str | None = None
    created_at: datetime
