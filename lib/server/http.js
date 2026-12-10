import crypto from 'node:crypto';

export function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      return JSON.parse(req.body);
    } catch {
      return null;
    }
  }

  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
  }
  if (!raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function getProvidedAdminKey(req) {
  const headers = req.headers || {};
  const headerValue = headers['x-admin-key'] || headers['X-Admin-Key'];
  if (typeof headerValue === 'string' && headerValue.trim()) return headerValue.trim();
  if (Array.isArray(headerValue) && headerValue[0]) return String(headerValue[0]).trim();

  const auth = headers.authorization || headers.Authorization;
  if (typeof auth === 'string') {
    const match = auth.match(/^Bearer\s+(.+)$/i);
    if (match?.[1]) return match[1].trim();
  }

  const query = req.query || {};
  const queryValue = query.key || query.admin_key;
  if (typeof queryValue === 'string' && queryValue.trim()) return queryValue.trim();
  if (Array.isArray(queryValue) && queryValue[0]) return String(queryValue[0]).trim();

  return '';
}

export function isAdminRequest(req) {
  const expected = (process.env.ADMIN_KEY || '').trim();
  if (!expected) return false;
  const provided = getProvidedAdminKey(req);
  if (!provided) return false;

  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);
  if (expectedBuffer.length !== providedBuffer.length) return false;
  return crypto.timingSafeEqual(expectedBuffer, providedBuffer);
}
