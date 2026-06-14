"""
User — учётная запись с логином и паролем.

Имеет одну из четырёх ролей:
    OWNER     — владелец (полный доступ, аналитика, управление пользователями)
    ADMIN     — администратор (каталог, заказы, цифровые сервисы)
    WAREHOUSE — сборщик/кладовщик (только сборка заказов)
    CUSTOMER  — зарегистрированный покупатель (история заказов)

NB: гостевые покупатели (без регистрации) хранятся в таблице customers
без привязки к users.
"""
import enum
from sqlalchemy import String, Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin


class UserRole(str, enum.Enum):
    OWNER = "owner"
    ADMIN = "admin"
    WAREHOUSE = "warehouse"
    CUSTOMER = "customer"


class User(Base, TimestampMixin):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(
        SQLEnum(UserRole, name="user_role"), nullable=False, default=UserRole.CUSTOMER
    )
