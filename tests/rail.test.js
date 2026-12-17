// The google.com left-rail detection, run against a fake layout
// (jsdom has no layout engine, so the boxes are supplied by hand).
const test = require('node:test');
const assert = require('node:assert');
const { JSDOM } = require('jsdom');
const { read } = require('./helpers');

const rect = (l, t, w, h) => ({ left: l, top: t, width: w, height: h, right: l + w, bottom: t + h });

function open({ cache = null, cacheKey = null, measurable = true, pushed = true, path = '/', railWidth = 108 } = {}) {
  const dom = new JSDOM(
    '<body><div id="app"><div id="rail"><a href="/"></a></div><div id="main"></div></div></body>',
    { url: 'https://www.google.it' + path, runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  w.innerHeight = 1000; w.innerWidth = 1400;
  // Real browsers have CSS.escape; older jsdom versions do not.
  if (!w.CSS) w.CSS = { escape: v => String(v).replace(/[^\w-]/g, c => '\\' + c) };
  if (cache) w.localStorage.setItem(cacheKey || (path.startsWith('/search') ? 'hg-rail:results' : 'hg-rail:home'), cache);
  w.chrome = {
    i18n: { getMessage: k => k, getUILanguage: () => 'it' },
    storage: {
      sync: { get: async () => ({}), set: async () => {} },
      local: { get: async () => ({}), set: async () => {} },
      onChanged: { addListener() {} }
    },
    runtime: { onMessage: { addListener() {} } }
  };
  const d = w.document;
  d.getElementById('rail').getBoundingClientRect = () => measurable ? rect(0, 0, railWidth, 1000) : rect(0, 0, 0, 0);
  d.getElementById('main').getBoundingClientRect = () => rect(railWidth, 0, 1400 - railWidth, 1000);
  d.getElementById('app').getBoundingClientRect = () => rect(0, 0, 1400, 1000);
  d.body.getBoundingClientRect = () => rect(0, 0, 1400, 1000);
  if (pushed) d.getElementById('main').style.marginLeft = railWidth + 'px';
  for (const f of ['js/defaults.js', 'js/rules.js', 'js/i18n.js', 'js/content.js']) w.eval(read(f));
  const cssAtStart = d.getElementById('hg-style').textContent;
  return new Promise(resolve => setTimeout(() => resolve({ w, d, cssAtStart }), 300));
}

test('finds the rail and the space reserved for it', async () => {
  const { d, w } = await open();
  assert.strictEqual(d.getElementById('rail').dataset.hgSidebar, '1');
  assert.strictEqual(d.getElementById('main').dataset.hgShift, 'margin-left');
  assert.ok(w.localStorage.getItem('hg-rail:home'), 'selector is cached for the next visit');
});

test('finds the rail when nothing was pushed aside', async () => {
  const { d } = await open({ pushed: false });
  assert.strictEqual(d.getElementById('rail').dataset.hgSidebar, '1');
  assert.strictEqual(d.getElementById('main').dataset.hgShift, undefined);
});

test('second visit hides the rail from the first frame', async () => {
  const first = await open();
  const cache = first.w.localStorage.getItem('hg-rail:home');
  const second = await open({ cache, measurable: false });
  assert.match(second.cssAtStart, /#rail \{ display: none !important; \}/);
  assert.match(second.cssAtStart, /#main \{ margin-left: 0 !important; \}/);
  assert.strictEqual(second.d.getElementById('rail').dataset.hgSidebar, '1');
});

test('an expired cache is ignored', async () => {
  const old = JSON.stringify({ rail: '#rail', shifts: [], at: Date.now() - 8 * 24 * 3600 * 1000 });
  const { cssAtStart } = await open({ cache: old });
  assert.doesNotMatch(cssAtStart, /#rail \{ display: none/);
});

test('also finds the rail on the results page', async () => {
  const { d, w } = await open({ path: '/search?q=ciao' });
  assert.strictEqual(d.getElementById('rail').dataset.hgSidebar, '1');
  assert.strictEqual(d.getElementById('main').dataset.hgShift, 'margin-left');
  assert.ok(w.localStorage.getItem('hg-rail:results'));
  assert.strictEqual(w.localStorage.getItem('hg-rail:home'), null);
});

test('a narrow rail is found too', async () => {
  const { d } = await open({ path: '/search?q=ciao', railWidth: 28 });
  assert.strictEqual(d.getElementById('rail').dataset.hgSidebar, '1');
});

test('home and results keep separate caches', async () => {
  const home = await open();
  const homeCache = home.w.localStorage.getItem('hg-rail:home');
  const results = await open({ path: '/search?q=ciao', cache: homeCache, cacheKey: 'hg-rail:home', measurable: false });
  assert.doesNotMatch(results.cssAtStart, /#rail \{ display: none/);   // the home cache is not used on results
});

test('other google.com pages are left alone', async () => {
  for (const path of ['/travel', '/finance', '/maps', '/search/about']) {
    const { d } = await open({ path });
    assert.strictEqual(d.getElementById('rail').dataset.hgSidebar, undefined, path);
  }
});
