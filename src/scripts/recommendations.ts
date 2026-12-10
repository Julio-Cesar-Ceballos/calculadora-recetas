export {};

type BannerLink = {
  id: number;
  label: string;
  url: string;
  kind: 'product' | 'youtube' | 'other';
  sort_order: number;
};

type BannerItem = {
  id: number;
  title: string;
  description: string;
  recipe: string;
  commission_note: string;
  enabled: boolean;
  sort_order: number;
  links: BannerLink[];
};

type BannerData = {
  banner: { title: string; subtitle: string; enabled: boolean };
  items: BannerItem[];
};

const env = import.meta.env as unknown as Record<string, string | undefined>;
const API_BASE = (env.PUBLIC_API_BASE_URL || '').replace(/\/+$/, '');

const section = document.getElementById('recommendationsSection');
const titleElement = document.getElementById('recommendationsTitle');
const subtitleElement = document.getElementById('recommendationsSubtitle');
const grid = document.getElementById('recommendationsGrid');

if (section && titleElement && subtitleElement && grid) {
  document.addEventListener('DOMContentLoaded', () => {
    console.log('[recommendations] Elements found, API_BASE =', API_BASE || '(relative)');
    void loadRecommendations();
  });
} else {
  console.error('[recommendations] Missing DOM elements:', { section, titleElement, subtitleElement, grid });
}

function createIcon(symbolId: string) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', `#${symbolId}`);
  svg.append(use);
  return svg;
}

function iconForKind(kind: BannerLink['kind']) {
  if (kind === 'youtube') return 'i-youtube';
  if (kind === 'other') return 'i-blog';
  return 'i-external';
}

function createLink(link: BannerLink) {
  const anchor = document.createElement('a');
  anchor.className = `recommendation-link link-${link.kind}`;
  anchor.href = link.url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.append(createIcon(iconForKind(link.kind)));
  anchor.append(document.createTextNode(link.label || 'Ver'));
  return anchor;
}

function renderItem(item: BannerItem) {
  const card = document.createElement('article');
  card.className = 'recommendation-card card';

  const heading = document.createElement('h3');
  heading.className = 'recommendation-title';
  const titleText = item.title || 'Recomendación';
  heading.textContent = '';

  // Efecto de escritura (typewriter)
  let i = 0;
  const speed = 50;
  function typeWriter() {
    if (i < titleText.length) {
      heading.textContent += titleText.charAt(i);
      i++;
      setTimeout(typeWriter, speed);
    }
  }
  setTimeout(typeWriter, 100);

  if (item.description) {
    const description = document.createElement('p');
    description.className = 'recommendation-description';
    description.textContent = item.description;
    card.append(heading, description);
  } else {
    card.append(heading);
  }

  if (item.recipe) {
    const details = document.createElement('details');
    details.className = 'recommendation-recipe';
    const summary = document.createElement('summary');
    summary.textContent = 'Ver receta / notas';
    const recipe = document.createElement('p');
    recipe.textContent = item.recipe;
    details.append(summary, recipe);
    card.append(details);
  }

  if (item.commission_note) {
    const note = document.createElement('span');
    note.className = 'commission-note';
    note.textContent = `Comisión: ${item.commission_note}`;
    card.append(note);
  }

  const links = (item.links || []).filter((link) => link.url);
  if (links.length > 0) {
    const linksWrap = document.createElement('div');
    linksWrap.className = 'recommendation-links';
    links.forEach((link) => linksWrap.append(createLink(link)));
    card.append(linksWrap);
  }

  return card;
}

async function loadRecommendations() {
  if (!section || !titleElement || !subtitleElement || !grid) return;

  console.log('[recommendations] Fetching banner from', `${API_BASE}/api/banner`);

  try {
    const response = await fetch(`${API_BASE}/api/banner`, { headers: { Accept: 'application/json' } });
    console.log('[recommendations] Response status:', response.status);

    if (!response.ok) {
      section.setAttribute('hidden', '');
      return;
    }

    const data = (await response.json()) as BannerData;
    console.log('[recommendations] Received data:', data);

    const banner = data?.banner;
    const items = Array.isArray(data?.items) ? data.items.filter((item) => item.enabled !== false) : [];

    console.log('[recommendations] Parsed banner.enabled =', banner?.enabled, 'items.length =', items.length);

    if (!banner?.enabled || items.length === 0) {
      section.setAttribute('hidden', '');
      console.log('[recommendations] Hiding section: banner enabled =', banner?.enabled, 'items count =', items.length);
      return;
    }

    titleElement.textContent = banner.title || 'Recomendaciones para ganar comisiones';
    subtitleElement.textContent = banner.subtitle || '';
    grid.replaceChildren();
    items.forEach((item) => grid.append(renderItem(item)));
    section.removeAttribute('hidden');
    console.log('[recommendations] Section shown with', items.length, 'items');
  } catch (error) {
    console.error('[recommendations] Error loading recommendations:', error);
    section.setAttribute('hidden', '');
  }
}
