"""Управление заказами в админке."""
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_roles
from app.models import Customer, Order, OrderStatus, OrderStatusHistory, User, UserRole
from app.schemas.admin import (
    OrderAdminCustomerResponse,
    OrderAdminItemResponse,
    OrderAdminResponse,
    OrderAdminSummary,
    OrderStatusChangeRequest,
    OrderStatusHistoryEntry,
)
from app.services import order_status_service

router = APIRouter(prefix="/admin/orders", tags=["admin: orders"])


def _to_admin_detail(order: Order) -> OrderAdminResponse:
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


@router.get("", response_model=list[OrderAdminSummary])
def list_orders(
    status_filter: OrderStatus | None = Query(None, alias="status"),
    customer_email: str | None = Query(None),
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    """Список заказов с фильтрами по статусу и email клиента."""
    query = db.query(Order).join(Customer, Customer.id == Order.customer_id)
    if status_filter is not None:
        query = query.filter(Order.status == status_filter)
    if customer_email:
        query = query.filter(Customer.email.ilike(f"%{customer_email}%"))

    orders = query.order_by(Order.created_at.desc()).all()
    return [
        OrderAdminSummary(
            id=o.id,
            order_number=o.order_number,
            status=o.status,
            customer_name=o.customer.full_name,
            customer_email=o.customer.email,
            total_amount=o.total_amount,
            items_count=len(o.items),
            created_at=o.created_at,
        )
        for o in orders
    ]


@router.get("/{order_id}", response_model=OrderAdminResponse)
def get_order(
    order_id: int,
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if order is None:
        raise HTTPException(404, "Заказ не найден")
    return _to_admin_detail(order)


@router.get("/{order_id}/history", response_model=list[OrderStatusHistoryEntry])
def get_order_history(
    order_id: int,
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if order is None:
        raise HTTPException(404, "Заказ не найден")

    history = (
        db.query(OrderStatusHistory)
        .filter(OrderStatusHistory.order_id == order_id)
        .order_by(OrderStatusHistory.created_at)
        .all()
    )
    return [
        OrderStatusHistoryEntry(
            status=h.status,
            changed_by_user_id=h.changed_by_user_id,
            changed_by_name=h.changed_by.full_name if h.changed_by else None,
            note=h.note,
            created_at=h.created_at,
        )
        for h in history
    ]


@router.patch("/{order_id}/status", response_model=OrderAdminResponse)
def change_order_status(
    order_id: int,
    payload: OrderStatusChangeRequest,
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.OWNER)),
    db: Session = Depends(get_db),
):
    """
    Перевод заказа в новый статус. Доступно admin и owner.
    Сборщик использует отдельный эндпоинт /warehouse/assembly/{id}/pack.
    """
    try:
        order = order_status_service.transition_order(
            db=db,
            order_id=order_id,
            new_status=payload.new_status,
            by_user=user,
            note=payload.note,
        )
    except order_status_service.OrderNotFound as e:
        raise HTTPException(404, str(e))
    except order_status_service.InvalidTransition as e:
        raise HTTPException(409, str(e))
    return _to_admin_detail(order)
