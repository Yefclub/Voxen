# Voxen

English | [Português (Brasil)](docs/README.md)

Voxen is a self-hosted knowledge base for prepared content. External
producers publish documents, notes, and assets with provenance through
versioned HTTP/MCP contracts, and MCP clients retrieve them fast and
precisely with deterministic full-text search, progressive reads, and a
knowledge graph. Retrieval is evidence-first and
does not require vector embeddings.

Voxen can also capture links and files itself (web pages, YouTube, TikTok,
Instagram, X, uploads, and the installed PWA share sheet): a separate
`capture-worker` container downloads the content, and the web app interprets
it with the cloud AI provider each user configures (OpenAI, Anthropic,
OpenRouter, xAI, or Google Gemini). Voxen runs no local models and no embeddings, and the
knowledge base keeps working without any provider key.

An optional [continuous assistant](docs/ASSISTANT.md) searches your library,
reads and verifies evidence, connects sources, and adds requested captures or
notes. It uses your configured cloud providers through Vercel AI SDK. Clear
requests need no mode selector; uncertain additions are confirmed in the
conversation. Editing an earlier message rewinds the conversation while
retaining already published knowledge.

> [!IMPORTANT]
> **Project status: beta / active validation.** Voxen is already useful in the
> maintainer's personal workflow, but it is not yet considered fully stable.
> Bugs, rough edges, integration regressions, and breaking changes should be
> expected. Back up instance data and review the release notes before upgrading.

![Voxen Library with graph-aware search, folders, tags, and prepared-content import](docs/assets/voxen-library.png)

## What is already validated

The maintainer currently uses Voxen to keep prepared documents, notes, and
assets in one searchable knowledge library instead of a trail of links
scattered across social feeds, bookmarks, and personal notes. Ingestion
happens through the versioned HTTP/MCP prepared-content contract (with
workspace-scoped idempotency), and retrieval combines deterministic
full-text search, progressive reads, and graph navigation.

