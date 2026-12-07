// Tes backend tanpa jaringan: fetch ElevenLabs/Upstash di-mock.  Jalankan: npm test
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const generate = require('../api/generate.js');
const quota = require('../api/quota.js');
const preview = require('../api/preview.js');
const catalog = require('../data/voices.json');

const realFetch = globalThis.fetch;
let ipCounter = 0;

function mockReq({ method = 'POST', body, headers = {}, url = '/api/generate', ip } = {}) {
  const raw = body === undefined ? '' : (typeof body === 'string' ? body : JSON.stringify(body));
  const req = Readable.from(raw ? [Buffer.from(raw)] : []);
  req.method = method;
  req.url = url;
  req.headers = { 'x-forwarded-for': ip || `10.0.0.${++ipCounter}`, 'content-type': 'application/json', ...headers };
  return req;
}

function mockRes() {
  const res = { statusCode: 200, headers: {}, body: null };
  res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
  res.end = (b) => { res.body = b; res.ended = true; };
  res.json = () => JSON.parse(res.body);
  return res;
}

async function call(handler, opts) {
  const res = mockRes();
  await handler(mockReq(opts), res);
  return res;
}

function resetEnv(extra = {}) {
  for (const k of ['ELEVENLABS_API_KEY', 'MOCK_TTS', 'ALLOWED_ORIGINS', 'DAILY_LIMIT', 'BURST_LIMIT_PER_MINUTE',
    'GLOBAL_DAILY_LIMIT', 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'KV_REST_API_URL', 'KV_REST_API_TOKEN',
    'TURNSTILE_SECRET_KEY', 'TURNSTILE_HOSTNAMES', 'MAX_WORDS', 'MAX_CHARS']) delete process.env[k];
  Object.assign(process.env, { ELEVENLABS_API_KEY: 'test-key', BURST_LIMIT_PER_MINUTE: '100', ...extra });
}

function mockElevenLabs({ status = 200 } = {}) {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    if (status !== 200) return new Response(JSON.stringify({ detail: { status: 'error' } }), { status });
    return new Response(Buffer.from('ID3fakeaudio'), { status: 200, headers: { 'Content-Type': 'audio/mpeg' } });
  };
  return calls;
}

const voice = catalog.voices[0];

beforeEach(() => { globalThis.fetch = realFetch; resetEnv(); });

test('OPTIONS preflight → 204 dengan header CORS', async () => {
  const res = await call(generate, { method: 'OPTIONS', headers: { origin: 'https://a.github.io' } });
  assert.equal(res.statusCode, 204);
  assert.equal(res.headers['access-control-allow-origin'], 'https://a.github.io');
  assert.match(res.headers['access-control-expose-headers'], /X-Quota-Remaining/);
});

test('GET ke /api/generate → 405', async () => {
  const res = await call(generate, { method: 'GET' });
  assert.equal(res.statusCode, 405);
});

test('tanpa API key → 503 NOT_CONFIGURED', async () => {
  delete process.env.ELEVENLABS_API_KEY;
  const res = await call(generate, { body: { voice: voice.id, text: 'halo' } });
  assert.equal(res.statusCode, 503);
  assert.equal(res.json().error.code, 'NOT_CONFIGURED');
});

test('origin di luar ALLOWED_ORIGINS → 403', async () => {
  resetEnv({ ALLOWED_ORIGINS: 'https://saya.github.io' });
  const bad = await call(generate, { body: { voice: voice.id, text: 'halo' }, headers: { origin: 'https://jahat.com' } });
  assert.equal(bad.statusCode, 403);
  const none = await call(generate, { body: { voice: voice.id, text: 'halo' } });
  assert.equal(none.statusCode, 403, 'tanpa Origin juga ditolak bila whitelist aktif');
});

test('voice di luar katalog → 400 INVALID_VOICE', async () => {
  const res = await call(generate, { body: { voice: 'tidak-ada', text: 'halo' } });
  assert.equal(res.statusCode, 400);
  assert.equal(res.json().error.code, 'INVALID_VOICE');
});

