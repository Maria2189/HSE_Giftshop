"""
Подключение к базе данных PostgreSQL через SQLAlchemy.

engine    - объект подключения, держит пул соединений с БД
SessionLocal - фабрика сессий: каждая сессия = одна "цепочка" работы с БД
get_db()  - функция-зависимость для эндпоинтов FastAPI: открывает сессию,
            отдаёт её эндпоинту, после ответа корректно закрывает.
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings

engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
