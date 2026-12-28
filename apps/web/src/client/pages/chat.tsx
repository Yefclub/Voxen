import {
  ChatMessageList,
  ChatMessage,
  ChatMessageBubble,
  useChatStreamScroll,
  useChatNewMessages,
} from '@astryxdesign/core/Chat';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import { Markdown } from '../components/ui/markdown';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { ArrowRight } from '../components/ui/icons';
import { AssistantWelcome, AssistantSuggestions } from '../components/assistant/assistant-welcome';
import { AssistantComposer } from '../components/assistant/assistant-composer';
import { AssistantProposalCard } from '../components/assistant/assistant-proposal';
import { AssistantPreferences } from '../components/assistant/assistant-preferences';
import { AssistantProgress } from '../components/assistant/assistant-progress';
import { AssistantMessageFooter } from '../components/assistant/assistant-message-footer';
import { useAssistant, type AssistantMessage } from '../lib/use-assistant';
import { assistantCopy } from '../lib/assistant-i18n';
import { useI18n } from '../lib/i18n';
import type { AssistantAttachmentValue } from '../components/assistant/assistant-attachment';
import { AssistantSourcesPanel } from '../components/assistant/assistant-sources-panel';

export function ChatPage(): React.ReactElement {
  const { locale } = useI18n();
  const copy = assistantCopy[locale];
  const chat = useAssistant();
  const location = useLocation();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sourcesId, setSourcesId] = useState<string | null>(null);
  const sourcesPanelId = useId();
  const sourcesTrigger = useRef<HTMLButtonElement | null>(null);
  const closeSources = useCallback(() => {
    setSourcesId(null);
    requestAnimationFrame(() => {
      if (sourcesTrigger.current?.isConnected)
        sourcesTrigger.current.focus({ preventScroll: true });
    });
  }, []);
  const [editing, setEditing] = useState<{ message: AssistantMessage; text?: string } | null>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const nonce = useRef<{ text: string; id: string } | null>(null);
  const [attachment, setAttachment] = useState<AssistantAttachmentValue | null>(null);
  const submission = useRef<AbortController | null>(null);
  useLayoutEffect(() => {
    setBusy(false);
    return () => {
      submission.current?.abort();
      submission.current = null;
    };
  }, [location.key]);
  const active = Boolean(chat.state?.activeRun);
  const messages = chat.state?.messages ?? [];
  const progressLabel = !chat.connected
    ? copy.reconnecting
    : active
      ? messages.at(-1)?.text
        ? copy.writing
        : copy.working
      : '';

  const empty = Boolean(chat.state && !messages.length);
  useLayoutEffect(() => {
    const viewport = scroll.current;
    if (!viewport) return;
    const measure = () =>
      viewport.parentElement?.style.setProperty(
        '--assistant-scrollbar-width',
        `${viewport.offsetWidth - viewport.clientWidth}px`,
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [empty]);
  const scrollControl = useChatStreamScroll({ scrollRef: scroll });
  useLayoutEffect(() => {
    const viewport = scroll.current;
    if (!viewport) return;
    const observer = new ResizeObserver(() => scrollControl.scrollIfLocked());
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [empty, scrollControl.scrollIfLocked]);
  const newMessages = useChatNewMessages({
    isLocked: scrollControl.isLocked,
    onResize: scrollControl.scrollIfLocked,
  });
  const jumpToEnd = () => scrollControl.scrollToBottom({ behavior: 'instant' });
  useEffect(() => {
    setNotice('');
  }, [chat.state?.revision]);
  function errorText(code: string) {
    if (code === 'AI_NOT_CONFIGURED') return copy.noKey;
    if (code === 'REVISION_CONFLICT' || code === 'RUN_ACTIVE') return copy.conflict;
    if (code === 'INTERRUPTED') return copy.interrupted;
    if (code === 'CONTEXT_LIMIT') return copy.contextLimit;
    if (code === 'ASSISTANT_UNAVAILABLE') return copy.unavailable;
    return copy.failed;
  }
  async function send() {
    let value = text.trim();
    if ((!value && !attachment) || active || busy || submission.current || !chat.state) return;
    if (value.length > 16_000) {
      setNotice(copy.tooLong);
      return;
    }
    setBusy(true);
    setNotice('');
    jumpToEnd();
    const controller = new AbortController();
    submission.current = controller;
    const journeyKey = location.key;
    const ownsSubmission = () =>
      submission.current === controller &&
      !controller.signal.aborted &&
      ((window.history.state as { key?: string } | null)?.key ?? 'default') === journeyKey;
    try {
      if (attachment) {
        let jobId = attachment.jobId;
        if (!jobId) {
          setNotice(copy.uploading);
          const body = new FormData();
          body.set('file', attachment.file);
          let result: { job: { id: string } };
          try {
            const response = await fetch('/api/captures/upload', {
              method: 'POST',
              body,
              credentials: 'include',
              signal: controller.signal,
            });
            const value = (await response.json()) as { job?: { id?: string } };
            if (!response.ok || typeof value.job?.id !== 'string') throw new Error('UPLOAD_FAILED');
            result = { job: { id: value.job.id } };
          } catch {
            throw new Error('UPLOAD_FAILED');
          }
          if (!ownsSubmission()) return;
          jobId = result.job.id;
          setAttachment({ file: attachment.file, jobId });
        }
        value += `${value ? '\n\n' : ''}${copy.attachment}: ${attachment.file.name.slice(0, 200)}. capture_job_id=${jobId}`;
      }
      if (!ownsSubmission()) return;
      if (value.length > 16_000) throw new Error('TOO_LONG');
      setNotice('');
      if (!nonce.current || nonce.current.text !== value)
        nonce.current = { text: value, id: crypto.randomUUID() };
      await chat.send(value, nonce.current.id);
      if (!ownsSubmission()) return;
      setText('');
      setAttachment(null);
      nonce.current = null;
    } catch (error) {
      if (ownsSubmission()) {
        const code = error instanceof Error ? error.message : '';
        setNotice(
          code === 'UPLOAD_FAILED'
            ? copy.fileError
            : code === 'TOO_LONG'
              ? copy.tooLong
              : errorText(code),
        );
      }
    } finally {
      if (submission.current === controller) {
        submission.current = null;
        setBusy(false);
      }
    }
  }
  async function rewind() {
    if (!editing || busy) return;
    setBusy(true);
    setNotice('');
    try {
      await chat.rewind(editing.message.id, editing.text);
      setEditing(null);
      jumpToEnd();
    } catch (error) {
      setNotice(errorText(error instanceof Error ? error.message : ''));
    } finally {
      setBusy(false);
    }
  }
  async function attach(file: File) {
    if (submission.current || active) return;
    setAttachment({ file });
    setNotice('');
  }

  return (
    <div data-assistant-workspace className="relative flex h-full min-h-0">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <h1 className="sr-only">{copy.title}</h1>
        <p
          data-chat-announcement
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
        >
          {progressLabel}
        </p>
        <section data-chat-stage data-empty={empty ? 'true' : 'false'} className="assistant-stage">
          {empty && <AssistantWelcome />}
          <div
            ref={scroll}
            className={
              empty
                ? 'hidden'
                : 'assistant-transcript min-h-0 flex-1 overflow-y-auto overscroll-contain'
            }
          >
            <div ref={newMessages.contentRef}>
              <ChatMessageList
                align="top"
                density="spacious"
                isStreaming={active}
                className="assistant-messages mx-auto w-full max-w-[46rem]"
              >
                {chat.state?.hasMore && (
                  <Button
                    variant="ghost"
                    className="my-3"
                    onClick={() => {
                      const before = scroll.current?.scrollHeight ?? 0;
                      void chat.loadOlder().then(() =>
                        requestAnimationFrame(() => {
                          if (scroll.current)
                            scroll.current.scrollTop += scroll.current.scrollHeight - before;
                        }),
                      );
                    }}
                  >
                    {copy.older}
                  </Button>
                )}
                {messages.map((message) => (
                  <ChatMessage
                    key={message.id}
                    sender={message.role === 'user' ? 'user' : 'assistant'}
                    density="spacious"
                    className="assistant-message"
                  >
                    <ChatMessageBubble
                      className="assistant-bubble"
                      variant={message.role === 'user' ? 'filled' : 'ghost'}
                      width={message.role === 'user' ? undefined : '100%'}
                      metadata={
                        <AssistantMessageFooter
                          message={message}
                          sourcesOpen={sourcesId === message.id}
                          sourcesPanelId={sourcesPanelId}
                          onSources={(selected, trigger) => {
                            sourcesTrigger.current = trigger;
                            setSourcesId((current) =>
                              current === selected.id ? null : selected.id,
                            );
                          }}
                          onEdit={(message) => setEditing({ message, text: message.text })}
                          onRewind={(message) => setEditing({ message })}
                        />
                      }
                    >
                      {message.role === 'user' ? (
                        <h2 className="sr-only">{copy.user}</h2>
                      ) : (
                        <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-semibold tracking-tight">
                          <img src="/voxen-96.png" alt="" width="24" height="24" />
                          {copy.assistant}
                        </h2>
                      )}
                      {message.text &&
                        (message.role === 'user' ? (
                          <p className="whitespace-pre-wrap break-words text-base leading-relaxed">
                            {message.text}
                          </p>
                        ) : (
                          <Markdown
                            className="assistant-answer text-base leading-relaxed"
                            headingOffset={2}
                          >
                            {message.text}
                          </Markdown>
                        ))}
                      {message.details.error && (
                        <p
                          role="status"
                          className="mt-4 text-sm leading-relaxed text-[var(--color-app-warning-fg)]"
                        >
                          {errorText(message.details.error)}
                        </p>
                      )}
                      {message.details.stopped && (
                        <p
                          role="status"
                          className="mt-4 text-sm leading-relaxed text-[var(--color-app-muted)]"
                        >
                          {copy.stopped}
                        </p>
                      )}
                      {message.details.proposals?.map((proposal) => (
                        <AssistantProposalCard
                          key={proposal.id}
                          proposal={proposal}
                          revision={chat.state?.revision ?? 0}
                          disabled={active}
                          onDecision={chat.decide}
                        />
                      ))}
                      {Boolean(message.details.actions?.length) && (
                        <div className="mt-4 space-y-2 text-sm">
                          <p className="font-medium">{copy.actions}</p>
                          {message.details.actions?.map((action, index) => (
                            <p key={`${action.name}-${index}`}>
                              <Link
                                className="text-[var(--color-accent-primary)] underline underline-offset-4"
                                to={
                                  action.result.href ??
                                  (action.result.jobId
                                    ? `/capturar?job=${encodeURIComponent(action.result.jobId)}`
                                    : '/capturar')
                                }
                              >
                                {action.result.title ??
                                  (action.name === 'create_note'
                                    ? copy.openNote
                                    : copy.openCapture)}
                              </Link>
                            </p>
                          ))}
                        </div>
                      )}
                    </ChatMessageBubble>
                  </ChatMessage>
                ))}
                {(active || !chat.connected) && (
                  <AssistantProgress
                    activity={chat.activity}
                    connected={chat.connected}
                    label={progressLabel}
                    model={chat.state?.activeRun?.model ?? null}
                  />
                )}
              </ChatMessageList>
            </div>
          </div>
          <div ref={dock} className="assistant-dock">
            <div className="mx-auto w-full max-w-[46rem]">
              {(scrollControl.isScrolledUp || newMessages.hasNewMessages) && (
                <div className="assistant-jump">
                  <Button
                    variant="secondary"
                    size="icon"
                    className="h-11 w-11 rounded-full"
                    aria-label={copy.jump}
                    title={copy.jump}
                    onClick={() => {
                      newMessages.dismiss();
                      scrollControl.scrollToBottom();
                    }}
                  >
                    <ArrowRight
                      aria-hidden="true"
                      isAnimated={false}
                      className="h-5 w-5 rotate-90"
                    />
                  </Button>
                </div>
              )}
              {busy && !editing && !active && !notice && !chat.error && (
                <p role="status" className="mb-3 text-sm text-[var(--color-app-muted)]">
                  {copy.sending}
                </p>
              )}
              {(notice || chat.error) && (
                <p
                  role="status"
                  className="mb-3 text-sm leading-relaxed text-[var(--color-app-warning-fg)]"
                >
                  {notice || errorText(chat.error ?? '')}{' '}
                  {(notice === copy.noKey || chat.error === 'AI_NOT_CONFIGURED') && (
                    <Link className="underline underline-offset-4" to="/conta/ia">
                      {copy.configure}
                    </Link>
                  )}
                  {chat.error && (
                    <Button variant="ghost" size="sm" onClick={() => void chat.refresh()}>
                      {copy.retry}
                    </Button>
                  )}
                </p>
              )}
              <AssistantComposer
                value={text}
                onChange={setText}
                onSend={send}
                onStop={() => {
                  void chat.stop().catch(() => setNotice(copy.failed));
                }}
                onFile={attach}
                attachment={attachment}
                onRemoveAttachment={() => {
                  setAttachment(null);
                  setNotice('');
                }}
                busy={busy}
                active={active}
                ready={Boolean(chat.state)}
                onPreferences={() => setSettingsOpen(true)}
              />
            </div>
          </div>
          {empty && (
            <div className="assistant-starting-points">
              <AssistantSuggestions
                visible={!text.trim() && !attachment}
                onChoose={(prompt) => {
                  setText(prompt);
                  dock.current?.querySelector<HTMLElement>('[contenteditable="true"]')?.focus();
                }}
              />
            </div>
          )}
        </section>
      </div>
      <AssistantSourcesPanel
        id={sourcesPanelId}
        message={messages.find((message) => message.id === sourcesId) ?? null}
        onClose={closeSources}
      />
      <AssistantPreferences open={settingsOpen} onOpenChange={setSettingsOpen} />
      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent>
          <DialogHeader className="pr-12">
            <DialogTitle>{editing?.text !== undefined ? copy.edit : copy.rewindTitle}</DialogTitle>
            <DialogDescription>{copy.rewindHint}</DialogDescription>
          </DialogHeader>
          {editing?.text !== undefined && (
            <>
              <Textarea
                aria-label={copy.message}
                value={editing.text}
                maxLength={16_000}
                onChange={(event) =>
                  setEditing((current) =>
                    current ? { ...current, text: event.target.value } : null,
                  )
                }
              />
              <p className="text-sm text-[var(--color-app-muted)]">{copy.editHint}</p>
            </>
          )}
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="ghost" onClick={() => setEditing(null)}>
              {copy.cancel}
            </Button>
            <Button
              variant="primary"
              disabled={busy || editing?.text === ''}
              onClick={() => void rewind()}
            >
              {editing?.text !== undefined ? copy.saveEdit : copy.confirm}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