test('6 kata → 400 TOO_MANY_WORDS; 5 kata → 200; 1 kata panjang → TOO_MANY_CHARS', async () => {
  const many = await call(generate, { body: { voice: voice.id, text: 'a b c d e f' } });
  assert.equal(many.statusCode, 400);
  assert.equal(many.json().error.code, 'TOO_MANY_WORDS');
  assert.equal(many.json().error.maxWords, 5);
  mockElevenLabs();
  const five = await call(generate, { body: { voice: voice.id, text: 'a b c d e' } });
  assert.equal(five.statusCode, 200);
  const long = await call(generate, { body: { voice: voice.id, text: 'x'.repeat(151) } });
  assert.equal(long.json().error.code, 'TOO_MANY_CHARS');
});

test('batas 5 kata tidak bisa dinaikkan lewat MAX_WORDS (hanya diturunkan)', async () => {
  resetEnv({ MAX_WORDS: '10' });
  const up = await call(generate, { body: { voice: voice.id, text: 'a b c d e f' } });
  assert.equal(up.json().error.code, 'TOO_MANY_WORDS');
  resetEnv({ MAX_WORDS: '2' });
  const down = await call(generate, { body: { voice: voice.id, text: 'a b c' } });
  assert.equal(down.json().error.code, 'TOO_MANY_WORDS');
  assert.equal(down.json().error.maxWords, 2);
});

test('JSON rusak → 400 BAD_REQUEST', async () => {
  const res = await call(generate, { body: '{oops' });
  assert.equal(res.json().error.code, 'BAD_REQUEST');
});

test('sukses → MP3, voiceId & settings diambil dari katalog (bukan dari browser)', async () => {
  const calls = mockElevenLabs();
  const res = await call(generate, { body: { voice: voice.id, voiceId: 'HACKED', text: '  Halo   dunia  ' } });
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['content-type'], 'audio/mpeg');
  assert.equal(res.headers['x-quota-remaining'], '4');
  assert.equal(calls.length, 1);
  assert.ok(calls[0].url.includes(`/v1/text-to-speech/${voice.voiceId}?output_format=mp3_44100_128`));
  assert.equal(calls[0].init.headers['xi-api-key'], 'test-key');
  const sent = JSON.parse(calls[0].init.body);
  assert.equal(sent.text, 'Halo dunia');
  assert.equal(sent.model_id, 'eleven_multilingual_v2');
  assert.equal(sent.voice_settings.stability, voice.settings.stability);
});

test('batas harian per IP → 429 RATE_LIMIT_DAILY', async () => {
  resetEnv({ DAILY_LIMIT: '2' });
  mockElevenLabs();
  const ip = '192.0.2.50';
  assert.equal((await call(generate, { ip, body: { voice: voice.id, text: 'satu' } })).statusCode, 200);
  assert.equal((await call(generate, { ip, body: { voice: voice.id, text: 'dua' } })).statusCode, 200);
  const third = await call(generate, { ip, body: { voice: voice.id, text: 'tiga' } });
  assert.equal(third.statusCode, 429);
  assert.equal(third.json().error.code, 'RATE_LIMIT_DAILY');
  assert.ok(Number(third.headers['retry-after']) > 0);
  const other = await call(generate, { body: { voice: voice.id, text: 'IP lain' } });
  assert.equal(other.statusCode, 200, 'IP lain tidak terpengaruh');
});

test('burst per menit → 429 RATE_LIMIT_BURST', async () => {
  resetEnv({ BURST_LIMIT_PER_MINUTE: '1' });
  mockElevenLabs();
  const ip = '192.0.2.60';
  assert.equal((await call(generate, { ip, body: { voice: voice.id, text: 'satu' } })).statusCode, 200);
  const second = await call(generate, { ip, body: { voice: voice.id, text: 'dua' } });
  assert.equal(second.json().error.code, 'RATE_LIMIT_BURST');
});

test('batas global harian → 429 GLOBAL_LIMIT', async () => {
  resetEnv({ GLOBAL_DAILY_LIMIT: '1' });
  mockElevenLabs();
  // Kunci global dibagi semua IP; hitungan dari tes lain di hari yang sama ikut terhitung.
  let res;
  for (let i = 0; i < 3; i++) res = await call(generate, { body: { voice: voice.id, text: `global ${i}` } });
  assert.equal(res.json().error.code, 'GLOBAL_LIMIT');
});

test('ElevenLabs gagal → kuota dikembalikan (refund) dan error dipetakan', async () => {
  mockElevenLabs({ status: 500 });
  const ip = '192.0.2.70';
  const res = await call(generate, { ip, body: { voice: voice.id, text: 'halo' } });
  assert.equal(res.statusCode, 502);
  assert.equal(res.json().error.code, 'UPSTREAM_ERROR');
  globalThis.fetch = realFetch;
  const q = await call(quota, { method: 'GET', url: '/api/quota', ip });
  assert.equal(q.json().remaining, 5);
});

