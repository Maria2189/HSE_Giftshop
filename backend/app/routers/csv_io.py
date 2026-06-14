"""
Импорт и экспорт CSV. Для ADMIN и OWNER.

GET  /admin/exports/components.csv  — выгрузка компонентов
GET  /admin/exports/orders.csv      — выгрузка заказов
POST /admin/imports/components      — массовый импорт компонентов
"""
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_roles
from app.models import User, UserRole
from app.schemas.reports import ImportResultResponse
from app.services import csv_service


# Экспорты
exports_router = APIRouter(prefix="/admin/exports", tags=["admin: exports"])


@exports_router.get("/components.csv")
def export_components(
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    csv_text = csv_service.export_components_csv(db)
    # utf-8-sig — добавит BOM, чтобы Excel правильно отобразил кириллицу
    return Response(
        content="\ufeff" + csv_text,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="components.csv"'},
    )


@exports_router.get("/orders.csv")
def export_orders(
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    csv_text = csv_service.export_orders_csv(db)
    return Response(
        content="\ufeff" + csv_text,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="orders.csv"'},
    )


# Импорты
imports_router = APIRouter(prefix="/admin/imports", tags=["admin: imports"])


@imports_router.post(
    "/components",
    response_model=ImportResultResponse,
    status_code=status.HTTP_200_OK,
)
async def import_components(
    file: UploadFile = File(...),
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    """
    Принимает CSV-файл, добавляет компоненты массово.
    Формат файла: SKU; Название; Единица измерения; Цена за единицу.
    Существующие SKU пропускаются.
    """
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(400, "Ожидается файл с расширением .csv")

    raw = await file.read()
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError:
        try:
            text = raw.decode("cp1251")  # на случай если Excel сохранил в Win-1251
        except UnicodeDecodeError:
            raise HTTPException(
                400, "Не удалось прочитать файл. Сохраните CSV в UTF-8"
            )

    try:
        result = csv_service.import_components_csv(db, text)
    except csv_service.ImportError as e:
        raise HTTPException(400, str(e))

    return result.to_dict()
