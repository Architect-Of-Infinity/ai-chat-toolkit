// AI Chat Toolkit: Claude export options shared by the popup and the
// Alt+Shift+E shortcut (background). Stored in chrome.storage.local.
// The field names match what Claude Exporter's content script expects.
(function (root) {
  'use strict';
  const KEY = 'hub:exportOpts';
  const DEFAULTS = Object.freeze({
    format: 'markdown',       // 'markdown' | 'json' | 'text'
    includeChats: true,
    includeThinking: false,
    includeMetadata: true,
    includeArtifacts: true,   // artifacts written inline in the chat file
    extractArtifacts: false,  // artifacts also saved as separate files (ZIP)
    flattenArtifacts: false,
    artifactFormat: 'original',
  });
  async function load() {
    try {
      const got = await chrome.storage.local.get(KEY);
      return { ...DEFAULTS, ...(got[KEY] || {}) };
    } catch (_) {
      return { ...DEFAULTS };
    }
  }
  async function save(partial) {
    const next = { ...(await load()), ...partial };
    await chrome.storage.local.set({ [KEY]: next });
    return next;
  }
  root.AICT_EXPORT_OPTS = { KEY, DEFAULTS, load, save };
})(typeof self !== 'undefined' ? self : this);