test('ElevenLabs 401 → 503 NOT_CONFIGURED (detail key tidak bocor)', async () => {
  mockElevenLabs({ status: 401 });
  const res = await call(generate, { body: { voice: voice.id, text: 'halo' } });
  assert.equal(res.statusCode, 503);
  assert.doesNotMatch(res.body, /test-key/);
});

test('Upstash dipakai bila dikonfigurasi (format perintah pipeline)', async () => {
  resetEnv({ UPSTASH_REDIS_REST_URL: 'https://redis.example', UPSTASH_REDIS_REST_TOKEN: 'tok' });
  const store = new Map();
  const seen = [];
  globalThis.fetch = async (url, init = {}) => {
    url = String(url);
    if (url.startsWith('https://redis.example/pipeline')) {
      const cmds = JSON.parse(init.body);
      seen.push(...cmds.map((c) => c[0]));
      assert.equal(init.headers.Authorization, 'Bearer tok');
      const out = cmds.map(([cmd, key]) => {
        if (cmd === 'SET') { if (!store.has(key)) store.set(key, 0); return { result: 'OK' }; }
        if (cmd === 'INCR') { store.set(key, (store.get(key) || 0) + 1); return { result: store.get(key) }; }
        if (cmd === 'DECR') { store.set(key, (store.get(key) || 0) - 1); return { result: store.get(key) }; }
        if (cmd === 'GET') return { result: store.has(key) ? String(store.get(key)) : null };
        return { error: 'unknown' };
      });
      return new Response(JSON.stringify(out), { status: 200 });
    }
    return new Response(Buffer.from('ID3'), { status: 200, headers: { 'Content-Type': 'audio/mpeg' } });
  };
  const res = await call(generate, { ip: '192.0.2.80', body: { voice: voice.id, text: 'halo' } });
  assert.equal(res.statusCode, 200);
  assert.ok(seen.includes('SET') && seen.includes('INCR'));
  const q = await call(quota, { method: 'GET', url: '/api/quota', ip: '192.0.2.80' });
  assert.equal(q.json().remaining, 4);
});

test('preview: karakter tidak dikenal → 404; mock → audio', async () => {
  const bad = await call(preview, { method: 'GET', url: '/api/preview?voice=nope' });
  assert.equal(bad.statusCode, 404);
  resetEnv({ MOCK_TTS: '1' });
  delete process.env.ELEVENLABS_API_KEY;
  const ok = await call(preview, { method: 'GET', url: `/api/preview?voice=${voice.id}` });
  assert.equal(ok.statusCode, 200);
  assert.equal(ok.headers['content-type'], 'audio/mpeg');
});

test('preview: redirect ke preview_url dari ElevenLabs', async () => {
  globalThis.fetch = async (url) => {
    if (String(url).includes('/v1/voices/')) return new Response(JSON.stringify({ preview_url: 'https://cdn.example/p.mp3' }), { status: 200 });
    return new Response('{}', { status: 404 });
  };
  const res = await call(preview, { method: 'GET', url: `/api/preview?voice=${catalog.voices[1].id}` });
  assert.equal(res.statusCode, 302);
  assert.equal(res.headers.location, 'https://cdn.example/p.mp3');
  assert.match(res.headers['cache-control'], /s-maxage/);
});

test('preview: suara Voice Library dicari di shared-voices dengan nama suaranya', async () => {
  const v = catalog.voices.find((x) => x.id === 'sawyer-narrator');
  const urls = [];
  globalThis.fetch = async (url) => {
    url = String(url);
    urls.push(url);
    if (url.includes('/v1/voices/')) return new Response('{"detail":{"status":"voice_not_found"}}', { status: 404 });
    if (url.includes('/v1/shared-voices')) {
      const search = new URL(url).searchParams.get('search');
      const voices = search === v.voiceName ? [{ voice_id: v.voiceId, preview_url: 'https://cdn.example/sawyer.mp3' }] : [];
      return new Response(JSON.stringify({ voices }), { status: 200 });
    }
    return new Response('{}', { status: 404 });
  };
  const res = await call(preview, { method: 'GET', url: `/api/preview?voice=${v.id}` });
  assert.equal(res.statusCode, 302);
  assert.equal(res.headers.location, 'https://cdn.example/sawyer.mp3');
  assert.ok(urls.some((u) => u.includes('/v1/shared-voices') && new URL(u).searchParams.get('search') === v.voiceName));
});

