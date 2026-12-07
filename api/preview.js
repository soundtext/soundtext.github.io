'use strict';

/*
 * GET /api/preview?voice=<id karakter>
 * Mengalihkan (302) ke audio contoh resmi ElevenLabs untuk voiceId karakter tsb.
 * Tidak memakai kuota generate dan tidak memakai kredit karakter ElevenLabs.
 * Hasil di-cache CDN Vercel selama 1 hari.
 *
 * Tip: untuk preview yang benar-benar sesuai setelan tiap karakter, jalankan
 * `npm run previews` sekali — file MP3 statis akan dipakai frontend lebih dulu.
 */

const { getConfig } = require('./_lib/config');
const { findCharacter } = require('./_lib/catalog');
const { applyCors, sendError, getQuery } = require('./_lib/http');
const { getPreviewUrl } = require('./_lib/elevenlabs');
const mockAudio = require('./_lib/mock-audio');

module.exports = async function handler(req, res) {
  const cfg = getConfig();
  applyCors(req, res, cfg.allowedOrigins);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Use the GET method.');
  }

  const character = findCharacter(getQuery(req).voice);
  if (!character) return sendError(res, 404, 'INVALID_VOICE', 'Unknown voice.');

  if (cfg.mock) {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    return res.end(req.method === 'HEAD' ? undefined : mockAudio);
  }
  if (!cfg.apiKey) return sendError(res, 503, 'NOT_CONFIGURED', 'Server is not configured.');

  try {
    const url = await getPreviewUrl(cfg, character);
    if (!url) return sendError(res, 404, 'PREVIEW_UNAVAILABLE', 'No preview is available for this voice yet.');
    res.statusCode = 302;
    res.setHeader('Location', url);
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800');
    return res.end();
  } catch (err) {
    console.error('[voice10] preview error:', err.message);
    return sendError(res, 502, 'PREVIEW_UNAVAILABLE', 'The preview could not be loaded right now.');
  }
};
