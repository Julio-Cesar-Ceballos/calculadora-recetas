type QuantityItem = {
  id: string;
  name: string;
  qty: number;
  unit: string;
  unitCost: number;
};

type LaborItem = {
  id: string;
  desc: string;
  hours: number;
  rate: number;
  cost: number;
};

type FixedCostItem = {
  id: string;
  name: string;
  amount: number;
  category: string;
};

type StoredRecipe = {
  id: string;
  name: string;
  units: number;
  salePrice: number;
  commissionPercent: number;
  ingredients: QuantityItem[];
  materials: QuantityItem[];
  labor: LaborItem[];
  fixedCosts: FixedCostItem[];
  createdAt: string;
  date: string;
  version: 2;
};

type UnknownRecord = Record<string, unknown>;

const STORAGE_KEY = 'rentabilidad-recipes';
const LEGACY_STORAGE_KEY = 'recipes';

const state = {
  ingredients: [] as QuantityItem[],
  materials: [] as QuantityItem[],
  labor: [] as LaborItem[],
  fixedCosts: [] as FixedCostItem[]
};

const productNameInput = getElement<HTMLInputElement>('productName');
const unitsProducedInput = getElement<HTMLInputElement>('unitsProduced');
const salePriceInput = getElement<HTMLInputElement>('salePrice');
const commissionPercentInput = getElement<HTMLInputElement>('commissionPercent');
const ingredientNameInput = getElement<HTMLInputElement>('ingredientName');
const ingredientQtyInput = getElement<HTMLInputElement>('ingredientQty');
const ingredientUnitInput = getElement<HTMLSelectElement>('ingredientUnit');
const ingredientUnitCostInput = getElement<HTMLInputElement>('ingredientUnitCost');
const materialNameInput = getElement<HTMLInputElement>('materialName');
const materialQtyInput = getElement<HTMLInputElement>('materialQty');
const materialUnitInput = getElement<HTMLSelectElement>('materialUnit');
const materialUnitCostInput = getElement<HTMLInputElement>('materialUnitCost');
const laborDescInput = getElement<HTMLInputElement>('laborDesc');
const laborHoursInput = getElement<HTMLInputElement>('laborHours');
const laborRateInput = getElement<HTMLInputElement>('laborRate');
const fixedCostNameInput = getElement<HTMLInputElement>('fixedCostName');
const fixedCostAmountInput = getElement<HTMLInputElement>('fixedCostAmount');
const fixedCostCategoryInput = getElement<HTMLSelectElement>('fixedCostCategory');
const ingredientsList = getElement<HTMLElement>('ingredientsList');
const materialsList = getElement<HTMLElement>('materialsList');
const laborList = getElement<HTMLElement>('laborList');
const fixedCostsList = getElement<HTMLElement>('fixedCostsList');
const savedRecipesList = getElement<HTMLElement>('savedRecipesList');
const recipesModal = getElement<HTMLElement>('recipesModal');
const toast = getElement<HTMLElement>('toast');
const importRecipesInput = getElement<HTMLInputElement>('importRecipesInput');

let toastTimeout: number | undefined;

function getElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`No se encontró el elemento #${id}`);
  return element as T;
}

function createId() {
  if ('randomUUID' in crypto) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function parseNonNegative(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function parsePositive(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0
  }).format(value);
}

function formatNumber(value: number) {
  return new Intl.NumberFormat('es-CO', {
    maximumFractionDigits: 2
  }).format(value);
}

function formatPercent(value: number) {
  return `${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 }).format(value)}%`;
}

function showToast(message: string, type: 'success' | 'error' = 'success') {
  toast.textContent = message;
  toast.classList.toggle('is-error', type === 'error');
  toast.classList.add('is-visible');

  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 3200);
}

function createIcon(symbolId: string) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', `#${symbolId}`);
  svg.append(use);
  return svg;
}

