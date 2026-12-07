// Renderer HTML statis untuk Voice10 (tanpa dependency).
// Semua halaman dibangun dari data/voices.json + site.config.json. UI situs berbahasa Inggris;
// kalimat contoh tiap suara tersedia dalam Bahasa Indonesia, Inggris, dan Melayu.

import { FAQ, ABOUT, TERMS, PRIVACY } from './content.mjs';

export const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const ldScript = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;
const truncate = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…');
const fmt = (n) => Number(n).toFixed(2);

const svg = (body, cls = '') => `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
const stroke = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const ICON = {
  play: svg('<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/>', 'i-play'),
  pause: svg('<rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/>', 'i-pause'),
  download: svg(`<path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14" ${stroke}/>`),
  arrow: svg(`<path d="M5 12h14m-5-5 5 5-5 5" ${stroke}/>`),
  check: svg(`<path d="m5 12.5 4.5 4.5L19 7.5" ${stroke}/>`),
  copy: svg(`<rect x="9" y="9" width="11" height="11" rx="2.5" ${stroke}/><path d="M15 9V6.5A2.5 2.5 0 0 0 12.5 4h-6A2.5 2.5 0 0 0 4 6.5v6A2.5 2.5 0 0 0 6.5 15H9" ${stroke}/>`),
  search: svg(`<circle cx="11" cy="11" r="6.5" ${stroke}/><path d="m16 16 4 4" ${stroke}/>`),
  chevron: svg(`<path d="m7 10 5 5 5-5" ${stroke}/>`),
  gift: svg(`<rect x="3.5" y="8" width="17" height="4" rx="1" ${stroke}/><path d="M5 12v8h14v-8M12 8v12M12 8c-1.5-3.5-5.5-3.5-5.5-1S10 8 12 8Zm0 0c1.5-3.5 5.5-3.5 5.5-1S14 8 12 8Z" ${stroke}/>`),
  lock: svg(`<rect x="5" y="10.5" width="14" height="10" rx="1.5" ${stroke}/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" ${stroke}/>`),
  bolt: svg(`<path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z" ${stroke}/>`),
  access: svg(`<circle cx="12" cy="4.5" r="1.5" ${stroke}/><path d="M5 8.5l7 1.5 7-1.5M12 10v4.5m0 0-3 6m3-6 3 6" ${stroke}/>`),
  shield: svg(`<path d="M12 3.5 5 6v5.5c0 4.2 3 7.6 7 9 4-1.4 7-4.8 7-9V6l-7-2.5Z" ${stroke}/><path d="m9 12 2.2 2.2L15.5 10" ${stroke}/>`),
  wave: svg(`<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10.5v3" ${stroke}/>`),
  type: svg(`<path d="M5 6.5V5h14v1.5M12 5v14m-3 0h6" ${stroke}/>`),
  globe: svg(`<circle cx="12" cy="12" r="8.5" ${stroke}/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5Z" ${stroke}/>`),
  phone: svg(`<rect x="6.5" y="2.5" width="11" height="19" rx="1.5" ${stroke}/><path d="M10.5 18.5h3" ${stroke}/>`),
  mail: svg(`<rect x="3.5" y="5.5" width="17" height="13" rx="1.5" ${stroke}/><path d="m4 7 8 6 8-6" ${stroke}/>`),
  external: svg(`<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" ${stroke}/>`),
};

// Ikon per gaya (kategori) untuk Voice finder. Kategori baru tanpa ikon memakai ICON.wave.
const STYLE_ICON = {
  professional: svg(`<rect x="3.5" y="7.5" width="17" height="12" rx="2" ${stroke}/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 13h17" ${stroke}/>`),
  funny: svg(`<circle cx="12" cy="12" r="8.5" ${stroke}/><path d="M8.5 14a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01" ${stroke}/>`),
  casual: svg(`<path d="M20 11.5a7.5 7.5 0 0 1-11.2 6.5L4 19.5l1.5-4.3A7.5 7.5 0 1 1 20 11.5Z" ${stroke}/>`),
  storytelling: svg(`<path d="M12 6.5C10 5 7.5 4.5 4 4.5v13c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-13c-3.5 0-6 .5-8 2Zm0 0v13" ${stroke}/>`),
  'social-media': svg(`<rect x="3.5" y="5.5" width="17" height="13" rx="3" ${stroke}/><path d="m10.5 9.5 4 2.5-4 2.5v-5Z" ${stroke}/>`),
  characters: svg(`<path d="M12 3.5l1.8 4.7 4.7 1.8-4.7 1.8L12 16.5l-1.8-4.7L5.5 10l4.7-1.8L12 3.5Z" ${stroke}/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z" ${stroke}/>`),
};

/**
 * @param data    isi data/voices.json
 * @param config  site.config.json
 * @param opts.previews  Set berisi "{bahasa}/{id}" untuk file src/previews/{bahasa}/{id}.mp3 yang tersedia
 */
