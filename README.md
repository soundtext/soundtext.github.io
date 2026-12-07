# Voice10: Direktori Suara ElevenLabs (Indonesia, Inggris, Melayu)

Website untuk mendengarkan **61 suara ElevenLabs** dalam **6 gaya** (professional, funny, casual, storytelling, social media, characters) dengan kalimat contoh berbahasa **Indonesia, Inggris, dan Melayu**. Pengunjung memilih bahasa contoh sekali, memutar suara mana pun, atau **mengetik sendiri** maksimal **5 kata** (form tanpa teks bawaan) lalu mengunduh hasilnya sebagai **MP3**. Gratis **5 kali per hari per IP**, tanpa registrasi.

Tampilan situs berbahasa Inggris dengan tema terang (light mode) dan font sistem.

| Bagian | Teknologi |
|---|---|
| Frontend | GitHub Pages: HTML, CSS, dan JavaScript statis di folder `docs/` |
| Backend | Vercel Serverless Functions (`api/`) sebagai proxy ke ElevenLabs |
| AI | ElevenLabs Text-to-Speech, model `eleven_multilingual_v2` |
| Data | Satu file `data/voices.json` (katalog, kategori, bahasa, aksen, Voice ID) |
| Rate limit | Upstash Redis (gratis, lewat Vercel Marketplace) |

---

## Struktur URL (hybrid silo)

| Level | URL | Dibuat dari |
|---|---|---|
| Homepage | `/` | Voice finder (bahasa contoh → gaya → karakter), suara unggulan, dan daftar suara dengan filter gaya |
| Hub direktori | `/voices/` | Semua suara + pencarian dan filter JS (gaya, aksen, gender) via hash `#style=funny&accent=british&gender=female&q=anchor` |
| Silo kategori | `/voices/{kategori}/` | `categories[]`: professional, funny, casual, storytelling, social-media, characters |
| Silo use case | `/voices/{subkategori}/` | `subcategories[]` dengan `"hub": true`: tiktok, youtube, robot, villain |
| Silo bahasa | `/languages/{bahasa}/` | `languages[]`: indonesian, english, malay. Contoh suara di halaman ini selalu memakai bahasa tersebut; generator memakai **satu suara tetap** (bukan dropdown), suara lain dibuka lewat halaman suaranya |
| Silo aksen | `/accents/{aksen}/` | `accents[]` dengan `"hub": true`: american, british, australian |
| Halaman karakter | `/voice/{nama}-{tipe}/` | `voices[]`, contoh `/voice/finley-news-anchor/`. Contoh di 3 bahasa, generator dengan suara terkunci, setelan ElevenLabs + Voice ID (bisa disalin) |
| Trust | `/about/`, `/faq/`, `/terms/`, `/privacy/` | `scripts/lib/content.mjs` |

Juga otomatis: breadcrumb + JSON-LD `BreadcrumbList`, bagian *Suara serupa* (4 karakter sekategori), `canonical` dengan trailing slash, `sitemap.xml`, `robots.txt`, `404.html`, Open Graph, dan JSON-LD `FAQPage` di `/faq/`. Kombinasi filter **tidak** dibuatkan halaman statis (mencegah thin content); filter memakai hash sehingga tidak terindeks sebagai halaman duplikat.

**Satu halaman = satu suara.** Form generator tidak punya pilihan/dropdown suara (dihapus juga tombol *Use*). Setiap halaman bahasa memakai satu suara tetap, dan tiap halaman suara memakai suara halaman itu. Untuk mencoba suara lain, pengunjung membuka halaman suara tersebut — jadi tidak ada cara berpindah suara tanpa pindah halaman.

## Struktur folder

