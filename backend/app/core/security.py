"""
Модуль безопасности — функции для хеширования паролей и работы с JWT.

Используется bcrypt напрямую (без passlib) — это надёжнее с новыми версиями.
JWT (JSON Web Token) — это «электронный пропуск», который сервер выдаёт
пользователю при входе. Состоит из трёх частей, разделённых точками:
    HEADER.PAYLOAD.SIGNATURE
В payload зашиты id пользователя и срок годности. Подпись делается секретным
ключом, поэтому подделать токен нельзя — сервер при проверке посчитает
подпись заново и сравнит.
"""
from datetime import datetime, timedelta, timezone
from typing import Any

import bcrypt
from jose import jwt, JWTError

from app.core.config import settings

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # токен живёт 24 часа


def hash_password(password: str) -> str:
    """Хеширует пароль алгоритмом bcrypt (с автоматической солью)."""
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Проверяет, соответствует ли пароль ранее сохранённому хешу."""
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            password_hash.encode("utf-8"),
        )
    except (ValueError, TypeError):
        return False


def create_access_token(subject: str | int, expires_minutes: int | None = None) -> str:
    """
    Создаёт JWT-токен.

    subject — то, что мы хотим положить внутрь (обычно user.id).
    expires_minutes — на сколько минут токен валиден.
    """
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=expires_minutes or ACCESS_TOKEN_EXPIRE_MINUTES
    )
    payload: dict[str, Any] = {"sub": str(subject), "exp": expire}
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> str | None:
    """
    Декодирует JWT-токен и возвращает subject (id пользователя).
    Если токен невалидный или просрочен — возвращает None.
    """
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[ALGORITHM])
        return payload.get("sub")
    except JWTError:
        return None
