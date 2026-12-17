// Runs the real content script on small copies of the YouTube and Drive
// pages and checks that the Gemini buttons are hidden and the rest is not.
const test = require('node:test');
const assert = require('node:assert');
const { JSDOM } = require('jsdom');
const { read } = require('./helpers');

function open(url, body) {
  const dom = new JSDOM(`<body>${body}</body>`, { url, runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  if (!w.CSS) w.CSS = { escape: v => String(v).replace(/[^\w-]/g, c => '\\' + c) };
  w.chrome = {
    i18n: { getMessage: k => k, getUILanguage: () => 'it' },
    storage: {
      sync: { get: async d => ({ ...d }), set: async () => {} },
      local: { get: async () => ({}), set: async () => {} },
      onChanged: { addListener() {} }
    },
    runtime: { onMessage: { addListener() {} } }
  };
  for (const f of ['js/defaults.js', 'js/rules.js', 'js/i18n.js', 'js/content.js']) w.eval(read(f));
  const hidden = id => w.getComputedStyle(w.document.getElementById(id)).display === 'none';
  return new Promise(r => setTimeout(() => r(hidden), 100));
}

test('YouTube: the "Ask" sparkle button is hidden, like and share stay', async () => {
  const hidden = await open('https://www.youtube.com/watch?v=abc', `
    <yt-button-view-model id="like"><button></button></yt-button-view-model>
    <yt-button-view-model id="share"><button></button></yt-button-view-model>
    <yt-button-view-model id="ask"><button class="you-chat-entrypoint-button"></button></yt-button-view-model>
    <div id="summary-box"><div id="video-summary"></div></div>`);
  assert.ok(hidden('ask'), 'Ask button wrapper');
  assert.ok(hidden('video-summary'));
  assert.ok(!hidden('like'));
  assert.ok(!hidden('share'));
});

test('YouTube: nothing is hidden on other Google sites by the YouTube rules', async () => {
  const hidden = await open('https://www.google.it/', '<div id="x" class="you-chat-entrypoint-button"></div>');
  assert.ok(!hidden('x'));
});

test('Drive: the Gemini icon in the header is hidden in any language', async () => {
  const hidden = await open('https://drive.google.com/drive/my-drive', `
    <header role="banner">
      <button id="settings" aria-label="Impostazioni"></button>
      <button id="byLabel" aria-label="Gemini"></button>
      <div id="WWNEkf"></div>
      <div id="bPjCde"></div>
    </header>`);
  assert.ok(hidden('byLabel'));
  assert.ok(hidden('WWNEkf'));
  assert.ok(hidden('bPjCde'));
  assert.ok(!hidden('settings'));
});

test('Drive: a "Gemini" label outside the header is left alone', async () => {
  const hidden = await open('https://drive.google.com/drive/my-drive', '<main><button id="doc" aria-label="Gemini notes.pdf"></button></main>');
  assert.ok(!hidden('doc'));
});
