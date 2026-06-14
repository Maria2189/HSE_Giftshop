"""
Оформление и просмотр заказов.

POST /orders                — оформить заказ (из активной брони)
GET  /me/orders             — мои заказы
GET  /me/orders/{id}        — детали моего заказа
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models import User
from app.schemas.order import (
    OrderCreateRequest,
    OrderItemResponse,
    OrderResponse,
    OrderSummary,
)
from app.services import order_service, reservation_service

orders_router = APIRouter(prefix="/orders", tags=["orders"])
me_router = APIRouter(prefix="/me", tags=["me"])


def _order_to_detail(order) -> OrderResponse:
    return OrderResponse(
        id=order.id,
        order_number=order.order_number,
        status=order.status,
        delivery_method=order.delivery_method,
        delivery_address=order.delivery_address,
        total_amount=order.total_amount,
        notes=order.notes,
        items=[
            OrderItemResponse(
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


@orders_router.post("", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
def create_order(
    payload: OrderCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        order = order_service.create_order_from_reservation(
            db=db,
            user=user,
            reservation_token=payload.reservation_token,
            full_name=payload.full_name,
            email=payload.email,
            phone=payload.phone,
            delivery_address=payload.delivery_address,
            delivery_method=payload.delivery_method,
            notes=payload.notes,
        )
    except reservation_service.ReservationNotFound:
        raise HTTPException(status_code=404, detail="Бронь не найдена")
    except reservation_service.ReservationNotActive as e:
        raise HTTPException(status_code=409, detail=str(e))
    except order_service.OrderError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return _order_to_detail(order)


@me_router.get("/orders", response_model=list[OrderSummary])
def my_orders(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    orders = order_service.get_user_orders(db, user)
    return [
        OrderSummary(
            id=o.id,
            order_number=o.order_number,
            status=o.status,
            total_amount=o.total_amount,
            items_count=len(o.items),
            created_at=o.created_at,
        )
        for o in orders
    ]


@me_router.get("/orders/{order_id}", response_model=OrderResponse)
def my_order_detail(
    order_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = order_service.get_user_order(db, user, order_id)
    if order is None:
        raise HTTPException(status_code=404, detail="Заказ не найден")
    return _order_to_detail(order)
