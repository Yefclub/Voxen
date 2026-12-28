import {
  forwardRef,
  useCallback,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Link2, Upload } from '@/components/ui/icons';
import { toast } from '@/lib/toast';
import { Button } from '../ui/button';
import { Spinner } from '../ui/spinner';
import { TextInput } from '../ui/text-input';
import { useI18n } from '../../lib/i18n';
import {
  submitCaptureLink,
  uploadCaptureFile,
  type CaptureJob,
  type CaptureSubmitResult,
} from '../../lib/capture-api';
import { CAPTURE_FILE_ACCEPT, actionForCode } from '../../lib/capture-state';
import { CaptureProgress } from './capture-progress';
import { CaptureNotice, captureErrorText, type CaptureNoticeState } from './capture-notice';

export interface CaptureComposerHandle {
  openFilePicker: (slot: HTMLElement) => void;
  /** Fills the link field and focuses it without submitting. */
  prefillUrl: (url: string) => void;
  showNotice: (notice: CaptureNoticeState | null) => void;
}

interface CaptureComposerProps {
  /** The BrowserRouter location key that owns submission callbacks. */
  journeyKey: string;
  onPendingChange: (pending: boolean) => void;
  onExisting: (transcriptId: string) => void;
  onJob: (job: CaptureJob, deduped: boolean) => void;
}

function hasFiles(event: React.DragEvent): boolean {
  return Array.from(event.dataTransfer?.types ?? []).includes('Files');
}

/**
 * Link + file capture input. Enter submits the link; a picked or dropped file
 * goes to the upload endpoint. Existing content opens directly; invalid links
 * and configuration errors stay inline.
 */