function createButton(className: string, symbolId: string, label: string, onClick: () => void) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.setAttribute('aria-label', label);
  button.title = label;
  button.append(createIcon(symbolId));
  button.addEventListener('click', onClick);
  return button;
}

function clearNode(node: HTMLElement) {
  node.replaceChildren();
}

function appendEmptyState(node: HTMLElement, symbolId: string, message: string) {
  const empty = document.createElement('div');
  empty.className = 'empty-state';
  empty.append(createIcon(symbolId));

  const text = document.createElement('p');
  text.textContent = message;
  empty.append(text);
  node.append(empty);
}

type ListItemOptions = {
  title: string;
  badge?: string;
  details: string[];
  costLabel?: string;
  costValue: number;
  actions: HTMLButtonElement[];
};

function createListItem(options: ListItemOptions) {
  const card = document.createElement('div');
  card.className = 'item-card';

  const main = document.createElement('div');
  main.className = 'item-main';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'item-title';
  titleWrap.append(document.createTextNode(options.title));

  if (options.badge) {
    const badge = document.createElement('span');
    badge.className = 'qty-badge';
    badge.textContent = options.badge;
    titleWrap.append(badge);
  }

  const details = document.createElement('div');
  details.className = 'item-details';
  options.details.forEach((detail) => {
    const span = document.createElement('span');
    span.textContent = detail;
    details.append(span);
  });

  main.append(titleWrap, details);

  const side = document.createElement('div');
  side.className = 'item-cost';

  const costLabel = document.createElement('span');
  costLabel.textContent = options.costLabel ?? 'Costo';

  const costValue = document.createElement('strong');
  costValue.textContent = formatCurrency(options.costValue);

  const actions = document.createElement('div');
  actions.className = 'item-actions';
  options.actions.forEach((action) => actions.append(action));

  side.append(costLabel, costValue, actions);
  card.append(main, side);
  return card;
}

function deleteButton(onClick: () => void) {
  return createButton('btn btn-soft-danger btn-small', 'i-trash', 'Eliminar', onClick);
}

function renderIngredients() {
  clearNode(ingredientsList);

  if (state.ingredients.length === 0) {
    appendEmptyState(ingredientsList, 'i-ingredients', 'No hay ingredientes agregados');
    return;
  }

  state.ingredients.forEach((item, index) => {
    ingredientsList.append(
      createListItem({
        title: item.name,
        badge: `${formatNumber(item.qty)} ${item.unit}`,
        details: [`${formatCurrency(item.unitCost)} por ${item.unit}`],
        costValue: item.qty * item.unitCost,
        actions: [
          deleteButton(() => {
            state.ingredients.splice(index, 1);
            renderAll();
          })
        ]
      })
    );
  });
}

function renderMaterials() {
  clearNode(materialsList);

  if (state.materials.length === 0) {
    appendEmptyState(materialsList, 'i-box', 'No hay materiales agregados');
    return;
  }

  state.materials.forEach((item, index) => {
    materialsList.append(
      createListItem({
        title: item.name,
        badge: `${formatNumber(item.qty)} ${item.unit}`,
        details: [`${formatCurrency(item.unitCost)} por ${item.unit}`],
        costValue: item.qty * item.unitCost,
        actions: [
          deleteButton(() => {
            state.materials.splice(index, 1);
            renderAll();
          })
        ]
      })
    );
  });
}

function renderLabor() {
  clearNode(laborList);

  if (state.labor.length === 0) {
    appendEmptyState(laborList, 'i-users', 'No hay mano de obra agregada');
    return;
  }

  state.labor.forEach((item, index) => {
    laborList.append(
      createListItem({
        title: item.desc,
        badge: `${formatNumber(item.hours)} h`,
        details: [`${formatNumber(item.hours)} horas × ${formatCurrency(item.rate)}/hora`],
        costValue: item.cost,
        actions: [
          deleteButton(() => {
            state.labor.splice(index, 1);
            renderAll();
          })
        ]
      })
    );
  });
}

