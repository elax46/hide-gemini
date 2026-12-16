const test = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');
const { read, json } = require('./helpers');

function sandbox(extra = {}) {
  const ctx = vm.createContext({ console, Date, Promise, setTimeout, ...extra });
  vm.runInContext(read('js/update.js'), ctx);
  return ctx;
}

test('version parsing and comparison', () => {
  const c = sandbox();
  assert.deepStrictEqual(Array.from(c.hgParseVersion('v1.7.2')), [1, 7, 2]);
  assert.strictEqual(c.hgParseVersion('1.7'), null);
  assert.strictEqual(c.hgParseVersion('1.7.0-beta'), null);
  assert.ok(c.hgIsNewer('1.7.1', '1.7.0'));
  assert.ok(c.hgIsNewer('1.10.0', '1.9.9'));   // numbers, not text
  assert.ok(c.hgIsNewer('2.0.0', '1.99.99'));
  assert.ok(!c.hgIsNewer('1.7.0', '1.7.0'));
  assert.ok(!c.hgIsNewer('1.6.9', '1.7.0'));
  assert.ok(!c.hgIsNewer('garbage', '1.7.0'));
});

test('repository is read only from a plain github.com address', () => {
  const c = sandbox();
  assert.strictEqual(c.hgRepoFromUrl('https://github.com/elax46/hide-gemini'), 'elax46/hide-gemini');
  assert.strictEqual(c.hgRepoFromUrl('https://github.com/elax46/hide-gemini/'), 'elax46/hide-gemini');
  assert.strictEqual(c.hgRepoFromUrl('https://evil.example/elax46/hide-gemini'), null);
  assert.strictEqual(c.hgRepoFromUrl('https://github.com/elax46'), null);
  assert.strictEqual(c.hgRepoFromUrl(undefined), null);
});

test('a release address outside the repository is ignored', () => {
  const c = sandbox();
  const ok = 'https://github.com/a/b/releases/tag/v1.0.1';
  assert.strictEqual(c.hgReleaseUrl('a/b', ok), ok);
  assert.strictEqual(c.hgReleaseUrl('a/b', 'https://evil.example/x'), 'https://github.com/a/b/releases/latest');
  assert.strictEqual(c.hgReleaseUrl('a/b', 'https://github.com/other/repo/releases/tag/v9.9.9'), 'https://github.com/a/b/releases/latest');
  assert.strictEqual(c.hgReleaseUrl('a/b', undefined), 'https://github.com/a/b/releases/latest');
});

test('an update is announced until it is dismissed or installed', () => {
  const c = sandbox();
  const update = { latest: '1.8.0', url: 'u' };
  assert.strictEqual(c.hgPendingUpdate({ update }, '1.7.0'), update);
  assert.strictEqual(c.hgPendingUpdate({ update, dismissedUpdate: '1.8.0' }, '1.7.0'), null);
  assert.strictEqual(c.hgPendingUpdate({ update, dismissedUpdate: '1.7.5' }, '1.7.0'), update);  // a newer one returns
  assert.strictEqual(c.hgPendingUpdate({ update }, '1.8.0'), null);
  assert.strictEqual(c.hgPendingUpdate({}, '1.7.0'), null);
});

