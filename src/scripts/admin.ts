export {};

type LinkKind = 'product' | 'youtube' | 'other';

type LinkDraft = {
  label: string;
  url: string;
  kind: LinkKind;
  sort_order: number;
};

type ItemData = {
  id: number | null;
  title: string;
  description: string;
  recipe: string;
  commission_note: string;
  enabled: boolean;
  sort_order: number;
  links: LinkDraft[];
};

type BannerLink = LinkDraft & { id: number };

type BannerItem = Omit<ItemData, 'id' | 'links'> & {
  id: number;
  links: BannerLink[];
};

type BannerData = {
  banner: {
    title: string;
    subtitle: string;
    enabled: boolean;
    effects: {
      illumination: boolean;
      flicker: boolean;
      pulsate: boolean;
    };
    colors: {
      light: { primary: string; accent: string; bg: string; text: string };
      dark: { primary: string; accent: string; bg: string; text: string };
      gradient: string;
    };
  };
  items: BannerItem[];
};

const API_URL = '/api/admin';
const STORAGE_KEY = 'calculadora-admin-key';

const adminKeyInput = document.getElementById('adminKeyInput') as HTMLInputElement;
const adminLoginButton = document.getElementById('adminLoginButton') as HTMLButtonElement;
const adminLoginError = document.getElementById('adminLoginError') as HTMLElement;
const adminLoginCard = document.getElementById('adminLoginCard') as HTMLElement;
const adminApp = document.getElementById('adminApp') as HTMLElement;
const bannerTitleInput = document.getElementById('bannerTitle') as HTMLInputElement;
const bannerSubtitleInput = document.getElementById('bannerSubtitle') as HTMLInputElement;
const bannerEnabledInput = document.getElementById('bannerEnabled') as HTMLInputElement;
const effectIlluminationInput = document.getElementById('effectIllumination') as HTMLInputElement;
const effectFlickerInput = document.getElementById('effectFlicker') as HTMLInputElement;
const effectPulsateInput = document.getElementById('effectPulsate') as HTMLInputElement;
const lightPrimaryInput = document.getElementById('lightPrimary') as HTMLInputElement;
const lightAccentInput = document.getElementById('lightAccent') as HTMLInputElement;
const lightBgInput = document.getElementById('lightBg') as HTMLInputElement;
const lightTextInput = document.getElementById('lightText') as HTMLInputElement;
const darkPrimaryInput = document.getElementById('darkPrimary') as HTMLInputElement;
const darkAccentInput = document.getElementById('darkAccent') as HTMLInputElement;
const darkBgInput = document.getElementById('darkBg') as HTMLInputElement;
const darkTextInput = document.getElementById('darkText') as HTMLInputElement;
const gradientColorInput = document.getElementById('gradientColor') as HTMLInputElement;
const saveBannerButton = document.getElementById('saveBannerButton') as HTMLButtonElement;

// Paleta de colores predefinidos
const COLOR_PALETTE = [
  '#7c3aed', // Morado (default)
  '#ef4444', // Rojo
  '#f97316', // Naranja
  '#eab308', // Amarillo
  '#22c55e', // Verde
  '#06b6d4', // Cian
  '#3b82f6', // Azul
  '#8b5cf6', // Violeta
  '#ec4899', // Rosa
  '#1e293b', // Gris oscuro
  '#64748b', // Gris medio
  '#94a3b8', // Gris claro
  '#f8fafc', // Blanco suave
  '#0f172a', // Azul oscuro
  '#1e1b4b', // Índigo oscuro
  '#312e81', // Índigo
];

// Inicializar paletas de colores
function initColorPalettes() {
  const palettes = document.querySelectorAll<HTMLElement>('.color-palette');
  palettes.forEach(palette => {
    const targetId = palette.dataset.target;
    if (!targetId) return;

    COLOR_PALETTE.forEach(color => {
      const swatch = document.createElement('button');
      swatch.type = 'button';
      swatch.className = 'color-swatch';
      swatch.style.backgroundColor = color;
      swatch.title = color;
      swatch.addEventListener('click', () => {
        const input = document.getElementById(targetId) as HTMLInputElement;
        if (input) input.value = color;
      });
      palette.appendChild(swatch);
    });
  });
}

document.addEventListener('DOMContentLoaded', initColorPalettes);
const addItemButton = document.getElementById('addItemButton') as HTMLButtonElement;
const itemsList = document.getElementById('itemsList') as HTMLElement;
const adminLogoutButton = document.getElementById('adminLogoutButton') as HTMLButtonElement;
const adminToast = document.getElementById('adminToast') as HTMLElement;

