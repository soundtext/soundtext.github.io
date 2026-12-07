'use strict';

/*
 * POST /api/generate
 * Body: { "voice": "<id karakter>", "text": "maksimal 5 kata", "turnstileToken": "<token, bila Turnstile aktif>" }
 * Sukses: audio/mpeg (MP3) + header X-Quota-Limit / X-Quota-Remaining / X-Quota-Reset
 * Gagal : JSON { ok:false, error:{ code, message } }
 */

const { getConfig } = require('./_lib/config');
const { findCharacter, isWhitelistedVoiceId } = require('./_lib/catalog');
const { validateText } = require('./_lib/text');
const { applyCors, sendError, readJsonBody, getClientIp, hashIp } = require('./_lib/http');
const { consume } = require('./_lib/ratelimit');
const { synthesize, mapUpstreamError } = require('./_lib/elevenlabs');
const { verifyTurnstile } = require('./_lib/turnstile');
const mockAudio = require('./_lib/mock-audio');

function quotaHeaders(rl) {
  const h = { 'X-Quota-Limit': rl.limit, 'X-Quota-Reset': rl.resetAt };
  if (rl.remaining !== null && rl.remaining !== undefined) h['X-Quota-Remaining'] = rl.remaining;
  return h;
}

module.exports = async function handler(req, res) {
  const cfg = getConfig();
  const cors = applyCors(req, res, cfg.allowedOrigins);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Use the POST method.');
  }

  // Jika ALLOWED_ORIGINS diisi, hanya situs Anda yang boleh memanggil generate.
  const restricted = cfg.allowedOrigins.length > 0 && !cfg.allowedOrigins.includes('*');
  if (cors === false || (restricted && cors === 'no-origin')) {
    return sendError(res, 403, 'ORIGIN_NOT_ALLOWED', 'This domain is not allowed to use the Voice10 API.');
  }

  if (!cfg.apiKey && !cfg.mock) {
    return sendError(res, 503, 'NOT_CONFIGURED', 'Server is not configured: ELEVENLABS_API_KEY is missing.');
  }

  // Hanya JSON (memaksa preflight CORS untuk request lintas situs dari browser).
  if (!String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) {
    return sendError(res, 415, 'BAD_REQUEST', 'Content-Type must be application/json.');
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (_) {
    return sendError(res, 400, 'BAD_REQUEST', 'Invalid request format.');
  }
  if (!body || typeof body !== 'object') {
    return sendError(res, 400, 'BAD_REQUEST', 'Invalid request format.');
  }

  // Whitelist: karakter harus ada di katalog dan voiceId-nya terdaftar.
  const character = findCharacter(body.voice);
  if (!character || !isWhitelistedVoiceId(character.voiceId)) {
    return sendError(res, 400, 'INVALID_VOICE', 'Unknown voice. Pick a voice from the catalog.');
  }

  const check = validateText(body.text, cfg);
  if (!check.ok) {
    return sendError(res, 400, check.code, check.message, check.words ? { words: check.words, maxWords: cfg.maxWords } : {});
  }

  const ip = getClientIp(req);

  // Bukti bahwa request berasal dari widget di situs Anda (bukan script/curl).
  const human = await verifyTurnstile(cfg, body.turnstileToken, ip);
  if (!human.ok) {
    if (human.code === 'BOT_CHECK_UNAVAILABLE') {
      console.error('[voice10] turnstile unavailable:', human.reason);
      return sendError(res, 503, human.code, 'The security check is unavailable. Please try again in a moment.');
    }
    return sendError(res, 403, human.code, 'The security check failed. Reload the page and try again.');
  }

  const ipHash = hashIp(ip, cfg.ipSalt);
  let rl;
  try {
    rl = await consume(cfg, ipHash);
  } catch (err) {
    console.error('[voice10] rate limit store error:', err.message);
    return sendError(res, 503, 'RATE_LIMIT_UNAVAILABLE', 'Your quota cannot be checked right now. Please try again in a moment.');
  }

  if (!rl.ok) {
    const messages = {
      RATE_LIMIT_BURST: 'Too fast. Wait a moment and try again.',
      RATE_LIMIT_DAILY: `You have used all ${cfg.dailyLimit} generations for today.`,
      GLOBAL_LIMIT: 'The site has reached its daily capacity. Please try again tomorrow.',
    };
    return sendError(
      res, 429, rl.code, messages[rl.code],
      { resetAt: rl.resetAt, retryAfter: rl.retryAfter },
      { ...quotaHeaders(rl), 'Retry-After': rl.retryAfter },
    );
  }

  let audio;
  try {
    audio = cfg.mock ? mockAudio : await synthesize(cfg, character, check.text);
  } catch (err) {
    await rl.refund();
    const mapped = mapUpstreamError(err);
    console.error('[voice10] ElevenLabs error:', err.status || '', err.detail || err.message);
    return sendError(res, mapped.status, mapped.code, mapped.message, {}, quotaHeaders({ ...rl, remaining: rl.remaining + 1 }));
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', 'audio/mpeg');
  res.setHeader('Content-Length', String(audio.length));
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Disposition', `inline; filename="voice10-${character.id}.mp3"`);
  for (const [k, v] of Object.entries(quotaHeaders(rl))) res.setHeader(k, String(v));
  return res.end(audio);
};
