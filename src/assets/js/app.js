// Voice10 — interaksi halaman (tanpa framework). Teks UI berbahasa Inggris.
import CONFIG from './config.js';

const MAX_WORDS = CONFIG.maxWords || 5;
const MAX_CHARS = CONFIG.maxChars || 150;
const LANGS = (CONFIG.languages && CONFIG.languages.length)
  ? CONFIG.languages
  : [{ code: 'id', name: 'Indonesian' }, { code: 'en', name: 'English' }, { code: 'ms', name: 'Malay' }];
const LANG_NAME = Object.fromEntries(LANGS.map((l) => [l.code, l.name]));
const LANG_KEY = 'voice10.lang';
const ICON_PLAY = '<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>';
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- API ---------------- */
// null  = belum dikonfigurasi (mis. di github.io tanpa apiBaseUrl)
// ''    = same-origin (situs disajikan dari Vercel / dev server)
function resolveApiBase() {
  const base = String(CONFIG.apiBaseUrl || '').replace(/\/+$/, '');
  if (base) return base;
  if (location.protocol === 'file:' || /\.github\.io$/i.test(location.hostname)) return null;
  return '';
}
const API = resolveApiBase();
const apiUrl = (path) => (API === null ? null : API + path);
if (API === null) console.warn('[voice10] apiBaseUrl kosong: isi site.config.json lalu jalankan npm run build.');

/* ---------------- teks (aturan sama dengan backend) ---------------- */
const INVISIBLE = /[\u0000-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]/g;
const normalizeText = (s) => String(s || '').normalize('NFC').replace(INVISIBLE, ' ').replace(/\s+/g, ' ').trim();
const splitWords = (s) => { const t = normalizeText(s); return t ? t.split(' ') : []; };

const slugify = (s) => normalizeText(s).toLowerCase()
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-+|-+$/g, '') || 'audio';

/* ---------------- pesan error ---------------- */
class ApiError extends Error {
  constructor(status, info = {}) { super(info.message || `HTTP ${status}`); this.status = status; this.info = info; }
}

function errorMessage(err) {
  if (err && err.name === 'AbortError') return 'The server took too long to respond. Please try again.';
  if (err && /^turnstile-/.test(err.message || '')) return 'The security check did not finish. Check your connection, allow scripts for this site and try again.';
  if (!(err instanceof ApiError)) return 'Could not reach the server. Check your internet connection and try again.';
  const { code, retryAfter } = err.info;
  switch (code) {
    case 'RATE_LIMIT_DAILY': return `You have used all ${CONFIG.dailyLimit} generations for today. The limit resets at ${CONFIG.resetLabel}.`;
    case 'RATE_LIMIT_BURST': return `Too fast. Try again in ${retryAfter || 30} seconds.`;
    case 'GLOBAL_LIMIT': return 'The site has reached its daily capacity. Please try again tomorrow.';
    case 'TOO_MANY_WORDS': return `Use ${MAX_WORDS} words or fewer.`;
    case 'TOO_MANY_CHARS': return `Text is too long. Use ${MAX_CHARS} characters or fewer.`;
    case 'EMPTY_TEXT': return 'Type at least one word.';
    case 'INVALID_TEXT': return 'Text must contain letters or numbers.';
    case 'INVALID_VOICE': return 'This voice is not available. Pick another one.';
    case 'VOICE_UNAVAILABLE': return 'This voice is not available at ElevenLabs right now. Pick another one.';
    case 'ORIGIN_NOT_ALLOWED': return 'The server does not accept requests from this website.';
    case 'NOT_CONFIGURED': return 'The voice service is not set up yet. Please try again later.';
    case 'UPSTREAM_BUSY': return 'The voice service is busy. Please try again in a moment.';
    case 'TIMEOUT': return 'The voice service took too long. Please try again.';
    case 'UPSTREAM_REJECTED': return 'This text could not be processed. Change it and try again.';
    case 'BOT_CHECK_FAILED': return 'The security check failed. Reload the page and try again.';
    case 'BOT_CHECK_UNAVAILABLE': return 'The security check is unavailable. Please try again in a moment.';
    case 'RATE_LIMIT_UNAVAILABLE': return 'Your quota cannot be checked right now. Please try again in a moment.';
    default: return 'Audio could not be generated. Please try again.';
  }
}

