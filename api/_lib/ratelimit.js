'use strict';

/*
 * Rate limiting per IP (di-hash) + batas global harian.
 *
 * Penyimpanan:
 *  - Upstash Redis (REST) jika UPSTASH_REDIS_REST_URL/TOKEN (atau KV_REST_API_URL/TOKEN) diisi.
 *    Ini WAJIB untuk produksi: fungsi serverless tidak berbagi memori.
 *  - Memori proses sebagai cadangan (hanya cocok untuk uji lokal).
 */

// ---------- waktu ----------
function zonedParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t).value;
  return { y: get('year'), m: get('month'), d: get('day'), h: +get('hour'), mi: +get('minute'), s: +get('second') };
}

function dayWindow(timeZone, now = new Date()) {
  const p = zonedParts(now, timeZone);
  const elapsed = p.h * 3600 + p.mi * 60 + p.s;
  const secondsLeft = Math.max(1, 86400 - elapsed);
  return {
    dayKey: `${p.y}-${p.m}-${p.d}`,
    secondsLeft,
    resetAt: new Date(now.getTime() + secondsLeft * 1000).toISOString(),
  };
}

// ---------- stores ----------
function memoryStore() {
  const map = new Map();
  const live = (k) => {
    const e = map.get(k);
    if (!e) return null;
    if (e.exp <= Date.now()) { map.delete(k); return null; }
    return e;
  };
  return {
    kind: 'memory',
    async incr(key, ttlSec) {
      const e = live(key);
      if (e) { e.v += 1; return e.v; }
      map.set(key, { v: 1, exp: Date.now() + ttlSec * 1000 });
      if (map.size > 5000) for (const k of map.keys()) live(k);
      return 1;
    },
    async decr(key) {
      const e = live(key);
      if (e && e.v > 0) e.v -= 1;
    },
    async get(key) {
      const e = live(key);
      return e ? e.v : 0;
    },
  };
}

function upstashStore(url, token) {
  async function pipeline(commands) {
    const res = await fetch(`${url.replace(/\/+$/, '')}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(commands),
    });
    if (!res.ok) throw new Error(`Upstash HTTP ${res.status}`);
    const data = await res.json();
    const err = data.find((r) => r && r.error);
    if (err) throw new Error(`Upstash: ${err.error}`);
    return data.map((r) => r.result);
  }
  return {
    kind: 'upstash',
    async incr(key, ttlSec) {
      const [, value] = await pipeline([
        ['SET', key, '0', 'EX', String(ttlSec), 'NX'],
        ['INCR', key],
      ]);
      return Number(value);
    },
    async decr(key) {
      await pipeline([['DECR', key]]);
    },
    async get(key) {
      const [value] = await pipeline([['GET', key]]);
      return Number(value || 0);
    },
  };
}

let cachedStore = null;
let cachedFor = '';
function getStore(cfg) {
  const sig = cfg.redisUrl && cfg.redisToken ? `u:${cfg.redisUrl}` : 'memory';
  if (!cachedStore || cachedFor !== sig) {
    cachedStore = sig === 'memory' ? memoryStore() : upstashStore(cfg.redisUrl, cfg.redisToken);
    cachedFor = sig;
  }
  return cachedStore;
}

// ---------- API ----------
function keysFor(cfg, ipHash, now = new Date()) {
  const win = dayWindow(cfg.timezone, now);
  const minute = Math.floor(now.getTime() / 60000);
  return {
    win,
    day: `v10:d:${win.dayKey}:${ipHash}`,
    burst: `v10:m:${minute}:${ipHash}`,
    global: `v10:g:${win.dayKey}`,
    burstRetry: 60 - now.getUTCSeconds(),
  };
}

/** Pakai satu jatah. Mengembalikan { ok, code?, remaining, resetAt, retryAfter?, refund() }. */
async function consume(cfg, ipHash) {
  const store = getStore(cfg);
  const k = keysFor(cfg, ipHash);
  const ttl = k.win.secondsLeft + 120;
  const base = { limit: cfg.dailyLimit, resetAt: k.win.resetAt };

  if (cfg.burstLimit > 0) {
    const b = await store.incr(k.burst, 90);
    if (b > cfg.burstLimit) {
      return { ...base, ok: false, code: 'RATE_LIMIT_BURST', remaining: null, retryAfter: k.burstRetry };
    }
  }

  const used = await store.incr(k.day, ttl);
  if (used > cfg.dailyLimit) {
    await store.decr(k.day);
    return { ...base, ok: false, code: 'RATE_LIMIT_DAILY', remaining: 0, retryAfter: k.win.secondsLeft };
  }

  if (cfg.globalDailyLimit > 0) {
    const g = await store.incr(k.global, ttl);
    if (g > cfg.globalDailyLimit) {
      await store.decr(k.global);
      await store.decr(k.day);
      return { ...base, ok: false, code: 'GLOBAL_LIMIT', remaining: Math.max(0, cfg.dailyLimit - used + 1), retryAfter: k.win.secondsLeft };
    }
  }

  return {
    ...base,
    ok: true,
    remaining: Math.max(0, cfg.dailyLimit - used),
    // Kembalikan jatah bila ElevenLabs gagal, supaya pengguna tidak dirugikan.
    async refund() {
      try {
        await store.decr(k.day);
        if (cfg.globalDailyLimit > 0) await store.decr(k.global);
      } catch (_) { /* abaikan */ }
    },
  };
}

async function peek(cfg, ipHash) {
  const store = getStore(cfg);
  const k = keysFor(cfg, ipHash);
  const used = Math.min(cfg.dailyLimit, await store.get(k.day));
  return { limit: cfg.dailyLimit, used, remaining: Math.max(0, cfg.dailyLimit - used), resetAt: k.win.resetAt };
}

function storeKind(cfg) {
  return cfg.redisUrl && cfg.redisToken ? 'upstash' : 'memory';
}

module.exports = { consume, peek, storeKind, dayWindow, _memoryStore: memoryStore };
