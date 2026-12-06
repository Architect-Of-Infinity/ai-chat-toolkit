// One-time assembler: copies the four original extensions into ai-chat-toolkit/
// and applies the small path / message-name patches needed to run them together.
// The originals are only READ, never written.
'use strict';
const fs = require('fs'), path = require('path');
const SRC = process.argv[2];
const OUT = path.join(SRC, 'ai-chat-toolkit');
// Usage: node assemble.js <folder that holds the four original extension folders>
if (fs.existsSync(path.join(OUT, 'features'))) throw new Error('features/ already exists in ' + OUT + ' - refusing to overwrite');
fs.mkdirSync(OUT, { recursive: true });

function cp(from, to, exclude) {
  const root = path.join(SRC, from);
  fs.cpSync(root, path.join(OUT, to), {
    recursive: true,
    filter: (s) => { const rel = path.relative(root, s).replace(/\\/g, '/'); return !exclude.some((re) => re.test(rel)); },
  });
}
cp('claude-exporter-chrome', 'features/export', [/^manifest\.json$/, /^backup-v/]);
cp('claude-branch-tree-2.2.0', 'features/tree', [/^manifest\.json$/]);
cp('claude-counter-0.5.8', 'features/counter', [/^manifest\.json$/, /^userscript/]);
cp('ChatVault-Exporter-Chrome-Extension-main', 'features/multisite', [/^manifest\.json$/, /^test-filename\.js$/]);

const log = [];
// Replace `from` with `to` exactly `count` times, or stop the build.
function patch(rel, from, to, count) {
  const f = path.join(OUT, rel);
  let s = fs.readFileSync(f, 'utf8');
  const n = s.split(from).length - 1;
  if (n !== count) throw new Error(`${rel}: expected ${count}x ${JSON.stringify(from)}, found ${n}`);
  s = s.split(from).join(to);
  fs.writeFileSync(f, s);
  log.push(`${rel}: ${count}x ${from.slice(0, 60)}`);
}

// --- Claude Exporter: file paths now live under features/export/ ---
const EXP_FILES = "['jszip.min.js', 'utils.js', 'content.js']";
const EXP_FILES_NEW = "['features/export/jszip.min.js', 'features/export/utils.js', 'features/export/content.js']";
patch('features/export/background.js', EXP_FILES, EXP_FILES_NEW, 2);
patch('features/export/popup.js', EXP_FILES, EXP_FILES_NEW, 1);
patch('features/export/browse.js', `const CONTENT_SCRIPT_FILES = ${EXP_FILES};`, `const CONTENT_SCRIPT_FILES = ${EXP_FILES_NEW};`, 1);
patch('features/export/browse.js', "chrome.runtime.getURL('options.html')", "chrome.runtime.getURL('features/export/options.html')", 2);
patch('features/export/popup.js', "chrome.runtime.getURL('browse.html')", "chrome.runtime.getURL('features/export/browse.html')", 1);

// --- Branch Tree: vault path; the toolbar click now opens the hub popup instead ---
patch('features/tree/src/background.js', "chrome.runtime.getURL('vault/vault.html'", "chrome.runtime.getURL('features/tree/vault/vault.html'", 2);
patch('features/tree/src/background.js', "chrome.action.onClicked.addListener((tab) => toggleIn(tab));",
  "// [AI Chat Toolkit] The toolbar icon opens the hub popup, so onClicked never fires.\n// The hub's Tree tab and Alt+B send the same toggle instead.\n// chrome.action.onClicked.addListener((tab) => toggleIn(tab));", 1);
patch('features/tree/options/options.js', "chrome.runtime.getURL('vault/vault.html')", "chrome.runtime.getURL('features/tree/vault/vault.html')", 1);

// --- Claude Counter: fallback injection path ---
patch('features/counter/src/content/bridge-client.js', "runtime.getURL('src/injected/bridge.js')", "runtime.getURL('features/counter/src/injected/bridge.js')", 1);

// --- ChatVault: paths, and "cv_" prefix on tab message names so they can't
//     collide with Claude Exporter's (both answered 'ping' before) ---
const MS = 'features/multisite/';
patch(MS + 'background.js', "importScripts('attachment-url-allowlist.js');", "importScripts('features/multisite/attachment-url-allowlist.js');", 1);
patch(MS + 'background.js', "importScripts('jszip.min.js');", "importScripts('features/multisite/jszip.min.js');", 1);
patch(MS + 'background.js', "importScripts('filename-builder.js');", "importScripts('features/multisite/filename-builder.js');", 1);
patch(MS + 'background.js', "const OFFSCREEN_DOCUMENT_PATH = 'offscreen.html';", "const OFFSCREEN_DOCUMENT_PATH = 'features/multisite/offscreen.html';", 1);
patch(MS + 'background.js', "action: 'waitForConversation'", "action: 'cv_waitForConversation'", 1);
patch(MS + 'background.js', "action: 'extract'", "action: 'cv_extract'", 1);
for (const a of ['detect', 'extract', 'ping', 'waitForConversation', 'discoverProjects', 'discoverChats', 'getCurrentProject', 'listChatGPTAttachments'])
  patch(MS + 'content.js', `message.action === '${a}'`, `message.action === 'cv_${a}'`, 1);
for (const [a, n] of [['detect', 1], ['extract', 1], ['listChatGPTAttachments', 1], ['getCurrentProject', 1], ['discoverChats', 1]])
  patch(MS + 'popup.js', `action: '${a}'`, `action: 'cv_${a}'`, n);
// Wrap ChatVault's content script in its own scope: on claude.ai it shares a
// global scope with Claude Exporter, and both define a function downloadFile().
{
  const f = path.join(OUT, MS + 'content.js');
  const s = fs.readFileSync(f, 'utf8');
  fs.writeFileSync(f, "// [AI Chat Toolkit] Wrapped in a function so its top-level names (e.g. downloadFile)\n// don't overwrite Claude Exporter's, which runs in the same scope on claude.ai.\n(() => {\n" + s + "\n})();\n");
  log.push(MS + 'content.js: wrapped in IIFE');
}

// --- Settings buttons open the matching section of the unified settings page ---
patch('features/export/popup.js', "chrome.runtime.openOptionsPage();", "chrome.tabs.create({ url: chrome.runtime.getURL('settings/settings.html#export') });", 2);
patch('features/tree/src/background.js', "chrome.runtime.openOptionsPage();", "chrome.tabs.create({ url: chrome.runtime.getURL('settings/settings.html#tree') });", 1);

// --- Embedded-mode + theme helpers in each page the hub shows ---
function addHead(rel, tag) {
  const f = path.join(OUT, rel);
  let s = fs.readFileSync(f, 'utf8');
  const i = s.search(/<\/head>/i);
  if (i < 0) throw new Error(rel + ': no </head>');
  s = s.slice(0, i) + tag + '\n' + s.slice(i);
  fs.writeFileSync(f, s);
  log.push(rel + ': + ' + tag);
}
const T = '<script src="/shared/theme.js"></script>';
const E = '<link rel="stylesheet" href="/shared/embed.css">';
for (const p of ['features/export/popup.html', 'features/counter/popup/popup.html', MS + 'popup.html']) { addHead(p, E); addHead(p, T); }
addHead(MS + 'popup.html', '<link rel="stylesheet" href="/features/multisite/popup-dark.css">');
for (const p of ['features/export/options.html', 'features/export/browse.html', 'features/tree/options/options.html', 'features/tree/vault/vault.html']) addHead(p, T);

console.log(log.join('\n'));
console.log('OK');
