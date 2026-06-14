"""
Конфигурация приложения. Настройки берутся из переменных окружения,
которые задаются в файле .env (см. корень проекта).
"""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    DATABASE_URL: str
    SECRET_KEY: str = "dev-secret-key-change-in-production"


settings = Settings()
