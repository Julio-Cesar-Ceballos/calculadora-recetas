-- Esquema del banner de recomendaciones (Turso / SQLite)
-- También se crea automáticamente en la primera llamada a /api/banner o /api/admin.
-- Puedes ejecutarlo manualmente con: turso db shell <database> < db/schema.sql

CREATE TABLE IF NOT EXISTS banner_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  title TEXT NOT NULL DEFAULT 'Recomendaciones para ganar comisiones',
  subtitle TEXT NOT NULL DEFAULT 'Recetas con enlaces de productos y videos para recomendar.',
  enabled INTEGER NOT NULL DEFAULT 1,
  -- Efectos visuales
  effect_illumination INTEGER NOT NULL DEFAULT 0,
  effect_flicker INTEGER NOT NULL DEFAULT 0,
  effect_pulsate INTEGER NOT NULL DEFAULT 0,
  -- Colores personalizados (formato HEX, vacío = default)
  light_primary TEXT DEFAULT '',
  light_accent TEXT DEFAULT '',
  light_bg TEXT DEFAULT '',
  light_text TEXT DEFAULT '',
  dark_primary TEXT DEFAULT '',
  dark_accent TEXT DEFAULT '',
  dark_bg TEXT DEFAULT '',
  dark_text TEXT DEFAULT '',
  -- Color del gradiente de fondo (formato HEX, vacío = morado por defecto)
  gradient_color TEXT DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO banner_settings (id) VALUES (1) ON CONFLICT(id) DO NOTHING;

CREATE TABLE IF NOT EXISTS recommendations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  recipe TEXT NOT NULL DEFAULT '',
  commission_note TEXT NOT NULL DEFAULT '',
  enabled INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS recommendation_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recommendation_id INTEGER NOT NULL REFERENCES recommendations(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  url TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'product' CHECK (kind IN ('product', 'youtube', 'other')),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_recommendations_enabled_sort
  ON recommendations(enabled, sort_order, id);

CREATE INDEX IF NOT EXISTS idx_recommendation_links_rec
  ON recommendation_links(recommendation_id, sort_order, id);
