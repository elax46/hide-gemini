// Localisation helpers, shared by the content script, popup and options page.
// Strings live in _locales/<lang>/messages.json (English is the fallback).
var HG_API = globalThis.browser ?? globalThis.chrome;

function hgT(key, ...subs) {
  return HG_API.i18n.getMessage(key, subs.map(String)) || key;
}

// Fills every [data-i18n] element and sets the page language and direction.
function hgLocalize() {
  const html = document.documentElement;
  html.lang = HG_API.i18n.getUILanguage();
  html.dir = HG_API.i18n.getMessage('@@bidi_dir') || 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = hgT(el.dataset.i18n);
  });
}
