import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, FolderPlus, Plus, RefreshCw } from '@/components/ui/icons';
import { toast } from '@/lib/toast';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { FetchError } from '../components/ui/fetch-error';
import { Markdown } from '../components/ui/markdown';
import { MarkdownEditor } from '../components/notes/markdown-editor';
import { Folio } from '../components/layout/folio';
import { NoteEditorActions } from '../components/notes/note-editor-actions';
import { NotesTree } from '../components/notes/notes-tree';
import { Spinner } from '../components/ui/spinner';
import { useFetch } from '../lib/hooks';
import { useNotes } from '../lib/use-notes';
import { useNoteExitGuard } from '../lib/use-note-exit-guard';
import { PageHeader, PageShell } from '../components/ui/page-shell';
import { useI18n } from '../lib/i18n';
import { NoteHistoryDialog } from '../components/notes/note-history-dialog';

interface NoteFull {
  id: string;
  parentId: string | null;
  kind: 'NOTE' | 'FOLDER';
  title: string;
  content: string;
  revision: number;
  checksum: string;
  createdAt: string;
  updatedAt: string;
}

interface GetResp {
  note: NoteFull;
}

type SavedNote = Pick<NoteFull, 'title' | 'content' | 'revision'>;

interface RevisionConflict {
  currentRevision: number;
  currentChecksum: string;
}

export function NotasPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();
  const { t } = useI18n();
  const { notes, loading: notesLoading, refresh, create } = useNotes();
  const revalidationStarted = useRef(false);
  const focusRefreshInFlight = useRef(false);
  const enteredWithInitialLoad = useRef(notesLoading);

  useEffect(() => {
    // A primeira carga já é iniciada por useNotes. Esperamos que ela termine
    // antes de instalar a revalidação desta página, evitando duas requests
    // concorrentes sem cache e o estado vazio intermediário.
    if (notesLoading || revalidationStarted.current) return;
    revalidationStarted.current = true;
    // Sem cache, a própria carga inicial já trouxe a versão mais recente. Não
    // fazemos uma segunda leitura sequencial ao terminar essa primeira entrada.
    if (enteredWithInitialLoad.current) return;
    // A lista pode ter mudado pelo chat, MCP ou uma automação enquanto esta
    // tela estava desmontada. Revalida ao entrar sem depender de reload manual.
    void refresh();
  }, [notesLoading, refresh]);

  useEffect(() => {
    // Este efeito não compartilha a guarda da primeira revalidação: no
    // StrictMode o React executa setup → cleanup → setup e precisa reinstalar
    // os listeners depois da primeira limpeza.
    const revalidateWhenVisible = (): void => {
      if (document.visibilityState !== 'visible' || focusRefreshInFlight.current) return;
      // Ao retornar à aba, navegadores disparam visibilitychange e focus na
      // mesma interação. Uma única consulta basta para os dois eventos.
      focusRefreshInFlight.current = true;
      void refresh().finally(() => {
        focusRefreshInFlight.current = false;
      });
    };
    window.addEventListener('focus', revalidateWhenVisible);
    document.addEventListener('visibilitychange', revalidateWhenVisible);
    return () => {
      window.removeEventListener('focus', revalidateWhenVisible);
      document.removeEventListener('visibilitychange', revalidateWhenVisible);
    };
  }, [refresh]);

  return (
    <PageShell width="workspace">
      {id ? (
        <>
          <h1 className="sr-only">{t('notes.title')}</h1>
          <Button asChild variant="ghost" className="-ml-3 px-3">
            <Link to="/notas">
              <ArrowLeft className="size-4" />
              {t('notes.allNotes')}
            </Link>
          </Button>
          <div className="grid min-w-0 gap-6 xl:grid-cols-[220px_minmax(0,1fr)]">
            <aside
              className="hidden border-r border-[var(--color-app-border)] pr-4 xl:block"
              aria-label={t('notes.allNotes')}
            >
              <NotesTree activeId={id} variant="sidebar" />
            </aside>
            <NoteEditor key={id} noteId={id} onSaved={refresh} />
          </div>
        </>
      ) : (
        <NotesLibrary notesCount={notes.length} loading={notesLoading} onCreate={create} />
      )}
    </PageShell>
  );
}

