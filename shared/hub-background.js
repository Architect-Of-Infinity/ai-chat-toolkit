// AI Chat Toolkit: background helpers for the hub.
//  - Alt+Shift+E ("export-current"): exports the chat open in the current tab.
//      Claude      -> Claude Exporter (format and options from the popup)
//      other AIs   -> ChatVault (the formats chosen in the Other AIs screen)
//    Result shows on the toolbar icon as a short badge: ... while working, OK or ERR.
'use strict';
(function () {
  const EXPORTER_FILES = ['features/export/jszip.min.js', 'features/export/utils.js', 'features/export/content.js'];
  const OTHER_AI = /^https:\/\/(chatgpt\.com|chat\.openai\.com|gemini\.google\.com|grok\.com|x\.com\/i\/grok|(www\.)?perplexity\.ai)\//;

  function send(tabId, msg) {
    return new Promise((resolve) => {
      chrome.tabs.sendMessage(tabId, msg, (res) => resolve(chrome.runtime.lastError ? null : res));
    });
  }
  function badge(text, color) {
    chrome.action.setBadgeBackgroundColor({ color }).catch(() => {});
    chrome.action.setBadgeText({ text }).catch(() => {});
    if (text !== '...') setTimeout(() => chrome.action.setBadgeText({ text: '' }).catch(() => {}), 4000);
  }

  async function exportClaude(tab) {
    const conv = (tab.url.match(/\/chat\/([0-9a-f-]{36})/) || [])[1];
    if (!conv) throw new Error('Open a Claude chat first');
    let ping = await send(tab.id, { action: 'ping' });
    if (!ping) {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: EXPORTER_FILES });
      ping = await send(tab.id, { action: 'ping' });
      if (!ping) throw new Error('Exporter not loaded; reload the tab');
    }
    const org = await send(tab.id, { action: 'detectOrgId' });
    let orgId = org && org.success ? org.orgId : null;
    if (!orgId) orgId = (await chrome.storage.sync.get('organizationId')).organizationId;
    if (!orgId) throw new Error('Could not find your Claude organization');
    const o = await self.AICT_EXPORT_OPTS.load();
    const res = await send(tab.id, { action: 'exportConversation', conversationId: conv, orgId, ...o });
    if (!res || !res.success) throw new Error((res && res.error) || 'Export failed');
  }

  async function exportOther(tab) {
    const s = await chrome.storage.sync.get(['exportIncludeMarkdown', 'exportIncludeJson', 'exportIncludeSdoc', 'exportCreateZip']);
    const options = {
      includeMarkdown: s.exportIncludeMarkdown !== false,
      includeJson: s.exportIncludeJson === true,
      includeSdoc: s.exportIncludeSdoc === true,
      createZip: s.exportCreateZip === true,
      userProjectName: null,
    };
    if (!options.includeMarkdown && !options.includeJson && !options.includeSdoc) options.includeMarkdown = true;
    const res = await send(tab.id, { action: 'cv_extract', options });
    if (!res) throw new Error('Reload the page, then try again');
    if (!res.success) throw new Error(res.error || 'Export failed');
  }

  chrome.commands.onCommand.addListener(async (command) => {
    if (command !== 'export-current') return;
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url) return;
    try {
      badge('...', '#5b5bd6');
      if (/^https:\/\/claude\.ai\//.test(tab.url)) await exportClaude(tab);
      else if (OTHER_AI.test(tab.url)) await exportOther(tab);
      else throw new Error('Not an AI chat tab');
      badge('OK', '#2f8a4f');
    } catch (err) {
      console.warn('[AI Chat Toolkit] shortcut export failed:', err && err.message);
      badge('ERR', '#c0392b');
    }
  });
})();