function renderFixedCosts() {
  clearNode(fixedCostsList);

  if (state.fixedCosts.length === 0) {
    appendEmptyState(fixedCostsList, 'i-coins', 'No hay otros costos agregados');
    return;
  }

  state.fixedCosts.forEach((item, index) => {
    fixedCostsList.append(
      createListItem({
        title: item.name,
        badge: item.category,
        details: ['Costo aplicado una vez por lote'],
        costValue: item.amount,
        actions: [
          deleteButton(() => {
            state.fixedCosts.splice(index, 1);
            renderAll();
          })
        ]
      })
    );
  });
}

function renderAll() {
  renderIngredients();
  renderMaterials();
  renderLabor();
  renderFixedCosts();
  calculate();
}

function addIngredient() {
  const name = ingredientNameInput.value.trim();
  const qty = parsePositive(ingredientQtyInput.value);
  const unit = ingredientUnitInput.value || 'und';
  const unitCost = parseNonNegative(ingredientUnitCostInput.value);

  if (!name || qty === null || unitCost === null || unitCost <= 0) {
    showToast('Completa ingrediente, cantidad y costo por unidad', 'error');
    return;
  }

  state.ingredients.push({ id: createId(), name, qty, unit, unitCost });
  ingredientNameInput.value = '';
  ingredientQtyInput.value = '';
  ingredientUnitCostInput.value = '';
  ingredientNameInput.focus();
  renderAll();
}

function addMaterial() {
  const name = materialNameInput.value.trim();
  const qty = parsePositive(materialQtyInput.value);
  const unit = materialUnitInput.value || 'und';
  const unitCost = parseNonNegative(materialUnitCostInput.value);

  if (!name || qty === null || unitCost === null || unitCost <= 0) {
    showToast('Completa material, cantidad y costo por unidad', 'error');
    return;
  }

  state.materials.push({ id: createId(), name, qty, unit, unitCost });
  materialNameInput.value = '';
  materialQtyInput.value = '';
  materialUnitCostInput.value = '';
  materialNameInput.focus();
  renderAll();
}

function addLabor() {
  const desc = laborDescInput.value.trim();
  const hours = parsePositive(laborHoursInput.value);
  const rate = parseNonNegative(laborRateInput.value);

  if (!desc || hours === null || rate === null || rate <= 0) {
    showToast('Completa actividad, horas y tarifa por hora', 'error');
    return;
  }

  state.labor.push({ id: createId(), desc, hours, rate, cost: hours * rate });
  laborDescInput.value = '';
  laborHoursInput.value = '';
  laborRateInput.value = '';
  laborDescInput.focus();
  renderAll();
}

function addFixedCost() {
  const name = fixedCostNameInput.value.trim();
  const amount = parseNonNegative(fixedCostAmountInput.value);
  const category = fixedCostCategoryInput.value || 'Otro';

  if (!name || amount === null || amount <= 0) {
    showToast('Completa concepto y costo del lote', 'error');
    return;
  }

  state.fixedCosts.push({ id: createId(), name, amount, category });
  fixedCostNameInput.value = '';
  fixedCostAmountInput.value = '';
  fixedCostNameInput.focus();
  renderAll();
}

function getProductData() {
  return {
    name: productNameInput.value.trim(),
    units: parsePositive(unitsProducedInput.value) ?? 0,
    salePrice: parseNonNegative(salePriceInput.value) ?? 0,
    commissionPercent: clamp(parseNonNegative(commissionPercentInput.value) ?? 0, 0, 100)
  };
}

function setText(id: string, value: string) {
  getElement<HTMLElement>(id).textContent = value;
}

function setMetricState(id: string, valueClass: 'is-positive' | 'is-negative' | null) {
  const element = getElement<HTMLElement>(id);
  element.classList.remove('is-positive', 'is-negative');
  if (valueClass) element.classList.add(valueClass);
}

