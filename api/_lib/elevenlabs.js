'use strict';

const { voiceSettings } = require('./catalog');

class UpstreamError extends Error {
  constructor(status, detail, code) {
    super(`ElevenLabs ${status}: ${detail || ''}`.trim());
    this.status = status;
    this.detail = detail;
    this.code = code;
  }
}

async function withTimeout(ms, fn) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fn(ctrl.signal);
  } catch (err) {
    if (err && err.name === 'AbortError') throw new UpstreamError(504, 'timeout', 'TIMEOUT');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function readDetail(res) {
  try {
    const data = await res.json();
    const d = data && data.detail;
    if (!d) return '';
    if (typeof d === 'string') return d;
    return d.status || d.message || JSON.stringify(d).slice(0, 300);
  } catch (_) {
    return '';
  }
}

/** Ubah teks jadi MP3 (Buffer). */
async function synthesize(cfg, character, text) {
  const url = `${cfg.apiBase}/v1/text-to-speech/${encodeURIComponent(character.voiceId)}`
    + `?output_format=${encodeURIComponent(cfg.outputFormat)}`;
  return withTimeout(cfg.timeoutMs, async (signal) => {
    const res = await fetch(url, {
      method: 'POST',
      signal,
      headers: {
        'xi-api-key': cfg.apiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text,
        model_id: cfg.modelId,
        voice_settings: voiceSettings(character),
      }),
    });
    if (!res.ok) throw new UpstreamError(res.status, await readDetail(res));
    const buf = Buffer.from(await res.arrayBuffer());
    if (!buf.length) throw new UpstreamError(502, 'empty audio');
    return buf;
  });
}

/*
 * Cari URL audio contoh (preview_url) untuk sebuah voiceId.
 * 1) /v1/voices/{id}        → suara di "My Voices" / default
 * 2) /v1/shared-voices      → suara Voice Library (termasuk suara Infinity)
 * Hasil disimpan di memori + di-cache CDN oleh /api/preview.
 */
const previewCache = new Map();

async function getPreviewUrl(cfg, character) {
  const key = character.voiceId;
  const hit = previewCache.get(key);
  if (hit && hit.exp > Date.now()) return hit.url;

  const headers = { 'xi-api-key': cfg.apiKey, Accept: 'application/json' };
  let url = null;

  await withTimeout(8000, async (signal) => {
    const r1 = await fetch(`${cfg.apiBase}/v1/voices/${encodeURIComponent(key)}`, { headers, signal });
    if (r1.ok) {
      const v = await r1.json();
      url = v.preview_url || null;
    }
  });

  if (!url) {
    await withTimeout(8000, async (signal) => {
      const q = new URLSearchParams({ search: character.voiceName || '', page_size: '50' });
      const r2 = await fetch(`${cfg.apiBase}/v1/shared-voices?${q}`, { headers, signal });
      if (r2.ok) {
        const data = await r2.json();
        const match = (data.voices || []).find((v) => v.voice_id === key);
        url = (match && match.preview_url) || null;
      }
    });
  }

  if (url) previewCache.set(key, { url, exp: Date.now() + 6 * 3600 * 1000 });
  return url;
}

/** Terjemahkan error ElevenLabs menjadi respons yang aman untuk browser. */
function mapUpstreamError(err) {
  if (!(err instanceof UpstreamError)) {
    return { status: 502, code: 'UPSTREAM_ERROR', message: 'Could not reach the voice service. Please try again.' };
  }
  if (err.code === 'TIMEOUT') {
    return { status: 504, code: 'TIMEOUT', message: 'The voice service took too long. Please try again.' };
  }
  switch (err.status) {
    case 401:
    case 403:
      return { status: 503, code: 'NOT_CONFIGURED', message: 'The server is not connected to ElevenLabs correctly.' };
    case 404:
      return { status: 502, code: 'VOICE_UNAVAILABLE', message: 'This voice is not available right now. Pick another one.' };
    case 422:
    case 400:
      return { status: 400, code: 'UPSTREAM_REJECTED', message: 'This text could not be processed. Change it and try again.' };
    case 429:
      return { status: 503, code: 'UPSTREAM_BUSY', message: 'The voice service is busy. Please try again in a moment.' };
    default:
      return { status: 502, code: 'UPSTREAM_ERROR', message: 'The voice service could not process the request. Please try again.' };
  }
}

module.exports = { synthesize, getPreviewUrl, mapUpstreamError, UpstreamError };