```
voice10/
├── api/                      ← Vercel Serverless Functions
│   ├── generate.js           POST: teks → MP3 (validasi, whitelist, rate limit)
│   ├── preview.js            GET: contoh suara resmi ElevenLabs (tanpa kuota)
│   ├── quota.js              GET: sisa kuota pengguna
│   ├── health.js             GET: status konfigurasi
│   └── _lib/                 config, katalog, validasi teks, CORS, rate limit, klien ElevenLabs
├── data/voices.json          ← SATU-SATUNYA sumber katalog
├── site.config.json          ← URL situs & URL API untuk frontend
├── src/assets/               CSS, JS, gambar (favicon, og.png)
├── src/previews/             MP3 preview statis per bahasa: {id|en|ms}/{suara}.mp3 (lihat npm run previews)
├── scripts/                  build, dev server, cek & cari suara, generate preview
├── docs/                     ← HASIL BUILD (yang disajikan GitHub Pages)
├── tests/api.test.mjs        24 tes backend
├── vercel.json
└── .github/workflows/pages.yml
```

---

## Deploy (sekitar 15 menit)

Butuh: akun GitHub, akun Vercel, akun ElevenLabs **berbayar** (Starter atau lebih tinggi; lihat catatan suara di bawah), dan Node.js 20+ jika ingin build di komputer sendiri.

### 1. Upload ke GitHub
Buat repo baru (mis. `voice10`), lalu upload seluruh isi folder ini. Jangan upload file `.env`.

### 2. Deploy backend ke Vercel
> Deployment Vercel di sini **hanya backend API** (tanpa frontend): `vercel.json` menghasilkan output statis kosong (hanya `robots.txt` `Disallow: /`), jadi semua halaman non-API mengembalikan **404**. Frontend tetap disajikan dari GitHub Pages.

1. Buka vercel.com → **Add New → Project** → import repo `voice10`. Framework preset: **Other**. Biarkan build command dan output dari `vercel.json`.
2. **Settings → Environment Variables**, isi:

   | Variable | Isi |
   |---|---|
   | `ELEVENLABS_API_KEY` | API key dari elevenlabs.io → Settings → API Keys |
   | `ALLOWED_ORIGINS` | `https://USERNAME.github.io` (tanpa path, tanpa `/` di akhir) |
   | `IP_HASH_SALT` | String acak panjang (mis. hasil `openssl rand -hex 32`) |
   | `DAILY_LIMIT` | `5` |
   | `GLOBAL_DAILY_LIMIT` | Batas total generate per hari untuk seluruh situs (lihat *Biaya*) |
   | `TURNSTILE_SECRET_KEY` | Secret key widget Cloudflare Turnstile (lihat *Keamanan untuk repo publik*) |

   Centang hanya environment **Production** untuk semua variabel rahasia, supaya deployment preview dari branch lain tidak bisa memakai kredit Anda.

3. **Storage → Marketplace → Upstash Redis** → buat database dan hubungkan ke project. Variabel `UPSTASH_REDIS_REST_URL`/`TOKEN` (atau `KV_REST_API_URL`/`TOKEN`) terisi otomatis; keduanya didukung.
   > Tanpa Redis, rate limit hanya disimpan di memori fungsi dan **tidak andal** di serverless.
4. **Redeploy**, lalu buka `https://NAMA-PROJECT.vercel.app/api/health`. Pastikan `"configured": true`, `"rateLimitStore": "upstash"`, dan `warnings` kosong.

### 3. Hubungkan frontend ke backend
Edit `site.config.json`:
```json
{
  "siteUrl": "https://USERNAME.github.io/voice10",
  "apiBaseUrl": "https://NAMA-PROJECT.vercel.app",
  "turnstileSiteKey": "0x4AAAA...site-key-publik"
}
```
Lalu jalankan `npm run build` dan commit folder `docs/`.
Tidak memakai Node.js di komputer? Pakai **Opsi B** di langkah 4: build berjalan otomatis di GitHub, dan `SITE_URL`/`API_BASE_URL` diisi sebagai repository variables.