/* ---------------- toast ---------------- */
let toastTimer;
function toast(msg) {
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.append(el);
  }
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 4200);
}

/* ---------------- Cloudflare Turnstile (anti-bot) ---------------- */
// Aktif bila turnstileSiteKey diisi. Widget tidak terlihat kecuali Cloudflare butuh interaksi.
const TS_KEY = CONFIG.turnstileSiteKey || '';
const ts = { loading: null, widgetId: null, pending: null };

function loadTurnstile() {
  if (ts.loading) return ts.loading;
  ts.loading = new Promise((resolve, reject) => {
    window.__voice10TsLoaded = () => resolve(window.turnstile);
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__voice10TsLoaded';
    s.async = true;
    s.onerror = () => { ts.loading = null; reject(new Error('turnstile-load')); };
    document.head.append(s);
  });
  return ts.loading;
}

async function getTurnstileToken(container) {
  const turnstile = await loadTurnstile();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { ts.pending = null; reject(new Error('turnstile-timeout')); }, 90000);
    ts.pending = {
      resolve: (t) => { clearTimeout(timer); resolve(t); },
      reject: (e) => { clearTimeout(timer); reject(e); },
    };
    if (ts.widgetId === null) {
      ts.widgetId = turnstile.render(container, {
        sitekey: TS_KEY,
        action: 'generate',
        execution: 'execute',
        appearance: 'interaction-only',
        theme: 'light',
        callback: (token) => { const p = ts.pending; ts.pending = null; if (p) p.resolve(token); },
        'error-callback': (code) => { const p = ts.pending; ts.pending = null; if (p) p.reject(new Error(`turnstile-${code}`)); return true; },
      });
    } else {
      turnstile.reset(ts.widgetId);
    }
    turnstile.execute(container);
  });
}

/* ---------------- bahasa contoh (Indonesia / Inggris / Melayu) ---------------- */
// html[data-lang] menentukan bahasa kalimat contoh & preview. CSS menampilkan teks sesuai bahasa;
// pilihan disimpan di sessionStorage (hanya tab ini). Halaman /languages/{x}/ memakai bahasa tetap.
const root = document.documentElement;
const fixedLang = root.hasAttribute('data-lang-fixed');
const getLang = () => (LANG_NAME[root.dataset.lang] ? root.dataset.lang : LANGS[0].code);

function syncLangButtons() {
  const lang = getLang();
  document.querySelectorAll('[data-set-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setLang === lang)));
}
function setLang(code) {
  if (fixedLang || !LANG_NAME[code] || code === getLang()) return;
  root.dataset.lang = code;
  try { sessionStorage.setItem(LANG_KEY, code); } catch (_) { /* penyimpanan diblokir */ }
  syncLangButtons();
  stopPreview();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-set-lang]');
  if (b) setLang(b.dataset.setLang);
});

/* ---------------- preview (satu pemutar untuk seluruh halaman) ---------------- */
// Urutan sumber: file statis previews/{bahasa}/{id}.mp3 (data-src-{bahasa}) → /api/preview (contoh resmi ElevenLabs).
const previewAudio = new Audio();
previewAudio.preload = 'none';
let previewBtn = null;
let fallbackNoticeShown = false;

