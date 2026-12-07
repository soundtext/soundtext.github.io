// Dibuat otomatis oleh scripts/build.mjs dari site.config.json — ubah di sana, lalu jalankan npm run build.
export default {
  "siteName": "Voice10",
  "apiBaseUrl": "https://voice10.vercel.app",
  "turnstileSiteKey": "",
  "maxWords": 5,
  "maxChars": 150,
  "dailyLimit": 5,
  "resetLabel": "midnight WIB (UTC+7)",
  "languages": [
    {
      "code": "id",
      "name": "Indonesian"
    },
    {
      "code": "en",
      "name": "English"
    },
    {
      "code": "ms",
      "name": "Malay"
    }
  ]
};
