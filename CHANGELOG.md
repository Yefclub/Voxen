# Changelog

## v0.16.2-dev.1798489209 — 2026-12-28 · Dev

### ✨ Find, capture and read with fewer distractions

Search from the sidebar with Ctrl+K or Command+K, or reopen a document from
this session. The library remembers your list or grid preference and keeps
your search when you return from a document. You can draft a question from
a recent capture in Chat and enable a capture completion sound in your profile.
Notes keep drafts ready to retry. AI settings retain your edits across providers.

Blue highlights actions in both themes. The new sign-in illustration can be
paused and respects reduced motion.

## v0.16.2-dev.1798463378 — 2026-12-28 · Dev

### ✨ Choose multimodal OpenRouter models for every role

When you first enable OpenRouter, Muse Ember 1.1 fills empty roles. Existing
choices, including Google Gemini, stay in place. **AI providers** now shows
which inputs each multimodal model supports. Chat audio produces plain
transcripts. Choose Whisper to request segment timestamps.

## v0.16.2-dev.1798461350 — 2026-12-28 · Dev

### ⚡ Keep captures moving when an AI request stalls

Two captures can now run at the same time. Text and image analysis have shorter deadlines, and a temporary provider failure gets one automatic capture retry. When enough evidence remains, captures can finish with a warning about missing image descriptions. Interrupted chat replies are identified as incomplete. When a media site rejects a partial download, Voxen tries a fresh HTTPS stream within the same time limit.

## v0.16.2-dev.1796609679 — 2026-12-06 · Dev

### 🐛 Production update notices follow the installed channel

The sidebar shows stable release notices on production installations.
Development installations no longer show production releases as available
updates.

## v0.16.1 — 2026-12-06 · Produção

### Voxen 0.16.1 — reliable startup during MCP OAuth registration

Voxen can finish starting when the OAuth provider and the legacy grant upgrade
register the same MCP resource at the same time. Startup preserves an
existing resource's configuration and completes the upgrade of legacy grants.

