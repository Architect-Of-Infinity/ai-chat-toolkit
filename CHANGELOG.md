# Changelog

## 0.2.4 (22 Dec 2026)
- Thinking and tool steps now show **how long each step took**, when the chat data carries start and
  stop times for it (e.g. "Thinking: Checking the log _(4.3 s)_", "Tool: bash_tool _(1 min 35 s)_").
- **Hidden thinking is marked** instead of silently missing: "Redacted" where part of the reasoning
  was hidden for safety (sent encrypted, with no text), "Omitted" where a thinking step has no text
  or summary at all. The full reasoning itself is encrypted by Anthropic and can't be exported.

## 0.2.3 (22 Dec 2026)
- Claude export now includes **tool steps**: every tool call (shell commands, web searches, file
  views...) with its status line, and its result, in the order claude.ai shows them. Before, only
  the final reply text was exported. Artifacts are still exported once, as before.
- Thinking: the summary line is exported as the heading; blocks that kept only a summary are no
  longer dropped.
- "Thinking" is now **"Thinking and tool steps"** and is **on by default** (popup, library page,
  shortcut). Options saved by an older version are switched on once.
- Code fences grow when the content itself contains backticks, so tool output can't break the
  Markdown.

## 0.2.2 (6 Dec 2026)
- Branch Tree: "jump to branch" works again. claude.ai now sends the StreamTimeline reply as text SSE
  with base64-encoded frames, so the id swap never matched and every jump reported "missed".
  `page-hook.js` now decodes each `data:` frame, swaps the id and re-encodes it (same base64 style).
  The older binary formats still work.
- Popup: the project picker shows real project names (looked up from the projects list) instead of
  "Unnamed project" when the chat list doesn't carry them.
- Library page: "Download project" and "Download all" opened from the popup now use the popup's
  export options, including its defaults (Markdown) when they were never changed. Before, they fell
  back to JSON.

## 0.2.1 (6 Dec 2026)
- Usage tracking: updated Claude Counter to 0.5.9 (`features/counter/src/injected/bridge.js`). claude.ai now sends the StreamTimeline reply as text SSE with base64-encoded protobuf frames; the counter decodes them again.

## 0.2.0 (5 Dec 2026)
- New popup: pick the AI at the top (auto-picked from the current tab); one clean screen per AI
  instead of the four old popups stacked in tabs.
- Claude screen: usage bars with reset times, export this chat (format picker), copy as Markdown,
  open branch tree, saved files for this chat, find a chat by title or project, download all
  chats or one project, export options in one fold-out.
- Other AIs screen: format toggles (Markdown, JSON, SDOC, one ZIP), download, copy as Markdown;
  attachments and project export in an "advanced" panel.
- New shortcut Alt+Shift+E: export the chat open in the current tab (any supported AI).
- Library page accepts ?project= and ?download= links from the popup.
- Note: tools/assemble.js reproduces the 0.1.0 base only; later edits are made in place.

## 0.1.0 (5 Dec 2026)
First combined build of four extensions:
- Claude Exporter 1.11.0, Claude Branch Tree 2.2.0, Claude Counter 0.5.8, ChatVault Exporter 0.9.11.
- One toolbar popup with tabs (Claude export, Usage, Branch tree, Other AIs).
- One settings page with a sidebar; theme switch (system / light / dark) shared by all pages.
- Fixed clashes: ChatVault and Claude Exporter both answered the tab message `ping`, and both
  defined `downloadFile()` in the same scope on claude.ai.
- The two page scripts that wrap claude.ai's `fetch` now load in a fixed order.
- New icon, privacy policy, credits and license files.