function setPressed(btn, on) {
  if (!btn) return;
  btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  btn.classList.toggle('is-loading', false);
  const card = btn.closest('.vcard, .pick__voice');
  if (card) card.classList.toggle('is-playing', on);
}
function stopPreview() {
  if (!previewAudio.paused) previewAudio.pause();
  document.querySelectorAll('[data-play][aria-pressed="true"]').forEach((b) => setPressed(b, false));
  previewBtn = null;
}
function previewSource(btn) {
  const lang = btn.dataset.playLang || getLang();
  const file = btn.dataset[`src${cap(lang)}`];
  if (file) return { src: file, lang, official: false };
  const url = apiUrl(`/api/preview?voice=${encodeURIComponent(btn.dataset.voice)}`);
  return url ? { src: url, lang, official: true } : null;
}
function previewFailed() {
  if (!previewBtn) return;
  setPressed(previewBtn, false);
  previewBtn = null;
  toast('This sample is not available right now.');
}
function togglePreview(btn) {
  if (previewBtn === btn && !previewAudio.paused) { stopPreview(); return; }
  stopPreview();
  document.querySelectorAll('[data-studio] audio').forEach((a) => a.pause());
  const p = previewSource(btn);
  if (!p) { toast('Samples are not available yet: the site is not connected to the server.'); return; }
  if (p.official && p.lang !== 'en' && !fallbackNoticeShown) {
    fallbackNoticeShown = true;
    toast(`No ${LANG_NAME[p.lang] || p.lang} sample yet. Playing the original ElevenLabs sample instead.`);
  }
  previewBtn = btn;
  setPressed(btn, true);
  btn.classList.add('is-loading');
  if (previewAudio.src !== new URL(p.src, location.href).href) previewAudio.src = p.src;
  previewAudio.currentTime = 0;
  previewAudio.play().catch((e) => {
    if (e && e.name === 'AbortError') return;
    previewFailed();
  });
}
previewAudio.addEventListener('playing', () => previewBtn && previewBtn.classList.remove('is-loading'));
previewAudio.addEventListener('ended', () => { setPressed(previewBtn, false); previewBtn = null; });
previewAudio.addEventListener('error', previewFailed);
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-play]');
  if (btn) { e.preventDefault(); togglePreview(btn); }
});

/* ---------------- salin Voice ID ---------------- */
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copy]');
  if (!b) return;
  try {
    await navigator.clipboard.writeText(b.dataset.copy);
    toast('Voice ID copied.');
  } catch (_) {
    toast('Could not copy. Select the ID and copy it manually.');
  }
});

/* ---------------- kuota ---------------- */
function showQuota(remaining, limit) {
  if (remaining === null || remaining === undefined || Number.isNaN(remaining)) return;
  document.querySelectorAll('[data-quota]').forEach((el) => {
    el.textContent = `${remaining} of ${limit} left today`;
    el.classList.toggle('is-low', remaining <= 2);
  });
}
async function loadQuota() {
  const url = apiUrl('/api/quota');
  if (!url) return;
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return;
    const q = await res.json();
    showQuota(q.remaining, q.limit);
  } catch (_) { /* biarkan teks bawaan */ }
}

