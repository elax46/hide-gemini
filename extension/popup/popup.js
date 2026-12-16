(function () {
  'use strict';
  const api = globalThis.browser ?? globalThis.chrome;
  const $ = id => document.getElementById(id);
  let tabId;
  hgLocalize();
  let host;

  const ask = msg => api.tabs.sendMessage(tabId, msg);

  async function render() {
    const settings = await api.storage.sync.get(HG_STORED);
    $('enabled').checked = settings.enabled;

    let report;
    try { report = await ask({ type: 'hg-report' }); } catch { /* no content script here */ }
    $('unsupported').hidden = !!report;
    $('page').hidden = !report;
    if (!report) return;

    host = report.host;
    $('pause-label').textContent = hgT('pauseOn', host);
    $('paused').checked = report.paused;

    const active = report.enabled && !report.paused;
    const total = report.features.reduce((n, f) => n + (f.on ? f.count : 0), report.custom.count);
    $('summary').textContent = active ? hgT('hiddenCount', total) : hgT('nothingHidden');

    const broken = report.features.filter(f => f.on && f.broken);
    $('warning').hidden = !active || !broken.length;
    $('warning').textContent = hgT('mayBroken', broken.map(f => hgT('l_' + f.key)).join(', '));

    $('features').replaceChildren(...report.features.map(f => {
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = f.on;
      box.addEventListener('change', () => save({ [f.key]: box.checked }));
      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = hgT('l_' + f.key);
      const badge = document.createElement('span');
      badge.className = f.broken ? 'badge broken' : 'badge';
      badge.textContent = f.broken ? hgT('badgeCheck') : f.count ? hgT('found', f.count) : '';
      label.append(box, name, badge);
      return label;
    }));

    $('undo').hidden = !report.custom.rules;
  }

  async function save(values) {
    await api.storage.sync.set(values);
    // Give the page a moment to apply the change before asking for new counts.
    setTimeout(render, 150);
  }

  $('enabled').addEventListener('change', e => save({ enabled: e.target.checked }));

  $('paused').addEventListener('change', async e => {
    const { pausedSites } = await api.storage.sync.get({ pausedSites: {} });
    if (e.target.checked) pausedSites[host] = true;
    else delete pausedSites[host];
    save({ pausedSites });
  });

  $('pick').addEventListener('click', async () => {
    // Picking while paused would hide nothing, so resume first.
    const { pausedSites } = await api.storage.sync.get({ pausedSites: {} });
    delete pausedSites[host];
    await api.storage.sync.set({ enabled: true, pausedSites });
    await ask({ type: 'hg-pick' });
    window.close();
  });

  $('undo').addEventListener('click', async () => {
    const { customRules } = await api.storage.sync.get({ customRules: {} });
    (customRules[host] || []).pop();
    if (!customRules[host]?.length) delete customRules[host];
    save({ customRules });
  });

  $('options').addEventListener('click', e => {
    e.preventDefault();
    api.runtime.openOptionsPage();
  });

  // A newer release was found by the background script (js/background.js).
  async function showUpdate() {
    const state = await api.storage.local.get(['update', 'dismissedUpdate']);
    const pending = hgPendingUpdate(state, api.runtime.getManifest().version);
    $('update').hidden = !pending;
    if (!pending) return;
    $('update-text').textContent = hgT('updateAvailable', pending.latest);
    $('update-link').href = pending.url;
    $('update-dismiss').onclick = async () => {
      await api.storage.local.set({ dismissedUpdate: pending.latest });
      $('update').hidden = true;
    };
  }
  showUpdate();

  api.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
    tabId = tab.id;
    render();
  });
})();
