// AI Chat Toolkit popup (v0.2).
//
// Layout: header -> AI picker -> one screen for the chosen AI -> footer.
// The picker starts on the AI of the current tab. Each screen talks to the
// features' existing content scripts by message, so the export logic itself is
// unchanged from the original extensions:
//   Claude      -> Claude Exporter's content script (ping, detectOrgId,
//                  exportConversation, fetchConversation, loadConversations)
//   other AIs   -> ChatVault's content script (cv_detect, cv_extract)
//   usage bars  -> Claude Counter's cached numbers in chrome.storage.local
//   tree panel  -> Branch Tree's content script (cbt-toggle)
'use strict';
(async function () {
  const $ = (id) => document.getElementById(id);
  const view = $('view');

  // ---------------------------------------------------------------- helpers
  // el('div', {class: 'x', onclick: fn}, child, 'text', …) -> element.
  // Text is always set with textContent, so chat titles can't inject HTML.
  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v; // only used for fixed icon strings below
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : String(k));
    return e;
  }
  const ICON = {
    download: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/></svg>',
    tree: '<svg viewBox="0 0 24 24"><circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="19" r="2"/><path d="M6 7v10M6 12h12v5"/></svg>',
    vault: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 14h3"/></svg>',
    library: '<svg viewBox="0 0 24 24"><path d="M4 5h16M4 12h16M4 19h10"/></svg>',
    open: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
    reload: '<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg>',
    more: '<svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01"/></svg>',
  };
  const icon = (name) => el('span', { html: ICON[name], style: 'display:contents' });
  const button = (label, opts = {}) =>
    el('button', { class: 'btn ' + (opts.cls || ''), onclick: opts.onclick, disabled: opts.disabled, title: opts.title },
      opts.icon ? icon(opts.icon) : null, el('span', {}, label));

  let toastTimer = 0;
  function toast(msg, isError) {
    const t = $('toast');
    t.textContent = msg;
    t.className = 'toast show' + (isError ? ' error' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.className = 'toast'), isError ? 5000 : 2600);
  }
  // Runs fn while the button shows a spinner; reports errors as a red toast.
  async function busy(btn, fn) {
    btn.classList.add('busy');
    try { await fn(); } catch (e) { toast(e.message || String(e), true); }
    finally { btn.classList.remove('busy'); }
  }
  function send(tabId, msg) {
    return new Promise((resolve) => {
      chrome.tabs.sendMessage(tabId, msg, (res) => resolve(chrome.runtime.lastError ? null : res));
    });
  }
  const openPage = (path) => chrome.tabs.create({ url: chrome.runtime.getURL(path) });
  function ago(iso) {
    const ms = Date.now() - new Date(iso).getTime();
    if (!isFinite(ms)) return '';
    const m = Math.round(ms / 60000), h = Math.round(m / 60), d = Math.round(h / 24);
    return m < 60 ? `${Math.max(1, m)} min ago` : h < 24 ? `${h} h ago` : d < 30 ? `${d} d ago` : new Date(iso).toLocaleDateString();
  }
  function until(iso) {
    const ms = new Date(iso).getTime() - Date.now();
    if (!isFinite(ms) || ms <= 0) return 'resetting';
    const m = Math.round(ms / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24);
    return d >= 1 ? `resets in ${d} d ${h % 24} h` : h >= 1 ? `resets in ${h} h ${m % 60} m` : `resets in ${m} m`;
  }

  // ---------------------------------------------------------------- the AIs
  const AIS = [
    { key: 'claude', name: 'Claude', color: '#d97757', home: 'https://claude.ai/new', re: /^https:\/\/claude\.ai\// },
    { key: 'chatgpt', name: 'ChatGPT', color: '#10a37f', home: 'https://chatgpt.com/', re: /^https:\/\/(chatgpt\.com|chat\.openai\.com)\// },
    { key: 'gemini', name: 'Gemini', color: '#4e86f7', home: 'https://gemini.google.com/app', re: /^https:\/\/gemini\.google\.com\// },
    { key: 'grok', name: 'Grok', color: '#8a8a8a', home: 'https://grok.com/', re: /^https:\/\/(grok\.com\/|x\.com\/i\/grok)/ },
    { key: 'perplexity', name: 'Perplexity', color: '#20808d', home: 'https://www.perplexity.ai/', re: /^https:\/\/(www\.)?perplexity\.ai\// },
  ];

  let tab = null;
  try { [tab] = await chrome.tabs.query({ active: true, currentWindow: true }); } catch (_) {}
  const url = (tab && tab.url) || '';
  const here = AIS.find((a) => a.re.test(url)) || null;
  // Page title without the site's suffix, e.g. "My chat - Claude" -> "My chat"
  const tabTitle = ((tab && tab.title) || '').replace(/\s*[-–|]\s*(Claude|ChatGPT|Gemini|Grok|Perplexity)\s*$/i, '').trim();

  $('ver').textContent = 'v' + chrome.runtime.getManifest().version;

  // ---------------------------------------------------------------- picker
  const picker = $('picker');
  let current = null;
  for (const ai of AIS) {
    const chip = el('button', { class: 'chip', 'aria-pressed': 'false', onclick: () => select(ai.key) },
      el('span', { class: 'dot', style: `background:${ai.color}` }), el('span', { class: 'label' }, ai.name),
      here && here.key === ai.key ? el('span', { class: 'here', title: 'The current tab is on ' + ai.name }, 'HERE') : null);
    chip.dataset.key = ai.key;
    picker.appendChild(chip);
  }
  function select(key) {
    current = key;
    for (const c of picker.children) c.setAttribute('aria-pressed', String(c.dataset.key === key));
    try { localStorage.setItem('hub:lastAi', key); } catch (_) {}
    view.replaceChildren();
    view.scrollTop = 0;
    if (key === 'claude') renderClaude();
    else renderOther(AIS.find((a) => a.key === key));
  }

  // ================================================================ CLAUDE
  function renderClaude() {
    const onClaude = here && here.key === 'claude';
    const convId = onClaude ? (url.match(/\/chat\/([0-9a-f-]{36})/) || [])[1] : null;

    if (convId) view.append(claudeThisChat(convId));
    else if (onClaude) view.append(el('div', { class: 'card' },
      el('div', { class: 'card-head' }, el('h2', {}, 'This chat')),
      el('p', { class: 'muted' }, 'Open a chat to export it, copy it or see its branch tree.')));
    else view.append(notHere(AIS[0], 'Usage and library still work below.'));

    view.append(usageCard());
    if (onClaude) view.append(findChatCard());
    view.append(libraryCard(onClaude));
  }

  // Make sure Claude Exporter's content script answers in this tab.
  async function claudeReady() {
    if (await send(tab.id, { action: 'ping' })) return;
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['features/export/jszip.min.js', 'features/export/utils.js', 'features/export/content.js'],
    });
    if (!(await send(tab.id, { action: 'ping' }))) throw new Error('Reload the claude.ai tab, then try again.');
  }
  // One shared request for the chat list (used by Find a chat and the project picker).
  let convPromise = null;
  function conversations() {
    if (!convPromise) convPromise = (async () => {
      const id = await orgId();
      const r = await send(tab.id, { action: 'loadConversations', orgId: id });
      if (!r || !r.success) throw new Error((r && r.error) || 'Could not load your chats');
      return r.conversations.slice().sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
    })();
    convPromise.catch(() => (convPromise = null)); // allow a retry after a failure
    return convPromise;
  }
  let orgIdCache = null;
  async function orgId() {
    if (orgIdCache) return orgIdCache;
    await claudeReady();
    const r = await send(tab.id, { action: 'detectOrgId' });
    if (r && r.success && r.orgId) {
      chrome.storage.sync.set({ organizationId: r.orgId });
      return (orgIdCache = r.orgId);
    }
    const stored = (await chrome.storage.sync.get('organizationId')).organizationId;
    if (stored) return (orgIdCache = stored);
    throw new Error('Could not find your Claude account. Are you signed in?');
  }

  function claudeThisChat(convId) {
    const fmt = el('select', { title: 'File format', 'aria-label': 'File format' },
      el('option', { value: 'markdown' }, 'Markdown'),
      el('option', { value: 'json' }, 'JSON'),
      el('option', { value: 'text' }, 'Plain text'));
    AICT_EXPORT_OPTS.load().then((o) => (fmt.value = o.format));
    fmt.addEventListener('change', () => AICT_EXPORT_OPTS.save({ format: fmt.value }));

    const dl = button('Download', { cls: 'primary grow', icon: 'download' });
    dl.addEventListener('click', () => busy(dl, async () => {
      const id = await orgId();
      const o = await AICT_EXPORT_OPTS.load();
      const r = await send(tab.id, { action: 'exportConversation', conversationId: convId, orgId: id, ...o, format: fmt.value });
      if (!r || !r.success) throw new Error((r && r.error) || 'Export failed');
      toast('Saved to your Downloads folder');
    }));

    const copy = button('Copy as Markdown', { cls: 'small', icon: 'copy' });
    copy.addEventListener('click', () => busy(copy, async () => {
      const id = await orgId();
      const r = await send(tab.id, { action: 'fetchConversation', orgId: id, conversationId: convId });
      if (!r || !r.success) throw new Error((r && r.error) || 'Could not read this chat');
      const o = await AICT_EXPORT_OPTS.load();
      const md = convertToMarkdown(r.data, o.includeMetadata, convId, o.includeArtifacts, o.includeThinking);
      await navigator.clipboard.writeText(md);
      toast(`Copied ${md.length.toLocaleString()} characters`);
    }));

    const tree = button('Branch tree', { cls: 'small', icon: 'tree', title: 'Show the tree panel on the page (Alt+B)' });
    tree.addEventListener('click', () => {
      // The tree's listener never replies, so Chrome reports "port closed" even on
      // success. Only "Receiving end does not exist" means nothing is listening.
      chrome.tabs.sendMessage(tab.id, { type: 'cbt-toggle' }, () => {
        const err = chrome.runtime.lastError;
        if (err && /Receiving end does not exist/i.test(err.message || '')) toast('Reload the claude.ai tab to load the tree panel.', true);
        else window.close();
      });
    });
    const files = button('Saved files', { cls: 'small', icon: 'vault', title: 'Documents and files the vault kept from every branch of this chat' });
    files.addEventListener('click', () => openPage('features/tree/vault/vault.html?conv=' + convId));

    return el('div', { class: 'card' },
      el('div', { class: 'card-head' }, el('h2', {}, 'This chat')),
      el('p', { class: 'chat-title', title: tabTitle }, tabTitle || 'Untitled chat'),
      el('div', { class: 'row' }, fmt, dl),
      el('div', { class: 'tools' }, copy, tree, files),
      exportOptions());
  }

  function exportOptions() {
    const box = (key, label) => {
      const c = el('input', { type: 'checkbox' });
      AICT_EXPORT_OPTS.load().then((o) => (c.checked = !!o[key]));
      c.addEventListener('change', () => AICT_EXPORT_OPTS.save({ [key]: c.checked }));
      return el('label', {}, c, label);
    };
    const af = el('select', {},
      el('option', { value: 'original' }, 'Original'), el('option', { value: 'markdown' }, 'Markdown'),
      el('option', { value: 'text' }, 'Plain text'), el('option', { value: 'json' }, 'JSON'));
    AICT_EXPORT_OPTS.load().then((o) => (af.value = o.artifactFormat));
    af.addEventListener('change', () => AICT_EXPORT_OPTS.save({ artifactFormat: af.value }));
    return el('details', { class: 'opts', style: 'margin-top:10px' },
      el('summary', {}, 'Export options'),
      el('div', { class: 'opt-grid' },
        box('includeMetadata', 'Title, date, model'),
        box('includeThinking', 'Thinking and tool steps'),
        box('includeArtifacts', 'Artifacts in the chat'),
        box('extractArtifacts', 'Artifacts as files'),
        box('flattenArtifacts', 'Flat file names'),
        el('label', { class: 'full' }, 'Artifact file format', af)));
  }

  function usageCard() {
    const body = el('div', {}, el('p', { class: 'muted' }, 'Open claude.ai once to load your usage.'));
    const aside = el('span', { class: 'aside' });
    const card = el('div', { class: 'card' }, el('div', { class: 'card-head' }, el('h2', {}, 'Usage'), aside), body);
    function meter(label, w) {
      const pct = Math.round(w.utilization);
      return el('div', { class: 'meter' },
        el('div', { class: 'meter-top' }, el('b', {}, `${label} · ${pct}%`), el('span', {}, w.resets_at ? until(w.resets_at) : '')),
        el('div', { class: 'bar' + (pct >= 90 ? ' high' : pct >= 70 ? ' warn' : '') }, el('i', { style: `width:${Math.min(100, pct)}%` })));
    }
    function draw(cache) {
      const u = cache && cache.usage;
      if (!u || (!u.five_hour && !u.seven_day)) return;
      body.replaceChildren(u.five_hour ? meter('Session (5 h)', u.five_hour) : '', u.seven_day ? meter('Weekly', u.seven_day) : '');
      aside.textContent = cache.updatedAt ? 'updated ' + ago(cache.updatedAt) : '';
    }
    chrome.storage.local.get('cc_usageCache').then((g) => draw(g.cc_usageCache));
    chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch.cc_usageCache) draw(ch.cc_usageCache.newValue); });
    return card;
  }

  function findChatCard() {
    const input = el('input', { type: 'search', placeholder: 'Find a chat by title or project…', 'aria-label': 'Find a chat' });
    const list = el('div', { class: 'results' });
    async function draw() {
      let chats;
      try { chats = await conversations(); } catch (e) { list.replaceChildren(el('p', { class: 'muted' }, e.message)); return; }
      const q = input.value.trim().toLowerCase();
      const hits = chats.filter((c) => !q || (c.name || '').toLowerCase().includes(q) || ((c.project && c.project.name) || '').toLowerCase().includes(q)).slice(0, 30);
      list.replaceChildren(...(hits.length ? hits.map((c) => el('button', {
        class: 'result',
        onclick: () => { chrome.tabs.update(tab.id, { url: 'https://claude.ai/chat/' + c.uuid }); window.close(); },
      }, el('span', { class: 't' }, c.name || 'Untitled'),
        el('span', { class: 's' }, [ago(c.updated_at), c.project && c.project.name].filter(Boolean).join(' · '))))
        : [el('p', { class: 'muted', style: 'padding:6px 8px' }, 'No chats match.')]));
    }
    let t = 0;
    input.addEventListener('focus', () => { if (!list.childElementCount) { list.replaceChildren(el('p', { class: 'muted', style: 'padding:6px 8px' }, 'Loading your chats…')); draw(); } });
    input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(draw, 120); });
    return el('div', { class: 'card' }, el('div', { class: 'card-head' }, el('h2', {}, 'Find a chat')), input, list);
  }

  function libraryCard(onClaude) {
    const card = el('div', { class: 'card' }, el('div', { class: 'card-head' }, el('h2', {}, 'Whole library')));
    const browse = button('Browse & export chats', { cls: 'grow', icon: 'library' });
    browse.addEventListener('click', () => openPage('features/export/browse.html'));
    const all = button('Download all (ZIP)', { cls: 'grow', icon: 'download' });
    all.addEventListener('click', () => openPage('features/export/browse.html?download=all'));
    card.append(el('div', { class: 'row' }, browse, all));

    // Project picker: needs the chat list, which needs a claude.ai tab.
    const proj = el('select', { class: 'grow-1', 'aria-label': 'Project', disabled: true }, el('option', { value: '' }, onClaude ? 'Loading projects…' : 'Open claude.ai first'));
    const go = button('Download project', { icon: 'download', disabled: true });
    proj.addEventListener('change', () => (go.disabled = !proj.value));
    go.addEventListener('click', () => openPage('features/export/browse.html?download=project&project=' + encodeURIComponent(proj.value)));
    card.append(el('div', { class: 'row' }, proj, go));
    if (onClaude) (async () => {
      try {
        const counts = new Map();
        // The chat list doesn't always carry project names, so look them up too.
        const names = new Map();
        try {
          const pr = await send(tab.id, { action: 'loadProjects', orgId: await orgId() });
          if (pr && pr.success && Array.isArray(pr.projects)) for (const x of pr.projects) if (x && x.uuid) names.set(x.uuid, x.name);
        } catch (_) {}
        for (const c of await conversations()) {
          const p = c.project_uuid || (c.project && c.project.uuid);
          if (!p) continue;
          const e = counts.get(p) || { name: (c.project && c.project.name) || names.get(p) || 'Unnamed project', n: 0 };
          e.n++; counts.set(p, e);
        }
        const opts = [...counts].sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([p, e]) => el('option', { value: p }, `${e.name} (${e.n})`));
        proj.replaceChildren(el('option', { value: '' }, opts.length ? 'Choose a project…' : 'No projects found'), ...opts);
        proj.disabled = !opts.length;
      } catch (_) {
        proj.replaceChildren(el('option', { value: '' }, 'Could not load projects'));
      }
    })();
    card.append(el('p', { class: 'muted', style: 'margin:10px 0 0' }, 'Bulk downloads open the library page, which shows progress.'));
    return card;
  }

  // ================================================================ OTHER AIs
  function notHere(ai, extra) {
    const open = button('Open ' + ai.name, { cls: 'primary', icon: 'open' });
    open.addEventListener('click', () => chrome.tabs.create({ url: ai.home }));
    if (extra) return el('div', { class: 'card notice' },
      el('div', { class: 'txt' }, el('b', {}, `This tab isn't ${ai.name}`), extra), open);
    return el('div', { class: 'card empty' },
      el('p', { class: 'big' }, `This tab isn't ${ai.name}`),
      el('p', { class: 'muted' }, `Open a ${ai.name} chat, then click the toolkit icon again.` + (extra ? ' ' + extra : '')),
      open);
  }

  async function renderOther(ai) {
    if (!here || here.key !== ai.key) { view.append(notHere(ai)); return; }

    const det = await send(tab.id, { action: 'cv_detect' });
    if (!det || !det.supported) {
      const rl = button('Reload this page', { cls: 'primary', icon: 'reload' });
      rl.addEventListener('click', () => { chrome.tabs.reload(tab.id); window.close(); });
      view.append(el('div', { class: 'card empty' },
        el('p', { class: 'big' }, 'One reload needed'),
        el('p', { class: 'muted' }, 'This tab was open before the toolkit was installed or updated.'), rl));
      return;
    }
    const onChat = ai.key === 'chatgpt' ? /\/c\/[\w-]+/.test(url) : true;

    // Format toggles share ChatVault's saved choices (chrome.storage.sync).
    const KEYS = { md: 'exportIncludeMarkdown', json: 'exportIncludeJson', sdoc: 'exportIncludeSdoc', zip: 'exportCreateZip' };
    const s = await chrome.storage.sync.get(Object.values(KEYS));
    const state = { md: s[KEYS.md] !== false, json: s[KEYS.json] === true, sdoc: s[KEYS.sdoc] === true, zip: s[KEYS.zip] === true };
    const toggles = el('div', { class: 'toggles' });
    const dl = button('Download', { cls: 'primary grow', icon: 'download', disabled: !onChat });
    function toggle(k, label, title) {
      const b = el('button', { class: 'toggle', 'aria-pressed': String(state[k]), title }, label);
      b.addEventListener('click', () => {
        state[k] = !state[k];
        b.setAttribute('aria-pressed', String(state[k]));
        chrome.storage.sync.set({ [KEYS[k]]: state[k] });
        dl.disabled = !onChat || !(state.md || state.json || state.sdoc);
      });
      return b;
    }
    toggles.append(toggle('md', 'Markdown', 'Readable text file'), toggle('json', 'JSON', 'Structured data for scripts'),
      toggle('sdoc', 'SDOC', 'Plain-text archive format for agents'), toggle('zip', 'One ZIP', 'Put the chosen files in one .zip'));
    dl.disabled = !onChat || !(state.md || state.json || state.sdoc);

    dl.addEventListener('click', () => busy(dl, async () => {
      const r = await send(tab.id, { action: 'cv_extract', options: {
        includeMarkdown: state.md, includeJson: state.json, includeSdoc: state.sdoc, createZip: state.zip, userProjectName: null } });
      if (!r || !r.success) throw new Error((r && r.error) || 'Export failed. Keep the chat tab visible and try again.');
      const n = r.metadata && r.metadata.total_turns;
      toast(`Saved${n ? ' ' + n + ' messages' : ''} to Downloads`);
    }));

    const copy = button('Copy as Markdown', { cls: 'small', icon: 'copy', disabled: !onChat });
    copy.addEventListener('click', () => busy(copy, async () => {
      const r = await send(tab.id, { action: 'cv_extract', options: { includeMarkdown: true, includeJson: false, includeSdoc: false, skipDownload: true } });
      if (!r || !r.success || !r.markdown) throw new Error((r && r.error) || 'Could not read this chat');
      await navigator.clipboard.writeText(r.markdown);
      toast(`Copied ${r.markdown.length.toLocaleString()} characters`);
    }));
    const more = button(ai.key === 'chatgpt' ? 'Files & projects' : 'More options', { cls: 'small', icon: 'more',
      title: 'Attachments, project export and file naming' });
    more.addEventListener('click', openDrawer);
    const lib = button('Settings', { cls: 'small', icon: 'library' });
    lib.addEventListener('click', () => openPage('settings/settings.html#other'));

    view.append(el('div', { class: 'card' },
      el('div', { class: 'card-head' }, el('h2', {}, 'This chat'), el('span', { class: 'aside' }, det.platform ? ai.name : '')),
      onChat ? el('p', { class: 'chat-title', title: tabTitle }, tabTitle || 'Untitled chat')
        : el('p', { class: 'muted' }, 'Open a conversation to export it. Project export is under Files & projects.'),
      toggles,
      el('div', { class: 'row' }, dl),
      el('div', { class: 'tools' }, copy, more, lib)));

    view.append(el('div', { class: 'card' },
      el('div', { class: 'card-head' }, el('h2', {}, 'Tips')),
      el('p', { class: 'muted' }, 'Long chats load as you scroll. The exporter scrolls for you, so keep this tab in front until the download starts.')));
  }

  // ---------------------------------------------------------------- drawer
  function openDrawer() {
    const f = $('drawerFrame');
    if (!f.src) f.src = '/features/multisite/popup.html';
    $('drawer').hidden = false;
  }
  $('drawerClose').addEventListener('click', () => ($('drawer').hidden = true));

  // ---------------------------------------------------------------- header
  const THEME_ICON = {
    auto: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg>',
    light: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    dark: '<svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  };
  const THEME_NAME = { auto: 'Theme: follow system', light: 'Theme: light', dark: 'Theme: dark' };
  function drawTheme() {
    const c = window.AICT_THEME.get();
    $('theme').innerHTML = THEME_ICON[c]; // fixed strings
    $('theme').title = THEME_NAME[c] + ' (click to change)';
  }
  $('theme').addEventListener('click', () => {
    const order = ['auto', 'light', 'dark'];
    window.AICT_THEME.set(order[(order.indexOf(window.AICT_THEME.get()) + 1) % 3]);
    drawTheme();
    toast(THEME_NAME[window.AICT_THEME.get()]);
  });
  drawTheme();
  $('settings').addEventListener('click', () => openPage('settings/settings.html'));

  // Start on the AI of this tab, else the last one used, else Claude.
  let start = here ? here.key : null;
  if (!start) { try { start = localStorage.getItem('hub:lastAi'); } catch (_) {} }
  select(AIS.some((a) => a.key === start) ? start : 'claude');
})();
