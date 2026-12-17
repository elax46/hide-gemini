const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { EXT, json } = require('./helpers');

const manifest = json('manifest.json');

test('version looks like x.y.z', () => {
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
});

test('every file the manifest points to exists', () => {
  const files = [
    ...manifest.content_scripts.flatMap(c => c.js),
    manifest.options_ui.page,
    manifest.action.default_popup,
    ...Object.values(manifest.icons),
  ];
  for (const f of files) assert.ok(fs.existsSync(path.join(EXT, f)), f);
});

test('only the storage and alarms permissions are requested, and no host access', () => {
  assert.deepStrictEqual(manifest.permissions, ['storage', 'alarms']);
  assert.strictEqual(manifest.host_permissions, undefined);
});

test('the update check has a repository to look at and a background script', () => {
  assert.match(manifest.homepage_url, /^https:\/\/github\.com\/[^/]+\/[^/]+$/);
  assert.ok(fs.existsSync(path.join(EXT, manifest.background.service_worker)));
});

test('content scripts run only on Google sites over https', () => {
  for (const c of manifest.content_scripts) {
    for (const m of c.matches) assert.match(m, /^https:\/\/([a-z.]*google\.[a-z.]+|www\.youtube\.com)\//, m);
  }
});