function NotesLibrary({
  notesCount,
  loading,
  onCreate,
}: {
  notesCount: number;
  loading: boolean;
  onCreate: (kind: 'NOTE' | 'FOLDER', parentId?: string | null) => Promise<{ id: string } | null>;
}): React.ReactElement {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [creating, setCreating] = useState<'NOTE' | 'FOLDER' | null>(null);
  const [failed, setFailed] = useState(false);

  async function createItem(kind: 'NOTE' | 'FOLDER'): Promise<void> {
    if (creating) return;
    setCreating(kind);
    setFailed(false);
    try {
      const item = await onCreate(kind);
      if (!item) setFailed(true);
      else if (kind === 'NOTE') navigate(`/notas/${item.id}`, { state: { newNoteId: item.id } });
    } finally {
      setCreating(null);
    }
  }

  const actions = (
    <>
      <Button
        variant="primary"
        disabled={creating !== null}
        onClick={() => void createItem('NOTE')}
      >
        <Plus className="size-4" />
        {creating === 'NOTE' ? t('common.loading') : t('notes.createNote')}
      </Button>
      <Button
        variant="ghost"
        disabled={creating !== null}
        onClick={() => void createItem('FOLDER')}
      >
        <FolderPlus className="size-4" />
        {creating === 'FOLDER' ? t('common.loading') : t('notes.createFolder')}
      </Button>
    </>
  );
  return (
    <>
      <PageHeader title={t('notes.title')} actions={notesCount > 0 ? actions : undefined} />
      {failed && (
        <p role="alert" className="text-sm text-[var(--color-app-danger)]">
          {t('notes.createError')}
        </p>
      )}
      {loading ? (
        <div className="flex min-h-64 items-center justify-center">
          <Spinner size={20} />
        </div>
      ) : notesCount === 0 ? (
        <section className="mx-auto flex min-h-[40dvh] max-w-sm flex-col items-center justify-center text-center">
          <Folio />
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            {t('notes.emptyTree')}
          </h2>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-[var(--color-app-muted)]">
            {t('notes.emptyDescription')}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">{actions}</div>
        </section>
      ) : (
        <section
          aria-label={t('notes.allNotes')}
          className="border-t border-[var(--color-app-border)] pt-2"
        >
          <NotesTree variant="card" />
        </section>
      )}
    </>
  );
}

