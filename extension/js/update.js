// Helpers for the update check, shared by the background script, the popup
// and the tests. Pure functions: no browser APIs here.

// "1.7.2" or "v1.7.2" -> [1, 7, 2]; anything else -> null.
function hgParseVersion(text) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(text).trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

function hgIsNewer(candidate, current) {
  const a = hgParseVersion(candidate);
  const b = hgParseVersion(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

// "https://github.com/owner/repo" -> "owner/repo"; anything else -> null.
function hgRepoFromUrl(url) {
  const m = /^https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/.exec(url || '');
  return m ? `${m[1]}/${m[2]}` : null;
}

// The address of a release page. The API answer is untrusted, so only an
// address inside the repository's own releases is used.
function hgReleaseUrl(repo, htmlUrl) {
  const prefix = `https://github.com/${repo}/releases/`;
  return typeof htmlUrl === 'string' && htmlUrl.startsWith(prefix)
    ? htmlUrl
    : `https://github.com/${repo}/releases/latest`;
}

// state = { update: { latest, url }, dismissedUpdate }, as kept in storage.local.
// Returns the update to announce, or null.
function hgPendingUpdate(state, currentVersion) {
  const update = state && state.update;
  if (!update || !hgIsNewer(update.latest, currentVersion)) return null;
  if (state.dismissedUpdate === update.latest) return null;
  return update;
}
