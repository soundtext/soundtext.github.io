#!/usr/bin/env node
// Build situs statis ke folder docs/ (dipakai GitHub Pages: Deploy from branch → main → /docs).
// Jalankan ulang setiap kali data/voices.json, site.config.json, atau src/ berubah:  npm run build

import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSite } from './lib/site.mjs';
import { validateCatalog } from './lib/validate.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'docs');
const PREVIEWS = join(ROOT, 'src/previews');
// docs-sot/ = sumber identitas situs (Sound of Text by Appz): ikon merek, ads.txt, app-ads.txt.
const SOT = join(ROOT, 'docs-sot');

const data = JSON.parse(readFileSync(join(ROOT, 'data/voices.json'), 'utf8'));
const config = JSON.parse(readFileSync(join(ROOT, 'site.config.json'), 'utf8'));

// Override lewat environment (berguna di Vercel/CI): SITE_URL, API_BASE_URL
if (process.env.SITE_URL) config.siteUrl = process.env.SITE_URL;
if (process.env.API_BASE_URL !== undefined && process.env.API_BASE_URL !== '') config.apiBaseUrl = process.env.API_BASE_URL;
if (process.env.TURNSTILE_SITE_KEY) config.turnstileSiteKey = process.env.TURNSTILE_SITE_KEY;

const { errors, warnings } = validateCatalog(data);
if (errors.length) {
  console.error('✖ voices.json tidak valid:\n  - ' + errors.join('\n  - '));
  process.exit(1);
}

// Preview statis per bahasa: src/previews/{bahasa}/{id}.mp3 (dibuat oleh `npm run previews`).
const previews = new Set();
for (const l of data.languages) {
  const dir = join(PREVIEWS, l.code);
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir)) if (f.endsWith('.mp3')) previews.add(`${l.code}/${f.slice(0, -4)}`);
}

const site = createSite(data, config, { previews });

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

for (const p of site.pages) {
  const file = p.path.endsWith('/') || p.path === '' ? join(OUT, p.path, 'index.html') : join(OUT, p.path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, p.html);
}

cpSync(join(ROOT, 'src/assets'), join(OUT, 'assets'), { recursive: true });
if (existsSync(join(SOT, 'icon.jpg'))) cpSync(join(SOT, 'icon.jpg'), join(OUT, 'assets/img/icon.jpg'));
else console.warn('  ⚠ docs-sot/icon.jpg tidak ditemukan: logo dan favicon tidak akan tampil.');
for (const f of ['ads.txt', 'app-ads.txt']) if (existsSync(join(SOT, f))) cpSync(join(SOT, f), join(OUT, f));
if (existsSync(PREVIEWS)) cpSync(PREVIEWS, join(OUT, 'previews'), { recursive: true });
mkdirSync(join(OUT, 'data'), { recursive: true });
cpSync(join(ROOT, 'data/voices.json'), join(OUT, 'data/voices.json'));
writeFileSync(join(OUT, '.nojekyll'), '');

const runtime = {
  siteName: config.siteName,
  apiBaseUrl: (config.apiBaseUrl || '').replace(/\/+$/, ''),
  turnstileSiteKey: config.turnstileSiteKey || '',
  maxWords: config.maxWords,
  maxChars: config.maxChars,
  dailyLimit: config.dailyLimit,
  resetLabel: config.resetLabel,
  languages: data.languages.map((l) => ({ code: l.code, name: l.name })),
};
writeFileSync(join(OUT, 'assets/js/config.js'),
  `// Dibuat otomatis oleh scripts/build.mjs dari site.config.json — ubah di sana, lalu jalankan npm run build.\nexport default ${JSON.stringify(runtime, null, 2)};\n`);

const htmlCount = site.pages.filter((p) => !/\.(xml|txt)$/.test(p.path)).length;
const expected = data.voices.reduce((n, v) => n + v.languages.length, 0);
const ready = data.voices.reduce((n, v) => n + v.languages.filter((l) => previews.has(`${l}/${v.id}`)).length, 0);
console.log(`✔ ${htmlCount} halaman HTML + ${site.pages.length - htmlCount} file SEO ditulis ke docs/ (${data.voices.length} suara).`);
console.log(`  Preview per bahasa: ${ready}/${expected} file MP3.`);
for (const w of [...warnings, ...site.warnings]) console.warn(`  ⚠ ${w}`);
if (ready < expected) console.warn(`  ⚠ ${expected - ready} preview belum ada: tombol putar memakai contoh resmi ElevenLabs (bahasa Inggris) lewat /api/preview. Jalankan npm run previews.`);
if (!runtime.turnstileSiteKey) console.warn('  ⚠ turnstileSiteKey kosong: generator berjalan tanpa verifikasi Turnstile.');
if (!runtime.apiBaseUrl) console.warn('  ⚠ apiBaseUrl kosong: generator hanya berfungsi jika situs disajikan dari domain Vercel yang sama.');
