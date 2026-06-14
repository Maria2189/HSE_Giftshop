"""
Зависимости (Depends) для эндпоинтов FastAPI.

get_current_user      — извлекает текущего пользователя из JWT.
get_current_active_user — то же, плюс гарантия что пользователь не None.
require_roles(...)    — фабрика: возвращает зависимость, которая пускает
                        только пользователей с одной из указанных ролей.

Использование в эндпоинте:
    @router.get("/admin/orders")
    def list_orders(user: User = Depends(require_roles(UserRole.ADMIN))):
        ...
"""
from typing import Iterable

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_access_token
from app.models import User, UserRole

# tokenUrl — эндпоинт для получения токена. Swagger UI использует его,
# чтобы автоматически делать форму авторизации.
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login", auto_error=False)


def get_current_user(
    token: str | None = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Не удалось распознать пользователя",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if token is None:
        raise credentials_exception

    user_id = decode_access_token(token)
    if user_id is None:
        raise credentials_exception

    try:
        user = db.query(User).filter(User.id == int(user_id)).first()
    except (ValueError, TypeError):
        raise credentials_exception

    if user is None:
        raise credentials_exception
    return user


def require_roles(*roles: UserRole):
    """
    Возвращает зависимость, которая пускает только пользователей
    с одной из указанных ролей. Если ролей не указано — пускает любого
    авторизованного.
    """
    allowed: set[UserRole] = set(roles)

    def _checker(user: User = Depends(get_current_user)) -> User:
        if allowed and user.role not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Недостаточно прав для выполнения операции",
            )
        return user

    return _checker
