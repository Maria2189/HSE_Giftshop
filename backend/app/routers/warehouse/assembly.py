"""
Интерфейс сборщика (роль warehouse).

GET  /warehouse/assembly             — список заказов в сборке
POST /warehouse/assembly/{id}/pack   — пометить заказ упакованным (ASSEMBLY → PACKED)
"""
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_roles
from app.models import Order, OrderStatus, User, UserRole
from app.schemas.admin import OrderAdminResponse, OrderAdminCustomerResponse, OrderAdminItemResponse
from app.services import order_status_service

router = APIRouter(prefix="/warehouse", tags=["warehouse"])


class PackRequest(BaseModel):
    note: str | None = Field(default=None, max_length=1000)


class AssemblyOrderItem(BaseModel):
    gift_set_id: int
    gift_set_name: str
    quantity: int


class AssemblyOrder(BaseModel):
    """Краткий вид заказа для сборщика — только то, что нужно для сборки."""
    id: int
    order_number: str
    status: OrderStatus
    items: list[AssemblyOrderItem]
    delivery_address: str
    notes: str | None = None


@router.get("/assembly", response_model=list[AssemblyOrder])
def assembly_queue(
    user: User = Depends(require_roles(UserRole.WAREHOUSE, UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    """
    Заказы, готовые к сборке: статус ASSEMBLY или AWAITING_COMPONENTS.
    """
    orders = (
        db.query(Order)
        .filter(Order.status.in_([OrderStatus.ASSEMBLY, OrderStatus.AWAITING_COMPONENTS]))
        .order_by(Order.created_at)
        .all()
    )
    return [
        AssemblyOrder(
            id=o.id,
            order_number=o.order_number,
            status=o.status,
            items=[
                AssemblyOrderItem(
                    gift_set_id=it.gift_set_id,
                    gift_set_name=it.gift_set.name,
                    quantity=it.quantity,
                )
                for it in o.items
            ],
            delivery_address=o.delivery_address,
            notes=o.notes,
        )
        for o in orders
    ]


def _to_admin_detail(order: Order):
    return OrderAdminResponse(
        id=order.id,
        order_number=order.order_number,
        status=order.status,
        delivery_method=order.delivery_method,
        delivery_address=order.delivery_address,
        total_amount=order.total_amount,
        notes=order.notes,
        customer=OrderAdminCustomerResponse(
            full_name=order.customer.full_name,
            email=order.customer.email,
            phone=order.customer.phone,
            user_id=order.customer.user_id,
        ),
        items=[
            OrderAdminItemResponse(
                gift_set_id=it.gift_set_id,
                gift_set_name=it.gift_set.name,
                quantity=it.quantity,
                unit_price_snapshot=it.unit_price_snapshot,
                line_total=it.unit_price_snapshot * it.quantity,
            )
            for it in order.items
        ],
        created_at=order.created_at,
    )


@router.post("/assembly/{order_id}/pack", response_model=OrderAdminResponse)
def pack_order(
    order_id: int,
    payload: PackRequest,
    user: User = Depends(require_roles(UserRole.WAREHOUSE, UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    """
    Сборщик помечает заказ упакованным. Допустим только переход
    из ASSEMBLY (или AWAITING_COMPONENTS, если компоненты вернулись)
    в PACKED.
    """
    try:
        order = order_status_service.transition_order(
            db=db,
            order_id=order_id,
            new_status=OrderStatus.PACKED,
            by_user=user,
            note=payload.note or "Упакован сборщиком",
        )
    except order_status_service.OrderNotFound as e:
        raise HTTPException(404, str(e))
    except order_status_service.InvalidTransition as e:
        raise HTTPException(409, str(e))
    return _to_admin_detail(order)