function calculate() {
  const product = getProductData();
  const ingredientsCost = state.ingredients.reduce((sum, item) => sum + item.qty * item.unitCost, 0);
  const materialsCost = state.materials.reduce((sum, item) => sum + item.qty * item.unitCost, 0);
  const laborCost = state.labor.reduce((sum, item) => sum + item.cost, 0);
  const fixedCostsTotal = state.fixedCosts.reduce((sum, item) => sum + item.amount, 0);
  const totalCost = ingredientsCost + materialsCost + laborCost + fixedCostsTotal;

  const commissionRate = product.commissionPercent / 100;
  const grossRevenue = product.units * product.salePrice;
  const netRevenue = grossRevenue * (1 - commissionRate);
  const netUnitPrice = product.salePrice * (1 - commissionRate);
  const unitCost = product.units > 0 ? totalCost / product.units : 0;
  const totalProfit = netRevenue - totalCost;
  const unitProfit = netUnitPrice - unitCost;
  const margin = netRevenue > 0 ? (totalProfit / netRevenue) * 100 : null;
  const markup = totalCost > 0 ? (totalProfit / totalCost) * 100 : null;
  const breakEvenUnits = totalCost <= 0 ? 0 : netUnitPrice > 0 ? Math.ceil(totalCost / netUnitPrice) : null;
  const minimumPrice = product.units > 0 && commissionRate < 1 ? unitCost / (1 - commissionRate) : null;

  setText('metricTotalCost', formatCurrency(totalCost));
  setText('metricUnitCost', product.units > 0 ? formatCurrency(unitCost) : '—');
  setText('metricGrossRevenue', formatCurrency(grossRevenue));
  setText('metricNetRevenue', formatCurrency(netRevenue));
  setText('metricTotalProfit', product.units > 0 || totalCost > 0 ? formatCurrency(totalProfit) : '—');
  setText('metricUnitProfit', product.units > 0 ? formatCurrency(unitProfit) : '—');
  setText('metricMargin', margin === null ? '—' : formatPercent(margin));
  setText('metricMarkup', markup === null ? '—' : formatPercent(markup));
  setText(
    'metricBreakEven',
    breakEvenUnits === null ? '—' : breakEvenUnits === 0 ? '0' : `${formatNumber(breakEvenUnits)} und`
  );
  setText('metricMinimumPrice', minimumPrice === null ? '—' : formatCurrency(minimumPrice));

  setMetricState('metricTotalProfit', totalProfit > 0 ? 'is-positive' : totalProfit < 0 ? 'is-negative' : null);
  setMetricState('metricUnitProfit', unitProfit > 0 ? 'is-positive' : unitProfit < 0 ? 'is-negative' : null);
  setMetricState('metricMargin', margin !== null && margin > 0 ? 'is-positive' : margin !== null && margin < 0 ? 'is-negative' : null);
  setMetricState('metricMarkup', markup !== null && markup > 0 ? 'is-positive' : markup !== null && markup < 0 ? 'is-negative' : null);

  const profitBadge = getElement<HTMLElement>('profitBadge');
  profitBadge.classList.remove('profit-positive', 'profit-negative', 'profit-neutral');

  if (totalCost === 0 && grossRevenue === 0) {
    profitBadge.textContent = 'Sin datos';
    profitBadge.classList.add('profit-neutral');
  } else if (totalProfit > 0) {
    profitBadge.textContent = 'Rentable';
    profitBadge.classList.add('profit-positive');
  } else if (totalProfit < 0) {
    profitBadge.textContent = 'En pérdida';
    profitBadge.classList.add('profit-negative');
  } else {
    profitBadge.textContent = 'En equilibrio';
    profitBadge.classList.add('profit-neutral');
  }
}

function asRecord(value: unknown): UnknownRecord | null {
  return typeof value === 'object' && value !== null ? (value as UnknownRecord) : null;
}

function readString(record: UnknownRecord, keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function readNumber(record: UnknownRecord, keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) return Number(value);
  }
  return null;
}

