import { getDb } from '../lib/server/turso.js';
import { isAdminRequest, readJson, sendJson } from '../lib/server/http.js';
import { loadBannerData } from '../lib/server/queries.js';

const LINK_KINDS = new Set(['product', 'youtube', 'other']);

function cleanText(value, maxLength = 2000) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function cleanSort(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : 0;
}

function toEnabledFlag(value) {
  return value === false || value === 0 || value === '0' ? 0 : 1;
}

function toPositiveInt(value) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function cleanUrl(value) {
  const raw = cleanText(value, 1000);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

function normalizeLinks(input) {
  if (!Array.isArray(input)) return [];
  const links = [];

  for (const raw of input.slice(0, 12)) {
    const label = cleanText(raw?.label, 80);
    const url = cleanUrl(raw?.url);
    const hasContent = label || cleanText(raw?.url, 1000);
    if (!hasContent) continue;
    if (!label || !url) {
      throw new Error('Cada enlace necesita una etiqueta y una URL http(s) válida.');
    }
    const kind = LINK_KINDS.has(raw?.kind) ? raw.kind : 'product';
    links.push({ label, url, kind, sort_order: cleanSort(raw?.sort_order) });
  }

  return links;
}

async function saveBanner(db, body) {
  const title = cleanText(body.title, 160) || 'Recomendaciones para ganar comisiones';
  const subtitle = cleanText(body.subtitle, 300);
  const enabled = toEnabledFlag(body.enabled);
  const effectIllumination = toEnabledFlag(body.effects?.illumination);
  const effectFlicker = toEnabledFlag(body.effects?.flicker);
  const effectPulsate = toEnabledFlag(body.effects?.pulsate);

  const lightPrimary = cleanHex(body.colors?.light?.primary);
  const lightAccent = cleanHex(body.colors?.light?.accent);
  const lightBg = cleanHex(body.colors?.light?.bg);
  const lightText = cleanHex(body.colors?.light?.text);
  const darkPrimary = cleanHex(body.colors?.dark?.primary);
  const darkAccent = cleanHex(body.colors?.dark?.accent);
  const darkBg = cleanHex(body.colors?.dark?.bg);
  const darkText = cleanHex(body.colors?.dark?.text);
  const gradientColor = cleanHex(body.colors?.gradient);

  // Intentar guardar con columnas nuevas, si falla usar query básico
  try {
    await db.execute({
      sql: `
        INSERT INTO banner_settings (
          id, title, subtitle, enabled,
          effect_illumination, effect_flicker, effect_pulsate,
          light_primary, light_accent, light_bg, light_text,
          dark_primary, dark_accent, dark_bg, dark_text,
          gradient_color,
          updated_at
        ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(id) DO UPDATE SET
          title = excluded.title,
          subtitle = excluded.subtitle,
          enabled = excluded.enabled,
          effect_illumination = excluded.effect_illumination,
          effect_flicker = excluded.effect_flicker,
          effect_pulsate = excluded.effect_pulsate,
          light_primary = excluded.light_primary,
          light_accent = excluded.light_accent,
          light_bg = excluded.light_bg,
          light_text = excluded.light_text,
          dark_primary = excluded.dark_primary,
          dark_accent = excluded.dark_accent,
          dark_bg = excluded.dark_bg,
          dark_text = excluded.dark_text,
          gradient_color = excluded.gradient_color,
          updated_at = excluded.updated_at
      `,
      args: [
        title, subtitle, enabled,
        effectIllumination, effectFlicker, effectPulsate,
        lightPrimary, lightAccent, lightBg, lightText,
        darkPrimary, darkAccent, darkBg, darkText,
        gradientColor
      ]
    });
  } catch (error) {
    // Si falla por columnas faltantes, usar query básico
    if (error.message?.includes('no such column')) {
      await db.execute({
        sql: `
          INSERT INTO banner_settings (id, title, subtitle, enabled, updated_at)
          VALUES (1, ?, ?, ?, datetime('now'))
          ON CONFLICT(id) DO UPDATE SET
            title = excluded.title,
            subtitle = excluded.subtitle,
            enabled = excluded.enabled,
            updated_at = excluded.updated_at
        `,
        args: [title, subtitle, enabled]
      });
    } else {
      throw error;
    }
  }
}

function cleanHex(value) {
  const raw = cleanText(value, 7);
  if (!raw) return null;
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw;
  if (/^[0-9a-fA-F]{6}$/.test(raw)) return `#${raw}`;
  return null;
}

async function saveItem(db, body) {
  const title = cleanText(body.title, 160);
  if (!title) throw httpError(400, 'El título de la recomendación es obligatorio.');

  const description = cleanText(body.description, 2000);
  const recipe = cleanText(body.recipe, 4000);
  const commissionNote = cleanText(body.commission_note, 240);
  const enabled = toEnabledFlag(body.enabled);
  const sortOrder = cleanSort(body.sort_order);
  const links = normalizeLinks(body.links);
  const existingId = toPositiveInt(body.id);

  let itemId = existingId;
  if (itemId) {
    const existing = await db.execute({
      sql: 'SELECT id FROM recommendations WHERE id = ?',
      args: [itemId]
    });
    if (existing.rows.length === 0) throw httpError(400, 'La recomendación no existe.');

    await db.execute({
      sql: `
        UPDATE recommendations
        SET title = ?, description = ?, recipe = ?, commission_note = ?,
            enabled = ?, sort_order = ?, updated_at = datetime('now')
        WHERE id = ?
      `,
      args: [title, description, recipe, commissionNote, enabled, sortOrder, itemId]
    });
  } else {
    const inserted = await db.execute({
      sql: `
        INSERT INTO recommendations (title, description, recipe, commission_note, enabled, sort_order)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
      args: [title, description, recipe, commissionNote, enabled, sortOrder]
    });
    itemId = Number(inserted.lastInsertRowid);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      throw httpError(500, 'No se pudo obtener el id de la recomendación.');
    }
  }

  const statements = [
    { sql: 'DELETE FROM recommendation_links WHERE recommendation_id = ?', args: [itemId] }
  ];
  links.forEach((link, index) => {
    statements.push({
      sql: 'INSERT INTO recommendation_links (recommendation_id, label, url, kind, sort_order) VALUES (?, ?, ?, ?, ?)',
      args: [itemId, link.label, link.url, link.kind, link.sort_order || index]
    });
  });

  await db.batch(statements, 'write');
}

async function deleteItem(db, body) {
  const id = toPositiveInt(body.id);
  if (!id) throw httpError(400, 'Falta el id de la recomendación.');

  await db.batch(
    [
      { sql: 'DELETE FROM recommendation_links WHERE recommendation_id = ?', args: [id] },
      { sql: 'DELETE FROM recommendations WHERE id = ?', args: [id] }
    ],
    'write'
  );
}

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export default async function handler(req, res) {
  if (!isAdminRequest(req)) {
    sendJson(res, 401, { error: 'No autorizado' });
    return;
  }

  try {
    const db = await getDb();

    if (req.method === 'GET') {
      sendJson(res, 200, await loadBannerData(db, { includeDisabled: true }));
      return;
    }

    if (req.method === 'POST') {
      const body = await readJson(req);
      if (!body || typeof body !== 'object') {
        sendJson(res, 400, { error: 'JSON inválido' });
        return;
      }

      try {
        if (body.action === 'save_banner') await saveBanner(db, body);
        else if (body.action === 'save_item') await saveItem(db, body);
        else if (body.action === 'delete_item') await deleteItem(db, body);
        else if (body.action === 'init') {
          // getDb() ya crea las tablas si no existen.
        } else {
          sendJson(res, 400, { error: 'Acción no válida' });
          return;
        }
      } catch (error) {
        sendJson(res, error?.status || 400, { error: error.message || 'No se pudo guardar.' });
        return;
      }

      sendJson(res, 200, await loadBannerData(db, { includeDisabled: true }));
      return;
    }

    sendJson(res, 405, { error: 'Método no permitido' });
  } catch (error) {
    console.error('Error en /api/admin:', error);
    sendJson(res, error?.status || 500, {
      error: error?.status ? error.message : 'Error del servidor.'
    });
  }
}
