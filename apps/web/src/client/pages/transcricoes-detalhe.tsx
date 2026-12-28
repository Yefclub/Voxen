import { useReducedMotion } from 'motion/react';
import { useMediaQuery } from '../lib/use-media-query';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { CaptureWarnings } from '../components/capture/capture-warnings';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Archive,
  Calendar,
  Clock,
  ExternalLink,
  FileText,
  MoreHorizontal,
  Folder,
  Globe,
  Languages,
  RotateCcw,
  RotateCw,
  Tags,
  Trash2,
} from '@/components/ui/icons';
import { toast } from '@/lib/toast';
import { Button } from '../components/ui/button';
import { Disclosure } from '../components/ui/disclosure';
import { libraryReturnTo, readerAnchor, useReaderState } from '../lib/reader-navigation';
import { Badge } from '../components/ui/badge';
import { FetchError } from '../components/ui/fetch-error';
import { Skeleton } from '../components/ui/skeleton';
import { useFetch } from '../lib/hooks';
import { apiPost, ApiError } from '../lib/api';
import { formatDateTime, formatDuration, formatUsd } from '../lib/format';
import { PageShell } from '../components/ui/page-shell';
import { useUpdateRecentDocuments } from '../components/layout/recent-documents';
import { TranscriptViewer } from '../components/ui/transcript-viewer';
import { Markdown } from '../components/ui/markdown';
import { ConfirmDialog } from '../components/ui/confirm-dialog';
import { UploadMediaViewer } from '../components/ui/media-viewer';
import { resolveTranscriptPreviewSrc } from '../lib/preview-src';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { useI18n, type TranslateFn } from '../lib/i18n';
import { stripMarkdownFrontmatter, transcriptRenderMode } from '../lib/transcript-render';
import {
  LinkedNotesCard,
  type LinkedNote,
  type LinkedNoteAnchorDraft,
  type LinkedNotesResponse,
} from '../components/library/linked-notes-card';
import {
  TranscriptFlowBlock,
  TranscriptSummaryBlock,
} from '../components/library/transcript-derived-content';
import { isExternalSourceUrl, sourceDisplayLine } from '../lib/source-url';
import { TranscriptCorrectionsCard } from '../components/library/transcript-corrections-card';
import { TranscriptKnowledgeGraph } from '../components/library/transcript-knowledge-graph';
import { TranscriptResearch } from '../components/library/transcript-research';
import { TranscriptOrganization } from '../components/library/transcript-organization';
import { TranscriptInterestFeedback } from '../components/library/transcript-interest-feedback';
import { CaptureJobCard } from '../components/capture/capture-job-card';
import { captureErrorText } from '../components/capture/capture-notice';
import { reprocessDocument, type CaptureJob } from '../lib/capture-api';

interface TranscriptDetail {
  id: string;
  folderId: string | null;
  folder: { id: string; name: string; parentId: string | null } | null;
  tags: { id: string; name: string; slug: string }[];
  status: 'ACTIVE' | 'ARCHIVED' | 'TRASH';
  source: 'YOUTUBE' | 'INSTAGRAM' | 'TIKTOK' | 'X' | 'WEB' | 'UPLOAD';
  url: string;
  title: string;
  channel: string | null;
  author: string | null;
  durationSec: number;
  publishedAt: string | null;
  thumbnailUrl: string | null;
  originalObjectKey: string | null;
  originalFilename: string | null;
  originalMimeType: string | null;
  previewObjectKey: string | null;
  previewMimeType: string | null;
  language: string;
  transcriptionMethod: 'API' | 'SUBTITLES' | 'SCRAPE' | 'VISION' | 'DOCUMENT' | 'X_SEARCH';
  model: string | null;
  costUsd: string | null;
  // Soma de costUsd da transcrição + custos de resumos/regenerações.
  // Backend calcula a partir de CostEvent.meta.transcript_id.
  totalCostUsd: string | null;
  mdPath: string;
  plainText: string;
  summaryMd: string | null;
  flowchartMd: string | null;
  frontmatter: unknown;
  sourceChecksum: string | null;
  sourceVersion: number;
  sourceCollectedAt: string | null;
  sourceMetadata: unknown;
  sourceRefreshStatus: 'CURRENT' | 'CHECKING' | 'FAILED';
  sourceRefreshError: string | null;
  correctionRevision: number;
  correctedChecksum: string | null;
  correctionSourceVersion: number | null;
  correctionSourceChecksum: string | null;
  correctionState: 'ACTIVE' | 'STALE';
  correctionStaleReason: string | null;
  sourceVersions: Array<{
    version: number;
    checksum: string;
    collectedAt: string;
    metadata: unknown;
  }>;
  archivedAt: string | null;
  trashedAt: string | null;
  createdAt: string;
}