/* ---------------- studio (generator) ---------------- */
function initStudio(el) {
  const input = el.querySelector('[data-text]');
  const countEl = el.querySelector('[data-count]');
  const genBtn = el.querySelector('[data-generate]');
  const statusEl = el.querySelector('[data-status]');
  const resultEl = el.querySelector('[data-result]');
  const audio = el.querySelector('[data-audio]');
  const dl = el.querySelector('[data-download]');
  const historyEl = el.querySelector('[data-history]');
  const tsBox = el.querySelector('[data-turnstile]');

  // Satu halaman = satu suara: form tidak punya pilihan suara, jadi voiceId/voiceLabel tetap.
  // Form juga tidak punya teks bawaan: pengunjung harus mengetik sendiri (tanpa placeholder contoh).
  const voiceId = el.dataset.voice;
  const voiceLabel = el.dataset.voiceLabel;
  let busy = false;
  const recent = [];

  const setStatus = (msg, kind = '') => {
    statusEl.textContent = msg;
    statusEl.className = `studio__status${kind ? ` is-${kind}` : ''}`;
  };

  function render() {
    const words = splitWords(input.value);
    const text = words.join(' ');
    const n = words.length;
    const overWords = n > MAX_WORDS;
    const overChars = text.length > MAX_CHARS;
    countEl.classList.toggle('is-over', overWords || overChars);
    countEl.textContent = overChars && !overWords ? `${text.length}/${MAX_CHARS} characters` : `${n}/${MAX_WORDS} words`;
    input.setAttribute('aria-invalid', overWords || overChars ? 'true' : 'false');
    genBtn.disabled = busy || API === null || n === 0 || overWords || overChars;
    return { words, text, ok: n > 0 && !overWords && !overChars };
  }

  // Pengunjung harus mengetik sendiri: paste dan drop teks ke kolom ini diblokir.
  const blockPaste = (e) => {
    e.preventDefault();
    setStatus('Please type the text yourself (pasting is disabled).', 'error');
  };
  input.addEventListener('paste', blockPaste);
  input.addEventListener('drop', blockPaste);

  input.addEventListener('input', () => { render(); if (statusEl.classList.contains('is-error')) setStatus(''); });
  if (TS_KEY) input.addEventListener('focus', () => loadTurnstile().catch(() => {}), { once: true });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      if (!genBtn.disabled) generate();
    }
  });
  audio.addEventListener('play', () => stopPreview());

  function setResult(item, autoplay) {
    audio.src = item.url;
    dl.href = item.url;
    dl.download = item.filename;
    resultEl.hidden = false;
    if (autoplay) audio.play().catch(() => {});
  }

  function addHistory(item) {
    recent.unshift(item);
    while (recent.length > 4) URL.revokeObjectURL(recent.pop().url);
    const ol = historyEl.querySelector('ol');
    ol.innerHTML = '';
    recent.slice(1).forEach((h) => {
      const li = document.createElement('li');
      const play = document.createElement('button');
      play.type = 'button';
      play.className = 'play play--sm';
      play.innerHTML = ICON_PLAY;
      play.setAttribute('aria-label', `Play again: ${h.text}`);
      play.addEventListener('click', () => setResult(h, true));
      const span = document.createElement('span');
      span.textContent = h.text;
      const small = document.createElement('small');
      small.textContent = h.voiceLabel;
      span.append(small);
      const a = document.createElement('a');
      a.href = h.url;
      a.download = h.filename;
      a.textContent = 'MP3';
      a.setAttribute('aria-label', `Download MP3: ${h.text}`);
      li.append(play, span, a);
      ol.append(li);
    });
    historyEl.hidden = recent.length < 2;
  }

  async function generate() {
    const state = render();
    if (busy || !state.ok) return;
    if (API === null) { setStatus('The generator is offline right now.', 'error'); return; }
    busy = true;
    genBtn.disabled = true;
    genBtn.textContent = 'Generating…';
    setStatus(`Generating with ${voiceLabel}…`);
    stopPreview();
    audio.pause();

    let timer;
    try {
      let turnstileToken;
      if (TS_KEY) {
        setStatus('Running a quick security check…');
        turnstileToken = await getTurnstileToken(tsBox);
        setStatus(`Generating with ${voiceLabel}…`);
      }
      const ctrl = new AbortController();
      timer = setTimeout(() => ctrl.abort(), 45000);
      const res = await fetch(apiUrl('/api/generate'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voice: voiceId, text: state.text, turnstileToken }),
        signal: ctrl.signal,
      });
      const remaining = res.headers.get('X-Quota-Remaining');
      if (remaining !== null) showQuota(Number(remaining), Number(res.headers.get('X-Quota-Limit') || CONFIG.dailyLimit));
      if (!res.ok) {
        let info = {};
        try { info = (await res.json()).error || {}; } catch (_) { /* bukan JSON */ }
        throw new ApiError(res.status, info);
      }
      if (!(res.headers.get('Content-Type') || '').includes('audio')) throw new ApiError(502, {});
      const blob = await res.blob();
      const item = {
        url: URL.createObjectURL(blob),
        text: state.text,
        voiceLabel,
        filename: `voice10-${voiceId}-${slugify(state.text)}.mp3`,
      };
      addHistory(item);
      setResult(item, true);
      setStatus('Audio ready.');
    } catch (err) {
      setStatus(errorMessage(err), 'error');
    } finally {
      clearTimeout(timer);
      busy = false;
      genBtn.textContent = 'Generate';
      render();
    }
  }

  genBtn.addEventListener('click', generate);

  if (API === null) setStatus('The generator is offline right now. You can still play the samples.', 'notice');
  render();
}

