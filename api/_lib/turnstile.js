'use strict';

/*
 * Verifikasi token Cloudflare Turnstile di server (Siteverify).
 * Token hanya bisa dibuat oleh widget yang berjalan di hostname yang Anda daftarkan,
 * berlaku 5 menit, dan hanya bisa dipakai sekali.
 */

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const EXPECTED_ACTION = 'generate';
const isDummySecret = (s) => /^[123]x0{30,}A[AB]$/.test(s);

async function verifyTurnstile(cfg, token, ip) {
  if (!cfg.turnstileSecret) return { ok: true, skipped: true };
  if (typeof token !== 'string' || !token || token.length > 2048) {
    return { ok: false, code: 'BOT_CHECK_FAILED', reason: 'missing-token' };
  }

  const body = new URLSearchParams({ secret: cfg.turnstileSecret, response: token });
  if (ip && ip !== 'unknown') body.set('remoteip', ip);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  let data;
  try {
    const res = await fetch(VERIFY_URL, { method: 'POST', body, signal: ctrl.signal });
    if (!res.ok) throw new Error(`siteverify HTTP ${res.status}`);
    data = await res.json();
  } catch (err) {
    return { ok: false, code: 'BOT_CHECK_UNAVAILABLE', reason: err.message };
  } finally {
    clearTimeout(timer);
  }

  if (!data || data.success !== true) {
    return { ok: false, code: 'BOT_CHECK_FAILED', reason: (data && data['error-codes'] || []).join(',') || 'not-success' };
  }
  // Kunci uji Cloudflare tidak mengembalikan hostname/action asli: lewati pengecekan konteks.
  if (!isDummySecret(cfg.turnstileSecret)) {
    if (cfg.turnstileHostnames.length && !cfg.turnstileHostnames.includes(data.hostname)) {
      return { ok: false, code: 'BOT_CHECK_FAILED', reason: `hostname ${data.hostname}` };
    }
    if (data.action && data.action !== EXPECTED_ACTION) {
      return { ok: false, code: 'BOT_CHECK_FAILED', reason: `action ${data.action}` };
    }
  }
  return { ok: true };
}

module.exports = { verifyTurnstile, isDummySecret, VERIFY_URL };
