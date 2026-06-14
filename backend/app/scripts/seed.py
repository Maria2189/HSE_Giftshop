"""
Скрипт seed — заполняет базу тестовыми данными, чтобы было на что смотреть.

Запуск (из контейнера backend):
    docker compose exec backend python -m app.scripts.seed

Скрипт идемпотентный: если данные уже есть, просто пропускает шаг.
"""
from decimal import Decimal
import bcrypt
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models import (
    User,
    UserRole,
    Category,
    Supplier,
    Component,
    ComponentStockMovement,
    StockMovementType,
    Scenario,
    GiftSet,
    GiftSetComponent,
)


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def get_or_create(db: Session, model, defaults: dict, **lookup):
    """Если запись по lookup-полям есть — вернуть её; иначе создать."""
    instance = db.query(model).filter_by(**lookup).first()
    if instance:
        return instance, False
    instance = model(**lookup, **defaults)
    db.add(instance)
    db.flush()
    return instance, True


def seed_users(db: Session):
    print("→ Создаём пользователей...")
    users_data = [
        ("owner@giftshop.ru", "Мария Владелица", UserRole.OWNER, "owner123"),
        ("admin@giftshop.ru", "Анна Админ", UserRole.ADMIN, "admin123"),
        ("warehouse@giftshop.ru", "Иван Сборщик", UserRole.WAREHOUSE, "warehouse123"),
    ]
    for email, full_name, role, password in users_data:
        user, created = get_or_create(
            db, User,
            defaults={
                "full_name": full_name,
                "role": role,
                "password_hash": hash_password(password),
            },
            email=email,
        )
        if created:
            print(f"   ✓ {email} ({role.value}) — пароль: {password}")


def seed_categories(db: Session):
    print("→ Создаём категории...")
    data = [
        ("Для пары", "for-couple", "Наборы для романтических вечеров вдвоём"),
        ("Для семьи", "for-family", "Наборы для семейного отдыха с детьми"),
        ("Для друзей", "for-friends", "Наборы для весёлой компании"),
    ]
    for name, slug, description in data:
        _, created = get_or_create(
            db, Category,
            defaults={"name": name, "description": description},
            slug=slug,
        )
        if created:
            print(f"   ✓ {name}")


def seed_suppliers(db: Session):
    print("→ Создаём поставщиков...")
    data = [
        ("ООО «Уютный текстиль»", "info@uyut.ru", "+7 999 111 22 33"),
        ("ИП Иванова (выпечка ручной работы)", "ivanova@mail.ru", "+7 999 222 33 44"),
        ("ТД «Какао и шоколад»", "sales@cacao.ru", "+7 999 333 44 55"),
    ]
    for name, email, phone in data:
        _, created = get_or_create(
            db, Supplier,
            defaults={"contact_email": email, "contact_phone": phone},
            name=name,
        )
        if created:
            print(f"   ✓ {name}")


def seed_components(db: Session):
    print("→ Создаём компоненты...")
    suppliers = {s.name: s for s in db.query(Supplier).all()}
    data = [
        ("BLANKET-01", "Плед флисовый бежевый", "шт", 850, "ООО «Уютный текстиль»"),
        ("SOCKS-01", "Носки тёплые с принтом", "пара", 350, "ООО «Уютный текстиль»"),
        ("CACAO-01", "Какао натуральное в крафт-пакете", "пакет", 220, "ТД «Какао и шоколад»"),
        ("CHOC-01", "Плитка тёмного шоколада 100 г", "шт", 180, "ТД «Какао и шоколад»"),
        ("COOKIES-01", "Печенье овсяное домашнее, 6 шт", "упак", 290, "ИП Иванова (выпечка ручной работы)"),
        ("MARSH-01", "Маршмеллоу для какао", "упак", 150, "ТД «Какао и шоколад»"),
        ("BOX-01", "Подарочная коробка с лентой", "шт", 200, None),
        ("CARD-01", "Открытка с инвайт-кодом", "шт", 30, None),
    ]
    for sku, name, unit, cost, supplier_name in data:
        supplier = suppliers.get(supplier_name) if supplier_name else None
        component, created = get_or_create(
            db, Component,
            defaults={
                "name": name,
                "unit": unit,
                "unit_cost": Decimal(str(cost)),
                "supplier_id": supplier.id if supplier else None,
            },
            sku=sku,
        )
        if created:
            # сразу же кладём начальный приход на склад
            db.add(ComponentStockMovement(
                component_id=component.id,
                movement_type=StockMovementType.INCOMING,
                quantity=50,
                note="Начальный приход (seed)",
            ))
            print(f"   ✓ {sku}: {name} (приход 50 {unit})")