function normalizeQuantityItem(value: unknown): QuantityItem | null {
  const record = asRecord(value);
  if (!record) return null;

  let name = readString(record, ['name', 'desc', 'title']);
  if (!name) name = 'Sin nombre';

  let qty = readNumber(record, ['qty', 'quantity', 'cantidad']);
  let unit = readString(record, ['unit', 'unidad']);
  const unitCost = readNumber(record, ['unitCost', 'cost', 'costo']) ?? 0;

  if (qty === null) {
    const rawQty = record.qty ?? record.quantity ?? record.cantidad;
    if (typeof rawQty === 'string' && rawQty.trim()) {
      unit = unit || rawQty.trim();
      qty = 1;
    } else {
      qty = 1;
    }
  }

  return {
    id: readString(record, ['id']) || createId(),
    name,
    qty: qty > 0 ? qty : 1,
    unit: unit || 'und',
    unitCost: Math.max(0, unitCost)
  };
}

function normalizeLaborItem(value: unknown): LaborItem | null {
  const record = asRecord(value);
  if (!record) return null;

  const desc = readString(record, ['desc', 'name', 'description', 'title']) || 'Mano de obra';
  const hours = Math.max(0.01, readNumber(record, ['hours', 'time', 'horas', 'tiempo']) ?? 1);
  const rate = Math.max(0, readNumber(record, ['rate', 'tarifa']) ?? 0);
  const storedCost = readNumber(record, ['cost', 'costo']);

  return {
    id: readString(record, ['id']) || createId(),
    desc,
    hours,
    rate,
    cost: storedCost !== null && storedCost >= 0 ? storedCost : hours * rate
  };
}

function normalizeFixedCostItem(value: unknown): FixedCostItem | null {
  const record = asRecord(value);
  if (!record) return null;

  return {
    id: readString(record, ['id']) || createId(),
    name: readString(record, ['name', 'desc', 'title']) || 'Otro costo',
    amount: Math.max(0, readNumber(record, ['amount', 'cost', 'costo', 'total']) ?? 0),
    category: readString(record, ['category', 'categoria']) || 'Otro'
  };
}

function normalizeArray<T>(value: unknown, normalizer: (item: unknown) => T | null): T[] {
  if (!Array.isArray(value)) return [];
  return value.map(normalizer).filter((item): item is T => item !== null);
}

function normalizeRecipe(value: unknown): StoredRecipe | null {
  const record = asRecord(value);
  if (!record) return null;

  const name = readString(record, ['name', 'productName', 'nombre']);
  if (!name) return null;

  const now = new Date().toISOString();
  return {
    id: readString(record, ['id']) || createId(),
    name,
    units: Math.max(1, readNumber(record, ['units', 'unitsProduced', 'unidades']) ?? 1),
    salePrice: Math.max(0, readNumber(record, ['salePrice', 'price', 'precio']) ?? 0),
    commissionPercent: clamp(readNumber(record, ['commissionPercent', 'commission']) ?? 0, 0, 100),
    ingredients: normalizeArray(record.ingredients, normalizeQuantityItem),
    materials: normalizeArray(record.materials, normalizeQuantityItem),
    labor: normalizeArray(record.labor, normalizeLaborItem),
    fixedCosts: normalizeArray(record.fixedCosts ?? record.fixed_costs, normalizeFixedCostItem),
    createdAt: readString(record, ['createdAt']) || now,
    date: readString(record, ['date']) || new Date().toLocaleString('es-CO'),
    version: 2
  };
}

function readRecipes(): StoredRecipe[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw) as unknown;
    const list = Array.isArray(parsed) ? parsed : asRecord(parsed)?.recipes;
    if (!Array.isArray(list)) return [];

    return list
      .map(normalizeRecipe)
      .filter((recipe): recipe is StoredRecipe => recipe !== null)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch {
    return [];
  }
}

function saveRecipes(recipes: StoredRecipe[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
    return true;
  } catch {
    showToast('No se pudieron guardar las recetas en este dispositivo', 'error');
    return false;
  }
}

