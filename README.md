<p align="center">
  <img src="icons/logo-1024.png" width="128" height="128" alt="AI Chat Toolkit logo">
</p>

<h1 align="center">AI Chat Toolkit</h1>

<p align="center">
  One Chromium extension for working with AI chats: export, branch tree, usage tracking,<br>
  for Claude, ChatGPT, Gemini, Grok and Perplexity.
</p>

<p align="center">
  <img alt="Manifest V3" src="https://img.shields.io/badge/Manifest-V3-5b5bd6">
  <img alt="Chrome, Edge, Brave, Opera, Vivaldi" src="https://img.shields.io/badge/Chromium-111%2B-22e4ff">
  <img alt="License MIT" src="https://img.shields.io/badge/license-MIT-7b5cff">
  <img alt="No tracking" src="https://img.shields.io/badge/telemetry-none-2f8a4f">
</p>

<p align="center">
  <img src="docs/popup-claude-light.png" width="330" alt="Popup on a Claude chat, light theme">
  &nbsp;
  <img src="docs/popup-chatgpt-dark.png" width="330" alt="Popup on a ChatGPT chat, dark theme">
</p>

## Features

| | Feature | Works on |
|---|---|---|
| ⬇️ | **Export this chat**: Markdown, JSON, plain text (Claude) or Markdown, JSON, SDOC, one ZIP (others) | All five |
| 📋 | **Copy as Markdown** straight to the clipboard | All five |
| ⌨️ | **Alt+Shift+E** exports the open chat without opening the popup | All five |
| 📚 | **Whole library**: browse every Claude chat, download all of them, or one project, as a ZIP | Claude |
| 🔎 | **Find a chat** by title or project and jump to it | Claude |
| 🌳 | **Branch tree** (Alt+B): every edit and retry drawn as a tree, jump to any branch | Claude |
| 🗄️ | **Vault**: keeps every document, file, upload and reply from every branch, on your computer | Claude |
| 📊 | **Usage**: token count, cache timer, 5-hour and weekly usage bars with reset times | Claude |
| 📎 | **Attachments and project export** for ChatGPT | ChatGPT |
| 🌗 | **Light, dark or system theme** across the popup, settings, library and vault | Everywhere |

## Install

The extension is not in the Chrome Web Store yet. Install it unpacked:

1. Download this repository (**Code → Download ZIP**) and unzip it, or `git clone` it.
2. Open `chrome://extensions` (Edge: `edge://extensions`, Brave: `brave://extensions`).
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the folder that contains `manifest.json`.
5. Reload any AI chat tabs that were already open.

To update later: replace the folder, then click ↻ on the extension card.

## How to use

1. Open a chat on Claude, ChatGPT, Gemini, Grok or Perplexity.
2. Click the toolkit icon. The AI of the current tab is picked for you (marked **HERE**).
3. Press **Download**, or **Copy as Markdown**.

| Shortcut | Does |
|---|---|
| `Alt+Shift+E` | Export the open chat (any supported AI) |
| `Alt+B` | Show or hide the Claude branch tree |

Change shortcuts at `chrome://extensions/shortcuts`.

## Privacy

No server, no account, no analytics, no tracking. Chats are read with the login you already
have, and files go to your Downloads folder. Every permission is explained in
[PRIVACY.md](PRIVACY.md) and on the extension's Settings page.

## Project layout

```
manifest.json         permissions, scripts, popup, settings page
background.js         loads each feature's background code into one service worker
popup/                the toolbar popup (AI picker + one screen per AI)
settings/             settings page with a sidebar
shared/               theme switch, design tokens, export options, shortcut handler
features/export/      Claude export and library
features/tree/        Branch tree and vault
features/counter/     Usage counter
features/multisite/   Export for ChatGPT, Gemini, Grok, Perplexity
icons/                extension icons and the logo (SVG + 1024 px PNG)
LICENSES/             license texts of every bundled project
tools/assemble.js     script that built features/ from the original extensions (v0.1 base)
```

## Status and known limits

- **Version 0.2.2, early release.** The merged extension works in Chrome. The popup, exports, usage bars, branch jump and Alt+Shift+E pass automated tests against a simulated claude.ai; the ChatGPT, Gemini, Grok and Perplexity exporters have not been re-tested since the merge.
- The Claude features use claude.ai's **internal web API**, which is not public and can change
  without notice. When Claude changes it, a feature can break until it is updated here.
- The other-AI exporters read the page itself, so very long chats need the tab kept in front
  while the exporter scrolls.

## Credits

AI Chat Toolkit is built on these open-source projects. Thank you to their authors.

| Part | Author(s) | License |
|---|---|---|
| [Claude Exporter](https://github.com/agoramachina/claude-exporter) (base of Claude export), forked from [Claude Conversation Exporter](https://github.com/socketteer/Claude-Conversation-Exporter) | agoramachina; socketteer | MIT |
| Claude Counter | Claude Counter contributors | MIT |
| [gpt-tokenizer](https://github.com/niieani/gpt-tokenizer) | Bazyli Brzoska | MIT |
| [ChatVault Exporter](https://github.com/nathanspear/ChatVault-Exporter-Chrome-Extension) | Nathan Spear and contributors | MIT |
| [JSZip](https://stuk.github.io/jszip/) | Stuart Knightley and contributors | MIT (dual MIT/GPLv3) |
| Fraunces, IBM Plex fonts | The Fraunces Project Authors; IBM Corp. | SIL OFL 1.1 |
| Claude Branch Tree, hub, settings, theme system, logo | Architect-Of-Infinity | MIT |

Details of what was changed in each part: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Not affiliated with or endorsed by Anthropic, OpenAI, Google, xAI or Perplexity.

## License

[MIT](LICENSE) © 2026 Architect-Of-Infinity. Bundled projects keep their own licenses
(see [`LICENSES/`](LICENSES/)).
