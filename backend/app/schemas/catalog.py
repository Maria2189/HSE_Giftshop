"""Схемы для публичного каталога."""
from decimal import Decimal
from pydantic import BaseModel


class CategoryResponse(BaseModel):
    id: int
    name: str
    slug: str
    description: str | None = None

    model_config = {"from_attributes": True}


class GiftSetSummary(BaseModel):
    """Краткая карточка набора в листинге каталога."""
    id: int
    name: str
    slug: str
    price: Decimal
    description: str | None = None
    image_url: str | None = None
    category_id: int
    category_name: str
    available: int  # сколько штук можно прямо сейчас собрать


class GiftSetComponentInfo(BaseModel):
    name: str
    quantity: int
    unit: str


class ScenarioInfo(BaseModel):
    title: str
    external_url: str
    description: str | None = None


class GiftSetDetail(BaseModel):
    """Детальная карточка набора."""
    id: int
    name: str
    slug: str
    price: Decimal
    description: str | None = None
    image_url: str | None = None
    category_id: int
    category_name: str
    components: list[GiftSetComponentInfo]
    scenario: ScenarioInfo
    available: int
