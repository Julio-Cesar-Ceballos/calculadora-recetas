export {};

const GRADIENT_COLOR_KEY = 'calculadora-gradient-color';
const DEFAULT_COLOR = '#7c3aed';

const gradientColorButton = document.getElementById('gradientColorButton') as HTMLButtonElement;
const gradientColorModal = document.getElementById('gradientColorModal') as HTMLElement;
const closeGradientColorButton = document.getElementById('closeGradientColorButton') as HTMLButtonElement;
const customGradientColorInput = document.getElementById('customGradientColor') as HTMLInputElement;
const applyGradientColorButton = document.getElementById('applyGradientColorButton') as HTMLButtonElement;
const resetGradientColorButton = document.getElementById('resetGradientColorButton') as HTMLButtonElement;
const colorSwatches = document.querySelectorAll<HTMLButtonElement>('.color-swatch');

function applyGradientColor(color: string) {
  const root = document.documentElement;
  if (!color) return;
  root.style.setProperty('--primary', color);
  root.style.setProperty('--primary-strong', color);
  const lighter = lightenColor(color, 20);
  root.style.setProperty('--primary-soft', lighter);
  document.documentElement.style.colorScheme = root.dataset.theme || 'light';
}

function lightenColor(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) + amt;
  const G = (num >> 8 & 0x00FF) + amt;
  const B = (num & 0x0000FF) + amt;
  return '#' + (
    0x1000000 +
    (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
    (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
    (B < 255 ? (B < 1 ? 0 : B) : 255)
  ).toString(16).slice(1);
}

function saveGradientColor(color: string) {
  try {
    localStorage.setItem(GRADIENT_COLOR_KEY, color);
  } catch {
    // LocalStorage puede no estar disponible
  }
}

function loadGradientColor() {
  try {
    const saved = localStorage.getItem(GRADIENT_COLOR_KEY);
    if (saved) applyGradientColor(saved);
  } catch {
    applyGradientColor(DEFAULT_COLOR);
  }
}

function openModal() {
  gradientColorModal?.removeAttribute('hidden');
  gradientColorModal?.classList.add('is-open');
  customGradientColorInput.value = '';
}

function closeModal() {
  gradientColorModal?.classList.remove('is-open');
  setTimeout(() => gradientColorModal?.setAttribute('hidden', ''), 200);
}

gradientColorButton?.addEventListener('click', openModal);
closeGradientColorButton?.addEventListener('click', closeModal);
gradientColorModal?.addEventListener('click', (event) => {
  if (event.target === gradientColorModal) closeModal();
});

colorSwatches.forEach((swatch) => {
  swatch.addEventListener('click', () => {
    const color = swatch.dataset.color || DEFAULT_COLOR;
    applyGradientColor(color);
    saveGradientColor(color);
    closeModal();
  });
});

applyGradientColorButton?.addEventListener('click', () => {
  const custom = customGradientColorInput.value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(custom)) {
    applyGradientColor(custom);
    saveGradientColor(custom);
    closeModal();
  }
});

resetGradientColorButton?.addEventListener('click', () => {
  applyGradientColor(DEFAULT_COLOR);
  saveGradientColor(DEFAULT_COLOR);
  closeModal();
});

document.addEventListener('DOMContentLoaded', loadGradientColor);