interface ResponseBody {
  transcript: TranscriptDetail;
  markdown: string;
  canonicalMarkdown: string | null;
}

interface LibraryFolder {
  id: string;
  parentId: string | null;
  name: string;
  _count?: { transcripts: number; children: number };
}

interface FoldersResponse {
  folders: LibraryFolder[];
}

export function TranscricaoDetalhePage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();
  // Recent links switch documents without leaving the route. Never carry a
  // previous document's fetch result, 404 or annotation draft into its neighbor.
  return <DocumentReader key={id} id={id} />;
}

function DocumentReader({ id }: { id: string | undefined }): React.ReactElement {
  const navigate = useNavigate();
  const location = useLocation();
  const readerState = useReaderState();
  const libraryPath = libraryReturnTo(readerState?.libraryReturnTo);
  const wideTools = useMediaQuery('(min-width: 1280px)');
  const reducedMotion = useReducedMotion();
  const [toolsOpen, setToolsOpen] = useState(false);
  const { locale, t: translate } = useI18n();
  const updateRecent = useUpdateRecentDocuments();
  const { data, loading, error, errorStatus, refresh } = useFetch<ResponseBody>(
    id ? `/api/transcripts/${id}?includeTrash=1` : null,
  );
  const {
    data: linkedNotesData,
    loading: linkedNotesLoading,
    refresh: refreshLinkedNotes,
  } = useFetch<LinkedNotesResponse>(
    id && data?.transcript.status !== 'TRASH' ? `/api/transcripts/${id}/notes` : null,
  );
  const { data: foldersData, refresh: refreshFolders } =
    useFetch<FoldersResponse>('/api/library/folders');
  const [organizing, setOrganizing] = useState(false);
  const [lifecycleLoading, setLifecycleLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [creatingLinkedNote, setCreatingLinkedNote] = useState(false);
  const [linkedNoteTitle, setLinkedNoteTitle] = useState('');
  const [linkedNoteContent, setLinkedNoteContent] = useState('');
  const [linkedNoteAnchor, setLinkedNoteAnchor] = useState<LinkedNoteAnchorDraft | null>(null);
  const [linkedNotesOpen, setLinkedNotesOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmReprocess, setConfirmReprocess] = useState(false);
  const [reprocessing, setReprocessing] = useState(false);
  const [reprocessJob, setReprocessJob] = useState<CaptureJob | null>(null);
  const reprocessStatus = reprocessJob?.status;

  const documentReady = !loading && !error && data?.transcript.id === id;
  useEffect(() => {
    if (!id || loading || data?.transcript.id !== id) return;
    updateRecent?.({
      id,
      title: data.transcript.status === 'ACTIVE' ? data.transcript.title : null,
    });
  }, [data, id, loading, updateRecent]);

  useEffect(() => {
    if (id && errorStatus === 404) updateRecent?.({ id, title: null });
  }, [errorStatus, id, updateRecent]);

  useEffect(() => {
    if (!documentReady) return;
    if (location.hash !== '#document-content' && location.hash !== '#document-connections') return;
    const target = document.getElementById(location.hash.slice(1));
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'start' });
  }, [location.hash, location.key, documentReady]);

  useEffect(() => {
    setReprocessJob(null);
  }, [id]);

  useEffect(() => {
    if (reprocessStatus !== 'DONE' && reprocessStatus !== 'COMPLETED_WITH_WARNINGS') return;
    toast.success(translate('capture.reprocessDone'));
    refresh();
  }, [reprocessStatus, refresh, translate]);

  async function reprocess(): Promise<void> {
    if (!id) return;
    setReprocessing(true);
    try {
      const result = await reprocessDocument(id);
      if (result.kind === 'job') {
        setReprocessJob(result.job);
        setConfirmReprocess(false);
        return;
      }
      const code = result.kind === 'error' ? (result.error?.code ?? 'UNKNOWN') : 'UNKNOWN';
      const message = captureErrorText(
        translate,
        code,
        result.kind === 'error' ? (result.error?.message ?? result.message) : null,
      );
      setConfirmReprocess(false);
      if (code === 'AI_NOT_CONFIGURED') {
        toast.error(message, {
          action: { label: translate('capture.configure'), onClick: () => navigate('/conta/ia') },
        });
      } else {
        toast.error(message);
      }
    } finally {
      setReprocessing(false);
    }
  }

  useEffect(() => {
    setLinkedNotesOpen(false);
  }, [id]);

  async function moveToFolder(folderId: string | null): Promise<void> {
    if (!id) return;
    setOrganizing(true);
    try {
      const res = await fetch(`/api/transcripts/${id}/organization`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folderId }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(body.error ?? translate('library.folderError'));
        return;
      }
      toast.success(translate('library.folderSaved'));
      refresh();
    } catch (e) {
      toast.error(translate('library.folderError'), {
        description: e instanceof Error ? e.message : undefined,
      });
    } finally {
      setOrganizing(false);
    }
  }

  async function createFolder(name: string): Promise<boolean> {
    setOrganizing(true);
    try {
      const res = await fetch('/api/library/folders', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        folder?: { id: string };
      };
      if (!res.ok || !body.folder) {
        toast.error(body.error ?? translate('library.folderError'));
        setOrganizing(false);
        return false;
      }
      await refreshFolders();
      await moveToFolder(body.folder.id);
      return true;
    } catch (e) {
      toast.error(translate('library.folderError'), {
        description: e instanceof Error ? e.message : undefined,
      });
      setOrganizing(false);
      return false;
    }
  }

  async function updateLifecycle(status: TranscriptDetail['status']): Promise<void> {
    if (!id) return;
    setLifecycleLoading(true);
    try {
      const res = await fetch(`/api/transcripts/${id}/lifecycle`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(body.error ?? translate('library.lifecycleError'));
        return;
      }
      if (status !== 'ACTIVE') updateRecent?.({ id, title: null });
      if (status === 'TRASH') {
        toast.success(translate('library.movedToTrash'));
        navigate(libraryPath);
        return;
      }
      toast.success(
        status === 'ARCHIVED' ? translate('library.archived') : translate('library.restored'),
      );
      refresh();
    } catch (e) {
      toast.error(translate('library.lifecycleError'), {
        description: e instanceof Error ? e.message : undefined,
      });
    } finally {
      setLifecycleLoading(false);
    }
  }

  async function hardDelete(): Promise<void> {
    if (!id) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/transcripts/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(body.error ?? translate('library.deleteError'));
        return;
      }
      updateRecent?.({ id, title: null });
      toast.success(translate('library.deleted'));
      navigate('/transcricoes?status=trash');
    } catch (e) {
      toast.error(translate('library.deleteError'), {
        description: e instanceof Error ? e.message : undefined,
      });
    } finally {
      setDeleting(false);
    }
  }

  async function createLinkedNote(transcript: TranscriptDetail): Promise<void> {
    const title = linkedNoteTitle.trim();
    if (!title) {
      toast.error(translate('library.linkedNoteError'));
      return;
    }
    setCreatingLinkedNote(true);
    try {
      await apiPost<{ note: LinkedNote }>(`/api/transcripts/${transcript.id}/notes`, {
        title,
        content: linkedNoteContent,
        anchors: linkedNoteAnchor
          ? [
              {
                transcriptId: transcript.id,
                ...linkedNoteAnchor,
                sourceVersion: transcript.sourceVersion,
                sourceChecksum: transcript.sourceChecksum,
              },
            ]
          : [],
      });
      setLinkedNoteTitle('');
      setLinkedNoteContent('');
      setLinkedNoteAnchor(null);
      refreshLinkedNotes();
      toast.success(translate('library.linkedNoteCreated'));
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : translate('library.linkedNoteError'), {
        description: e instanceof Error && !(e instanceof ApiError) ? e.message : undefined,
      });
    } finally {
      setCreatingLinkedNote(false);
    }
  }

  if (!loading && error) {
    return (
      <PageShell width="wide">
        <FetchError message={error} onRetry={refresh} />
      </PageShell>
    );
  }

  if (loading || !data) {
    return (
      <PageShell width="wide">
        <Skeleton className="h-7 w-32 mb-8" />
        <Skeleton className="h-12 w-3/4 mb-3" />
        <Skeleton className="h-5 w-1/3 mb-10" />
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-8">
          <div className="space-y-3">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-5 w-full" />
            ))}
          </div>
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </PageShell>
    );
  }

  const t = data.transcript;
  const created = new Date(t.createdAt);
  const published = t.publishedAt ? new Date(t.publishedAt) : null;
  const isVisualTranscript = t.transcriptionMethod === 'VISION';
  const isDocumentTranscript = t.transcriptionMethod === 'DOCUMENT';
  const canUseContextualActions = t.status !== 'TRASH';
  const canReprocess = t.status !== 'TRASH' && t.source !== 'UPLOAD' && isExternalSourceUrl(t.url);
  const reprocessActive = reprocessJob?.status === 'QUEUED' || reprocessJob?.status === 'RUNNING';
  const contentMarkdown = stripMarkdownFrontmatter(data.markdown);
  const renderMode = transcriptRenderMode({
    source: t.source,
    transcriptionMethod: t.transcriptionMethod,
    markdown: data.markdown,
  });
  const contentHeading = isDocumentTranscript
    ? translate('library.documentAnalysis')
    : isVisualTranscript
      ? translate('library.analysis')
      : t.transcriptionMethod === 'X_SEARCH'
        ? translate('library.postAnalysis')
        : translate('library.content');
  const previewSrc = resolveTranscriptPreviewSrc(t.id, t.thumbnailUrl);

  const completionWarnings: unknown[] = Array.isArray(readerState?.capture?.warnings)
    ? readerState.capture.warnings
    : [];
  const documentTools = (
    <div className="flex min-w-0 flex-col gap-6">
      {((wideTools && (t.previewObjectKey || t.thumbnailUrl)) || t.originalObjectKey) && (
        <section className="border-b border-[var(--color-app-border)] pb-5">
          {t.originalObjectKey && t.originalMimeType ? (
            <UploadMediaViewer
              transcriptId={t.id}
              mimeType={t.originalMimeType}
              previewSrc={previewSrc}
              title={t.title}
            />
          ) : (
            <img
              src={previewSrc}
              alt=""
              className="aspect-video w-full rounded-xl object-cover"
              loading="lazy"
            />
          )}
        </section>
      )}

      {canUseContextualActions && (
        <LinkedNotesCard
          notes={linkedNotesData?.notes ?? []}
          loading={linkedNotesLoading}
          title={linkedNoteTitle}
          content={linkedNoteContent}
          anchor={linkedNoteAnchor}
          creating={creatingLinkedNote}
          composerOpen={linkedNotesOpen}
          locale={locale}
          onTitleChange={setLinkedNoteTitle}
          onContentChange={setLinkedNoteContent}
          onAnchorChange={setLinkedNoteAnchor}
          onComposerOpenChange={setLinkedNotesOpen}
          onOpenAnchor={() => setToolsOpen(false)}
          onCreate={() => void createLinkedNote(t)}
          t={translate}
        />
      )}

      <section className="border-b border-[var(--color-app-border)] pb-5">
        <div className="space-y-4">
          <LibraryFolderControl
            folders={foldersData?.folders ?? []}
            folderId={t.folderId}
            organizing={organizing}
            onMove={moveToFolder}
            onCreate={createFolder}
            t={translate}
          />
          {t.tags.length > 0 && <TagsControl tags={t.tags} translate={translate} />}
        </div>
      </section>
      <div>
        <Disclosure title={translate('design.metadata')}>
          <div className="space-y-3">
            {t.source !== 'WEB' && (
              <MetaRow
                Icon={FileText}
                label={translate('library.captureMethod')}
                value={
                  isDocumentTranscript
                    ? translate('library.method.document')
                    : isVisualTranscript
                      ? translate('library.method.visualAnalysis')
                      : t.transcriptionMethod === 'SUBTITLES'
                        ? translate('library.method.officialSubtitles')
                        : t.transcriptionMethod === 'X_SEARCH'
                          ? translate('library.postAnalysis')
                          : translate('library.method.aiTranscript')
                }
              />
            )}
            {/* Duração só faz sentido pra vídeos */}
            {t.source !== 'WEB' && !isVisualTranscript && !isDocumentTranscript && (
              <MetaRow
                Icon={Clock}
                label={translate('library.duration')}
                value={formatDuration(t.durationSec)}
              />
            )}
            {t.channel && t.source === 'WEB' && (
              <MetaRow Icon={Globe} label={translate('library.site')} value={t.channel} />
            )}
            <MetaRow
              Icon={Languages}
              label={translate('library.language')}
              value={t.language.toUpperCase()}
            />
            <MetaRow
              Icon={Calendar}
              label={translate('library.added')}
              value={formatDateTime(created, locale)}
            />
            {published && (
              <MetaRow
                Icon={Calendar}
                label={translate('library.published')}
                value={formatDateTime(published, locale)}
              />
            )}
            {t.model && (
              <MetaRow Icon={FileText} label={translate('library.model')} value={t.model} mono />
            )}
            {/* Mostra apenas se houve custo de fato (>0). totalCostUsd reflete o custo armazenado. */}
            {parseFloat(t.totalCostUsd ?? '0') > 0 && (
              <MetaRow
                Icon={FileText}
                label={translate('library.cost')}
                value={formatUsd(t.totalCostUsd, locale)}
                mono
              />
            )}
          </div>
        </Disclosure>
        <Disclosure title={translate('library.manageContent')}>
          <div className="space-y-2">
            {canReprocess && (
              <Button
                variant="outline"
                size="default"
                className="w-full"
                disabled={reprocessing || reprocessActive}
                onClick={() => setConfirmReprocess(true)}
              >
                <RotateCw className="h-3.5 w-3.5" />
                {reprocessActive
                  ? translate('capture.reprocessing')
                  : translate('capture.reprocess')}
              </Button>
            )}
            {t.status === 'ARCHIVED' || t.status === 'TRASH' ? (
              <Button
                variant="outline"
                size="default"
                className="w-full"
                disabled={lifecycleLoading}
                onClick={() => void updateLifecycle('ACTIVE')}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {translate('library.restore')}
              </Button>
            ) : (
              <Button
                variant="outline"
                size="default"
                className="w-full"
                disabled={lifecycleLoading}
                onClick={() => void updateLifecycle('ARCHIVED')}
              >
                <Archive className="h-3.5 w-3.5" />
                {translate('library.archive')}
              </Button>
            )}
            {t.status === 'TRASH' ? (
              <Button
                variant="destructive"
                size="default"
                className="w-full"
                disabled={deleting}
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {translate('library.deletePermanently')}
              </Button>
            ) : (
              <Button
                variant="destructive"
                size="default"
                className="w-full"
                disabled={lifecycleLoading}
                onClick={() => void updateLifecycle('TRASH')}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {translate('library.moveToTrash')}
              </Button>
            )}
          </div>
        </Disclosure>
      </div>

      {canUseContextualActions && <TranscriptInterestFeedback key={t.id} transcriptId={t.id} />}

      {t.source !== 'UPLOAD' && isExternalSourceUrl(t.url) && (
        <Button variant="outline" size="default" className="w-full" asChild>
          <a href={t.url} target="_blank" rel="noreferrer">
            {t.source === 'WEB' ? translate('library.openPage') : translate('library.openVideo')}
            <ExternalLink className="h-3 w-3" />
          </a>
        </Button>
      )}
      {t.originalObjectKey && (
        <Button variant="outline" size="default" className="w-full" asChild>
          <a href={`/api/transcripts/${t.id}/original`} target="_blank" rel="noreferrer">
            {translate('library.openOriginalUpload')}
            <ExternalLink className="h-3 w-3" />
          </a>
        </Button>
      )}
    </div>
  );

  return (
    <>
      <PageShell width="wide" className="relative space-y-5 pb-28 sm:space-y-6 sm:pb-32">
        <Button variant="ghost" size="sm" asChild className="-ml-3 hidden md:inline-flex">
          <Link to={libraryPath}>
            <ArrowLeft className="h-3.5 w-3.5" />
            {translate('library.detailBack')}
          </Link>
        </Button>

        <header className="space-y-2">
          <h1 className="max-w-[38ch] break-words font-editorial text-[32px] font-medium leading-[1.12] tracking-[-0.03em] text-balance [overflow-wrap:anywhere] sm:text-[40px] lg:text-[46px]">
            {t.title}
          </h1>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--color-app-muted)]">
            <span className="font-medium text-[var(--color-app-subtle)]">
              {t.source === 'WEB' && translate('library.source.web')}
              {t.source === 'YOUTUBE' && 'YouTube'}
              {t.source === 'INSTAGRAM' && 'Instagram Reel'}
              {t.source === 'TIKTOK' && 'TikTok'}
              {t.source === 'X' && 'X'}
              {t.source === 'UPLOAD' && 'Upload'}
            </span>
            {t.channel && <span className="min-w-0 [overflow-wrap:anywhere]">{t.channel}</span>}
            {isExternalSourceUrl(t.url) && (
              <a
                href={t.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 min-w-0 max-w-full items-center gap-1.5 text-[var(--color-accent-primary)] underline-offset-4 hover:underline"
                title={t.url}
              >
                <span className="truncate">{sourceDisplayLine(t.url) ?? t.url}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
            )}
            {t.source === 'UPLOAD' && t.originalFilename && (
              <span className="min-w-0 truncate" title={t.originalFilename}>
                {t.originalFilename}
              </span>
            )}
            {t.status === 'ARCHIVED' && (
              <Badge variant="muted">{translate('library.statusArchived')}</Badge>
            )}
            {t.status === 'TRASH' && (
              <Badge variant="danger">{translate('library.statusTrash')}</Badge>
            )}
          </div>
        </header>
        {completionWarnings.length > 0 && (
          <section className="max-w-3xl space-y-2 rounded-xl border border-[var(--color-app-border)] px-4 py-3">
            <h2 className="text-sm font-semibold">{translate('design.captureWarnings')}</h2>
            <CaptureWarnings codes={completionWarnings} announce />
          </section>
        )}
        {reprocessJob && <CaptureJobCard job={reprocessJob} live onChange={setReprocessJob} />}
        <nav
          aria-label={translate('design.documentTools')}
          className="flex flex-wrap items-center gap-1 border-b border-[var(--color-app-border)] pb-3 sm:gap-2"
        >
          <Button asChild variant="ghost" className="px-2.5 text-[var(--color-accent-primary)]">
            <Link {...readerAnchor(location, '#document-content')}>
              {translate('design.readContent')}
            </Link>
          </Button>
          {canUseContextualActions && (
            <Button asChild variant="ghost" className="px-2.5">
              <Link {...readerAnchor(location, '#document-connections')}>
                {translate('design.relationships')}
              </Link>
            </Button>
          )}
          {!wideTools && (
            <Dialog open={toolsOpen} onOpenChange={setToolsOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  className="ml-auto px-2.5"
                  aria-label={translate('design.documentTools')}
                >
                  <MoreHorizontal className="h-4 w-4" aria-hidden />
                  {translate('design.options')}
                </Button>
              </DialogTrigger>
              <DialogContent aria-describedby={undefined}>
                <DialogTitle className="pr-10">{translate('design.documentTools')}</DialogTitle>
                {documentTools}
              </DialogContent>
            </Dialog>
          )}
        </nav>

        <div className="grid grid-cols-1 gap-7 xl:grid-cols-[minmax(0,1fr)_280px] lg:gap-8">
          {/* Coluna principal: resumo + transcrição */}
          <article className="min-w-0 space-y-7 sm:space-y-8">
            <TranscriptSummaryBlock summary={t.summaryMd} generating={false} t={translate} />
            <section id="document-content" tabIndex={-1} className="scroll-mt-6 space-y-4">
              {renderMode === 'markdown' ? (
                <section className="space-y-3">
                  <h2 className="font-display text-xl font-semibold tracking-tight text-[var(--color-app-fg)]">
                    {contentHeading}
                  </h2>
                  <div className="min-w-0 max-w-[75ch]">
                    <Markdown headingOffset={2} className="text-base leading-7 [&_p]:leading-7">
                      {contentMarkdown}
                    </Markdown>
                  </div>
                </section>
              ) : (
                <TranscriptViewer
                  markdown={data.markdown}
                  anchors={(linkedNotesData?.notes ?? []).flatMap((note) =>
                    note.transcriptSources.flatMap((source) => source.anchors),
                  )}
                  onCreateAnnotation={
                    canUseContextualActions
                      ? (selection) => {
                          setLinkedNoteAnchor(selection);
                          if (!wideTools) setToolsOpen(true);
                          setLinkedNotesOpen(true);
                          window.setTimeout(() => {
                            document
                              .getElementById('linked-note-title')
                              ?.focus({ preventScroll: true });
                            document.getElementById('linked-notes-card')?.scrollIntoView({
                              behavior: reducedMotion ? 'auto' : 'smooth',
                              block: 'center',
                            });
                          }, 0);
                        }
                      : undefined
                  }
                />
              )}{' '}
            </section>
            {canUseContextualActions && (
              <TranscriptResearch
                key={t.id}
                transcriptId={t.id}
                sourceActive={t.status === 'ACTIVE'}
              />
            )}
            <section id="document-connections" tabIndex={-1} className="scroll-mt-6 space-y-8">
              <TranscriptFlowBlock
                flowchart={t.flowchartMd}
                generating={false}
                readOnly={!canUseContextualActions}
                t={translate}
              />
              {canUseContextualActions && (
                <>
                  <TranscriptOrganization
                    key={`organization-${t.id}`}
                    transcriptId={t.id}
                    sourceActive={t.status === 'ACTIVE'}
                  />
                  <TranscriptKnowledgeGraph key={t.id} transcriptId={t.id} />
                </>
              )}
              <TranscriptCorrectionsCard
                transcriptId={t.id}
                revision={t.correctionRevision}
                state={t.correctionState}
                staleReason={t.correctionStaleReason}
                readOnly={!canUseContextualActions}
                locale={locale}
                canonicalMarkdown={data.canonicalMarkdown}
                onUpdated={refresh}
              />
            </section>
          </article>

          {/* Sidebar: metadata + thumbnail */}
          {wideTools && (
            <aside className="min-w-0 self-start border-l border-[var(--color-app-border)] pl-5">
              {documentTools}
            </aside>
          )}
        </div>
      </PageShell>

      <ConfirmDialog
        open={confirmReprocess}
        onOpenChange={setConfirmReprocess}
        title={translate('capture.reprocessTitle')}
        description={translate('capture.reprocessDescription')}
        confirmLabel={translate('capture.reprocess')}
        cancelLabel={translate('common.cancel')}
        onConfirm={() => reprocess()}
        loading={reprocessing}
      />

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={translate('library.deleteTitle')}
        description={translate('library.deleteDescription')}
        confirmLabel={translate('library.deletePermanently')}
        cancelLabel={translate('common.cancel')}
        variant="destructive"
        onConfirm={() => hardDelete()}
        loading={deleting}
      />
    </>
  );
}

