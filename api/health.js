'use strict';

/* GET /api/health → status konfigurasi (tanpa membocorkan rahasia). */

const { getConfig } = require('./_lib/config');
const { catalog } = require('./_lib/catalog');
const { applyCors, sendJson } = require('./_lib/http');
const { storeKind } = require('./_lib/ratelimit');
const { isDummySecret } = require('./_lib/turnstile');

module.exports = async function handler(req, res) {
  const cfg = getConfig();
  applyCors(req, res, cfg.allowedOrigins);
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }
  const warnings = [];
  if (!cfg.apiKey && !cfg.mock) warnings.push('ELEVENLABS_API_KEY belum diisi.');
  if (storeKind(cfg) === 'memory') warnings.push('Rate limit memakai memori (tidak andal di serverless). Hubungkan Upstash Redis.');
  if (!cfg.allowedOrigins.length) warnings.push('ALLOWED_ORIGINS kosong: semua domain boleh memanggil API.');
  if (cfg.ipSalt === 'voice10-default-salt-change-me') warnings.push('IP_HASH_SALT masih nilai bawaan.');
  if (!cfg.turnstileSecret) warnings.push('Turnstile belum aktif: API bisa dipanggil script di luar situs Anda (masih dibatasi rate limit).');
  else if (isDummySecret(cfg.turnstileSecret)) warnings.push('TURNSTILE_SECRET_KEY memakai kunci uji Cloudflare: semua token diterima. Jangan dipakai di produksi.');
  else if (!cfg.turnstileHostnames.length) warnings.push('Hostname Turnstile kosong: isi ALLOWED_ORIGINS atau TURNSTILE_HOSTNAMES.');

  return sendJson(res, 200, {
    ok: true,
    service: 'voice10-api',
    configured: Boolean(cfg.apiKey) || cfg.mock,
    mock: cfg.mock,
    model: cfg.modelId,
    rateLimitStore: storeKind(cfg),
    botCheck: cfg.turnstileSecret ? 'turnstile' : 'off',
    originLock: cfg.allowedOrigins.length > 0 && !cfg.allowedOrigins.includes('*'),
    dailyLimit: cfg.dailyLimit,
    maxWords: cfg.maxWords,
    voices: catalog.voices.length,
    warnings,
  });
};