### 4. Aktifkan GitHub Pages (pilih salah satu)
- **Opsi A (paling sederhana):** Settings → Pages → *Deploy from a branch* → `main` → `/docs`. Setiap kali `data/voices.json` diubah, jalankan `npm run build` lalu commit `docs/`.
- **Opsi B (otomatis):** Settings → Pages → Source: *GitHub Actions*. Di Settings → Secrets and variables → Actions → **Variables**, buat `DEPLOY_WITH_ACTIONS=true`, `SITE_URL`, `API_BASE_URL`, dan `TURNSTILE_SITE_KEY`. Workflow `pages.yml` akan menjalankan tes, build, dan deploy di setiap push, jadi Anda bisa mengedit `voices.json` langsung di GitHub.

Selesai. Buka `https://USERNAME.github.io/voice10/` dan coba buat suara.

> Custom domain: isi `siteUrl` dengan domain Anda dan tambahkan domain itu ke `ALLOWED_ORIGINS`.

---

## Keamanan untuk repo publik

Repo boleh publik karena **tidak ada rahasia di dalam kode**. Semua rahasia hanya disimpan di Vercel.

| Nilai | Rahasia? | Disimpan di |
|---|---|---|
| `ELEVENLABS_API_KEY`, `TURNSTILE_SECRET_KEY`, `IP_HASH_SALT`, token Upstash | **Ya** | Vercel → Environment Variables (Production) |
| `apiBaseUrl`, `turnstileSiteKey`, `siteUrl` | Tidak (memang terlihat di browser) | `site.config.json` / repository variables |

> Jangan pernah commit file `.env`. File itu sudah ada di `.gitignore`.

### Kenapa "hanya dari URL GitHub Pages saya" butuh beberapa lapis

Request ke API dikirim dari **browser pengunjung**, bukan dari server GitHub. Header `Origin` dari browser bisa dipercaya, tetapi script atau curl bisa memalsukannya. Karena itu Voice10 memakai lima lapis:

| Lapis | Yang dicegah | Pengaturan |
|---|---|---|
| 1. `ALLOWED_ORIGINS` | Situs lain memanggil API dari browser pengunjungnya | `https://USERNAME.github.io` (Origin tidak memuat path, jadi `/soundtext` tidak ditulis) |
| 2. **Cloudflare Turnstile** | Script/curl/bot yang memalsukan Origin. Token hanya dibuat widget di hostname Anda, berlaku 5 menit, sekali pakai, dan diverifikasi server | `TURNSTILE_SECRET_KEY` (Vercel) + `turnstileSiteKey` (frontend) |
| 3. Rate limit per IP | Satu orang menghabiskan kuota | `DAILY_LIMIT`, `BURST_LIMIT_PER_MINUTE` + Upstash |
| 4. Batas global | Banyak IP sekaligus | `GLOBAL_DAILY_LIMIT` |
| 5. API key ElevenLabs terbatas | Kerugian jika key bocor | Scope + credit limit di ElevenLabs |

### Mengaktifkan Turnstile (gratis)
1. dash.cloudflare.com → **Turnstile → Add widget**. Hostname: `USERNAME.github.io`. Mode: **Managed**.
2. **Site key** (publik) → `site.config.json` → `turnstileSiteKey`, lalu `npm run build` (atau repository variable `TURNSTILE_SITE_KEY` bila memakai Opsi B).
3. **Secret key** → Vercel env `TURNSTILE_SECRET_KEY` (Production) → Redeploy.
4. Cek `https://NAMA-PROJECT.vercel.app/api/health`: harus `"botCheck": "turnstile"`, `"originLock": true`, dan `warnings` kosong.

Widget tidak terlihat oleh pengunjung biasa. Cloudflare baru menampilkan kotak verifikasi jika lalu lintasnya mencurigakan. Untuk uji lokal, pakai kunci uji Cloudflare: site key `1x00000000000000000000AA` dan secret `1x0000000000000000000000000000000AA`. **Jangan** pakai kunci uji di produksi; `/api/health` akan memberi peringatan.

