# Third-party notices

AI Chat Toolkit bundles the following projects. Each keeps its own license; the full
texts are in [`LICENSES/`](LICENSES/) and, where the original shipped one, inside its
feature folder too.

| Folder | Project | Author(s) | License | Changes made here |
|---|---|---|---|---|
| `features/export/` | [Claude Exporter](https://github.com/agoramachina/claude-exporter) v1.10.17, itself forked from [Claude Conversation Exporter](https://github.com/socketteer/Claude-Conversation-Exporter) | agoramachina; original by socketteer | MIT (Copyright 2025 agoramachina) | v1.11.0 fixes (Browse via live content script, project download); file paths; settings button opens the toolkit settings page |
| `features/counter/` | Claude Counter 0.5.9 | Claude Counter contributors | MIT | Path of the injected bridge script |
| `features/counter/src/vendor/o200k_base.js` | [gpt-tokenizer](https://github.com/niieani/gpt-tokenizer) | Bazyli Brzoska | MIT | None |
| `features/multisite/` | [ChatVault Exporter](https://github.com/nathanspear/ChatVault-Exporter-Chrome-Extension) 0.9.11 | ChatVault Exporter contributors (Nathan Spear) | MIT | Message names prefixed `cv_`; content script wrapped in its own scope; file paths; dark theme stylesheet added |
| `features/export/jszip.min.js`, `features/multisite/jszip.min.js` | [JSZip](https://stuk.github.io/jszip/) 3.10.1 (includes pako, MIT) | Stuart Knightley and contributors | Dual MIT / GPLv3, used under MIT | None |
| `features/tree/fonts/` | Fraunces; IBM Plex Sans / Mono | The Fraunces Project Authors; IBM Corp. | SIL Open Font License 1.1 | None |
| `features/tree/` | Claude Branch Tree 2.2.0 | Architect-Of-Infinity | MIT (see LICENSE) | Vault path; toolbar click handled by the hub popup |

Note on Claude Exporter's history: the upstream project by socketteer did not state a
license when agoramachina forked it; agoramachina's fork is published under MIT. Both are
credited here.
