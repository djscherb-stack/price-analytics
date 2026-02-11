#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT="${PORT:-9000}"
DEFAULT_XLS="/Users/dmitriy/Downloads/средняя_цена_по_неделям_рвб_2025_год_по_столбцам.xlsx"
EXCEL_FILE="${1:-$DEFAULT_XLS}"

# Если пользователь скопировал строку с комментариями и первый аргумент стал "#",
# просто игнорируем его и используем значение по умолчанию.
if [[ "$EXCEL_FILE" == "#" ]]; then
  echo ">>> Получен символ # как аргумент, используем путь по умолчанию."
  EXCEL_FILE="$DEFAULT_XLS"
fi

if [[ ! -f "$EXCEL_FILE" ]]; then
  echo "!!! Не найден Excel-файл: $EXCEL_FILE"
  echo "Укажите корректный путь: ./start_app.sh /путь/к/файлу.xlsx"
  exit 1
fi
JSON_FILE="$ROOT_DIR/data/prices.json"

echo ">>> Обновляем данные из: $EXCEL_FILE"
python3 "$ROOT_DIR/scripts/prepare_data.py" --src "$EXCEL_FILE" --dest "$JSON_FILE"

echo ">>> Запускаем сервер на порту $PORT"
cd "$ROOT_DIR"
python3 -m http.server "$PORT" >"$ROOT_DIR/server.log" 2>&1 &
SERVER_PID=$!

cleanup() {
  echo
  echo ">>> Останавливаем сервер (PID $SERVER_PID)"
  kill "$SERVER_PID" >/dev/null 2>&1 || true
}
trap cleanup EXIT

sleep 1
URL="http://localhost:${PORT}"
echo ">>> Открываем $URL в браузере"
python3 - <<PY
import webbrowser
print("Открываем страницу в браузере...")
webbrowser.open("$URL")
PY

echo ">>> Сервер работает. Нажмите Ctrl+C для выхода."
wait "$SERVER_PID"
