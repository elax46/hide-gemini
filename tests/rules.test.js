const test = require('node:test');
const assert = require('node:assert');
const { JSDOM } = require('jsdom');
const { loadShared } = require('./helpers');

const shared = loadShared();
const doc = new JSDOM('<body></body>').window.document;

test('every CSS selector in rules.js is valid', () => {
  for (const [site, features] of Object.entries(shared.HG_RULES)) {
    for (const [key, selectors] of Object.entries(features)) {
      for (const sel of selectors) {
        assert.doesNotThrow(() => doc.querySelector(sel), `${site}.${key}: ${sel}`);
      }
    }
  }
});

test('every rule key is a known setting', () => {
  for (const [site, features] of Object.entries(shared.HG_RULES)) {
    for (const key of Object.keys(features)) {
      assert.ok(key in shared.HG_DEFAULTS, `${site}.${key} is missing from HG_DEFAULTS`);
    }
  }
});

test('every setting is used by at least one site', () => {
  const used = new Set(Object.values(shared.HG_RULES).flatMap(f => Object.keys(f)));
  for (const key of Object.keys(shared.HG_DEFAULTS)) {
    assert.ok(used.has(key), `${key} is in HG_DEFAULTS but no site has rules for it`);
  }
});

test('hgSiteFor maps every Google host to a rule set', () => {
  for (const host of ['docs.google.com', 'drive.google.com', 'mail.google.com', 'chat.google.com',
    'meet.google.com', 'calendar.google.com', 'www.youtube.com', 'www.google.it', 'www.google.co.uk']) {
    assert.ok(shared.HG_RULES[shared.hgSiteFor(host)], host);
  }
});
