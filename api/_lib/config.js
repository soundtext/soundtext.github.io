'use strict';

// Semua konfigurasi backend dibaca dari environment variables (Vercel → Settings → Environment Variables).

function int(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function list(name) {
  return String(process.env[name] || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

function getConfig() {
  return {
    apiKey: process.env.ELEVENLABS_API_KEY || '',
    apiBase: (process.env.ELEVENLABS_BASE_URL || 'https://api.elevenlabs.io').replace(/\/+$/, ''),
    modelId: process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2',
    outputFormat: process.env.ELEVENLABS_OUTPUT_FORMAT || 'mp3_44100_128',
    timeoutMs: int('ELEVENLABS_TIMEOUT_MS', 25000),

    // Maksimal 5 kata per generate. MAX_WORDS hanya boleh menurunkan batas (mis. 3), tidak menaikkannya.
    maxWords: Math.min(int('MAX_WORDS', 5), 5),
    maxChars: int('MAX_CHARS', 150),

    dailyLimit: int('DAILY_LIMIT', 5),
    burstLimit: int('BURST_LIMIT_PER_MINUTE', 3),
    globalDailyLimit: int('GLOBAL_DAILY_LIMIT', 200), // 0 = tanpa batas global
    timezone: process.env.RESET_TIMEZONE || 'Asia/Jakarta',

    allowedOrigins: list('ALLOWED_ORIGINS'),

    // Cloudflare Turnstile (verifikasi bahwa request datang dari browser asli di situs Anda).
    // Aktif bila TURNSTILE_SECRET_KEY diisi. Hostname default diambil dari ALLOWED_ORIGINS.
    turnstileSecret: process.env.TURNSTILE_SECRET_KEY || '',
    turnstileHostnames: list('TURNSTILE_HOSTNAMES').length
      ? list('TURNSTILE_HOSTNAMES')
      : list('ALLOWED_ORIGINS').filter((o) => o !== '*').map((o) => { try { return new URL(o).hostname; } catch (_) { return ''; } }).filter(Boolean),
    ipSalt: process.env.IP_HASH_SALT || 'voice10-default-salt-change-me',

    redisUrl: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '',
    redisToken: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '',

    // Hanya untuk pengembangan lokal: mengembalikan audio contoh tanpa memanggil ElevenLabs.
    mock: process.env.MOCK_TTS === '1',
  };
}

module.exports = { getConfig };