def seed_scenarios(db: Session):
    print("→ Создаём сценарии (внешние сервисы)...")
    data = [
        (
            "Киновечер: культовая классика",
            "https://scenario.example.com/cinema-classic",
            "Подборка из 10 фильмов разных эпох с квестами по каждому: интересные факты, "
            "плейлисты с саундтреками, рецепты блюд из фильмов.",
        ),
        (
            "Романтический ужин",
            "https://scenario.example.com/romantic-dinner",
            "Сценарий ужина на двоих: список вопросов для разговора, плейлист, "
            "пошаговый рецепт горячего блюда и десерта.",
        ),
        (
            "Семейные настольные игры",
            "https://scenario.example.com/family-games",
            "Подборка настольных игр и квестов для семьи с детьми разного возраста.",
        ),
    ]
    for title, url, description in data:
        _, created = get_or_create(
            db, Scenario,
            defaults={"external_url": url, "description": description},
            title=title,
        )
        if created:
            print(f"   ✓ {title}")


def seed_gift_sets(db: Session):
    print("→ Создаём подарочные наборы...")
    categories = {c.slug: c for c in db.query(Category).all()}
    scenarios = {s.title: s for s in db.query(Scenario).all()}
    components = {c.sku: c for c in db.query(Component).all()}

    sets_data = [
        {
            "name": "Киновечер «Классика»",
            "slug": "cinema-classic",
            "category_slug": "for-couple",
            "scenario_title": "Киновечер: культовая классика",
            "price": Decimal("2490"),
            "description": "Уютный набор для киновечера на двоих: тёплый плед, какао с маршмеллоу, "
                           "печенье и шоколад. В коробке — открытка с инвайт-кодом к онлайн-сценарию "
                           "с подборкой 10 культовых фильмов и квестами к ним.",
            "is_published": True,
            "components": [
                ("BLANKET-01", 1),
                ("CACAO-01", 1),
                ("MARSH-01", 1),
                ("CHOC-01", 1),
                ("COOKIES-01", 1),
                ("BOX-01", 1),
                ("CARD-01", 1),
            ],
        },
        {
            "name": "Романтический ужин",
            "slug": "romantic-dinner",
            "category_slug": "for-couple",
            "scenario_title": "Романтический ужин",
            "price": Decimal("1890"),
            "description": "Сценарный набор для ужина вдвоём: тёплый плед на двоих, шоколад, "
                           "печенье, открытка с инвайт-кодом к сценарию ужина с рецептами и "
                           "вопросами для душевного разговора.",
            "is_published": True,
            "components": [
                ("BLANKET-01", 1),
                ("CHOC-01", 2),
                ("COOKIES-01", 1),
                ("BOX-01", 1),
                ("CARD-01", 1),
            ],
        },
        {
            "name": "Семейные игры",
            "slug": "family-games",
            "category_slug": "for-family",
            "scenario_title": "Семейные настольные игры",
            "price": Decimal("1690"),
            "description": "Набор для семейного вечера: тёплые носки на всю семью, какао, "
                           "печенье и доступ к онлайн-сценарию с подборкой настольных игр и квестов.",
            "is_published": False,  # ещё не опубликован
            "components": [
                ("SOCKS-01", 4),
                ("CACAO-01", 2),
                ("MARSH-01", 1),
                ("COOKIES-01", 2),
                ("BOX-01", 1),
                ("CARD-01", 1),
            ],
        },
    ]

    for set_data in sets_data:
        gift_set, created = get_or_create(
            db, GiftSet,
            defaults={
                "name": set_data["name"],
                "category_id": categories[set_data["category_slug"]].id,
                "scenario_id": scenarios[set_data["scenario_title"]].id,
                "price": set_data["price"],
                "description": set_data["description"],
                "is_published": set_data["is_published"],
            },
            slug=set_data["slug"],
        )
        if created:
            for component_sku, qty in set_data["components"]:
                db.add(GiftSetComponent(
                    gift_set_id=gift_set.id,
                    component_id=components[component_sku].id,
                    quantity=qty,
                ))
            print(f"   ✓ {set_data['name']} ({len(set_data['components'])} компонентов)")


def main():
    print("🎁 Заполнение базы тестовыми данными...\n")
    db = SessionLocal()
    try:
        seed_users(db)
        seed_categories(db)
        seed_suppliers(db)
        seed_components(db)
        seed_scenarios(db)
        seed_gift_sets(db)
        db.commit()
        print("\n✅ Готово!")
    except Exception as e:
        db.rollback()
        print(f"\n❌ Ошибка: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()