Community experience is especially valuable during this phase. Share use cases,
deployment lessons, and product ideas in [GitHub Discussions](https://github.com/Yefclub/Voxen/discussions),
or use the [issue templates](https://github.com/Yefclub/Voxen/issues/new/choose)
for reproducible bugs and concrete improvement proposals. Never include tokens,
credentials, private content, or unredacted logs in a public report.

## What it does

1. An external producer publishes a prepared document, note, or asset through
   the versioned HTTP/MCP ingestion contract (idempotent retries return the
   original instead of duplicating).
2. Voxen validates, stores, and deterministically indexes it — ingestion and
   retrieval make no model calls.
3. Optionally, a user pastes a link, uploads a file, or shares from the phone
   to the `/capturar` page. The capture worker extracts captions, post or page
   text, audio, video keyframes, images, and top comments; the web app
   transcribes the speech of every video or audio without captions, keeps the
   description as context, describes keyframes, and publishes a document with
   summary, key points, and tags through the user's own AI provider keys.
4. It stores structured Markdown with source metadata, timestamps, canonical
   links, and summaries.
5. It organizes the library into folders and exposes it through MCP and
   the Brain knowledge graph, with deterministic search and progressive reads.
6. Notes can preserve verified transcript passages by line and timestamp.

Captures above 60,000 UTF-16 units use complete source sections and bounded
hierarchical synthesis, rather than keeping only the beginning and end. Long
analysis allows at most 24 sections of 48,000 units and 15 minutes. A source
that cannot fit those sections fails with `TEXT_TOO_LARGE` before text-model
calls, with guidance to submit smaller parts. Completed section calls and
failed billed attempts contribute to retry costs. The original captured text
remains complete; derived synthesis does not replace it.

Optional library research is off by default. In **AI providers → Library
research**, configure the Standard model role and a Brave Search API key, then
choose manual research or research on new captures. This shares the discovery
key with chat, but has independent consent. Automatic research starts with
captures collected after activation; it does not backfill the existing library.

Research appears after the original text under **Additional context**. Review
its cited excerpts, retrieval dates and execution costs before accepting it.
Suggestions stay out of factual search and the graph. Editing marks context as
curated and requires renewed acceptance; refreshed accepted context supersedes
the earlier accepted result. Cancelling or deleting research preserves the
original document. Source changes and expiry invalidate affected context.
Discovery is bounded to three searches, four page fetches and three attempts
within ten minutes from the first claim. These cloud calls can incur provider
costs.

Optional **AI providers → Library organization** is also off by default and has
independent manual/new-capture consent. It uses the Standard model without a
discovery key. In a document, **AI connections** shows progress, cancellable work
and expandable history with model, cost and interrupted-call uncertainty.
Automatic work starts with captures collected after activation.

Organization connects graph concepts using literal eligible source passages,
not generated summaries, visual descriptions or audience comments. Evidence
distinguishes captured, user-corrected and prepared-document passages in the
reader, MCP and assistant. This classification records origin, not factual
truth. Manual graph choices, folders, tags and original text remain intact.
Ambiguous aliases are not merged. Older captures without a provenance manifest
need reprocessing before this additional analysis; keyless search stays usable.
Organization allows at most 24 sections of 48,000 UTF-16 units, three execution
claims and fifteen minutes from the first claim. Paid completed analyses survive
retries; an interrupted unconfirmed call is reported as unknown cost.

Keyless passage indexing runs incrementally for documents, notes and accepted
external research. Chat can search Portuguese/English passages and verify a
current source revision before quoting. MCP adds `voxen_search_passages` and
`voxen_read_passage`; existing search/read contracts remain available. Results
include origin, section, lines and available timestamps, while similar title/
entity names are only discovery leads. Edits, archive and deletion hide old
passages immediately. During backfill or an index failure, responses identify
the limitation and preserve the existing lexical search. See
[passage retrieval and measured limits](docs/PASSAGE-RETRIEVAL.md).

## Stack

- **Web/API:** Bun, Hono, Vite, React, Tailwind CSS v4, and shadcn/ui
- **MCP:** user-scoped Streamable HTTP at `/mcp`; see the
  [client setup and compatibility guide](docs/en/MCP.md)
- **Authentication:** Better Auth with email/password, optional OIDC SSO, and
  administrator approval
- **Database:** PostgreSQL 17, Prisma, and full-text search
- **Queue:** durable PostgreSQL jobs with leases and heartbeats; Redis is used
  for wakeups and realtime events
- **Storage:** shared local volume by default; optional MinIO/S3-compatible driver
- **Content:** prepared documents, notes, and assets are ingested through versioned
  HTTP/MCP contracts; retrieval is deterministic full-text search with
  progressive reads
- **Assistant (optional):** Vercel AI SDK, the native Astryx Chat kit, durable
  PostgreSQL execution, checkpoint-linked memory, and controlled web tools
- **Capture (optional):** `capture-worker` container with yt-dlp, Deno,
  ffmpeg/ffprobe (unmodified LGPL build), Trafilatura, and the Smokescreen
  egress proxy; interpretation and speech-to-text through per-user keys for
  OpenAI, Anthropic, OpenRouter, xAI, or Google Gemini, with an ordered
  fallback chain per role

## Local quick start

Requirements: Docker and Docker Compose v2.

```bash
git clone https://github.com/Yefclub/Voxen.git
cd Voxen
make dev
```

Open `http://localhost:3000`. The first account becomes the administrator and
enters onboarding. No model-provider account or key is required: setup only
asks for instance language and timezone. To capture links, each user adds
their own provider key under **Account → AI providers** (`/conta/ia`).
Enabling [OpenRouter](docs/en/DEPLOY.md#openrouter-models-and-transcription)
fills empty roles with Meta Muse Ember 1.1 and preserves existing model chains.

`make dev` creates or completes `.env` when necessary and starts PostgreSQL,
Redis, the web app, and the capture worker. Canonical Markdown and media use the shared
`storage_data` volume; MinIO is no longer required for a new single-host install.
Use `make dev-s3` with [`.env.s3.example`](.env.s3.example) only when you
deliberately want MinIO or another S3-compatible backend.

## Production deployment

Voxen is best suited to a home lab, where data stays under your control and a
residential IP is less likely to trigger media download restrictions. VPS,
Proxmox LXC, Docker Compose, nginx, and Easypanel deployments are also
supported. See the [deployment guide](docs/en/DEPLOY.md) for the complete
instructions.

For Easypanel, prefer the combined published image. One Voxen App already runs
the web/API; link capture additionally needs the `capture-worker` service built
from `apps/capture-worker/Dockerfile` (without it, the knowledge base still
works and captures end with `WORKER_UNAVAILABLE`):

```text
ghcr.io/yefclub/voxen:latest
```

Repository/Dockerfile source mode makes environment values available during
the build and can expose secrets through build arguments or logs. Prefer image
deployment so application secrets are supplied only at runtime. Provision
PostgreSQL and Redis, and mount a persistent volume at `/data/storage` in the
Voxen App. MinIO/S3 is an optional advanced topology for external or multi-host
storage.

A minimal Docker Compose deployment starts with:

```bash
git clone https://github.com/Yefclub/Voxen.git ~/voxen
cd ~/voxen
cp .env.example .env
# Edit secrets and APP_BASE_URL before continuing.
mv docker-compose.override.yml docker-compose.override.dev.yml
docker compose up -d --build
```

Migrations are applied automatically by the web container through
`prisma migrate deploy`.

## Operations

Safe update commands preserve the PostgreSQL, Redis, and selected storage volumes:

```bash
make update
make build
make restart
make backup
```

Do not run `make clean` in production: that target removes all volumes after an
interactive confirmation.

Voxen intentionally does not require SMTP for password recovery. An instance
owner can reset a password from the server and revoke existing sessions:

```bash
make reset-password EMAIL=user@example.com PASSWORD='a-new-strong-password'
```

## Documentation

The [documentation index](docs/README.md) links the English and Portuguese
documentation tracks.

| Document                                          | Topic                                                  |
| ------------------------------------------------- | ------------------------------------------------------ |
| [Development](docs/en/DEVELOPMENT.md)             | Local environment, tests, SDD/TDD, and workflow        |
| [Deployment](docs/en/DEPLOY.md)                   | Home lab, VPS, Proxmox, nginx, Compose, and Easypanel  |
| [Architecture](docs/en/ARCHITECTURE.md)           | Components, flows, and architectural decisions         |
| [Stack](docs/en/STACK.md)                         | Runtime and dependency choices                         |
| [Decisions](docs/en/DECISIONS.md)                 | Architecture Decision Records                          |
| [Security](docs/en/SECURITY.md)                   | Threat model and technical controls                    |
| [MCP clients](docs/en/MCP.md)                     | Client setup, compatibility, security, troubleshooting |
| [Transcript format](docs/en/TRANSCRIPT-FORMAT.md) | Canonical Markdown schema                              |
| [Contributing](CONTRIBUTING.md)                   | Contribution requirements                              |
| [Security policy](SECURITY.md)                    | Private vulnerability reporting                        |
| [Support](SUPPORT.md)                             | Where to ask for help                                  |
| [Changelog](CHANGELOG.md)                         | Release and development history                        |

## Branch and release workflow

`main` is the stable default branch and `dev` is the protected integration
branch. Feature and maintenance pull requests target `dev`. Stable releases are
prepared from `dev`, reviewed through a pull request to `main`, and published as
SemVer tags.

## License

MIT — see [LICENSE](LICENSE).
