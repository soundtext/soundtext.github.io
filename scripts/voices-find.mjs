#!/usr/bin/env node
// Cari suara di ElevenLabs Voice Library untuk ditambahkan ke katalog.
//   npm run voices:find -- robot
//   npm run voices:find -- --language id
//   npm run voices:find -- narrator --language ms --gender female
// Butuh ELEVENLABS_API_KEY di .env. Catatan: suara Voice Library tidak bisa dipakai lewat API pada paket gratis.

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from './lib/env.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
loadEnv(join(ROOT, '.env'));
const key = process.env.ELEVENLABS_API_KEY;
const base = (process.env.ELEVENLABS_BASE_URL || 'https://api.elevenlabs.io').replace(/\/+$/, '');
if (!key) { console.error('Isi ELEVENLABS_API_KEY di file .env terlebih dahulu.'); process.exit(1); }

const args = process.argv.slice(2);
const params = new URLSearchParams({ page_size: '30' });
const terms = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a.startsWith('--')) { params.set(a.slice(2), args[i + 1] || ''); i++; } else terms.push(a);
}
if (terms.length) params.set('search', terms.join(' '));

const res = await fetch(`${base}/v1/shared-voices?${params}`, { headers: { 'xi-api-key': key } });
if (!res.ok) { console.error(`ElevenLabs HTTP ${res.status}: ${await res.text()}`); process.exit(1); }
const data = await res.json();
const voices = data.voices || [];
if (!voices.length) { console.log('Tidak ada hasil. Coba kata kunci lain.'); process.exit(0); }

for (const v of voices) {
  console.log(`\n${v.name}`);
  console.log(`  voiceId : ${v.voice_id}`);
  console.log(`  label   : ${[v.gender, v.age, v.accent, v.language, v.use_case].filter(Boolean).join(', ')}`);
  if (v.description) console.log(`  info    : ${String(v.description).slice(0, 140)}`);
  if (v.preview_url) console.log(`  preview : ${v.preview_url}`);
}
console.log(`\n${voices.length} hasil. Salin voiceId ke data/voices.json, lalu jalankan npm run voices:check dan npm run build.`);
