#!/usr/bin/env python3
"""
Преобразует Excel-файл с колонками
«Вид номенклатуры», «Неделя продаж», «Средняя цена»
в JSON, который использует веб-интерфейс.
"""

from __future__ import annotations

import argparse
import json
from datetime import date
from pathlib import Path
from typing import List, Dict

import pandas as pd

MONTH_NAMES = {
    1: "Январь",
    2: "Февраль",
    3: "Март",
    4: "Апрель",
    5: "Май",
    6: "Июнь",
    7: "Июль",
    8: "Август",
    9: "Сентябрь",
    10: "Октябрь",
    11: "Ноябрь",
    12: "Декабрь",
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Построение JSON из Excel-выгрузки.")
    parser.add_argument(
        "--src",
        type=Path,
        default=Path(
            "/Users/dmitriy/Downloads/средняя_цена_по_неделям_рвб_2025_год_по_столбцам.xlsx"
        ),
        help="Путь к Excel-файлу выгрузки.",
    )
    parser.add_argument(
        "--dest",
        type=Path,
        default=Path("data/prices.json"),
        help="Путь к результирующему JSON.",
    )
    parser.add_argument(
        "--year",
        type=int,
        default=2025,
        help="Год, к которому относятся ISO-недели.",
    )
    return parser.parse_args()


def excel_to_json(src: Path, dest: Path, year: int) -> int:
    if not src.exists():
        raise FileNotFoundError(f"Не найден Excel-файл: {src}")

    df = pd.read_excel(src).rename(
        columns={
            "Вид номенклатуры": "item",
            "Неделя продаж": "week",
            "Средняя цена": "averagePrice",
        }
    )

    records: List[Dict[str, object]] = []
    for _, row in df.iterrows():
        item = str(row.get("item", "")).strip()
        week_val = row.get("week")
        avg_price = row.get("averagePrice")

        if not item or pd.isna(week_val) or pd.isna(avg_price):
            continue

        try:
            week = int(float(week_val))
        except (ValueError, TypeError):
            continue

        try:
            # Берём четверг каждой недели, чтобы ISO-неделя 1 гарантированно попала в январь.
            month_name = MONTH_NAMES[date.fromisocalendar(year, week, 4).month]
        except ValueError:
            month_name = "Неизвестно"

        records.append(
            {
                "item": item,
                "week": week,
                "month": month_name,
                "averagePrice": round(float(avg_price), 2),
            }
        )

    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")
    return len(records)


def main() -> None:
    args = parse_args()
    rows = excel_to_json(args.src, args.dest, args.year)
    print(f"Сохранено {rows} записей в {args.dest}")


if __name__ == "__main__":
    main()
