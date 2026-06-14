"""CRUD цифровых сценариев (внешних сервисов)."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_roles
from app.models import Scenario, User, UserRole
from app.schemas.admin import (
    ScenarioCreateRequest,
    ScenarioUpdateRequest,
    ScenarioResponse,
)

router = APIRouter(prefix="/admin/scenarios", tags=["admin: scenarios"])


@router.get("", response_model=list[ScenarioResponse])
def list_scenarios(
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    return db.query(Scenario).order_by(Scenario.title).all()


@router.post("", response_model=ScenarioResponse, status_code=status.HTTP_201_CREATED)
def create_scenario(
    payload: ScenarioCreateRequest,
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    scenario = Scenario(**payload.model_dump())
    db.add(scenario)
    db.commit()
    db.refresh(scenario)
    return scenario


@router.put("/{scenario_id}", response_model=ScenarioResponse)
def update_scenario(
    scenario_id: int,
    payload: ScenarioUpdateRequest,
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    scenario = db.query(Scenario).filter(Scenario.id == scenario_id).first()
    if scenario is None:
        raise HTTPException(404, "Сценарий не найден")
    for field, value in payload.model_dump(exclude_none=True).items():
        setattr(scenario, field, value)
    db.commit()
    db.refresh(scenario)
    return scenario


@router.delete("/{scenario_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_scenario(
    scenario_id: int,
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    scenario = db.query(Scenario).filter(Scenario.id == scenario_id).first()
    if scenario is None:
        raise HTTPException(404, "Сценарий не найден")
    try:
        db.delete(scenario)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            409,
            "Сценарий нельзя удалить: к нему привязаны существующие наборы",
        )
