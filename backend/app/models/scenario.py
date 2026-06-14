"""
Scenario — справочник внешних цифровых сервисов (сценариев).

Это НЕ контент внутри нашей системы — мы храним только метаданные
о сервисе: название, URL, краткое описание для администратора.
Один сценарий может использоваться в нескольких наборах.
"""
from typing import TYPE_CHECKING, List
from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.gift_set import GiftSet


class Scenario(Base, TimestampMixin):
    __tablename__ = "scenarios"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    external_url: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[str | None] = mapped_column(String(2000))

    gift_sets: Mapped[List["GiftSet"]] = relationship(back_populates="scenario")
