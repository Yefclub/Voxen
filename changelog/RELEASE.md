---
tipo: feat
titulo_en: Voxen 0.16.0 — capture, search, and organize your knowledge
titulo_pt_br: Voxen 0.16.0 — capture, pesquise e organize seu conhecimento
---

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

<!-- pt-BR -->

## Um workspace no desktop e no celular

Alterne entre chat, biblioteca, detalhes de fontes, notas e grafo em um único
workspace. A interface reformulada facilita o acesso à pesquisa e aos
controles da conta. As fontes abrem no trecho relevante, os rascunhos das notas
são preservados durante a navegação, e as visualizações em 2D e 3D do grafo
facilitam explorar conteúdos relacionados. A interface respeita a preferência
por movimento reduzido.

## Capture links e arquivos com seus provedores de IA

Capture links públicos compatíveis ou envie arquivos. Em dispositivos
compatíveis, o app instalado da Voxen recebe links pelo menu de
compartilhamento. A captura segue em segundo plano pelo download,
pela transcrição, pela análise e pela publicação. Vídeos compatíveis podem
contribuir com áudio, quadros, descrições e comentários. Fontes longas são
processadas por inteiro, e os detalhes da captura mostram falhas parciais e
alternativas disponíveis.

Configure provedores de IA por conta e defina a ordem de tentativa para
tarefas rápidas, padrão, visuais e de transcrição. O Google Gemini 4 Hydrogen
é o padrão para tarefas rápidas, padrão e visuais quando o Google é ativado
em uma cadeia vazia. As escolhas de modelo existentes são preservadas.
Instalações self-hosted também podem oferecer transcrição local por CPU.

## Um assistente que usa evidências da sua biblioteca

O assistente contínuo usa conversas anteriores e evidências da biblioteca.
Peça para localizar fontes, pesquisar uma pergunta em segundo plano ou criar
uma nota. As propostas de organização mostram as evidências e podem ser
revisadas antes de aplicar mudanças. O fluxo registra o que foi aplicado e
permite restaurar as mudanças compatíveis.

## Busca mais precisa e novas ferramentas MCP

Encontre trechos versionados por títulos, tags, pastas e seções, e abra a
passagem citada na fonte original. Ferramentas de busca e navegação mostram
paginação e truncamento para que clientes reconheçam resultados parciais.
Clientes MCP podem enviar e acompanhar capturas de forma assíncrona. O
OAuth atende clientes mais novos e preserva autorizações já concedidas.

## Atualização de instalações self-hosted da versão 0.15.x

- Antes de iniciar a nova imagem web, interrompa as gravações e faça um
  backup verificado do PostgreSQL e do armazenamento. Guarde a `MASTER_KEY`
  da instância com o backup. Execute `scripts/export-chat-archive.sh` no banco
  antigo usando Python com `psycopg` ou o cliente `psql`. Confira os sete
  arquivos JSON e guarde-os em local seguro. A migration remove as tabelas
  de conversas, mensagens e custos do chat legado. O novo assistente começa
  com seu próprio histórico. As automações, pesquisas e a integração com
  Mem0 do sistema legado foram descontinuadas.
- Aguarde a implantação aplicar as migrations do Prisma antes de atender
  tráfego. Para retornar a uma versão anterior depois da remoção das tabelas,
  restaure o backup do banco feito antes da atualização.
- Desative o worker e o proxy agent antigos após atualizar. Para habilitar
  captura, configure o novo `capture-worker` junto ao web, com o mesmo
  `CAPTURE_WORKER_TOKEN` e uma `CAPTURE_WORKER_URL` privada. Os usuários
  ativam seus provedores em **Conta → Provedores de IA**. A transcrição local
  também exige o serviço opcional `stt-local` e a variável `STT_LOCAL_URL`. A imagem pode usar
  um espelho quando o arquivo do ONNX Runtime estiver indisponível na origem.
  As duas origens precisam fornecer o mesmo SHA-256 fixado.
- Reuse os serviços PostgreSQL e Redis e o driver e os dados de armazenamento
  existentes. Em novas implantações de um único host com armazenamento local,
  monte um volume persistente em `/data/storage`. Consulte `docs/DEPLOY.md`
  para configurar Compose e Easypanel.