export function createSite(data, config, { previews = new Set() } = {}) {
  const siteUrl = (config.siteUrl || '').replace(/\/+$/, '');
  const basePath = siteUrl ? (new URL(siteUrl + '/').pathname) : '/';
  const cats = data.categories;
  const catById = new Map(cats.map((c) => [c.id, c]));
  const subById = new Map(cats.flatMap((c) => c.subcategories.map((s) => [s.id, { ...s, category: c }])));
  const langs = data.languages;
  const langCodes = langs.map((l) => l.code);
  const langByCode = new Map(langs.map((l) => [l.code, l]));
  const defaultLang = langCodes[0];
  const accentById = new Map(data.accents.map((a) => [a.id, a]));
  const voices = data.voices;
  const hubSubs = [...subById.values()].filter((s) => s.hub);
  const hubAccents = data.accents.filter((a) => a.hub && voices.some((v) => v.accent === a.id));
  const L = data.labels;
  const brand = config.brandName || config.siteName;
  const publisher = config.publisher || '';

  // Cek bentrok slug /voices/{x}/
  const voicesSlugs = new Set();
  for (const s of [...cats.map((c) => c.id), ...hubSubs.map((s) => s.id)]) {
    if (voicesSlugs.has(s)) throw new Error(`Slug /voices/${s}/ dipakai dua kali`);
    voicesSlugs.add(s);
  }

  const fill = (s) => s
    .replace(/\{dailyLimit\}/g, config.dailyLimit)
    .replace(/\{resetLabel\}/g, config.resetLabel)
    .replace(/\{maxWords\}/g, config.maxWords)
    .replace(/\{brand\}/g, brand)
    .replace(/\{publisher\}/g, publisher)
    .replace(/\{contactEmail\}/g, config.contactEmail || '')
    .replace(/\{helpUrl\}/g, config.helpUrl || '')
    .replace(/\{helpHost\}/g, (config.helpUrl || '').replace(/^https?:\/\//, '').replace(/\/+$/, ''))
    .replace(/\{appName\}/g, config.androidAppName || '')
    .replace(/\{appUrl\}/g, config.androidAppUrl || '')
    .replace(/\{voiceCount\}/g, voices.length)
    .replace(/\{updated\}/g, data.updated)
    .replace(/\{languages\}/g, langs.map((l) => l.name).join(', ').replace(/, ([^,]*)$/, ' and $1'));
  const pages = [];

  // ---------- URL helpers ----------
  const depthRoot = (path) => (path ? '../'.repeat(path.split('/').filter(Boolean).length) : '');
  const ctxFor = (path, rootOverride) => {
    const root = rootOverride ?? depthRoot(path);
    return { path, root, r: (p = '') => (root + p) || './' };
  };
  const abs = (path) => (siteUrl ? `${siteUrl}/${path}` : '');

  const voiceUrl = (v) => `voice/${v.id}/`;
  const catUrl = (c) => `voices/${c.id}/`;
  const subUrl = (s) => `voices/${s.id}/`;
  const langUrl = (l) => `languages/${l.slug}/`;
  const accentUrl = (a) => `accents/${a.slug}/`;

  const accentName = (id) => (accentById.get(id) || { name: id }).name;
  const genderName = (g) => (L.gender && L.gender[g]) || g;
  const ageName = (a) => (L.age && L.age[a]) || a;
  const voiceLabel = (v) => `${v.voiceName} · ${v.type}`;

  // Atribut data-src-{bahasa} untuk preview statis yang tersedia. Tanpa file: app.js memakai /api/preview.
  const srcAttrs = (v, ctx, only = null) => langCodes
    .filter((l) => (!only || l === only) && previews.has(`${l}/${v.id}`))
    .map((l) => ` data-src-${l}="${esc(ctx.r(`previews/${l}/${v.id}.mp3`))}"`)
    .join('');
  // Aturan CSS yang bergantung pada bahasa contoh aktif (html[data-lang]) — dibuat dari data agar
  // bahasa baru otomatis ikut. Dipasang di <head> supaya tidak ada kedipan saat halaman dimuat.
  const langCss = [
    '.ls{display:none}',
    `${langCodes.map((l) => `html[data-lang="${l}"] .ls[data-l="${l}"]`).join(',')}{display:inline}`,
    `${langCodes.map((l) => `html[data-lang="${l}"] .langs__btn[data-set-lang="${l}"]`).join(',')}{background:var(--surface-canvas);color:var(--color-ink);border-color:var(--color-line-strong);box-shadow:0 1px 2px rgba(16,24,40,.08)}`,
    // Ubin bahasa di Voice finder: tampilan "terpilih" memakai variabel yang sama dengan ubin gaya (style.css).
    `${langCodes.map((l) => `html[data-lang="${l}"] .pick__opt[data-set-lang="${l}"]`).join(',')}{--o-bg:var(--color-accent);--o-fg:#fff;--o-line:var(--color-accent);--o-sub:rgba(255,255,255,.8);--o-chip:rgba(255,255,255,.2);--o-check:1;--o-shadow:var(--shadow-accent)}`,
  ].join('');
  const langScript = `<script>try{var l=sessionStorage.getItem("voice10.lang");if(/^(${langCodes.join('|')})$/.test(l))document.documentElement.setAttribute("data-lang",l)}catch(e){}</script>`;

  // ---------- components ----------
  function head({ ctx, title, description, jsonld = [], noindex = false, ogType = 'website', sampleLang, fixedLang }) {
    const canonical = abs(ctx.path);
    const ogImage = siteUrl ? `${siteUrl}/assets/img/og.png` : '';
    return `<!doctype html>
<html lang="en" data-lang="${sampleLang}"${fixedLang ? ' data-lang-fixed' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ''}
${noindex ? '<meta name="robots" content="noindex">' : ''}
<meta name="theme-color" content="#ffffff">
${publisher ? `<meta name="author" content="${esc(publisher)}">` : ''}
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${esc(brand)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
${canonical ? `<meta property="og:url" content="${esc(canonical)}">` : ''}
${ogImage ? `<meta property="og:image" content="${esc(ogImage)}">\n<meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="icon" href="${ctx.r('assets/img/icon.jpg')}" type="image/jpeg">
<link rel="apple-touch-icon" href="${ctx.r('assets/img/icon.jpg')}">
<link rel="stylesheet" href="${ctx.r('assets/css/style.css')}">
<style>${langCss}</style>
${fixedLang ? '' : langScript}
${config.adsenseClient ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(config.adsenseClient)}" crossorigin="anonymous"></script>` : ''}
<script type="module" src="${ctx.r('assets/js/app.js')}"></script>
${jsonld.map(ldScript).join('\n')}
</head>`;
  }

  const logo = (ctx, cls = '') => `<a class="logo${cls}" href="${ctx.r('')}" aria-label="${esc(brand)} home"><img class="logo__icon" src="${ctx.r('assets/img/icon.jpg')}" width="32" height="32" alt=""><span class="logo__word">${esc(brand)}</span></a>`;

  function header(ctx, active) {
    const link = (href, label, key) => `<a href="${ctx.r(href)}"${active === key ? ' aria-current="page"' : ''}>${label}</a>`;
    return `<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap site-header__inner">
    ${logo(ctx)}
    <nav class="site-nav" aria-label="Main">
      ${link('voices/', 'Voices', 'voices')}
      ${link('languages/indonesian/', 'Languages', 'languages')}
      ${link('faq/', 'FAQ', 'faq')}
      ${link('about/', 'About', 'about')}
    </nav>
    <div class="site-header__actions">
      <a class="header-stat" href="${ctx.r('voices/')}" aria-label="${voices.length} AI voices in catalog"><span class="header-stat__dot" aria-hidden="true"></span><span>${voices.length} voices</span></a>
      <a class="btn btn--primary btn--sm" href="${ctx.r('voices/')}">Browse catalog</a>
    </div>
  </div>
</header>`;
  }

  function footer(ctx) {
    const col = (title, items) => `<div class="footer-col"><h2>${esc(title)}</h2><ul>${items.map(([h, t]) => `<li><a href="${ctx.r(h)}">${esc(t)}</a></li>`).join('')}</ul></div>`;
    const contact = [
      config.contactEmail && `<a href="mailto:${esc(config.contactEmail)}">${ICON.mail}<span>${esc(config.contactEmail)}</span></a>`,
      config.helpUrl && `<a href="${esc(config.helpUrl)}" rel="noopener">${ICON.external}<span>${esc(fill('{helpHost}'))}</span></a>`,
      config.androidAppUrl && `<a href="${esc(config.androidAppUrl)}" rel="noopener">${ICON.phone}<span>${esc(config.androidAppName || 'Android app')}</span></a>`,
    ].filter(Boolean);
    return `<footer class="site-footer">
  <div class="wrap">
    <div class="footer-grid">
      <div class="footer-brand">
        ${logo(ctx, ' logo--sm')}
        <p>Free AI voice previews in ${langs.map((l) => l.name).join(', ').replace(/, ([^,]*)$/, ' and $1')}.${publisher ? ` Maintained by ${esc(publisher)}.` : ''}</p>
        ${contact.length ? `<div class="footer-contact">${contact.join('')}</div>` : ''}
      </div>
      ${col('Styles', cats.map((c) => [catUrl(c), c.name]))}
      ${col('Use cases', hubSubs.map((s) => [subUrl(s), s.name]))}
      ${col('Languages', langs.map((l) => [langUrl(l), l.name]))}
      ${col('Accents', hubAccents.map((a) => [accentUrl(a), a.name]))}
      ${col(brand, [['about/', 'About'], ['faq/', 'FAQ'], ['terms/', 'Terms'], ['privacy/', 'Privacy']])}
    </div>
    <div class="footer-note">
      <p>${esc(config.brandNote)}</p>
      <p>Inspired by the original open-source Sound of Text project by NC Pierson and the Soundtext.org community.</p>
    </div>
  </div>
</footer>`;
  }

  function breadcrumb(ctx, trail) {
    const items = [['', 'Home'], ...trail];
    const html = `<nav class="crumbs" aria-label="Breadcrumb"><ol>${items.map(([href, label], i) => (
      i === items.length - 1
        ? `<li><span aria-current="page">${esc(label)}</span></li>`
        : `<li><a href="${ctx.r(href)}">${esc(label)}</a></li>`
    )).join('')}</ol></nav>`;
    const ld = siteUrl ? {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items.map(([href, label], i) => ({
        '@type': 'ListItem', position: i + 1, name: label, item: abs(i === items.length - 1 ? ctx.path : href),
      })),
    } : null;
    return { html, ld };
  }

  function langSwitch(label = 'Sample language') {
    return `<div class="langs" role="group" aria-label="${esc(label)}">${langs.map((l) => (
      `<button type="button" class="langs__btn" data-set-lang="${l.code}" aria-pressed="${l.code === defaultLang}">${esc(l.name)}</button>`
    )).join('')}</div>`;
  }

  function pageHead(ctx, { trail = null, kicker = '', title, lede = '', switcher = false }) {
    const bc = trail ? breadcrumb(ctx, trail) : null;
    return `${bc && bc.ld ? ldScript(bc.ld) : ''}
<section class="page-head">
  <div class="wrap">
    ${bc ? bc.html : ''}
    ${kicker ? `<p class="section-kicker"><span class="section-kicker__dot" aria-hidden="true"></span><span>${esc(kicker)}</span></p>` : ''}
    <h1 class="page-head__title">${esc(title)}</h1>
    ${lede ? `<p class="lede">${esc(lede)}</p>` : ''}
    ${switcher ? langSwitch() : ''}
  </div>
</section>`;
  }

  function playButton(v, ctx, { size = '', lang = null, label = null } = {}) {
    return `<button type="button" class="play${size ? ` play--${size}` : ''}" data-play data-voice="${v.id}"${lang ? ` data-play-lang="${lang}"` : ''}${srcAttrs(v, ctx, lang)} aria-pressed="false" aria-label="${esc(label || `Play ${voiceLabel(v)} sample`)}">${ICON.play}${ICON.pause}</button>`;
  }

  // Kalimat contoh dalam semua bahasa; CSS hanya menampilkan bahasa aktif (html[data-lang]).
  const sampleSpans = (v) => langCodes.filter((l) => v.samples[l])
    .map((l) => `<span class="ls" data-l="${l}" lang="${esc(langByCode.get(l).htmlLang)}">${esc(v.samples[l])}</span>`)
    .join('');

  function voiceCard(v, ctx) {
    const c = catById.get(v.category);
    const s = subById.get(v.subcategory);
    const search = [v.voiceName, v.type, v.name, v.description, ...v.tags, accentName(v.accent), genderName(v.gender), c.name, s ? s.name : '']
      .join(' ').toLowerCase();
    return `<li class="vcard" data-voice="${v.id}" data-category="${v.category}" data-accent="${v.accent}" data-gender="${v.gender}" data-search="${esc(search)}">
    ${playButton(v, ctx)}
    <div class="vcard__body">
      <h3 class="vcard__title"><a href="${ctx.r(voiceUrl(v))}">${esc(v.voiceName)}</a><span class="badge">${esc(v.type)}</span></h3>
      <p class="vcard__meta">${esc(accentName(v.accent))} · ${esc(genderName(v.gender))}</p>
      <p class="vcard__sample">${sampleSpans(v)}</p>
    </div>
    <a class="vcard__go" href="${ctx.r(voiceUrl(v))}" tabindex="-1" aria-hidden="true">${ICON.arrow}</a>
  </li>`;
  }

  const grid = (list, ctx) => `<ul class="vgrid" role="list">${list.map((v) => voiceCard(v, ctx)).join('')}</ul>`;

  // ---------- Voice finder (hero homepage): bahasa → gaya → karakter → halaman generator ----------
  // Bahasa memakai tombol global [data-set-lang]; gaya memfilter daftar karakter (app.js initPicker).
  // Setiap karakter adalah link ke /voice/{id}/, jadi tetap berfungsi tanpa JavaScript.
  const langNameSpans = () => langCodes.map((l) => `<span class="ls" data-l="${l}">${esc(langByCode.get(l).name)}</span>`).join('');

  function picker(ctx) {
    const first = cats[0];
    const count = (c) => voices.filter((v) => v.category === c.id).length;
    const node = (n, label, value, state = '') => `<li class="rail__node${state ? ` is-${state}` : ''}"><span class="rail__num">${n}</span><span class="rail__text"><span class="rail__label">${label}</span><span class="rail__value">${value}</span></span></li>`;
    return `<div class="picker" id="finder" data-picker data-style="${first.id}">
  <div class="picker__bar">
    <h2 class="picker__title">${ICON.wave}<span>Voice finder</span></h2>
    <ol class="rail" role="list" aria-label="Steps">
      ${node(1, 'Language', langNameSpans(), 'done')}
      ${node(2, 'Style', `<span data-pick-style-name>${esc(first.name)}</span>`, 'done')}
      ${node(3, 'Character', 'Pick one', 'active')}
      ${node(4, 'Generator', `${config.maxWords} words → MP3`)}
    </ol>
  </div>
  <div class="picker__body">
    <section class="picker__col picker__col--lang" aria-labelledby="pk-lang">
      <h3 class="picker__head" id="pk-lang"><span class="picker__num">01</span>Language</h3>
      <div class="pick__opts pick__opts--lang" role="group" aria-labelledby="pk-lang">
        ${langs.map((l) => `<button type="button" class="pick__opt" data-set-lang="${l.code}" aria-pressed="${l.code === defaultLang}"><span class="pick__code">${esc(l.code.toUpperCase())}</span><span class="pick__name">${esc(l.name)}</span>${ICON.check}</button>`).join('')}
      </div>
    </section>
    <section class="picker__col picker__col--style" aria-labelledby="pk-style">
      <h3 class="picker__head" id="pk-style"><span class="picker__num">02</span>Style</h3>
      <div class="pick__opts pick__opts--style" role="group" aria-labelledby="pk-style">
        ${cats.map((c) => `<button type="button" class="pick__opt" data-pick-style="${c.id}" data-name="${esc(c.name)}" aria-pressed="${c.id === first.id}"><span class="pick__icon">${STYLE_ICON[c.id] || ICON.wave}</span><span class="pick__name">${esc(c.name)}</span><span class="pick__count">${count(c)}</span></button>`).join('')}
      </div>
    </section>
    <section class="picker__col picker__col--voices" aria-labelledby="pk-voice">
      <h3 class="picker__head" id="pk-voice"><span class="picker__num">03</span>Character<span class="picker__meta" data-pick-count>${count(first)} voices</span></h3>
      <ul class="pick__voices" role="list" data-pick-list>
        ${voices.map((v) => `<li class="pick__voice" data-category="${v.category}"${v.category === first.id ? '' : ' hidden'}>
          ${playButton(v, ctx, { size: 'sm' })}
          <a class="pick__voice-link" href="${ctx.r(voiceUrl(v))}">
            <span class="pick__voice-top"><span class="pick__voice-name">${esc(v.voiceName)}</span><span class="badge">${esc(v.type)}</span></span>
            <span class="pick__voice-meta">${esc(accentName(v.accent))} · ${esc(genderName(v.gender))}</span>
            <span class="pick__voice-sample">${sampleSpans(v)}</span>
          </a>
          <span class="pick__voice-go" aria-hidden="true">${ICON.arrow}</span>
        </li>`).join('')}
      </ul>
    </section>
  </div>
  <div class="picker__foot">
    <p><span class="picker__num">04</span><span>Each character opens its own generator: type up to ${config.maxWords} words, listen and download the MP3.</span></p>
    <a class="link-arrow" href="${ctx.r('voices/')}">All ${voices.length} voices${ICON.arrow}</a>
  </div>
</div>`;
  }

  // Jalur yang sama di halaman generator tiap suara (langkah 4 aktif).
  function voicePath(ctx, v, c) {
    const node = (n, label, value, state) => `<li class="rail__node is-${state}"><span class="rail__num">${n}</span><span class="rail__text"><span class="rail__label">${label}</span><span class="rail__value">${value}</span></span></li>`;
    const langBtns = `<span class="rail__langs" role="group" aria-label="Sample language">${langs.map((l) => (
      `<button type="button" class="langs__btn" data-set-lang="${l.code}" aria-pressed="${l.code === defaultLang}" aria-label="${esc(`${l.code.toUpperCase()} – ${l.name}`)}">${esc(l.code.toUpperCase())}</button>`
    )).join('')}</span>`;
    return `<div class="voice-path">
  <ol class="rail rail--page" role="list" aria-label="Your selection">
    ${node(1, 'Language', langBtns, 'done')}
    ${node(2, 'Style', `<a href="${ctx.r(catUrl(c))}">${esc(c.name)}</a>`, 'done')}
    ${node(3, 'Character', esc(voiceLabel(v)), 'done')}
    ${node(4, 'Generator', 'Type below', 'active')}
  </ol>
  <a class="link-arrow" href="${ctx.r('')}#finder">Change voice${ICON.arrow}</a>
</div>`;
  }

  // Satu halaman = satu suara. Tidak ada dropdown/daftar pilihan suara di generator:
  // untuk mencoba suara lain, pengunjung membuka halaman suara tersebut.
  function studio({ voice = null, title = 'Try your own text' } = {}) {
    const v = voice || voices.find((x) => x.featured) || voices[0];

    return `<section class="studio" data-studio data-voice="${v.id}" data-voice-label="${esc(voiceLabel(v))}" aria-labelledby="studio-title">
  <div class="studio__head">
    <h2 id="studio-title" class="studio__title">${esc(title)}</h2>
    <p class="studio__quota" data-quota>${config.dailyLimit} free per day</p>
  </div>
  <div class="field">
    <div class="field__row">
      <label class="field__label" for="studio-text">Text</label>
      <span class="counter" id="studio-count" data-count>0/${config.maxWords} words</span>
    </div>
    <!-- Tidak ada placeholder: pengunjung wajib mengetik teksnya sendiri. -->
    <textarea id="studio-text" class="textarea" rows="3" maxlength="${config.maxChars * 2}" spellcheck="true" autocomplete="off" aria-describedby="studio-count studio-status" data-text></textarea>
  </div>
  <div class="studio__ts" data-turnstile></div>
  <button type="button" class="btn btn--primary btn--lg btn--block" data-generate>Generate</button>
  <p class="studio__status" id="studio-status" role="status" aria-live="polite" data-status></p>
  <div class="studio__result" data-result hidden>
    <audio controls preload="auto" data-audio></audio>
    <a class="btn btn--secondary btn--sm" data-download download>${ICON.download}<span>Download MP3</span></a>
  </div>
  <div class="studio__history" data-history hidden>
    <h3 class="studio__history-title">Recent</h3>
    <ol></ol>
  </div>
  <noscript><p class="studio__status">Turn on JavaScript to generate audio.</p></noscript>
</section>`;
  }

  function filters({ search = false, selects = false } = {}) {
    const genders = [...new Set(voices.map((v) => v.gender))];
    const accentsUsed = data.accents.filter((a) => voices.some((v) => v.accent === a.id));
    const dropdown = (key, label, all, items) => `<div class="select select--sm"><select data-f="${key}" aria-label="${label}"><option value="">${all}</option>${
      items.map(([val, text]) => `<option value="${val}">${esc(text)}</option>`).join('')
    }</select>${ICON.chevron}</div>`;
    return `<div class="filters" data-filters>
    ${search ? `<div class="filters__top">
      <label class="search">${ICON.search}<span class="sr-only">Search voices</span><input type="search" placeholder="Search by name, style or use" autocomplete="off" data-f="q"></label>
      ${selects ? dropdown('accent', 'Accent', 'All accents', accentsUsed.map((a) => [a.id, a.name])) : ''}
      ${selects ? dropdown('gender', 'Gender', 'All genders', genders.map((g) => [g, genderName(g)])) : ''}
    </div>` : ''}
    <div class="chips" role="group" aria-label="Filter by style">
      <button type="button" class="chip" data-f-cat="" aria-pressed="true">All</button>
      ${cats.map((c) => `<button type="button" class="chip" data-f-cat="${c.id}" aria-pressed="false">${esc(c.name)}</button>`).join('')}
    </div>
  </div>`;
  }

  function browser(ctx, list, { search = false, selects = false, hash = false, title = '' } = {}) {
    return `<div class="browser" data-filter-root${hash ? ' data-filter-hash' : ''}>
  ${title ? `<div class="browser__head">
    <h2 class="browser__title">${esc(title)}</h2>
    <p class="browser__count" data-f-count data-f-count-short>${list.length}</p>
  </div>` : ''}
  ${filters({ search, selects })}
  ${title ? '' : `<p class="browser__count browser__count--below" data-f-count>${list.length} voices</p>`}
  ${grid(list, ctx)}
  <div class="empty" data-f-empty hidden>
    <p>No voices match these filters.</p>
    <button type="button" class="btn btn--secondary btn--sm" data-f-reset>Clear filters</button>
  </div>
</div>`;
  }

  const sectionHead = (ctx, { index = '', label = '', title = '', link = null } = {}) => `<div class="section-head${index ? ' section-head--numbered' : ''}">
  <div class="section-head__left">
    ${index ? `<p class="section-kicker"><span class="section-kicker__dot" aria-hidden="true"></span><span>${esc(index)} / ${esc(label)}</span></p>` : ''}
    <h2>${title}</h2>
  </div>
  ${link ? `<a class="link-arrow" href="${ctx.r(link[0])}">${esc(link[1])}${ICON.arrow}</a>` : ''}
</div>`;

  // Generator di halaman bahasa memakai SATU suara tetap (bukan dropdown 61 suara).
  // Suara lain ada di daftar di bawah: tiap kartu membuka halaman suara masing-masing.
  const workspace = (ctx, list, { title = 'Voices', kicker = '' } = {}) => {
    const voice = list.find((v) => v.featured) || list[0] || null;
    return `<section class="workspace">
  <div class="wrap">
    ${kicker ? sectionHead(ctx, { index: '01', label: kicker, title: `Quick ${config.maxWords}-word generator &amp; live catalog` }) : ''}
    <div class="workspace__grid">
      <div class="workspace__studio">${studio({ voice, title: voice ? `Generate with ${voice.voiceName}` : 'Try your own text' })}</div>
      ${browser(ctx, list, { title })}
    </div>
  </div>
</section>`;
  };

  const moreLinks = (ctx, title, items, { index = '', label = '' } = {}) => `<section class="section section--tight">
  <div class="wrap">
    ${index ? sectionHead(ctx, { index, label, title: esc(title) }) : `<h2 class="more__title">${esc(title)}</h2>`}
    <nav class="pills" aria-label="${esc(title)}">${items.map(([h, t]) => `<a class="pill" href="${ctx.r(h)}">${esc(t)}</a>`).join('')}</nav>
  </div>
</section>`;

  const gridSection = (ctx, list, { title = '', link = null, index = '', label = '' } = {}) => `<section class="section section--tight">
  <div class="wrap">
    ${title ? sectionHead(ctx, { index, label, title, link }) : ''}
    ${grid(list, ctx)}
  </div>
</section>`;

  function page({ path, title, description, active, body, jsonld = [], rootOverride, noindex = false, sitemap = true, priority = '0.6', sampleLang = defaultLang, fixedLang = false }) {
    const ctx = ctxFor(path, rootOverride);
    const html = `${head({ ctx, title, description, jsonld: jsonld.filter(Boolean), noindex, sampleLang, fixedLang })}
<body>
${header(ctx, active)}
<main id="main">
${typeof body === 'function' ? body(ctx) : body}
</main>
${footer(ctx)}
</body>
</html>
`;
    pages.push({ path, html, sitemap: sitemap && !noindex, priority });
  }

  const langList = langs.map((l) => l.name).join(', ').replace(/, ([^,]*)$/, ' and $1');

  // ======================= PAGES =======================

  // ---- Home ----
  // Susunan: hero + Voice finder (bahasa → gaya → karakter → generator) → prinsip merek → suara unggulan → hub kategori → cara kerja
  // → bahasa/aksen/use case → aplikasi Android. Daftar lengkap 61 suara ada di /voices/.
  const featured = voices.filter((v) => v.featured);
  const PRINCIPLES = [
    [ICON.gift, 'Free first', 'No paywall around basic conversion.'],
    [ICON.lock, 'No account', 'No sign-up, no email. Your text is never stored.'],
    [ICON.bolt, 'Instant', 'Type, generate, download. Speed is the feature.'],
    [ICON.access, 'Accessible', 'Plain language, mobile-first, light on data.'],
    [ICON.shield, 'Honest', 'We describe only what the tool actually does.'],
  ];
  const STEPS = [
    [ICON.globe, 'Choose language & style', `${langList}, then one of ${cats.length} styles.`],
    [ICON.wave, 'Pick a character', `Play samples from ${voices.length} voices and open the one you like.`],
    [ICON.download, `Type ${config.maxWords} words & download`, `Generate, listen and save the MP3. ${config.dailyLimit} free generations per day.`],
  ];
  const APP_FEATURES = [
    '50+ languages with 1-step auto-translation',
    'Merge several clips into one audio file',
    'Local history of your recent conversions',
    'Bulk text import and save-to-device export',
  ];
  page({
    path: '',
    priority: '1.0',
    title: `Premium ElevenLabs Voice Directory – ${voices.length} Voices | ${brand}`,
    description: `A premium ElevenLabs voice directory in ${langList}. Find the voice that fits — samples, Voice IDs and settings — then generate it through the ElevenLabs API.`,
    jsonld: [siteUrl && {
      '@context': 'https://schema.org', '@type': 'WebApplication', name: `${brand} – ElevenLabs Voice Directory`, url: abs(''),
      description: `Premium directory of ElevenLabs voices in ${langList}.`,
      applicationCategory: 'MultimediaApplication', operatingSystem: 'Web', inLanguage: 'en',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      ...(publisher ? { publisher: { '@type': 'Organization', name: publisher, ...(config.contactEmail ? { email: config.contactEmail } : {}) } } : {}),
    }],
    body: (ctx) => `
<section class="hero hero--home">
  <div class="wrap">
    <div class="hero__top">
      <div class="hero__copy">
        <h1 class="hero__title">Premium ElevenLabs<br><span class="hl">voice directory.</span></h1>
        <p class="hero__lede">Find the right voice before you generate: compare ${voices.length} premium ElevenLabs voices, play samples, then create the audio through the ElevenLabs API.</p>
      </div>
      <dl class="stats">
        <div><dt>Voices</dt><dd>${voices.length}</dd></div>
        <div><dt>Styles</dt><dd>${cats.length}</dd></div>
        <div><dt>Languages</dt><dd>${langs.length}</dd></div>
        <div><dt>Free / day</dt><dd>${config.dailyLimit}</dd></div>
      </dl>
    </div>
    ${picker(ctx)}
  </div>
</section>

<section class="principles" aria-label="Our principles">
  <div class="wrap">
    <ul class="principles__list" role="list">
      ${PRINCIPLES.map(([icon, t, d]) => `<li class="principle"><span class="principle__icon">${icon}</span><div><h2 class="principle__title">${esc(t)}</h2><p class="principle__desc">${esc(d)}</p></div></li>`).join('')}
    </ul>
  </div>
</section>

${featured.length ? `<section class="section">
  <div class="wrap">
    ${sectionHead(ctx, { index: '01', label: 'FEATURED', title: 'Start with a <span class="hl">favourite</span>', link: ['voices/', `All ${voices.length} voices`] })}
    <p class="section-lede">Press play to hear a sample. Open a voice to generate your own line.</p>
    ${grid(featured, ctx)}
  </div>
</section>` : ''}

<section class="section section--alt">
  <div class="wrap">
    ${sectionHead(ctx, { index: '02', label: 'STYLES', title: 'Find the right voice by style', link: ['voices/', 'Full directory'] })}
    <div class="hub-grid">
      ${cats.map((c) => {
        const count = voices.filter((v) => v.category === c.id).length;
        return `<article class="hub-card">
        <div class="hub-card__top">
          <h3 class="hub-card__title"><a href="${ctx.r(catUrl(c))}">${esc(c.name)}</a></h3>
          <span class="hub-card__count">${count} voices</span>
        </div>
        <p class="hub-card__desc">${esc(c.description)}</p>
        <div class="hub-card__links">
          ${c.subcategories.map((s) => (
            s.hub
              ? `<a class="hub-tag hub-tag--link" href="${ctx.r(subUrl(s))}">${esc(s.name)}</a>`
              : `<a class="hub-tag" href="${ctx.r(`${catUrl(c)}#${s.id}`)}">${esc(s.name)}</a>`
          )).join('')}
        </div>
      </article>`;
      }).join('')}
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    ${sectionHead(ctx, { index: '03', label: 'HOW IT WORKS', title: 'Three steps, a few seconds' })}
    <ol class="steps" role="list">
      ${STEPS.map(([icon, t, d], i) => `<li class="step"><div class="step__top"><span class="step__icon">${icon}</span><span class="step__num">0${i + 1}</span></div><h3 class="step__title">${esc(t)}</h3><p class="step__desc">${esc(d)}</p></li>`).join('')}
    </ol>
  </div>
</section>

<section class="section section--alt">
  <div class="wrap">
    ${sectionHead(ctx, { index: '04', label: 'LANGUAGES', title: 'Every voice, three languages' })}
    <div class="lang-grid">
      ${langs.map((l) => {
        const n = voices.filter((v) => v.languages.includes(l.code)).length;
        const sample = (featured.find((v) => v.samples[l.code]) || voices.find((v) => v.samples[l.code]) || { samples: {} }).samples[l.code];
        return `<a class="lang-card" href="${ctx.r(langUrl(l))}">
        <span class="lang-card__top"><span class="lang-card__icon">${ICON.globe}</span><span class="lang-card__count">${n} voices</span></span>
        <span class="lang-card__name">${esc(l.name)}</span>
        ${sample ? `<span class="lang-card__sample" lang="${esc(l.htmlLang)}">\u201c${esc(sample)}\u201d</span>` : ''}
        <span class="lang-card__go">${esc(l.title)} ${ICON.arrow}</span>
      </a>`;
      }).join('')}
    </div>
    <div class="silo-strip">
      <div class="silo-group">
        <h3 class="silo-group__title">Accents</h3>
        <nav class="pills" aria-label="Accents">${hubAccents.map((a) => `<a class="pill" href="${ctx.r(accentUrl(a))}">${esc(a.name)}</a>`).join('')}</nav>
      </div>
      <div class="silo-group">
        <h3 class="silo-group__title">Use cases</h3>
        <nav class="pills" aria-label="Use cases">${hubSubs.map((s) => `<a class="pill" href="${ctx.r(subUrl(s))}">${esc(s.name)}</a>`).join('')}</nav>
      </div>
    </div>
  </div>
</section>

${config.androidAppUrl ? `<section class="section">
  <div class="wrap">
    <div class="app-cta">
      <div class="app-cta__brand">
        <img class="app-cta__icon" src="${ctx.r('assets/img/icon.jpg')}" width="72" height="72" alt="${esc(config.androidAppName || brand)} icon" loading="lazy">
        <div>
          <p class="section-kicker"><span class="section-kicker__dot" aria-hidden="true"></span><span>05 / ANDROID APP</span></p>
          <h2 class="app-cta__title">Need more than ${config.maxWords} words?</h2>
          <p class="app-cta__lede">${esc(config.androidAppName || brand)} is the ${esc(brand)} app for Android, built for heavier work.</p>
        </div>
      </div>
      <ul class="app-cta__list" role="list">${APP_FEATURES.map((f) => `<li>${ICON.check}<span>${esc(f)}</span></li>`).join('')}</ul>
      <a class="btn btn--primary btn--lg" href="${esc(config.androidAppUrl)}" rel="noopener">${ICON.phone}<span>Get it on Google Play</span></a>
    </div>
  </div>
</section>` : ''}`,
  });

  // ---- /voices/ hub ----
  page({
    path: 'voices/',
    active: 'voices',
    priority: '0.9',
    title: `All AI Voices (${voices.length}) | ${brand}`,
    description: `Browse ${voices.length} ElevenLabs voices in ${cats.length} styles. Filter by style, accent and gender, and play samples in ${langList}.`,
    body: (ctx) => `${pageHead(ctx, { trail: [['voices/', 'Voices']], kicker: 'DIRECTORY HUB', title: 'All voices', lede: `${voices.length} voices in ${cats.length} styles. Filter by style, accent or gender without leaving this page.`, switcher: true })}
<section class="section section--flush">
  <div class="wrap">
    ${browser(ctx, voices, { search: true, selects: true, hash: true })}
  </div>
</section>
${moreLinks(ctx, 'Category hubs', cats.map((c) => [catUrl(c), c.name]), { index: '01', label: 'CATEGORY SILOS' })}
${moreLinks(ctx, 'Use-case & accent hubs', [...hubSubs.map((s) => [subUrl(s), s.name]), ...hubAccents.map((a) => [accentUrl(a), `${a.name} accent`])])}`,
  });

  // ---- /voices/{category}/ ----
  for (const c of cats) {
    const list = voices.filter((v) => v.category === c.id);
    page({
      path: catUrl(c),
      active: 'voices',
      priority: '0.8',
      title: `${c.name} AI Voices (${list.length}) | ${brand}`,
      description: truncate(`${c.intro} Play samples in ${langList}.`, 158),
      body: (ctx) => `${pageHead(ctx, { trail: [['voices/', 'Voices'], [catUrl(c), c.name]], kicker: 'CATEGORY SILO', title: `${c.name} voices`, lede: c.intro, switcher: true })}
${c.subcategories.map((s) => {
  const subList = list.filter((v) => v.subcategory === s.id);
  if (!subList.length) return '';
  return `<section class="section section--tight" id="${s.id}">
  <div class="wrap">
    <div class="section-head">
      <h2>${esc(s.name)}<span class="count">${subList.length}</span></h2>
      ${s.hub ? `<a class="link-arrow" href="${ctx.r(subUrl(s))}">${esc(s.title || s.name)}${ICON.arrow}</a>` : ''}
    </div>
    ${grid(subList, ctx)}
  </div>
</section>`;
}).join('')}
${moreLinks(ctx, 'Other styles', cats.filter((x) => x.id !== c.id).map((x) => [catUrl(x), x.name]))}`,
    });
  }

  // ---- /voices/{use-case}/ ----
  for (const s of hubSubs) {
    const c = s.category;
    const list = voices.filter((v) => v.subcategory === s.id);
    const siblings = voices.filter((v) => v.category === c.id && v.subcategory !== s.id).slice(0, 4);
    page({
      path: subUrl(s),
      active: 'voices',
      priority: '0.8',
      title: `${s.title} (${list.length}) | ${brand}`,
      description: truncate(`${s.intro} Play samples in ${langList}.`, 158),
      body: (ctx) => `${pageHead(ctx, { trail: [['voices/', 'Voices'], [catUrl(c), c.name], [subUrl(s), s.name]], kicker: 'USE-CASE SILO', title: s.title, lede: s.intro, switcher: true })}
${gridSection(ctx, list)}
${siblings.length ? gridSection(ctx, siblings, { title: `More ${esc(c.name)} voices`, link: [catUrl(c), `All ${c.name}`] }) : ''}`,
    });
  }

  // ---- /languages/{lang}/ ----
  for (const l of langs) {
    const list = voices.filter((v) => v.languages.includes(l.code));
    page({
      path: langUrl(l),
      active: 'languages',
      priority: '0.8',
      sampleLang: l.code,
      fixedLang: true,
      title: `${l.title} (${list.length}) | ${brand}`,
      description: truncate(`${l.intro} Type up to ${config.maxWords} words and download the MP3.`, 158),
      body: (ctx) => `${pageHead(ctx, { trail: [[langUrl(l), l.name]], kicker: 'LANGUAGE SILO', title: l.title, lede: l.intro })}
${workspace(ctx, list, { title: `Voices in ${l.name}` })}
${l.tips && l.tips.length ? `<section class="section section--tight">
  <div class="wrap">
    <h2 class="more__title">Tips for ${esc(l.name)} text</h2>
    <ul class="tips" role="list">${l.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
  </div>
</section>` : ''}
${moreLinks(ctx, 'Other languages', langs.filter((x) => x.code !== l.code).map((x) => [langUrl(x), x.name]))}`,
    });
  }

  // ---- /accents/{accent}/ ----
  for (const a of hubAccents) {
    const list = voices.filter((v) => v.accent === a.id);
    page({
      path: accentUrl(a),
      priority: '0.7',
      title: `${a.title} (${list.length}) | ${brand}`,
      description: truncate(`${a.intro} Play samples in ${langList}.`, 158),
      body: (ctx) => `${pageHead(ctx, { trail: [[accentUrl(a), `${a.name} accent`]], kicker: 'ACCENT SILO', title: a.title, lede: a.intro, switcher: true })}
${gridSection(ctx, list)}
${moreLinks(ctx, 'Other accents', hubAccents.filter((x) => x.id !== a.id).map((x) => [accentUrl(x), `${x.name} accent`]))}`,
    });
  }

  // ---- /voice/{id}/ (halaman tiap suara) ----
  for (const v of voices) {
    const c = catById.get(v.category);
    const s = subById.get(v.subcategory);
    const accent = accentById.get(v.accent);
    const voiceLangs = langs.filter((l) => v.languages.includes(l.code));
    const similar = [
      ...voices.filter((x) => x.id !== v.id && x.subcategory === v.subcategory),
      ...voices.filter((x) => x.id !== v.id && x.category === v.category && x.subcategory !== v.subcategory),
    ].slice(0, 4);
    const st = v.settings || {};
    page({
      path: voiceUrl(v),
      priority: '0.7',
      title: `${v.voiceName} ${v.type} AI Voice – ${langs.map((l) => l.name).join(', ').replace(/, ([^,]*)$/, ' & $1')} | ${brand}`,
      description: truncate(`${v.description} Hear ${v.voiceName} in ${langList}, or type up to ${config.maxWords} words and download the MP3.`, 158),
      body: (ctx) => {
        const bc = breadcrumb(ctx, [['voices/', 'Voices'], [catUrl(c), c.name], [voiceUrl(v), voiceLabel(v)]]);
        const meta = [
          `<a href="${ctx.r(catUrl(c))}">${esc(c.name)}</a>`,
          accent && accent.hub ? `<a href="${ctx.r(accentUrl(accent))}">${esc(accent.name)}</a>` : esc(accentName(v.accent)),
          esc(genderName(v.gender)),
          esc(ageName(v.age)),
        ].join('<span class="dot" aria-hidden="true">·</span>');
        const spec = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
        const hubLinks = [
          [catUrl(c), `${c.name} voices`],
          ...(s && s.hub ? [[subUrl(s), s.title || s.name]] : []),
          ...(accent && accent.hub ? [[accentUrl(accent), `${accent.name} accent`]] : []),
          ...voiceLangs.map((l) => [langUrl(l), `${l.name} voices`]),
        ];
        return `${bc.ld ? ldScript(bc.ld) : ''}
<section class="page-head">
  <div class="wrap">
    ${bc.html}
    <h1 class="voice-title">${esc(v.voiceName)} <span class="badge badge--lg">${s && s.hub ? `<a href="${ctx.r(subUrl(s))}">${esc(v.type)}</a>` : esc(v.type)}</span></h1>
    <p class="voice-meta">${meta}</p>
    <p class="lede">${esc(v.description)}</p>
    ${voicePath(ctx, v, c)}
  </div>
</section>
<section class="section section--tight">
  <div class="wrap voice-layout">
    <div class="voice-layout__main">
      ${studio({ voice: v, title: `Generate with ${v.voiceName}` })}
      <div class="card">
        <h2 class="card__title">Samples</h2>
        <ul class="samples" role="list">
          ${langs.filter((l) => v.samples[l.code]).map((l) => `<li class="samples__row">
            ${playButton(v, ctx, { size: 'sm', lang: l.code, label: `Play ${l.name} sample` })}
            <a class="samples__lang" href="${ctx.r(langUrl(l))}">${esc(l.name)}</a>
            <span class="samples__text" lang="${esc(l.htmlLang)}">${esc(v.samples[l.code])}</span>
          </li>`).join('')}
        </ul>
      </div>
    </div>
    <aside class="voice-layout__side">
      <div class="card">
        <h2 class="card__title">ElevenLabs settings</h2>
        <dl class="specs">
          ${spec('Voice', esc(v.voiceName))}
          ${spec('Voice ID', `<code>${esc(v.voiceId)}</code><button type="button" class="icon-btn" data-copy="${esc(v.voiceId)}" aria-label="Copy voice ID">${ICON.copy}</button>`)}
          ${st.stability !== undefined ? spec('Stability', fmt(st.stability)) : ''}
          ${st.similarity_boost !== undefined ? spec('Similarity', fmt(st.similarity_boost)) : ''}
          ${st.style !== undefined ? spec('Style exaggeration', fmt(st.style)) : ''}
          ${st.speed !== undefined ? spec('Speed', `${fmt(st.speed)}×`) : ''}
          ${spec('Speaker boost', st.use_speaker_boost === false ? 'Off' : 'On')}
        </dl>
      </div>
      <div class="card">
        <h2 class="card__title">Explore hubs</h2>
        <nav class="pills" aria-label="Related hubs">${hubLinks.map(([h, t]) => `<a class="pill" href="${ctx.r(h)}">${esc(t)}</a>`).join('')}</nav>
      </div>
    </aside>
  </div>
</section>
${similar.length ? gridSection(ctx, similar, { index: '01', label: 'SIMILAR VOICES', title: 'Similar voices', link: [catUrl(c), `All ${c.name}`] }) : ''}`;
      },
    });
  }

  // ---- Trust pages ----
  const simple = (path, active, title, h1, description, html, extraLd, lede = '') => page({
    path, active, title, description, priority: '0.4',
    jsonld: [extraLd],
    body: (ctx) => `${pageHead(ctx, { trail: [[path, h1]], title: h1, lede })}
<section class="section section--tight">
  <div class="wrap"><div class="prose">${html}</div></div>
</section>`,
  });

  simple('about/', 'about', `About ${brand} | ElevenLabs Voice Directory`, `About ${brand}`,
    `${brand} is an independent directory of ${voices.length} premium ElevenLabs voices in ${langList}, with samples, Voice IDs and a ${config.maxWords}-word MP3 generator.`,
    fill(ABOUT),
    siteUrl && {
      '@context': 'https://schema.org', '@type': 'AboutPage', name: `About ${brand}`, url: abs('about/'),
      ...(publisher ? { publisher: { '@type': 'Organization', name: publisher, ...(config.contactEmail ? { email: config.contactEmail } : {}) } } : {}),
    },
    'An independent directory of premium ElevenLabs voices. Short lines, real voices, no account.');

  const faqItems = FAQ.map((f) => ({ q: fill(f.q), a: fill(f.a) }));
  simple('faq/', 'faq', `FAQ | ${brand}`, 'Frequently asked questions',
    `Answers about the ${config.maxWords}-word limit, the daily quota, supported languages, privacy and using the audio.`,
    `<div class="faq">${faqItems.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>`,
    {
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: faqItems.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    });

  simple('terms/', null, `Terms of Use | ${brand}`, 'Terms of use',
    `Terms for using ${brand} ${config.siteName}: allowed use, what is not allowed and quotas.`,
    `${fill(TERMS)}<p class="muted">Last updated ${esc(data.updated)}.</p>`);

  simple('privacy/', null, `Privacy | ${brand}`, 'Privacy',
    `What ${brand} ${config.siteName} processes: your text is sent to ElevenLabs, and your IP is only kept as a hash to count the quota.`,
    `${fill(PRIVACY)}<p class="muted">Last updated ${esc(data.updated)}.</p>`);

  // ---- 404 ----
  page({
    path: '404.html',
    rootOverride: basePath,
    noindex: true,
    title: `Page not found | ${brand}`,
    description: 'Page not found.',
    body: (ctx) => `<section class="page-head page-head--center">
  <div class="wrap">
    <h1 class="page-head__title">Page not found</h1>
    <p class="lede">The link may be wrong, or the voice has moved.</p>
    <p><a class="btn btn--primary" href="${ctx.r('voices/')}">Browse voices</a></p>
  </div>
</section>`,
  });

  // ---- sitemap & robots ----
  const extra = [];
  if (siteUrl) {
    const urls = pages.filter((p) => p.sitemap).map((p) => `  <url><loc>${esc(abs(p.path))}</loc><lastmod>${data.updated}</lastmod><priority>${p.priority}</priority></url>`);
    extra.push({ path: 'sitemap.xml', html: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n` });
    extra.push({ path: 'robots.txt', html: `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n` });
  } else {
    extra.push({ path: 'robots.txt', html: 'User-agent: *\nAllow: /\n' });
  }

  return { pages: [...pages, ...extra], warnings: siteUrl ? [] : ['siteUrl kosong: canonical, og:url, og:image, dan sitemap.xml tidak dibuat.'] };
}
