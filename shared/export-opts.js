// AI Chat Toolkit: Claude export options shared by the popup and the
// Alt+Shift+E shortcut (background). Stored in chrome.storage.local.
// The field names match what Claude Exporter's content script expects.
(function (root) {
  'use strict';
  const KEY = 'hub:exportOpts';
  const DEFAULTS = Object.freeze({
    format: 'markdown',       // 'markdown' | 'json' | 'text'
    includeChats: true,
    includeThinking: true, // thinking + tool calls/results; claude.ai shows them, so export them by default
    includeMetadata: true,
    includeArtifacts: true,   // artifacts written inline in the chat file
    extractArtifacts: false,  // artifacts also saved as separate files (ZIP)
    flattenArtifacts: false,
    artifactFormat: 'original',
    optsVersion: 2,
  });
  async function load() {
    try {
      const got = await chrome.storage.local.get(KEY);
      const stored = got[KEY] || {};
      // 0.2.3: "Thinking" now also covers tool calls and results, and is on by
      // default. Turn it on once for options saved by older versions.
      if (got[KEY] && (stored.optsVersion || 1) < 2) {
        stored.includeThinking = true;
        stored.optsVersion = 2;
        try { await chrome.storage.local.set({ [KEY]: stored }); } catch (_) {}
      }
      return { ...DEFAULTS, ...stored };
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