// ---- the background script, with a fake browser and a fake GitHub ----
function runBackground({ version = '1.7.0', answer, syncStore = {}, localStore = {}, homepage = 'https://github.com/elax46/hide-gemini' }) {
  const state = { badge: null, color: null, alarm: null, cleared: false, fetched: [], listeners: {} };
  const area = store => ({
    get: async keys => {
      if (Array.isArray(keys)) return Object.fromEntries(keys.filter(k => k in store).map(k => [k, store[k]]));
      if (typeof keys === 'string') return keys in store ? { [keys]: store[keys] } : {};
      return { ...keys, ...store };
    },
    set: async obj => Object.assign(store, obj),
    remove: async k => { delete store[k]; }
  });
  const on = name => ({ addListener: fn => { state.listeners[name] = fn; } });
  const api = {
    runtime: { getManifest: () => ({ version, homepage_url: homepage }), onInstalled: on('installed'), onStartup: on('startup') },
    storage: { sync: area(syncStore), local: area(localStore), onChanged: on('changed') },
    action: { setBadgeText: async ({ text }) => { state.badge = text; }, setBadgeBackgroundColor: async ({ color }) => { state.color = color; } },
    alarms: {
      get: async () => state.alarm, create: (name, info) => { state.alarm = { name, ...info }; },
      clear: async () => { state.alarm = null; state.cleared = true; }, onAlarm: on('alarm')
    }
  };
  const fetch = async url => {
    state.fetched.push(url);
    if (answer instanceof Error) throw answer;
    return answer;
  };
  const ctx = sandbox({ chrome: api, fetch });
  vm.runInContext(read('js/background.js'), ctx);
  return { state, syncStore, localStore };
}
const release = (tag, url) => ({ ok: true, json: async () => ({ tag_name: tag, html_url: url }) });

test('a newer release puts a badge on the icon and is stored', async () => {
  const { state, localStore } = runBackground({ answer: release('v1.8.0', 'https://github.com/elax46/hide-gemini/releases/tag/v1.8.0') });
  await state.listeners.installed();
  assert.deepStrictEqual(state.fetched, ['https://api.github.com/repos/elax46/hide-gemini/releases/latest']);
  assert.strictEqual(state.badge, 'NEW');
  assert.strictEqual(localStore.update.latest, '1.8.0');
  assert.strictEqual(localStore.update.url, 'https://github.com/elax46/hide-gemini/releases/tag/v1.8.0');
  assert.ok(state.alarm, 'a daily alarm is scheduled');
  assert.strictEqual(state.alarm.periodInMinutes, 1440);
});

test('no badge when the installed version is the latest', async () => {
  const { state } = runBackground({ version: '1.8.0', answer: release('v1.8.0') });
  await state.listeners.installed();
  assert.strictEqual(state.badge, '');
});

test('failures are silent: 404, rate limit, offline, garbage', async () => {
  for (const answer of [{ ok: false, status: 404 }, { ok: false, status: 403 }, new Error('offline'), release('nightly')]) {
    const { state, localStore } = runBackground({ answer });
    await state.listeners.installed();
    assert.strictEqual(state.badge, '', String(answer));
    assert.strictEqual(localStore.update, undefined);
  }
});

test('dismissing hides the badge until an even newer release appears', async () => {
  const { state, localStore } = runBackground({ answer: release('v1.8.0') });
  await state.listeners.installed();
  assert.strictEqual(state.badge, 'NEW');
  localStore.dismissedUpdate = '1.8.0';
  await state.listeners.changed({ dismissedUpdate: {} }, 'local');
  assert.strictEqual(state.badge, '');
});

test('turned off in the options: no request, no alarm, no badge', async () => {
  const { state, localStore } = runBackground({ answer: release('v9.9.9'), syncStore: { updateCheck: false }, localStore: { update: { latest: '9.9.9', url: 'x', checkedAt: 0 } } });
  await state.listeners.installed();
  assert.deepStrictEqual(state.fetched, []);
  assert.strictEqual(state.alarm, null);
  assert.strictEqual(state.badge, '');
  assert.strictEqual(localStore.update, undefined);
});

test('startup does not ask GitHub again within six hours', async () => {
  const fresh = { latest: '1.8.0', url: 'https://github.com/elax46/hide-gemini/releases/latest', checkedAt: Date.now() - 60 * 60 * 1000 };
  const { state } = runBackground({ answer: release('v1.9.0'), localStore: { update: fresh } });
  await state.listeners.startup();
  assert.deepStrictEqual(state.fetched, []);
  assert.strictEqual(state.badge, 'NEW');
});

test('no repository address: nothing is requested', async () => {
  const { state } = runBackground({ answer: release('v1.8.0'), homepage: null });
  await state.listeners.installed();
  assert.deepStrictEqual(state.fetched, []);
});