function LibraryFolderControl({
  folders,
  folderId,
  organizing,
  onMove,
  onCreate,
  t,
}: {
  folders: LibraryFolder[];
  folderId: string | null;
  organizing: boolean;
  onMove: (folderId: string | null) => Promise<void>;
  onCreate: (name: string) => Promise<boolean>;
  t: TranslateFn;
}): React.ReactElement {
  const [name, setName] = useState('');
  const sortedFolders = [...folders].sort((a, b) => a.name.localeCompare(b.name));

  async function submit(): Promise<void> {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (await onCreate(trimmed)) setName('');
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2 text-xs font-medium text-[var(--color-app-muted)]">
        <Folder className="h-3.5 w-3.5 text-[var(--color-app-warning-fg)]" />
        {t('library.folder')}
      </div>
      <Select
        value={folderId ?? 'none'}
        disabled={organizing}
        onValueChange={(value) => void onMove(value === 'none' ? null : value)}
      >
        <SelectTrigger aria-label={t('library.folder')} className="h-10">
          <SelectValue placeholder={t('library.noFolder')} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">{t('library.noFolder')}</SelectItem>
          {sortedFolders.map((folder) => (
            <SelectItem key={folder.id} value={folder.id}>
              {folder.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="flex gap-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void submit();
          }}
          aria-label={t('library.newFolderPlaceholder')}
          placeholder={t('library.newFolderPlaceholder')}
          className="min-w-0 flex-1 h-11 rounded-lg border border-[var(--color-app-border-strong)] bg-[var(--color-app-bg-elevated)] px-3 text-sm text-[var(--color-app-fg)] placeholder:text-[var(--color-app-muted)] focus:outline-none focus:border-[var(--theme-focus)] focus:ring-2 focus:ring-[var(--color-accent-primary-soft)]"
          disabled={organizing}
          maxLength={120}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={organizing || name.trim().length === 0}
          onClick={() => void submit()}
        >
          {t('library.createFolder')}
        </Button>
      </div>
    </div>
  );
}

function TagsControl({
  tags,
  translate,
}: {
  tags: { id: string; name: string; slug: string }[];
  translate: TranslateFn;
}): React.ReactElement {
  return (
    <div className="space-y-2.5 border-t border-[var(--color-app-border)] pt-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-[var(--color-app-muted)]">
          <Tags className="h-3.5 w-3.5 text-[var(--color-accent-violet)]" />
          {translate('library.tagsLabel')}
        </div>
      </div>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag.id}
              className="inline-flex max-w-full items-center gap-1 truncate rounded-full border border-[var(--color-app-border)] bg-[var(--color-app-surface)] px-2 py-0.5 text-xs text-[var(--color-app-subtle)]"
            >
              <Tags className="h-2.5 w-2.5 shrink-0 text-[var(--color-accent-violet)]/80" />
              <span className="truncate">{tag.name}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function MetaRow({
  Icon,
  label,
  value,
  mono,
}: {
  Icon: typeof Clock;
  label: string;
  value: string;
  mono?: boolean;
}): React.ReactElement {
  return (
    <div className="flex items-start gap-3">
      <div className="h-7 w-7 rounded-md bg-[var(--color-app-bg-elevated)] border border-[var(--color-app-border)] flex items-center justify-center shrink-0">
        <Icon className="h-3.5 w-3.5 text-[var(--color-app-muted)]" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-[var(--color-app-muted)]">{label}</p>
        <p
          className={
            mono
              ? 'text-[13px] font-mono text-[var(--color-app-subtle)] truncate mt-0.5 tabular-nums'
              : 'text-sm text-[var(--color-app-subtle)] mt-0.5'
          }
          title={value}
        >
          {value}
        </p>
      </div>
    </div>
  );
}
