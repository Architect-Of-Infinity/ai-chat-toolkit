// AI Chat Toolkit: one theme switch for every extension page.
//
// The choice lives in localStorage under "theme" ('light' | 'dark' | missing = follow
// the system). Claude Exporter already used that same key, so its pages follow too.
// localStorage is shared by all pages of this extension, and the browser fires a
// "storage" event in every other open page when it changes, so a switch in the
// popup re-themes open settings/library pages live.
//
// What it does on each page:
//  1. sets <html data-theme="light|dark"> and the CSS color-scheme;
//  2. for pages written with @media (prefers-color-scheme: …) blocks, rewrites
//     those blocks' conditions to always-true / always-false, so the page obeys
//     the chosen theme instead of the system one;
//  3. adds class "embedded" to <html> when the page is shown inside the hub popup
//     or the settings page (an iframe), so shared/embed.css can trim it.
(function () {
  'use strict';
  const KEY = 'theme';
  const root = document.documentElement;
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  const originals = new WeakMap(); // CSSMediaRule -> its original condition text

  function chosen() {
    let v = null;
    try { v = localStorage.getItem(KEY); } catch (_) {}
    return v === 'light' || v === 'dark' ? v : 'auto';
  }
  function resolved() {
    const c = chosen();
    return c === 'auto' ? (systemDark.matches ? 'dark' : 'light') : c;
  }

  // "(prefers-color-scheme: dark)" -> "(width >= 0px)" (always true) or "(width < 0px)" (never).
  function rewriteRules(rules, theme) {
    for (const rule of rules) {
      if (rule instanceof CSSMediaRule) {
        if (!originals.has(rule)) originals.set(rule, rule.media.mediaText);
        const orig = originals.get(rule);
        if (/prefers-color-scheme/i.test(orig)) {
          const next = orig.replace(/\(\s*prefers-color-scheme\s*:\s*(dark|light)\s*\)/gi,
            (_, want) => (want.toLowerCase() === theme ? '(width >= 0px)' : '(width < 0px)'));
          if (rule.media.mediaText !== next) rule.media.mediaText = next;
        }
        rewriteRules(rule.cssRules, theme);
      } else if (rule.cssRules) {
        rewriteRules(rule.cssRules, theme); // @supports, @layer …
      }
    }
  }

  function apply() {
    const t = resolved();
    root.setAttribute('data-theme', t);
    root.setAttribute('data-theme-choice', chosen());
    root.style.colorScheme = t;
    for (const sheet of Array.from(document.styleSheets)) {
      let rules;
      try { rules = sheet.cssRules; } catch (_) { continue; } // not readable: skip
      if (rules) rewriteRules(rules, t);
    }
  }

  if (window.top !== window) root.classList.add('embedded');

  apply();
  document.addEventListener('DOMContentLoaded', apply);
  window.addEventListener('load', apply); // <link> stylesheets are readable once loaded
  window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) apply(); });
  systemDark.addEventListener('change', apply);

  // Small API for the hub popup and settings page.
  window.AICT_THEME = {
    get: chosen,
    resolved,
    set(v) {
      try {
        if (v === 'light' || v === 'dark') localStorage.setItem(KEY, v);
        else localStorage.removeItem(KEY);
      } catch (_) {}
      apply();
    },
    apply,
  };
})();
