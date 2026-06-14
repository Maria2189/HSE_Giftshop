"""Тесты сервиса переходов статусов заказа."""
import pytest

from app.models import OrderStatus
from app.services import order_status_service
from app.services.order_status_service import (
    ALLOWED_TRANSITIONS,
    InvalidTransition,
    is_transition_allowed,
)


def test_allowed_transitions_from_new():
    assert is_transition_allowed(OrderStatus.NEW, OrderStatus.ASSEMBLY)
    assert is_transition_allowed(OrderStatus.NEW, OrderStatus.CANCELLED)


def test_disallowed_transitions_from_new():
    # Нельзя сразу перевести в packed/shipped
    assert not is_transition_allowed(OrderStatus.NEW, OrderStatus.PACKED)
    assert not is_transition_allowed(OrderStatus.NEW, OrderStatus.SHIPPED)
    assert not is_transition_allowed(OrderStatus.NEW, OrderStatus.DELIVERED)


def test_assembly_to_packed_allowed():
    assert is_transition_allowed(OrderStatus.ASSEMBLY, OrderStatus.PACKED)


def test_awaiting_components_back_to_assembly():
    assert is_transition_allowed(
        OrderStatus.AWAITING_COMPONENTS, OrderStatus.ASSEMBLY
    )


def test_terminal_statuses_have_no_transitions():
    assert ALLOWED_TRANSITIONS[OrderStatus.DELIVERED] == set()
    assert ALLOWED_TRANSITIONS[OrderStatus.CANCELLED] == set()


def test_cannot_resurrect_cancelled():
    assert not is_transition_allowed(OrderStatus.CANCELLED, OrderStatus.NEW)
    assert not is_transition_allowed(OrderStatus.CANCELLED, OrderStatus.ASSEMBLY)


def test_cannot_skip_steps():
    # из new нельзя сразу в shipped
    assert not is_transition_allowed(OrderStatus.NEW, OrderStatus.SHIPPED)
    # из assembly нельзя сразу в delivered
    assert not is_transition_allowed(OrderStatus.ASSEMBLY, OrderStatus.DELIVERED)
