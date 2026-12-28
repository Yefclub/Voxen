import { CaptureWarnings } from './capture-warnings';
import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ExternalLink,
  Link2,
  Paperclip,
  RotateCw,
  Settings,
  Upload,
  X,
} from '@/components/ui/icons';
import { toast } from '@/lib/toast';
import { Badge, type BadgeProps } from '../ui/badge';
import { Button } from '../ui/button';
import { Spinner } from '../ui/spinner';
import { cn } from '../../lib/utils';
import { formatRelative, formatUsd } from '../../lib/format';
import { useI18n, type I18nKey } from '../../lib/i18n';
import { captureStageKey } from '../../lib/job-stage-i18n';
import { captureCommand, type CaptureJob, type CaptureStatus } from '../../lib/capture-api';
import { canRetry, captureLabel, isActiveCapture, platformLabel } from '../../lib/capture-state';
import { useCaptureLive } from '../../lib/use-capture-live';
import { captureErrorText } from './capture-notice';
import { CaptureProgress } from './capture-progress';

const STATUS: Record<CaptureStatus, { key: I18nKey; variant: BadgeProps['variant'] }> = {
  QUEUED: { key: 'job.status.queued', variant: 'muted' },
  RUNNING: { key: 'job.status.running', variant: 'default' },
  DONE: { key: 'job.status.done', variant: 'success' },
  COMPLETED_WITH_WARNINGS: { key: 'job.status.completedWithWarnings', variant: 'warning' },
  FAILED: { key: 'job.status.failed', variant: 'danger' },
  CANCELLED: { key: 'job.status.cancelled', variant: 'muted' },
};

const METHOD: Record<string, I18nKey> = {
  API: 'library.method.aiTranscript',
  SUBTITLES: 'library.method.officialSubtitles',
  DOCUMENT: 'library.method.document',
  VISION: 'library.method.visualAnalysis',
  SCRAPE: 'capture.method.scrape',
};

interface CaptureJobCardProps {
  job: CaptureJob;
  /** Open an SSE stream while the job is active. */
  live: boolean;
  focused?: boolean;
  submitting?: boolean;
  onChange: (job: CaptureJob) => void;
  /** Opens the composer's file picker (upload path after a blocked link). */
  onUpload?: (slot: HTMLElement) => void;
}

