"""Схемы для бронирования."""
from datetime import datetime
from pydantic import BaseModel


class ReservationItemResponse(BaseModel):
    gift_set_id: int
    gift_set_name: str
    quantity: int


class ReservationResponse(BaseModel):
    reservation_token: str
    expires_at: datetime
    items: list[ReservationItemResponse]


class ReservationStatusResponse(BaseModel):
    reservation_token: str
    expires_at: datetime
    status: str
    seconds_left: int  # сколько секунд до истечения, 0 если уже истекло
    items: list[ReservationItemResponse]