let adminKey = readStoredKey();
let toastTimeout: number | undefined;

function readStoredKey() {
  try {
    return sessionStorage.getItem(STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function storeKey(value: string) {
  try {
    if (value) sessionStorage.setItem(STORAGE_KEY, value);
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // sessionStorage puede no estar disponible; la clave queda solo en memoria.
  }
}

function showToast(message: string, type: 'success' | 'error' = 'success') {
  adminToast.textContent = message;
  adminToast.classList.toggle('is-error', type === 'error');
  adminToast.classList.add('is-visible');
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => adminToast.classList.remove('is-visible'), 3200);
}

async function api(path: string, options: RequestInit = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-admin-key': adminKey,
      ...(options.headers || {})
    }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.error || `Error ${response.status}`);
  }
  return payload as BannerData;
}

function setAuthed(authed: boolean) {
  adminLoginCard.hidden = authed;
  adminApp.hidden = !authed;
}

async function loadData() {
  const data = await api(API_URL, { method: 'GET' });
  renderBanner(data.banner);
  renderItems(data.items);
  return data;
}

function renderBanner(banner: BannerData['banner']) {
  bannerTitleInput.value = banner.title || '';
  bannerSubtitleInput.value = banner.subtitle || '';
  bannerEnabledInput.checked = Boolean(banner.enabled);
  effectIlluminationInput.checked = Boolean(banner.effects?.illumination);
  effectFlickerInput.checked = Boolean(banner.effects?.flicker);
  effectPulsateInput.checked = Boolean(banner.effects?.pulsate);
  lightPrimaryInput.value = banner.colors?.light?.primary || '';
  lightAccentInput.value = banner.colors?.light?.accent || '';
  lightBgInput.value = banner.colors?.light?.bg || '';
  lightTextInput.value = banner.colors?.light?.text || '';
  darkPrimaryInput.value = banner.colors?.dark?.primary || '';
  darkAccentInput.value = banner.colors?.dark?.accent || '';
  darkBgInput.value = banner.colors?.dark?.bg || '';
  darkTextInput.value = banner.colors?.dark?.text || '';
  gradientColorInput.value = banner.colors?.gradient || '';
}

function blankItem(): ItemData {
  return {
    id: null,
    title: '',
    description: '',
    recipe: '',
    commission_note: '',
    enabled: true,
    sort_order: 0,
    links: []
  };
}

function createField(labelText: string, input: HTMLElement) {
  const field = document.createElement('div');
  field.className = 'field';
  const label = document.createElement('label');
  label.textContent = labelText;
  field.append(label, input);
  return field;
}

function createTextInput(value = '', placeholder = '') {
  const input = document.createElement('input');
  input.type = 'text';
  input.value = value;
  input.placeholder = placeholder;
  input.autocomplete = 'off';
  return input;
}

function createTextArea(value = '', placeholder = '', rows = 3) {
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.placeholder = placeholder;
  textarea.rows = rows;
  return textarea;
}

function createNumberInput(value: number) {
  const input = document.createElement('input');
  input.type = 'number';
  input.min = '0';
  input.step = '1';
  input.value = String(value);
  return input;
}

function createLinkRow(link: LinkDraft = { label: '', url: '', kind: 'product', sort_order: 0 }) {
  const row = document.createElement('div');
  row.className = 'link-row';

  const labelInput = createTextInput(link.label, 'Ej. Comprar en Mercado Libre');
  labelInput.dataset.field = 'label';
  const urlInput = createTextInput(link.url, 'https://...');
  urlInput.dataset.field = 'url';
  urlInput.inputMode = 'url';

  const kindSelect = document.createElement('select');
  kindSelect.dataset.field = 'kind';
  (['product', 'youtube', 'other'] as LinkKind[]).forEach((kind) => {
    const option = document.createElement('option');
    option.value = kind;
    option.textContent = kind === 'product' ? 'Producto' : kind === 'youtube' ? 'YouTube' : 'Otro';
    kindSelect.append(option);
  });
  kindSelect.value = link.kind;

  const sortInput = createNumberInput(link.sort_order);
  sortInput.dataset.field = 'sort_order';
  sortInput.title = 'Orden';

  const removeButton = document.createElement('button');
  removeButton.type = 'button';
  removeButton.className = 'btn btn-soft-danger btn-small';
  removeButton.textContent = 'Quitar';
  removeButton.addEventListener('click', () => row.remove());

  row.append(
    createField('Etiqueta', labelInput),
    createField('URL', urlInput),
    createField('Tipo', kindSelect),
    createField('Orden', sortInput),
    removeButton
  );
  return row;
}

