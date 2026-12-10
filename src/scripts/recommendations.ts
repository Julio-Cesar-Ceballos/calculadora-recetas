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

const section = document.getElementById('recommendationsSection');
const titleElement = document.getElementById('recommendationsTitle');
const subtitleElement = document.getElementById('recommendationsSubtitle');
const grid = document.getElementById('recommendationsGrid');

if (section && titleElement && subtitleElement && grid) {
  void loadRecommendations();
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
  heading.textContent = item.title || 'Recomendación';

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

  try {
    const response = await fetch('/api/banner', { headers: { Accept: 'application/json' } });
    if (!response.ok) {
      section.hidden = true;
      return;
    }

    const data = (await response.json()) as BannerData;
    const banner = data?.banner;
    const items = Array.isArray(data?.items) ? data.items.filter((item) => item.enabled !== false) : [];

    if (!banner?.enabled || items.length === 0) {
      section.hidden = true;
      return;
    }

    titleElement.textContent = banner.title || 'Recomendaciones para ganar comisiones';
    subtitleElement.textContent = banner.subtitle || '';
    grid.replaceChildren();
    items.forEach((item) => grid.append(renderItem(item)));
    section.hidden = false;
  } catch {
    section.hidden = true;
  }
}
