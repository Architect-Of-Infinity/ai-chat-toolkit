# Privacy policy and permissions

_Last updated: 6 December 2026 · applies to AI Chat Toolkit 0.2.2_

## Short version

AI Chat Toolkit has **no server, no account, no analytics and no tracking**. Everything it
reads stays in your browser or goes into files that you download yourself.

## What it reads

- **On claude.ai:** your chats, projects, usage limits and the files Claude made, read
  through claude.ai's own web API with the login you already have. This is how the
  exporter, branch tree, vault and usage counter work.
- **On ChatGPT, Gemini, Grok and Perplexity:** the chat that is open on screen, only when
  you press Export in the Other AIs tab. On ChatGPT it can also download the attachments
  of the open chat.

## Where data goes

| Data | Stored where | Leaves your computer? |
|---|---|---|
| Exports and attachments | Your Downloads folder | No |
| Document vault (branch tree) | Browser extension storage on this computer | No |
| Settings, usage cache, tree labels and stars, export history | Browser extension storage (some settings in Chrome sync storage, which your browser may sync across your own devices if you turned sync on) | Only through your own browser sync |
| Theme choice | Extension's local storage | No |

The toolkit never sends your data to the developer or any third party. Network requests go
only to the AI site you are on (and, for ChatGPT attachments, to OpenAI's file host
`*.oaiusercontent.com`).

## Permissions and why each is needed

| Permission | Why |
|---|---|
| `storage` | Settings, usage cache, tree labels and export history. |
| `unlimitedStorage` | The document vault can grow past the normal 10 MB limit. |
| `activeTab`, `tabs` | Know which site the current tab is on; batch export opens and steps through chat tabs. |
| `scripting` | Re-attach the exporter to a claude.ai tab that was already open before install; read ChatGPT attachment links. |
| `downloads` | Save exports and attachments to Downloads. |
| `offscreen` | Build large export files (the background worker cannot create file links itself). |
| `notifications` | Optional "batch export finished" notice. |
| `clipboardRead` | The Other AIs exporter may press a site's own Copy button and read the copied text to get exact formatting. **This replaces whatever you had copied.** |
| `https://claude.ai/*` | All Claude features. |
| `chatgpt.com`, `chat.openai.com`, `*.oaiusercontent.com` | ChatGPT export and attachment download. |
| `gemini.google.com`, `grok.com`, `x.com/i/grok*`, `perplexity.ai` | Export on those sites. |

## Unofficial APIs

The Claude features use claude.ai's internal web API, which is not a public, documented
API. It can change at any time, which can break features until the toolkit is updated.

## Removing your data

Uninstalling the extension deletes its stored data (vault, settings, caches). Files you
downloaded stay in your Downloads folder.

## Contact

Open an issue on the project's GitHub page.