export function CaptureJobCard({
  job,
  live,
  focused = false,
  submitting = false,
  onChange,
  onUpload,
}: CaptureJobCardProps): React.ReactElement {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const [pending, setPending] = useState<'cancel' | 'retry' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const uploadSlot = useRef<HTMLDivElement>(null);
  useCaptureLive(job, live, onChange);

  async function run(command: 'cancel' | 'retry'): Promise<void> {
    setPending(command);
    setActionError(null);
    try {
      const { job: updated, result } = await captureCommand(job.id, command);
      if (updated) {
        onChange(updated);
        if (command === 'cancel') toast(t('capture.cancelled'));
        return;
      }
      const error = result?.kind === 'error' ? result : null;
      const code = error?.error?.code ?? 'UNKNOWN';
      const message = captureErrorText(t, code, error?.error?.message ?? error?.message);
      if (code === 'AI_NOT_CONFIGURED') {
        const target = error?.error?.settingsUrl ?? '/conta/ia';
        toast.error(message, {
          action: { label: t('capture.configure'), onClick: () => navigate(target) },
        });
      } else {
        setActionError(message);
      }
    } catch {
      setActionError(t('capture.actionError'));
    } finally {
      setPending(null);
    }
  }

  const active = isActiveCapture(job);
  const status = STATUS[job.status];
  const label = captureLabel(job);
  const titleId = `capture-${job.id}-title`;
  const finished = job.status === 'DONE' || job.status === 'COMPLETED_WITH_WARNINGS';
  const KindIcon = job.reprocessOf ? RotateCw : job.kind === 'upload' ? Paperclip : Link2;
  const subtitle = [
    job.reprocessOf
      ? t('capture.kind.reprocess')
      : job.kind === 'upload'
        ? t('capture.kind.upload')
        : platformLabel(job.platform),
    formatRelative(new Date(job.queuedAt), locale),
    job.attempt > 1 ? t('capture.attempt', { attempt: job.attempt }) : null,
    job.retryAt && active
      ? t('capture.retryAt', { when: formatRelative(new Date(job.retryAt), locale) })
      : null,
  ].filter(Boolean);
  const methodKey = job.transcript?.method ? METHOD[job.transcript.method] : undefined;
  const doneMeta = [
    methodKey ? t(methodKey) : null,
    job.transcript?.model ?? null,
    job.costUsd !== null ? t('capture.cost', { cost: formatUsd(job.costUsd, locale) }) : null,
  ].filter(Boolean);
  const errorAction = job.error?.action;
  const canUpload = job.status === 'FAILED' && errorAction === 'upload' && onUpload;

  return (
    <article
      tabIndex={-1}
      aria-labelledby={titleId}
      className={cn(
        'py-5 transition-colors focus:outline-none',
        focused
          ? 'rounded-xl border border-[var(--color-app-border)] bg-[var(--color-app-bg-elevated)] p-5 sm:p-6'
          : '',
      )}
    >
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <span
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-lg',
            active
              ? 'bg-[var(--color-accent-primary-soft)] text-[var(--color-accent-primary)]'
              : 'bg-[var(--color-app-surface)] text-[var(--color-app-subtle)]',
          )}
        >
          <KindIcon className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1 basis-[calc(100%-4rem)] sm:basis-0">
          <p
            id={titleId}
            className="text-base leading-snug font-semibold text-[var(--color-app-fg)] [overflow-wrap:anywhere]"
            title={job.sourceUrl ?? label}
          >
            {label}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--color-app-muted)]">
            {subtitle.join(' · ')}
          </p>
        </div>
        <Badge variant={status.variant} className="ml-12 shrink-0 sm:ml-0">
          {t(status.key)}
        </Badge>
      </div>

      {active && (
        <div className="mt-5">
          <CaptureProgress
            label={t('capture.progress')}
            stage={t(captureStageKey(job.stage ?? job.status.toLowerCase()))}
            percent={job.percent}
          />
        </div>
      )}

      {job.status === 'COMPLETED_WITH_WARNINGS' && (
        <div className="mt-3">
          <CaptureWarnings codes={job.warnings ?? []} />
        </div>
      )}

      {job.status === 'FAILED' && (
        <p
          role={focused ? 'alert' : undefined}
          className="mt-3 text-sm leading-relaxed text-[var(--color-app-danger)] [overflow-wrap:anywhere]"
        >
          {captureErrorText(t, job.error?.code ?? 'UNKNOWN', job.error?.message)}
        </p>
      )}

      {actionError && (
        <p role="alert" className="mt-3 text-sm text-[var(--color-app-danger)]">
          {actionError}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 empty:hidden">
        {finished && job.transcript && (
          <Button asChild size="sm" variant="secondary">
            <Link to={`/transcricoes/${encodeURIComponent(job.transcript.id)}`}>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              {t('capture.openDocument')}
            </Link>
          </Button>
        )}
        {canRetry(job) && (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={pending !== null || submitting}
            onClick={() => void run('retry')}
          >
            {pending === 'retry' ? (
              <Spinner size={12} />
            ) : (
              <RotateCw className="h-3.5 w-3.5" aria-hidden />
            )}
            {t('capture.retry')}
          </Button>
        )}
        {canUpload && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pending !== null || submitting}
            onClick={() => {
              if (uploadSlot.current) canUpload(uploadSlot.current);
            }}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden />
            {t('capture.pickFile')}
          </Button>
        )}
        {job.status === 'FAILED' && errorAction === 'configure_ai' && (
          <Button asChild size="sm" variant="outline">
            <Link to="/conta/ia">
              <Settings className="h-3.5 w-3.5" aria-hidden />
              {t('capture.configure')}
            </Link>
          </Button>
        )}
        {active && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={pending !== null}
            onClick={() => void run('cancel')}
          >
            {pending === 'cancel' ? (
              <Spinner size={12} />
            ) : (
              <X className="h-3.5 w-3.5" aria-hidden />
            )}
            {t('capture.cancel')}
          </Button>
        )}
        {finished && doneMeta.length > 0 && (
          <details className="group/metadata min-w-0 text-sm text-[var(--color-app-muted)]">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 hover:text-[var(--color-app-fg)]">
              {t('capture.details')}
              <ChevronDown
                aria-hidden
                isAnimated={false}
                className="size-4 shrink-0 group-open/metadata:rotate-180"
              />
            </summary>
            <p className="pb-2 leading-relaxed [overflow-wrap:anywhere]">{doneMeta.join(' · ')}</p>
          </details>
        )}
      </div>
      {canUpload && <div ref={uploadSlot} className="mt-4 empty:hidden" />}
    </article>
  );
}
