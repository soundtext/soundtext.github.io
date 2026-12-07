// Validasi struktur data/voices.json. Dipakai oleh build dan voices:check.
// maxSampleWords = batas panjang kalimat contoh (kartu suara & npm run previews).
// Ini terpisah dari batas kata generator (site.config.json → maxWords): contoh tidak pernah ikut terkirim ke /api/generate.

export function validateCatalog(data, { maxSampleWords = 10 } = {}) {
  const errors = [];
  const warn = [];
  const catIds = new Set();
  const subIds = new Set();
  for (const c of data.categories || []) {
    if (catIds.has(c.id)) errors.push(`Kategori duplikat: ${c.id}`);
    catIds.add(c.id);
    if (!c.intro) warn.push(`Kategori ${c.id} belum punya intro (konten hub).`);
    for (const s of c.subcategories || []) {
      if (subIds.has(s.id)) errors.push(`Subkategori duplikat: ${s.id}`);
      subIds.add(s.id);
      if (s.hub && !s.intro) errors.push(`Subkategori hub ${s.id} wajib punya intro.`);
    }
  }
  const langCodes = new Set((data.languages || []).map((l) => l.code));
  const accentIds = new Set((data.accents || []).map((a) => a.id));
  const ids = new Set();
  const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

  for (const v of data.voices || []) {
    const where = `voice "${v.id}"`;
    if (!v.id || !slug.test(v.id)) errors.push(`${where}: id harus slug huruf kecil (a-z, 0-9, -).`);
    if (ids.has(v.id)) errors.push(`${where}: id duplikat.`);
    ids.add(v.id);
    for (const f of ['name', 'voiceName', 'type', 'description', 'voiceId', 'category', 'subcategory', 'gender', 'accent']) {
      if (!v[f]) errors.push(`${where}: field "${f}" kosong.`);
    }
    if (!catIds.has(v.category)) errors.push(`${where}: kategori "${v.category}" tidak ada.`);
    const cat = (data.categories || []).find((c) => c.id === v.category);
    if (cat && !cat.subcategories.some((s) => s.id === v.subcategory)) errors.push(`${where}: subkategori "${v.subcategory}" bukan bagian dari ${v.category}.`);
    if (!accentIds.has(v.accent)) errors.push(`${where}: aksen "${v.accent}" belum didefinisikan di "accents".`);
    if (!Array.isArray(v.languages) || !v.languages.length) errors.push(`${where}: languages kosong.`);
    for (const l of v.languages || []) {
      if (!langCodes.has(l)) errors.push(`${where}: bahasa "${l}" belum didefinisikan di "languages".`);
      if (!v.samples || !v.samples[l]) errors.push(`${where}: samples.${l} kosong.`);
    }
    for (const [l, s] of Object.entries(v.samples || {})) {
      const n = String(s).trim().split(/\s+/).length;
      if (n > maxSampleWords) errors.push(`${where}: samples.${l} ${n} kata (maks ${maxSampleWords}).`);
    }
    const st = v.settings || {};
    const range = (k, min, max) => {
      if (st[k] !== undefined && (typeof st[k] !== 'number' || st[k] < min || st[k] > max)) errors.push(`${where}: settings.${k} harus ${min}–${max}.`);
    };
    range('stability', 0, 1); range('similarity_boost', 0, 1); range('style', 0, 1); range('speed', 0.7, 1.2);
    if (!/^[A-Za-z0-9]{16,32}$/.test(v.voiceId || '')) warn.push(`${where}: format voiceId tidak biasa (${v.voiceId}).`);
  }
  const n = (data.voices || []).length;
  if (n < 50 || n > 100) warn.push(`Jumlah suara ${n} (target MVP 50–100).`);
  return { errors, warnings: warn };
}
