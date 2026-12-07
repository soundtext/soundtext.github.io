// Teks halaman statis / trust (UI situs berbahasa Inggris). Sesuaikan sebelum dipublikasikan (terutama Terms & Privacy).
// Identitas merek diambil dari docs-sot/about-old.txt (Sound of Text by Appz), disesuaikan dengan cara kerja Voice10
// yang sebenarnya (audio dibuat oleh ElevenLabs di server, bukan Web Speech API di perangkat).
// {dailyLimit}, {maxWords}, {resetLabel}, {brand}, {publisher}, {contactEmail}, {helpUrl}, {helpHost}, {appName},
// {appUrl}, {voiceCount}, {languages}, dan {updated} diisi otomatis dari site.config.json dan data/voices.json.

export const FAQ = [
  {
    q: 'Can I use these voices in my own ElevenLabs account?',
    a: 'Yes. Every voice page lists the ElevenLabs voice name, voice ID and the settings behind that style, so you can recreate it in ElevenLabs.',
  },
  {
    q: 'Which languages are supported?',
    a: 'Indonesian, English and Malay. All voices use the ElevenLabs multilingual model, which detects the language from your text.',
  },
  {
    q: 'Why only {maxWords} words?',
    a: 'Voice10 is made for short lines such as video hooks, greetings, alerts and character lines. The limit keeps it fast and free.',
  },
  {
    q: 'How many times can I generate audio?',
    a: '{dailyLimit} times per day, counted per IP address. The limit resets at {resetLabel}. Playing samples is always free.',
  },
  {
    q: 'Why does a voice sound slightly foreign in Indonesian or Malay?',
    a: 'Most voices have American, British or Australian accents. For the most natural result, use standard spelling, write numbers as words and try calmer styles.',
  },
  {
    q: 'Why does the sample sound different from my result?',
    a: 'Samples use a fixed sentence. Your result follows your own words, punctuation and language.',
  },
  {
    q: 'Do I need an account?',
    a: 'No. Type your text, pick a voice and press Generate. You can play and download the MP3 right away.',
  },
  {
    q: 'Is my text stored?',
    a: 'No. Your text is sent to ElevenLabs to create the audio and is not stored by Voice10. Your IP address is kept only as a one-way hash for about a day to count your quota.',
  },
  {
    q: 'Can I use the audio in my content?',
    a: 'Yes, for personal and social media content, as long as you follow the Terms. Never use it to impersonate real people or to mislead anyone.',
  },
  {
    q: 'Who makes {brand}?',
    a: '{brand} is published and maintained independently by {publisher}. It was inspired by the original open-source Sound of Text project by NC Pierson and the Soundtext.org community, but it is not that project. Contact: {contactEmail}.',
  },
  {
    q: 'Is there an app for longer text?',
    a: 'Yes. {appName} for Android adds 50+ languages with auto-translation, bulk text import, audio merging and save-to-device export.',
  },
];

