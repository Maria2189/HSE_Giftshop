"""Схемы для эндпоинтов отчётов."""
from datetime import date
from decimal import Decimal
from pydantic import BaseModel


class RevenueSummaryResponse(BaseModel):
    date_from: date
    date_to: date
    total_revenue: Decimal
    orders_count: int
    average_check: Decimal


class TopSetEntry(BaseModel):
    gift_set_id: int
    gift_set_name: str
    units_sold: int
    revenue: Decimal


class ComponentUsageEntry(BaseModel):
    component_id: int
    sku: str
    name: str
    unit: str
    total_used: int


class ImportResultResponse(BaseModel):
    created: int
    skipped: int
    errors: list[str]
