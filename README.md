# Hide Gemini in Google

<img src="docs/logo.png">

A small browser extension that hides Gemini and AI buttons, panels and prompts in Google Docs, Sheets, Slides, Drive, Gmail, Chat, Meet, Calendar and Search.

The extension is not in any browser's add-on store, so it is installed by hand using the steps below.

## Download

<p align="center">
  <a href="https://github.com/elax46/hide-gemini/releases/latest/download/hide-gemini-chrome.zip"><img src="https://img.shields.io/badge/Chrome-Download-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Download for Chrome"></a>
  <a href="https://github.com/elax46/hide-gemini/releases/latest/download/hide-gemini-edge.zip"><img src="https://img.shields.io/badge/Edge-Download-0078D7?style=for-the-badge&logo=microsoftedge&logoColor=white" alt="Download for Edge"></a>
  <a href="https://github.com/elax46/hide-gemini/releases/latest/download/hide-gemini-firefox.zip"><img src="https://img.shields.io/badge/Firefox-Download-FF7139?style=for-the-badge&logo=firefoxbrowser&logoColor=white" alt="Download for Firefox"></a>
  <a href="https://github.com/elax46/hide-gemini/releases/latest/download/hide-gemini-safari.zip"><img src="https://img.shields.io/badge/Safari-Download-006CFF?style=for-the-badge&logo=safari&logoColor=white" alt="Download for Safari"></a>
</p>

The buttons download the latest version from the [releases page](../../releases/latest). The extension is not in any browser's add-on store, so it is installed by hand using the steps below.

## Features

- **Per-feature toggles** for each thing it hides.
- **Web results only** (optional, off by default): opens Google searches in the plain "Web" view.
- **Toolbar popup** with a master switch, per-site pause and a count of hidden items.
- **Broken-rule warning** when an element that used to be found keeps going missing.
- **Translated interface** in 35 languages (see below), picked automatically from the browser language.
- **Google.com left sidebar** (experimental): removes the narrow column with the Google logo and the new-chat icon on the search home page.
- **Hide an element:** click any other element on a supported page to hide it.

| Where | What it hides |
|---|---|
| Docs, Sheets, Slides | Gemini side panel, "Ask Gemini" button, Docs bottom bar, "Refine" popup button, AI menu entries, "Listen to this tab", Slides AI side buttons |
| Drive | "Ask Gemini" chip and right-click menu entry |
| Gmail | "Help me write", AI summaries, suggested replies |
| Chat | "Ask Gemini", AI summarize buttons |
| Meet | "Ask Gemini", "Take notes with Gemini" |
| Calendar | "Ask Gemini", "Help me schedule" |
| Search | AI Overview, "AI Mode" button and tab, left sidebar on the home page |

## Install

Unzip the download first, and keep the unzipped folder somewhere permanent.

### Chrome

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the unzipped folder.

### Microsoft Edge

1. Open `edge://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder.

### Firefox (121 or newer)

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on**.
3. Choose `manifest.json` inside the unzipped folder.

Firefox removes temporary add-ons when it closes. A permanent install needs a copy signed by Mozilla, which this project does not offer yet.

### Safari

1. In **Safari → Settings → Advanced**, turn on **Show features for web developers**.
2. In **Settings → Developer**, click **Add Temporary Extension** and choose the unzipped folder.
3. In **Settings → Extensions**, enable it and allow it on the Google sites.

Safari removes temporary extensions after a while and when it quits. A permanent install needs a signed app built with Xcode and an Apple Developer account.

## Privacy

The only permission requested is `storage`, used to save your settings. The extension makes no network requests and collects no data. If your browser syncs extension settings, your choices and custom hide rules sync with it.

## Limitations

- It only hides things on screen. It does not turn Gemini off or change what Google does with your data.
- Google can rename page elements at any time, which stops a rule from working.
- Some rules match English labels only (`aria-label` such as "Ask Gemini" or "Help me write"), so they may not work when Google's own interface is in another language. Rules based on class names or `jsname` work in every language.
- The google.com sidebar is found by its shape (a narrow full-height column at the window edge), not by a class name, because Google does not publish one. If it is not removed, or something else disappears, untick it in the options and use "Hide an element".
- Chat is covered at chat.google.com, not the Chat panel inside Gmail.
- With "Web results only" on, the "All" tab also opens the Web view.
- Search is covered on all Google country domains (google.it, google.de, google.co.uk, ...). Only the home page and `/webhp` are checked for the sidebar.

## Languages

Interface strings live in `extension/_locales/<lang>/messages.json`: ar, bg, ca, cs, da, de, el, en, es, fi, fr, he, hi, hr, hu, id, it, ja, ko, ms, nb, nl, no, pl, pt_BR, pt_PT, ro, ru, sk, sv, th, tr, uk, vi, zh_CN, zh_TW. Other languages fall back to English.

To add or fix a language, edit `tools/locales.py` (one list of strings per language, in the order of `KEYS`) and run:

```bash
python3 tools/locales.py
```

The script checks that every language has all strings and the `$1` placeholders in the right messages.

## Build from source

```bash
python3 build.py
```

This writes one zip per browser to `dist/`.

## Credits

This project is a fork and builds on the work of others:

- **Original base (up to 1.4.0):** the extension as shared on the [Linus Tech Tips forum](https://linustechtips.com/), published with the original author's permission.
- **Versions 1.5.0 and 1.6.0:** the features added in these releases come from [Dev-sudoreview/hide-gemini-extension](https://github.com/Dev-sudoreview/hide-gemini-extension)

Some Gmail and Chat selectors come from [Stevo's AI Blocklist](https://github.com/Stevoisiak/Stevos-GenAI-Blocklist) (MIT).

## Disclaimer

This project is not affiliated with or endorsed by Google. Gemini and Google Workspace are trademarks of Google LLC.
