# Витрина «Средняя цена по неделям»

Одностраничное приложение, которое превращает выгрузку из файла `средняя_цена_по_неделям_рвб_2025_год_по_столбцам.xlsx` в компактную таблицу. Таблица позволяет:

- Переключаться между недельным и помесячным разрезом.
- Выбрать базовую неделю или месяц и увидеть отклонение каждой ячейки в процентах.
- Быстро копировать строки в финансовые модели (обычная HTML-таблица).

## Быстрый запуск (всё в одном шаге)

```bash
cd "/Users/dmitriy/Аналитика Цен "
./start_app.sh
```

Чтобы использовать другой Excel-файл, выполните отдельную команду:

```bash
./start_app.sh "/путь/к/файлу.xlsx"
```

- Скрипт подтянет свежую выгрузку из `~/Downloads`, пересоберёт `data/prices.json`, запустит сервер на `http://localhost:9000` и откроет страницу в браузере Cursor.
- При необходимости можно указать другой Excel-файл (см. пример выше).

Остановить сервер — `Ctrl+C` в том же терминале.

## Ручной запуск

1. Перейдите в каталог проекта:
   ```bash
   cd "/Users/dmitriy/Аналитика Цен "
   ```
2. Поднимите самый простой сервер:
   ```bash
   python3 -m http.server 9000
   ```
3. Откройте в браузере `http://localhost:9000`. Индексная страница загрузит `data/prices.json` и построит таблицу.

> Если открыть `index.html` напрямую через `file://`, браузер заблокирует загрузку JSON-файла.

## Обновление данных

1. Скопируйте новый Excel-файл в `~/Downloads` под тем же именем.
2. Выполните команду из корня проекта:
   ```bash
   python3 - <<'PY'
   import pandas as pd
   from pathlib import Path
   from datetime import date
   import json

   MONTH_NAMES = {
       1: 'Январь', 2: 'Февраль', 3: 'Март', 4: 'Апрель', 5: 'Май',
       6: 'Июнь', 7: 'Июль', 8: 'Август', 9: 'Сентябрь', 10: 'Октябрь',
       11: 'Ноябрь', 12: 'Декабрь'
   }

   src = Path('/Users/dmitriy/Downloads/средняя_цена_по_неделям_рвб_2025_год_по_столбцам.xlsx')
   df = pd.read_excel(src).rename(columns={
       'Вид номенклатуры': 'item',
       'Неделя продаж': 'week',
       'Средняя цена': 'averagePrice'
   })

   records = []
   for _, row in df.iterrows():
       if pd.isna(row['week']) or pd.isna(row['averagePrice']):
           continue
       week = int(float(row['week']))
       try:
           month = MONTH_NAMES[date.fromisocalendar(2025, week, 4).month]
       except ValueError:
           month = 'Неизвестно'
       records.append({
           'item': str(row['item']).strip(),
           'week': week,
           'month': month,
           'averagePrice': round(float(row['averagePrice']), 2)
       })

   Path('data/prices.json').write_text(
       json.dumps(records, ensure_ascii=False, indent=2),
       encoding='utf-8'
   )
   print(f'Сохранено {len(records)} строк.')
   PY
   ```
3. Обновите страницу в браузере. Новые данные подхватятся автоматически.

## Дополнительно

- Цвет подписи в ячейке показывает направление отклонения от базы: зелёный — рост, красный — снижение.
- Базовая неделя или месяц выделяются мягким фоном, чтобы удобнее было визуально сравнивать значения.
# price-analytics
