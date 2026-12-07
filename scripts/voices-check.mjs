#!/usr/bin/env node
// Validasi data/voices.json. Jika ELEVENLABS_API_KEY tersedia (di .env atau environment),
// juga memeriksa setiap voiceId ke ElevenLabs dan membandingkan label gender/aksen/usia.
//   npm run voices:check

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateCatalog } from './lib/validate.mjs';
import { loadEnv } from './lib/env.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
loadEnv(join(ROOT, '.env'));
const data = JSON.parse(readFileSync(join(ROOT, 'data/voices.json'), 'utf8'));

const { errors, warnings } = validateCatalog(data);
for (const e of errors) console.error(`✖ ${e}`);
for (const w of warnings) console.warn(`⚠ ${w}`);
console.log(`Struktur: ${errors.length ? 'GAGAL' : 'OK'} (${data.voices.length} suara, ${errors.length} error, ${warnings.length} peringatan)`);

const key = process.env.ELEVENLABS_API_KEY;
const base = (process.env.ELEVENLABS_BASE_URL || 'https://api.elevenlabs.io').replace(/\/+$/, '');
if (!key) {
  console.log('\nLewati cek ke ElevenLabs: ELEVENLABS_API_KEY tidak ditemukan di .env.');
  process.exit(errors.length ? 1 : 0);
}

const headers = { 'xi-api-key': key, Accept: 'application/json' };
async function lookup(voiceId, name) {
  const r1 = await fetch(`${base}/v1/voices/${voiceId}`, { headers });
  if (r1.ok) {
    const v = await r1.json();
    return { source: 'my-voices', name: v.name, labels: v.labels || {}, preview: v.preview_url };
  }
  const r2 = await fetch(`${base}/v1/shared-voices?${new URLSearchParams({ search: name, page_size: '50' })}`, { headers });
  if (r2.ok) {
    const d = await r2.json();
    const v = (d.voices || []).find((x) => x.voice_id === voiceId);
    if (v) return { source: 'voice-library', name: v.name, labels: { gender: v.gender, accent: v.accent, age: v.age }, preview: v.preview_url };
  }
  return null;
}

const unique = new Map();
for (const v of data.voices) if (!unique.has(v.voiceId)) unique.set(v.voiceId, v);

let missing = 0;
console.log(`\nMemeriksa ${unique.size} voiceId unik ke ElevenLabs…`);
for (const [voiceId, v] of unique) {
  try {
    const info = await lookup(voiceId, v.voiceName);
    if (!info) {
      missing++;
      console.log(`✖ ${v.voiceName.padEnd(10)} ${voiceId}  TIDAK DITEMUKAN (dipakai: ${data.voices.filter((x) => x.voiceId === voiceId).map((x) => x.id).join(', ')})`);
      continue;
    }
    const l = info.labels;
    const diff = [];
    if (l.gender && l.gender !== v.gender) diff.push(`gender ${v.gender}→${l.gender}`);
    if (l.accent && !String(l.accent).toLowerCase().includes(v.accent)) diff.push(`aksen ${v.accent}→${l.accent}`);
    if (l.age && String(l.age).replace('-', '_') !== v.age) diff.push(`usia ${v.age}→${l.age}`);
    console.log(`✔ ${v.voiceName.padEnd(10)} ${voiceId}  "${info.name}" [${info.source}]${diff.length ? `  ⚠ label berbeda: ${diff.join(', ')}` : ''}`);
  } catch (err) {
    console.log(`? ${v.voiceName.padEnd(10)} ${voiceId}  gagal dicek: ${err.message}`);
  }
}
console.log(missing ? `\n${missing} voiceId tidak ditemukan. Ganti dengan ID lain (lihat: npm run voices:find).` : '\nSemua voiceId ditemukan.');
process.exit(errors.length || missing ? 1 : 0);