/* ---------------- filter daftar suara ---------------- */
function initFilters(rootEl) {
  const cards = [...rootEl.querySelectorAll('.vcard')];
  const q = rootEl.querySelector('[data-f="q"]');
  const accent = rootEl.querySelector('[data-f="accent"]');
  const gender = rootEl.querySelector('[data-f="gender"]');
  const chips = [...rootEl.querySelectorAll('[data-f-cat]')];
  const countEl = rootEl.querySelector('[data-f-count]');
  const emptyEl = rootEl.querySelector('[data-f-empty]');
  const gridEl = rootEl.querySelector('.vgrid');
  const useHash = rootEl.hasAttribute('data-filter-hash');
  const state = { q: '', style: '', accent: '', gender: '' };

  const setSelect = (el, key) => {
    if (!el) { state[key] = ''; return; }
    el.value = state[key];
    if (el.value !== state[key]) { el.value = ''; state[key] = ''; }
  };

  function readHash() {
    if (!useHash) return;
    const raw = location.hash.slice(1);
    if (raw && !raw.includes('=')) {
      state.q = '';
      state.style = '';
      state.accent = '';
      state.gender = '';
      let rest = raw.toLowerCase();
      const styles = chips.map((c) => c.dataset.fCat).filter(Boolean).sort((a, b) => b.length - a.length);
      for (const s of styles) {
        if (rest === s || rest.startsWith(`${s}-`) || rest.endsWith(`-${s}`) || rest.includes(`-${s}-`)) {
          state.style = s;
          rest = rest.replace(new RegExp(`(^|-)${s}(?=-|$)`), '').replace(/^-+|-+$/g, '');
          break;
        }
      }
      const tokens = rest ? rest.split('-').filter(Boolean) : [];
      const accents = new Set(accent ? [...accent.options].map((o) => o.value).filter(Boolean) : []);
      const genders = new Set(gender ? [...gender.options].map((o) => o.value).filter(Boolean) : []);
      const qTokens = [];
      for (const tok of tokens) {
        if (!state.accent && accents.has(tok)) state.accent = tok;
        else if (!state.gender && genders.has(tok)) state.gender = tok;
        else qTokens.push(tok);
      }
      state.q = qTokens.join(' ');
    } else {
      const p = new URLSearchParams(raw);
      state.q = p.get('q') || '';
      state.style = p.get('style') || '';
      state.accent = p.get('accent') || '';
      state.gender = p.get('gender') || '';
    }
    if (q) q.value = state.q;
    setSelect(accent, 'accent');
    setSelect(gender, 'gender');
    if (!chips.some((c) => c.dataset.fCat === state.style)) state.style = '';
  }

  function writeHash() {
    if (!useHash) return;
    const p = new URLSearchParams();
    if (state.style) p.set('style', state.style);
    if (state.accent) p.set('accent', state.accent);
    if (state.gender) p.set('gender', state.gender);
    if (state.q) p.set('q', state.q);
    const hash = p.toString();
    history.replaceState(null, '', hash ? `#${hash}` : location.pathname + location.search);
  }

  function apply() {
    const terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const card of cards) {
      const d = card.dataset;
      const ok = (!state.style || d.category === state.style)
        && (!state.accent || d.accent === state.accent)
        && (!state.gender || d.gender === state.gender)
        && terms.every((t) => d.search.includes(t));
      card.hidden = !ok;
      if (ok) shown++;
    }
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.fCat === state.style)));
    if (countEl) {
      const all = shown === cards.length;
      countEl.textContent = countEl.hasAttribute('data-f-count-short')
        ? (all ? `${cards.length}` : `${shown} of ${cards.length}`)
        : (all ? `${cards.length} voices` : `${shown} of ${cards.length} voices`);
    }
    if (emptyEl) emptyEl.hidden = shown > 0;
    if (gridEl) gridEl.hidden = shown === 0;
  }

  const update = () => { writeHash(); apply(); };
  let t;
  if (q) q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { state.q = q.value.trim(); update(); }, 120); });
  if (accent) accent.addEventListener('change', () => { state.accent = accent.value; update(); });
  if (gender) gender.addEventListener('change', () => { state.gender = gender.value; update(); });
  chips.forEach((c) => c.addEventListener('click', () => { state.style = c.dataset.fCat; update(); }));
  const reset = rootEl.querySelector('[data-f-reset]');
  if (reset) {
    reset.addEventListener('click', () => {
      Object.assign(state, { q: '', style: '', accent: '', gender: '' });
      if (q) q.value = '';
      if (accent) accent.value = '';
      if (gender) gender.value = '';
      update();
    });
  }
  if (useHash) window.addEventListener('hashchange', () => { readHash(); apply(); });

  readHash();
  apply();
}