function collectLinks(editor: HTMLElement): LinkDraft[] {
  return Array.from(editor.querySelectorAll<HTMLElement>('.link-row')).map((row) => {
    const field = <T extends HTMLElement>(name: string) =>
      row.querySelector<T>(`[data-field="${name}"]`);
    const label = field<HTMLInputElement>('label')?.value.trim() || '';
    const url = field<HTMLInputElement>('url')?.value.trim() || '';
    const kind = (field<HTMLSelectElement>('kind')?.value || 'product') as LinkKind;
    const sort = Number(field<HTMLInputElement>('sort_order')?.value || 0);
    return { label, url, kind, sort_order: Number.isFinite(sort) ? Math.trunc(sort) : 0 };
  }).filter((link) => link.label || link.url);
}

function collectItem(editor: HTMLElement): ItemData {
  const field = <T extends HTMLElement>(selector: string) => editor.querySelector<T>(selector);
  return {
    id: Number(editor.dataset.itemId || 0) || null,
    title: field<HTMLInputElement>('[data-field="title"]')?.value.trim() || '',
    description: field<HTMLTextAreaElement>('[data-field="description"]')?.value.trim() || '',
    recipe: field<HTMLTextAreaElement>('[data-field="recipe"]')?.value.trim() || '',
    commission_note: field<HTMLInputElement>('[data-field="commission_note"]')?.value.trim() || '',
    enabled: Boolean(field<HTMLInputElement>('[data-field="enabled"]')?.checked),
    sort_order: Number(field<HTMLInputElement>('[data-field="sort_order"]')?.value || 0) || 0,
    links: collectLinks(editor)
  };
}

function createItemEditor(item: ItemData) {
  const editor = document.createElement('div');
  editor.className = 'admin-item';
  editor.dataset.itemId = item.id ? String(item.id) : '';

  const header = document.createElement('div');
  header.className = 'admin-item-header';
  const heading = document.createElement('div');
  heading.className = 'admin-item-heading';
  const title = document.createElement('strong');
  title.className = 'admin-item-title';
  title.textContent = item.id ? `Recomendación #${item.id}` : 'Nueva recomendación';
  const subtitle = document.createElement('span');
  subtitle.className = 'admin-muted';
  subtitle.textContent = item.enabled ? 'Visible' : 'Oculta';
  heading.append(title, subtitle);

  const actions = document.createElement('div');
  actions.className = 'admin-item-actions';
  const saveButton = document.createElement('button');
  saveButton.type = 'button';
  saveButton.className = 'btn btn-primary btn-small';
  saveButton.textContent = 'Guardar';
  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'btn btn-soft-danger btn-small';
  deleteButton.textContent = 'Eliminar';
  actions.append(saveButton, deleteButton);
  header.append(heading, actions);

  const grid = document.createElement('div');
  grid.className = 'admin-grid admin-grid-2';

  const titleInput = createTextInput(item.title, 'Ej. Arepas con queso costeño');
  titleInput.dataset.field = 'title';
  grid.append(createField('Título', titleInput));

  const commissionInput = createTextInput(item.commission_note, 'Ej. 10% por venta');
  commissionInput.dataset.field = 'commission_note';
  grid.append(createField('Comisión / nota', commissionInput));

  const descriptionArea = createTextArea(item.description, 'Descripción corta de la receta o producto', 2);
  descriptionArea.dataset.field = 'description';
  grid.append(createField('Descripción', descriptionArea));

  const recipeArea = createTextArea(item.recipe, 'Ingredientes, pasos o enlace a la receta completa', 4);
  recipeArea.dataset.field = 'recipe';
  grid.append(createField('Receta / notas', recipeArea));

  const sortInput = createNumberInput(item.sort_order);
  sortInput.dataset.field = 'sort_order';
  grid.append(createField('Orden', sortInput));

  const enabledLabel = document.createElement('label');
  enabledLabel.className = 'admin-check';
  const enabledInput = document.createElement('input');
  enabledInput.type = 'checkbox';
  enabledInput.dataset.field = 'enabled';
  enabledInput.checked = item.enabled;
  enabledLabel.append(enabledInput, document.createTextNode('Activa'));
  grid.append(enabledLabel);

  const linksTitle = document.createElement('h3');
  linksTitle.className = 'admin-links-title';
  linksTitle.textContent = 'Enlaces';

  const linksEditor = document.createElement('div');
  linksEditor.className = 'link-editor';
  item.links.forEach((link) => linksEditor.append(createLinkRow(link)));

  const addLinkButton = document.createElement('button');
  addLinkButton.type = 'button';
  addLinkButton.className = 'btn btn-secondary btn-small';
  addLinkButton.textContent = 'Agregar enlace';
  addLinkButton.addEventListener('click', () => linksEditor.append(createLinkRow()));

  editor.append(header, grid, linksTitle, linksEditor, addLinkButton);

  saveButton.addEventListener('click', async () => {
    const data = collectItem(editor);
    if (!data.title) {
      showToast('La recomendación necesita un título', 'error');
      return;
    }
    saveButton.disabled = true;
    try {
      await api(API_URL, { method: 'POST', body: JSON.stringify({ action: 'save_item', ...data }) });
      showToast('Recomendación guardada');
      await loadData();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo guardar', 'error');
    } finally {
      saveButton.disabled = false;
    }
  });

  deleteButton.addEventListener('click', async () => {
    if (!item.id) {
      editor.remove();
      return;
    }
    if (!window.confirm('¿Eliminar esta recomendación y sus enlaces?')) return;
    deleteButton.disabled = true;
    try {
      await api(API_URL, { method: 'POST', body: JSON.stringify({ action: 'delete_item', id: item.id }) });
      showToast('Recomendación eliminada');
      await loadData();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo eliminar', 'error');
      deleteButton.disabled = false;
    }
  });

  return editor;
}

