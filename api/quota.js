'use strict';

/* GET /api/quota → { ok, limit, used, remaining, resetAt, timezone } untuk IP pemanggil. */

const { getConfig } = require('./_lib/config');
const { applyCors, sendJson, sendError, getClientIp, hashIp } = require('./_lib/http');
const { peek } = require('./_lib/ratelimit');

module.exports = async function handler(req, res) {
  const cfg = getConfig();
  applyCors(req, res, cfg.allowedOrigins);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }
  if (req.method !== 'GET') return sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Use the GET method.');

  try {
    const q = await peek(cfg, hashIp(getClientIp(req), cfg.ipSalt));
    return sendJson(res, 200, { ok: true, ...q, timezone: cfg.timezone, maxWords: cfg.maxWords, maxChars: cfg.maxChars });
  } catch (err) {
    console.error('[voice10] quota error:', err.message);
    return sendError(res, 503, 'RATE_LIMIT_UNAVAILABLE', 'Your quota cannot be checked right now.');
  }
};
