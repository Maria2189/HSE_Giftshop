"""
Роутер аутентификации:
    POST /auth/register — зарегистрировать нового пользователя (роль customer)
    POST /auth/login    — войти, получить JWT-токен
    GET  /auth/me       — узнать, кто я (по своему токену)

POST /auth/login принимает данные в формате form-data (а не JSON), как
требует стандарт OAuth2PasswordRequestForm. Это позволяет Swagger UI
автоматически показать форму ввода логина-пароля.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.security import create_access_token, hash_password, verify_password
from app.models import User, UserRole
from app.schemas.auth import (
    TokenResponse,
    UserRegisterRequest,
    UserResponse,
)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Регистрация нового покупателя",
)
def register(payload: UserRegisterRequest, db: Session = Depends(get_db)):
    # Проверим, что email ещё не занят
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Пользователь с таким email уже существует",
        )

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name,
        role=UserRole.CUSTOMER,  # через регистрацию создаются только покупатели
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Вход — выдаёт JWT-токен",
)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    """
    Стандарт OAuth2: поле называется `username`, в него передаётся email.
    """
    user = db.query(User).filter(User.email == form_data.username).first()
    if user is None or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный email или пароль",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = create_access_token(subject=user.id)
    return TokenResponse(access_token=token)


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Информация о текущем пользователе",
)
def me(current_user: User = Depends(get_current_user)):
    return current_user
