"""CRUD подарочных наборов с управлением составом (BOM)."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_roles
from app.models import (
    Category,
    Component,
    GiftSet,
    GiftSetComponent,
    Scenario,
    User,
    UserRole,
)
from app.schemas.admin import (
    BomEntry,
    GiftSetAdminResponse,
    GiftSetBomRequest,
    GiftSetCreateRequest,
    GiftSetUpdateRequest,
)

router = APIRouter(prefix="/admin/sets", tags=["admin: sets"])


def _to_admin_response(gift_set: GiftSet) -> GiftSetAdminResponse:
    return GiftSetAdminResponse(
        id=gift_set.id,
        name=gift_set.name,
        slug=gift_set.slug,
        category_id=gift_set.category_id,
        scenario_id=gift_set.scenario_id,
        price=gift_set.price,
        description=gift_set.description,
        image_url=gift_set.image_url,
        is_published=gift_set.is_published,
        components=[
            BomEntry(component_id=c.component_id, quantity=c.quantity)
            for c in gift_set.components
        ],
    )


@router.get("", response_model=list[GiftSetAdminResponse])
def list_sets(
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    """В отличие от публичного /catalog/sets — возвращает ВСЕ наборы, включая черновики."""
    sets = db.query(GiftSet).order_by(GiftSet.name).all()
    return [_to_admin_response(s) for s in sets]


@router.post("", response_model=GiftSetAdminResponse, status_code=status.HTTP_201_CREATED)
def create_set(
    payload: GiftSetCreateRequest,
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    if db.query(GiftSet).filter(GiftSet.slug == payload.slug).first():
        raise HTTPException(409, "Набор с таким slug уже существует")
    if db.query(Category).filter(Category.id == payload.category_id).first() is None:
        raise HTTPException(400, "Категория не найдена")
    if db.query(Scenario).filter(Scenario.id == payload.scenario_id).first() is None:
        raise HTTPException(400, "Сценарий не найден")

    gift_set = GiftSet(**payload.model_dump())
    db.add(gift_set)
    db.commit()
    db.refresh(gift_set)
    return _to_admin_response(gift_set)


@router.put("/{set_id}", response_model=GiftSetAdminResponse)
def update_set(
    set_id: int,
    payload: GiftSetUpdateRequest,
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    gift_set = db.query(GiftSet).filter(GiftSet.id == set_id).first()
    if gift_set is None:
        raise HTTPException(404, "Набор не найден")

    update_data = payload.model_dump(exclude_none=True)
    if "category_id" in update_data:
        if db.query(Category).filter(Category.id == update_data["category_id"]).first() is None:
            raise HTTPException(400, "Категория не найдена")
    if "scenario_id" in update_data:
        if db.query(Scenario).filter(Scenario.id == update_data["scenario_id"]).first() is None:
            raise HTTPException(400, "Сценарий не найден")

    for field, value in update_data.items():
        setattr(gift_set, field, value)
    db.commit()
    db.refresh(gift_set)
    return _to_admin_response(gift_set)


@router.delete("/{set_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_set(
    set_id: int,
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    gift_set = db.query(GiftSet).filter(GiftSet.id == set_id).first()
    if gift_set is None:
        raise HTTPException(404, "Набор не найден")
    try:
        db.delete(gift_set)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            409,
            "Набор нельзя удалить: на него ссылаются существующие заказы. "
            "Используйте снятие с публикации (is_published=false).",
        )


@router.put("/{set_id}/components", response_model=GiftSetAdminResponse)
def update_set_bom(
    set_id: int,
    payload: GiftSetBomRequest,
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    """
    Заменяет состав набора на присланный список целиком.
    Старые позиции удаляются, новые добавляются.
    """
    gift_set = db.query(GiftSet).filter(GiftSet.id == set_id).first()
    if gift_set is None:
        raise HTTPException(404, "Набор не найден")

    # Проверим существование всех компонентов
    component_ids = [e.component_id for e in payload.components]
    if len(component_ids) != len(set(component_ids)):
        raise HTTPException(400, "В составе встречаются дубликаты компонентов")

    found = db.query(Component).filter(Component.id.in_(component_ids)).all()
    if len(found) != len(component_ids):
        raise HTTPException(400, "Один или несколько компонентов не найдены")

    # Чистим старый состав
    db.query(GiftSetComponent).filter(GiftSetComponent.gift_set_id == set_id).delete()

    # Записываем новый
    for entry in payload.components:
        db.add(GiftSetComponent(
            gift_set_id=set_id,
            component_id=entry.component_id,
            quantity=entry.quantity,
        ))

    db.commit()
    db.refresh(gift_set)
    return _to_admin_response(gift_set)
