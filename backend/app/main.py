"""
Главный файл backend-приложения.

На этапе 5б добавлены отчёты и импорт/экспорт CSV:
    /reports/*                — аналитические отчёты (только OWNER)
    /admin/exports/*.csv      — выгрузка компонентов и заказов в CSV
    /admin/imports/components — массовый импорт компонентов
"""
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user, require_roles
from app.models import Category, GiftSet, Component, User, UserRole

# Старые роутеры
from app.routers import (
    admin as admin_legacy_router,  # /admin/cleanup-reservations
    auth as auth_router,
    cart as cart_router,
    catalog as catalog_router,
    orders as orders_router,
    reservations as reservations_router,
)

# Новые роутеры этапа 5а
from app.routers.admin import (
    categories as admin_categories,
    components as admin_components,
    gift_sets as admin_gift_sets,
    orders as admin_orders,
    scenarios as admin_scenarios,
    suppliers as admin_suppliers,
)
from app.routers.warehouse import assembly as warehouse_assembly

# Новые роутеры этапа 5б
from app.routers import reports as reports_router
from app.routers import csv_io as csv_io_router

app = FastAPI(title="Gift Shop API", version="0.6.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Auth & публичные
app.include_router(auth_router.router)
app.include_router(catalog_router.router)
app.include_router(cart_router.router)
app.include_router(reservations_router.router)
app.include_router(orders_router.orders_router)
app.include_router(orders_router.me_router)
app.include_router(admin_legacy_router.router)

# Админка (этап 5а)
app.include_router(admin_categories.router)
app.include_router(admin_suppliers.router)
app.include_router(admin_components.router)
app.include_router(admin_components.movements_router)
app.include_router(admin_scenarios.router)
app.include_router(admin_gift_sets.router)
app.include_router(admin_orders.router)

# Сборщик
app.include_router(warehouse_assembly.router)

# Этап 5б — отчёты и CSV
app.include_router(reports_router.router)
app.include_router(csv_io_router.exports_router)
app.include_router(csv_io_router.imports_router)


# ====== Системные эндпоинты ======

@app.get("/")
async def root():
    return {"message": "Gift Shop API. См. /docs"}


@app.get("/health", tags=["system"])
async def health():
    return {"status": "ok"}


@app.get("/db/stats", tags=["system"])
async def db_stats(db: Session = Depends(get_db)):
    return {
        "categories": db.query(Category).count(),
        "components": db.query(Component).count(),
        "gift_sets": db.query(GiftSet).count(),
    }


# ====== Демо-эндпоинты (этап 3, оставлены для тестов) ======

@app.get("/demo/anyone", tags=["demo"])
def demo_anyone(user: User = Depends(get_current_user)):
    return {"message": f"Привет, {user.full_name}! Ваша роль: {user.role.value}"}


@app.get("/demo/admin-only", tags=["demo"])
def demo_admin_only(
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
):
    return {"message": f"Добро пожаловать в админку, {user.full_name}"}


@app.get("/demo/warehouse-only", tags=["demo"])
def demo_warehouse_only(
    user: User = Depends(require_roles(UserRole.WAREHOUSE)),
):
    return {"message": f"Здравствуй, сборщик {user.full_name}"}