/* ---------------- Voice finder (homepage): bahasa → gaya → karakter ---------------- */
// Bahasa ditangani tombol global [data-set-lang]; di sini hanya filter gaya. Pilihan gaya disimpan
// di sessionStorage agar tetap sama saat pengunjung kembali dari halaman generator.
const STYLE_KEY = 'voice10.style';
function initPicker(el) {
  const opts = [...el.querySelectorAll('[data-pick-style]')];
  const rows = [...el.querySelectorAll('.pick__voice')];
  const list = el.querySelector('[data-pick-list]');
  const nameEl = el.querySelector('[data-pick-style-name]');
  const countEl = el.querySelector('[data-pick-count]');
  if (!opts.length) return;

  function select(style, { save = true, reveal = false } = {}) {
    const opt = opts.find((o) => o.dataset.pickStyle === style) || opts[0];
    el.dataset.style = opt.dataset.pickStyle;
    let n = 0;
    for (const r of rows) {
      const on = r.dataset.category === opt.dataset.pickStyle;
      r.hidden = !on;
      if (on) n++;
    }
    opts.forEach((o) => o.setAttribute('aria-pressed', String(o === opt)));
    if (nameEl) nameEl.textContent = opt.dataset.name;
    if (countEl) countEl.textContent = `${n} voices`;
    if (list) list.scrollTop = 0;
    if (save) { try { sessionStorage.setItem(STYLE_KEY, opt.dataset.pickStyle); } catch (_) { /* diblokir */ } }
    // Di layar sempit daftar karakter ada di bawah: gulir sedikit agar terlihat setelah memilih gaya.
    if (reveal && list && window.innerWidth < 1024) {
      const head = list.previousElementSibling || list;
      if (head.getBoundingClientRect().top > window.innerHeight - 160) {
        head.scrollIntoView({ block: 'start', behavior: reduceMotion() ? 'auto' : 'smooth' });
      }
    }
  }

  opts.forEach((o) => o.addEventListener('click', () => {
    if (o.getAttribute('aria-pressed') === 'true') return;
    stopPreview();
    select(o.dataset.pickStyle, { reveal: true });
  }));
  let saved = null;
  try { saved = sessionStorage.getItem(STYLE_KEY); } catch (_) { /* diblokir */ }
  select(saved || el.dataset.style, { save: false });
}

/* ---------------- start ---------------- */
syncLangButtons();
document.querySelectorAll('[data-picker]').forEach(initPicker);
document.querySelectorAll('[data-studio]').forEach(initStudio);
document.querySelectorAll('[data-filter-root]').forEach(initFilters);
if (document.querySelector('[data-studio]')) loadQuota();
