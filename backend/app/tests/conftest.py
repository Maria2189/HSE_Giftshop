"""
Общие фикстуры для всех тестов.
Тестовая база — отдельный файл SQLite в /tmp, пересоздаётся перед каждым тестом.
"""
import os
import pytest
from decimal import Decimal
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

os.environ["DATABASE_URL"] = "sqlite:///./test.db"
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest"

from app.core.database import get_db  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.main import app  # noqa: E402
from app.models import (  # noqa: E402
    Base,
    Category,
    Scenario,
    GiftSet,
    GiftSetComponent,
    Component,
    ComponentStockMovement,
    StockMovementType,
    User,
    UserRole,
)

TEST_DB_URL = "sqlite:///./test.db"
test_engine = create_engine(
    TEST_DB_URL, connect_args={"check_same_thread": False}
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def reset_db():
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    yield
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def db_session():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


# ====== Хелперы для подготовки данных ======

def make_user(db, email: str, role: UserRole = UserRole.CUSTOMER, password: str = "secret123"):
    user = User(
        email=email,
        password_hash=hash_password(password),
        full_name=email.split("@")[0],
        role=role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def login_as(client, email: str, password: str = "secret123") -> dict:
    """Логинится и возвращает заголовок Authorization для дальнейших запросов."""
    response = client.post(
        "/auth/login",
        data={"username": email, "password": password},
    )
    assert response.status_code == 200, response.text
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def seed_catalog(db_session):
    """
    Создаёт:
    - 1 категорию "Для пары"
    - 1 сценарий
    - 2 компонента: плед (PLED), какао (KAKAO), оба со стартовым приходом 50
    - 1 опубликованный набор "Тестовый набор" (1 плед + 1 какао)
    Возвращает словарь с ключами: category, scenario, gift_set, components.
    """
    category = Category(name="Для пары", slug="for-couple")
    db_session.add(category)
    scenario = Scenario(
        title="Тестовый сценарий",
        external_url="https://example.com/test",
    )
    db_session.add(scenario)
    db_session.flush()

    pled = Component(sku="PLED-T", name="Плед тест", unit="шт", unit_cost=Decimal("100"))
    kakao = Component(sku="KAKAO-T", name="Какао тест", unit="пакет", unit_cost=Decimal("50"))
    db_session.add_all([pled, kakao])
    db_session.flush()

    # Стартовый приход 50 каждого
    db_session.add_all([
        ComponentStockMovement(
            component_id=pled.id,
            movement_type=StockMovementType.INCOMING,
            quantity=50,
        ),
        ComponentStockMovement(
            component_id=kakao.id,
            movement_type=StockMovementType.INCOMING,
            quantity=50,
        ),
    ])

    gift_set = GiftSet(
        name="Тестовый набор",
        slug="test-set",
        category_id=category.id,
        scenario_id=scenario.id,
        price=Decimal("1000"),
        description="Тестовое описание",
        is_published=True,
    )
    db_session.add(gift_set)
    db_session.flush()

    db_session.add_all([
        GiftSetComponent(gift_set_id=gift_set.id, component_id=pled.id, quantity=1),
        GiftSetComponent(gift_set_id=gift_set.id, component_id=kakao.id, quantity=1),
    ])
    db_session.commit()

    return {
        "category": category,
        "scenario": scenario,
        "gift_set": gift_set,
        "pled": pled,
        "kakao": kakao,
    }
