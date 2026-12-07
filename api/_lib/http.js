'use strict';

const crypto = require('node:crypto');

const EXPOSED = 'X-Quota-Limit, X-Quota-Remaining, X-Quota-Reset, Retry-After';

/**
 * Pasang header CORS. Mengembalikan:
 *  - true        → origin diizinkan
 *  - 'no-origin' → request tanpa header Origin (mis. <audio src>, curl)
 *  - false       → origin tidak ada di ALLOWED_ORIGINS
 */
function applyCors(req, res, allowedOrigins) {
  const origin = (req.headers.origin || '').replace(/\/+$/, '');
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Expose-Headers', EXPOSED);
  res.setHeader('Access-Control-Max-Age', '86400');

  const open = allowedOrigins.length === 0 || allowedOrigins.includes('*');
  if (!origin) return 'no-origin';
  if (open || allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    return true;
  }
  return false;
}

function sendJson(res, status, payload, headers = {}) {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, String(v));
  res.end(body);
}

function sendError(res, status, code, message, extra = {}, headers = {}) {
  sendJson(res, status, { ok: false, error: { code, message, ...extra } }, headers);
}

/** Baca body JSON. Vercel biasanya sudah mem-parse req.body; dev server lokal tidak. */
async function readJsonBody(req, limitBytes = 4096) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
    const str = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body);
    if (str.length > limitBytes) throw Object.assign(new Error('Body too large'), { code: 'BODY_TOO_LARGE' });
    return JSON.parse(str || '{}');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limitBytes) throw Object.assign(new Error('Body too large'), { code: 'BODY_TOO_LARGE' });
    chunks.push(chunk);
  }
  const str = Buffer.concat(chunks).toString('utf8');
  return JSON.parse(str || '{}');
}

function getClientIp(req) {
  const h = req.headers;
  const candidates = [
    h['x-vercel-forwarded-for'],
    h['x-real-ip'],
    h['x-forwarded-for'],
  ];
  for (const c of candidates) {
    if (c) return String(c).split(',')[0].trim();
  }
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

/** IP tidak pernah disimpan mentah: hanya hash bergaram. */
function hashIp(ip, salt) {
  return crypto.createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32);
}

function getQuery(req) {
  if (req.query && typeof req.query === 'object') return req.query;
  const url = new URL(req.url || '/', 'http://localhost');
  return Object.fromEntries(url.searchParams.entries());
}

module.exports = { applyCors, sendJson, sendError, readJsonBody, getClientIp, hashIp, getQuery };