### API key ElevenLabs khusus Voice10
Di elevenlabs.io → Settings → API Keys, buat key baru khusus situs ini:
- **Permission:** Text to Speech (akses) + Voices (read, untuk tombol preview). Matikan semua yang lain.
- **Credit limit:** isi batas bulanan sesuai anggaran. Jika key bocor, kerugian maksimal sebesar angka ini.
- Jika sudah memakai `npm run previews` (preview statis), permission Voices boleh dimatikan.

### Vercel
- **Git Fork Protection** (Settings → Security) biarkan **aktif**. Pull request dari fork tidak bisa deploy dengan env Anda tanpa persetujuan.
- Ingin Vercel sama sekali tidak terhubung ke repo publik? Deploy dari komputer: `npx vercel --prod` (env tetap diatur di dashboard Vercel).

### Uji dari terminal (harus ditolak)
```bash
# Tanpa Origin → 403 ORIGIN_NOT_ALLOWED
curl -i -X POST https://NAMA-PROJECT.vercel.app/api/generate \
  -H 'Content-Type: application/json' -d '{"voice":"finley-news-anchor","text":"tes"}'

# Origin dipalsukan, tanpa token Turnstile → 403 BOT_CHECK_FAILED
curl -i -X POST https://NAMA-PROJECT.vercel.app/api/generate \
  -H 'Origin: https://USERNAME.github.io' \
  -H 'Content-Type: application/json' -d '{"voice":"finley-news-anchor","text":"tes"}'
```

`/api/preview`, `/api/quota`, dan `/api/health` sengaja tetap publik karena tidak memakai kredit ElevenLabs.

---

## Catatan penting soal suara ElevenLabs

- Suara **Default** lama ElevenLabs (Rachel, Adam, Daniel, dst.) **kedaluwarsa 31 Desember 2026** dan hanya tersedia untuk akun yang dibuat sebelum Maret 2026. Karena itu katalog ini memakai **19 suara Infinity**, pengganti resminya (Darian, Finley, Florence, Callum, dll.).
- Suara Infinity ada di **Voice Library**. Suara Voice Library bisa dipakai langsung tanpa disimpan ke My Voices, tetapi **tidak tersedia lewat API untuk paket gratis**. Gunakan paket berbayar.
- Label gender, usia, dan aksen di `voices.json` disimpulkan dari nama suara. Jalankan `npm run voices:check` (dengan API key di `.env`) untuk mencocokkannya dengan data asli ElevenLabs dan memastikan setiap Voice ID bisa diakses akun Anda.
- 61 karakter dibuat dari 19 suara dasar dengan **setelan berbeda** (stabilitas, gaya, kecepatan). Untuk karakter yang butuh warna suara sangat khas (Robot, Cartoon), cari suara khusus di Voice Library:
  ```bash
  npm run voices:find -- robot
  npm run voices:find -- --language id          # suara native Indonesia
  npm run voices:find -- --language ms          # suara native Melayu
  ```
  Ganti `voiceId` karakter terkait, lalu jalankan `npm run voices:check && npm run build`.

## Biaya ElevenLabs

Satu generate 5 kata ≈ 25–35 karakter. Dengan model `eleven_multilingual_v2` (1 kredit per karakter):

```
kredit per hari maksimum ≈ GLOBAL_DAILY_LIMIT × 30
GLOBAL_DAILY_LIMIT=200  →  ±6.000 kredit/hari  →  ±180.000 kredit/bulan
```

Sesuaikan `GLOBAL_DAILY_LIMIT` dengan kredit bulanan paket Anda. Model `eleven_flash_v2_5` (set `ELEVENLABS_MODEL_ID`) memakai kredit per karakter lebih sedikit dan tetap mendukung Indonesia & Melayu. Cek harga terbaru di halaman pricing ElevenLabs. Preview lewat `/api/preview` **tidak** memakai kredit; membuat 183 preview statis dengan `npm run previews` memakai ±9.000 kredit satu kali.