This patch adds no database migrations. For an upgrade directly from
`0.15.x`, follow the backup and chat archive steps in the
[v0.16.0 upgrade notes](https://github.com/Yefclub/Voxen/blob/v0.16.0/changelog/RELEASE.md#self-hosted-upgrades-from-015x).

## v0.16.1-dev.1796523255 — 2026-12-05 · Dev

### 🐛 Reliable startup when registering MCP OAuth

Voxen can finish starting if the OAuth provider and the legacy grant upgrade
register the MCP resource at the same time. Existing resource settings and
grants are preserved.

## v0.16.0 — 2026-12-06 · Produção

### Voxen 0.16.0 — capture, search, and organize your knowledge

## One workspace across desktop and mobile

Move between chat, the library, source details, notes, and the graph in a
single workspace. The redesigned shell keeps search and account controls
within reach. Source details open on the relevant passage, note drafts survive
navigation, and the 2D and 3D graph views make related material easier to
explore. The workspace respects reduced-motion preferences.

## Capture links and files with your own AI providers

Capture supported public links or upload files. On supported devices,
the installed Voxen app can receive links from the share menu. Capture runs in
the background and follows the source through download, transcription,
analysis, and publication. Supported videos can contribute audio, visual
frames, descriptions, and comments. Longer sources are processed in full,
and the capture detail explains partial failures and available fallbacks.

Configure AI providers per account and set the order in which Voxen tries
them for fast, standard, vision, and speech-to-text tasks. Google Gemini 4
Hydrogen is the default for fast, standard, and vision tasks when enabling
Google on an empty chain. Existing model choices are preserved. Self-hosters
can optionally offer local CPU speech-to-text.

## An assistant grounded in your library

The continuous assistant draws on prior conversations and current library
evidence. Ask it to find sources, research a question in the background, or
create a note. Library organization proposals include evidence and can be
reviewed before changes are applied. The organization workflow tracks applied
changes and supports restoration where available.

## More precise search and MCP tools

Find versioned passages using titles, tags, folders, and headings, then open
the cited section in the original source. Search and navigation tools expose
pagination and truncation so clients can distinguish partial results from
complete ones. MCP clients can submit a capture and check its progress
asynchronously. OAuth supports newer clients while preserving existing grants.

## Self-hosted upgrades from 0.15.x

- Before starting the new web image, stop writes and take a verified
  PostgreSQL and storage backup. Preserve the instance's `MASTER_KEY` with
  the backup. Run `scripts/export-chat-archive.sh` against the old database
  using Python with `psycopg` or the `psql` client. Verify the seven JSON
  exports and store them securely. The upgrade drops the legacy conversation,
  message, and cost tables. The new assistant starts with its own history.
  Legacy automation, research, and Mem0 integration are retired.
- Let the deployment apply the Prisma migrations before serving traffic.
  Rolling back across the legacy table drop requires restoring the
  pre-upgrade database backup.
- Retire the old worker and proxy agent after upgrading. To enable capture,
  configure the new `capture-worker` alongside web with the same
  `CAPTURE_WORKER_TOKEN` and a private `CAPTURE_WORKER_URL`. Users activate
  their providers under **Account → AI providers**. Local speech-to-text
  additionally needs the optional `stt-local` service and `STT_LOCAL_URL`. The sidecar build can use a mirror
  when the upstream ONNX Runtime archive is unavailable. Both sources must
  match the same pinned SHA-256.
- Reuse the configured PostgreSQL and Redis services and the existing storage
  driver and data. For new single-host deployments with local storage, attach a
  persistent volume at `/data/storage`. See `docs/en/DEPLOY.md` for Compose
  and Easypanel setup.

## v0.15.1-dev.1796519480 — 2026-12-05 · Dev

### 🐛 Reliable builds for local speech-to-text

The local speech-to-text image can use a verified mirror when the upstream
ONNX Runtime download is unavailable. The runtime version and archive checksum
stay pinned.

## v0.15.1-dev.1796512796 — 2026-12-05 · Dev

### ✨ Gemini 4 Hydrogen for Google AI settings

You can select Gemini 4 Hydrogen for the fast, standard, and vision roles. A newly validated Google key assigns it to empty text chains and keeps your saved model choices.

## v0.15.1-dev.1796511941 — 2026-12-05 · Dev

### 🔒 Security updates for web dependencies

Updated DOMPurify, React Router, and two transitive dependencies to address published security advisories. The web images use the Prisma CLI from the audited dependency lockfile.

## v0.15.1-dev.1794772804 — 2026-11-15 · Dev

### 🐛 Aligned sidebar controls and consistent reduced motion

The collapsed sidebar aligns the new-capture action and other controls on one
axis with 44 px targets. Opening and closing preserve icon alignment, footer
position, and the conversation draft. Message actions and buttons also respect
the reduced-motion preference.

## v0.15.1-dev.1794767042 — 2026-11-15 · Dev

### 🎨 Smoother navigation and clearer chat attachments and sources

The desktop sidebar and workspace now open and close together, preserving your
draft. Files selected in chat appear as removable previews before submission;
images include thumbnails. Failed chat submissions reuse an already uploaded
capture when retried.

Sources open beside the conversation on desktop and in a sheet on smaller
screens. A compact floating arrow returns to the latest response without adding
a background strip. Library hover highlights now leave equal space from their
separators.

## v0.15.1-dev.1794725274 — 2026-11-15 · Dev

### 🎨 A clearer conversation and continuous desktop workspace

The chat now shares one reading width with its growing message field. Short
drafts stay compact; longer drafts expand above the attachment and send controls.
Conversation preferences sit inside the field, and answers offer copy, sources
and usage details without replacing your draft.

On desktop, a flat workspace replaces the floating page frame. Grouped sidebar
navigation collapses to icons, with appearance and account controls in its footer.
The existing phone navigation and sheets remain available.
The 3D graph also retains its complete initial overview instead of a competing
renderer fit replacing it after startup, with proportionate labels in small graphs.

## v0.15.1-dev.1794695148 — 2026-11-14 · Dev

### ✨ Find and verify relevant library passages

Chat and MCP can find bounded passages in Portuguese and English, retain exact
identifiers and check the current source revision before quoting. Results keep
original text, derived context and accepted external research distinct, with
section, line and available timestamp references. Similar titles and entity
names help discovery without becoming verified evidence.

The keyless index updates in the background. Edits, archive and deletion hide
older passages immediately. While indexing is incomplete or unavailable, the
existing library search remains available with an explicit limitation. MCP
adds `voxen_search_passages` and `voxen_read_passage` without changing the
existing search and reading contracts.

## v0.15.1-dev.1794639236 — 2026-11-14 · Dev

### ✨ Connect library concepts using source passages

Enable optional library organization in AI provider preferences, then request
analysis from a document or choose automatic organization for new captures.
The Standard model connects concepts using eligible source passages while
preserving the original text, folders, tags and manual graph choices.

Follow progress and expandable execution history, stop unfinished work and
review confirmed or unknown provider costs. Graph evidence, MCP and chat retain
the distinction between captured passages, corrected text and prepared
documents. Retries reuse completed analysis; source changes fence stale work.
Older captures without recorded passage provenance need reprocessing first.

## v0.15.1-dev.1794617842 — 2026-11-13 · Dev

### ✨ Review cited research alongside your saved sources

Optional library research finds cited external context independently of capture.
Enable manual research or research on new captures, inspect sources and costs,
and accept, edit, dismiss or delete results without changing the original.
Only accepted current context participates in factual retrieval. Long accepted
context can be read progressively by the assistant.

## v0.15.1-dev.1794607023 — 2026-11-13 · Dev

### 🐛 A more compact and readable chat

Chat now uses a compact, growing message field, corner preferences,
quieter message actions and one expandable live activity line. Desktop and phone
layouts retain drafts, streamed answers and accessible controls in both appearances.

## v0.15.1-dev.1794601740 — 2026-11-13 · Dev

### 🐛 Analyze the middle of long captured content

Long captures are analyzed in sections before their findings are synthesized.
The middle of the source is no longer omitted from AI interpretation, and the
complete original remains in the document. Oversized analysis fails explicitly
and asks for smaller parts. Cancellation stops subsequent model calls, and a
retry includes the cost of sections already processed.

## v0.15.1-dev.1794600176 — 2026-11-13 · Dev

### 🐛 Recognize direct requests to create notes

Chat better recognizes explicit requests to create a note when its title and
text are included. Ambiguous requests still show the exact addition for
confirmation; questions, negations and quoted instructions do not authorize
library changes.

## v0.15.1-dev.1794597823 — 2026-11-13 · Dev

### ✨ One continuous conversation with your knowledge

Chat can now search your library, read and verify evidence, connect sources,
capture requested links and create notes with your configured AI providers.
Clear requests work directly; uncertain additions appear as exact proposals
to confirm in the conversation, without a permission-mode selector.

The new composer and conversation use Astryx's native Chat components in
Voxen's Light and Dark appearances. Phone controls stay above the keyboard,
and settings and editing use sheets. Attachments use the capture pipeline.
Optional web research uses a personal encrypted Brave Search key and isolated
page retrieval.

There is one retained conversation per user. Work continues when you leave
the page. Stop preserves partial answers; editing or returning to an earlier
message discards the later conversation and memory while keeping content
already saved in the library. Structured memory and retained-history search
support longer conversations.

## v0.15.1-dev.1794582890 — 2026-11-13 · Dev

### 🐛 Readable buttons in narrow layouts

Guide preference actions now rearrange within the content tools column instead
of squeezing their labels against the border. Text buttons grow when labels
wrap, including enlarged text. Guide instructions, selection feedback and errors
also follow the Light and Dark appearance colors.

## v0.15.1-dev.1794579147 — 2026-11-13 · Dev

### 🐛 Centered sidebar control icons

The sidebar reopen control now aligns with the header breadcrumb. Icon-only
buttons use Astryx's dedicated icon slot, removing the text-baseline offset
while retaining labels, focus behavior and control dimensions.

## v0.15.1-dev.1794542773 — 2026-11-13 · Dev

### 🎨 A distinct desktop workspace and a new Voxen symbol

Desktop navigation and the header now use Astryx with a distinct content frame,
clearer selected destinations, and native account/appearance menus. Astryx also
handles keyboard theme selection, controlled capture fields, and localized search
clearing/loading states. Library row
highlights have room around thumbnails and metadata without shifting content.

A minimal transparent emerald symbol replaces the owl across the application
and browser/app icons. Mobile navigation and sheets retain their existing layout.
Phones prefer portrait orientation; browsers that cannot lock rotation show an
instruction while preserving the current work.

## v0.15.1-dev.1794530298 — 2026-11-12 · Dev

### 🐛 Keep 3D graph exploration working across search results

Searching the graph and selecting related nodes now keep 3D exploration available
when the visible graph changes. The new view frames its nodes and source links
remain usable. Selection, hover and appearance changes preserve camera navigation
when the graph itself is unchanged.

## v0.15.1-dev.1794526347 — 2026-11-12 · Dev

### 🎨 A rebuilt Voxen workspace for capture, reading and mobile use

Voxen now has one visual identity in Light and Dark, from sign-in through the
library, notes, graph, account and administration. Existing appearance settings
remain compatible: Light stays Light; the previous dark packs use Dark.

- Captures follow the same page alignment as the library. Shared links and
  uploads stay in focus, and a completed foreground capture opens its document,
  including results saved with observations and content already in the library.
- On phones, filters, content options and confirmations use reachable sheets.
  Navigation, fields and close actions adapt to touch, safe areas and keyboard
  changes. Note controls wrap to the space available in the editor.
- Reading puts the summary and source content before technical details. The
  personal Guide starts with sources to revisit and keeps ranking evidence
  available on demand.
- Unavailable account and administrative settings show an error with retry
  instead of appearing empty or disabled. Fields have accessible names and
  both appearances use readable text and control contrast.
- Installation offers wait until browsing and respect dismissal. Automatic
  updates wait while capturing, reading or editing, preserving active work.

## v0.15.1-dev.1794504478 — 2026-11-12 · Dev

### 🐛 Clearer graph exploration and reliable 3D framing

The graph opens with a complete 3D overview instead of automatically zooming
into one community. Camera initialization waits for positioned nodes, and
distant nodes remain visible when zooming out.

The 2D overview separates thematic groups and keeps connections subtle, with
readable representative labels. Both modes share viewport controls and explicit
2D/3D buttons. Desktop details sit beside the map, related content opens directly,
and longer connection lists can be expanded. Search remains available across the
whole library, including nodes outside the displayed overview.

## v0.15.1-dev.1794498234 — 2026-11-12 · Dev

### 🐛 Keep local speech-to-text available as a fallback

Captures now request compatible audio whenever an available local speech
model appears in your provider chain, including after a cloud provider.
This lets eligible audio fall back to the configured local model without
changing your provider preference or existing media limits. Partial speech
and image failures now record their processing step and safe error code to
help diagnose incomplete captures.

## v0.15.1-dev.1794330578 — 2026-11-10 · Dev

### ✨ Add links to your knowledge base through MCP

MCP clients with write access can now submit links for capture and analysis
using your configured AI providers. Follow progress, list recent captures or
cancel an active capture, then read the resulting document through the
existing knowledge-base tools. Repeated links reuse an active capture or an
existing document. Submissions share the app's limit of 30 per minute and may
incur AI provider charges.

## v0.15.1-dev.1794321327 — 2026-11-10 · Dev

### 🐛 Connecting an MCP client no longer detours through the library

After signing in to authorize an MCP client, Voxen now goes straight to the
consent screen. Before, the app showed the library for a moment, and the
"install Voxen" prompt could appear there; installing reopened Voxen on the
library and the authorization was lost. The install prompt is no longer offered
on sign-in, sign-up, pending-approval and OAuth screens, or in windows opened by
another app.

## v0.15.1-dev.1794316387 — 2026-11-10 · Dev

### 🔒 Capture worker and local STT images without known HIGH vulnerabilities

The Go builder of `capture-worker` (Smokescreen egress proxy) and `stt-local`
moves from Go 1.25.14 to 1.27.3, and Smokescreen's `golang.org/x/net`,
`golang.org/x/text` and `logrus` are raised to fixed versions. Trivy reports no
CRITICAL or HIGH findings with a fix available in either image.

## v0.15.1-dev.1794314292 — 2026-11-10 · Dev

### 🐛 Deleted TikTok posts report "removed" instead of an IP block

TikTok answers status 10204 ("status_deleted") for deleted or unavailable
posts, and yt-dlp words it as "Your IP address is blocked". Captures of those
posts now fail as removed content instead of telling the user that the
server's IP is blocked.

## v0.15.1-dev.1794311274 — 2026-11-10 · Dev

### 🐛 TikTok speech is transcribed from the video's own audio

The capture worker no longer downloads TikTok's background music track, which
yt-dlp lists as the audio-only format. That track is often longer than the
video and has no speech, so transcripts came back empty. Audio now comes from
the video's own stream.

## v0.15.1-dev.1794306811 — 2026-11-10 · Dev

### ✨ Captures process whole videos, keep descriptions and add comments

Videos and audio without captions are now always transcribed when a speech-to-text model is configured, even when the post has a description; the description stays in the document under its own section next to the transcript. For videos with a vision model, up to four keyframes are described (with their timestamps) together with up to two thumbnails or post images. Up to 50 top comments are added to the document, most relevant first, and the summary gains a key point on how the audience received the content. When speech, keyframes or image descriptions cannot be produced but enough other text exists, the capture still publishes and the capture card says what was skipped.

## v0.15.1-dev.1794305927 — 2026-11-10 · Dev

### ✨ Local speech-to-text on your own server

When the optional `stt-local` sidecar is running, **Account → AI providers**
offers "Local (Parakeet, on this server)" in the speech-to-text chain. It needs
no key, costs nothing and keeps audio on your server. It is never added to a
chain on its own: you choose it. While the sidecar is down, the entry shows as
unavailable and the next model in the chain transcribes instead.

## v0.15.1-dev.1794281530 — 2026-11-10 · Dev

### ✨ Gemini provider, per-role model fallback and reasoning effort

Google Gemini joins the AI providers for text, vision and speech-to-text (Gemini 3.5 Flash-Lite, 3.8 Flash and 3.5 Transcribe), with a notice that free-tier keys may let Google use submitted content. Each role now keeps an ordered list of up to four models: when one fails (auth, quota, rate limit, timeout, retired model), the next one answers, and the cost of every attempt is counted. Reasoning is now on for every provider: each text role has an effort setting (off, low, medium or high, default medium), and reasoning tokens get their own output allowance and are counted in the cost. Existing single-model settings keep working unchanged.

## v0.15.1-dev.1794275140 — 2026-11-09 · Dev

### ✨ Optional local speech-to-text sidecar

Self-hosted installs can now run an optional `stt-local` container that
transcribes speech on the server's own CPU with NVIDIA Parakeet TDT 0.6B v3,
without any provider key and without sending audio to the internet. Enable it
with the `stt-local` Compose profile and set `STT_LOCAL_URL`; it runs on an
internal-only network reachable by the web app alone (under Docker Compose),
keeps about 2.5 GB of RAM resident once used and handles one transcription at
a time. The web app starts using it with the upcoming `local` STT provider;
enabling the profile recreates `web` on the next `up`. Voxen keeps working
without it.

## v0.15.1-dev.1794273800 — 2026-11-09 · Dev

### ✨ Capture worker returns comments, video keyframes and WAV audio

The capture worker now returns up to 50 top-level comments for YouTube,
TikTok and Instagram links (most liked first; X posts have none because
replies require sign-in) and reports whether a link has video. A new
`/v1/frames` endpoint extracts up to 4 keyframes from a small video stream so
videos can be analyzed visually, and audio can be requested as 16 kHz WAV for
the optional local speech-to-text service. Comment failures never fail a
capture.

## v0.15.1-dev.1794272430 — 2026-11-09 · Dev

### 🧹 Capture v2 planned: Gemini, provider fallback, local STT, full video and comments

Spec 221 extends link capture: Gemini joins as a provider, each AI role gets an ordered fallback chain, an optional local speech-to-text service is allowed, videos are always transcribed and their frames analyzed, and the top 50 comments are captured. The features ship in the next releases.

## v0.15.1-dev.1794270114 — 2026-11-09 · Dev

### ✨ Capture links from the library, the capture page, or your phone

Paste a link or drop a file in the new capture bar on the library or on the Capture page, and follow each capture live with its current step and progress. Finished captures link to the new document with its method, model, and cost; failed ones explain why and offer the next step: try again, upload the file instead, or configure your AI providers. Sharing a link or file to the installed app on your phone now starts a capture too, and documents captured from a link can be reprocessed from their page.

## v0.15.1-dev.1794268985 — 2026-11-09 · Dev

### ✨ Captured links become finished documents

Voxen can now capture a link or uploaded file in the background: it takes captions, post or page text first, transcribes audio only when no text exists, describes images when the text is short, and publishes a searchable document with summary, key points, and tags using your configured AI provider. Captures retry transient failures, survive restarts, can be cancelled, retried, or reprocessed, and end with a clear reason and next step when a platform blocks access.

## v0.15.1-dev.1794265985 — 2026-11-09 · Dev

### 🔒 The capture worker image no longer ships setuid binaries

The capture worker image removes every setuid and setgid bit at build time, so deployments that cannot set `no-new-privileges` or drop capabilities (such as Easypanel or Openship) still have no privilege-escalation path inside the container.

## v0.15.1-dev.1794265099 — 2026-11-09 · Dev

### ✨ Configure your own AI providers in Account → AI providers

A new **AI providers** page under your account lets you add API keys for OpenAI, Anthropic, OpenRouter and xAI. Each key is checked with the provider when you save it, stored encrypted on your server, and never shown again — only its last four characters appear. You then pick a model for each role (fast, standard, vision and speech-to-text) from a curated list with estimated prices; saving your first valid key fills these roles automatically. Anthropic has no speech-to-text, so transcription needs OpenAI, xAI or OpenRouter. These keys will power link capture in an upcoming release; the knowledge base keeps working without any of them.

## v0.15.1-dev.1794265099 — 2026-11-09 · Dev

### 🛠️ New capture worker container for link capture

Voxen now ships a `capture-worker` service that downloads and extracts content from web pages, YouTube, TikTok, Instagram, X posts and uploaded files. It runs isolated: it holds no encryption key, no AI provider keys and no database access, and every outbound request goes through a built-in egress filter that blocks private and internal addresses. `make ensure-env` generates its access token. The capture screens that use it arrive in a later release; the knowledge base keeps working without it.

## v0.15.1-dev.1794261802 — 2026-11-09 · Dev

### 🧹 Link capture with cloud AI is now planned in spec 220

Voxen's scope now includes capturing links (web, YouTube, TikTok, Instagram, X, uploads and the PWA share target) and interpreting them with the AI provider you configure (OpenAI, Anthropic, OpenRouter or xAI). This change records the design and project rules; the feature ships in the next releases. The knowledge base keeps working without any provider key.

## v0.15.1-dev.1793607598 — 2026-11-02 · Dev

### 🧹 Touch coverage in the rendered visual matrix

### Added
- Touch-tap coverage on coarse pointers in the rendered workspace matrix (selection via tap with screenshot evidence).

## v0.15.1-dev.1793606693 — 2026-11-02 · Dev

### 🐛 Provide Tooltip context at the shell and verify the workspace rendered

### Fixed
- Mounted `TooltipProvider` at the shell so header appearance controls, sidebar toggle, graph viewport controls and combobox search tooltips resolve instead of crashing authenticated pages.

### Added
- Rendered verification: updated local-graph flow to the new UI, plus viewport (320–2560), four-theme, keyboard, reduced-motion and WebGL-fallback specs with screenshots; storage-backed fixtures and a strictness fix for the corrections history assertion.

## v0.15.1-dev.1793604294 — 2026-11-02 · Dev

### ✨ Integrated visual and accessibility verification

### Added
- `visual-verification-contract` test pins the acceptance matrix in-repo: four readable theme palettes, zero-duration camera motion under reduced motion, 680/720 container breakpoints with coarse-pointer sizing, labeled viewport controls, keyboard-operable WebGL fallback with 2D fallback chain, and no Product 2 dependencies.
- Local graph status coverage pinned: every compilation state plus truncated and empty states without hiding materialized data.

## v0.15.1-dev.1793603107 — 2026-11-02 · Dev

### ✨ Open reading sections with preserved note drafts

### Changed
- Prepared transcript content renders on an open `75ch` reading surface instead of inside a card; the local graph remounts per transcript.
- The linked-note composer hides via `hidden` (DOM preserved, draft kept) with an explicit toggle, opens on text annotation, and resets per transcript; the notes list scrolls within a bounded pane.

## v0.15.1-dev.1793601806 — 2026-11-02 · Dev

### ✨ Local transcript graph on the shared canvas with combobox search

### Added
- Transcript knowledge graph renders through the shared `KnowledgeGraphCanvas` (measured labels, framed camera, SVG fallback) with container-query workspace (map + scroll-bounded inspector) instead of the inline SVG and tab strip; scope switches through a labeled `Select`.
- Server-side graph search is a Base UI `Combobox` (auto-highlight, empty state, translated node types) with the same test hooks and focus-clear action; popup motion (`base-popup`) lives in `overlay.css`.
- New `graph-containers.css` holds local/global workspace containers; new `local-graph-contract` test pins the structure.

## v0.15.1-dev.1793600587 — 2026-11-02 · Dev

### ✨ Unified 2D canvas shared by full graph and local views

### Added
- Shared `KnowledgeGraphCanvas` component (Sigma 2D with measured labels, framed camera, resize repaint, zoom/viewport controls, SVG fallback) replacing the inline full-page canvas; page mounts it instead of duplicating orchestration.
- Canvas split into `knowledge-graph-canvas`, `graph-canvas-controls` and `graph-fallback-svg` so each file stays within the quality-gate size budget.
- `graph.focusSelection` and `graph.zoomLevel` labels (PT/EN) for the viewport controls.

## v0.15.1-dev.1793598811 — 2026-11-02 · Dev

### ✨ Graph labels wired with per-frame collision handling

### Added
- Full-graph page wires the measured label renderer into Sigma (defaultDrawNodeLabel + beforeRender reset + afterRender flush with obstacles and reserved controls).

## v0.15.1-dev.1793598811 — 2026-11-02 · Dev

### ✨ Measured graph labels and stable refresh identity

### Added
- Canvas labels resolve collisions with measured per-frame text rectangles (4-side placement, deterministic tie-breaks) instead of truncation alone; hover boxes are measured and viewport-clamped.
- Graph topology key is order-invariant, so equivalent server responses keep camera/node identity instead of refitting.

## v0.15.1-dev.1793596903 — 2026-11-02 · Dev

### ✨ Shared controls, overlay motion and direct library search

### Changed
- Shared controls use consistent radii, danger tokens, and open/close overlay motion (220ms in / 160ms out) with reduced-motion support; sidebar icons stay static during layout changes.
- Library search is direct, without the icon-tile header card.

## v0.15.1-dev.1793594689 — 2026-11-02 · Dev

### ✨ Persistent header with appearance and account controls

### Added
- Desktop/mobile header is now a persistent row with section context, sidebar open control (with focus transfer), separate appearance menu (light/dark shortcut + 4-theme swatches) and account menu.
- New `toggle-group` and `icon-button` primitives on `@base-ui/react` (pinned 1.9.0; lockfile updated).

## v0.15.1-dev.1793590144 — 2026-11-02 · Dev

### ✨ Single-interface shell without mode selector

### Removed
- Classic/focused interface selector UI and provider (single edge-to-edge interface; persisted preference untouched).
- Collapsed icon rail and sidebar spacer in favor of a stationary sidebar covered by the moving page surface.

### Fixed
- Page surface now covers/reveals the sidebar with the documented 16px left connection and 480ms transition.

## v0.15.1-dev.1793590144 — 2026-11-01 · Dev

### 🧹 EARS spec for the knowledge-workspace UI port

### Added
- Spec 219 defining the edge-to-edge shell, open reading sections, and tab-free graph port with verified reference integrity and porting boundary.

## v0.15.1-dev.1793590144 — 2026-11-01 · Dev

### ✨ Benchmark reports resource usage

### Added
- Retrieval benchmark now reports heap/rss and database bytes alongside latencies, without failure thresholds on resource figures.

## v0.15.1-dev.1793583161 — 2026-11-01 · Dev

### 🧹 Harden stdlib guard against dynamic loading

### Fixed
- `agent-stdlib-only` guard now also rejects `require`, dynamic `import`, and re-exports from unlisted modules in agent tooling.

## v0.15.1-dev.1793582123 — 2026-11-01 · Dev

### 🧹 Guard agent tooling stdlib-only contract

### Added
- `scripts/agent-stdlib-only.test.mjs` locks agent tooling to stdlib plus relative imports with no model-provider configuration, keeping transient agent tooling out of the application runtime.

## v0.15.1-dev.1793581178 — 2026-11-01 · Dev

### ✨ Benchmark measures continuation reuse

### Added
- Retrieval benchmark now measures page-2 continuation via `content_cursor`, proving the page is served from the prepared result (same checksum) within the MCP latency budget.

## v0.15.1-dev.1793580291 — 2026-11-01 · Dev

### 🧹 Doctor reports declared hooks coverage

### Added
- `agent-doctor` now reports declared project hooks (events, secret-like commands) while keeping effective/observed states explicitly unverified; hook mapping against tools the client emits stays a documented client-side check.

## v0.15.1-dev.1793579339 — 2026-11-01 · Dev

### 🧹 Explicit role and review-route matrix

### Added
- `AGENTS.md` documents the versioned role/review-route matrix (orchestrator, Codex implementer/reviewer pins, auditors, visual-only rule, Claude-authored fallback route), locked by `scripts/role-matrix.test.mjs`.

## v0.15.1-dev.1793578441 — 2026-11-01 · Dev

### 🧹 Agent permission guard contract

### Added
- `scripts/agent-permissions.test.mjs` locks the `.claude/settings.json` permission contract: no blanket shell/escalation, destructive git and supply-chain ops stay denied, no destructive gh scopes or credential paths in allow.

## v0.15.1-dev.1793577519 — 2026-11-01 · Dev

### 🧹 Adopted browser-validation workflow

### Added
- Native `browser-validation` skill with triggers, boundaries, and evidence rules, mirrored to `.agents/` and covered by `scripts/adopted-workflows.test.mjs`.

## v0.15.1-dev.1793576623 — 2026-11-01 · Dev

### ✨ Heading recall without schema change

### Fixed
- Proved heading-only terms are retrievable at body weight through the real plain-text path; a title-like boost for headings stays explicitly deferred without a measured benefit and without a new column.

## v0.15.1-dev.1793575738 — 2026-11-01 · Dev

### 🧹 Security-audit verdict fixtures

### Added
- Sanitized `security-audit` fixtures for confirmed, refuted, missing-evidence, partial-inventory, and zero-findings-unverified classes, mirrored to `.agents/` and covered by `scripts/security-audit-fixtures.test.mjs`.

## v0.15.1-dev.1793574808 — 2026-11-01 · Dev

### 🧹 Read-only agent doctor diagnostics

### Added
- `scripts/agent-doctor.mjs` reports declared agent configuration with effective/observed states as explicitly unverified, plus a sanitized `--json`/`--strict` contract covered by tests.

## v0.15.1-dev.1793573861 — 2026-11-01 · Dev

### ✨ Explicit truncation on outline and expand context

### Added
- `voxen_outline` and `voxen_expand_context` return an explicit `truncated` flag (outline cuts at 300 sections, reads at 200 lines); `false` means a complete page with no cap cut.

## v0.15.1-dev.1793572882 — 2026-11-01 · Dev

### ✨ Explicit truncation on brain navigation tools

### Added
- `voxen_brain_search`, `voxen_brain_neighbors`, `voxen_brain_sources`, `voxen_brain_hubs` and `voxen_brain_timeline` return an explicit `truncated` flag; `false` means complete enumeration of the queried set.

## v0.15.1-dev.1793571379 — 2026-11-01 · Dev

### ✨ Explicit truncation on related documents

### Added
- `voxen_related` returns an explicit `truncated` flag over the fused graph + FTS candidate set; a full page never implies complete enumeration.

## v0.15.1-dev.1793570309 — 2026-11-01 · Dev

### ✨ Explicit enumeration completion on list tools

### Added
- List tools (`voxen_list_transcripts`, `voxen_list_notes`, `voxen_list_note_revisions`, `voxen_list_transcript_corrections`) return an explicit `hasMore`; `false` with a null cursor means complete enumeration of the defined set.

## v0.15.1-dev.1793569075 — 2026-11-01 · Dev

### ✨ Folder-weighted transcript search

### Fixed

- Transcript FTS now indexes parent folder names with weight B, like tags and body; collection renames and moves refresh the index. Folder-only terms retrieve their documents first.

## v0.15.1-dev.1793568077 — 2026-11-01 · Dev

### 🧹 Adopted security-audit workflow

### Added
- Native `security-audit` skill with explicit scope/coverage contract, sanitized findings, and independent verification, mirrored to `.agents/` and covered by `scripts/adopted-workflows.test.mjs`.

## v0.15.1-dev.1793567198 — 2026-11-01 · Dev

### ✨ Explicit truncation on within-document search

### Added
- `voxen_search_note_content` and `voxen_search_transcript_content` (plus the HTTP search endpoints) return an explicit `truncated` flag computed with a limit+1 probe; a full page never implies complete enumeration of occurrences.

## v0.15.1-dev.1793565928 — 2026-11-01 · Dev

### 🧹 Adopted issue-plan and debug workflows

### Added
- Native `issue-plan` and `debug` skills with triggers, boundaries, and evidence rules, mirrored to `.agents/` and covered by `scripts/adopted-workflows.test.mjs`.

## v0.15.1-dev.1793565038 — 2026-11-01 · Dev

### ✨ Tag-weighted transcript search

### Fixed

- Transcript FTS now indexes tag names with body weight, so tag-only terms retrieve their documents; linking/unlinking a tag refreshes the parent row. Ranking of existing title/body matches is preserved.

## v0.15.1-dev.1793563813 — 2026-11-01 · Dev

### ✨ Title-weighted transcript search

### Fixed

- Transcript FTS now indexes titles with weight A (body weight B, same as notes), so title-only terms retrieve their document first; snippets and deterministic ordering unchanged.

## v0.15.1-dev.1793562324 — 2026-11-01 · Dev

### 🧹 Adopted test-audit and anti-slop workflows

### Added
- Native `test-audit` and `anti-slop` skills with explicit triggers, boundaries, and evidence rules, mirrored to `.agents/` and covered by `scripts/adopted-workflows.test.mjs`.

## v0.15.1-dev.1793561323 — 2026-11-01 · Dev

### ✨ Deterministic discovery catalog

### Added
- New `voxen_discover` MCP tool: name/topic/collection lookup over indexed metadata with deterministic ordering, producer provenance, and explicit truncation (catalog now 38 tools: 30 READ + 8 WRITE).

## v0.15.1-dev.1793560612 — 2026-11-01 · Dev

### ✨ Section context in narrow reads

### Added
- Narrow reads (`voxen_read_lines`, `voxen_read_timespan`, `voxen_expand_context`) return the enclosing section (index navigable via `voxen_read_section`) while quoted lines stay unchanged.

## v0.15.1-dev.1793560612 — 2026-11-01 · Dev

### 🧹 Native Codex config and roles

### Added
- Project `.codex/config.toml` (concurrency bounds only; no provider/auth/telemetry) plus explicit `implementer` and read-only `code-reviewer` native roles with pinned model/effort.
- `scripts/native-agent-config.test.mjs` validates the native contract; `AGENTS.md` distinguishes native config from the `.agents` mirror; setup docs cover `.codex/`.

## v0.15.1-dev.1793560612 — 2026-11-01 · Dev

### ✨ Bounded reuse of expensive search results

### Added
- Continuation pages of ranked search reuse the prepared result within TTL/entry/byte limits with per-document version revalidation; cross-owner, altered-argument, expired, or changed content fails closed with restart guidance. No contract migration: same cursors and envelopes.

## v0.15.1-dev.1793557951 — 2026-11-01 · Dev

### 🧹 Unify agent policy and read-only reviewer role

### Fixed
- Single authorization rule: dev merges after independent review + green CI; only main releases wait for the owner.
- Code reviewer is now read-only with explicit verdicts and current architecture; spec author points at real docs.

## v0.15.1-dev.1793557056 — 2026-11-01 · Dev

### ✨ Explicit truncation on ranked search

### Added
- Ranked MCP search tools return an explicit `truncated` flag computed with a take+1 probe, keeping deterministic ordering; docs state that a full page never implies complete enumeration.

## v0.15.1-dev.1793556179 — 2026-11-01 · Dev

### 🧹 EARS spec for native agent setup and Impeccable

### Added
- Spec 218 defining unified policy, native Codex/Claude configuration, Impeccable installation, adopted workflows, and verifiable roles.

## v0.15.1-dev.1793556179 — 2026-11-01 · Dev

### 🧹 EARS spec for atomic publication and reusable results

### Added
- Spec 217 defining atomic publication, reusable continuation, ranked/enumeration coverage, discovery catalog, and structural-context work for retrieval.

## v0.15.1-dev.1793554421 — 2026-11-01 · Dev

### 🐛 Patch Node.js and Bun Brotli runtimes (CVE-2026-111497)

### Fixed
- Pinned Node.js to 22.23.4 and Bun to 1.4.4 across Docker build/runtime stages, CI jobs, and supported-version floors.
- Web image now copies Node.js from the pinned builder stage instead of the floating Alpine package.
- Added a static regression test so older runtime lines fail fast.

## v0.15.1-dev.1793543382 — 2026-11-01 · Dev

### ✨ Generic prepared-document metadata on notes

### Added
- Notes accept generic external-document provenance (`language`, `author`, `source_url`, `published_at`) over MCP and HTTP, stored without fabricated media values and preserved across revisions, retries, and legacy rows.

## v0.15.1-dev.1793542150 — 2026-11-01 · Dev

### ✨ Backup/restore preservation checks

### Added
- Contract test proving a library slice (transcript + canonical markdown + note + revisions + anchors + tags) round-trips through export, delete, and re-import with stable IDs, links, versions, and checksums.

## v0.15.1-dev.1793541284 — 2026-11-01 · Dev

### 🧹 Cancel outstanding Product 2 jobs and remove dead AI library UI

### Removed
- Dead library AI actions (organize with AI, regenerate titles, generate tags) that called removed Product 2 routes, plus their orphan i18n copy.
- Outstanding Product 2 jobs (QUEUED/RUNNING of removed types) are terminally cancelled by forward migration; retained DELETE_KNOWLEDGE work and finished jobs are untouched.

## v0.15.1-dev.1793540056 — 2026-11-01 · Dev

### ✨ Real Postgres/storage/MCP retrieval benchmark

### Added
- Reproducible retrieval benchmark against Postgres FTS + storage + MCP round trips (synonym, informal, long, multi-source, conflicting, no-evidence cases) with p50/p95/p99 latency and output-size budgets.

## v0.15.1-dev.1793538810 — 2026-11-01 · Dev

### 🧹 Remove dead chat-status module and stale product-2 docs

### Removed
- Deleted the unused chat-status key mapper and its test, plus the retired chat screenshot asset.
- Rewrote stale product descriptions (README, CLAUDE.md, transcript-format docs) to the knowledge-base-only boundary; removed the proxy-agent troubleshooting section leftovers.

## v0.15.1-dev.1793537841 — 2026-11-01 · Dev

### ✨ Bounded version-aware reads with explicit errors

### Added
- Narrow transcript reads use a version-aware bounded cache (owner + document + revision, LRU 50 entries/8 MiB) instead of always re-reading storage.
- Explicit read failures: NOT_FOUND, UNAVAILABLE_SOURCE, STALE_REVISION (with current revision); no fabricated fallback content.

## v0.15.1-dev.1793536125 — 2026-11-01 · Dev

### ✨ Validated search filters with deterministic ordering

### Added
- Validated search filters (source, language, dates, tags, folder, documents, source types, archived) over HTTP/MCP with explicit failures.
- Deterministic ordering (score DESC, identity ASC) and owner/status isolation; trash never included.

## v0.15.1-dev.1793534368 — 2026-11-01 · Dev

### 🧹 Remove dead Product 2 i18n strings

### Removed
- Deleted ~162 dead PT/EN copy keys for removed Product 2 surfaces (provider setup, model selection, chat UI, cost dashboard, transcription requests, proxy agent).
- Kept `chat.status.*` keys still used by shared chat-status mapping.

## v0.15.1-dev.1793533246 — 2026-11-01 · Dev

### 🧹 Prepared-content contract docs and MCP guidance

### Added
- Documented prepared-content contract v1 in MCP docs (PT/EN): idempotency, batch import, HTTP 200/201 parity, budgets/bulk path.
- Fixed MCP tool catalog counts (37 tools: 29 READ, 8 WRITE).

## v0.15.1-dev.1793532355 — 2026-11-01 · Dev

### 🧹 Remove proxy-agent tunnel service and admin surface

### Removed
- The residential proxy-agent tunnel service is gone: dedicated image, chisel server, WebSocket tunnel proxy, admin token/status UI, and request settings.
- Orphan proxy settings are cleaned by forward migration; removed admin routes fail closed with 404.

## v0.15.1-dev.1793531042 — 2026-11-01 · Dev

### ✨ Versioned prepared-content ingestion with idempotency

### Added
- Prepared-content contract v1 for notes over MCP (`voxen_create_note` + `voxen_import_notes` batch max 20, per-item outcomes) and HTTP `POST /api/notes` (duplicate returns original with `duplicate:true`; HTTP 200 vs 201).
- Workspace-scoped idempotency via `PreparedIngestKey` with contract version validation and race-safe claim.

## v0.15.1-dev.1793528658 — 2026-11-01 · Dev

### 🧹 Remove browser extension capture surface

### Removed
- The Chromium extension (platform cookie capture, job submission and tracking) is gone, with its tests, packaging, and CI/docs references.
- The extension download page, version endpoint, and bundled ZIP are removed; remaining references redirect to the library.

## v0.15.1-dev.1793528658 — 2026-11-01 · Dev

### 🧹 Drop unused AI, provider, and 3D packages

### Removed
- Unused runtime dependencies are gone: the `ai` SDK, the OpenRouter AI SDK provider, and `three` (kept only as a transitive dependency of the graph renderer).

## v0.15.1-dev.1793525429 — 2026-11-01 · Dev

### 🧹 Drop retired Product 2 tables with chat archive policy

### Removed
- Forward migration drops retired Product 2 tables and enums: conversations, chat turns/messages/approvals/leases, cost events, AI capability checks, automations, research artifacts, and memory shadow state.
- Chat history and cost records are archived first via scripts/export-chat-archive.sh (documented policy; derived/operational rows are intentionally not archived).

## v0.15.1-dev.1793524116 — 2026-11-01 · Dev

### 🧹 Remove the worker service and its pipeline

### Removed
- The Python worker is gone: no more capture pipeline, transcription, model calls, or enrichment scheduling in a separate service.
- Retained maintenance (knowledge deletions) runs in the web process with leases and retry budget; startup drain and interval recover pending work after restart.
- Docker Compose, the combined image, CI, quality gates, and branch protection no longer build, test, or require the worker.

## v0.15.1-dev.1793522341 — 2026-11-01 · Dev

### 🧹 Remove capture, auto-generation, research and saved-media paths

### Removed
- Capture and ingestion entrypoints are gone: jobs and upload routes, saved media, web share target, platform cookies, automations, research artifacts, and enrichment CRUD, on REST and MCP.
- No more automatic titles, summaries, tags, flows, folders, or research: generation endpoints, background enrichment, and provider-backed helpers are removed. Stored content, revisions, and graph evidence stay untouched.
- Capture and chat UI is gone too: queue, job detail, downloads, automations, artifacts, platform accounts, and chat pages now redirect to the library; unknown /api/* paths fail closed with 404 instead of serving the SPA shell.

## v0.15.1-dev.1793518603 — 2026-11-01 · Dev

### 🧹 Remove worker Brain model extraction and compilation scheduling

### Removed
- The worker no longer runs model-based Brain extraction: no grounded entity/claim extraction, no compilation dispatch, no brain queue in the enrichment round-robin.
- Deterministic graph indexing, reindex repair, and stored evidence are untouched.

## v0.15.1-dev.1793517628 — 2026-11-01 · Dev

### 🧹 Remove model-provider layer, model config and cost UI

### Removed
- The model-provider layer is gone: no OpenRouter client, model defaults, capability probes, admin model catalog, or cost dashboard.
- Setup and onboarding complete with instance preferences only; no provider key, model selection, or compatibility checks.
- Model settings keys stay readable for existing installs until the ingestion cleanup drops them.

## v0.15.1-dev.1793515974 — 2026-11-01 · Dev

### 🧹 Remove server-side agentic chat runtime and API

### Removed
- The built-in agentic chat runtime is gone from the server: no more /api/chat routes, turn reconciliation, model routing, HITL approvals, or chat tool execution.
- Chat history tables stay untouched in this step and will be archived and dropped in a dedicated migration. The chat UI shell will be removed separately.

## v0.15.1-dev.1793515974 — 2026-11-01 · Dev

### 🧹 Remove built-in embedding inference and semantic rescue

### Removed
- Built-in embedding inference and semantic-rescue reranking are gone: retrieval is deterministic full-text search, and no model calls happen on reads.
- Removed the embedding settings, capability probe, hybrid benchmark path, and the worker embedding writer. Stored vectors from earlier versions are ignored and cleaned by existing metadata maintenance.

## v0.15.1-dev.1793513605 — 2026-11-01 · Dev

### 🧹 Remove Mem0 conversational-memory integration

### Removed
- The optional Mem0 shadow integration is gone: no memory provider, shadow coordinator, evaluation CLI, account-deletion fence, or memory env vars.
- Chat turns no longer record anything to external memory; docs point to stored knowledge and the deterministic graph instead.

## v0.15.1-dev.1793512349 — 2026-11-01 · Dev

### ✨ Knowledge deletions finish in the web app without the worker

### Changed
- Permanent deletions of transcripts, notes, saved media, folders, and research now execute inside the web app and recover after restart; the analysis worker is no longer required for maintenance.
- Retired leases are reclaimed automatically with the same three-attempt budget, and cancelled deletions keep prior behavior.

## v0.15.1-dev.1793509652 — 2026-11-01 · Dev

### ✨ Setup completes without a model-provider key; reads use stored values

### Changed
- Fresh installations complete onboarding and enable the knowledge base with no model-provider account, key, or model configuration.
- Setup status now reflects onboarding readiness; provider-key presence is reported separately.
- Transcript briefs return already-stored summaries and tags; missing values no longer trigger inference.

## v0.15.1-dev.1791278414 — 2026-10-06 · Dev

### 🔒 OAuth MCP atualizado com clientes por metadados e concessões preservadas

- Upgrade Better Auth and its enabled packages to 1.7.7 with additive resource and signing-key metadata migrations, preserving existing accounts, sessions, keys and refresh grants.
- Support secure HTTPS client metadata documents, explicit resource links and strict dynamic loopback callbacks; retain immediate JWT revocation and live authorization checks.

## v0.15.1-dev.1791273653 — 2026-10-06 · Dev

### 🐛 Revisão de pesquisas sem sobrescrever alterações simultâneas

### Fixed
- Require the observed research revision and checksum for manual review, editing and cancellation through MCP and the web API, preserving unsaved drafts on conflicts.
- Persist retryable graph synchronization together with saved research, hide obsolete graph evidence, and keep research reads free of repair side effects.

## v0.15.1-dev.1791271650 — 2026-10-06 · Dev

### ⚡ Reliable MCP hubs on larger graphs

Hub queries aggregate eligible edge endpoints through indexed identity lookups, preserving ownership and provenance checks without repeated full owner scans. Bounded MCP graph reads avoid JIT compilation overhead and retain their three-second SQL deadline.

## v0.15.1-dev.1791266554 — 2026-10-06 · Dev

### 🔒 Safer MCP credentials, permissions and result contracts

Copied agent guidance no longer includes bearer secrets, and token lists expose only public metadata. New tokens default to READ and a 90-day expiry; users can explicitly choose write access or no expiry.

All 44 tools now declare scopes, effects and validated output schemas. READ credentials can monitor ingestion jobs. Large reads use signed, owner-bound JSON continuation; large write replies provide safe follow-up identifiers without a write continuation. Stable listing cursors survive inserts, edits and deletion.

MCP now bounds arguments, responses, concurrency and heavy graph queries, preserves authentication availability errors, emits safe diagnostics and prunes operational OAuth audit records. Connection guidance and the reported build version match the running application.

## v0.15.1-dev.1791254360 — 2026-10-05 · Dev

### ✨ Modern MCP protocol with legacy client compatibility

The MCP endpoint supports protocol revision 2026-07-28 through the maintained
official SDK while preserving 2025-era clients and JSON tool responses. Invalid
transport requests return protocol errors, request bodies are bounded to one
MiB, and per-request resources close on success, failure or cancellation.

## v0.15.1-dev.1791251164 — 2026-10-05 · Dev

### 🐛 MCP graph paths and evidence stay consistent

MCP graph paths now preserve the requested endpoints and show traversal order
when relationships are stored in the opposite direction. Queries exclude
cyclic walks and use a bounded execution deadline.

Archived graph queries exclude trash, and evidence checks verify the current
owner, source version and research state. Read-only research tools report
freshness without changing research records or deleting graph projections.

Update vulnerable transitive dependencies identified by the delivery security audits: source-map-js, proxy-addr and multidict.

## v0.15.1-dev.1791216502 — 2026-10-05 · Dev

### 🐛 More reliable TikTok and web imports

TikTok imports use an updated extractor to restore downloads affected by recent
changes to public video pages.

Temporary connection failures, web timeouts and source request limits now receive
bounded automatic retries. Imports with long cooldowns return to the queue so
other content can continue processing. If the source remains unavailable, Voxen
explains that automatic attempts ended and offers retry or manual upload.

Network and document-processing dependencies also receive compatible security
updates. Source access restrictions and safety checks remain enforced.

## v0.15.1-dev.1790103610 — 2026-09-22 · Dev

### 🐛 Update notices name the release channel, and dev drift is caught early

The sidebar update button now states which channel the available release
belongs to ("PRODUÇÃO vX.Y.Z disponível") and keeps the installed channel
explicit in the details line, instead of showing only the version. A scheduled
guard fails when the development version is not ahead of the latest stable
version, and the automatic development version bump no longer stalls on
advisory security findings once the protected checks are green.

## v0.15.1-dev.1790103610 — 2026-09-22 · Dev

### ✨ X transcripts can be reprocessed in place

Submitting an X URL that already has a transcript returns the existing one, so
a failed or outdated analysis had no retry. The transcript page now offers a
reprocess action for X posts that re-runs retrieval and analysis against the
same transcript: changed content is versioned, summary and tags are rebuilt
from the new text, and dependent artifacts are invalidated. When retrieval
fails, the job fails and the transcript shows the error while keeping the
stored content. Web pages keep their existing refresh flow.

## v0.15.1-dev.1790103610 — 2026-09-22 · Dev

### 🐛 X posts are captured from the public source before the model analyzes them

X ingestion now retrieves the public post text, author, date, metrics, and
media directly from the source before asking the model to analyze it. When the
model cannot retrieve the post, the captured content is preserved instead of
storing an answer that only describes the failure. If neither path can reach
the post, the ingestion fails with an actionable message instead of leaving a
summary built on a failure narrative.

## v0.15.1-dev.1790103610 — 2026-09-22 · Dev

### 🐛 MinIO profile uses images published on Quay

The `minio/minio` and `minio/mc` repositories are no longer available on Docker
Hub, which broke the optional S3 profile, the CORS helper script, and the
Easypanel smoke test in CI. All references now pull the official images from
`quay.io/minio`.

## v0.15.0 — 2026-09-12 · Produção

### Voxen 0.15.0 — a more capable personal knowledge workspace

## A knowledge graph that helps explain personal context

The Brain now keeps temporal facts, safer entity aliases, durable graph
compilation, community detection, personalized ranking, and interest signals.
The Guide can turn those signals into explainable personal recommendations, and
chat and MCP can use the current user's graph context without crossing
workspace boundaries. An optional Mem0 shadow evaluation is available for
measurement only and is disabled by default.

## More control over captured knowledge

Voxen can ingest batches of URLs, save private media before ingestion, and
delete knowledge safely in the background. Notes and transcripts support
versioned, surgical edits while retaining original evidence and exact passage
anchors. Mermaid flows are reviewable and interactive, and research enrichment
can follow bounded gaps back to the original cited source.

## Clearer retrieval and chat evidence

Chat search now combines complementary knowledge-base queries and shows the
queries, sources, and semantic-retrieval contribution behind a result. Chat
references can open inside Voxen, including external web and X citations, while
reasoning collapses when the answer begins so the response stays readable.
MCP clients can connect through OAuth 2.1, with clearer setup guidance and
theme-aware configuration.

## More resilient self-hosted operations

Ingestion recovery now distinguishes provider failures, retries temporary
contention, avoids duplicate source processing, and surfaces actionable YouTube,
TikTok, and OpenRouter diagnostics. Structured logs and safer operational
filters make copied Docker or Easypanel logs easier to investigate without
exposing provider payloads or credentials. New self-hosted installations use a
local storage volume by default, while existing deployments retain their
configured storage.

## Operational notes

This release includes database migrations. Back up the instance before
upgrading and let the normal deployment migration step complete before serving
traffic. The new graph, enrichment, and shadow-evaluation capabilities remain
bounded by the current user's workspace; Mem0 remains opt-in and requires a
separately hosted service.

## v0.14.5-dev.1787243657 — 2026-08-20 · Dev

### ✨ Clearer knowledge-base search in chat

Chat now searches the knowledge base with complementary query variations and combines duplicate matches. Expand the search step to see the queries used, result sources, and whether semantic retrieval helped.

## v0.14.5-dev.1787241267 — 2026-08-20 · Dev

### 🐛 External research sources now open from chat citations

When an answer uses a web or X research source, its citation now becomes a clickable source link instead of remaining as a raw reference marker. Library citations continue to open their in-app reference panel.

## v0.14.5-dev.1786800398 — 2026-08-15 · Dev

### 🐛 More reliable reprocessing, duplicate prevention, and diagnostics

Voxen now recognizes TikTok short links and their canonical URLs as the same source before creating or retrying jobs, preventing duplicate processing even under concurrent requests. Complementary research also tolerates provider responses that contain valid citations but omit the search-usage field, while preserving conservative cost accounting.

Application diagnostics are now emitted as safe, structured JSON with request and job correlation fields. A new operational collector can filter copied Docker or Easypanel logs by time, service, severity, event, job, request, or error code without exposing provider payloads or credentials.

## v0.14.5-dev.1786776377 — 2026-08-15 · Dev

### 🐛 More reliable TikTok imports and clearer provider errors

Public TikTok links now have an additional recovery path when the standard media
extractor is blocked, while still retrying temporary network failures. Voxen also
identifies exhausted OpenRouter credits explicitly in the queue and research
context instead of presenting the failure as a model compatibility problem.

## v0.14.5-dev.1786770366 — 2026-08-15 · Dev

### 🐛 Ingestions now recover without stale failures

The processing queue now retries temporary Brain contention and automatically
clears resolved warnings without repeating the canonical ingestion. Research
enrichment no longer changes a completed ingestion into a failure, while X,
TikTok, and OpenRouter errors provide safer and more actionable guidance.

## v0.14.5-dev.1786577267 — 2026-08-12 · Dev

### 🐛 A blocked YouTube download now names every way to unblock it

When YouTube refuses an automated download, the message you get is the only
guidance available — and it listed two of the three fixes this deployment
supports. The one it left out is the one that works on a rented server, which is
where the block almost always happens.

It now names all three, in the order worth trying: a PO token provider, a
residential proxy, or your YouTube cookies. Manual upload still works
immediately, and that is said first.

A related silence is gone too. Before downloading, the worker tries to fetch
existing captions, and a failure there was invisible in the logs. "This video
has no captions" and "the captions endpoint is blocked too" looked identical,
even though only the second one is worth acting on.

## v0.14.5-dev.1786563888 — 2026-08-12 · Dev

### 🐛 Worker logs now say which failure happened instead of a generic one

Twenty-three internal failure codes never reached the logs. A safety filter,
which exists to keep external error messages out of log output, silently
replaced any code it did not recognise with a generic one — and its list had
fallen behind the code. Every research enrichment failure, several brain
extraction and summary failures, provider rate limiting, saved media errors and
media cleanup errors all surfaced as the same anonymous entry, so an upstream
outage looked identical to any other unexpected error.

The list is now complete, and a test keeps it that way: adding a failure code
without registering it fails the build instead of going quiet in production. The
check reads the source tree rather than matching text, so it covers the codes
that never appear literally at the point they are logged.

Separately, brain extraction reported success when it had actually postponed
work. When the graph write lock was busy the run finished with a completion
entry showing zero concepts, which reads exactly like a document that genuinely
had none. It now reports incomplete, with the number of postponed segments, so
the two cases can be told apart.

## v0.14.5-dev.1786563888 — 2026-08-12 · Dev

### 🧹 The AI SDK is back on a current patch release

The `ai` package, which runs the whole agent loop — tool approvals, timeout
budgets and streaming — had been pinned forty patch releases behind, with that
many releases of fixes sitting unapplied on the most critical dependency in the
app.

Catching up changed one behaviour the chat depended on: the newer package
delivers empty text chunks that the old one filtered out, which would have split
a single stretch of reasoning into two separate blocks. That is handled, so the
reasoning panel keeps behaving as before.

It is now current. The dependency automation was also regrouped so this cannot
happen the same way again: routine updates from the same family now arrive as
one pull request instead of one each, which stops a handful of parked reviews
from blocking every other update behind them.

## v0.14.5-dev.1786552219 — 2026-08-12 · Dev

### 🧹 Components from shadcn-format registries can now be installed by CLI

Every component under the web app's `ui` directory had been transcribed by hand,
because the project had no `components.json` and therefore no supported way to
pull one from a shadcn-format registry. Each addition meant copying from GitHub,
rewriting imports and installing dependencies manually.

The file now exists, written by hand rather than generated, so that
`shadcn init` never touches the stylesheet that defines the four theme packs. It
buys scaffolding only — file placement, alias resolution and dependency install.
Registry components still arrive in shadcn's token vocabulary and still need a
manual pass onto the project's own tokens before they are usable.

## v0.14.5-dev.1786538447 — 2026-08-12 · Dev

### 🎨 The thinking block now closes when the answer starts

The reasoning timeline used to stay open for the whole answer, so the response
streamed in below a wall of tool rows and reasoning text and only moved up once
the turn had finished. It now collapses as soon as the first words of the answer
arrive, and stays closed for the rest of the turn even when the assistant calls
more tools afterwards.

Opening the block yourself still wins: if you expand it to follow the reasoning,
nothing closes it under you. A turn that ends without a written answer, having
only run tools, still closes shortly after it finishes.

## v0.14.5-dev.1786535868 — 2026-08-12 · Dev

### 🧹 CI now blocks a pull request that updates only one of the two agent rule trees

The repository keeps `.agents/` as a mirror of `.claude/`, because that is the
tree Codex loads. Nothing verified it, and the trees drifted silently once: a
pull request added skill frontmatter to `.claude/` alone and it went unnoticed
until a reviewer compared them by hand. Left alone, the two harnesses end up
following different rules.

A guard now compares both trees, ignoring only the mandated `.claude/` to
`.agents/` path rewrite and any line-ending difference. It runs as a test inside
the already-required `Test TS (apps/web)` check, so a pull request touching one
tree without the other fails before merge. `node scripts/agents-mirror.mjs --fix`
regenerates the mirror, and `node scripts/agents-mirror.mjs` reports drift
without changing anything.

## v0.14.5-dev.1786524207 — 2026-08-12 · Dev

### ✨ Optional conversational-memory shadow evaluation

Voxen can now evaluate a separately hosted Mem0 OSS service without changing
answers or canonical knowledge. The adapter is disabled by default, isolates
users through opaque server-derived subjects, records provenance only after a
completed chat turn, and removes remote memories before account deletion. A
privacy-safe live harness measures retrieval quality, isolation, deletion,
latency, token volume, and reported cost before any future controlled use.

## v0.14.5-dev.1786514157 — 2026-08-12 · Dev

### ✨ Temporal Brain facts and safer entity resolution

Voxen now distinguishes when a relation was observed from when it was valid,
keeps historical fact versions with citations, and exposes bounded current or
point-in-time Brain retrieval to the in-app assistant and MCP. Evidence-backed
aliases improve entity discovery without destructively merging homonyms.

## v0.14.5-dev.1786503242 — 2026-08-11 · Dev

### ✨ Personal graph context for chat and MCP

Voxen now gives its in-app agent and MCP clients the same bounded,
explainable personal context. Explicit feedback, inferred interests, trends,
and graph-ranked sources stay distinguishable, user-scoped, and linked to
authorized evidence.

The context guides discovery without becoming factual evidence: agents must
still open and verify sources before making claims. Negative preferences never
become positive ranking seeds, unavailable context degrades safely, and MCP
read tokens gain the new `voxen_personal_context` tool.

## v0.14.5-dev.1786497875 — 2026-08-11 · Dev

### ✨ An explainable Guide for personal knowledge trends

Voxen now turns the signed-in user's own interest signals and knowledge graph
into a dedicated personal Guide. It separates emerging, steady, and cooling
interests across short-, medium-, and long-term horizons, then recommends
existing sources using weighted Personalized PageRank.

Every trend and recommendation includes inspectable evidence: explicit
feedback, observed actions, supporting sources, community membership, or
structural graph relevance. The Guide is deterministic, never asks a language
model to invent preferences, discloses uniform fallbacks and truncated graph
snapshots, and remains isolated to active content owned by the current user.

## v0.14.5-dev.1786492801 — 2026-08-11 · Dev

### ✨ Weighted graph importance shaped by durable interests

The knowledge graph now distinguishes raw connection count from weighted
importance. It calculates weighted degree, structural PageRank, and a separate
Personalized PageRank based only on the signed-in user's positive durable
interest projections.

Graph hubs now prioritize stronger, better-supported relationships instead of
treating every edge equally. When no personal seed is available in the visible
graph, Voxen uses an explicit uniform fallback. Algorithm version, convergence,
projection watermark, seed counts, and snapshot truncation remain inspectable
without exposing another user's interests.

## v0.14.5-dev.1786487522 — 2026-08-11 · Dev

### ✨ Knowledge graph communities now reveal cohesive themes

Voxen now detects weighted Leiden communities in each authorized knowledge-graph view. Confidence, evidence quality, and relationship semantics influence the partition, so a weak bridge no longer collapses two dense themes into one group. The graph API also reports deterministic algorithm metadata and explainable cohesion metrics, while the 2D and 3D views use the same server partition.

Isolated nodes remain visible without being promoted as meaningful themes. If Leiden cannot run, the graph remains available through a deterministic connected-components fallback identified in the response.

## v0.14.5-dev.1786484273 — 2026-08-11 · Dev

### ✨ Explainable personal interest horizons

Voxen now builds separate short-, medium-, and long-term interest projections from personal transcript activity. Each projected topic, entity, tag, folder, author, channel, or source keeps explicit preference and inferred interest as distinct scores with bounded evidence.

Temporary session intent now has its own user-scoped, expiring store. A research detour can guide the current session without silently rewriting the durable personal profile.

## v0.14.5-dev.1786480831 — 2026-08-11 · Dev

### ✨ Personal interest signals

- Added an accessible “Tune your Guide” card to transcript details with reversible “More like this” and “Less like this” choices.
- Stored observed views and explicit preferences as separate, user-scoped event types so merely opening content never becomes a declared preference.
- Added an append-only audit trail, daily view deduplication, strict database constraints, and cascade cleanup when content is permanently deleted.

## v0.14.5-dev.1786478001 — 2026-08-11 · Dev

### ✨ Explore the knowledge graph of each transcript

Transcript pages now show the concepts and grounded relations extracted from that source. Switch between the knowledge inside the transcript and its connections to the wider library, inspect confidence and evidence, jump to supported passages, or continue exploring from the same focus in the global graph.

## v0.14.5-dev.1786430065 — 2026-08-11 · Dev

### 🐛 Reliable deletion during graph activity

Background knowledge deletion now returns to the durable queue with a short
delay while another operation holds the user's graph lease. Temporary graph
activity no longer turns a valid deletion into a failed job or blocks unrelated
worker tasks indefinitely.

## v0.14.5-dev.1786428747 — 2026-08-11 · Dev

### 🎨 Searchable library filters and numbered pages

The Library now keeps its search, page, period, status, inbox, folder, and tag
filters in the URL. Folder and tag discovery is visible and searchable, active
filters can be cleared together, and numbered pagination replaces the previous
load-more flow while preserving filters across browser navigation and shared
links.

## v0.14.5-dev.1786427252 — 2026-08-11 · Dev

### 🔒 Smaller worker runtime attack surface

The production worker image no longer includes the unused global Python package
installer and its vendored dependencies. Runtime dependencies remain locked in
the uv-managed virtual environment, while image vulnerability scans now inspect
only packages that the worker can execute.

## v0.14.5-dev.1786366281 — 2026-08-10 · Dev

### ✨ Safe background deletion across the knowledge base

Knowledge deletion now runs through Voxen's durable job queue instead of holding
the browser, internal assistant, or MCP request open while storage and graph data
are removed. Transcripts, notes and note trees, saved media, library folders, and
reviewable transcript context share the same observable and retryable workflow.

The internal assistant always presents a destructive confirmation before
enqueueing a deletion. MCP clients receive a write-scoped deletion tool that
requires the user-owned target identifier, its exact current title, and an
explicit confirmation flag. Cross-workspace targets remain indistinguishable
from missing content. Transcript hard deletion requires the content to remain in
trash and is serialized against source refresh; folder cascades reject corrupted
cross-workspace trees.

The queue and job detail views now show deletion-specific progress and terminal
feedback. Graph cleanup is source-scoped, preserves unrelated manual evidence,
and invalidates the user's graph snapshot only after the background mutation.

## v0.14.5-dev.1786354871 — 2026-08-10 · Dev

### 🎨 Explore Mermaid diagrams with an interactive canvas

Mermaid diagrams in chat responses, notes, and transcript content now open in an interactive
canvas. You can zoom from 50% to 300%, drag to inspect large flows, reset the view, and expand the
diagram into a focused near-full-screen workspace. Mouse, touch, wheel, and keyboard controls are
supported without weakening Voxen's strict SVG sanitization.

## v0.14.5-dev.1786352459 — 2026-08-10 · Dev

### ✨ Correct transcripts without changing original evidence

Transcript details now include a reviewable correction layer for exact replacements and
insertions. Every accepted change creates an immutable revision, keeps the captured source
untouched, detects concurrent edits, and can be inspected, restored, or reset from the web
interface. Search, summaries, chat retrieval, and grounded graph compilation consume the active
correction while preserving source provenance.

The integrated assistant can propose a bounded correction preview that always requires explicit
approval. MCP clients with write scope receive the same revision-aware correction and restore
operations; read-only tokens can search and inspect correction history without gaining mutation
access.

## v0.14.5-dev.1786341311 — 2026-08-10 · Dev

### ✨ Safe, versioned note editing

Notes now keep immutable revision history across the web interface, chat, and MCP. Voxen can locate and change an exact passage without replacing the entire document, detects concurrent edits before they overwrite newer work, preserves the local draft during a conflict, and lets users inspect or restore an earlier revision. Graph links and transcript evidence remain connected while only the edited note is refreshed.

Chat confirmations show a server-validated, bounded before/after preview, and paginated history keeps every revision accessible even after long editing sessions.

## v0.14.5-dev.1786329638 — 2026-08-09 · Dev

### ✨ Explore the complete knowledge graph from the server

Graph search now covers every active node owned by the current user instead of only the
rendered snapshot. Selecting a result loads a bounded one- or two-hop neighborhood, while
the default view reports complete candidate totals and prioritizes representative content.

## v0.14.5-dev.1786324652 — 2026-08-09 · Dev

### 🐛 Semantic graph indexing now recovers automatically

Semantic graph extraction now resumes after temporary worker, provider, or graph-lock
interruptions instead of leaving transcript concepts and relationships pending indefinitely.
Graph status also distinguishes source-node coverage from semantic segment progress, making
pending, retrying, completed, skipped, and terminal work observable.

## v0.14.5-dev.1786233786 — 2026-08-08 · Dev

### 🐛 Recover interrupted saved-media migrations during startup

Voxen now detects the known interrupted saved-media migration, repairs and validates its
database objects idempotently, and resumes pending Prisma migrations. Unrecognized migration
failures continue to stop startup for explicit operator review.

## v0.14.5-dev.1786224946 — 2026-08-08 · Dev

### ✨ Research gaps with the original source and a visible trail

When selective research detects missing or inconsistent context, Voxen can now consult a
sanitized reference to the original source before performing up to two complementary public
searches. Planning, source consultation, research, synthesis, retries, failures, cancellation,
and completion remain visible in the originating queue item without reopening a completed job.
External evidence stays separate from the canonical summary as reviewable additional context.

## v0.14.5-dev.1786218603 — 2026-08-08 · Dev

### ✨ Reviewable Mermaid flows for transcripts

- Generate or regenerate a visual flow from a transcript without changing its canonical text or summary.
- Render validated Mermaid flowcharts in the transcript view and Markdown responses with a safe source fallback.
- Include the derived flow in full transcript reads from the integrated chat and MCP.

## v0.14.5-dev.1786211865 — 2026-08-08 · Dev

### 🐛 Correct MCP client setup contrast across themes

The selected MCP client configuration now uses a theme-safe nested surface and a horizontally scrollable client selector on narrow screens.

## v0.14.5-dev.1786209842 — 2026-08-08 · Dev

### ✨ Batch URL ingestion across the app, chat, and MCP

Voxen now accepts up to 20 links at once. Each link receives its own queue job and visible result,
so invalid, duplicate, existing, and newly queued sources can be handled independently.

## v0.14.5-dev.1786207296 — 2026-08-08 · Dev

### ✨ Save private media before adding it to the knowledge base

The new Downloads page stores supported YouTube, Instagram, TikTok, and X videos in the configured local volume or S3-compatible storage without exposing them to Graph, chat, AI retrieval, or MCP. Each user gets an isolated library, authenticated range downloads, durable queue progress, bounded files, safe retries, and an explicit action to process a saved file through Voxen later without downloading the source again. Permanently deleting the linked transcript keeps the saved media available for future processing.

## v0.14.5-dev.1786200221 — 2026-08-08 · Dev

### ✨ Chat references open inside Voxen

Verified citations now open their source content in the existing side panel, preserving the conversation and offering an explicit action for the full transcript page.

## v0.14.5-dev.1786191801 — 2026-08-08 · Dev

### 🐛 MCP client configuration now follows the active theme

The client configuration panel on **Account → MCP Access** now uses the application surface palette. The panel remains readable in dark, light, and alternate interface themes instead of rendering a light text color as its background.

## v0.14.5-dev.1786187187 — 2026-08-08 · Dev

### ✨ MCP clients can connect through OAuth 2.1

Voxen now provides standards-based OAuth discovery, Authorization Code with
PKCE, rotating refresh tokens, revocation, consent, and read/write scopes for
remote MCP clients. Administrators can enable the capability and pre-register
public or confidential clients, while each user controls their own grants.
Existing personal MCP tokens continue to work unchanged.

## v0.14.5-dev.1786179760 — 2026-08-08 · Dev

### 🧹 Complete MCP client setup guidance

The MCP account page now provides copyable connection details for Codex,
Claude Code, OpenAI, Anthropic, Cursor, and MCP Inspector. Equivalent English
and Brazilian Portuguese guides document compatibility, token safety, public
HTTPS requirements, and actionable troubleshooting. Grok Web is clearly marked
as requiring the upcoming OAuth delivery instead of accepting personal tokens.

## v0.14.5-dev.1786178078 — 2026-08-08 · Dev

### 🐛 Resilient OpenRouter model fallbacks

OpenRouter rate limits are now treated as temporary failures with bounded retry
delays and a clear, actionable message. Administrators can configure one
compatible fallback for every AI model purpose, while initial setup suggests
safe alternatives automatically. Runtime usage and costs identify the model
that actually answered.

## v0.14.5-dev.1786127306 — 2026-08-07 · Dev

### 🐛 The dev container image now follows versioned code

After each automatic development version pull request passes CI and merges,
Voxen now publishes the combined image and waits for the registry push to
succeed. The mutable `dev` tag, its versioned tag, and the immutable SHA tag
therefore advance together, while `latest` remains reserved for stable
releases. Intermediate feature commits still do not publish deployable images.

## v0.14.5-dev.1786123967 — 2026-08-07 · Dev

### ✨ Summaries can trigger bounded optional research

Administrators can keep post-summary research off, allow manual requests, or
enable selective automatic checks. The canonical summary remains
transcript-only; the durable second stage may perform zero or bounded web
searches and always creates a cited suggestion for review. Failures, retries,
and cancellation never block a completed transcript. Tool-free planning is
isolated from bounded search requests, while policy and content lifecycle
changes cancel incompatible work across transaction-safe boundaries.

## v0.14.5-dev.1786116413 — 2026-08-07 · Dev

### ✨ External context is cited and reviewable

Transcript pages now have a separate additional-context lifecycle for external
research. Suggested results retain structured citations, model and cost
provenance, source freshness, and review status without changing the canonical
transcript or summary. Only fresh context explicitly accepted by the user can
enter search and Brain; dismissal or deletion removes only its derivatives.

## v0.14.5-dev.1786111854 — 2026-08-07 · Dev

### ✨ Notes can retain exact transcript passages

Text selected in a transcript can now become a note with verified line and
timestamp anchors. Anchored notes navigate back to and highlight the original
passage, remain available through the user-scoped API and MCP server, and keep
their evidence separate from authored note content. A source refresh marks an
outdated anchor stale instead of silently moving it.

## v0.14.5-dev.1786107441 — 2026-08-07 · Dev

### ✨ A newer published release is visible in navigation

Voxen now checks the official GitHub stable release from the server and shows
an update notice directly above What's new only when that release is newer than
the running build. The notice identifies the installed version and whether the
instance is running a development or production build. GitHub failures remain
silent and never interrupt navigation.

## v0.14.5-dev.1786104989 — 2026-08-07 · Dev

### 🛠️ New self-hosted installs use a local volume by default

New single-host installations no longer require MinIO. Web and worker share a
private persistent volume at `/data/storage` behind the same provider-neutral
contract, with atomic writes, authenticated reads, media ranges, path
containment, health checks, persistent-mount validation, consistent backups,
and non-root runtime access. Legacy Garage variables and mounted credentials
files remain supported by both runtimes.
Backup topology follows the active endpoint and container, so an obsolete MinIO
volume cannot be mistaken for a backup of external S3.
Existing non-empty S3 or Garage configuration remains on S3, while MinIO is an
explicit optional profile.

## v0.14.4 — 2026-08-07 · Produção

### Voxen 0.14.4 — clearer beta expectations

## Beta status made explicit

The public README now identifies Voxen as a beta under active validation. It
sets clear expectations that bugs, integration regressions, rough edges, and
breaking changes can still occur, and recommends backing up instance data and
reviewing release notes before upgrades.

## Validated workflows and community feedback

The project now documents the workflows already used by the maintainer for
supported YouTube and TikTok links, selected public web pages, and especially
posts from X. It also explains the practical goal of consolidating useful links
from social feeds, bookmarks, and personal notes into one searchable knowledge
library. Community members are invited to share experience and product ideas
through GitHub Discussions or reproducible issues without exposing private
data, credentials, or unredacted logs.

## Operational impact

This release changes public documentation and version metadata only. It does
not alter application runtime behavior, database schemas, deployment topology,
or configuration requirements.

## v0.14.3 — 2026-08-07 · Produção

### Voxen 0.14.3 — open-source launch readiness

## Focused workspace and evidence flow

The focused interface now behaves as a true workspace: its collapsed rail is
centered, the sources surface opens as part of the background workspace, and
the conversation contracts without the floating header covering content. Shell
spacing, mobile chat clearance, and the compact scrollbar controls were refined
as well. Artifacts are deliberately paused in navigation while their next
product iteration is prepared.

## Clearer personal and administrative boundaries

Personal profile, platform-account, and MCP pages now share the same page
hierarchy as the rest of the product. Instance configuration remains visibly
separate for administrators, with OIDC SSO support and stronger controls for
accounts, roles, and user isolation.

## Library retrieval informed by the knowledge graph

Transcript search is easier to reach and can use related concepts already
grounded in the graph in addition to traditional text fields. The additional
signal has controlled weight, skips short queries, and remains limited to the
current user's knowledge base.

## Trustworthy chat and release information

Chat reasoning renders Markdown using the same sanitization as responses. The
What's New feed is now bound to the environment that is actually running:
development and production histories cannot be mixed through a URL parameter.
New entries can carry curated English and Brazilian Portuguese text, while
legacy entries continue to fall back safely.

## Easier self-hosted deployment

The Easypanel guide now documents the supported single-image topology: one
combined Voxen App runs the web/API, worker, and integrated chat runtime, while
PostgreSQL, Redis, and S3-compatible storage remain persistent services. The
residential proxy agent is explicitly optional for VPS media extraction.

## v0.14.3-dev.1786078906 — 2026-08-07 · Dev

### 🐛 Legacy package retirement now has one deletion policy

The public release contract now consistently requires deleting the obsolete
web, worker, and chat packages together with all historical versions. The
release history and automated readiness checks enforce the same policy.

## v0.14.3-dev.1786076787 — 2026-08-07 · Dev

### 🐛 Protected version automation works with read-only defaults

GitHub Actions keeps read-only permissions by default while the repository
policy now permits the version workflow to create its protected pull request.

## v0.14.3-dev.1786076787 — 2026-08-07 · Dev

### 🐛 Repository topic policy converges reliably

The repository policy checker now compares GitHub topics as a set, preventing
false drift reports when the API returns the same topics in insertion order.

## v0.14.3-dev.1786075127 — 2026-08-07 · Dev

### 🔒 Open-source launch readiness

Voxen's public documentation now matches the integrated agent architecture,
the README presents the chat and knowledge-library experience, and production
dependencies were updated to patched releases. Repository policy is also
versioned for read-only workflow defaults and a clean squash-only history. The
public covers use anonymous demo data, and Dependabot monitors every supported
container image.

## v0.14.3-dev.1786071600 — 2026-08-06 · Dev

### 🧹 Retire legacy component images from public releases

Stable releases now publish the combined Voxen image as the only public
application image. The obsolete web, worker, and chat packages are deleted from
GHCR together with their historical versions and are no longer republished.

## v0.14.2 — 2026-08-05 · Produção

### Voxen 0.14.2 — focused knowledge workspaces and safer operations

## Focused workspace and evidence flow

The focused interface now behaves as a true workspace: its collapsed rail is
centered, the sources surface opens as part of the background workspace, and
the conversation contracts without the floating header covering content. Shell
spacing, mobile chat clearance, and the compact scrollbar controls were refined
as well. Artifacts are deliberately paused in navigation while their next
product iteration is prepared.

## Clearer personal and administrative boundaries

Personal profile, platform-account, and MCP pages now share the same page
hierarchy as the rest of the product. Instance configuration remains visibly
separate for administrators, with OIDC SSO support and stronger controls for
accounts, roles, and user isolation.

## Library retrieval informed by the knowledge graph

Transcript search is easier to reach and can use related concepts already
grounded in the graph in addition to traditional text fields. The additional
signal has controlled weight, skips short queries, and remains limited to the
current user's knowledge base.

## Trustworthy chat and release information

Chat reasoning renders Markdown using the same sanitization as responses. The
What's New feed is now bound to the environment that is actually running:
development and production histories cannot be mixed through a URL parameter.
New entries can carry curated English and Brazilian Portuguese text, while
legacy entries continue to fall back safely.

## Easier self-hosted deployment

The Easypanel guide now documents the supported single-image topology: one
combined Voxen App runs the web/API, worker, and integrated chat runtime, while
PostgreSQL, Redis, and S3-compatible storage remain persistent services. The
residential proxy agent is explicitly optional for VPS media extraction.

## v0.14.2-dev.1785911083 — 2026-08-05 · Dev

### 🐛 What's new now follows the active environment and language

The What's new feed now follows the environment actually running the instance:
development builds show only development entries, while stable deployments show
only production releases. The environment is informative rather than a manual
filter, so URLs cannot mix histories from another channel.

New release notes can include curated English and Brazilian Portuguese content.
The page and update details use the selected interface language, while older
single-language entries remain readable until they receive a translation.

## v0.14.1 — 2026-08-05 · Produção

### Voxen 0.14.1 — interface refinada e busca conectada

## Navegação focada mais integrada

A interface focada ganhou uma composição mais coesa: os controles da barra
recolhida ficam centralizados, o painel de fontes passa a fazer parte do fundo
do espaço de trabalho e a conversa se retrai suavemente quando as evidências são
abertas. O cabeçalho flutuante acompanha essa transição sem cobrir o conteúdo.

O espaçamento nas bordas, a altura do cabeçalho e as barras de rolagem também
foram refinados. No desktop, os controles direcionais respeitam os cantos
arredondados; no celular, a primeira mensagem permanece visível abaixo dos
controles. A área de Artefatos fica temporariamente fora da navegação enquanto
seu próximo ciclo de produto é preparado.

## Conta pessoal consistente e separada da administração

Perfil e segurança, contas de plataforma e acesso MCP agora compartilham a mesma
navegação, hierarquia visual e largura de conteúdo das demais páginas. Isso
reforça a separação entre escolhas particulares de cada pessoa e configurações
globais reservadas aos administradores da instância.

## Busca da biblioteca apoiada pelo grafo

A busca das transcrições ocupa uma posição mais fácil de encontrar e passa a
considerar conceitos relacionados já extraídos no grafo, além dos campos
textuais tradicionais. Os sinais adicionais têm peso controlado, ignoram
consultas curtas e continuam estritamente limitados à base do usuário atual.

## Raciocínio do chat com Markdown

O bloco de raciocínio agora apresenta títulos, listas, ênfases e código em
Markdown com a mesma sanitização aplicada às respostas. Textos estruturados
deixam de aparecer como marcação crua sem ampliar a superfície de conteúdo HTML.

## Publicação completa no Easypanel

Releases estáveis agora publicam também a imagem combinada que reúne web, chat e
worker. As tags da versão e `latest` permanecem alinhadas, e uma execução
interrompida pode ser retomada sem recriar a tag da release.

## v0.14.1-dev.1785898252 — 2026-08-04 · Dev

### 🧹 Busca da biblioteca apoiada pelo grafo

A busca da biblioteca ganhou uma posição mais clara e agora também encontra conteúdos por conceitos relacionados no grafo, sempre limitados à base do usuário.

## v0.14.1-dev.1785897416 — 2026-08-04 · Dev

### 🎨 Páginas pessoais de conta mais consistentes

As páginas de perfil, contas de plataforma e acesso MCP agora compartilham uma navegação própria, usam melhor o espaço disponível e permanecem claramente separadas da administração da instância.

## v0.14.1-dev.1785896005 — 2026-08-04 · Dev

### 🐛 Markdown no raciocínio do chat

O raciocínio exibido no chat agora interpreta listas, ênfases, títulos e código em Markdown, mantendo a apresentação compacta e as mesmas proteções usadas nas respostas.

## v0.14.1-dev.1785894389 — 2026-08-04 · Dev

### 🎨 Navegação e fontes mais integradas ao espaço de trabalho

The collapsed navigation rail now centers its controls across the complete
focus-mode gutter. Chat sources open as animated background content while the
conversation and floating controls retract together, and desktop scrollbar
arrows keep additional clearance from rounded application edges.

## v0.14.1-dev.1785875339 — 2026-08-04 · Dev

### 🐛 Mais respiro nas bordas da interface

As páginas voltam a iniciar com uma margem discreta no desktop, sem recuperar a
faixa vazia do cabeçalho. O painel flutuante se afasta da barra de rolagem e as
setas da rolagem passam a ficar centralizadas em áreas próprias, longe dos
cantos arredondados.

## v0.14.1-dev.1785872155 — 2026-08-04 · Dev

### 🐛 Mais espaço útil e navegação mais limpa

O cabeçalho flutuante ocupa menos espaço no desktop e deixa de criar uma faixa
vazia sobre o conteúdo. No celular, as mensagens do chat permanecem abaixo dos
controles, enquanto barras de rolagem mais finas exibem apenas a seta correta em
cada extremidade. A área de Artefatos fica temporariamente fora da navegação até
que seu desenvolvimento seja retomado.

## v0.14.1-dev.1785869169 — 2026-08-04 · Dev

### 🐛 Releases estáveis agora publicam a imagem completa do Easypanel

A publicação de uma release passa a gerar também a imagem combinada com web,
chat e worker, mantendo as tags da versão e `latest` alinhadas. Repetir o fluxo
para a mesma versão recupera uma publicação interrompida sem recriar a tag.

## v0.14.0 — 2026-08-04 · Produção

### Voxen 0.14.0 — espaços pessoais, login empresarial e qualidade verificável

## Uma interface que se adapta a cada pessoa

Cada usuário pode continuar com a navegação clássica ou ativar o novo modo
focado, inspirado no Vesper. Nesse modo, a navegação fica integrada ao fundo e
o conteúdo principal ganha uma superfície dedicada, sem alterar a experiência
em telas menores. A preferência é pessoal, acessível e permanece sincronizada
quando a pessoa retorna a outra aba do navegador.

## Administração e conta pessoal em lugares distintos

Configurações compartilhadas da instância agora vivem em uma área administrativa
própria, separada das páginas de uso diário e dos dados particulares. Modelos,
autenticação, integrações, usuários e custos ficam claros para administradores,
enquanto cada pessoa controla os próprios acessos MCP, expiração e revogação sem
expor segredos de outros usuários.

## Login empresarial com OIDC seguro

Administradores podem configurar provedores OpenID Connect para os domínios da
organização. O fluxo usa PKCE, exige e-mail verificado, valida destinos HTTPS e
mantém a política de aprovação de contas da Voxen. Segredos do provedor ficam
criptografados, tokens do provedor não são armazenados e contas bloqueadas ou
rejeitadas não conseguem criar sessão.

A configuração também preserva desafios DNS ainda válidos ao recarregar a
página, limita tentativas públicas de início de sessão e consulta somente
provedores verificados e ativos. Isso reduz abuso e evita invalidar um registro
TXT que já esteja em propagação.

## Qualidade e migrations verificadas antes do merge

O CI ganhou uma catraca de qualidade que acompanha cobertura, duplicação e
tamanho de arquivos sem exigir que toda a dívida histórica seja resolvida de
uma vez. Novas regressões são bloqueadas e recebem um relatório próprio para
orientar a correção.

O histórico do Prisma também passa por um gate dedicado: mudanças de schema
exigem migrations ordenadas, o histórico integrado não pode ser reescrito e a
evolução completa é reproduzida em PostgreSQL isolado antes do merge.

Os defaults de atualização das tabelas compartilhadas com o worker também foram
restaurados no próprio PostgreSQL. Assim, gravações diretas em segundo plano
continuam seguras mesmo quando não passam pelo cliente Prisma.

## Dependências críticas atualizadas e auditadas

As dependências web e do worker receberam correções para quatro vulnerabilidades
de alta severidade. O CI agora bloqueia novas ocorrências nas duas plataformas,
e a imagem do worker passa a instalar o lockfile auditado de forma estrita para
que o ambiente publicado corresponda ao que foi validado.

## Rolagem e grafo mais previsíveis

O modo focado ganhou barras de rolagem alinhadas às superfícies arredondadas,
com controles direcionais completos no desktop e comportamento preservado em
dispositivos de toque. No grafo, cobertura parcial deixa de aparecer como falha:
a interface explica que o conteúdo está aguardando indexação, respeita a janela
de nova tentativa sem consultas infinitas e atualiza o mapa assim que o processo
converge.

## Novidades de produção confiáveis

A preparação da release agora grava a nota curada no feed de **Novidades** de
forma idempotente. Assim, a página mostra o que realmente chegou à produção,
sem duplicar versões nem confundir entradas de desenvolvimento com releases
estáveis.

O versionamento de desenvolvimento passou a comparar `dev` com `main` e reserva
o próximo patch quando necessário. Builds de teste deixam de parecer anteriores
à versão estável em comparações SemVer, mantendo deploys e atualizações em ordem.

## v0.13.2-dev.1785864563 — 2026-08-04 · Dev

### 🐛 Development builds now stay ahead of the stable release

The automated development-version workflow now compares its package version
with `main`. When both point to the same release core, the next development
build advances to the following patch before adding its timestamp, preserving
correct SemVer ordering for deployments and update detection.

## v0.13.1-dev.1785862977 — 2026-08-04 · Dev

### 🐛 Hardened release reliability, SSO, and database writes

Database defaults used by background processing are restored so direct worker
writes remain safe after migration. OIDC setup now preserves an unexpired DNS
challenge across reloads, and public sign-in initiation has bounded abuse
controls.

The focused scrollbar controls have stronger contrast, session revalidation no
longer loses its first response, and deployment guidance now points to the
correct combined Easypanel image with safer secret handling.

## v0.13.1-dev.1785858147 — 2026-08-04 · Dev

### 🐛 Refined focused scrolling and recoverable graph indexing

Desktop scrollbars now include directional controls and stay visually inset
inside rounded focused panels. Partial Brain coverage is shown as a recoverable
waiting state and retried automatically instead of being logged and presented
as an indexing failure.

## v0.13.1-dev.1785851298 — 2026-08-04 · Dev

### 🔒 Patched vulnerable web and worker dependencies

Patched four HIGH-severity findings reported by the release security scan:

- `fast-uri` 3.1.5 resolves CVE-2026-18446;
- `ip-address` 10.3.1 resolves CVE-2026-69192;
- `aiohttp` 3.14.3 resolves CVE-2026-69244; and
- `cryptography` 50.0.0 resolves CVE-2026-69247.

The worker image now also requires its audited lockfile, installs it strictly,
and pins the `uv` installer image by version and digest. Dependency audits are
gating checks now that both ecosystems pass cleanly.

## v0.13.1-dev.1785801676 — 2026-08-03 · Dev

### ✨ Enterprise login with secure OIDC single sign-on

Voxen administrators can now configure instance-wide OpenID Connect providers from the dedicated **Admin → Authentication** page. Team members discover the correct provider from their email address and use the authentication policy already established for the platform.

The integration supports multiple verified domains and subdomains, preserves Voxen's account approval workflow, and keeps each user's workspace isolated. New federated accounts remain pending until an administrator approves them, while rejected or disabled accounts cannot create sessions.

Provider secrets are encrypted with the instance master key and never returned by the API. Voxen also requires PKCE and verified email claims, refuses unexpected identity-provider redirects, validates public HTTPS endpoints, and does not retain access, refresh, or ID tokens after authentication.

Administrators can rotate provider secrets without breaking linked accounts, safely remove a provider, and recover from an unreadable encrypted configuration by deleting and registering it again.

## v0.13.1-dev.1785776402 — 2026-08-03 · Dev

### 🛠️ Gate de migrations protege o histórico do banco

Pull requests agora preservam o histórico integrado do Prisma, exigem uma nova
migration ordenada para mudanças de schema e reproduzem toda a evolução em um
PostgreSQL isolado. O CI também detecta divergências em relação ao modelo atual
e publica diagnósticos sem credenciais para orientar a correção.

## v0.13.1-dev.1785771252 — 2026-08-03 · Dev

### 🧹 Quality Gate impede regressões graduais no código

O CI agora compara cobertura de testes, duplicação e tamanho de arquivos com
uma linha de base versionada. A catraca permite manter ou melhorar cada métrica,
mas bloqueia novas dívidas e publica um relatório detalhado para orientar a
correção automática da pull request.

## v0.13.1-dev.1785767741 — 2026-08-03 · Dev

### ✨ Personal classic and focused interface modes

- Added a per-user interface preference with the existing Voxen shell as the
  safe default.
- Added an opt-in focused desktop shell inspired by Vesper, where navigation
  belongs to the background canvas and the main content sits in one inset
  surface.
- Added accessible controls in the desktop sidebar, collapsed rail and personal
  account page.
- Kept mobile geometry unchanged and revalidate the preference when returning
  to a browser tab.

## v0.13.1-dev.1785764402 — 2026-08-03 · Dev

### 🎨 Administração e conta pessoal agora têm áreas próprias

A navegação separa claramente o trabalho na base, os dados da conta pessoal e a
configuração compartilhada da instância. Administradores entram em uma área
própria para modelos, integrações, usuários e custos, sem misturar esses controles
com as páginas comuns.

Cada usuário também passa a gerenciar seus próprios tokens MCP em **Conta →
Acesso MCP**, com segredo exibido uma única vez, permissões de leitura/escrita,
expiração opcional e revogação individual. A política de criação continua sob
controle do administrador.

## v0.13.1-dev.1785760507 — 2026-08-03 · Dev

### 🧹 Publicação do projeto passa a usar inglês e merges de release ficam limpos

As superfícies públicas do repositório passam a adotar inglês como idioma
principal. Releases estáveis também recebem um commit com somente `vX.Y.Z` no
assunto e corpo vazio, evitando que ferramentas de deploy exibam todo o
histórico da pull request.

## v0.13.1-dev.1785757969 — 2026-08-03 · Dev

### 🐛 Novidades passa a mostrar as releases de produção

A preparação de uma versão estável agora grava sua nota curada no feed de
**Novidades** antes da publicação. A versão `0.13.1` também foi recuperada no
histórico, e repetir o comando de preparação não duplica a mesma release.
O processo também interrompe a publicação sem alterar versões quando o arquivo
do histórico está ausente ou inválido.

## v0.13.1 — 2026-08-03 · Produção

### Voxen 0.13.1 — administração segura e processamento confiável

## Uma Biblioteca que se organiza com você

A Biblioteca agora deixa mais claro o que chegou nesta semana, o que ficou sem classificação e como cada conteúdo se relaciona com suas pastas e tags. Filtros visíveis, agrupamento semanal, Inbox e uma busca de tags que continua leve mesmo com uma Base de conhecimento maior ajudam a encontrar e organizar o conhecimento sem interromper o trabalho.

## Acesso mais rápido às áreas da Voxen

As telas secundárias passam a carregar sob demanda na web. A aplicação abre com menos código inicial, preservando a navegação, os controles de acesso e uma transição acessível enquanto cada área fica pronta.

## Brain mais confiável

O processamento de embeddings do Brain passou a respeitar a mesma coordenação usada na indexação. Isso evita concorrência entre tarefas de fundo e protege a Base de conhecimento quando uma atualização perde a posse do trabalho em andamento.

## Processamento que só termina quando está pronto

Um conteúdo não é mais apresentado como concluído enquanto ainda faltam resumo, tags ou processamento no Brain. Quando uma etapa de enriquecimento precisa de atenção, a Voxen mostra esse estado de forma explícita e permite retomar somente o que ficou pendente, sem repetir a transcrição ou o download original.

## Administração e privacidade por pessoa

Administradores agora contam com controles claros para aprovar, bloquear, reativar, promover ou remover usuários. As contas de plataformas, cookies e tokens pessoais permanecem isolados por usuário, e o bloqueio de uma conta invalida suas sessões ativas.

## Fontes que explicam o conhecimento

Conteúdos do YouTube preservam autor, endereço canônico e canal de origem. Essas referências acompanham o conteúdo até o Brain, deixando relações no grafo mais rastreáveis e fáceis de conferir.

## v0.13.1-dev.1785754177 — 2026-08-03 · Dev

### ✨ Jobs só concluem após todas as etapas e administração ganha controles de conta

Agora a fila mostra resumo, tags e conexão com o Brain como etapas reais antes de marcar um conteúdo como concluído. Quando uma etapa recuperável ficar pendente, o conteúdo continua acessível e recebe o status **Concluído com pendências**, com opção de repetir apenas essas etapas sem transcrever novamente.

Administradores também podem bloquear, reativar, promover, rebaixar e excluir contas. A exclusão exige digitar o e-mail exato e remove o workspace e as credenciais pessoais associadas. Conteúdos novos preservam URL canônica, canal e autor para melhorar suas conexões no grafo.

## v0.13.0-dev.1785737401 — 2026-08-03 · Dev

### ✨ Contas de plataforma agora são privadas por usuário

As sessões de TikTok, Instagram e YouTube passaram a ficar em **Contas de plataforma**, na área pessoal. Cada pessoa conecta a própria sessão pela extensão do Voxen e ela é usada somente nos seus processamentos.

A tela de Integrações administrativas ficou dedicada às configurações globais da instância. Também atualizamos os modelos padrão de Chat e Busca na web para DeepSeek V4 Flash, e os de Documentos e Visão para GPT-5.6 Luna.

## v0.13.0-dev.1785723415 — 2026-08-02 · Dev

### 🐛 Jobs em processamento se recuperam após reinícios

- Jobs em execução usam lease e heartbeat persistidos no Postgres.
- Um worker reiniciado recupera tentativas interrompidas sem deixar a Fila presa
  em 99%; após três interrupções, o job termina com uma mensagem recuperável.
- Conteúdo já persistido é retomado pelo checkpoint existente, sem criar uma
  segunda transcrição.
- Resumo, tags, embeddings e grafo não bloqueiam mais a conclusão canônica do
  job depois que o conteúdo foi salvo.
- Redis continua acelerando wakeups e progresso realtime, enquanto o Postgres é
  a fonte durável da fila.

## v0.13.0-dev.1785717760 — 2026-08-02 · Dev

### 🐛 Citações estáveis e páginas atualizadas ao retomar abas

Os previews das citações no Chat agora permanecem estáveis ao alternar o cursor
entre vários marcadores, sem piscar nem interferir nos links para as fontes.

Ao voltar para uma aba do Voxen, a página revalida seus dados silenciosamente.
O Chat também reconcilia o histórico com o servidor mesmo quando nenhuma
resposta está em andamento, refletindo alterações feitas em outra aba sem exigir
recarregamento manual.

## v0.13.0-dev.1785713547 — 2026-08-02 · Dev

### 🎨 Fontes e citações integradas ao Chat

Integra o painel de fontes ao layout do Chat e adiciona citações inline verificáveis às respostas.

## v0.13.0-dev.1785706085 — 2026-08-02 · Dev

### 🎨 Fontes do chat ficam mais fáceis de consultar e o Brain abre completo

As evidências de cada resposta agora aparecem em um resumo compacto e abrem um
painel lateral com fonte, trecho, localização e estado de verificação. O Brain
também passa a abrir diretamente na visão completa, sem exibir o bloqueio de
recorte.

## v0.13.0-dev.1785695013 — 2026-08-02 · Dev

### ✨ Artefatos de pesquisa agora preservam evidências navegáveis

Agora é possível criar briefing, FAQ, guia de estudo, linha do tempo e mapa
mental a partir de fontes escolhidas. Cada resultado mantém a fonte e o trecho
usado como evidência, respeita o espaço de trabalho de quem o criou e informa
quando alguma fonte selecionada está indisponível.

## v0.13.0-dev.1785692656 — 2026-08-02 · Dev

### ✨ Fontes web agora podem ser atualizadas sem perder o histórico

Páginas web da Base de conhecimento agora mostram quando foram coletadas e podem
ser atualizadas manualmente. Se nada mudou, o Voxen só registra a nova consulta;
se o conteúdo mudou, preserva a versão anterior, atualiza os índices e sinaliza
citações antigas para que não pareçam evidência da versão atual.

## v0.13.0-dev.1785690745 — 2026-08-02 · Dev

### 🧹 Base de testes passa a medir qualidade de busca e citações

O Voxen agora mantém um corpus sintético para comparar busca textual, híbrida e
Brain. Isso ajuda a evitar regressões de fontes e citações sem enviar dados ou
perguntas reais a serviços externos durante os testes.

## v0.13.0-dev.1785687938 — 2026-08-02 · Dev

### ✨ Busca encontra conteúdos por significado, não apenas por palavras-chave

Quando embeddings estão habilitados, a busca de transcrições combina palavras-chave
com a semelhança de significado dos conteúdos já compilados no Brain. Assim, uma
pergunta pode encontrar uma fonte mesmo usando termos diferentes dos originais.

Se o serviço de embeddings estiver indisponível, a busca continua funcionando com
o resultado textual tradicional.

## v0.13.0-dev.1785685922 — 2026-08-02 · Dev

### ✨ Relações verificáveis entre conhecimentos do Brain

O Brain agora registra suporte, contradição e aliases de entidades com trechos literais, linhas e timestamps da fonte. Ao consultar uma contradição, as evidências dos dois lados ficam disponíveis para conferência.

## v0.13.0-dev.1785684055 — 2026-08-02 · Dev

### ✨ Extração do Brain por seções com cobertura retomável

A extração grounded do Brain agora cobre conteúdos longos por seções e timestamps, preserva linhas de evidência e retoma apenas os segmentos pendentes ou que falharam.

## v0.13.0-dev.1785681907 — 2026-08-02 · Dev

### ✨ Citações verificáveis e clicáveis no chat

Respostas do chat agora persistem evidências validadas de forma determinística,
com fonte, trecho, localização e link navegável para a transcrição. Citações
sem validação não recebem selo de evidência.

## v0.13.0-dev.1785680287 — 2026-08-02 · Dev

### ✨ Tokens MCP individuais e revogáveis

O MCP agora usa tokens individuais por usuário, com escopos de leitura/escrita,
expiração, último uso e revogação. Administradores gerenciam metadados sem ver
segredos novamente e podem desativar a emissão de tokens por usuários.

## v0.13.0-dev.1785678128 — 2026-08-02 · Dev

### ✨ Saúde operacional da configuração de IA

Administradores agora veem quais capacidades de IA estão ativas, o modelo efetivo, modalidades, uso e custo agregados, revisão de configuração e falhas recentes. A tela também permite verificar uma finalidade sem criar conteúdo e simular a compatibilidade de um modelo antes da troca.

## v0.13.0-dev.1785674957 — 2026-08-02 · Dev

### 🐛 Validação dos modelos efetivos na troca de chave OpenRouter

Ao trocar a chave da OpenRouter, a Voxen agora confere os seis modelos efetivos — inclusive overrides — no catálogo autorizado da nova chave. Quando houver incompatibilidade, a tela informa a finalidade afetada e oferece alternativas compatíveis, sem alterar a configuração até a confirmação válida.

## v0.13.0-dev.1785673503 — 2026-08-02 · Dev

### ✨ Histórico auditável da configuração da instância

Administradores agora consultam revisões ordenadas da configuração global, com executor, data e diff legível. Chaves, tokens e cookies continuam redigidos no histórico. É possível restaurar valores permitidos em uma nova revisão, sem restaurar segredos, e novos jobs e turnos de chat passam a registrar a revisão de configuração vigente.

## v0.13.0-dev.1785672400 — 2026-08-02 · Dev

### 🧹 Matriz de regressão impede acesso cruzado entre usuários

O CI agora valida o isolamento de conteúdos, jobs, chat, Brain, eventos,
armazenamento e MCP entre usuários. Publicadores web e worker também recusam
progresso para jobs que não pertencem ao workspace informado.

## v0.13.0-dev.1785670528 — 2026-08-02 · Dev

### 🎨 Brain abre no mapa rápido 2D

O Brain agora abre no mapa 2D recortado e mantém o mapa completo como uma
escolha explícita. Ao explorar conexões, o painel também informa a relação,
método, confiança e origem da evidência.

## v0.13.0-dev.1785668893 — 2026-08-02 · Dev

### 🎨 Raciocínios longos acompanham a rolagem do chat

Quando a IA estiver mostrando um raciocínio longo antes da resposta final, o
chat agora acompanha o conteúdo novo automaticamente. Raciocínios curtos ainda
mantêm a pergunta visível, e uma rolagem manual continua sob seu controle.

## v0.13.0-dev.1785667820 — 2026-08-02 · Dev

### 🎨 Notas atualizadas ao abrir e visualizadas em Preview

A página de Notas agora atualiza sua lista ao abrir e quando você volta à aba,
mostrando sem recarregar manualmente as notas criadas pelo chat, MCP ou
automações.

As notas também abrem em **Preview**, com título e conteúdo protegidos contra
edição acidental. Use **Editar** para abrir os campos de alteração.

## v0.13.0-dev.1785664499 — 2026-08-02 · Dev

### ✨ Base de conhecimento unificada para chat e MCP

O chat e as integrações MCP agora consultam notas e transcrições na mesma busca,
priorizando notas curadas sem esconder fontes mais relevantes. As respostas podem
citar notas com links navegáveis e cada nota pode registrar múltiplas transcrições
de origem.

Também adotamos **Base de conhecimento** em português e **Knowledge base** em
inglês como a nomenclatura consistente de toda a aplicação.

## v0.13.0-dev.1785658852 — 2026-08-02 · Dev

### ✨ Após confirmar uma ação, a Vox continua a conversa — e você pode sempre permitir

Quando a Vox pede confirmação para criar uma nota e você confirma, ela volta a
responder e segue o plano — não para só com a mensagem de “nota criada”.

No card de confirmação há também **Sempre permitir**: a partir daí, criar nota
não pede confirmação de novo neste usuário. A preferência fica salva na sua
conta.

## v0.13.0-dev.1785656401 — 2026-08-02 · Dev

### 🎨 Atualização automática, notificações de job e toasts mais estáveis no PWA

No app instalado (PWA), a nova versão passa a ser aplicada sozinha ao abrir o app
quando o chat não está respondendo — sem o modal de atualização a cada deploy.

Quando uma transcrição termina ou falha com o app em segundo plano e as
notificações estão permitidas, o sistema mostra uma notificação com a identidade
da Voxen (em vez de só um aviso interno ao voltar para a aba).

Toasts antigos não ficam “presos” nem reaparecem em fila depois de muito tempo
com a aba em background. Na tela de detalhe de um job em andamento, a
transcrição pronta abre automaticamente ao concluir.

## v0.13.0-dev.1785574769 — 2026-08-01 · Dev

### 🎨 Os ícones animam ao passar o mouse no botão, e a barra estreita ganhou novidades e sair

Dois acabamentos de interface que apareceram no uso do dia a dia.

**O ícone agora anima pelo botão inteiro.** Antes, a animação de um ícone só
acontecia se o ponteiro passasse exatamente por cima do desenho — encostar no
botão que o contém não fazia nada, e em botão com texto ao lado ("Buscar na
biblioteca") o desenho quase nunca era tocado. Agora qualquer parte do botão,
link ou item de menu acende o ícone que ele contém, e passar direto no desenho
continua funcionando como antes. Atravessar do botão para o desenho não
reinicia nem interrompe a animação no meio: é um gesto só, do momento em que o
ponteiro entra ao momento em que sai.

Vale para o app inteiro — sidebar, barra do topo, cards da biblioteca, menus,
diálogos —, sem exceção por tipo de botão. **No celular nada muda**: toque não
é o mesmo que passar o mouse, e um toque não deixa mais o ícone parado no meio
do desenho.

**A barra estreita ficou completa.** Com a navegação recolhida, "Novidades" e
"Sair" simplesmente não existiam: para se desconectar era preciso abrir a
sidebar antes. Os dois agora fecham a barra estreita, no mesmo rodapé e na
mesma ordem da sidebar aberta, cada um com o nome aparecendo ao lado quando o
ponteiro para em cima. O "Sair" continua com o destaque avermelhado que avisa
que a ação desconecta — e esse aviso, que no tema claro ficava quase invisível,
voltou a ser legível nos quatro temas.

**Quem usa o sistema com movimento reduzido não vê animação nenhuma**, nem pelo
botão nem pelo ícone: a preferência do sistema continua desligando tudo.

## v0.13.0-dev.1785572765 — 2026-08-01 · Dev

### 🐛 O bloco "Pensando" para de abrir e fechar sozinho durante a resposta

Em turnos em que a Vox alterna entre escrever e consultar ferramentas, o bloco
**Pensando** abria e fechava a cada consulta, e o título trocava entre
"Pensando" e "Pensou por 12s · 3 ferramentas" no mesmo ritmo — empurrando a
conversa para cima e para baixo enquanto você tentava ler.

Agora o bloco abre uma vez quando o turno começa e recolhe uma vez, um instante
depois que a resposta termina; o título fica no shimmer "Pensando" durante todo
o turno e só vira o resumo no fim. E o bloco passou a ser clicável também
durante a resposta: se você abrir ou fechar na mão, ele fica exatamente como
você deixou — nada mais mexe nele sozinho, nem quando a conexão cai e volta.

Junto disso, o contador de versões `‹ 2/3 ›` das suas mensagens agora aparece e
some com o ponteiro, igual aos botões de copiar e editar da mesma linha, em vez
de ficar sempre na tela. Navegando pelo teclado, o contador continua acessível e
reaparece assim que uma das setas recebe o foco.

## v0.13.0-dev.1785569810 — 2026-08-01 · Dev

### 🛠️ CI mais rápido e extensão sob o mesmo padrão de formatação

O cache de build passou a ser separado por imagem também na publicação de
release e na varredura de segurança. Antes as duas imagens dividiam o mesmo
espaço de cache: na publicação uma sobrescrevia a da outra, e a varredura lia
de um espaço que ninguém preenchia. Nos dois casos cada execução recomeçava
quase do zero.

Os arquivos da extensão do navegador passaram a seguir o mesmo padrão de
formatação do resto do projeto, agora com verificação automática. Nada muda
no que a extensão faz — é organização de código.

## v0.13.0-dev.1785565397 — 2026-08-01 · Dev

### ✨ Editar uma pergunta do chat e navegar entre as versões dela

Agora dá para reescrever uma pergunta que você já enviou e recebê-la de volta
com uma resposta nova, sem perder a anterior. É a metade de cima do
versionamento de mensagens: a parte que aparece na tela.

**Como usar.** Passe o mouse por cima de uma mensagem sua e, ao lado do
"Copiar", aparece "Editar". A bolha vira uma caixa de texto já preenchida com o
que você escreveu, e o botão "Reenviar" manda a versão nova. Enter reenvia,
Shift+Enter quebra a linha e Esc fecha sem mandar nada.

**Reenviar não apaga nada.** A pergunta anterior e a resposta que ela recebeu
continuam guardadas. No ponto onde existe mais de uma versão aparece um
contador `‹ 2/3 ›` junto da mensagem, e as setas alternam entre elas — a
conversa inteira daquele ponto para a frente acompanha a versão escolhida.
Trocar de versão não gasta uma resposta nova: só mostra a que já existia.

**Reenviar o mesmo texto é válido.** Se você só quer outra tentativa da Vox,
mande a mesma pergunta de novo — vira uma versão como qualquer outra.

**Os anexos vêm junto.** Editar uma pergunta que tinha arquivo anexado mantém o
arquivo na versão nova, sem precisar subir de novo.

**Enquanto a Vox responde, os controles ficam travados.** Editar e trocar de
versão só voltam quando a resposta em andamento termina.

**Conversa sem versão nenhuma continua igual.** O contador só aparece onde
existe mais de uma versão, então quem nunca editou uma pergunta não vê nada de
novo além do botão "Editar".

## v0.13.0-dev.1785560565 — 2026-08-01 · Dev

### ✨ Chat preparado para versionar mensagens, com histórico preso à trilha em uso

A conversa do chat deixou de ser uma lista e passou a ser uma árvore. Isso é o
alicerce do versionamento de mensagens: em breve vai dar para editar uma
pergunta sua e reenviá-la como uma trilha nova, mantendo a resposta anterior
guardada e navegável em vez de perdida.

Esta entrega é a metade de baixo — a que garante que a coisa funcione certo.
Os botões de versionar e de navegar entre versões chegam na próxima.

**O que muda desde já.** Cada mensagem passa a saber qual veio antes dela, e a
conversa passa a lembrar em qual trilha você estava. Isso vale inclusive depois
de recarregar a página: a trilha volta como estava, não como "a mensagem mais
recente que existir no banco".

**O que a Vox lê continua sendo só o que você está vendo.** Todo lugar que monta
o histórico da conversa — a resposta que ela gera, a organização automática da
memória quando a conversa fica longa, a restauração da tela ao abrir o chat —
passou a percorrer exatamente a trilha em uso. Uma resposta de uma trilha
abandonada nunca entra no contexto sem você ver.

**Conversas antigas continuam intactas.** Nada precisa ser migrado e nada some:
uma conversa criada antes desta mudança é lida como sempre foi, de ponta a
ponta, e não ganha nenhum indicador de versão na tela.

**A memória longa também respeita a trilha.** Quando a conversa fica grande e a
Vox resume a parte antiga para caber no contexto, o resumo agora pertence à
trilha em que foi feito e continua no caminho certo do histórico.

## v0.13.0-dev.1785546542 — 2026-07-31 · Dev

### 🐛 Chat mostra o raciocínio, compacta as ferramentas e guarda os anexos da mensagem

Cinco acertos no chat, todos visíveis no uso do dia a dia.

**Raciocínio aparece de novo.** O texto de raciocínio que o modelo emite volta
a ser exibido na linha do tempo do turno, dentro do bloco "Pensando" (basta
expandir). Quando o modelo não emite raciocínio — ou só sinaliza a etapa sem
texto — o bloco continua mostrando o resumo operacional de sempre, sem espaço
vazio nem indicador travado.

**Ferramentas compactam assim que a resposta começa.** Antes o bloco de
ferramentas ficava aberto ocupando a tela até o fim do stream, empurrando a
resposta pra baixo justamente na hora de ler. Agora, no instante em que o
primeiro trecho da resposta final chega, o bloco se recolhe num resumo curto
("Pensou por 4,2s · 3 ferramentas") — e um clique reabre o detalhe. Se o agente
voltar a usar ferramentas depois disso, o bloco reabre sozinho.

**Documento anexado fica preso à mensagem.** O arquivo enviado pelo composer
continua indo para a Base de conhecimento, mas agora também fica vinculado à mensagem em que
foi enviado: os anexos aparecem logo abaixo da sua bolha no histórico e
continuam lá depois de recarregar a página. São até 5 anexos por mensagem.

Se o envio falhar — turno ocupado, limite de mensagens ou queda de conexão —
os anexos continuam no composer, prontos pra tentar de novo. Antes eles sumiam
e era preciso subir o arquivo outra vez.

**O composer cresce com o texto.** Escrever mensagens longas ficou confortável:
a caixa expande conforme você digita até uma altura máxima e só então passa a
rolar internamente. No celular esse teto acompanha a tela, então o teclado
aberto não engole a conversa.

**Ícone de enviar alinhado ao resto do app.** O avião de papel deu lugar ao
chevron, a mesma família de ícones usada em toda a interface. O chat do detalhe
de transcrição mantém o avião de propósito: ali o chevron já significa
expandir/recolher. Anexos de imagem também passam a mostrar ícone de imagem em
vez de ícone de documento.

## v0.13.0-dev.1785539796 — 2026-07-31 · Dev

### 🎨 Tema padrão agora se chama Voxen, e os ícones ganham vida ao navegar

O tema escuro padrão da aplicação passa a aparecer como **Voxen** no seletor de
tema (menu do avatar, no canto superior direito). Antes ele se chamava "Linear",
nome herdado da referência visual que inspirou a paleta — nada a ver com o
produto. Só o nome mudou: as cores são exatamente as mesmas, o tema continua
sendo o padrão de quem nunca escolheu outro, e quem já tinha algum tema salvo
continua exatamente com o que escolheu.

Os ícones também deixaram de ser estáticos em dois momentos:

- **Ao abrir uma página**, o ícone que identifica a página se desenha uma vez,
  junto com o conteúdo entrando.
- **Ao abrir ou fechar a sidebar** — e ao abrir o menu no celular —, os ícones
  de navegação se desenham em cascata, acompanhando o painel.

A animação é curta e deliberadamente contida — só esses dois momentos, para
pontuar a navegação sem virar ruído. Quem usa o sistema com "reduzir movimento"
ativado não vê nenhuma dessas animações.

## v0.13.0-dev.1785537512 — 2026-07-31 · Dev

### ✨ Conectar contas de TikTok, Instagram e YouTube pela extensão

Vídeo que só baixa com login — TikTok, Instagram, YouTube com restrição de
idade — agora tem um caminho de verdade: a extensão do Voxen conecta a conta.

Nas opções da extensão apareceu a seção **Contas de plataforma**, com um
botão "Conectar" para cada uma das três. Faça login no site normalmente, no
mesmo perfil do browser, clique em Conectar e pronto: a extensão pede a
permissão daquele site na hora, pega a sessão e envia cifrada para a sua
instância. Nada de exportar `cookies.txt` na mão nem instalar extensão de
terceiro.

A permissão é pedida por site, uma de cada vez, e só no momento do clique —
a extensão não ganha acesso a nenhum outro site. O valor da sessão nunca é
exibido de volta, nem na extensão nem no Voxen.

Em **Integrações** (admin) há um painel de estado mostrando quais plataformas
estão conectadas, quando foram conectadas e quais podem já ter expirado —
sessões passam a ser sinalizadas como "possivelmente expiradas" depois de 7
dias, e basta reconectar pela extensão. O botão "Desconectar" apaga a sessão
guardada a qualquer momento.

Conectar uma plataforma não mexe nas outras: cada uma é substituída
isoladamente.

## v0.13.0-dev.1785537512 — 2026-07-31 · Dev

### 🐛 Conteúdo em markdown renderizado, reprocessar direto da fila e campo de link em destaque

Quatro correções no dia a dia de capturar e ler conteúdo.

**Análises em markdown voltam a aparecer formatadas.** Posts do X analisados por
IA (e qualquer conteúdo sem marcação de tempo) eram exibidos pelo leitor de
transcrição, que junta tudo num parágrafo só e mostra `##` e `**` crus. Agora a
página escolhe o modo de exibição pelo próprio conteúdo: com marcações de tempo,
segue a leitura por trechos clicáveis; sem elas, renderiza markdown com títulos,
listas, tabelas e negrito.

**Reprocessar item da fila.** Itens que falharam ou foram cancelados agora têm um
botão de reprocessar na própria fila — não é mais preciso recolar o link. Se o
conteúdo já estiver em processamento, já tiver sido indexado ou o servidor
recusar, o motivo aparece num aviso e o item continua como estava.

**Campo de colar link com destaque.** O placeholder longo com exemplos de URL deu
lugar a um "Cole o link aqui" direto, e o campo ganhou superfície elevada, borda
mais forte e realce de foco — é a ação principal da tela de conteúdo.

**Linha do tempo do job alinhada.** Os marcadores de cada etapa no histórico de um
job agora ficam centrados na linha vertical que os conecta.

## v0.13.0-dev.1785534442 — 2026-07-31 · Dev

### 🐛 Extensão mantém o progresso do envio ao fechar e reabrir o popup

Fechar o popup da extensão não perde mais o acompanhamento do envio. Antes, o
progresso vivia só na janelinha aberta: bastava clicar fora para o Chrome
descartar tudo e, ao reabrir, a extensão mostrava a tela inicial mesmo com a
transcrição rodando.

Agora, ao reabrir o popup:

- **Envio em andamento** volta com a barra de progresso e a etapa real
  (baixando, transcrevendo, gerando resumo…), além do botão "Ver na fila".
- **Envio que terminou com o popup fechado** aparece com o resultado — resumo e
  botão para abrir o conteúdo, ou a mensagem de erro se falhou. O resultado é
  mostrado uma vez; depois disso o popup volta ao normal.
- **Instância fora do ar ou sem rede** avisa que o acompanhamento está
  indisponível no momento, sem sumir com o envio nem fingir que terminou — e
  sem travar o botão: não saber em que pé está o envio anterior não impede
  mandar a próxima página. Isso vale também para instância que fica pendurada
  em vez de recusar a conexão: agora toda requisição tem prazo, então um
  backend travado atrás de um proxy de pé não deixa mais o botão preso em
  "Salvo — processando".
- **Acompanhamento que nunca resolve** (instância trocada nas opções, job
  apagado no servidor) é descartado depois de algumas horas em vez de ficar
  para sempre. O prazo conta a partir da última vez em que o servidor
  confirmou o envio em andamento, e não do momento do envio: fila cheia com
  vários vídeos longos à frente não faz mais o último da fila perder a
  notificação por tempo de espera.

Também nesta entrega, acabamento da extensão: cantos mais arredondados no
popup, página de conexão reorganizada em duas colunas (cabe sem rolagem, com o
bloco "Token Bearer" separado das ações principais por um divisor) e ícones da
barra do Chrome regerados a partir da arte em alta resolução, agora centrados e
mais nítidos em 16 px.

## v0.13.0-dev.1785524483 — 2026-07-31 · Dev

### ✨ Escolha manual de modelo por finalidade nas integrações admin

A configuração da OpenRouter continua exigindo só a chave no onboarding,
mas agora o admin pode sobrescrever individualmente o modelo usado em cada
uma das 6 finalidades (chat, transcrição, busca na web, visão, documentos
e análise do X) em **Integrações**.

A nova seção mostra o modelo padrão e o override ativo de cada finalidade,
com um diálogo de busca sobre o catálogo da sua chave OpenRouter — a lista
já vem filtrada pelos modelos compatíveis com aquela finalidade (ex.: só
modelos com suporte a imagem aparecem na finalidade de visão). Tentar
escolher um modelo incompatível é bloqueado com uma mensagem explicando o
motivo, e um botão "Voltar ao padrão" remove o override a qualquer
momento. Trocar a chave da OpenRouter não apaga overrides já configurados.

## v0.13.0-dev.1785522932 — 2026-07-31 · Dev

### 🎨 Extensão de browser redesenhada com a identidade visual do Voxen

O popup e a página de opções da extensão de browser agora usam os mesmos
tokens de cor e a mesma tipografia do Voxen web (Bricolage Grotesque + Inter,
temas padrão/zinc/emerald/light) — antes a extensão tinha uma paleta
verde/indigo própria, sempre escura, desconectada do resto do produto.

- **Tema segue a instância conectada**: se você já tem um tema escolhido no
  Voxen (`Conta → Aparência`), a extensão aplica o mesmo tema assim que
  detecta a instância — tanto no popup quanto na página de opções. Sem
  instância conectada ainda, ela segue o esquema claro/escuro do sistema
  operacional.
- **Uma única tela de conexão**: a página de opções (`chrome-extension://.../options.html`)
  passa a ser a única superfície onde a extensão se conecta a uma instância
  Voxen. O popup não reimplementa mais esse formulário — quando ainda não há
  instância conectada, ele mostra um estado vazio com um botão que abre as
  opções, eliminando a duplicação de fluxo entre popup e opções.
- **Progresso mostra a etapa real**: enquanto um job está processando, o
  popup exibe a etapa atual (baixando, transcrevendo, gerando resumo…) em vez
  de um "Processando…" genérico, sempre que o status do job traz essa
  informação.
- Todos os estados existentes (detecção de instância, envio de aba,
  progresso, resultado com resumo, ações pós-envio) continuam disponíveis —
  nenhuma capacidade foi removida, só reorganizada.

## v0.13.0-dev.1785520081 — 2026-07-31 · Dev

### 🐛 Busca na Base de conhecimento quebrava o turno inteiro do chat

Corrigido bug que fazia o agente de chat falhar sempre que usava a ferramenta de busca na Base de conhecimento (`search_transcripts`) — um campo de data era devolvido em formato incompatível com o que o modelo de IA espera, derrubando a resposta inteira com erro técnico. O mesmo problema foi corrigido no servidor MCP.

## v0.13.0-dev.1785517091 — 2026-07-31 · Dev

### 🐛 Retry com impersonate=chrome do TikTok nunca era acionado

Corrigido bug de controle de fluxo que fazia a mitigação de retry do TikTok (forçar impersonation de browser via `curl_cffi` quando o download falha com "unable to extract universal data for rehydration") nunca ser executada — o erro já virava falha permanente antes do retry ter chance de rodar. O TikTok está passando por uma instabilidade conhecida e ainda não corrigida no `yt-dlp` upstream; esse retry agora funciona de verdade e recupera parte dos downloads que antes falhavam de cara.

## v0.13.0-dev.1785440574 — 2026-07-30 · Dev

### 🐛 Cabeçalhos, chat e atualização novamente consistentes

As páginas operacionais agora começam logo após o cabeçalho flutuante e usam um
padrão único de título, descrição, identificação da área e ícone colorido
animado. A página da extensão também passa a aproveitar a mesma largura das
demais telas.

O histórico do chat volta a acompanhar a largura do campo de mensagem, e o
botão de envio mostra um pictograma de envio claro. O modal de nova versão deixa
de desenhar uma moldura roxa ao redor de todo o conteúdo quando recebe foco.

## v0.13.0-dev.1785431966 — 2026-07-30 · Dev

### 🐛 Rótulos legíveis ao explorar o Brain

O hover dos nós do Grafo agora usa uma superfície compatível com o tema ativo,
mantendo título e fundo com contraste adequado no modo escuro. Títulos muito
longos também são limitados para não atravessarem toda a visualização.

## v0.13.0-dev.1785429740 — 2026-07-30 · Dev

### 🐛 Interface mais estável, legível e consistente

A navegação entre telas deixa de exibir conteúdo da rota anterior ou saltar o
scroll durante a troca. O carregamento preserva o shell da aplicação, e as
páginas operacionais passam a aproveitar melhor a largura disponível sem
alongar excessivamente textos de leitura.

No mobile, o menu lateral mantém animação, foco, sombra e bloqueio da página
sincronizados até o fim do gesto. O editor de notas reorganiza título, status e
ações para manter Preview e Salvar acessíveis em telas estreitas; `/` e `/chat`
também passam a compartilhar o mesmo comportamento de navegação.

O Grafo ganha contraste confiável ao passar o mouse ou selecionar nós, resumo
sem marcadores Markdown crus e preparação antecipada do modo 3D. No chat, a
timeline mostra estados operacionais seguros, preserva durações concluídas e
oferece mais espaço para tabelas e outros dados estruturados.

O aviso de nova versão ganhou uma área maior e rolável com cabeçalho e ações
sempre visíveis. Detalhes da fila e a página de novidades receberam correções
de hierarquia e navegação.

Por fim, instruções e comentários indevidos deixam de virar tags. Rótulos
históricos conhecidos são saneados no deploy e conteúdos que ficarem sem tags
voltam automaticamente ao processamento idempotente.

## v0.13.0-dev.1785406211 — 2026-07-30 · Dev

### 🐛 Configuração simples e interface estável no uso diário

A configuração da OpenRouter passa a pedir somente a chave de API e aplica
automaticamente os modelos recomendados para conversa, análise e transcrição.
O processamento continua especializado por formato: PDFs usam o parser Mistral,
outros documentos usam MarkItDown e imagens, áudio e vídeo seguem pela
OpenRouter.

Notificações agora aparecem uma por vez durante cinco segundos. A Fila mantém
os dados visíveis e reconcilia mudanças em segundo plano, sem trocar a lista por
skeletons periódicos nem reiniciar itens que não mudaram.

No mobile, gestos horizontais em tabelas, conteúdos roláveis e no canvas do
Grafo não abrem mais a sidebar, e o menu fechado não deixa sombra na lateral.
A atualização da aplicação também passa a respeitar a versão exata do build,
inclusive quando um service worker já está aguardando, e só ativa a nova versão
quando a pessoa confirma.

## v0.13.0-dev.1785376533 — 2026-07-29 · Dev

### 🐛 Atualizações deixam de prender a interface antiga

O aviso de nova versão passa a usar a versão exata do pacote e prepara a
atualização do app em segundo plano. Navegações online deixam de reutilizar o
HTML antigo do PWA, evitando que uma interface desatualizada continue ativa
depois de um deploy.

O modal mantém cabeçalho e ações sempre acessíveis e concentra a rolagem em uma
única região central, inclusive quando as notas da versão são extensas.

## v0.13.0-dev.1785366299 — 2026-07-29 · Dev

### 🐛 Atualizações e páginas com comportamento consistente

O aviso de nova versão agora mostra somente as notas da versão correta, mantém
cabeçalho e ações visíveis e permite rolar todo o conteúdo central por mouse,
trackpad, toque ou teclado. Carregamento, indisponibilidade e falha possuem
estados próprios, e adiar não é mais confundido com aplicar a atualização.

As páginas de conteúdo passaram a compartilhar larguras, margens e ritmo
vertical adequados a cada tipo de trabalho, aproveitando melhor a tela e
evitando mudanças bruscas de tamanho durante a navegação.

O chat também informa o início do preparo imediatamente, executa etapas
independentes em paralelo e registra separadamente o tempo interno e a espera
pelo primeiro evento do modelo.

## v0.13.0-dev.1785359396 — 2026-07-29 · Dev

### ✨ Superfícies mais claras, fluidas e prontas para uso

A navegação mobile deixa de repetir “Início” e passa a abrir um menu lateral
parcial que acompanha o gesto da borda ou do centro da tela, com foco contido,
fechamento acessível e respeito a movimento reduzido.

As telas de processamento agora descrevem a etapa real de vídeos, páginas,
documentos, imagens e conteúdo do X, preservam o histórico recebido em tempo
real e mostram a duração de cada fase sem redirecionar antes da conclusão.

O Brain passa a ser reconciliado mesmo sem visitas ao Grafo. Novos conteúdos
invalidam o snapshot e atualizam a página aberta em tempo real; o Grafo inicia
sempre na visualização completa e mantém os títulos legíveis no tema escuro.

Novidades ganhou fluxo contínuo, busca, filtros e paginação. O aviso de nova
versão ficou maior, explica a mudança de versão e oferece acesso direto ao
histórico completo. O onboarding continua simples, enquanto a configuração
avançada dos modelos permanece disponível para administradores.

## v0.13.0-dev.1785355315 — 2026-07-29 · Dev

### ✨ Interface mais clara, densa e consistente

A Voxen ganhou uma nova fundação visual inspirada nos princípios de hierarquia
e foco do Linear. O tema escuro principal, a sidebar mais confortável, os
ícones animados e os novos layouts reutilizáveis aproveitam melhor a tela sem
adicionar ruído.

As transições também respeitam a preferência de movimento reduzido, e a
navegação mobile mantém o drawer leve e sem destinos redundantes.

## v0.13.0-dev.1785351539 — 2026-07-29 · Dev

### ✨ OpenRouter pronta para uso com uma única chave

O onboarding agora pede somente a chave da OpenRouter e configura
automaticamente os modelos recomendados para conversa, transcrição, imagens,
documentos, pesquisa e conteúdo do X. O administrador continua podendo trocar
cada modelo depois na página de Configuração.

PDFs passam a usar o parser Mistral OCR pela OpenRouter. A geração automática de
tags também ficou mais confiável: respostas estruturadas evitam tags vazias e
conteúdos incompletos entram numa reconciliação em segundo plano, com tentativas
limitadas e diagnóstico preservado.

## v0.13.0-dev.1785340742 — 2026-07-29 · Dev

### ✨ Chat mobile e ingestão de links mais confiáveis

- Melhora a abertura do menu no mobile, a biblioteca de notas e as telas de atualizações.
- Mostra o andamento real de transcrições e análises, inclusive após reconectar a página.
- Trata links enviados no chat de acordo com a intenção: processa quando solicitado e pede esclarecimento quando necessário.

## v0.13.0-dev.1785219429 — 2026-07-28 · Dev

### 🐛 Chat mais estável, rápido e confiável

O chat agora descreve corretamente o que está fazendo antes de responder, prepara em paralelo
as informações independentes de que precisa e mede o tempo de raciocínio desde o início real da
solicitação.

Também corrigimos a confirmação de criação de notas, inclusive para os identificadores usados
pelo provedor de IA, e reduzimos remontagens e movimentos involuntários da conversa durante
respostas e recuperações.

## v0.13.0 — 2026-07-27 · Produção

### Voxen 0.13.0 — Biblioteca Viva e conhecimento que acompanha seu ritmo

## Uma Biblioteca que se organiza com você

A Biblioteca agora deixa mais claro o que chegou nesta semana, o que ficou sem classificação e como cada conteúdo se relaciona com suas pastas e tags. Filtros visíveis, agrupamento semanal, Inbox e uma busca de tags que continua leve mesmo com um acervo maior ajudam a encontrar e organizar o conhecimento sem interromper o trabalho.

## Acesso mais rápido às áreas da Voxen

As telas secundárias passam a carregar sob demanda na web. A aplicação abre com menos código inicial, preservando a navegação, os controles de acesso e uma transição acessível enquanto cada área fica pronta.

## Brain mais confiável

O processamento de embeddings do Brain passou a respeitar a mesma coordenação usada na indexação. Isso evita concorrência entre tarefas de fundo e protege o acervo quando uma atualização perde a posse do trabalho em andamento.

## v0.12.0-dev.1785168327 — 2026-07-27 · Dev

### 🔒 Atualização de segurança nos componentes internos da Voxen

Atualizamos dependências internas usadas pela Voxen para versões com correções de segurança. A experiência de uso permanece a mesma, com uma base mais protegida para capturas, Biblioteca, chat e administração.

## v0.11.0-dev.1785165340 — 2026-07-27 · Dev

### 🐛 Brain mantém embeddings consistentes durante atualizações

Quando os embeddings opcionais são atualizados, a Voxen agora coordena essa escrita com a atualização do Brain. Isso evita que um embedding concorra com a reconstrução do mapa de conhecimento do mesmo usuário.

Se a coordenação estiver ocupada ou indisponível, o embedding é ignorado com segurança e pode ser atualizado em uma próxima execução, sem deixar o Brain em estado parcial.

## v0.11.0-dev.1785163369 — 2026-07-27 · Dev

### ⚡ Telas mais rápidas ao navegar pela Voxen

Chat, Biblioteca, Notas, Grafo, Automações e Administração passam a ser preparados somente quando você abre cada área. Isso reduz o trabalho do primeiro acesso, especialmente em conexão móvel e no app instalado.

Ao trocar de tela, a navegação continua visível e a área de conteúdo mostra um indicador de carregamento acessível enquanto a página é preparada.

## v0.11.0-dev.1785161161 — 2026-07-27 · Dev

### ⚡ Biblioteca encontra tags grandes sem pesar no celular

A Biblioteca passa a carregar só as tags mais relevantes na tela inicial. Ao abrir o seletor, você pode buscar uma tag e carregar mais resultados sem trazer o catálogo inteiro para o celular.

Isso mantém a organização por tags rápida mesmo quando a base de conhecimento cresce, preservando os filtros combinados de pasta, Inbox, semana, status e busca.

## v0.11.0-dev.1785159812 — 2026-07-27 · Dev

### ✨ Biblioteca Viva organiza conteúdos por semana, Inbox, pastas e tags

A Biblioteca agora separa os conteúdos por semana de captura e permite reduzir a Base de conhecimento pela semana atual ou anterior. O Inbox destaca materiais que ainda não entraram em uma pasta, enquanto pastas e tags aparecem como filtros visíveis com contagem de conteúdos.

As combinações de busca, período, pasta, tag e status permanecem na URL para que uma organização possa ser compartilhada ou retomada. A Vox também recebe a pasta, tags e data de captura nos resultados da Biblioteca, deixando suas sugestões e leituras de contexto mais situadas.

## v0.11.0-dev.1785155159 — 2026-07-27 · Dev

### ✨ Voxen fica mais confiavel como app no celular

O Voxen agora oferece instalacao como app no Android e instrucoes claras para adicionar ao Inicio no Safari do iPhone/iPad. A experiencia instalada acompanha melhor o tema escolhido e deixa de travar a orientacao da tela em retrato.

Atualizacoes aguardam o fim de respostas em andamento antes de recarregar, preservando a sessao e o cache do app. Quando a conexao cai, a tela informa o problema e permite tentar novamente, sem tratar uma falha temporaria como logout.

Tambem ampliamos os alvos de toque no celular e melhoramos a acessibilidade dos dialogos de Automacoes, incluindo foco e fechamento por teclado.

## v0.11.0-dev.1784459422 — 2026-07-19 · Dev

### ✨ Extensão v0.2 — design, resumo do job e conexão em um clique

A extensão de browser ganhou visual moderno, detecção automática da
instância aberta, acompanhamento do processamento com notificação e
resumo quando o conteúdo fica pronto, além de aviso de atualização
consultando a própria instância.

## v0.11.0-dev.1784455991 — 2026-07-19 · Dev

### ✨ Extensão Chromium sideload para capturar a aba atual

Nova extensão Manifest V3 (Chrome/Edge/Brave) que envia a URL da aba para
`POST /api/jobs/auto` da instância configurada, com página `/extensao` na
sidebar para baixar o ZIP e instruções de instalação sideload.

## v0.11.0-dev.1784454827 — 2026-07-19 · Dev

### 🛠️ Deploy no Easypanel só no commit de versão (mensagem limpa)

O script de deploy manual só aceita HEAD no formato
`set version to X.Y.Z-dev.<timestamp>` — o mesmo padrão do Orbital, em que o
deploy roda depois do version-dev. Assim o log do Easypanel deixa de mostrar
o body inteiro da PR de feature e passa a mostrar só a linha de versão.

## v0.11.0-dev.1784451878 — 2026-07-19 · Dev

### 🐛 Capas estáveis no S3 e deploy Easypanel só manual

Capas de vídeo/página (especialmente TikTok) deixam de apontar para CDN
assinada no navegador: na ingestão a imagem é espelhada no storage e a
UI usa só `/api/transcripts/:id/preview` (com placeholder se a CDN já
tiver bloqueado). Também dá para pedir `POST .../refresh-thumbnail`.

O script de deploy do Easypanel agora exige `VOXEN_ALLOW_DEPLOY=1` —
sem isso não dispara redeploy (auto-deploy desligado de verdade).

## v0.11.0-dev.1784450551 — 2026-07-19 · Dev

### 🎨 Fonte original sob o título e grafo com núcleo centralizado

Na página do conteúdo, o link da origem (YouTube, TikTok, web…) fica logo
abaixo do título, clicável e legível. Na lista, o host da fonte aparece
junto dos metadados.

No grafo, a maior comunidade (concentração de ligações) fica no centro da
cena; a câmera abre e reenquadra nesse núcleo. As cores dos títulos dos
nós ganharam mais contraste (texto + contorno) no 2D e no 3D.

## v0.11.0-dev.1784447963 — 2026-07-19 · Dev

### 🔒 Atualizações de segurança em dependências transitivas

Corrige alertas do Dependabot em dependências de build e do worker:

- `shell-quote` 1.8.4 (crítico, dev)
- `js-yaml` 4.2.0 e `@babel/core` 7.29.6 (tooling)
- `aiohttp` ≥ 3.14.1 no worker (transitiva do S3/scraper)

## v0.11.0-dev.1784447963 — 2026-07-19 · Dev

### 🛠️ Higiene open-source e mensagens mais claras no guard de changelog

Removemos referências internas de lab da documentação de fluxo e dos
comentários de deploy, e o CI agora explica com mais clareza o que falta
quando uma PR não inclui o arquivo de changelog.

## v0.11.0-dev.1784444893 — 2026-07-19 · Dev

### 🧹 Deploy manual e commits de versão limpos em dev

- Imagem Easypanel deixa de ser publicada em todo push de `dev` (só tag de release ou `workflow_dispatch`).
- Bump de versão em dev passa a commitar/squashar como `set version to X.Y.Z-dev.<ts>` (sem `chore:`/`for dev`/`(#N)` no subject do squash).
- Script de deploy Easypanel documentado como manual (sem hook pós-pull).

## v0.11.0-dev.1784443300 — 2026-07-19 · Dev

### ✨ Reprocessar só o cérebro no grafo (sem gastar IA nem mexer no conteúdo)

- Botão “Reprocessar cérebro” no `/grafo` com confirmação clara do que muda.
- Reconstrói o mapa a partir do que já está salvo; não regenera tags, resumos nem extract LLM.
- Preserva arestas `llm-grounded` e manuais no reprocesso heurístico.

## v0.11.0-dev.1784440910 — 2026-07-19 · Dev

### ✨ Compile grounded no Brain, clusters no mapa e embeddings opt-in

- Após a ingestão, extrai entidades e claims com trecho literal (grounding) via OpenRouter.
- Mapa rápido passa a mostrar hubs de comunidade (clusters) para grupos com 3+ nós.
- Embeddings opcionais no metadata do conteúdo, com reordenação híbrida na busca FTS quando habilitados.

## v0.11.0-dev.1784437723 — 2026-07-19 · Dev

### ✨ Mapa do Brain rápido (2D padrão, recorte e arestas fortes)

- Abre o grafo em 2D por padrão e só carrega 3D sob demanda.
- `GET /api/graph?view=map` devolve um recorte enxuto (≤180 nós); `view=full` e `focus` cobrem o restante.
- Omite arestas fracas de co-ocorrência no mapa e eleva o limiar de RELATED_TO no indexador.
- Documenta LangExtract (padrão de grounding, sem a lib) e a estratégia do mapa em ADRs.

## v0.11.0-dev.1784433253 — 2026-07-19 · Dev

### 🐛 Chat não cai mais com network error ao transcrever links

- Mantém o stream SSE vivo durante transcrições longas (keepalive + idleTimeout do Bun).
- Desconexões de transporte recuperam o turno em andamento sem toast de network error.
- Rate limit do YouTube em legendas volta a cair no Whisper em vez de falhar o job.
- Filtra tags geradas com raciocínio do modelo (ex.: "Looking at the content").

## v0.11.0-dev.1784197604 — 2026-07-16 · Dev

### 🐛 Chat resiliente e experiência mobile contínua

- Mantém respostas longas em execução mesmo quando o PWA perde a conexão e retoma turnos após reinícios.
- Continua a resposta final depois que a transcrição de um link termina, sem deixar o chat preso.
- Abre conversas extensas com paginação, melhora áreas seguras e formulários mobile e estabiliza o foco do grafo 3D.

## v0.11.0-dev.1784187494 — 2026-07-16 · Dev

### 🎨 Conversas mais discretas e sem atalhos fora de hora

O botão **Ir ao mais recente** agora aparece somente depois que você se afasta
intencionalmente do fim da conversa. Ele não surge mais ao abrir um chat novo,
durante o pensamento da Vox nem por causa do posicionamento automático das
mensagens.

Na página de uma transcrição, o campo contextual de conversa virou um dock fino:
uma faixa de 32 px permanece visível e o compositor completo se abre com hover,
foco ou toque. Rascunhos mantêm o dock aberto, e o envio com `Enter` continua
levando a pergunta para o chat canônico com o contexto da transcrição.

## v0.11.0-dev.1784187494 — 2026-07-16 · Dev

### 🐛 Brain 3D estável, centralizado e mais fácil de navegar

O Brain deixa de alternar indefinidamente entre passes de indexação incompatíveis:
o indexador rápido agora preserva a versão completa já registrada, enquanto o
passe completo também reconhece a cobertura mínima atendida. Isso evita ciclos de
**Organizando** e falhas de cobertura em conteúdos que já foram processados.
O estado completo só é registrado depois que fontes, pastas, conceitos e relações
terminam; se uma etapa falhar, a fonte continua pendente para uma nova tentativa.
Web e worker agora compartilham uma única trava distribuída por workspace: eles
não reescrevem o mesmo Brain ao mesmo tempo, e uma indisponibilidade temporária
mantém o snapshot atual em vez de iniciar trabalho concorrente. Mudanças de fonte
e nós órfãos também são detectados e reconciliados automaticamente. Um heartbeat
renova a trava durante passes longos sem adicionar uma chamada Redis a cada etapa.

No modo 3D, a maior comunidade passa a ocupar o centro real da cena e é o foco do
primeiro enquadramento. Comunidades menores ficam distribuídas ao redor do núcleo,
com controles separados para aproximar, afastar, focar o núcleo e mostrar todo o
grafo.

## v0.11.0-dev.1784146544 — 2026-07-15 · Dev

### ⚡ Brain 3D abre com estabilidade e permanece centralizado

O mapa do Brain agora acompanha a indexação por um status leve, sem baixar e
reconstruir todos os nós e relações repetidamente. O trabalho é coordenado no
Redis e pode ser retomado com segurança após reinícios, enquanto falhas reais
param o ciclo e oferecem uma tentativa explícita em vez de carregar para sempre.

A distribuição 3D também passa a nascer centralizada na origem, reenquadra a
câmera quando a topologia muda e usa cores compatíveis com o renderer, reduzindo
travamentos e avisos repetidos durante a navegação.

## v0.11.0-dev.1784133009 — 2026-07-15 · Dev

### ⚡ Brain 3D persistente e fluido

O Voxen Brain volta a abrir diretamente em 3D com um layout tridimensional
determinístico, adaptativo e sem simulação contínua. O renderer permanece
montado durante interações e atualizações, evitando o acúmulo de contextos
WebGL. A rotação volta a responder diretamente ao gesto, o contexto prioriza
desempenho e o fallback 2D cobre ausência ou falha de WebGL2 sem quebrar com
tipos semânticos de nós.

## v0.11.0-dev.1784126586 — 2026-07-15 · Dev

### ⚡ Grafo do Brain mais rápido e explorável

# Grafo do Brain mais rápido e explorável

- A visão 2D passa a abrir primeiro, com o modo 3D carregado somente quando
  solicitado.
- A página ganha filtros, hubs, comunidades, inspeção de nós e controles de
  navegação organizados em uma interface compatível com todos os temas.
- A atualização do Brain deixa de bloquear a resposta enquanto reindexa e
  passa a informar o progresso automaticamente.
- A conversa canônica passa a tolerar a disputa de criação observada pela
  suíte concorrente do CI.

## v0.11.0-dev.1784083142 — 2026-07-14 · Dev

### 🎨 Detalhe da transcrição com copiar resumo e barra de chat

Página de conteúdo ganha botão de copiar o resumo, promptbox sticky no estilo do
chat (Enter envia e abre a conversa com o contexto do item) e hierarquia visual
mais limpa.

## v0.11.0-dev.1784081644 — 2026-07-14 · Dev

### ✨ Tags geradas automaticamente ao adicionar links e conteúdos

O worker passa a criar tags por IA após o resumo de cada job (vídeo, web, upload,
X). Conteúdos novos deixam de chegar sem tags; falhas de tag não derrubam o job.

## v0.11.0-dev.1784081644 — 2026-07-14 · Dev

### ✨ Fuso horário da instância e relógio da Vox no chat

Configuração IANA de fuso no onboarding, em Configurações e em Admin → Usuários.
A cada turno o agente recebe data/hora local, dia da semana, offset e marcos UTC
para “hoje” / “esta semana” sem adivinhar o fuso do servidor.

## v0.11.0-dev.1784078888 — 2026-07-14 · Dev

### 🐛 Âncora da mensagem no topo não some na primeira ferramenta

O reengage do stick-to-bottom só ocorre com espaçador esgotado e após
começar o texto final da resposta (ou ao fim do turno). Tools e raciocínio
sozinhos não desancoram a mensagem enviada.

## v0.11.0-dev.1784078888 — 2026-07-14 · Dev

### 🐛 Vox deixa de falar em nomes de ferramentas pro usuário

O system prompt proíbe citar tools, parâmetros e IDs internos na resposta
final. Próximos passos passam a ser em linguagem natural de produto.

## v0.11.0-dev.1784078888 — 2026-07-14 · Dev

### 🐛 Bloco Pensando deixa de piscar entre ferramentas

O bloco de raciocínio do chat fica aberto enquanto o turno está ao vivo
(`live`) e só recolhe quando o stream termina — gaps entre tool-results
não colapsam mais a timeline.

## v0.11.0-dev.1784074880 — 2026-07-14 · Dev

### 🐛 Erro de ferramenta deixa de travar o chat em “Pensando…”

Falhas de tool (ex.: transcrição) passam a marcar erro de verdade, curam
estados `running` órfãos e mostram fallback legível. O status inicial do
turno agora é “Buscando na sua biblioteca…”.

## v0.11.0-dev.1784073052 — 2026-07-14 · Dev

### 🎨 Chat ancora a mensagem enviada no topo e deixa espaço para a resposta

Ao enviar uma mensagem, a bolha do usuário sobe para o topo da área do chat
(estilo ChatGPT/Orbital) e a resposta nasce no espaço abaixo. Um espaçador
encolhe durante o stream para evitar saltos; rolar para cima cancela o
acompanhamento automático.

## v0.11.0-dev.1784071986 — 2026-07-14 · Dev

### ✨ Agente lista a Base de conhecimento por data de ingestão (resuma minha semana)

Novas tools `list_transcripts` e `list_notes` com `since`/`until` em `createdAt`.
Perguntas como “resuma minha semana” passam a listar o intake real da janela
antes de ler e sintetizar — sem depender só de busca por termo.

## v0.11.0-dev.1784065901 — 2026-07-14 · Dev

### 🐛 Chat deixa de quebrar no AI SDK 7 com histórico SYSTEM

Conversas com resumo de compactação ou resposta HITL voltam a responder
normalmente. O runtime passa a permitir mensagens SYSTEM confiáveis do
servidor no `streamText` e a compactação usa `instructions` em vez de
`system`.

## v0.11.0-dev.1784065901 — 2026-07-14 · Dev

### 🎨 Chat mais calmo no markdown, com copiar mensagem e chrome mobile transparente

Links e código inline nas respostas da Vox deixam de aparecer como badges
fortes. Dá para copiar a mensagem do usuário ou da IA pelo botão abaixo do
texto. No celular, o cabeçalho fica transparente e do mesmo tamanho do botão
da sidebar, com o histórico passando por baixo.

## v0.11.0-dev.1784062200 — 2026-07-14 · Dev

### 🐛 Confirmações antigas de nota voltam a funcionar ou somem do chat

Pedidos de criação de nota feitos antes da pausa HITL — que apareciam no card
acima do prompt mas falhavam com “não encontrada ou já utilizada” — agora são
recuperados a partir do conteúdo ainda salvo na mensagem, ou o card é removido
quando a confirmação já tinha sido usada.

## v0.11.0-dev.1784061257 — 2026-07-14 · Dev

### 🐛 Confirmação de nota antiga deixa de ficar presa no chat

Ao confirmar uma proposta de nota que ficou pendente sob muitas respostas
posteriores da IA, o card de confirmação agora some corretamente. Antes, só as
últimas mensagens eram atualizadas e o pedido podia reaparecer como se ainda
estivesse aberto.

## v0.11.0-dev.1784059366 — 2026-07-14 · Dev

### ✨ Confirmação da IA pausa o chat e fica acima do prompt

Quando a Vox propõe criar uma nota, o turno agora pausa de verdade em vez de continuar “pensando” em volta do botão. O pedido de confirmação aparece logo acima da caixa de mensagem, sobrevive se você sair e voltar depois, e não expira por tempo. No celular, os botões do cabeçalho direito ficam do mesmo tamanho do botão que abre o menu.

## v0.11.0-dev.1783971428 — 2026-07-13 · Dev

### 🐛 Chat quebrava para sempre após aprovar criação de nota via IA

Corrigido crash que derrubava o chat inteiro (tela "Algo deu errado") sempre que uma conversa com uma confirmação de nota aprovada era carregada. A causa era um dado malformado gravado na mensagem de confirmação, que o render de ferramentas não conseguia interpretar. Também foi adicionada uma validação de segurança para que dados malformados (deste ou de qualquer bug futuro) nunca mais consigam quebrar o chat inteiro — são simplesmente ignorados no render.

## v0.11.0-dev.1783967660 — 2026-07-13 · Dev

### 🛠️ Script de deploy automático no Easypanel pós-merge

Adicionado `scripts/easypanel-deploy.sh`: dispara o redeploy do `voxen-app` no Easypanel quando a `dev` avança para um SHA ainda não implantado, idempotente (marcador em disco evita redeploy duplicado do mesmo commit), com modo `--dry-run` e retentativa curta em falha transitória do Easypanel. O script não contém nenhuma credencial — a API key vem do ambiente. A configuração do gatilho (hook local que chama este script após cada merge) é feita separadamente, fora do controle de versão.

## v0.11.0-dev.1783913992 — 2026-07-13 · Dev

### ✨ Vox pesquisa, conecta e preserva melhor o contexto

O chat agora mantém o raciocínio visível depois de recarregar a página, pesquisa
a web e o X com os modelos configurados e procura automaticamente conteúdos
relacionados na Biblioteca antes de responder. Ao receber uma URL, a Vox aguarda
a ingestão e trabalha com resumo, tags e relacionados, abrindo a transcrição
completa somente quando necessário.

As pastas geradas por tags passam a exibir todo conteúdo associado, inclusive
quando um item possui várias tags. O MCP também entrega resumos e tags e orienta
agentes externos com o mesmo fluxo rico de recuperação, verificação e segurança.

## v0.11.0-dev.1783912875 — 2026-07-13 · Dev

### 🎨 Navegação mobile mais compacta

O cabeçalho flutuante e o botão que abre a navegação lateral agora ocupam menos
espaço em telas pequenas. Controles, avatar, margens e sombra foram suavizados
no mobile, mantendo a aparência atual do desktop.

## v0.11.0-dev.1783910846 — 2026-07-12 · Dev

### 🐛 Atualizações automáticas passam por todos os checks da PR

O bump de desenvolvimento agora reexecuta CI, segurança e validação de changelog
no contexto da própria PR. Isso permite publicar a nova versão e suas novidades
sem deixar o rollup preso em aprovação manual.

## v0.11.0-dev.1783907036 — 2026-07-12 · Dev

### 🐛 Novidades voltam a acompanhar cada atualização de desenvolvimento

O pipeline de versão agora substitui bumps obsoletos, executa os checks no build
correto e publica todas as notas acumuladas. A página Novidades e o modal de update
deixam de ficar presos em uma versão antiga após novos deploys.

## v0.11.0-dev.1783907036 — 2026-07-12 · Dev

### 🐛 Agente in-app ganha ferramenta para enfileirar transcrição de links compartilhados

O agente respondia que não tinha acesso à internet e não conseguia abrir links quando o usuário colava uma URL do YouTube, X ou qualquer página — apesar do Voxen ser justamente uma plataforma de ingestão de links. A causa era a falta de uma ferramenta de enfileiramento: o agente só enxergava tools de leitura sobre o que já estava transcrito na Base de conhecimento. Agora ele também tem `request_transcription` (enfileira a URL nova, ou aponta direto a transcrição já existente) e `get_job_status` (acompanha o job até concluir), espelhando o par que o servidor MCP já usava para agentes externos.

## v0.11.0-dev.1783907036 — 2026-07-12 · Dev

### 🐛 Chat e outras telas não arrastam mais na horizontal no celular

Em telas menores, algumas áreas do app podiam ser arrastadas para os lados —
principalmente o chat, quando o resumo de uma ferramenta, um erro ou a própria
mensagem colada continha um link, token ou ID longo sem espaços, que esticava o
balão além da largura da tela em vez de quebrar linha.

Corrigimos os pontos de origem (detalhe de ferramenta e bolha de mensagem do
chat, mensagem de erro de execução de automações, corpo de notas de release no
modal de atualização e em "Novidades") e reforçamos como cinto de segurança os
principais containers de rolagem do app — conteúdo das páginas, modais e
diálogos — para nunca abrirem rolagem lateral, mesmo diante de um texto sem
quebra.

## v0.11.0-dev.1783907036 — 2026-07-12 · Dev

### 🎨 Grafo (/grafo) redesenhado para celular — controles, câmera 3D e visualização

A página do Grafo (Brain) tinha vários problemas específicos de celular, agora corrigidos:

- **Barra de controles menos poluída**: no celular, as estatísticas do grafo (transcrições,
  notas, pastas, conceitos, conexões) saem da fileira principal — que antes quebrava em
  várias linhas — e vão para um botão de informação dedicado, que abre um painel só com
  elas. Busca, alternância 2D/3D e atualizar continuam sempre visíveis, sem disputar espaço.
- **Câmera 2D por padrão no celular**: o grafo agora abre em modo 2D (arrastar move a
  câmera) em telas estreitas, em vez de 3D (arrastar gira a câmera) — girar com o dedo é um
  gesto ruim em touchscreen. No desktop o padrão continua 3D. O botão de alternar 2D/3D
  continua disponível nos dois casos.
- **Visualização sem WebGL adaptada à tela**: quando o navegador não suporta WebGL (fallback
  final, sem o grafo 3D nem o 2D acelerado), o desenho agora se ajusta à proporção real da
  tela em vez de assumir sempre paisagem — evita faixas vazias grandes em cima/embaixo em
  telas retrato (a maioria dos celulares).
- **Nós um pouco maiores em telas touch**: o alvo de toque mínimo dos nós do grafo aumenta
  em dispositivos touch, facilitando selecionar itens pequenos com o dedo.

## v0.11.0-dev.1783907036 — 2026-07-12 · Dev

### 🎨 Indicador de ambiente substitui o alternador manual de canal em Novidades

A página Novidades tinha três botões (Todas/Produção/Dev) que pareciam alternar entre ambientes,
mas na verdade só filtravam o histórico de notas — a instância nunca trocava de canal, sempre
mostrava o mesmo `releases.json` da imagem atual. Esses botões saíram e o histórico completo passa
a aparecer direto, sem filtro manual. No lugar, um indicador simples e não-clicável no topo da
página mostra em qual ambiente a instância atual está rodando — Desenvolvimento ou Produção —
derivado da versão real reportada pelo servidor, sem depender de escolha manual do usuário.

## v0.11.0-dev.1783907036 — 2026-07-12 · Dev

### 🎨 Fileira de pastas da Biblioteca não quebra mais com muitas pastas

Com as tags geradas por IA criando uma pasta automática para cada tag, o número de pastas
na Biblioteca cresceu rápido e a fileira de chips de pasta passou a quebrar em várias linhas,
ficando visualmente poluída. Agora a fileira mostra só as primeiras pastas (até um limite fixo)
e, quando há mais, um chip final "+K mais" abre um popover com busca — digite para filtrar por
nome entre todas as pastas e clique para selecionar, igual a um chip normal. Continua tudo como
antes: contagem de conteúdos por pasta, criação de pasta nova e destaque da pasta ativa (mesmo
quando ela está fora das primeiras exibidas).

## v0.11.0-dev.1783907036 — 2026-07-12 · Dev

### 🐛 Raciocínio da Vox corrigido e unificado com as ferramentas

O raciocínio da Vox (o "pensando" que aparece antes da resposta) agora é enviado
corretamente para o modelo — o parâmetro que pedia esforço de raciocínio estava no
formato errado para o OpenRouter e vinha sendo descartado silenciosamente pelo SDK,
o que fazia o raciocínio aparecer de forma inconsistente.

Na interface, raciocínio e ferramentas agora vivem dentro de um único bloco
"Pensando" / "Pensou por Xs", em vez de duas caixas separadas (raciocínio sempre
em cima, ferramentas sempre embaixo). Com o agente rodando várias etapas de
raciocínio intercaladas com buscas e leituras, o bloco agora mostra tudo na ORDEM
real em que aconteceu — cada nova ferramenta ou novo trecho de raciocínio aparece
na posição cronológica certa, então dá pra acompanhar o trabalho acontecendo em
tempo real em vez de ver uma caixa de raciocínio parada no topo enquanto o resto
roda embaixo, sem relação visual entre os dois.

Também corrigimos o botão "Ir ao mais recente" (aparecia esticado e mal
centralizado por um bug de CSS) e trocamos o ícone de enviar mensagem de avião de
papel para uma seta para cima.

## v0.11.0-dev.1783907036 — 2026-07-12 · Dev

### 🎨 Menu lateral recolhido por padrão, cabeçalho flutuante e chat como tela inicial no celular

O menu lateral agora abre recolhido (só ícones) por padrão em todas as páginas do
desktop — antes isso só acontecia no chat. Expandir fica salvo até você recolher de
novo. O cabeçalho também virou um bloco flutuante no canto superior direito, do
tamanho dos botões, e passou a aparecer no celular também (antes só existia no
desktop). E no celular, a tela inicial agora é o chat — igual ao desktop —, sem a
barra de navegação embaixo do campo de mensagem; pra acessar biblioteca, notas e
demais páginas, use o novo botão no canto superior esquerdo.

## v0.11.0-dev.1783907036 — 2026-07-12 · Dev

### 🐛 Consistência de tema em toda a aplicação (light legível, cards corretos)

Corrigimos textos ilegíveis e cards "cinzas fora do tema" no modo claro (e por tabela nos
temas escuros). Dezenas de telas usavam cores fixas que não trocavam junto com o tema —
agora todas usam os tokens semânticos do design system, então texto, superfícies e bordas
acompanham o tema ativo (zinc, emerald ou light). Também ajustamos o título de destaque, os
cards elevados e o fundo ambiente para deixarem de escurecer o tema claro.

## v0.11.0-dev.1783907036 — 2026-07-12 · Dev

### 🎨 Chat repaginado e ajustes de shell

O chat ganhou uma cara nova e profissional: bloco de ferramentas que mostra
"Trabalhando" com contador enquanto roda e colapsa num resumo (nº de ações,
famílias e duração) ao terminar, com cada ação abrindo o detalhe; raciocínio em
tempo real com efeito "Pensando" que vira "Pensou por Xs" recolhível; e um novo
composer com anexo de arquivos (imagem, áudio/vídeo e documentos entram direto na
Base de conhecimento), estado do envio em chip e envio por Enter. O chat abre já no fim da
conversa e a barra de rolagem fica na borda da tela, com o conteúdo centralizado.

No shell, os botões de som e de limpar conversa passaram para o cabeçalho, ao lado
do avatar (só no chat), a sidebar recolhida no chat virou um rail de ícones com
atalhos e dica no hover, e o item "Início" saiu da navegação do desktop (onde a
tela inicial já é o chat).

## v0.11.0-dev.1783907036 — 2026-07-12 · Dev

### ✨ Tags de conteúdo geradas por IA na biblioteca

A biblioteca ganhou tags geradas por IA: a partir do título e do resumo/texto, o modelo atribui tags reaproveitando as já existentes (sem duplicar) e cada tag também cria/reaproveita uma pasta de mesmo nome. Um conteúdo pode ter várias tags, o que melhora a organização, a busca e a ligação entre conteúdos — a busca da biblioteca passa a casar por tag além do texto. Há botão para gerar tags de um conteúdo e para processar em lote os que ainda não têm tag.

## v0.11.0-dev.1783907036 — 2026-07-12 · Dev

### ✨ Harness de recuperação progressiva do agente

O agente in-app e o servidor MCP ganharam recuperação progressiva estilo editor de código com IA: busca textual forte (FTS), leitura de estrutura (outline), leitura por intervalo de linhas, por seção e por intervalo de timestamps, expansão de contexto anterior/posterior, busca de conteúdos relacionados e verificação determinística de citações. O fluxo evita mandar transcrições inteiras ao modelo — busca primeiro, abre só os trechos necessários e cita documento, linhas/seção e timestamp. Sem embeddings.

## v0.11.0-dev.1783907036 — 2026-07-12 · Dev

### 🎨 Chat redesenhado, temas e nova organização da home

O chat ganhou empty state no estilo SuperGrok, composer fixo, bloco de ferramentas/raciocínio mais limpo e botão para limpar a conversa com confirmação irreversível. A aplicação passa a ter temas zinc (padrão), emerald e light — selecionáveis no menu do usuário, com atalho claro/escuro no cabeçalho — e a preferência fica salva na conta. No desktop, `/` abre o chat; no mobile a home fica enxuta, o envio de links/arquivos vai para a Biblioteca e a fila de jobs ganha a rota `/fila`.

## v0.11.0-dev.1783907036 — 2026-07-12 · Dev

### ✨ Chat Vox persistente com ferramentas e memória resumida

O Vox passa a funcionar em uma única conversa contínua por conta. As respostas chegam em streaming, exibem raciocínio, fontes e chamadas de ferramentas, e podem pesquisar transcrições, notas e o Brain com isolamento por usuário. Quando o histórico fica longo, ele é resumido automaticamente sem perder o contexto recente. Ações de escrita em notas são propostas e só são executadas após aprovação explícita, e os sons de feedback são opcionais.

## v0.11.0-dev.1783824951 — 2026-07-11 · Dev

### 🎨 Home alinhada à Biblioteca

A Home agora usa a hierarquia visual compacta da Biblioteca. Os itens da fila podem ser selecionados por toda a linha: conteúdos concluídos abrem sua transcrição e os demais abrem o detalhe do processamento.

## v0.11.0-dev.1783821598 — 2026-07-12 · Dev

### 🎨 Erros de carregamento com "tentar novamente" e foco de teclado visível

Quando uma página falha ao carregar (rede ou servidor), em vez de mostrar um
estado "vazio" enganoso ela agora exibe um aviso claro de erro com um botão
**Tentar novamente**. E vários botões (abas, filtros de pasta, alternadores e o
fechar de modais) passaram a mostrar um anel de foco ao navegar por teclado,
melhorando a acessibilidade.

## v0.11.0-dev.1783821598 — 2026-07-12 · Dev

### ✨ Liga/desliga do Agente de Proxy com um switch

O Agente de Proxy residencial (que roteia a extração de mídia pelo seu IP de
casa quando o YouTube bloqueia downloads de datacenter) ganhou um **switch de
ativar/desativar** em Admin → Integrações. Desligar faz o servidor voltar a
baixar direto, sem apagar o token nem exigir reinstalar o agente — é só religar
o switch para voltar a rotear pelo agente.

## v0.11.0-dev.1783821598 — 2026-07-11 · Dev

### ✨ Regenerar títulos de toda a Base de conhecimento com IA

Novo botão **Regenerar títulos** na biblioteca: reescreve com IA os títulos de
todos os conteúdos, drenando a Base de conhecimento em lotes. Útil depois das melhorias na
geração de título (sempre em português, sem vazar o "raciocínio" do modelo) —
conteúdos antigos com título ruim são atualizados; os que já estão bons são
mantidos. Consome créditos de IA (uma chamada por conteúdo).

## v0.11.0-dev.1783821598 — 2026-07-11 · Dev

### 🧹 Simplificação das configurações da instância

Removidas duas seções de configuração que vão deixar de ser necessárias com o
amadurecimento da plataforma: a seção **"Operação da instância"** (email do
operador e timeout de resumo) na tela de configuração, e a seção **"Cookies do
yt-dlp"** em Integrações. A extração de mídia segue funcionando normalmente.

## v0.11.0-dev.1783821598 — 2026-07-11 · Dev

### 🎨 Grafo do Brain volta a ter 3D (com alternância 2D/3D)

O grafo do Brain volta a ser exibido em **3D** por padrão — dá para orbitar
arrastando e ver as conexões com profundidade, com o layout se acomodando de
forma animada. Um botão na barra do grafo alterna entre **3D** e **2D** a
qualquer momento, e a dica de controles se adapta ao modo escolhido.

## v0.11.0-dev.1783821598 — 2026-07-11 · Dev

### 🐛 Títulos deixam de vazar o "raciocínio" do modelo

Alguns conteúdos (posts do X, páginas web) recebiam como título o preâmbulo do
modelo — coisas como "The candidate title is…" ou "The user wants a final
title…", às vezes truncadas no meio. Agora a geração de título desabilita o
modo de raciocínio do modelo e rejeita qualquer resposta que pareça preâmbulo,
caindo no título original quando isso acontece.

## v0.11.0-dev.1783821598 — 2026-07-11 · Dev

### 🎨 Confirmações no tema do app e skeletons alinhados

As confirmações de ações destrutivas (apagar todas as pastas, cancelar um job)
deixaram de usar o pop-up nativo do navegador — agora abrem um modal de
confirmação no visual do Voxen, com botão destacado e spinner enquanto processa.
Os placeholders de carregamento (skeletons) passaram a usar a cor de superfície
do tema, combinando melhor com os cards.

## v0.11.0-dev.1783821598 — 2026-07-11 · Dev

### 🎨 Aviso de nova versão vira um modal com o que mudou

Quando sai uma versão nova enquanto você está usando o Voxen, no lugar do
antigo aviso discreto no canto agora aparece um **modal centralizado** — mostra
a versão nova, um resumo do que mudou (puxado das Novidades) e os botões para
recarregar na hora ou deixar para depois.

## v0.11.0-dev.1783821598 — 2026-07-11 · Dev

### 🐛 Grafo carrega sem travar (fim do erro 502)

Abrir o grafo do Brain deixou de recalcular a base inteira de forma síncrona
dentro da requisição — o que, em bibliotecas grandes, travava por dezenas de
segundos e resultava em erro 502. Agora a página responde na hora com o estado
atual e, quando há muito conteúdo para reindexar, o recálculo roda em segundo
plano; o grafo se atualiza sozinho no próximo carregamento.

## v0.11.0-dev.1783821598 — 2026-07-11 · Dev

### 🐛 Títulos gerados sempre em português

Quando o idioma da instância é português, o título automático de um conteúdo em
outro idioma (ex.: um vídeo do YouTube em inglês) agora é **traduzido/adaptado
para o português**, em vez de ser mantido no idioma original. Títulos que já
estão em português e são bons continuam sendo preservados.

## v0.11.0-dev.1783821598 — 2026-07-11 · Dev

### 🐛 Mensagem clara quando o proxy de download está fora do ar

Quando o download é roteado por um proxy (ex.: o Agente de Proxy residencial) e
esse proxy está indisponível, o job falhava com um erro técnico cru de "conexão
recusada". Agora a falha traz uma mensagem acionável: avisa que o proxy está
fora do ar e orienta a verificar o Agente de Proxy em Admin → Integrações, ou a
ajustar/remover o proxy para baixar direto pelo servidor.

## v0.11.0-dev.1783821598 — 2026-07-11 · Dev

### 🎨 Grafo do Brain mais leve e fluido

A visualização do **Voxen Brain** (`/grafo`) passou a usar a Reagraph, um
motor WebGL 2D. O grafo fica mais limpo e fácil de navegar (pan e zoom diretos,
destaque de vizinhança ao passar o mouse, clique para selecionar e duplo-clique
para abrir o item). O motor pesado é carregado só ao abrir a página, deixando o
resto do app mais rápido para carregar. Quando o navegador não tem WebGL, o
grafo continua caindo no desenho 2D determinístico de sempre.

## v0.11.0-dev.1783821598 — 2026-07-11 · Dev

### 🎨 Botão de Novidades na barra lateral

O rodapé da barra lateral deixou de exibir o número da versão e do commit. No
lugar entra um botão claro de **Novidades**, com ícone, que leva direto à página
de novidades ao clicar. Fica mais óbvio que dá para abrir o histórico de
mudanças, sem poluir o menu com informação técnica de build.

## v0.11.0-dev.1783821598 — 2026-07-11 · Dev

### 🐛 Grafo mais estável e limpar pastas sem erro 502

O reindex do Brain deixa de quebrar com erros de chave estrangeira sob carga
(reconciliação em paralelo). Apagar todas as pastas responde na hora — a limpeza
do grafo roda em background, sem estourar o proxy.

## v0.10.0-dev.1783761739 — 2026-07-11 · Dev

### 🐛 Versionamento em dev via PR (compatível com branch protection)

O bump automático `X.Y.Z-dev.timestamp` agora abre uma PR de versão e usa
auto-merge, respeitando a proteção da branch `dev` (sem push direto).

## v0.10.0-dev.1783761739 — 2026-07-11 · Dev

### 🐛 Correção do detector de PR de versão aberta

O workflow de versionamento em dev não criava a PR de bump porque a busca
de PRs abertas era ampla demais. Agora só considera títulos que começam com
`chore: set version to `.

## v0.10.0-dev.1783761739 — 2026-07-11 · Dev

### 🛠️ Versionamento automático em dev e changelog por PR

A cada merge em `dev`, o Voxen agora grava a versão no `package.json` no formato
`X.Y.Z-dev.<timestamp>` (commit `chore: set version to … for dev`), no mesmo
estilo da Orbital.

Além disso, cada PR de produto passa a incluir um arquivo em
`changelog/unreleased/` com a nota para o usuário final. No merge, a nota entra
em `releases.json` e no `CHANGELOG.md` — base da página de Novidades.

## v0.10.0-dev.1783761739 — 2026-07-11 · Dev

### ✨ Página de Novidades com o histórico de versões

Nova página **/novidades** na aplicação, acessível pelo rodapé da sidebar
(versão clicável). Lista as notas de changelog de dev e produção geradas
automaticamente a partir das PRs, com filtros por canal.

## v0.10.0-dev.1783761739 — 2026-07-11 · Dev

### 🎨 Biblioteca mais compacta, pastas e paginação

A página de **Transcrições** ficou mais densa e fácil de escanear:

- Cards em **lista minimalista** (thumb pequena, meta numa linha)
- Pastas em chips (Todas / Sem pasta / pastas) com visual mais limpo
- Botão **Apagar pastas** remove a organização sem apagar conteúdos — libera o Organizar com IA de novo
- **Carregar mais** com paginação real na API (24 itens por página)

## v0.10.0-dev.1783761739 — 2026-07-11 · Dev

### 🐛 Correção do workflow de versionamento em dev

O commit automático de versão em `dev` (`X.Y.Z-dev.timestamp`) volta a funcionar —
o arquivo do workflow tinha um erro de YAML no filtro do commit do bot.
