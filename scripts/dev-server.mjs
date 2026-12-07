#!/usr/bin/env node
// Server lokal: menyajikan docs/ seperti GitHub Pages dan menjalankan api/*.js seperti Vercel.
//   npm run dev            → http://localhost:3000
// Tanpa ELEVENLABS_API_KEY di .env, otomatis memakai audio tiruan (MOCK_TTS=1).

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, dirname, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadEnv } from './lib/env.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DOCS = join(ROOT, 'docs');
const PORT = Number(process.env.PORT || 3000);
const ORIGIN = `http://localhost:${PORT}`;

loadEnv(join(ROOT, '.env'));
if (!process.env.ELEVENLABS_API_KEY && process.env.MOCK_TTS !== '0') process.env.MOCK_TTS = '1';
if (process.env.ALLOWED_ORIGINS) process.env.ALLOWED_ORIGINS += `,${ORIGIN},http://127.0.0.1:${PORT}`;

if (!existsSync(join(DOCS, 'index.html'))) {
  console.error('docs/ belum ada. Jalankan dulu: npm run build');
  process.exit(1);
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg',
  '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon',
};

const handlers = {};
async function apiHandler(name) {
  if (!/^[a-z]+$/.test(name)) return null;
  const file = join(ROOT, 'api', `${name}.js`);
  if (!existsSync(file)) return null;
  if (!handlers[name]) handlers[name] = (await import(pathToFileURL(file).href)).default;
  return handlers[name];
}

createServer(async (req, res) => {
  const url = new URL(req.url, ORIGIN);
  try {
    if (url.pathname.startsWith('/api/')) {
      const h = await apiHandler(url.pathname.slice(5).replace(/\/$/, ''));
      if (!h) { res.statusCode = 404; return res.end('Not found'); }
      return await h(req, res);
    }
    let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
    let file = join(DOCS, path);
    if (!file.startsWith(DOCS)) { res.statusCode = 403; return res.end(); }
    let s = await stat(file).catch(() => null);
    if (s && s.isDirectory()) {
      if (!url.pathname.endsWith('/')) { res.writeHead(301, { Location: url.pathname + '/' + url.search }); return res.end(); }
      file = join(file, 'index.html');
      s = await stat(file).catch(() => null);
    }
    if (!s) {
      res.writeHead(404, { 'Content-Type': TYPES['.html'] });
      return res.end(await readFile(join(DOCS, '404.html')));
    }
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(await readFile(file));
  } catch (err) {
    console.error(err);
    if (!res.headersSent) { res.statusCode = 500; res.end('Server error'); }
  }
}).listen(PORT, () => {
  console.log(`Voice10 dev server: ${ORIGIN}`);
  console.log(process.env.MOCK_TTS === '1' ? '  Mode MOCK: audio tiruan (isi ELEVENLABS_API_KEY di .env untuk suara asli).' : '  Memakai ElevenLabs API asli (kuota akun Anda terpakai).');
});