## Keamanan (sesuai blueprint)

| Kebutuhan | Implementasi |
|---|---|
| Maks 5 kata di frontend & backend | `site.config.json` → `maxWords` (tampilan & validasi browser) + `MAX_WORDS` di backend (default 5, tidak bisa lebih dari 5) + `api/_lib/text.js`, plus batas 150 karakter agar "1 kata super panjang" tidak lolos |
| Form tanpa teks bawaan | Placeholder & atribut contoh dihapus dari form generator (`scripts/lib/site.mjs`, `src/assets/js/app.js`); **paste & drag-drop teks diblokir** di kolom teks: pengunjung harus mengetik sendiri, tidak ada kalimat default yang bisa langsung di-generate |
| API key tidak terekspos | Hanya di env Vercel; browser hanya memanggil `/api/*` |
| Rate limiting per IP | Maks 3 generate/menit (`BURST_LIMIT_PER_MINUTE`) |
| Batas harian | 5/hari per IP (`DAILY_LIMIT`), reset 00.00 WIB (`RESET_TIMEZONE`), plus `GLOBAL_DAILY_LIMIT` |
| Whitelist Voice ID | Browser hanya mengirim **id karakter**; server mengambil `voiceId` & setelan dari `voices.json` |
| Anti-bot | Cloudflare Turnstile diverifikasi server (hostname + action + sekali pakai) |
| Lainnya | CORS `ALLOWED_ORIGINS`, hanya `Content-Type: application/json`, IP disimpan sebagai hash bergaram, kuota dikembalikan bila ElevenLabs gagal, timeout 25 detik, error ElevenLabs tidak diteruskan mentah ke browser |

## Mengelola katalog (`data/voices.json`)

```jsonc
{
  "id": "finley-news-anchor",        // slug URL /voice/{id}/. Pola {nama-suara}-{tipe}. Jangan diubah setelah terindeks
  "name": "Evening Anchor",          // nama karakter (bahasa Inggris)
  "voiceName": "Finley",             // nama suara dasar ElevenLabs
  "type": "News Anchor",
  "category": "professional",
  "subcategory": "news-anchor",
  "description": "Crisp, firm British newsreader with a prime-time feel.",   // satu kalimat pendek
  "voiceId": "fnYMz3F5gMEDGMWcH1ex",
  "gender": "male", "age": "middle_aged", "accent": "british",
  "languages": ["id", "en", "ms"],
  "tags": ["articulate", "firm", "news"],              // ikut dipakai pencarian
  "samples": { "id": "…", "en": "…", "ms": "…" },   // maks 10 kata: kartu suara & teks npm run previews (bukan batas generator)
  "settings": { "stability": 0.75, "similarity_boost": 0.75, "style": 0.05, "speed": 1.0, "use_speaker_boost": true },
  "featured": true                   // tampil di homepage
}
```

- **Tambah hub use case**: beri `"hub": true` + `title` + `intro` pada subkategori, maka `/voices/{subkategori}/` otomatis dibuat.
- **Tambah aksen**: tambahkan ke `accents[]`; `"hub": true` akan membuat `/accents/{slug}/`.
- **Tambah bahasa**: tambahkan ke `languages[]` (dengan `intro` & `tips`) lalu isi `samples.{kode}` di setiap suara.
- Build menolak data yang tidak valid (slug ganda, contoh > 10 kata — batas kalimat contoh, terpisah dari batas generator —, kategori tidak ada, setelan di luar rentang).

