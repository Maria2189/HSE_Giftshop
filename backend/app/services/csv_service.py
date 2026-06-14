"""
Сервис CSV-импорта и экспорта.

Используется csv-модуль из стандартной библиотеки Python — никаких
дополнительных зависимостей. Файлы кодируются в UTF-8 с BOM (utf-8-sig),
чтобы Excel корректно открывал кириллицу без танцев с бубном.
"""
import csv
import io
from decimal import Decimal, InvalidOperation
from typing import Iterable

from sqlalchemy.orm import Session

from app.models import (
    Component,
    Customer,
    Order,
    OrderItem,
)
from app.services import stock_service


# ====== Экспорт ======

def export_components_csv(db: Session) -> str:
    """
    Возвращает CSV-строку всех компонентов с текущими остатками.
    Колонки: SKU, Название, Ед. изм., Цена за единицу, Текущий остаток.
    """
    output = io.StringIO()
    writer = csv.writer(output, delimiter=";", quoting=csv.QUOTE_MINIMAL)
    writer.writerow(["SKU", "Название", "Единица измерения", "Цена за единицу", "Текущий остаток"])

    for c in db.query(Component).order_by(Component.sku).all():
        writer.writerow([
            c.sku,
            c.name,
            c.unit,
            f"{c.unit_cost:.2f}",
            stock_service.current_stock(db, c.id),
        ])

    return output.getvalue()


def export_orders_csv(db: Session) -> str:
    """
    Возвращает CSV-строку всех заказов с покупателями.
    Колонки: Номер, Дата, Статус, Покупатель, Email, Телефон, Способ доставки, Сумма.
    """
    output = io.StringIO()
    writer = csv.writer(output, delimiter=";", quoting=csv.QUOTE_MINIMAL)
    writer.writerow([
        "Номер заказа",
        "Дата",
        "Статус",
        "Покупатель",
        "Email",
        "Телефон",
        "Способ доставки",
        "Сумма",
    ])

    orders = (
        db.query(Order)
        .join(Customer, Customer.id == Order.customer_id)
        .order_by(Order.created_at.desc())
        .all()
    )
    for o in orders:
        writer.writerow([
            o.order_number,
            o.created_at.strftime("%Y-%m-%d %H:%M:%S"),
            o.status.value,
            o.customer.full_name,
            o.customer.email,
            o.customer.phone,
            o.delivery_method.value,
            f"{o.total_amount:.2f}",
        ])

    return output.getvalue()


# ====== Импорт ======

class ImportError(Exception):
    pass


class ComponentImportResult:
    def __init__(self):
        self.created = 0
        self.skipped = 0
        self.errors: list[str] = []

    def to_dict(self) -> dict:
        return {
            "created": self.created,
            "skipped": self.skipped,
            "errors": self.errors,
        }


def import_components_csv(db: Session, csv_content: str) -> ComponentImportResult:
    """
    Импортирует компоненты из CSV.

    Ожидаемые колонки (разделитель ;):
        SKU, Название, Единица измерения, Цена за единицу

    Если компонент с таким SKU уже существует — пропускаем (skipped += 1).
    Если строка некорректна (нет SKU, плохая цена) — фиксируем ошибку
    и идём дальше, не прерывая импорт.
    """
    result = ComponentImportResult()

    # Поддержим BOM, если файл из Excel
    if csv_content.startswith("\ufeff"):
        csv_content = csv_content[1:]

    reader = csv.reader(io.StringIO(csv_content), delimiter=";")

    rows = list(reader)
    if not rows:
        raise ImportError("CSV-файл пуст")

    # Первая строка — заголовок, пропускаем
    header = rows[0]
    if len(header) < 4:
        raise ImportError(
            "В заголовке CSV меньше 4 колонок. Ожидается: "
            "SKU; Название; Единица измерения; Цена за единицу"
        )

    for idx, row in enumerate(rows[1:], start=2):  # start=2 для нумерации с шапкой
        if not row or all(not cell.strip() for cell in row):
            continue  # пустая строка

        if len(row) < 4:
            result.errors.append(f"Строка {idx}: меньше 4 колонок")
            continue

        sku = row[0].strip()
        name = row[1].strip()
        unit = row[2].strip() or "шт"
        price_raw = row[3].strip().replace(",", ".")

        if not sku:
            result.errors.append(f"Строка {idx}: пустой SKU")
            continue
        if not name:
            result.errors.append(f"Строка {idx}: пустое название")
            continue

        try:
            unit_cost = Decimal(price_raw)
            if unit_cost < 0:
                raise InvalidOperation
        except InvalidOperation:
            result.errors.append(
                f"Строка {idx}: некорректная цена '{price_raw}'"
            )
            continue

        existing = db.query(Component).filter(Component.sku == sku).first()
        if existing:
            result.skipped += 1
            continue

        db.add(Component(
            sku=sku,
            name=name,
            unit=unit,
            unit_cost=unit_cost,
        ))
        result.created += 1

    db.commit()
    return result
