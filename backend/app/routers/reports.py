"""
Аналитические отчёты. Доступ — только для роли OWNER.

GET /reports/revenue           — сводная выручка за период
GET /reports/top-sets          — топ наборов по выручке
GET /reports/component-usage   — расход компонентов за период
"""
from datetime import date, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_roles
from app.models import User, UserRole
from app.schemas.reports import (
    ComponentUsageEntry,
    RevenueSummaryResponse,
    TopSetEntry,
)
from app.services import reports_service

router = APIRouter(prefix="/reports", tags=["reports"])


def _validate_period(date_from: date, date_to: date):
    if date_from > date_to:
        raise HTTPException(
            400, "Начало периода не может быть позже окончания"
        )
    if (date_to - date_from).days > 366:
        raise HTTPException(
            400, "Период не может превышать 366 дней"
        )


def _default_period() -> tuple[date, date]:
    """По умолчанию — последние 30 дней."""
    today = date.today()
    return today - timedelta(days=30), today


@router.get("/revenue", response_model=RevenueSummaryResponse)
def revenue_report(
    date_from: date | None = Query(None),
    date_to: date | None = Query(None),
    user: User = Depends(require_roles(UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    """Сводная выручка, количество заказов и средний чек за период."""
    if date_from is None or date_to is None:
        date_from, date_to = _default_period()
    _validate_period(date_from, date_to)
    return reports_service.revenue_summary(db, date_from, date_to)


@router.get("/top-sets", response_model=list[TopSetEntry])
def top_sets_report(
    date_from: date | None = Query(None),
    date_to: date | None = Query(None),
    limit: int = Query(10, ge=1, le=100),
    user: User = Depends(require_roles(UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    """Топ наборов по выручке за период."""
    if date_from is None or date_to is None:
        date_from, date_to = _default_period()
    _validate_period(date_from, date_to)
    return reports_service.top_sets_by_revenue(db, date_from, date_to, limit)


@router.get("/component-usage", response_model=list[ComponentUsageEntry])
def component_usage_report(
    date_from: date | None = Query(None),
    date_to: date | None = Query(None),
    user: User = Depends(require_roles(UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    """Расход компонентов за период (только списания)."""
    if date_from is None or date_to is None:
        date_from, date_to = _default_period()
    _validate_period(date_from, date_to)
    return reports_service.component_usage(db, date_from, date_to)