function snapshotState() {
  return {
    ingredients: state.ingredients.map((item) => ({ ...item })),
    materials: state.materials.map((item) => ({ ...item })),
    labor: state.labor.map((item) => ({ ...item })),
    fixedCosts: state.fixedCosts.map((item) => ({ ...item }))
  };
}

function saveRecipe() {
  const product = getProductData();

  if (!product.name) {
    showToast('Ingresa el nombre del producto para guardar', 'error');
    productNameInput.focus();
    return;
  }

  if (product.units <= 0) {
    showToast('Ingresa cuántas unidades salen de la receta', 'error');
    unitsProducedInput.focus();
    return;
  }

  const recipe: StoredRecipe = {
    id: createId(),
    name: product.name,
    units: product.units,
    salePrice: product.salePrice,
    commissionPercent: product.commissionPercent,
    ...snapshotState(),
    createdAt: new Date().toISOString(),
    date: new Date().toLocaleString('es-CO'),
    version: 2
  };

  const recipes = readRecipes();
  recipes.unshift(recipe);

  if (saveRecipes(recipes)) {
    showToast('Receta guardada correctamente');
  }
}

function renderSavedRecipes() {
  clearNode(savedRecipesList);
  const recipes = readRecipes();

  if (recipes.length === 0) {
    appendEmptyState(savedRecipesList, 'i-folder', 'No tienes recetas guardadas');
    return;
  }

  recipes.forEach((recipe) => {
    const loadAction = createButton('btn btn-primary btn-small', 'i-folder', 'Cargar receta', () => loadRecipe(recipe.id));
    const deleteAction = deleteButton(() => deleteRecipe(recipe.id));

    savedRecipesList.append(
      createListItem({
        title: recipe.name,
        badge: `${formatNumber(recipe.units)} und`,
        details: [
          recipe.date,
          `Venta: ${formatCurrency(recipe.salePrice)} por unidad`,
          `Comisión: ${formatPercent(recipe.commissionPercent)}`
        ],
        costLabel: 'Venta',
        costValue: recipe.salePrice * recipe.units,
        actions: [loadAction, deleteAction]
      })
    );
  });
}

