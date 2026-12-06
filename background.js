// AI Chat Toolkit: service worker (the extension's invisible background part).
// MV3 allows only ONE service worker, so this file loads each feature's own
// background code into it. Paths are relative to this file (the extension root).
//   tree      - Alt+B shortcut, opens the vault and settings for the tree panel
//   export    - re-injects the exporter into claude.ai tabs after install/update
//   multisite - ChatVault downloads, zips, project export, offscreen blob helper
//   hub       - Alt+Shift+E "export the open chat" shortcut
// If one feature's code throws while loading, the others still load.
'use strict';
for (const file of [
  'features/tree/src/background.js',
  'features/export/background.js',
  'features/multisite/background.js',
  'shared/export-opts.js',
  'shared/hub-background.js',
]) {
  try {
    importScripts(file);
  } catch (err) {
    console.error('[AI Chat Toolkit] failed to load', file, err);
  }
}
