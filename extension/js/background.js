// Checks GitHub once a day for a newer release and puts a "NEW" badge on the
// toolbar icon. Only a plain request to api.github.com is made; nothing about
// the user is sent. It can be switched off in the options.
//
// Chrome and Edge run this as a service worker (importScripts below). Firefox
// and Safari load js/update.js first through the manifest's background.scripts.
if (typeof importScripts === 'function') importScripts('update.js');

const api = globalThis.browser ?? globalThis.chrome;
const ALARM = 'hg-update-check';
const DAY_MINUTES = 24 * 60;
const MIN_GAP_MS = 6 * 60 * 60 * 1000;  // do not ask GitHub more often than this

async function updatesEnabled() {
  const { updateCheck } = await api.storage.sync.get({ updateCheck: true });
  return updateCheck !== false;
}

async function showBadge() {
  const state = await api.storage.local.get(['update', 'dismissedUpdate']);
  const pending = hgPendingUpdate(state, api.runtime.getManifest().version);
  const show = !!pending && await updatesEnabled();
  await api.action.setBadgeText({ text: show ? 'NEW' : '' });
  if (show) await api.action.setBadgeBackgroundColor({ color: '#d93025' });
}

async function checkNow(force) {
  if (!await updatesEnabled()) {
    await api.storage.local.remove('update');
    return showBadge();
  }
  const repo = hgRepoFromUrl(api.runtime.getManifest().homepage_url);
  if (!repo) return;

  const { update } = await api.storage.local.get('update');
  if (!force && update && Date.now() - update.checkedAt < MIN_GAP_MS) return showBadge();

  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store'
    });
    // 404 until the first release exists, 403/429 when GitHub rate-limits.
    if (res.ok) {
      const release = await res.json();
      const latest = String(release.tag_name || '').replace(/^v/i, '');
      if (hgParseVersion(latest)) {
        await api.storage.local.set({
          update: { latest, url: hgReleaseUrl(repo, release.html_url), checkedAt: Date.now() }
        });
      }
    }
  } catch { /* offline: the next alarm tries again */ }
  return showBadge();
}

async function ensureAlarm() {
  if (!await updatesEnabled()) { await api.alarms.clear(ALARM); return; }
  if (!await api.alarms.get(ALARM)) {
    api.alarms.create(ALARM, { delayInMinutes: 1, periodInMinutes: DAY_MINUTES });
  }
}

api.runtime.onInstalled.addListener(async () => { await ensureAlarm(); await checkNow(true); });
api.runtime.onStartup.addListener(async () => { await ensureAlarm(); await checkNow(false); });
api.alarms.onAlarm.addListener(alarm => { if (alarm.name === ALARM) checkNow(false); });
api.storage.onChanged.addListener(async (changes, area) => {
  if (area === 'sync' && changes.updateCheck) { await ensureAlarm(); await checkNow(true); }
  if (area === 'local' && changes.dismissedUpdate) await showBadge();
});
