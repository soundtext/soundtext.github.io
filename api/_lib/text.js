'use strict';

// Aturan yang sama dengan frontend (src/assets/js/core.js → normalizeText/countWords).
// Kata = potongan teks yang dipisahkan spasi.

const INVISIBLE = /[\u0000-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]/g;

function normalizeText(input) {
  return String(input == null ? '' : input)
    .normalize('NFC')
    .replace(INVISIBLE, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function countWords(text) {
  const t = normalizeText(text);
  return t ? t.split(' ').length : 0;
}

function validateText(raw, { maxWords, maxChars }) {
  if (typeof raw !== 'string') {
    return { ok: false, code: 'EMPTY_TEXT', message: 'Text is required.' };
  }
  // Tolak payload yang jelas tidak wajar sebelum diproses lebih jauh.
  if (raw.length > maxChars * 4) {
    return { ok: false, code: 'TOO_MANY_CHARS', message: `Text is too long. Use ${maxChars} characters or fewer.` };
  }
  const text = normalizeText(raw);
  const words = text ? text.split(' ').length : 0;
  if (!words) return { ok: false, code: 'EMPTY_TEXT', message: 'Text is required.' };
  if (words > maxWords) {
    return { ok: false, code: 'TOO_MANY_WORDS', message: `Use ${maxWords} words or fewer (you used ${words}).`, words };
  }
  if (text.length > maxChars) {
    return { ok: false, code: 'TOO_MANY_CHARS', message: `Text is too long. Use ${maxChars} characters or fewer.` };
  }
  if (!/[\p{L}\p{N}]/u.test(text)) {
    return { ok: false, code: 'INVALID_TEXT', message: 'Text must contain letters or numbers.' };
  }
  return { ok: true, text, words };
}

module.exports = { normalizeText, countWords, validateText };