function NoteEditor({
  noteId,
  onSaved,
}: {
  noteId: string;
  onSaved: () => void;
}): React.ReactElement {
  const { data, loading, error, refresh } = useFetch<GetResp>(`/api/notes/${noteId}`);
  const { t } = useI18n();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [revision, setRevision] = useState(1);
  const [conflict, setConflict] = useState<RevisionConflict | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [editorVersion, setEditorVersion] = useState(0);
  const [previewMode, setPreviewMode] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (location.state?.newNoteId !== noteId) return;
    setPreviewMode(false);
    navigate(location.pathname, { replace: true });
  }, [location, navigate, noteId]);

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef<Promise<boolean> | null>(null);
  const editSequence = useRef(0);
  const confirmed = useRef<SavedNote>({ title: '', content: '', revision: 1 });
  const draftRef = useRef({ title: '', content: '' });
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  draftRef.current = { title, content };

  const applySaved = useCallback((note: SavedNote): void => {
    confirmed.current = note;
    draftRef.current = { title: note.title, content: note.content };
    dirtyRef.current = false;
    setTitle(note.title);
    setContent(note.content);
    setRevision(note.revision);
    setConflict(null);
    setSaveFailed(false);
    setDirty(false);
  }, []);

  useEffect(() => {
    // An earlier GET must not undo a completed save, restore or a new edit.
    if (data?.note && !dirtyRef.current && data.note.revision >= confirmed.current.revision) {
      applySaved(data.note);
    }
  }, [applySaved, data?.note]);

  // Blur, automation, navigation and logout share one writer. A later edit
  // must be saved against the revision returned by the previous write.
  const save = useCallback((): Promise<boolean> => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (inFlight.current) return inFlight.current;
    if (!dirtyRef.current) return Promise.resolve(true);
    if (conflict) return Promise.resolve(false);

    const persist = async (): Promise<boolean> => {
      setSaving(true);
      setSaveFailed(false);
      try {
        while (dirtyRef.current) {
          const savedSequence = editSequence.current;
          const expectedRevision = confirmed.current.revision;
          const res = await fetch(`/api/notes/${noteId}`, {
            method: 'PATCH',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ expectedRevision, ...draftRef.current }),
          });
          if (res.status === 409) {
            const body = (await res.json()) as Partial<RevisionConflict>;
            setConflict({
              currentRevision: body.currentRevision ?? expectedRevision + 1,
              currentChecksum: body.currentChecksum ?? '',
            });
            toast.error(t('notes.conflictError'));
            return false;
          }
          if (!res.ok) throw new Error(t('notes.saveError'));
          const body = (await res.json()) as { note: NoteFull };
          confirmed.current = body.note;
          setRevision(body.note.revision);
          if (editSequence.current === savedSequence) {
            dirtyRef.current = false;
            setDirty(false);
          }
          onSaved();
        }
        return true;
      } catch {
        setSaveFailed(true);
        return false;
      } finally {
        setSaving(false);
      }
    };

    inFlight.current = persist().finally(() => {
      inFlight.current = null;
    });
    return inFlight.current;
  }, [conflict, noteId, onSaved, t]);

  useNoteExitGuard({ noteId, dirty, saving, failed: saveFailed || !!conflict, save });

  useEffect(() => {
    if (!dirty || saveFailed || saving || conflict) return;
    saveTimer.current = setTimeout(() => void save(), 1500);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [dirty, save, saveFailed, saving, conflict]);

  const markEdited = useCallback((): void => {
    editSequence.current += 1;
    dirtyRef.current = true;
    setSaveFailed(false);
    setDirty(true);
  }, []);

  const reloadCurrent = useCallback((): void => {
    // Restore the last acknowledged text before revalidation. Start a fresh
    // CodeMirror history so a pending input transaction cannot replay the draft.
    applySaved(confirmed.current);
    setEditorVersion((value) => value + 1);
    refresh();
  }, [applySaved, refresh]);

  if (!loading && error && !dirty) {
    return (
      <Card elevated className="flex items-center justify-center min-h-[400px]">
        <FetchError message={error} onRetry={refresh} />
      </Card>
    );
  }

  if (loading || !data) {
    return (
      <Card elevated className="flex items-center justify-center min-h-[400px]">
        <CardContent>
          <Spinner />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="min-w-0">
      <Card
        elevated
        className="@container min-w-0 overflow-hidden p-0 min-h-[calc(100dvh-280px)] flex flex-col"
      >
        <div
          data-note-editor-toolbar
          tabIndex={-1}
          className="flex min-w-0 flex-col gap-3 border-b border-[var(--color-app-border)] px-4 py-4 @2xl:px-7 @2xl:py-5"
        >
          {previewMode ? (
            <h2 className="min-w-0 flex-1 truncate font-display text-2xl font-semibold tracking-tight @2xl:text-3xl text-[var(--color-app-fg)]">
              {title || t('notes.untitled')}
            </h2>
          ) : (
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                markEdited();
              }}
              onBlur={() => {
                if (!saveFailed) void save();
              }}
              placeholder={t('notes.untitled')}
              aria-label={t('design.noteTitle')}
              className="w-full min-w-0 flex-1 rounded-sm bg-transparent font-display text-2xl font-semibold tracking-tight @2xl:text-3xl text-[var(--color-app-fg)] placeholder:text-[var(--color-app-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-focus)]"
            />
          )}
          <NoteEditorActions
            revision={revision}
            previewMode={previewMode}
            conflict={conflict !== null}
            dirty={dirty}
            saving={saving}
            saveFailed={saveFailed}
            onHistory={() => setHistoryOpen(true)}
            onTogglePreview={() => setPreviewMode((value) => !value)}
            onSave={() => void save()}
            onDiscard={reloadCurrent}
          />
        </div>

        {conflict ? (
          <div
            className="flex flex-col gap-3 border-b border-[var(--color-app-danger)]/25 bg-[var(--color-app-danger)]/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6"
            role="alert"
            data-note-revision-conflict
          >
            <div className="text-[var(--color-app-danger)]">
              <p className="text-sm font-medium">{t('notes.conflictTitle')}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--color-app-muted)]">
                {t('notes.conflictDescription', { revision: conflict.currentRevision })}
              </p>
            </div>
            <Button size="sm" variant="outline" data-note-recovery onClick={reloadCurrent}>
              <RefreshCw className="h-3.5 w-3.5" />
              {t('notes.loadLatest')}
            </Button>
          </div>
        ) : null}

        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-5 sm:px-7 sm:py-6">
          {previewMode ? (
            <div className="prose-voxen max-w-[75ch]">
              {content.trim() ? (
                <Markdown headingOffset={2} className="text-base leading-7 [&_p]:leading-7">
                  {content}
                </Markdown>
              ) : (
                <p className="text-[var(--color-app-muted)] italic">{t('notes.emptyContent')}</p>
              )}
            </div>
          ) : (
            <div className="min-h-[55dvh] h-full">
              <MarkdownEditor
                key={editorVersion}
                value={content}
                onChange={(v) => {
                  setContent(v);
                  markEdited();
                }}
                placeholder={t('notes.editorPlaceholder')}
              />
            </div>
          )}
        </div>
      </Card>

      <NoteHistoryDialog
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        noteId={noteId}
        currentRevision={revision}
        dirty={dirty}
        onConflict={setConflict}
        onRestored={(restored) => {
          applySaved(restored);
          setEditorVersion((value) => value + 1);
          onSaved();
        }}
      />
    </div>
  );
}
