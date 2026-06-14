"""
Публичный каталог. Доступен без авторизации.

GET /catalog/categories          — список категорий
GET /catalog/sets                — опубликованные наборы (с фильтром по категории)
GET /catalog/sets/{slug}         — детальная карточка набора
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import Category, GiftSet
from app.schemas.catalog import (
    CategoryResponse,
    GiftSetComponentInfo,
    GiftSetDetail,
    GiftSetSummary,
    ScenarioInfo,
)
from app.services import stock_service

router = APIRouter(prefix="/catalog", tags=["catalog"])


@router.get("/categories", response_model=list[CategoryResponse])
def list_categories(db: Session = Depends(get_db)):
    return db.query(Category).order_by(Category.name).all()


@router.get("/sets", response_model=list[GiftSetSummary])
def list_sets(
    category_slug: str | None = Query(None),
    db: Session = Depends(get_db),
):
    query = db.query(GiftSet).filter(GiftSet.is_published.is_(True))
    if category_slug:
        category = (
            db.query(Category).filter(Category.slug == category_slug).first()
        )
        if category is None:
            raise HTTPException(status_code=404, detail="Категория не найдена")
        query = query.filter(GiftSet.category_id == category.id)

    sets = query.order_by(GiftSet.name).all()
    return [
        GiftSetSummary(
            id=s.id,
            name=s.name,
            slug=s.slug,
            price=s.price,
            description=s.description,
            image_url=s.image_url,
            category_id=s.category_id,
            category_name=s.category.name,
            available=stock_service.gift_set_availability(db, s.id),
        )
        for s in sets
    ]


@router.get("/sets/{slug}", response_model=GiftSetDetail)
def get_set_detail(slug: str, db: Session = Depends(get_db)):
    gift_set = (
        db.query(GiftSet)
        .filter(GiftSet.slug == slug, GiftSet.is_published.is_(True))
        .first()
    )
    if gift_set is None:
        raise HTTPException(status_code=404, detail="Набор не найден")

    components = [
        GiftSetComponentInfo(
            name=gsc.component.name,
            quantity=gsc.quantity,
            unit=gsc.component.unit,
        )
        for gsc in gift_set.components
    ]

    return GiftSetDetail(
        id=gift_set.id,
        name=gift_set.name,
        slug=gift_set.slug,
        price=gift_set.price,
        description=gift_set.description,
        image_url=gift_set.image_url,
        category_id=gift_set.category_id,
        category_name=gift_set.category.name,
        components=components,
        scenario=ScenarioInfo(
            title=gift_set.scenario.title,
            external_url=gift_set.scenario.external_url,
            description=gift_set.scenario.description,
        ),
        available=stock_service.gift_set_availability(db, gift_set.id),
    )
