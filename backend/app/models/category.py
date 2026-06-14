"""
Category — категория наборов (например, "Для пары", "Для семьи", "Тематические").

slug — короткое латинское имя для URL (для-пары → for-couple).
"""
from typing import TYPE_CHECKING, List
from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.gift_set import GiftSet


class Category(Base, TimestampMixin):
    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    slug: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(String(500))

    gift_sets: Mapped[List["GiftSet"]] = relationship(back_populates="category")