export const ABOUT = `
<p class="about-meta">Maintained by {publisher} · Last updated {updated}</p>

<h2>What it is</h2>
<p>{brand} is an independent directory of <strong>{voiceCount} premium ElevenLabs voices</strong> in {languages}. Every entry in the catalog is an ElevenLabs voice: its page shows the voice name, Voice ID, accent, age and the settings behind each style, so you can compare voices, play a sample and recreate the same voice in your own ElevenLabs account. To try a different voice, open its page in the directory — each page has one voice.</p>
<p>On top of the directory, every voice page includes a small generator: type up to {maxWords} words and download the result as an MP3. There is no account to create and no paywall around basic use. It is built for creators, language learners, students and anyone who needs a short line spoken out loud on a phone or a computer.</p>

<h2>Our story</h2>
<p>{brand} was inspired by the original open-source Sound of Text project and the community around Soundtext.org, created by NC Pierson. We credit that work openly; it is where the idea of a simple, free text-to-speech page began. We are not that project and we do not claim to own it.</p>
<p>This website and the <a href="{appUrl}" rel="noopener">{appName}</a> Android app are maintained independently by {publisher}. They are one product line: the website stays fast and simple for short lines, while the app adds translation, bulk import and audio merging for heavier work.</p>

<h2>What you can do here</h2>
<div class="about-cols">
  <div class="about-col">
    <h3>This website</h3>
    <ul>
      <li>{voiceCount} voices in 6 styles, from news anchors to cartoon villains</li>
      <li>Samples in {languages}</li>
      <li>Up to {maxWords} words per line, {dailyLimit} free generations per day</li>
      <li>Play right away and download the MP3</li>
      <li>Voice ID and settings shown on every voice page</li>
    </ul>
  </div>
  <div class="about-col">
    <h3>Android app: {appName}</h3>
    <ul>
      <li>50+ languages with 1-step auto-translation</li>
      <li>Merge several clips into one audio file</li>
      <li>Local history of your recent conversions</li>
      <li>Bulk text import and save-to-device export</li>
    </ul>
  </div>
</div>

<h2>How it works and what we collect</h2>
<p>When you press Generate, your text goes to the {brand} server, which checks the word limit, the voice and your daily quota, then asks ElevenLabs to create the audio. The ElevenLabs API key stays on the server. Your text is not stored by us, and we do not require an account, an email address or a login.</p>
<p>To count the daily quota, your IP address is turned into a one-way hash and kept for about a day. Your recent results stay in your browser tab. The details are in our <a href="../privacy/">Privacy Policy</a>.</p>

<h2>Our principles</h2>
<ul class="principle-list">
  <li><strong>Free first.</strong> No paywall around basic conversion.</li>
  <li><strong>Private by default.</strong> No account, and your text is never stored.</li>
  <li><strong>Instant.</strong> Speed is the feature: type, generate, done.</li>
  <li><strong>Accessible.</strong> Plain language, mobile-first, works on low-end devices.</li>
  <li><strong>Honest.</strong> We describe only what the tool actually does.</li>
</ul>

<h2>Team and contact</h2>
<p>{brand} is published and developed by {publisher}. If something is broken, unclear, or you have a suggestion, we would like to hear about it.</p>
<ul class="contact-list">
  <li><a href="mailto:{contactEmail}">{contactEmail}</a></li>
  <li><a href="{helpUrl}" rel="noopener">{helpHost}</a></li>
  <li><a href="{appUrl}" rel="noopener">{appName} on Google Play</a></li>
</ul>
<p class="muted">Credited lineage: the original Sound of Text project by NC Pierson and the Soundtext.org community. We thank them for the foundation this work builds on. {brand} is not affiliated with ElevenLabs.</p>
`;

export const TERMS = `
<p>By using {brand} Voice10 (operated by {publisher}), you agree to these terms.</p>
<h2>Allowed use</h2>
<p>You may create audio for personal, educational and social media content. You are responsible for the text you enter and for how you use the audio.</p>
<h2>Not allowed</h2>
<ul>
  <li>Impersonating a real person without their permission.</li>
  <li>Fraud, phishing or misleading other people.</li>
  <li>Hate speech, harassment, threats or illegal content.</li>
  <li>Automated access to get around the daily limit.</li>
</ul>
<h2>Quota and availability</h2>
<p>The service is provided as is. Quotas, voices and features may change at any time. We may limit access that breaks these terms.</p>
<h2>Third parties</h2>
<p>Audio is generated by ElevenLabs, and its use is also subject to the ElevenLabs terms.</p>
`;

export const PRIVACY = `
<p>{brand} is designed to keep as little data as possible. The service is operated by {publisher}; questions go to <a href="mailto:{contactEmail}">{contactEmail}</a>.</p>
<h2>What we process</h2>
<ul>
  <li><strong>Your text</strong> is sent to ElevenLabs to create the audio. {brand} does not store your text or the audio.</li>
  <li><strong>Your IP address</strong> is turned into a one-way hash and kept for about a day to count your daily quota. The raw IP is not stored.</li>
  <li><strong>Your recent results and language choice</strong> stay in your browser tab and are cleared when you close it.</li>
</ul>
<h2>Cookies and analytics</h2>
<p>{brand} Voice10 does not require an account, email address, or login, and runs no first-party tracking analytics.</p>
<h2>Third parties</h2>
<p>ElevenLabs processes your text under its own privacy policy. The {brand} Voice10 API runs on Vercel, and the quota counter is stored with Upstash. When enabled, Cloudflare Turnstile checks that requests come from a real browser. Questions can be sent to <a href="mailto:{contactEmail}">{contactEmail}</a> or via <a href="{helpUrl}" rel="noopener">{helpHost}</a>.</p>
`;
