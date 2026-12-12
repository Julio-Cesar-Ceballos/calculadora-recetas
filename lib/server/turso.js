import { createClient } from '@libsql/client';

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS banner_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  title TEXT NOT NULL DEFAULT 'Recomendaciones para ganar comisiones',
  subtitle TEXT NOT NULL DEFAULT 'Recetas con enlaces de productos y videos para recomendar.',
  enabled INTEGER NOT NULL DEFAULT 1,
  effect_illumination INTEGER NOT NULL DEFAULT 0,
  effect_flicker INTEGER NOT NULL DEFAULT 0,
  effect_pulsate INTEGER NOT NULL DEFAULT 0,
  light_primary TEXT DEFAULT '',
  light_accent TEXT DEFAULT '',
  light_bg TEXT DEFAULT '',
  light_text TEXT DEFAULT '',
  dark_primary TEXT DEFAULT '',
  dark_accent TEXT DEFAULT '',
  dark_bg TEXT DEFAULT '',
  dark_text TEXT DEFAULT '',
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
`;

const MIGRATION_SQL = `
-- Agregar columnas de efectos si no existen
ALTER TABLE banner_settings ADD COLUMN effect_illumination INTEGER NOT NULL DEFAULT 0;
ALTER TABLE banner_settings ADD COLUMN effect_flicker INTEGER NOT NULL DEFAULT 0;
ALTER TABLE banner_settings ADD COLUMN effect_pulsate INTEGER NOT NULL DEFAULT 0;
-- Agregar columnas de colores si no existen
ALTER TABLE banner_settings ADD COLUMN light_primary TEXT DEFAULT '';
ALTER TABLE banner_settings ADD COLUMN light_accent TEXT DEFAULT '';
ALTER TABLE banner_settings ADD COLUMN light_bg TEXT DEFAULT '';
ALTER TABLE banner_settings ADD COLUMN light_text TEXT DEFAULT '';
ALTER TABLE banner_settings ADD COLUMN dark_primary TEXT DEFAULT '';
ALTER TABLE banner_settings ADD COLUMN dark_accent TEXT DEFAULT '';
ALTER TABLE banner_settings ADD COLUMN dark_bg TEXT DEFAULT '';
ALTER TABLE banner_settings ADD COLUMN dark_text TEXT DEFAULT '';
-- Agregar columna de gradiente si no existe
ALTER TABLE banner_settings ADD COLUMN gradient_color TEXT DEFAULT '';
`;

function env(name) {
  const value = process.env[name];
  return typeof value === 'string' ? value.trim() : '';
}

let cachedClient = null;
let cachedKey = null;
let remoteClient = null;
let remoteKey = null;

async function ensureSchema(client) {
  if (client.__bannerSchemaReady) return;
  await client.executeMultiple(SCHEMA_SQL);
  client.__bannerSchemaReady = true;
}

async function migrateColumns(client) {
  if (client.__bannerColumnsMigrated) return;
  try {
    await client.executeMultiple(MIGRATION_SQL);
  } catch (error) {
    // Si las columnas ya existen, los ALTER fallan; eso es aceptable
    console.log('[turso] Column migration skipped (columns may already exist):', error.message);
  }
  client.__bannerColumnsMigrated = true;
}

function tokenFromUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    return url.searchParams.get('authToken') || '';
  } catch {
    return '';
  }
}

function normalizeLibsqlUrl(host) {
  let value = String(host || '').trim();
  if (!value) return '';
  value = value.replace(/^turso:\/\//i, 'libsql://');
  value = value.split('?')[0];
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) {
    value = `libsql://${value}`;
  }
  return value;
}

function pickHostname(payload) {
  const candidates = [
    payload?.database?.hostname,
    payload?.database?.Hostname,
    payload?.hostname,
    payload?.Hostname,
    payload?.database?.url,
    payload?.url
  ];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) return candidate.trim();
  }
  return '';
}

async function tursoApi(org, platformToken, path, options = {}) {
  const { method = 'GET', body } = options;
  const response = await fetch(
    `https://api.turso.tech/v1/organizations/${encodeURIComponent(org)}${path}`,
    {
      method,
      headers: {
        Authorization: `Bearer ${platformToken}`,
        'Content-Type': 'application/json'
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    }
  );

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload?.error || payload?.message || `Turso API respondió ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return payload;
}

async function getRemoteClient() {
  const org = env('TURSO_ORG');
  const platformToken = env('TURSO_PLATFORM_TOKEN');
  const databaseName = env('TURSO_DATABASE_NAME') || 'calculadora-rentabilidad';
  const group = env('TURSO_GROUP') || 'default';

  try {
    await tursoApi(org, platformToken, `/databases/${encodeURIComponent(databaseName)}`);
  } catch (error) {
    if (error?.status !== 404) throw error;
    await tursoApi(org, platformToken, '/databases', {
      method: 'POST',
      body: { name: databaseName, group }
    });
  }

  const info = await tursoApi(org, platformToken, `/databases/${encodeURIComponent(databaseName)}`);
  const hostname = pickHostname(info);
  if (!hostname) throw new Error('Turso no devolvió el hostname de la base de datos.');

  const tokenPayload = await tursoApi(
    org,
    platformToken,
    `/databases/${encodeURIComponent(databaseName)}/auth/tokens?expiration=never&authorization=full-access`,
    { method: 'POST' }
  );
  const authToken = tokenPayload?.jwt || tokenPayload?.token;
  if (!authToken) throw new Error('Turso no devolvió un token de acceso.');

  const url = normalizeLibsqlUrl(hostname);
  const key = `${url}|${authToken}`;
  if (!remoteClient || remoteKey !== key) {
    remoteClient = createClient({ url, authToken });
    remoteKey = key;
  }
  return remoteClient;
}

export async function getDb() {
  const rawUrl = env('TURSO_DATABASE_URL') || env('DATABASE_URL');
  const url = normalizeLibsqlUrl(rawUrl);
  const authToken =
    env('TURSO_AUTH_TOKEN') ||
    env('DATABASE_AUTH_TOKEN') ||
    env('TURSO_TOKEN') ||
    tokenFromUrl(rawUrl);

  if (url && authToken) {
    const key = `${url}|${authToken}`;
    if (!cachedClient || cachedKey !== key) {
      cachedClient = createClient({ url, authToken });
      cachedKey = key;
    }
    await ensureSchema(cachedClient);
    await migrateColumns(cachedClient);
    return cachedClient;
  }

  if (env('TURSO_ORG') && env('TURSO_PLATFORM_TOKEN')) {
    const client = await getRemoteClient();
    await ensureSchema(client);
    await migrateColumns(client);
    return client;
  }

  const error = new Error(
    'Turso no está configurado. Define TURSO_DATABASE_URL y TURSO_AUTH_TOKEN, o TURSO_ORG y TURSO_PLATFORM_TOKEN para crear la base de datos automáticamente.'
  );
  error.status = 503;
  throw error;
}
