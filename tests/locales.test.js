const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { EXT, read, json, loadShared } = require('./helpers');

const LOCALES = path.join(EXT, '_locales');
const langs = fs.readdirSync(LOCALES);
const en = json('_locales/en/messages.json');

test('English is present and is the default locale', () => {
  assert.strictEqual(json('manifest.json').default_locale, 'en');
});

test('every locale has exactly the same keys as English', () => {
  for (const lang of langs) {
    const m = json(`_locales/${lang}/messages.json`);
    assert.deepStrictEqual(Object.keys(m).sort(), Object.keys(en).sort(), lang);
  }
});

test('placeholders are present exactly where English has them', () => {
  for (const lang of langs) {
    const m = json(`_locales/${lang}/messages.json`);
    for (const [key, entry] of Object.entries(en)) {
      const expected = 'placeholders' in entry;
      assert.strictEqual('placeholders' in m[key], expected, `${lang}.${key}`);
      if (expected) assert.match(m[key].message, /\$P1\$/, `${lang}.${key}`);
    }
  }
});

test('no empty messages', () => {
  for (const lang of langs) {
    const m = json(`_locales/${lang}/messages.json`);
    for (const [key, entry] of Object.entries(m)) {
      assert.ok(entry.message.trim(), `${lang}.${key}`);
    }
  }
});

test('every setting has a name in the interface', () => {
  const { HG_DEFAULTS } = loadShared();
  for (const key of Object.keys(HG_DEFAULTS)) assert.ok(en['l_' + key], `l_${key}`);
});

test('every string used in the code exists', () => {
  const files = ['js/content.js', 'popup/popup.js', 'popup/popup.html', 'options/options.js', 'options/options.html'];
  for (const file of files) {
    const src = read(file);
    for (const [, key] of src.matchAll(/hgT\('([A-Za-z0-9_]+)'/g)) if (!key.endsWith('_')) assert.ok(en[key], `${file}: ${key}`);
    for (const [, key] of src.matchAll(/data-i18n="([A-Za-z0-9_]+)"/g)) assert.ok(en[key], `${file}: ${key}`);
  }
});

test('manifest __MSG_ names exist', () => {
  for (const [, key] of JSON.stringify(json('manifest.json')).matchAll(/__MSG_(\w+)__/g)) {
    assert.ok(en[key], key);
  }
});
