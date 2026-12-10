import { getDb } from '../lib/server/turso.js';
import { sendJson } from '../lib/server/http.js';
import { loadBannerData } from '../lib/server/queries.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Método no permitido' });
    return;
  }

  try {
    const db = await getDb();
    sendJson(res, 200, await loadBannerData(db));
  } catch (error) {
    console.error('Error en /api/banner:', error);
    sendJson(res, error?.status || 500, {
      error: error?.status ? error.message : 'No se pudo cargar la configuración.'
    });
  }
}
