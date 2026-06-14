"""
Тесты эндпоинтов аутентификации и проверки ролей.

Каждый тест — отдельная функция, начинается с test_. pytest сам их
найдёт и запустит. Внутри теста:
    1. Подготавливаем данные
    2. Делаем HTTP-запрос через client
    3. Проверяем ожидаемый результат через assert
"""
from app.core.security import hash_password
from app.models import User, UserRole


# ====== Helpers ======

def create_user(db, email: str, password: str, role: UserRole, full_name: str = "Test User"):
    """Создаёт пользователя в тестовой базе и возвращает его."""
    user = User(
        email=email,
        password_hash=hash_password(password),
        full_name=full_name,
        role=role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def login(client, email: str, password: str) -> str:
    """Логинится и возвращает access_token."""
    response = client.post(
        "/auth/login",
        data={"username": email, "password": password},  # form-data, не JSON!
    )
    assert response.status_code == 200, f"Login failed: {response.text}"
    return response.json()["access_token"]


def auth_header(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


# ====== Тесты регистрации ======

def test_register_success(client):
    response = client.post(
        "/auth/register",
        json={
            "email": "newuser@test.ru",
            "password": "secret123",
            "full_name": "Новый Пользователь",
        },
    )
    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "newuser@test.ru"
    assert body["role"] == "customer"
    # Хеш пароля НЕ должен возвращаться в ответе
    assert "password" not in body
    assert "password_hash" not in body


def test_register_duplicate_email_fails(client):
    payload = {
        "email": "dup@test.ru",
        "password": "secret123",
        "full_name": "First",
    }
    client.post("/auth/register", json=payload)
    response = client.post("/auth/register", json=payload)
    assert response.status_code == 409


def test_register_short_password_fails(client):
    response = client.post(
        "/auth/register",
        json={"email": "short@test.ru", "password": "abc", "full_name": "X"},
    )
    assert response.status_code == 422  # validation error


def test_register_invalid_email_fails(client):
    response = client.post(
        "/auth/register",
        json={"email": "not-an-email", "password": "secret123", "full_name": "X"},
    )
    assert response.status_code == 422


# ====== Тесты входа ======

def test_login_success_returns_token(client, db_session):
    create_user(db_session, "user@test.ru", "secret123", UserRole.CUSTOMER)
    response = client.post(
        "/auth/login",
        data={"username": "user@test.ru", "password": "secret123"},
    )
    assert response.status_code == 200
    body = response.json()
    assert "access_token" in body
    assert body["token_type"] == "bearer"
    # Токен — это непустая строка с двумя точками (header.payload.signature)
    assert body["access_token"].count(".") == 2


def test_login_wrong_password_fails(client, db_session):
    create_user(db_session, "user@test.ru", "secret123", UserRole.CUSTOMER)
    response = client.post(
        "/auth/login",
        data={"username": "user@test.ru", "password": "WRONG"},
    )
    assert response.status_code == 401


def test_login_unknown_email_fails(client):
    response = client.post(
        "/auth/login",
        data={"username": "ghost@test.ru", "password": "anything"},
    )
    assert response.status_code == 401


# ====== Тесты эндпоинта /auth/me ======

def test_me_returns_current_user(client, db_session):
    create_user(db_session, "me@test.ru", "secret123", UserRole.ADMIN, "Анна Админ")
    token = login(client, "me@test.ru", "secret123")
    response = client.get("/auth/me", headers=auth_header(token))
    assert response.status_code == 200
    body = response.json()
    assert body["email"] == "me@test.ru"
    assert body["full_name"] == "Анна Админ"
    assert body["role"] == "admin"


def test_me_without_token_returns_401(client):
    response = client.get("/auth/me")
    assert response.status_code == 401


def test_me_with_garbage_token_returns_401(client):
    response = client.get("/auth/me", headers=auth_header("not-a-valid-token"))
    assert response.status_code == 401


# ====== Тесты ролевого доступа ======

def test_admin_endpoint_allows_admin(client, db_session):
    create_user(db_session, "admin@test.ru", "secret123", UserRole.ADMIN)
    token = login(client, "admin@test.ru", "secret123")
    response = client.get("/demo/admin-only", headers=auth_header(token))
    assert response.status_code == 200


def test_admin_endpoint_allows_owner(client, db_session):
    create_user(db_session, "owner@test.ru", "secret123", UserRole.OWNER)
    token = login(client, "owner@test.ru", "secret123")
    response = client.get("/demo/admin-only", headers=auth_header(token))
    assert response.status_code == 200


def test_admin_endpoint_forbids_customer(client, db_session):
    create_user(db_session, "buyer@test.ru", "secret123", UserRole.CUSTOMER)
    token = login(client, "buyer@test.ru", "secret123")
    response = client.get("/demo/admin-only", headers=auth_header(token))
    assert response.status_code == 403


def test_admin_endpoint_forbids_warehouse(client, db_session):
    create_user(db_session, "wh@test.ru", "secret123", UserRole.WAREHOUSE)
    token = login(client, "wh@test.ru", "secret123")
    response = client.get("/demo/admin-only", headers=auth_header(token))
    assert response.status_code == 403


def test_warehouse_endpoint_forbids_admin(client, db_session):
    create_user(db_session, "admin@test.ru", "secret123", UserRole.ADMIN)
    token = login(client, "admin@test.ru", "secret123")
    response = client.get("/demo/warehouse-only", headers=auth_header(token))
    assert response.status_code == 403


def test_anyone_endpoint_allows_any_authenticated(client, db_session):
    create_user(db_session, "anyone@test.ru", "secret123", UserRole.CUSTOMER)
    token = login(client, "anyone@test.ru", "secret123")
    response = client.get("/demo/anyone", headers=auth_header(token))
    assert response.status_code == 200
    assert "Привет" in response.json()["message"]


def test_anyone_endpoint_rejects_anonymous(client):
    response = client.get("/demo/anyone")
    assert response.status_code == 401
