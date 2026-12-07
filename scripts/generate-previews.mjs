#!/usr/bin/env node
// Buat file preview MP3 statis per bahasa: src/previews/{bahasa}/{id}.mp3
// Teksnya kalimat contoh di data/voices.json, setelan suaranya sama dengan generator (/api/generate).
//   npm run previews                                  → semua bahasa, hanya file yang belum ada
//   npm run previews -- --dry-run                     → rencana + perkiraan kredit saja, tanpa memanggil API
//   npm run previews -- --lang ms                     → bahasa tertentu (bisa beberapa: --lang id,ms)
//   npm run previews -- --voice darian-dramatic       → suara tertentu (bisa beberapa, pisahkan dengan koma)
//   npm run previews -- --force                       → buat ulang file yang sudah ada
//   npm run previews -- --out folder/lain             → simpan di folder lain (default: src/previews)
// Memakai kredit ElevenLabs Anda: 1 kredit per karakter kalimat contoh (±9.000 untuk semua 183 file).
// Setelah selesai: npm run build, lalu commit folder src/previews dan docs.

import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { loadEnv } from './lib/env.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { voiceSettings } = createRequire(import.meta.url)('../api/_lib/catalog.js');
loadEnv(join(ROOT, '.env'));

const args = process.argv.slice(2);
const fail = (msg) => { console.error(msg); process.exit(1); };
const option = (name) => {
  const i = args.indexOf(name);
  if (i === -1) return null;
  const value = args[i + 1];
  if (!value || value.startsWith('--')) fail(`${name} butuh nilai, contoh: ${name} ${name === '--out' ? 'tmp/previews' : 'id,ms'}`);
  return value;
};
const listOption = (name) => {
  const value = option(name);
  return value ? value.split(',').map((s) => s.trim()).filter(Boolean) : null;
};

const force = args.includes('--force');
const dryRun = args.includes('--dry-run');
const outRoot = resolve(ROOT, option('--out') || 'src/previews');
const data = JSON.parse(readFileSync(join(ROOT, 'data/voices.json'), 'utf8'));

const allLangs = data.languages.map((l) => l.code);
const langs = listOption('--lang') || allLangs;
const badLangs = langs.filter((l) => !allLangs.includes(l));
if (badLangs.length) fail(`Bahasa tidak dikenal: ${badLangs.join(', ')}. Pilihan: ${allLangs.join(', ')}.`);

const voiceIds = listOption('--voice');
const badVoices = (voiceIds || []).filter((id) => !data.voices.some((v) => v.id === id));
if (badVoices.length) fail(`Suara tidak dikenal: ${badVoices.join(', ')}. Lihat id di data/voices.json.`);
const voices = voiceIds ? data.voices.filter((v) => voiceIds.includes(v.id)) : data.voices;

// 1) Rencana kerja: file yang belum ada (atau semuanya dengan --force).
const jobs = [];
let existing = 0;
for (const lang of langs) {
  for (const v of voices) {
    const text = v.samples && v.samples[lang];
    if (!text) { console.warn(`! ${v.id} tidak punya kalimat contoh untuk "${lang}", dilewati.`); continue; }
    const file = join(outRoot, lang, `${v.id}.mp3`);
    if (!force && existsSync(file) && statSync(file).size > 0) { existing++; continue; }
    jobs.push({ v, lang, text, file });
  }
}
const credits = jobs.reduce((n, j) => n + j.text.length, 0);
console.log(`Rencana: ${jobs.length} file dibuat, ${existing} sudah ada · perkiraan ±${credits.toLocaleString('id-ID')} kredit (karakter) ElevenLabs.`);

if (dryRun) {
  for (const j of jobs) console.log(`  ${j.lang}/${j.v.id}.mp3  ${JSON.stringify(j.text)}`);
  console.log('\nMode --dry-run: tidak ada API yang dipanggil.');
  process.exit(0);
}
if (!jobs.length) { console.log('Tidak ada yang perlu dibuat. Pakai --force untuk membuat ulang.'); process.exit(0); }

const key = process.env.ELEVENLABS_API_KEY;
if (!key) fail('Isi ELEVENLABS_API_KEY di file .env terlebih dahulu.');
const base = (process.env.ELEVENLABS_BASE_URL || 'https://api.elevenlabs.io').replace(/\/+$/, '');
const model = process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2';
const format = process.env.ELEVENLABS_PREVIEW_FORMAT || 'mp3_44100_64'; // cukup untuk preview, file kecil

// 2) Panggil ElevenLabs satu per satu (aman untuk batas concurrency paket gratis/starter).
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class StopAll extends Error {}

function describe(body) {
  try {
    const d = JSON.parse(body).detail;
    if (typeof d === 'string') return d;
    if (d) return [d.status, d.message].filter(Boolean).join(': ');
  } catch (_) { /* bukan JSON */ }
  return String(body || '').slice(0, 200);
}

async function synthesize(v, text) {
  const url = `${base}/v1/text-to-speech/${encodeURIComponent(v.voiceId)}?output_format=${encodeURIComponent(format)}`;
  for (let attempt = 1; ; attempt++) {
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        signal: AbortSignal.timeout(60_000),
        headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify({ text, model_id: model, voice_settings: voiceSettings(v) }),
      });
    } catch (err) {
      if (attempt >= 3) throw new Error(`jaringan: ${err.message}`);
      await sleep(2000 * attempt);
      continue;
    }
    if (res.ok) {
      const audio = Buffer.from(await res.arrayBuffer());
      if (!audio.length) throw new Error('audio kosong');
      return audio;
    }
    const detail = describe(await res.text().catch(() => ''));
    if (res.status === 401 || res.status === 402 || /quota_exceeded|insufficient/i.test(detail)) {
      throw new StopAll(`HTTP ${res.status} ${detail}`.trim());
    }
    if ((res.status === 429 || res.status >= 500) && attempt < 4) {
      const wait = (Number(res.headers.get('retry-after')) || 2 ** attempt) * 1000;
      process.stdout.write(`tunggu ${Math.round(wait / 1000)} dtk… `);
      await sleep(Math.min(wait, 30_000));
      continue;
    }
    throw new Error(`HTTP ${res.status} ${detail}`.trim());
  }
}

let made = 0;
const failed = [];
for (const [i, j] of jobs.entries()) {
  process.stdout.write(`[${i + 1}/${jobs.length}] ${j.lang}/${j.v.id} … `);
  try {
    const audio = await synthesize(j.v, j.text);
    mkdirSync(dirname(j.file), { recursive: true });
    writeFileSync(`${j.file}.tmp`, audio);
    renameSync(`${j.file}.tmp`, j.file); // tidak meninggalkan file setengah jadi
    made++;
    console.log(`ok (${Math.round(audio.length / 1024)} KB)`);
  } catch (err) {
    console.log(`gagal: ${err.message}`);
    failed.push(`${j.lang}/${j.v.id}`);
    if (err instanceof StopAll) {
      console.error(`\nDihentikan: API key tidak valid atau kredit ElevenLabs habis. ${jobs.length - i - 1} file belum dicoba; file yang sudah jadi tetap tersimpan.`);
      break;
    }
  }
}

console.log(`\nSelesai: ${made} file dibuat${failed.length ? `, ${failed.length} gagal (${failed.join(', ')})` : ''}.`);
if (made) console.log('Langkah berikutnya: npm run build, lalu commit folder src/previews dan docs.');
if (failed.length) process.exit(1);