function renderItems(items: BannerItem[]) {
  itemsList.replaceChildren();
  if (items.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'admin-muted';
    empty.textContent = 'No hay recomendaciones todavía. Agrega la primera.';
    itemsList.append(empty);
    return;
  }
  items.forEach((item) => itemsList.append(createItemEditor(item)));
}

async function tryLogin() {
  const key = adminKeyInput.value.trim();
  if (!key) {
    adminLoginError.textContent = 'Ingresa la ADMIN_KEY.';
    return;
  }
  adminKey = key;
  adminLoginButton.disabled = true;
  adminLoginError.textContent = '';
  try {
    await loadData();
    storeKey(adminKey);
    setAuthed(true);
  } catch (error) {
    adminKey = '';
    adminLoginError.textContent = error instanceof Error ? error.message : 'No se pudo entrar.';
  } finally {
    adminLoginButton.disabled = false;
  }
}

adminLoginButton.addEventListener('click', () => {
  void tryLogin();
});

adminKeyInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') void tryLogin();
});

saveBannerButton.addEventListener('click', async () => {
  saveBannerButton.disabled = true;
  try {
    const data = await api(API_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'save_banner',
        title: bannerTitleInput.value,
        subtitle: bannerSubtitleInput.value,
        enabled: bannerEnabledInput.checked,
        effects: {
          illumination: effectIlluminationInput.checked,
          flicker: effectFlickerInput.checked,
          pulsate: effectPulsateInput.checked
        },
        colors: {
          light: {
            primary: lightPrimaryInput.value,
            accent: lightAccentInput.value,
            bg: lightBgInput.value,
            text: lightTextInput.value
          },
          dark: {
            primary: darkPrimaryInput.value,
            accent: darkAccentInput.value,
            bg: darkBgInput.value,
            text: darkTextInput.value
          },
          gradient: gradientColorInput.value
        }
      })
    });
    renderBanner(data.banner);
    renderItems(data.items);
    showToast('Banner guardado');
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'No se pudo guardar el banner', 'error');
  } finally {
    saveBannerButton.disabled = false;
  }
});

addItemButton.addEventListener('click', () => {
  itemsList.prepend(createItemEditor(blankItem()));
});

adminLogoutButton.addEventListener('click', () => {
  adminKey = '';
  storeKey('');
  adminKeyInput.value = '';
  setAuthed(false);
});

async function init() {
  setAuthed(false);
  if (!adminKey) return;
  try {
    await loadData();
    setAuthed(true);
  } catch {
    adminKey = '';
    storeKey('');
    setAuthed(false);
  }
}

void init();
