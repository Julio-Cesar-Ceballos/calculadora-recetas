const THEME_KEY = 'rentabilidad-theme';
const themeToggle = document.getElementById('themeToggle');
const themeColorMeta = document.getElementById('themeColorMeta');

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;

  if (themeColorMeta instanceof HTMLMetaElement) {
    themeColorMeta.content = theme === 'dark' ? '#0b1020' : '#7c3aed';
  }
}

function getStoredTheme(): 'light' | 'dark' | null {
  const theme = localStorage.getItem(THEME_KEY);
  return theme === 'dark' || theme === 'light' ? theme : null;
}

function toggleTheme() {
  const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(nextTheme);
  localStorage.setItem(THEME_KEY, nextTheme);
}

applyTheme(getStoredTheme() ?? (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'));
themeToggle?.addEventListener('click', toggleTheme);
