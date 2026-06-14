"""CRUD компонентов и регистрация движений остатков."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_roles
from app.models import Component, User, UserRole
from app.schemas.admin import (
    ComponentCreateRequest,
    ComponentUpdateRequest,
    ComponentResponse,
    StockMovementRequest,
    StockMovementResponse,
)
from app.services import stock_service, stock_movement_service

router = APIRouter(prefix="/admin/components", tags=["admin: components"])


def _to_component_response(component: Component, db: Session) -> ComponentResponse:
    return ComponentResponse(
        id=component.id,
        sku=component.sku,
        name=component.name,
        unit=component.unit,
        unit_cost=component.unit_cost,
        supplier_id=component.supplier_id,
        description=component.description,
        current_stock=stock_service.current_stock(db, component.id),
    )


@router.get("", response_model=list[ComponentResponse])
def list_components(
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    components = db.query(Component).order_by(Component.sku).all()
    return [_to_component_response(c, db) for c in components]


@router.post("", response_model=ComponentResponse, status_code=status.HTTP_201_CREATED)
def create_component(
    payload: ComponentCreateRequest,
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    if db.query(Component).filter(Component.sku == payload.sku).first():
        raise HTTPException(409, "Компонент с таким SKU уже существует")
    component = Component(**payload.model_dump())
    db.add(component)
    db.commit()
    db.refresh(component)
    return _to_component_response(component, db)


@router.put("/{component_id}", response_model=ComponentResponse)
def update_component(
    component_id: int,
    payload: ComponentUpdateRequest,
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    component = db.query(Component).filter(Component.id == component_id).first()
    if component is None:
        raise HTTPException(404, "Компонент не найден")
    for field, value in payload.model_dump(exclude_none=True).items():
        setattr(component, field, value)
    db.commit()
    db.refresh(component)
    return _to_component_response(component, db)


@router.delete("/{component_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_component(
    component_id: int,
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    component = db.query(Component).filter(Component.id == component_id).first()
    if component is None:
        raise HTTPException(404, "Компонент не найден")
    try:
        db.delete(component)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            409,
            "Компонент нельзя удалить: он входит в состав существующих наборов",
        )


# Движения остатков — отдельный поднабор эндпоинтов в этой же группе
movements_router = APIRouter(
    prefix="/admin/stock-movements", tags=["admin: stock"]
)


@movements_router.post(
    "", response_model=StockMovementResponse, status_code=status.HTTP_201_CREATED
)
def create_stock_movement(
    payload: StockMovementRequest,
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    try:
        movement = stock_movement_service.create_movement(
            db=db,
            component_id=payload.component_id,
            movement_type=payload.movement_type,
            quantity=payload.quantity,
            by_user=user,
            note=payload.note,
        )
    except stock_movement_service.StockMovementError as e:
        raise HTTPException(400, str(e))
    return movement