test('Content-Type bukan JSON → 415', async () => {
  const res = await call(generate, { body: { voice: voice.id, text: 'halo' }, headers: { 'content-type': 'text/plain' } });
  assert.equal(res.statusCode, 415);
});

// ---------- Cloudflare Turnstile ----------
function mockTurnstileAndTts(verifyResult) {
  const calls = { verify: [], tts: 0 };
  globalThis.fetch = async (url, init = {}) => {
    url = String(url);
    if (url.startsWith('https://challenges.cloudflare.com/turnstile/v0/siteverify')) {
      calls.verify.push(Object.fromEntries(new URLSearchParams(String(init.body))));
      if (verifyResult === 'down') throw new TypeError('fetch failed');
      return new Response(JSON.stringify(verifyResult), { status: 200 });
    }
    calls.tts++;
    return new Response(Buffer.from('ID3'), { status: 200, headers: { 'Content-Type': 'audio/mpeg' } });
  };
  return calls;
}
const TS_ENV = { TURNSTILE_SECRET_KEY: '0x4AAAAAAAreal-secret', ALLOWED_ORIGINS: 'https://saya.github.io' };
const ORIGIN = { origin: 'https://saya.github.io' };

test('Turnstile aktif: tanpa token → 403, ElevenLabs tidak dipanggil', async () => {
  resetEnv(TS_ENV);
  const calls = mockTurnstileAndTts({ success: true, hostname: 'saya.github.io', action: 'generate' });
  const res = await call(generate, { headers: ORIGIN, body: { voice: voice.id, text: 'halo' } });
  assert.equal(res.statusCode, 403);
  assert.equal(res.json().error.code, 'BOT_CHECK_FAILED');
  assert.equal(calls.tts, 0);
});

test('Turnstile aktif: token valid dari hostname benar → 200, secret & IP dikirim ke Siteverify', async () => {
  resetEnv(TS_ENV);
  const calls = mockTurnstileAndTts({ success: true, hostname: 'saya.github.io', action: 'generate' });
  const res = await call(generate, { ip: '198.51.100.7', headers: ORIGIN, body: { voice: voice.id, text: 'halo', turnstileToken: 'tok-123' } });
  assert.equal(res.statusCode, 200);
  assert.equal(calls.verify[0].secret, '0x4AAAAAAAreal-secret');
  assert.equal(calls.verify[0].response, 'tok-123');
  assert.equal(calls.verify[0].remoteip, '198.51.100.7');
  assert.equal(calls.tts, 1);
});

test('Turnstile: token dari hostname lain → 403', async () => {
  resetEnv(TS_ENV);
  const calls = mockTurnstileAndTts({ success: true, hostname: 'situs-lain.com', action: 'generate' });
  const res = await call(generate, { headers: ORIGIN, body: { voice: voice.id, text: 'halo', turnstileToken: 'tok' } });
  assert.equal(res.statusCode, 403);
  assert.equal(calls.tts, 0);
});

test('Turnstile: token ditolak Cloudflare (palsu/kedaluwarsa/dipakai ulang) → 403', async () => {
  resetEnv(TS_ENV);
  mockTurnstileAndTts({ success: false, 'error-codes': ['timeout-or-duplicate'] });
  const res = await call(generate, { headers: ORIGIN, body: { voice: voice.id, text: 'halo', turnstileToken: 'lama' } });
  assert.equal(res.statusCode, 403);
});

test('Turnstile: Siteverify tidak bisa dihubungi → 503 (fail closed), kuota tidak terpakai', async () => {
  resetEnv(TS_ENV);
  mockTurnstileAndTts('down');
  const ip = '198.51.100.9';
  const res = await call(generate, { ip, headers: ORIGIN, body: { voice: voice.id, text: 'halo', turnstileToken: 'tok' } });
  assert.equal(res.statusCode, 503);
  assert.equal(res.json().error.code, 'BOT_CHECK_UNAVAILABLE');
  globalThis.fetch = realFetch;
  const q = await call(quota, { method: 'GET', url: '/api/quota', ip });
  assert.equal(q.json().remaining, 5);
});
