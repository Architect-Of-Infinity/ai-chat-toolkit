// AI Chat Toolkit settings page. Each feature keeps its own original settings
// page; this page shows it inside an iframe under one sidebar, loaded on first visit.
'use strict';
(function () {
  const $ = (s) => document.querySelector(s);
  $('#ver').textContent = 'Version ' + chrome.runtime.getManifest().version;

  function show() {
    const id = (location.hash || '#general').slice(1);
    const target = document.getElementById(id) ? id : 'general';
    for (const s of document.querySelectorAll('.sec')) {
      const on = s.id === target;
      s.classList.toggle('on', on);
      if (on) {
        const f = s.querySelector('iframe[data-src]');
        if (f && !f.src) f.src = f.dataset.src;
      }
    }
    for (const a of document.querySelectorAll('#nav a')) a.classList.toggle('on', a.getAttribute('href') === '#' + target);
  }
  window.addEventListener('hashchange', show);
  show();

  // Theme segmented control
  const seg = $('#themeSeg');
  function drawSeg() {
    const c = window.AICT_THEME.get();
    for (const b of seg.querySelectorAll('button')) b.setAttribute('aria-checked', String(b.dataset.v === c));
  }
  seg.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    window.AICT_THEME.set(b.dataset.v);
    drawSeg();
  });
  window.addEventListener('storage', drawSeg);
  drawSeg();

  for (const b of document.querySelectorAll('[data-open]'))
    b.addEventListener('click', () => chrome.tabs.create({ url: chrome.runtime.getURL(b.dataset.open) }));
  for (const b of document.querySelectorAll('[data-url]'))
    b.addEventListener('click', () => chrome.tabs.create({ url: b.dataset.url }));

  // Permission table (same text as PRIVACY.md)
  const PERMS = [
    ['storage', 'Settings, usage cache, tree labels and export history, kept in this browser.'],
    ['unlimitedStorage', 'The document vault can grow past the normal 10 MB limit.'],
    ['activeTab, tabs', 'Know which site the current tab is on; the exporters open and step through chat tabs for batch export.'],
    ['scripting', 'Re-attach the exporter to a claude.ai tab that was open before install; read ChatGPT attachment links.'],
    ['downloads', 'Save exports and attachments to your Downloads folder.'],
    ['offscreen', 'Build large export files (the background worker cannot create file links itself).'],
    ['notifications', 'Optional "batch export finished" notice.'],
    ['clipboardRead', 'Other AIs export may click a site\'s own Copy button and read the result to get exact text. This replaces what you had copied.'],
    ['claude.ai', 'All Claude features. Uses your existing login; nothing is sent anywhere else.'],
    ['chatgpt.com, chat.openai.com, *.oaiusercontent.com', 'Export ChatGPT chats and download their attachments.'],
    ['gemini.google.com, grok.com, x.com/i/grok, perplexity.ai', 'Export chats on those sites.'],
  ];
  const t = $('#permTable');
  const head = t.insertRow();
  for (const h of ['Permission', 'Why']) { const th = document.createElement('th'); th.textContent = h; head.appendChild(th); }
  for (const [p, why] of PERMS) {
    const r = t.insertRow();
    const c1 = r.insertCell(); const code = document.createElement('code'); code.textContent = p; c1.appendChild(code);
    r.insertCell().textContent = why;
  }
})();
