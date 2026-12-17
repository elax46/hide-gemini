(function () {
  'use strict';
  const api = globalThis.browser ?? globalThis.chrome;

  hgLocalize();

  // The "note" message marks the part to link as [[...]]. It links to the
  // issue tracker of the repository the package was built from (build.py
  // writes homepage_url into the manifest). Without one, no link is made.
  (function renderNote() {
    const home = (api.runtime.getManifest().homepage_url || '').replace(/\/+$/, '');
    const target = document.getElementById('note');
    const parts = hgT('note').split(/\[\[(.+?)\]\]/);   // text, link, text
    parts.forEach((part, i) => {
      if (i % 2 === 0 || !home) { target.append(part); return; }
      const link = document.createElement('a');
      link.href = home + '/issues/new/choose';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = part;
      target.append(link);
    });
  })();

  // Group titles are product names, so they are not translated.
  const GROUPS = [
    { title: 'Docs, Sheets, Slides', items: ['panel', 'askbutton', 'bottombar', 'refine', 'menus', 'listen', 'sidetools'] },
    { title: 'Google Drive', items: ['drivechip', 'drivemenu'] },
    { title: 'Gmail', items: ['compose', 'gmailsummary', 'smartreply'] },
    { title: 'Google Search', items: ['overview', 'aimode', 'sidebar', 'webonly'] },
    { title: 'Chat, Meet, Calendar', items: ['chatai', 'meetai', 'calendarai'] },
    { title: 'YouTube', items: ['youtubeai'] }
  ];

  const status = document.getElementById('status');
  let timer;
  function flash(msg) {
    status.textContent = msg;
    clearTimeout(timer);
    timer = setTimeout(() => { status.textContent = ''; }, 1500);
  }

  // Elements hidden with the toolbar popup's picker.
  function renderCustom() {
    api.storage.sync.get({ customRules: {} }).then(({ customRules }) => {
      const rows = [];
      for (const [host, selectors] of Object.entries(customRules)) {
        for (const selector of selectors) {
          const row = document.createElement('div');
          row.className = 'rule';
          const text = document.createElement('span');
          text.textContent = host + ': ' + selector;
          const remove = document.createElement('button');
          remove.type = 'button';
          remove.textContent = hgT('remove');
          remove.addEventListener('click', () => {
            const rest = selectors.filter(s => s !== selector);
            const next = { ...customRules, [host]: rest };
            if (!rest.length) delete next[host];
            api.storage.sync.set({ customRules: next }).then(() => flash(hgT('saved')));
          });
          row.append(text, remove);
          rows.push(row);
        }
      }
      const empty = document.createElement('p');
      empty.className = 'desc';
      empty.textContent = hgT('customNone');
      document.getElementById('custom').replaceChildren(...(rows.length ? rows : [empty]));
    });
  }
  renderCustom();
  // Daily check for a newer release on GitHub (js/background.js).
  api.storage.sync.get({ updateCheck: true }).then(({ updateCheck }) => {
    const box = document.getElementById('updates');
    box.checked = updateCheck !== false;
    box.addEventListener('change', () => {
      api.storage.sync.set({ updateCheck: box.checked }).then(() => flash(hgT('saved')));
    });
  });

  api.storage.onChanged.addListener(changes => {
    if (changes.customRules) renderCustom();
  });

  api.storage.sync.get(HG_DEFAULTS).then(stored => {
    const settings = { ...HG_DEFAULTS, ...stored };
    const container = document.getElementById('groups');

    for (const group of GROUPS) {
      const section = document.createElement('section');
      section.className = 'group';
      const h2 = document.createElement('h2');
      h2.textContent = group.title;
      section.appendChild(h2);

      for (const key of group.items) {
        const label = document.createElement('label');
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.checked = !!settings[key];
        box.addEventListener('change', () => {
          api.storage.sync.set({ [key]: box.checked }).then(() => flash(hgT('saved')));
        });
        const text = document.createElement('span');
        text.className = 'name';
        text.textContent = hgT('l_' + key);
        label.append(box, text);
        section.appendChild(label);
      }
      container.appendChild(section);
    }
  });
})();