export const CaptureComposer = forwardRef<CaptureComposerHandle, CaptureComposerProps>(
  function CaptureComposer({ journeyKey, onJob, onExisting, onPendingChange }, ref) {
    const { t } = useI18n();
    const [url, setUrl] = useState('');
    const [busy, setBusy] = useState<'link' | 'upload' | null>(null);
    const [upload, setUpload] = useState<{ name: string; percent: number } | null>(null);
    const [notice, setNotice] = useState<CaptureNoticeState | null>(null);
    const [dragging, setDragging] = useState(false);
    const dragDepth = useRef(0);
    const fileInput = useRef<HTMLInputElement>(null);
    const urlInput = useRef<HTMLInputElement>(null);
    const noticeId = useId();
    const fileHintId = useId();
    // Recovery from a job card shares the same upload lock and route ownership.
    const pickerSlot = useRef<HTMLElement | null>(null);
    const [feedbackSlot, setFeedbackSlot] = useState<HTMLElement | null>(null);
    const inputId = useId();
    const request = useRef<symbol | null>(null);

    useLayoutEffect(() => {
      setBusy(null);
      setUpload(null);
      setNotice(null);
      setFeedbackSlot(null);
      pickerSlot.current = null;
      return () => {
        // An abandoned journey must not publish a pending submission's result.
        request.current = null;
      };
    }, [journeyKey]);

    useLayoutEffect(() => onPendingChange(busy !== null), [busy, onPendingChange]);

    const ownsRequest = useCallback(
      (owner: symbol): boolean => {
        // Lazy route transitions can leave this component mounted after history moves.
        const currentJourney = window.history.state as { key?: string } | null;
        return request.current === owner && (currentJourney?.key ?? 'default') === journeyKey;
      },
      [journeyKey],
    );

    const handleResult = useCallback(
      (result: CaptureSubmitResult): void => {
        if (result.kind === 'job') {
          setUrl('');
          setNotice(null);
          toast.success(result.deduped ? t('capture.dedupedToast') : t('capture.queuedToast'));
          onJob(result.job, result.deduped);
          return;
        }
        if (result.kind === 'existing') {
          onExisting(result.transcript.id);
          return;
        }
        const code =
          result.error?.code ?? (result.status === 429 ? 'SHARE_RATE_LIMITED' : 'UNKNOWN');
        setNotice({
          type: 'error',
          code,
          message: captureErrorText(t, code, result.error?.message ?? result.message),
          action: result.error?.action ?? actionForCode(code),
          settingsUrl: result.error?.settingsUrl,
        });
        if (code === 'INVALID_URL' || code === 'BLOCKED_ADDRESS') urlInput.current?.focus();
      },
      [onJob, onExisting, t],
    );

    const submitUrl = useCallback(
      async (value: string): Promise<void> => {
        const trimmed = value.trim();
        if (!trimmed || request.current) return;
        const owner = Symbol();
        request.current = owner;
        setFeedbackSlot(null);
        setNotice(null);
        setBusy('link');
        try {
          const result = await submitCaptureLink(trimmed);
          if (ownsRequest(owner)) handleResult(result);
        } catch {
          if (ownsRequest(owner))
            handleResult({ kind: 'error', status: 0, error: null, message: null });
        } finally {
          if (request.current === owner) {
            request.current = null;
            setBusy(null);
          }
        }
      },
      [handleResult, ownsRequest],
    );

    const sendFile = useCallback(
      async (file: File, slot: HTMLElement | null = null): Promise<void> => {
        if (request.current) return;
        setFeedbackSlot(slot);
        if (!file.size || file.size > 500 * 1024 * 1024) {
          setNotice({
            type: 'error',
            code: file.size ? 'TOO_LARGE' : 'EMPTY_FILE',
            action: 'none',
            message: t(file.size ? 'capture.error.TOO_LARGE' : 'capture.emptyFile'),
          });
          return;
        }
        const owner = Symbol();
        request.current = owner;
        setBusy('upload');
        setNotice(null);
        setUpload({ name: file.name, percent: 0 });
        try {
          const result = await uploadCaptureFile(file, (fraction) => {
            if (ownsRequest(owner))
              setUpload({ name: file.name, percent: Math.round(fraction * 100) });
          });
          if (ownsRequest(owner)) handleResult(result);
        } catch {
          if (ownsRequest(owner))
            handleResult({ kind: 'error', status: 0, error: null, message: null });
        } finally {
          if (request.current === owner) {
            request.current = null;
            setBusy(null);
            setUpload(null);
          }
        }
      },
      [handleResult, ownsRequest, t],
    );

    const openFilePicker = useCallback((slot: HTMLElement | null) => {
      if (request.current) return;
      pickerSlot.current = slot;
      fileInput.current?.click();
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        openFilePicker,
        prefillUrl: (value: string) => {
          setUrl(value);
          urlInput.current?.focus();
        },
        showNotice: (value) => {
          setFeedbackSlot(null);
          setNotice(value);
        },
      }),
      [openFilePicker],
    );

    const invalidUrl =
      notice?.type === 'error' &&
      (notice.code === 'INVALID_URL' || notice.code === 'BLOCKED_ADDRESS');

    const feedback = upload ? (
      <CaptureProgress
        label={t('capture.progress')}
        stage={t('capture.uploading', { name: upload.name })}
        percent={upload.percent}
      />
    ) : notice ? (
      <CaptureNotice
        id={noticeId}
        notice={notice}
        onDismiss={() => setNotice(null)}
        onUpload={feedbackSlot ? undefined : () => openFilePicker(null)}
      />
    ) : null;

    return (
      <div
        className="relative flex flex-col gap-5 rounded-2xl border border-[var(--color-app-border)] bg-[var(--color-app-bg-elevated)] p-4 shadow-[var(--app-field-depth)] sm:p-7"
        onDragEnter={(event) => {
          if (!hasFiles(event)) return;
          event.preventDefault();
          dragDepth.current += 1;
          setDragging(true);
        }}
        onDragOver={(event) => {
          if (hasFiles(event)) event.preventDefault();
        }}
        onDragLeave={() => {
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (dragDepth.current === 0) setDragging(false);
        }}
        onDrop={(event) => {
          if (!hasFiles(event)) return;
          event.preventDefault();
          dragDepth.current = 0;
          setDragging(false);
          if (request.current) return;
          if (event.dataTransfer.files.length > 1) {
            setFeedbackSlot(null);
            setNotice({
              type: 'error',
              code: 'TOO_MANY_FILES',
              action: 'none',
              message: t('capture.singleFile'),
            });
            return;
          }
          const file = event.dataTransfer.files[0];
          if (file) void sendFile(file);
        }}
      >
        <form
          className="flex flex-col gap-3 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            void submitUrl(url);
          }}
        >
          <div className="relative min-w-0 flex-1">
            <TextInput
              ref={urlInput}
              id={inputId}
              type="text"
              label={t('capture.inputLabel')}
              isLabelHidden
              startIcon={<Link2 className="h-4 w-4" />}
              inputMode="url"
              autoComplete="off"
              autoCapitalize="off"
              hasSpellCheck={false}
              enterKeyHint="go"
              value={url}
              onChange={setUrl}
              placeholder={t('capture.inputPlaceholder')}
              status={invalidUrl ? { type: 'error' } : undefined}
              aria-describedby={notice && !feedbackSlot ? noticeId : undefined}
              maxLength={4096}
              controlClassName="capture-url-control"
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            className="min-h-12 shrink-0 px-5"
            aria-busy={busy === 'link'}
            disabled={!url.trim() || busy !== null}
          >
            <span>{t('capture.submit')}</span>
            {busy === 'link' ? (
              <Spinner size={16} />
            ) : (
              <ArrowRight className="h-4 w-4" aria-hidden />
            )}
          </Button>
        </form>
        <Button
          type="button"
          variant="ghost"
          className="w-full justify-start border border-dashed border-[var(--color-app-border)] bg-[var(--color-app-bg)] px-3 py-4 text-left sm:px-5 sm:py-6"
          disabled={busy !== null}
          aria-label={t('capture.pickFile')}
          aria-describedby={fileHintId}
          onClick={() => openFilePicker(null)}
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[var(--color-accent-primary-soft)] text-[var(--color-accent-primary)]">
            <Upload className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 text-left">
            <span className="font-semibold text-[var(--color-app-fg)]">
              {t('capture.pickFile')}
            </span>
            <span className="hidden font-normal text-[var(--color-app-muted)] [@media(pointer:fine)]:inline">
              {' '}
              {t('capture.dragFile')}
            </span>
            <span
              id={fileHintId}
              className="mt-1 block text-xs leading-relaxed font-normal tracking-normal text-[var(--color-app-muted)]"
            >
              {t('capture.fileHint')}
            </span>
          </span>
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept={CAPTURE_FILE_ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void sendFile(file, pickerSlot.current);
          }}
        />
        {feedback && feedbackSlot ? createPortal(feedback, feedbackSlot) : feedback}
        {dragging && (
          <div
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-xl border-2 border-dashed border-[var(--color-accent-primary)] bg-[var(--color-app-bg-elevated)] p-4 text-center text-sm font-semibold text-[var(--color-accent-primary)]"
            aria-hidden
          >
            {t('capture.dropHint')}
          </div>
        )}
      </div>
    );
  },
);