### Preview per bahasa (disarankan)
Tombol putar mencari `src/previews/{bahasa}/{id}.mp3` sesuai bahasa yang dipilih pengunjung. Selama file itu belum ada, situs memutar contoh resmi ElevenLabs untuk suara dasarnya (bahasa Inggris) lewat `/api/preview` dan memberi tahu pengunjung satu kali. Build mendeteksi file secara otomatis, jadi tidak ada field yang perlu diisi di `voices.json`.

```bash
npm run previews -- --dry-run      # rencana + perkiraan kredit, tanpa memanggil API
npm run previews                   # 183 file (61 suara × 3 bahasa), ±9.000 kredit, cukup sekali
npm run previews -- --lang ms      # hanya bahasa tertentu (bisa id,ms)
npm run previews -- --voice finley-news-anchor --force   # buat ulang satu suara
npm run build                      # lalu commit folder src/previews dan docs
```

API key dibaca dari `.env` atau environment variable `ELEVENLABS_API_KEY`. File yang sudah ada dilewati; script mencoba ulang otomatis saat kena rate limit dan berhenti sendiri bila API key salah atau kredit habis. Teks preview adalah `samples` tiap suara dengan setelan yang sama seperti generator, jadi preview terdengar seperti hasil yang akan didapat pengunjung.

## Pengembangan lokal

```bash
npm run build     # generate docs/
npm run dev       # http://localhost:3000 (tanpa API key = audio tiruan)
npm test          # 24 tes backend (tanpa jaringan, tidak memakai kredit)
npm run voices:check
```

Jika `ELEVENLABS_API_KEY` sudah terpasang sebagai environment variable Windows/sistem, `npm run dev` memakai API asli dan **memakai kredit**. Untuk audio tiruan: `MOCK_TTS=1 npm run dev` (PowerShell: `$env:MOCK_TTS='1'; npm run dev`).

## Sebelum go-live

- [ ] Baca dan sesuaikan teks `/terms/` dan `/privacy/` di `scripts/lib/content.mjs` (masih berupa templat umum).
- [ ] `/api/health` tanpa warning (`botCheck: turnstile`, `originLock: true`).
- [ ] Dua perintah curl di bagian keamanan sama-sama mendapat 403.
- [ ] API key ElevenLabs punya scope terbatas dan credit limit.
- [ ] `npm run voices:check` dengan API key menunjukkan semua Voice ID ditemukan.
- [ ] Submit `https://USERNAME.github.io/voice10/sitemap.xml` ke Google Search Console.

## Troubleshooting

| Pesan | Penyebab |
|---|---|
| "The generator is offline right now." | `apiBaseUrl` kosong di `site.config.json` (lalu build ulang) |
| "The server does not accept requests from this website." | Domain GitHub Pages belum ada di `ALLOWED_ORIGINS` |
| "The security check failed. Reload the page and try again." | `turnstileSiteKey` dan `TURNSTILE_SECRET_KEY` bukan pasangan widget yang sama, atau hostname widget belum `USERNAME.github.io` |
| "The voice service is not set up yet." | `ELEVENLABS_API_KEY` kosong/salah, atau belum redeploy setelah mengisi env |
| "This voice is not available at ElevenLabs right now." | Voice ID tidak bisa diakses akun Anda (paket gratis / suara dihapus). Jalankan `npm run voices:check` |
| "No Indonesian sample yet. Playing the original ElevenLabs sample instead." | File `src/previews/id/…` belum ada. Jalankan `npm run previews` lalu build ulang |
| "This sample is not available right now." | Cek `/api/preview?voice=finley-news-anchor`, atau buat preview statis dengan `npm run previews` |

Domain Vercel hanya menjalankan API: halaman non-API (termasuk `/`) mengembalikan 404 dan `robots.txt` disallow, jadi tidak ada salinan situs yang bersaing dengan GitHub Pages di Google.

Font: font sistem (Segoe UI, San Francisco, Roboto, dst.), tanpa file font yang diunduh. Folder `src/assets/fonts/` tidak dipakai lagi dan boleh dihapus.
