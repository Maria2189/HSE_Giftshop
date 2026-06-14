"""Тесты публичного каталога."""
from decimal import Decimal

from app.models import GiftSet


def test_list_categories_returns_all(client, seed_catalog):
    response = client.get("/catalog/categories")
    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["slug"] == "for-couple"


def test_list_sets_returns_only_published(client, db_session, seed_catalog):
    # Добавим неопубликованный набор
    draft = GiftSet(
        name="Черновик",
        slug="draft",
        category_id=seed_catalog["category"].id,
        scenario_id=seed_catalog["scenario"].id,
        price=Decimal("500"),
        is_published=False,
    )
    db_session.add(draft)
    db_session.commit()

    response = client.get("/catalog/sets")
    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["slug"] == "test-set"


def test_list_sets_includes_availability(client, seed_catalog):
    response = client.get("/catalog/sets")
    assert response.status_code == 200
    body = response.json()
    # У нас по 50 каждого компонента, в наборе 1+1, значит доступно 50 наборов
    assert body[0]["available"] == 50


def test_list_sets_filter_by_category(client, seed_catalog):
    response = client.get("/catalog/sets?category_slug=for-couple")
    assert response.status_code == 200
    assert len(response.json()) == 1


def test_list_sets_filter_by_unknown_category_404(client, seed_catalog):
    response = client.get("/catalog/sets?category_slug=does-not-exist")
    assert response.status_code == 404


def test_get_set_detail_by_slug(client, seed_catalog):
    response = client.get("/catalog/sets/test-set")
    assert response.status_code == 200
    body = response.json()
    assert body["name"] == "Тестовый набор"
    assert len(body["components"]) == 2
    assert body["scenario"]["title"] == "Тестовый сценарий"
    assert body["available"] == 50


def test_get_set_detail_unknown_slug_404(client, seed_catalog):
    response = client.get("/catalog/sets/no-such-slug")
    assert response.status_code == 404


def test_catalog_works_without_auth(client, seed_catalog):
    """Каталог публичный — токена не требует."""
    response = client.get("/catalog/sets")
    assert response.status_code == 200
