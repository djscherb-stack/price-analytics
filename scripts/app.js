const monthOrder = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];

const CATEGORY_CONFIG = [
  {
    name: "Люминарк-посуда",
    items: ["Luminarc для переупаковки", "Люминарк для переупаковки"],
  },
  {
    name: "Гравировка",
    items: [
      "Vivino стопки",
      "Бокал в коричневой обечайке одинарный",
      "Бокал Вивино со сгибом",
      "Бокалы в обечайке одинарные",
      "Бокалы ВИНПОК",
      "Набор водки 3 шт картон",
      "Набор водки 6 шт МДФ",
      "Набор водки 6 шт МДФ Белый",
      "Набор водки 6 шт картон",
      "Набор водки 8 шт картон",
      "Набор два бокала + обечайка",
      "Набор Пиво + Вино Обечайка",
      "Одинарные наборы для виски МДФ",
      "Пиво + Пиво Обечайка",
      "Пивной бокал",
      "Пивная кружка + Пивной бокал",
      "Кружка + Бокал для пива",
      "Пивная кружка в обечайке",
      "Пивные кружки",
      "Пивной стакан",
      "Пивной стакан в мдф",
      "ПН Бокал пивной МДФ (ПФ Крышка от одинарного вина)",
      "ПН Бокал пивной МДФ Белый (ПФ крышка от одинарного",
      "ПН Двойной Вино Пиво МДФ",
      "ПН Двойной МДФ Вивино",
      "ПН Одинарный МДФ Вивино",
      "ПН Одинарный МДФ Вивино Белый",
      "ПН Стакан пивной МДФ(ПФ Крышка от одинарного вина)",
      "Четверные набор для виски (4 шт) МДФ",
    ],
  },
  {
    name: "Чай",
    items: [
      "Набор чая 3 шт Картон",
      "Набор чая 3 шт Твой Чай картон",
      "Набор чая 3 шт Твой Чай Картон",
      "Набор чая 3 шт Куб",
      "Набор чая 6 шт Картон",
      "Комплект 4 шт чай 3",
    ],
  },
];

const OTHER_CATEGORY = "Прочее";

const currencyFormatter = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0,
});

