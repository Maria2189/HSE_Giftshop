"""
Схемы Pydantic для эндпоинтов аутентификации.

Pydantic — это инструмент валидации данных. Когда фронтенд шлёт нам JSON,
FastAPI прогоняет его через Pydantic-схему: если данные не подходят
(нет нужных полей, неверный тип) — автоматически возвращается ошибка 422
с понятным описанием. Аналогично для ответов: мы описываем форму ответа,
и FastAPI гарантирует, что в ней не утечёт лишнего (например, password_hash).
"""
from pydantic import BaseModel, EmailStr, Field

from app.models import UserRole


# ====== Входящие (что мы принимаем от фронтенда) ======

class UserRegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=72, description="Пароль 6–72 символа")
    full_name: str = Field(min_length=1, max_length=255)


class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str


# ====== Исходящие (что мы отдаём фронтенду) ======

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    role: UserRole

    model_config = {"from_attributes": True}  # позволяет создавать из ORM-объекта
