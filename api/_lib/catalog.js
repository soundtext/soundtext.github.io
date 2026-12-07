'use strict';

// Katalog yang sama dengan yang dipakai frontend. Backend HANYA menerima
// karakter yang ada di sini (whitelist), lalu memakai voiceId & settings dari
// file ini — bukan dari browser.
const catalog = require('../../data/voices.json');

const byId = new Map(catalog.voices.map((v) => [v.id, v]));
const allowedVoiceIds = new Set(catalog.voices.map((v) => v.voiceId));

function findCharacter(id) {
  if (typeof id !== 'string' || id.length > 80) return null;
  return byId.get(id) || null;
}

function isWhitelistedVoiceId(voiceId) {
  return typeof voiceId === 'string' && allowedVoiceIds.has(voiceId);
}

function clamp(n, min, max, fallback) {
  const x = Number(n);
  if (!Number.isFinite(x)) return fallback;
  return Math.min(max, Math.max(min, x));
}

function voiceSettings(character) {
  const s = character.settings || {};
  return {
    stability: clamp(s.stability, 0, 1, 0.5),
    similarity_boost: clamp(s.similarity_boost, 0, 1, 0.75),
    style: clamp(s.style, 0, 1, 0),
    speed: clamp(s.speed, 0.7, 1.2, 1),
    use_speaker_boost: s.use_speaker_boost !== false,
  };
}

module.exports = { catalog, findCharacter, isWhitelistedVoiceId, voiceSettings };
