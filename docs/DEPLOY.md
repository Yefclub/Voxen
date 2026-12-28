# Deploy — Voxen

Guia prático pra colocar Voxen rodando em produção. Os arquivos do dev são os mesmos do prod — princípio de paridade.

> **Recomendação geral: rode Voxen em home-lab** (mini-PC, NAS, Proxmox em
> casa). O IP residencial evita o soft-block do YouTube em downloads, o custo
> mensal é praticamente zero, e seus dados ficam fisicamente com você. VPS
> continua suportada, mas exige cuidado extra com bloqueio de mídia — veja
> [Home-lab vs VPS](#home-lab-vs-vps).

Escolha o seu cenário:

| Cenário                                   | Quando usar                                                                                    | Seção                                                       |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| **Home-lab (recomendado)**                | Mini-PC, NAS ou Proxmox em casa. IP residencial, sem bloqueio do YouTube.                      | [Home-lab](#home-lab)                                       |
| **Servidor próprio + nginx do host**      | VPS, dedicated, máquina local. Você já tem (ou quer) nginx instalado. ⚠ Veja aviso sobre VPS.  | [Servidor + nginx host](#servidor--nginx-do-host)           |
| **Servidor próprio + nginx em container** | Mesmo cenário, mas prefere tudo dockerizado. ⚠ Veja aviso sobre VPS.                           | [Servidor + nginx container](#servidor--nginx-em-container) |
| **LXC do Proxmox**                        | Container LXC do Proxmox (em casa ou no homelab).                                              | [Proxmox CT](#proxmox-ct)                                   |
| **Easypanel**                             | Plataforma já cuida de HTTPS e domínio. Pode rodar em VPS (com avisos) ou em servidor próprio. | [Easypanel App](#easypanel-app)                             |

> **Antes de qualquer cenário** — leia [Pré-requisitos comuns](#pré-requisitos-comuns).

---

## Pré-requisitos comuns

### 1. Domínio com DNS apontado

Crie um A/AAAA record no seu provedor de DNS:

```
voxen.seudominio.com    A    <IP do servidor>
```

Aguarde a propagação (`dig voxen.seudominio.com` deve retornar o IP).

### 2. Host com Docker

- Ubuntu 22.04+ / Debian 12+ / qualquer Linux com kernel 5.x+
- Docker Engine **24+** e Docker Compose **v2**
- 2 GB RAM mínimo, 4 GB recomendado
- 20 GB de disco (DB + storage persistente + imagens)
- Portas 80 e 443 livres (se for usar HTTPS direto)

Instalar Docker no Ubuntu/Debian:

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
# logout/login pra ativar o grupo
```

### 3. Variáveis de ambiente

Copie `.env.example` → `.env` e ajuste **antes do primeiro boot**:

```env
# Domínio com https
APP_BASE_URL=https://voxen.seudominio.com
NODE_ENV=production

# Trocar TODOS os secrets abaixo. Sugestão: openssl rand -base64 32
POSTGRES_PASSWORD=...
REDIS_PASSWORD=...
BETTER_AUTH_SECRET=...    # min 32 chars
MASTER_KEY=...            # openssl rand -base64 32

# Captura de links (opcional): só web e capture-worker recebem
CAPTURE_WORKER_TOKEN=...  # openssl rand -hex 32
CAPTURE_WORKER_URL=http://capture-worker:8080

# Padrão recomendado para instalação em um único host
STORAGE_DRIVER=local
STORAGE_LOCAL_PATH=/data/storage
```

> `MASTER_KEY` é a chave AES-256-GCM que cifra secrets salvos no banco. O
> formato é o mesmo em todos os modos: `openssl rand -base64 32`. Faça backup
> desse valor junto com Postgres e o storage selecionado.

### 4. Captura de links (`capture-worker`)

A captura de links e arquivos (spec 220) precisa de um segundo serviço, o
`capture-worker`, construído a partir de `apps/capture-worker/Dockerfile`. O
Compose já o define na rede interna, sem portas publicadas, com root
filesystem somente leitura, todas as capabilities removidas,
`no-new-privileges` e limites de CPU/memória. Ele roda yt-dlp, Deno,
ffmpeg/ffprobe, Trafilatura e o proxy de saída Smokescreen.

- Gere `CAPTURE_WORKER_TOKEN` com `openssl rand -hex 32` (o `make dev` já
  gera; placeholders são recusados na inicialização) e entregue só ao `web` e ao `capture-worker`. O worker nunca recebe
  `MASTER_KEY`, chaves de provedor nem credenciais de banco.
- O `web` acessa o worker por `CAPTURE_WORKER_URL`
  (`http://capture-worker:8080` no Compose).
- Sem o worker, base, busca, MCP, notas e ingestão de conteúdo preparado
  continuam funcionando; as capturas terminam com `WORKER_UNAVAILABLE` depois
  das tentativas.
- Interpretação e STT usam a chave que cada usuário cadastra em **Conta →
  Provedores de IA** (`/conta/ia`): OpenAI, Anthropic, OpenRouter, xAI ou
  Google Gemini. Nada
  de provedor vai para o `.env`.
- A imagem do worker traz ffmpeg/ffprobe LGPL sem modificação (build BtbN
  `linux64-lgpl`), usado só como binário separado e nunca linkado ao código da
  Voxen. As demais dependências são MIT, Apache-2.0, BSD, ISC ou Unlicense
  (yt-dlp), exceto três dependências transitivas MPL sem modificação e
  restritas ao worker (`certifi`, `tld`, `golang-lru`). Ver ADR-014 em
  [`DECISIONS.md`](DECISIONS.md).
- Sem cookies e sem captura logada. IP residencial (home-lab) é bloqueado
  com menos frequência que IP de datacenter; quando a plataforma bloqueia, a
  captura sugere enviar o arquivo.
- Para compartilhar links do celular, instale o PWA pelo menu do navegador;
  ele vira destino de compartilhamento e abre `/capturar` com a captura nova.

### Modelos e transcrição do OpenRouter

Em **Conta → Provedores de IA**, a primeira validação bem-sucedida da chave
do OpenRouter preenche os papéis vazios de Rápido, Padrão, Visão e Transcrição
com [Meta Muse Ember 1.1](https://openrouter.ai/meta/muse-ember-1.1)
(`meta/muse-ember-1.1`). As cadeias já configuradas mantêm a ordem, inclusive
as do Google Gemini direto. Para trocar o modelo principal, adicione o modelo
do OpenRouter, mova-o para o topo e salve os papéis. O Gemini via OpenRouter
usa a chave do OpenRouter. O Gemini direto usa a chave do Google.

A Voxen verificou o [catálogo do OpenRouter](https://openrouter.ai/api/v1/models)
em 28/12/2026. Estes modelos aceitam texto, imagem, áudio, vídeo e arquivos
(inclusive PDF), retornam texto e oferecem suporte a JSON Schema, ferramentas
e raciocínio. Todos atendem aos quatro papéis. A seleção aceita apenas modelos
verificados.

| Família | IDs no OpenRouter |
| --- | --- |
| Meta Muse | `meta/muse-ember-1.1`, `meta/muse-ember`, `meta/muse-spark-open`, `meta/muse-wonder` |
| Google Gemini | `google/gemini-helium`, `google/gemini-4-hydrogen`, `google/gemini-4-neon`, `google/gemini-4-carbon`, `google/gemini-4-argon` |
| Google Gemini Flash | `google/gemini-3.8-flash`, `google/gemini-3.5-flash-lite`, `google/gemini-3.5-flash` |

A captura usa texto extraído dos documentos, imagens, até quatro quadros de
vídeo e trechos de áudio. O worker processa as URLs de origem e os arquivos
originais. A Voxen não anexa URLs de mídia remota, vídeos inteiros nem PDFs à
requisição do modelo. Só o assistente pode chamar as ferramentas autorizadas.
As chamadas de chat exigem suporte aos parâmetros enviados e negam a coleta
de dados pelo provedor. **Desligado** usa o menor nível de raciocínio do
modelo (`minimal` no Muse Ember 1.1).

Para fontes sem legendas, esses modelos recebem um trecho MP3 ou WAV por vez
como [áudio via chat](https://openrouter.ai/docs/guides/overview/multimodal/audio).
Cada trecho tem limite de 16 MiB, 16.384 tokens de saída e 256 KiB de
resposta. A transcrição fica sem marcações de tempo. O custo do áudio fica
desconhecido quando o OpenRouter não o informa. Se a resposta falhar ou vier
incompleta, o próximo modelo configurado recomeça do início. Cada tentativa
pode gerar cobrança.

Para [transcrição dedicada](https://openrouter.ai/api/v1/audio/transcriptions/models),
selecione `openai/whisper-large-v3-turbo` para solicitar tempos por segmento
ou `openai/gpt-transcribe` para texto simples. Se faltar a marcação de tempo
de algum trecho com fala, a Voxen mantém o texto completo sem links de tempo.

### Transcrição de fala local opcional (`stt-local`)

A transcrição de fala pode rodar na própria CPU do servidor em vez de um
provedor na nuvem (spec 221). O serviço `stt-local`, construído a partir de
`apps/stt-local/Dockerfile`, serve o NVIDIA Parakeet TDT 0.6B v3 (int8) atrás
de um endpoint compatível com a OpenAI. Ele não precisa de chave, não guarda
segredos, aceita só WAV e processa uma transcrição por vez. Reserve cerca de
2,5 GB de RAM residente: depois do primeiro áudio longo a memória fica perto
desse pico até o container reiniciar (em hosts apertados use
`PARAKEET_CHUNK_SECONDS=40`: cerca de 1,9 GB, uns 40% mais lento). Um kill por
falta de memória aparece como falha retentável da entrada `local`, e a cadeia
de STT segue enquanto o container reinicia. Detalhes, pins e licenças (pesos do
modelo CC-BY-4.0) estão em
[`apps/stt-local/README.md`](../apps/stt-local/README.md).

- Docker Compose: `docker compose --profile stt-local up -d --build stt-local`,
  defina `STT_LOCAL_URL=http://stt-local:5092` no `.env` e recrie o `web`
  (`docker compose up -d web`). O serviço não publica portas e fica só na
  `stt-net`, uma rede `internal: true` (sem saída para a internet) da qual o
  `web` participa e o `capture-worker` não.
- Easypanel e Openship: adicione outro serviço chamado `stt-local` com
  **Source → GitHub**,
  Dockerfile `apps/stt-local/Dockerfile` e build path `/`, sem domínio, sem
  porta pública e sem variáveis de ambiente. Defina limite de 3 GB de memória
  e 2 CPUs e adicione `STT_LOCAL_URL=http://<projeto>_stt-local:5092` (o
  hostname interno que a plataforma mostra para o serviço) ao App Voxen, com
  redeploy. Risco residual nessas plataformas: elas não criam rede só interna,
  então o sidecar fica na rede do projeto. Todo serviço do projeto, inclusive
  o `capture-worker` (que lida com downloads não confiáveis), alcança o
  endpoint dele, que não tem autenticação, e o próprio sidecar tem saída para a
  internet. O isolamento descrito acima só é garantido no Docker Compose.
  Mantenha-o sem exposição; ele continua rodando como usuário sem privilégios,
  numa imagem sem binários setuid/setgid e sem segredos.
- Deixe `STT_LOCAL_URL` vazio quando o serviço não estiver rodando. Cada
  usuário adiciona a entrada `local` (sem chave) à sua cadeia de STT em
  **Conta → Provedores de IA**; enquanto o sidecar estiver fora, essa entrada é
  pulada e a cadeia segue.

### Drivers de storage e atualização segura

Instalações novas em um único host usam o volume compartilhado
`storage_data`, montado em `/data/storage` no web. O banco continua
armazenando apenas chaves relativas e nunca paths do host. Esse é o caminho
recomendado para home-lab, VPS, Compose e Easypanel.
Os entrypoints de produção recusam iniciar o driver local quando esse caminho
continua no filesystem efêmero do container ou aponta para dentro de `/app`.
Crie o volume persistente antes do primeiro start; um diretório apenas gravável
não é considerado persistência válida.

S3 continua disponível para object storage externo ou múltiplos hosts. Copie
as variáveis de [`.env.s3.example`](../.env.s3.example), defina
`STORAGE_DRIVER=s3` e use `make dev-s3` para o profile opcional do MinIO. Uma
instalação legada sem `STORAGE_DRIVER`, mas com qualquer `S3_*`/`GARAGE_*` não
vazio, permanece em S3 e recebe um aviso de migração; configuração S3 parcial
falha explicitamente e nunca cai em um volume local vazio.

Trocar o driver não migra arquivos. Copie e valide as mesmas chaves de storage
offline antes de alterar a configuração. Storage local é para um único host;
use S3 quando houver réplicas ou múltiplos hosts da aplicação.

### Migração offline entre local e S3

Crie e valide backups do Postgres, storage e `MASTER_KEY`. Mantenha o driver
atual configurado, pare os dois escritores e prepare `.env.s3` com as variáveis
S3 da origem/destino. Para copiar do volume local para S3:

```bash
docker compose stop web
docker run --rm --network voxen_voxen-net --env-file .env.s3 \
  -v voxen_storage_data:/data:ro --entrypoint sh amazon/aws-cli:2 -c '
  export AWS_ACCESS_KEY_ID="$S3_ACCESS_KEY" AWS_SECRET_ACCESS_KEY="$S3_SECRET_KEY" AWS_DEFAULT_REGION="$S3_REGION"
  aws --endpoint-url "$S3_ENDPOINT" s3 sync /data "s3://$S3_BUCKET"
  aws --endpoint-url "$S3_ENDPOINT" s3 sync /data "s3://$S3_BUCKET" --dryrun'
```

Para S3 → local, monte o volume como `:/data` (leitura e escrita) e inverta os
dois últimos argumentos do `sync`. Confira quantidade de objetos/arquivos e
bytes totais, preserve o backup de origem, só então altere `STORAGE_DRIVER` e
suba o web. Valide documentos, ranges de mídia e
`GET /health/deep` antes de remover a origem. Nunca troque o driver com algum
escritor ativo: não existe dual-write online nem rollback automático.

### Upload direto S3 (presigned) — arquivos grandes atrás do Cloudflare

No driver local, o upload passa pelo app (browser → app → volume). No driver
S3 sem endpoint público, ele também passa pelo app. Atrás do
Cloudflare, o corpo da requisição é cortado em ~100 MiB, inviabilizando uploads
grandes (mídia até 500 MiB). Para contornar, o Voxen suporta **upload direto do
browser pro S3/MinIO via presigned URL** — o corpo nunca passa pelo app nem pelo
Cloudflare.

É **opt-in com fallback**: sem `S3_PUBLIC_ENDPOINT`, o upload usa o fluxo via app
(sujeito ao limite do proxy). Para habilitar:

1. **Exponha o MinIO/S3 num domínio público** alcançável pelo browser (ex.:
   `s3.seudominio.com`), com TLS. Pode ser o mesmo MinIO via reverse proxy, ou
   um endpoint S3 externo.

2. **Defina `S3_PUBLIC_ENDPOINT`** no `.env` (ou no painel do serviço web):

   ```bash
   S3_PUBLIC_ENDPOINT=https://s3.seudominio.com
   ```

3. **Aplique CORS no bucket** permitindo `PUT`/`HEAD` da origin do app. Via
   Makefile (usa `mc` num container na rede do compose):

   ```bash
   make minio-cors APP_ORIGIN=https://voxen.seudominio.com
   ```

   Equivalente manual com `aws` CLI contra o endpoint S3:

   ```bash
   cat > cors.json <<'JSON'
   { "CORSRules": [ {
       "AllowedOrigins": ["https://voxen.seudominio.com"],
       "AllowedMethods": ["PUT", "HEAD", "GET"],
       "AllowedHeaders": ["*"],
       "ExposeHeaders": ["ETag"],
       "MaxAgeSeconds": 3000
   } ] }
   JSON
   aws --endpoint-url https://s3.seudominio.com s3api put-bucket-cors \
     --bucket voxen-transcripts --cors-configuration file://cors.json
   ```

4. **Reinicie o web** (`docker compose up -d web`) e teste um upload grande pela
   UI. Sem CORS, o navegador bloqueia o `PUT` presigned (erro de origem cruzada)
   e o front cai no fallback via app automaticamente.

> Segurança: a presigned URL expira em 300s e a key do objeto é sempre derivada
> do usuário da sessão + um UUID aleatório — o cliente nunca escolhe o caminho do
> objeto. Após o `PUT`, o app valida o objeto por `HeadObject` (tamanho real)
> antes de enfileirar o job.

---

## Home-lab

Cenário recomendado: hardware doméstico (mini-PC, NAS, antigo desktop,
Raspberry Pi 5) com IP residencial. O YouTube não bloqueia downloads de IPs
residenciais com a mesma agressividade que aplica em datacenters, então a
extração de mídia funciona "out of the box" sem cookies, PO Tokens ou proxy.

### Hardware mínimo

- 2 cores x86_64 ou ARM64
- 4 GB RAM
- 20 GB de disco
- Conexão de internet residencial estável
- Energia 24/7 (UPS recomendado em regiões com queda frequente)

Recomendados: mini-PCs Intel N100/N305, Raspberry Pi 5 8GB, NAS Synology/QNAP
com Container Manager, ou um desktop antigo dedicado.

### 1. Sistema base + Docker

Instale Debian 12, Ubuntu 24.04 LTS ou outro Linux moderno. Em seguida:

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
# logout/login pra ativar o grupo
```

### 2. Deploy

```bash
git clone https://github.com/Yefclub/Voxen.git ~/voxen
cd ~/voxen
cp .env.example .env
# edite .env conforme [Pré-requisitos comuns](#pré-requisitos-comuns)
mv docker-compose.override.yml docker-compose.override.dev.yml

docker compose up -d --build
```

### 3. Acesso externo

Em home-lab, o IP público costuma ser dinâmico e a porta 80/443 pode estar
bloqueada pelo provedor. Duas estratégias funcionam bem:

- **Cloudflare Tunnel (mais simples)**: instale `cloudflared` no host,
  conecte sua conta Cloudflare e exponha `localhost:3000` em um subdomínio
  seu. Sem porta aberta no roteador, sem IP fixo.
- **DDNS + port forwarding**: configure DuckDNS, no-ip ou Cloudflare DNS API
  com IP dinâmico; abra portas 80 e 443 do roteador apontando pro host;
  siga a seção [Servidor + nginx do host](#servidor--nginx-do-host) a partir
  do item 2 para HTTPS via Let's Encrypt.

### Cuidados

- Backup regular dos volumes Docker (`pgdata`, `redisdata`, `minio_data`) e
  do `.env` — preferencialmente para storage externo (NAS separado, S3 ou
  drive externo).
- Se o ISP bloquear porta 80 (caso comum no Brasil), opte por Cloudflare
  Tunnel — não há como contornar o bloqueio com DDNS sozinho.
- Energia: nobreak/UPS para evitar corrupção de Postgres durante queda.

---

## Servidor + nginx do host

> ⚠ **Aviso para VPS/cloud**: o YouTube aplica soft-block agressivo em IPs de
> datacenter desde 2025. Você provavelmente vai precisar rotear a extração de
> mídia pelo [Agente de proxy residencial](#agente-de-proxy-residencial) — que
> sai por um IP de casa — ou orientar usuários a usarem o upload manual quando o
> download for bloqueado. Detalhes em [Home-lab vs VPS](#home-lab-vs-vps).

Cenário comum em VPS Linux com nginx instalado nativamente, ou em servidor
físico próprio.

### 1. Clone e suba

```bash
git clone https://github.com/Yefclub/Voxen.git /opt/voxen
cd /opt/voxen
cp .env.example .env
# edite o .env conforme acima

# IMPORTANTE: em prod, não use o override de dev. Renomeie ou delete:
mv docker-compose.override.yml docker-compose.override.dev.yml

docker compose up -d --build
```

Aguarde os healthchecks ficarem verdes:

```bash
docker compose ps
# todos devem aparecer (healthy)
```

Smoke test direto na 3000 (interna):

```bash
curl http://localhost:3000/health
# {"ok":true,"service":"web"}
```

### 2. Configurar nginx + HTTPS

```bash
sudo apt install nginx certbot python3-certbot-nginx
sudo cp /opt/voxen/deploy/nginx/voxen.conf.example /etc/nginx/sites-available/voxen.conf
sudo nano /etc/nginx/sites-available/voxen.conf
# altere server_name → voxen.seudominio.com

sudo ln -s /etc/nginx/sites-available/voxen.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# Certificado Let's Encrypt
sudo certbot --nginx -d voxen.seudominio.com
# certbot vai editar o arquivo automaticamente preenchendo os blocos ssl_*
```

Renovação automática já vem configurada (`certbot.timer`). Verifique com:

```bash
sudo systemctl list-timers | grep certbot
```

### 3. Verificar

Acesse `https://voxen.seudominio.com`. O primeiro cadastro vira admin e cai no onboarding.

---

## Servidor + nginx em container

Mesma ideia, mas o nginx roda dentro do Docker. Útil se você quer só `docker compose up` e pronto.

### 1. Clone e prepare certificados

```bash
git clone https://github.com/Yefclub/Voxen.git /opt/voxen
cd /opt/voxen
cp .env.example .env  # edite
mv docker-compose.override.yml docker-compose.override.dev.yml

# Gerar certificados Let's Encrypt (modo standalone, antes do nginx subir)
sudo systemctl stop nginx 2>/dev/null || true

mkdir -p deploy/nginx/certs deploy/nginx/certbot-www
sudo docker run --rm \
  -v $PWD/deploy/nginx/certs:/etc/letsencrypt \
  -v $PWD/deploy/nginx/certbot-www:/var/www/certbot \
  -p 80:80 \
  certbot/certbot certonly --standalone \
    -d voxen.seudominio.com \
    --email seu@email.com --agree-tos --no-eff-email

# Linka como "voxen" pra config genérica funcionar
sudo ln -s /etc/letsencrypt/live/voxen.seudominio.com \
           deploy/nginx/certs/live/voxen
```

### 2. Suba com profile `nginx`

```bash
docker compose --profile nginx up -d --build
```

Voxen vai estar em `https://voxen.seudominio.com`.

### 3. Renovação dos certificados

Adicione um cron (executa 2× ao dia, renova se faltar < 30 dias):

```bash
sudo crontab -e
# adicione:
0 3,15 * * * cd /opt/voxen && docker run --rm \
  -v $PWD/deploy/nginx/certs:/etc/letsencrypt \
  -v $PWD/deploy/nginx/certbot-www:/var/www/certbot \
  certbot/certbot renew --quiet && \
  docker compose --profile nginx exec nginx nginx -s reload
```

---

## Proxmox CT

Voxen roda perfeitamente em um LXC do Proxmox (Debian/Ubuntu unprivileged). Recursos sugeridos:

- **CPU:** 2 cores
- **RAM:** 4 GB
- **Disco:** 20 GB
- **Template:** `debian-12-standard` ou `ubuntu-24.04-standard`
- **Features:** **nesting=1** (necessário pro Docker funcionar dentro do LXC)

### 1. Criar o container

No Proxmox web UI ou via CLI:

```bash
pct create 200 local:vztmpl/debian-12-standard_12.7-1_amd64.tar.zst \
  --hostname voxen \
  --cores 2 \
  --memory 4096 \
  --rootfs local-lvm:20 \
  --net0 name=eth0,bridge=vmbr0,ip=dhcp \
  --features nesting=1 \
  --unprivileged 1 \
  --start 1
```

### 2. Entrar e instalar Docker

```bash
pct enter 200

apt update && apt -y upgrade
apt -y install curl git nginx certbot python3-certbot-nginx

curl -fsSL https://get.docker.com | sh
```

### 3. Deploy

```bash
git clone https://github.com/Yefclub/Voxen.git /opt/voxen
cd /opt/voxen
cp .env.example .env  # edite com APP_BASE_URL=https://voxen.seudominio.com e secrets
mv docker-compose.override.yml docker-compose.override.dev.yml

docker compose up -d --build
```

### 4. Reverse proxy + HTTPS

Siga os passos da seção [Servidor + nginx do host](#servidor--nginx-do-host) a partir do item 2.

### Troubleshooting LXC

- **Docker não inicia**: confira `nesting=1` nas features do CT. Se for unprivileged, talvez precise habilitar `keyctl=1` também.
- **Storage não persiste**: cheque se o volume `storage_data` está no rootfs do CT e montado em `/data/storage` no serviço web.

---

## Easypanel App

Easypanel cuida automaticamente de HTTPS, domínio, backups e renovação. O
caminho recomendado é **um único App via Source → Docker image**, com Postgres,
Redis e um volume persistente do App montado em `/data/storage`. A
imagem combinada do Voxen executa o `web/API` integrado no mesmo App. A
captura de links precisa de um segundo App, `capture-worker` (ver
[Captura no Easypanel](#captura-no-easypanel)); sem ele a Voxen funciona e as
capturas terminam com `WORKER_UNAVAILABLE`.

### 1. Provisionar dependências

No mesmo projeto do Easypanel, crie:

- **Postgres**
- **Redis**

No App Voxen, adicione um volume persistente no path `/data/storage`. MinIO/S3
é opcional e só substitui esse volume quando `STORAGE_DRIVER=s3` estiver
configurado conscientemente.

### 2. Configurar App

Crie um serviço **App**. Para produção, prefira **Source → Docker image**:

```txt
Image: ghcr.io/yefclub/voxen:dev      # homologação/dev
Image: ghcr.io/yefclub/voxen:latest   # main/release estável
Port: 3000
Health check path: /health
```

Ao publicar uma release estável, a automação despacha o workflow `Easypanel
Image` para a tag `vX.Y.Z` e atualiza também `latest`. Em `dev`, a imagem é
publicada somente depois que o PR automático de versão passa pelo CI e é
mesclado; assim a tag `dev` acompanha o código versionado sem publicar commits
intermediários. A execução manual do mesmo workflow continua disponível. A
imagem já contém o `web/API`.

Por que essa é a opção recomendada: no Source **GitHub repository**, o Easypanel
constrói a imagem no servidor e, conforme a
[documentação do App Service](https://easypanel.io/docs/services/app), as
variáveis de `Environment` ficam disponíveis em build-time e run-time. Na
prática, secrets podem aparecer como `--build-arg` nos logs de build do
Easypanel. No Source **Docker image**, o Easypanel só baixa a imagem já
construída; os secrets entram apenas como env de runtime.

Se quiser usar GitHub/Dockerfile em ambiente de teste:

1. **Source:** GitHub → `Yefclub/Voxen`
2. **Branch:** `dev` (ou `main` para release estável)
3. **Build path:** `/`
4. **Dockerfile:** `Dockerfile`
5. **Porta:** `3000`
6. **Health check path:** `/health`

Trate logs de build desse modo como sensíveis. Não cole logs públicos sem
redigir `BETTER_AUTH_SECRET`, `MASTER_KEY`, `DATABASE_URL`, `REDIS_URL` e
`S3_*`.

Em home-lab, este App mais o App opcional `capture-worker` reúnem toda a
aplicação Voxen. O mesmo vale para VPS ou datacenter: não há agente ou túnel
separado.

### 3. Variáveis de ambiente

Easypanel UI → Voxen App → Environment. **NÃO usar defaults de dev**.
No modo Docker image, esses valores não participam do build:

```env
APP_BASE_URL=https://voxen.seudominio.com
# Opcional: se houver domínio temporário + domínio final, separe por vírgula.
BETTER_AUTH_TRUSTED_ORIGINS=
NODE_ENV=production
BETTER_AUTH_SECRET=<openssl rand -base64 32>
MASTER_KEY=<openssl rand -base64 32>

DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DB
REDIS_URL=redis://:PASSWORD@HOST:6379/0

STORAGE_DRIVER=local
STORAGE_LOCAL_PATH=/data/storage
```

Para o modo S3 opcional, use o host interno que o Easypanel mostra para o serviço MinIO; no projeto
`taskivus`, por exemplo, normalmente fica parecido com
`http://taskivus-minio:9000`.

Se o MinIO/S3 estiver atrás de um domínio ou proxy, use a URL pública/proxy
com esquema e sem forçar `:9000`, por exemplo `https://s3.seudominio.com` ou
`http://s3.seudominio.com`. O startup infere a porta pela URL: `http` usa `80`,
`https` usa `443` e endpoints internos com porta explícita continuam usando a
porta informada. Esse domínio/proxy precisa aceitar a API S3 completa
(`HEAD Bucket` e `PUT Object`); se ele só servir a console ou bloquear métodos,
use o endpoint interno do MinIO no App.

`MASTER_KEY` é a chave AES-256-GCM que cifra secrets salvos no banco. **Faça
backup desse valor** junto com Postgres e o storage selecionado; sem ele, API keys e settings
cifrados ficam ilegíveis.

`APP_BASE_URL` deve ser exatamente a origem pública usada no navegador
(`https://domínio`, sem barra final). Se o deploy aceitar mais de um domínio,
inclua os alternativos em `BETTER_AUTH_TRUSTED_ORIGINS`; caso contrário o
Better Auth rejeita signup/login com `Invalid origin`.

### 4. Domínio

Easypanel UI → Domains. Adicione `voxen.seudominio.com` apontando para a porta
`3000` do App. HTTPS automático via Let's Encrypt.

### 5. Deploy

Easypanel UI → Deploy. Acompanhe os logs.

No startup, a imagem roda `prisma generate`, `prisma migrate deploy` e sobe o
`web/API` no mesmo container. Antes disso
ela valida Postgres, Redis e o driver de storage selecionado, incluindo uma
escrita e leitura de diagnóstico.

Validação pós-deploy:

```bash
curl https://voxen.seudominio.com/health
curl https://voxen.seudominio.com/health/deep
```

`/health/deep` precisa retornar `ok: true`; ele valida Postgres, Redis e storage.

### Captura no Easypanel

1. Crie um segundo App `capture-worker` com **Source → GitHub**, Dockerfile
   `apps/capture-worker/Dockerfile` e build path `/`. Ele não precisa de
   secrets em build-time.
2. Não adicione domínio nem porta pública a ele.
3. No Environment dele, defina só `CAPTURE_WORKER_TOKEN`.
4. No App Voxen, adicione o mesmo `CAPTURE_WORKER_TOKEN` e
   `CAPTURE_WORKER_URL=http://<projeto>_capture-worker:8080` (o hostname
   interno que o Easypanel mostra para o App) e faça redeploy.
5. Defina limite de memória (2 GB) no App do worker. O Easypanel (como o
   Openship) não aplica o filesystem somente leitura, a remoção de
   capabilities nem o `no-new-privileges` do serviço do Compose; lá o worker
   ainda roda como usuário sem privilégios, numa imagem sem binários
   setuid/setgid e sem outro segredo além do token, mas o hardening completo
   do container exige Docker Compose.

### 6. Backups

Configure backups de:

- Postgres
- volume local `/data/storage` (ou o bucket S3 selecionado)
- Valor do env `MASTER_KEY`

---

## Easypanel Compose (alternativo)

O Compose atual também funciona e, por padrão, sobe Postgres, Redis, o volume
local e o `web/API`. No Easypanel, porém, prefira
**Easypanel App**: o painel gerencia melhor porta, domínio, logs e serviços
separados.

Se usar Compose mesmo assim:

1. Crie um serviço **Compose**.
2. Use o repo `Yefclub/Voxen`, branch `dev` ou `main`.
3. Use `docker-compose.yml` e não use `docker-compose.override.yml`.
4. Defina no Environment os mesmos valores de `.env.example`, principalmente
   `MASTER_KEY`, `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `STORAGE_DRIVER` e
   `STORAGE_LOCAL_PATH`.

### Troubleshooting do profile S3/MinIO opcional

| Sintoma                                              | Causa provável                                                                              | Fix                                                                                                   |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `SignatureDoesNotMatch`                              | Secret errado ou clock skew                                                                 | Recopie a secret; sincronize NTP                                                                      |
| `NoSuchBucket`                                       | Bucket não criado                                                                           | Crie na console MinIO                                                                                 |
| `403 Forbidden`                                      | Access key sem policy                                                                       | Default policy ou attach `readwrite`                                                                  |
| `Connection refused`                                 | Endpoint errado                                                                             | No App use URL interna do Easypanel; no Compose use `http://minio:9000`                               |
| Startup preso em `S3 ainda indisponível`             | Porta do endpoint S3 errada ou domínio sem proxy para S3                                    | Para domínio/proxy use `https://s3.seudominio.com`; para MinIO interno use `http://host-interno:9000` |
| Startup falha em `S3 bucket ... sem escrita`         | Bucket não existe, endpoint não aceita API S3 ou access key sem escrita                     | Crie o bucket, revise credenciais/policy ou troque para o endpoint interno do MinIO                   |
| Upload de avatar retorna 502                         | Falha de escrita no bucket                                                                  | Use `/health/deep` e logs do App; o bucket precisa aceitar `PUT Object`                               |
| `/api/auth/*` com `Invalid origin`                   | `APP_BASE_URL` não bate com o domínio acessado                                              | Ajuste `APP_BASE_URL` ou adicione a origem em `BETTER_AUTH_TRUSTED_ORIGINS`                           |
| `/api/jobs/events/me` com `ERR_HTTP2_PROTOCOL_ERROR` | Deploy antigo emitindo headers SSE incompatíveis com HTTP/2 ou proxy fechando stream ocioso | Use versão com SSE HTTP/2-safe; ela não envia `Connection`/`Transfer-Encoding` e usa heartbeat curto  |
| `MalformedXML`                                       | Falta `S3_FORCE_PATH_STYLE=true`                                                            | Sempre `true` pra MinIO                                                                               |
| Redis avisa `Memory overcommit must be enabled`      | Kernel com `vm.overcommit_memory=0`                                                         | No host: `sudo sysctl -w vm.overcommit_memory=1` e persista em `/etc/sysctl.conf`                     |

### Variantes

Se preferir hospedar MinIO fora do Easypanel ou usar AWS S3 real, o setup é idêntico — só troca o endpoint:

```env
# AWS S3 real
S3_ENDPOINT=https://s3.amazonaws.com   # ou region-specific
S3_REGION=us-east-1
S3_FORCE_PATH_STYLE=false   # AWS NÃO precisa path-style
```

Veja [`.env.example`](../.env.example) seção S3 pra todas as variáveis suportadas.

---

## Atualização

```bash
cd /opt/voxen
git pull origin main
docker compose pull
docker compose up -d --build

# Verificar migrations aplicadas
docker compose logs web | grep -i migration
```

A imagem `web` roda `prisma migrate deploy` no entrypoint — migrations são aplicadas automaticamente no boot.

---

## Backups

Execute o backup consistente fornecido pelo projeto:

```bash
cd /opt/voxen
make backup
```

O alvo `make backup` seleciona automaticamente o volume local ou o volume
MinIO ativo do Compose pela configuração e pelo container em execução — a mera
existência de um volume MinIO antigo nunca conta como backup. Para um endpoint
interno com alias diferente de `minio`, defina
`VOXEN_S3_BACKUP_MODE=compose-minio`; para S3 externo ele falha de propósito,
mesmo se houver um volume residual: configure snapshots, versionamento ou backup
no provedor e verifique a restauração separadamente.
Durante o backup local, o web é pausado e somente os serviços que já
estavam ativos são retomados. Artefatos finais só são publicados depois que
`pg_dump`, master key e storage terminam com sucesso.
`make restore-storage BACKUP=... RESTORE_CONFIRM=restore` restaura somente o
storage e é destrutivo. Rode via cron diário. **A master key é o mais crítico**
— sem ela, os secrets cifrados viram lixo.

---

## Monitoramento

Endpoints de health:

| Endpoint           | Service        | Propósito                                                       | Resposta                              |
| ------------------ | -------------- | --------------------------------------------------------------- | ------------------------------------- |
| `GET /health`      | web (3000)     | **Liveness** — proxy/reverse-proxy. Sempre 200 se processo vivo | `{"ok":true,"service":"web"}`         |
| `GET /health/deep` | web/API (3000) | **Readiness** — checa DB + Redis + storage                      | 200 com checks ou 503 se algum falhar |

Exemplo de resposta do `/health/deep` (web):

```json
{
  "ok": true,
  "checks": {
    "postgres": { "ok": true, "latencyMs": 4 },
    "redis": { "ok": true, "latencyMs": 1 },
    "storage": { "ok": true, "driver": "local", "latencyMs": 8 }
  }
}
```

Quando algum check falhar, o endpoint retorna **HTTP 503** com `ok: false`
e o erro no check correspondente — perfeito pra alerta automático.

**Uptime Kuma / Healthchecks.io:**

- Liveness simples → `https://voxen.seudominio.com/health`
- Status real → `https://voxen.seudominio.com/health/deep` com check de HTTP 200

Outras ferramentas:

- `docker compose ps` — status dos containers
- `docker compose logs -f web` — logs ao vivo

### Logs estruturados e coleta de incidentes

O web emite eventos JSON de uma linha com `service`, `event`, `level`,
`timestamp` e, quando aplicável, `request_id`, `job_id` e `error_code`. O web
também devolve `x-request-id` em cada resposta. Payloads, mensagens externas,
cookies, tokens e secrets não entram nesses eventos.

O coletor ignora linhas legadas ou prefixos do Docker/Easypanel e aceita filtros
combináveis:

```bash
docker compose logs --since 2h web 2>&1 \
  | node scripts/collect-voxen-logs.mjs --level error

docker service logs yefclub_voxen-app --since 2h 2>&1 \
  | node scripts/collect-voxen-logs.mjs --job JOB_ID

node scripts/collect-voxen-logs.mjs --file easypanel.log \
  --error-code RESEARCH_SEARCH_USAGE_MISSING
```

Também é possível filtrar por `--service`, `--event`, `--request` e `--since`.
O resumo final informa quantos eventos foram reconhecidos, quantos passaram nos
filtros e a distribuição por severidade e código de erro.

---

## Reset de senha

Voxen **não tem SMTP nem reset por email** — decisão de design pra evitar complexidade desnecessária em deploys self-hosted single-tenant. Quando um user esquece a senha, você (owner do deploy) reseta via SSH no servidor.

### Comando

Recomendado (passa senha via env var, não vaza no `ps`/shell history):

```bash
cd /opt/voxen
make reset-password EMAIL=user@exemplo.com PASSWORD='novaSenhaForte12chars'
```

Alternativa direta:

```bash
# Via env var (seguro)
docker compose exec -e VOXEN_NEW_PASSWORD='novaSenhaForte12chars' web \
  bun apps/web/src/scripts/reset-password.ts user@exemplo.com

# Via arg (senha exposta em ps/.bash_history — só pra debug rápido)
docker compose exec web bun apps/web/src/scripts/reset-password.ts \
  user@exemplo.com 'novaSenhaForte12chars'
```

### O que o script faz

1. Localiza o `User` pelo email (case-insensitive)
2. Localiza a `Account` com `providerId='credential'` (email/senha)
3. Gera hash da senha com **scrypt** (mesmo algoritmo do `/sign-up` — better-auth)
4. Atualiza `Account.password`
5. **Revoga TODAS as sessões ativas** do user (segurança — qualquer sessão aberta cai)

### Regras

- Senha mínima: **12 caracteres** (mesmo limite do `/conta` UI)
- Email é normalizado pra lowercase
- Sem confirmação interativa (intencional — owner sabe o que tá fazendo via SSH)
- Sem rate limit (intencional — script local, owner controla quem roda)

### Quando falha

| Erro                              | Causa                                   | Fix                                                                                             |
| --------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `nenhum user com email "X"`       | email errado ou user nunca cadastrou    | Listar users: `docker compose exec postgres psql -U voxen voxen -c 'SELECT email FROM "User";'` |
| `user não tem credential account` | user só tem login social/OAuth (futuro) | OAuth login não tem senha pra resetar                                                           |
| `senha mínima de 12 caracteres`   | senha curta                             | Use 12+ chars                                                                                   |

### Por que não via UI/email?

Self-hosted single-tenant não justifica overhead de fluxo email→link→form. Owner tem SSH no servidor. Reset via email implicaria SMTP configurado, domínio com SPF/DKIM, deliverability — tudo isso pra resolver algo que `make reset-password` resolve em 1 comando.

---

## Home-lab vs VPS

### Por que home-lab é a recomendação

YouTube e plataformas similares aplicam bloqueio agressivo em IPs de
datacenter (provedores como Hostinger, DigitalOcean, AWS, Hetzner etc.) desde 2025. Mesmo com cookies, PO Tokens e player clients alternativos, esses
bypasses são frágeis e podem causar banimento de contas Google usadas como
fonte de cookies.

Em home-lab, o IP é residencial, fornecido pelo seu ISP doméstico, e o
YouTube trata-o como usuário humano comum. Resultado prático: downloads
funcionam direto, sem necessidade de configurações extras de mitigação.

### O que muda na operação

| Aspecto                    | Home-lab                               | VPS                        |
| -------------------------- | -------------------------------------- | -------------------------- |
| Download direto do YouTube | Funciona                               | Frequentemente bloqueado   |
| Custo mensal               | Eletricidade (~R$5-15)                 | R$25-100+                  |
| Uptime                     | Dependente da rede/energia da casa     | Geralmente 99,9%+          |
| Soberania dos dados        | Em casa                                | Em servidor de terceiros   |
| IP fixo / portas 80-443    | Geralmente não — use Cloudflare Tunnel | Sim, padrão                |
| Hardware                   | Você compra/reaproveita                | Provisionado pelo provedor |

### Captura de mídia

A captura voltou na spec 220 como extensão da Voxen, no container
`capture-worker`, sem cookies e sem proxy residencial. Em VPS, plataformas
como YouTube e Instagram bloqueiam o IP de datacenter com mais frequência;
nesse caso a captura termina com `IP_BLOCKED` ou `LOGIN_REQUIRED` e sugere
enviar o arquivo.

### Decisão arquitetural

Voxen é self-hosted single-tenant focado em construir uma base de
conhecimento pessoal/de pequenos times. O modelo casa naturalmente com
home-lab: 1-10 usuários, hardware modesto, dados em casa. VPS continua
suportada para quem precisa de uptime ou não tem hardware doméstico, com a
ressalva acima.

---

## Agente de proxy residencial (removido)

> Nota (spec 215, issue #894): o serviço dedicado de proxy/túnel
> (`apps/proxy-agent`, imagem `ghcr.io/yefclub/voxen-proxy-agent`, servidor
> chisel embutido e rotas `/api/admin/proxy-agent*`) foi removido do Voxen.
> A captura de links voltou na spec 220 pelo `capture-worker`, sem proxy
> residencial nem túnel.

## Troubleshooting

| Sintoma                              | Causa                                 | Fix                                                                                                                  |
| ------------------------------------ | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `EADDRINUSE :3000`                   | Porta já ocupada                      | Mude a porta exposta no compose ou pare o processo conflitante                                                       |
| 502 do nginx                         | Web container ainda iniciando         | `docker compose logs web` — esperar healthcheck passar                                                               |
| Setup incompleto                     | Admin não fez onboarding              | Login como admin → `/onboarding` e conclua idioma/fuso                                                               |
| Job fica eternamente RUNNING         | Migration pendente ou lease vencido   | Confirme `prisma migrate deploy`; leases vencidos voltam à fila automaticamente ou viram FAILED após 3 tentativas    |
| SSE corta a cada 60s                 | nginx com `proxy_buffering on`        | Garanta `proxy_buffering off` no location (já vem no `voxen.conf.example`)                                           |
| `MASTER_KEY não definido`            | Environment sem master key            | Gere com `openssl rand -base64 32` e salve no `.env`/Environment                                                     |
| `NoSuchBucket` no `/health/deep`     | Bucket MinIO não criado               | `make minio-init` ou crie `voxen-transcripts` na console                                                             |
| "YouTube bloqueou o download" em VPS | IP de datacenter marcado pelo YouTube | Veja [Home-lab vs VPS](#home-lab-vs-vps). Opções: migrar pra home-lab ou importar conteúdo já preparado via HTTP/MCP |

Pra debug profundo, leia [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) e [`docs/SECURITY.md`](SECURITY.md).

## Diagnosing capture latency

Each web process runs at most two captures concurrently. The database lease
protects each job across replicas. During the first two minutes after startup,
captures with an unavailable text provider DNS lookup wait for a configured
host to resolve before fetching the source. This leaves the rest of the web
service available. A transient capture failure allows one automatic retry after
at least 30 seconds. Existing user chains are preserved.

Processing from the first claim to the start of publication is limited to
60 minutes across automatic retries, including backoff and lease recovery.
After extraction identifies a single-section source without audio or video,
the same clock is limited to five minutes. Initial queue time is excluded.
Manual retry starts a new clock. To recover missing image descriptions, use
the existing Reprocess action on a document with a source link.

The structured generation budget is 60 seconds per text model, 120 seconds
across fallbacks, and 20/40 seconds respectively for image descriptions.
Schema retries share the model deadline. These limits apply per structured
request. Downloads, speech transcription, long-source sections, and automatic
organization are separate operations. Assistant streams allow 60 seconds per step.

Use the web log event `ai-attempt-finished` to compare provider, model, role,
operation, duration_ms, outcome, category and http_status when available.
Group by request_id for a model chain and by job_id for a capture. Chain
positions and validation attempts start at one, audio chunk indices at zero.
Assistant timing covers the stream including tool execution. The diagnostics
exclude prompts, source and response content, and provider keys.
`capture-waiting-for-dns` indicates an early startup DNS failure. Check resolver
availability and the host network if this persists across restarts.