function openRecipes() {
  renderSavedRecipes();
  recipesModal.classList.add('is-open');
  recipesModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeRecipes() {
  recipesModal.classList.remove('is-open');
  recipesModal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

function applyRecipe(recipe: StoredRecipe) {
  productNameInput.value = recipe.name;
  unitsProducedInput.value = String(recipe.units);
  salePriceInput.value = String(recipe.salePrice);
  commissionPercentInput.value = String(recipe.commissionPercent);

  state.ingredients = recipe.ingredients.map((item) => ({ ...item }));
  state.materials = recipe.materials.map((item) => ({ ...item }));
  state.labor = recipe.labor.map((item) => ({ ...item }));
  state.fixedCosts = recipe.fixedCosts.map((item) => ({ ...item }));

  renderAll();
}

function loadRecipe(id: string) {
  const recipe = readRecipes().find((item) => item.id === id);
  if (!recipe) {
    showToast('La receta ya no existe', 'error');
    renderSavedRecipes();
    return;
  }

  applyRecipe(recipe);
  closeRecipes();
  showToast('Receta cargada');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteRecipe(id: string) {
  if (!window.confirm('¿Eliminar esta receta guardada?')) return;

  const recipes = readRecipes().filter((recipe) => recipe.id !== id);
  if (saveRecipes(recipes)) {
    renderSavedRecipes();
    showToast('Receta eliminada');
  }
}

function resetForm() {
  if (!window.confirm('¿Limpiar todo el formulario? Se perderán los datos actuales.')) return;

  productNameInput.value = '';
  unitsProducedInput.value = '';
  salePriceInput.value = '';
  commissionPercentInput.value = '';
  state.ingredients = [];
  state.materials = [];
  state.labor = [];
  state.fixedCosts = [];

  renderAll();
  showToast('Formulario limpiado');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function exportRecipes() {
  const recipes = readRecipes();
  if (recipes.length === 0) {
    showToast('No hay recetas para exportar', 'error');
    return;
  }

  const blob = new Blob([JSON.stringify(recipes, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'recetas-rentabilidad.json';
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast('Recetas exportadas');
}

async function importRecipes(file: File) {
  try {
    const parsed = JSON.parse(await file.text()) as unknown;
    const list = Array.isArray(parsed) ? parsed : asRecord(parsed)?.recipes;
    if (!Array.isArray(list)) throw new Error('Formato inválido');

    const imported = list
      .map(normalizeRecipe)
      .filter((recipe): recipe is StoredRecipe => recipe !== null);

    if (imported.length === 0) {
      showToast('No se encontraron recetas válidas en el archivo', 'error');
      return;
    }

    const existing = readRecipes();
    const ids = new Set(existing.map((recipe) => recipe.id));
    const merged = [...existing, ...imported.filter((recipe) => !ids.has(recipe.id))];

    if (saveRecipes(merged)) {
      renderSavedRecipes();
      showToast(`${imported.length} receta(s) importada(s)`);
    }
  } catch {
    showToast('No se pudo leer el archivo de recetas', 'error');
  }
}

async function copyBreBKey() {
  const button = getElement<HTMLButtonElement>('copyBreBButton');
  const key = button.dataset.key?.trim();
  if (!key) return;

  try {
    await navigator.clipboard.writeText(key);
    showToast('Llave Bre-B copiada al portapapeles');
    return;
  } catch {
    // Algunos contextos Android/WebView no exponen clipboard.async.
  }

  const textarea = document.createElement('textarea');
  textarea.value = key;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.append(textarea);
  textarea.select();

  try {
    document.execCommand('copy');
    showToast('Llave Bre-B copiada al portapapeles');
  } catch {
    showToast('No se pudo copiar la llave automáticamente', 'error');
  } finally {
    textarea.remove();
  }
}

getElement<HTMLButtonElement>('addIngredientButton').addEventListener('click', addIngredient);
getElement<HTMLButtonElement>('addMaterialButton').addEventListener('click', addMaterial);
getElement<HTMLButtonElement>('addLaborButton').addEventListener('click', addLabor);
getElement<HTMLButtonElement>('addFixedCostButton').addEventListener('click', addFixedCost);
getElement<HTMLButtonElement>('saveRecipeButton').addEventListener('click', saveRecipe);
getElement<HTMLButtonElement>('recipesButton').addEventListener('click', openRecipes);
getElement<HTMLButtonElement>('resetButton').addEventListener('click', resetForm);
getElement<HTMLButtonElement>('closeRecipesButton').addEventListener('click', closeRecipes);
getElement<HTMLButtonElement>('exportRecipesButton').addEventListener('click', exportRecipes);
getElement<HTMLButtonElement>('importRecipesButton').addEventListener('click', () => importRecipesInput.click());
getElement<HTMLButtonElement>('copyBreBButton').addEventListener('click', copyBreBKey);

unitsProducedInput.addEventListener('input', calculate);
salePriceInput.addEventListener('input', calculate);
commissionPercentInput.addEventListener('input', calculate);

const enterActions: Array<[HTMLInputElement, () => void]> = [
  [ingredientUnitCostInput, addIngredient],
  [materialUnitCostInput, addMaterial],
  [laborRateInput, addLabor],
  [fixedCostAmountInput, addFixedCost]
];

enterActions.forEach(([input, action]) => {
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      action();
    }
  });
});

recipesModal.addEventListener('click', (event) => {
  if (event.target === recipesModal) closeRecipes();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && recipesModal.classList.contains('is-open')) closeRecipes();
});

importRecipesInput.addEventListener('change', () => {
  const file = importRecipesInput.files?.[0];
  if (file) void importRecipes(file);
  importRecipesInput.value = '';
});

renderAll();
