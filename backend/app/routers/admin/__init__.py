"""
Эндпоинты обслуживания, доступные только admin/owner.
На этапе 4 здесь только один — для ручной чистки протухших броней.
В полноценном продакшене это бы делала фоновая задача (cron, Celery beat).
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_roles
from app.models import User, UserRole
from app.services import reservation_service

router = APIRouter(prefix="/admin", tags=["admin"])


@router.post("/cleanup-reservations")
def cleanup_reservations(
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    count = reservation_service.expire_outdated_reservations(db)
    return {"expired_count": count}