const percentFormatter = new Intl.NumberFormat("ru-RU", {
  signDisplay: "always",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const state = {
  data: [],
  items: [],
  categoryGroups: [],
  weeks: [],
  months: [],
  viewMode: "week",
  basePeriod: null,
  expandedItems: new Set(),
  weekMatrix: new Map(),
  monthMatrix: new Map(),
};

document.addEventListener("DOMContentLoaded", init);

async function init() {
  const container = document.getElementById("tableContainer");
  try {
    const response = await fetch("data/prices.json");
    if (!response.ok) {
      throw new Error("Не удалось загрузить файл данных.");
    }

    const rawData = await response.json();
    state.data = rawData.map((row) => ({
      item: row.item,
      week: Number(row.week),
      month: row.month,
      averagePrice: Number(row.averagePrice),
    }));

    prepareDimensions();
    bindControls();
    renderBaseOptions();
    renderTable();
  } catch (error) {
    console.error(error);
    container.innerHTML = `<div class="loader">Ошибка: ${error.message}</div>`;
  }
}

function prepareDimensions() {
  const collator = new Intl.Collator("ru");
  state.items = Array.from(new Set(state.data.map((row) => row.item))).sort(
    collator.compare
  );

  state.weeks = Array.from(new Set(state.data.map((row) => row.week)))
    .filter((week) => Number.isFinite(week))
    .sort((a, b) => a - b);

  const monthsInData = new Set(state.data.map((row) => row.month));
  state.months = monthOrder.filter((month) => monthsInData.has(month));

  state.weekMatrix = buildWeekMatrix(state.data);
  state.monthMatrix = buildMonthMatrix(state.data);

  state.categoryGroups = buildCategoryGroups(state.items);
  const itemsSet = new Set(state.items);
  state.expandedItems = new Set(
    [...state.expandedItems].filter((item) => itemsSet.has(item))
  );
  state.basePeriod = state.weeks[0] ?? null;
}

function buildWeekMatrix(data) {
  const matrix = new Map();
  data.forEach((row) => {
    if (!matrix.has(row.item)) {
      matrix.set(row.item, new Map());
    }
    matrix.get(row.item).set(row.week, row.averagePrice);
  });
  return matrix;
}

function buildMonthMatrix(data) {
  const sums = new Map();
  const counts = new Map();

  data.forEach((row) => {
    const key = `${row.item}||${row.month}`;
    sums.set(key, (sums.get(key) ?? 0) + row.averagePrice);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });

  const matrix = new Map();
  sums.forEach((sum, key) => {
    const [item, month] = key.split("||");
    const avg = sum / counts.get(key);
    if (!matrix.has(item)) {
      matrix.set(item, new Map());
    }
    matrix.get(item).set(month, avg);
  });

  return matrix;
}

function bindControls() {
  const viewRadios = document.querySelectorAll("input[name='viewMode']");
  const baseSelect = document.getElementById("basePeriod");
  const tableContainer = document.getElementById("tableContainer");

  viewRadios.forEach((radio) => {
    radio.addEventListener("change", (event) => {
      state.viewMode = event.target.value;
      const columns = getActiveColumns();
      state.basePeriod = columns[0] ?? null;
      renderBaseOptions();
      renderTable();
    });
  });

  baseSelect.addEventListener("change", (event) => {
    state.basePeriod =
      state.viewMode === "week"
        ? Number(event.target.value)
        : event.target.value;
    renderTable();
  });

  tableContainer.addEventListener("click", (event) => {
    const toggle = event.target.closest("[data-toggle-item]");
    if (!toggle) {
      return;
    }
    const itemName = toggle.getAttribute("data-toggle-item");
    if (!itemName) {
      return;
    }
    if (state.expandedItems.has(itemName)) {
      state.expandedItems.delete(itemName);
    } else {
      state.expandedItems.add(itemName);
    }
    renderTable();
  });
}

function renderBaseOptions() {
  const select = document.getElementById("basePeriod");
  const columns = getActiveColumns();

  select.innerHTML = "";

  if (!columns.length) {
    select.disabled = true;
    return;
  }

  select.disabled = false;

  columns.forEach((column) => {
    const option = document.createElement("option");
    option.value =
      state.viewMode === "week" ? String(column) : column.toString();
    option.textContent =
      state.viewMode === "week" ? `Неделя ${column}` : column;
    select.appendChild(option);
  });

  if (!columns.includes(state.basePeriod)) {
    state.basePeriod = columns[0];
  }

  select.value =
    state.viewMode === "week"
      ? String(state.basePeriod)
      : state.basePeriod ?? "";
}

function renderTable() {
  const container = document.getElementById("tableContainer");
  container.innerHTML = "";

  const columns = getActiveColumns();
  if (!columns.length) {
    container.innerHTML =
      '<div class="loader">Данные для отображения отсутствуют.</div>';
    return;
  }

  const table = document.createElement("table");
  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");

  const cornerHeader = document.createElement("th");
  cornerHeader.textContent = "Вид номенклатуры";
  headerRow.appendChild(cornerHeader);

  columns.forEach((column) => {
    const th = document.createElement("th");
    th.textContent =
      state.viewMode === "week" ? `Неделя ${column}` : column.toString();
    if (column === state.basePeriod) {
      th.classList.add("is-base");
    }
    headerRow.appendChild(th);
  });

  thead.appendChild(headerRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  const matrix = getActiveMatrix();

  state.categoryGroups.forEach((group) => {
    if (!group.items.length) {
      return;
    }

    const groupRow = document.createElement("tr");
    groupRow.classList.add("category-row");
    const groupCell = document.createElement("td");
    groupCell.colSpan = columns.length + 1;
    groupCell.textContent = group.name;
    groupRow.appendChild(groupCell);
    tbody.appendChild(groupRow);

    group.items.forEach((item) => {
      const row = document.createElement("tr");
      const itemCell = document.createElement("td");
      itemCell.classList.add("item-cell");
      itemCell.innerHTML = `
        <button type="button" class="toggle-btn" data-toggle-item="${item}" aria-label="Развернуть ряд для ${item}">
          ${state.expandedItems.has(item) ? "–" : "+"}
        </button>
        <span>${item}</span>
      `;
      row.appendChild(itemCell);

      const rowMap = matrix.get(item) ?? new Map();
      const baseValue = rowMap.get(state.basePeriod) ?? null;

      columns.forEach((column) => {
        const value = rowMap.get(column);
        const cell = document.createElement("td");
        if (column === state.basePeriod) {
          cell.classList.add("is-base");
        }

        if (typeof value === "number" && Number.isFinite(value)) {
          const price = currencyFormatter.format(value);
          const deltaInfo = buildDelta(value, baseValue);
          cell.innerHTML = `
            <span class="value">${price}</span>
            ${deltaInfo}
          `;
        } else {
          cell.innerHTML =
            '<span class="value value--missing">—</span><span class="delta delta--flat"> </span>';
        }

        row.appendChild(cell);
      });

      tbody.appendChild(row);

      if (state.expandedItems.has(item)) {
        appendChartRow(tbody, item, rowMap, columns);
      }
    });
  });

  table.appendChild(tbody);
  container.appendChild(table);
  renderCharts();
}

function normalizeItemName(value) {
  return value?.toString().trim().toLowerCase().replace(/\s+/g, " ") ?? "";
}

function buildCategoryGroups(items) {
  const normalizedMap = new Map();
  CATEGORY_CONFIG.forEach((config) => {
    config.items.forEach((name) => {
      normalizedMap.set(normalizeItemName(name), config.name);
    });
  });

  const buckets = new Map();
  CATEGORY_CONFIG.forEach((config) => buckets.set(config.name, []));
  buckets.set(OTHER_CATEGORY, []);

  items.forEach((item) => {
    const key = normalizedMap.get(normalizeItemName(item)) ?? OTHER_CATEGORY;
    if (!buckets.has(key)) {
      buckets.set(key, []);
    }
    buckets.get(key).push(item);
  });

  const orderedGroups = CATEGORY_CONFIG.map((config) => ({
    name: config.name,
    items: buckets.get(config.name) ?? [],
  })).filter((group) => group.items.length);

  if ((buckets.get(OTHER_CATEGORY) ?? []).length) {
    orderedGroups.push({
      name: OTHER_CATEGORY,
      items: buckets.get(OTHER_CATEGORY),
    });
  }

  return orderedGroups;
}

function buildDelta(value, baseValue) {
  if (!(typeof baseValue === "number" && Number.isFinite(baseValue))) {
    return '<span class="delta delta--flat">нет базы</span>';
  }

  const diff = ((value - baseValue) / baseValue) * 100;
  let className = "delta--flat";

  if (diff > 0.05) {
    className = "delta--rise";
  } else if (diff < -0.05) {
    className = "delta--fall";
  }

  const formatted = percentFormatter.format(diff);
  return `<span class="delta ${className}">${formatted}</span>`;
}

function getActiveColumns() {
  return state.viewMode === "week" ? state.weeks : state.months;
}

function getActiveMatrix() {
  return state.viewMode === "week" ? state.weekMatrix : state.monthMatrix;
}

function appendChartRow(tbody, item, rowMap, columns) {
  const chartRow = document.createElement("tr");
  chartRow.classList.add("chart-row");
  const chartCell = document.createElement("td");
  chartCell.colSpan = columns.length + 1;
  const wrapper = document.createElement("div");
  wrapper.classList.add("chart-wrapper");
  wrapper.innerHTML = `
    <div class="chart-header">
      <span>Динамика цены (${state.viewMode === "week" ? "недели" : "месяцы"})</span>
    </div>
    <canvas data-chart-item="${item}"></canvas>
  `;
  const dataset = columns.map((column) => ({
    label:
      state.viewMode === "week" ? `Неделя ${column}` : column.toString(),
    value: rowMap.get(column) ?? null,
  }));
  wrapper.dataset.points = JSON.stringify(dataset);
  chartCell.appendChild(wrapper);
  chartRow.appendChild(chartCell);
  tbody.appendChild(chartRow);
}

function renderCharts() {
  const canvases = document.querySelectorAll("canvas[data-chart-item]");
  canvases.forEach((canvas) => {
    const wrapper = canvas.closest(".chart-wrapper");
    if (!wrapper) return;
    const rawPoints = wrapper.dataset.points;
    if (!rawPoints) return;
    const points = JSON.parse(rawPoints);
    drawSparkline(canvas, points);
  });
}

function drawSparkline(canvas, points) {
  const filtered = points.filter((point) => typeof point.value === "number");
  if (!filtered.length) {
    const ctx = canvas.getContext("2d");
    const width = wrapperWidth(canvas);
    canvas.width = width;
    canvas.height = 80;
    ctx.clearRect(0, 0, width, canvas.height);
    ctx.fillStyle = "#6b7280";
    ctx.font = "12px Inter, system-ui";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("Нет данных для графика", 12, canvas.height / 2);
    return;
  }

  const values = filtered.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const padding = 8;
  const width = wrapperWidth(canvas);
  const height = 120;

  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, width, height);

  const step = width / (points.length - 1 || 1);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#155bd5";
  ctx.beginPath();

  let started = false;
  points.forEach((point, index) => {
    const x = index * step;
    if (typeof point.value === "number") {
      const y =
        height -
        padding -
        ((point.value - min) / (max - min || 1)) * (height - padding * 2);
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
  });
  ctx.stroke();

  ctx.fillStyle = "#155bd5";
  points.forEach((point, index) => {
    if (typeof point.value === "number") {
      const x = index * step;
      const y =
        height -
        padding -
        ((point.value - min) / (max - min || 1)) * (height - padding * 2);
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  ctx.fillStyle = "#6b7280";
  ctx.font = "10px Inter, system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  points.forEach((point, index) => {
    if ((index % Math.ceil(points.length / 8) === 0 || index === points.length - 1) && point.label) {
      const x = index * step;
      ctx.fillText(point.label, x, height - 16);
    }
  });
}

function wrapperWidth(canvas) {
  const parent = canvas.parentElement;
  return Math.max(300, parent ? parent.clientWidth - 20 : 400);
}
