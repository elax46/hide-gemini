// Loads the real popup with a fake browser and checks the update banner.
const test = require('node:test');
const assert = require('node:assert');
const { JSDOM } = require('jsdom');
const { read, json } = require('./helpers');

function openPopup({ local = {}, lang = 'it', version = '1.7.0' }) {
  const messages = json(`_locales/${lang}/messages.json`);
  const dom = new JSDOM(read('popup/popup.html').replace(/<script[^>]*><\/script>/g, ''),
    { url: 'chrome-extension://x/popup/popup.html', runScripts: 'outside-only' });
  const w = dom.window;
  const store = { ...local };
  w.chrome = {
    i18n: {
      getMessage: (key, subs = []) => (messages[key] ? messages[key].message.replace('$P1$', subs[0] ?? '') : ''),
      getUILanguage: () => lang
    },
    runtime: { getManifest: () => ({ version }), openOptionsPage() {} },
    storage: {
      sync: { get: async d => ({ ...d }), set: async () => {} },
      local: {
        get: async keys => Object.fromEntries(keys.filter(k => k in store).map(k => [k, store[k]])),
        set: async o => Object.assign(store, o)
      },
      onChanged: { addListener() {} }
    },
    tabs: { query: async () => [{ id: 1 }], sendMessage: async () => { throw new Error('no content script'); } }
  };
  for (const f of ['js/defaults.js', 'js/i18n.js', 'js/update.js', 'popup/popup.js']) w.eval(read(f));
  return new Promise(r => setTimeout(() => r({ d: w.document, store }), 50));
}

const update = { latest: '1.8.0', url: 'https://github.com/elax46/hide-gemini/releases/tag/v1.8.0', checkedAt: 1 };

test('shows the banner with the version and a link to the release', async () => {
  const { d } = await openPopup({ local: { update } });
  assert.strictEqual(d.getElementById('update').hidden, false);
  assert.strictEqual(d.getElementById('update-text').textContent, 'È disponibile la versione 1.8.0.');
  assert.strictEqual(d.getElementById('update-link').href, update.url);
  assert.strictEqual(d.getElementById('update-link').textContent, 'Vedi la release');
});

test('no banner when up to date, or when there is nothing stored', async () => {
  assert.strictEqual((await openPopup({ local: { update }, version: '1.8.0' })).d.getElementById('update').hidden, true);
  assert.strictEqual((await openPopup({ local: {} })).d.getElementById('update').hidden, true);
});

test('dismissing hides the banner and remembers the version', async () => {
  const { d, store } = await openPopup({ local: { update } });
  d.getElementById('update-dismiss').click();
  await new Promise(r => setTimeout(r, 20));
  assert.strictEqual(d.getElementById('update').hidden, true);
  assert.strictEqual(store.dismissedUpdate, '1.8.0');
});
