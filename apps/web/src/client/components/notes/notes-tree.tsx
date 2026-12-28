import { useMemo, useState } from 'react';
import { formatDateTime, formatRelative } from '../../lib/format';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, FileText, Folder, Trash2 } from '@/components/ui/icons';
import { cn } from '../../lib/utils';
import { useNotes, withoutNoteSubtree, type NoteListItem } from '../../lib/use-notes';
import { useI18n } from '../../lib/i18n';
import { ConfirmDialog } from '../ui/confirm-dialog';

interface Props {
  activeId?: string;
  variant?: 'sidebar' | 'card';
}

export function NotesTree({ activeId, variant = 'card' }: Props): React.ReactElement {
  const { notes, loading, remove } = useNotes();
  const { t } = useI18n();
  const [pendingDelete, setPendingDelete] = useState<NoteListItem | null>(null);
  const navigate = useNavigate();

  const rootNotes = useMemo(() => notes.filter((n) => n.parentId === null), [notes]);
  const childrenByParent = useMemo(() => {
    const m = new Map<string, NoteListItem[]>();
    for (const n of notes) {
      if (n.parentId) {
        const arr = m.get(n.parentId) ?? [];
        arr.push(n);
        m.set(n.parentId, arr);
      }
    }
    return m;
  }, [notes]);

  async function confirmDelete(): Promise<void> {
    if (!pendingDelete) return;
    const removesActive =
      activeId &&
      notes.some((note) => note.id === activeId) &&
      !withoutNoteSubtree(notes, pendingDelete.id).some((note) => note.id === activeId);
    const ok = await remove(pendingDelete.id);
    if (ok && removesActive) {
      navigate('/notas', { replace: true, state: { deletedNoteId: activeId } });
    }
  }

  if (loading && notes.length === 0) {
    return (
      <div
        className={cn(
          'px-3 py-6 text-center text-xs text-[var(--color-app-muted)]',
          variant === 'sidebar' && 'text-[11px]',
        )}
      >
        {t('common.loading')}
      </div>
    );
  }

  if (notes.length === 0) {
    return (
      <div className="px-3 py-8 text-center space-y-2">
        <FileText className="mx-auto h-5 w-5 text-[var(--color-app-muted)]" />
        <p className="text-xs text-[var(--color-app-muted)] leading-relaxed">
          {t('notes.emptyTree')}
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-0.5">
        {rootNotes.map((n) => (
          <TreeNode
            key={n.id}
            node={n}
            childrenByParent={childrenByParent}
            activeId={activeId}
            onDelete={(node) => setPendingDelete(node)}
            level={0}
            variant={variant}
          />
        ))}
      </div>
      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={
          pendingDelete?.kind === 'FOLDER'
            ? t('notes.deleteFolderTitle')
            : t('notes.deleteNoteTitle')
        }
        description={
          pendingDelete?.kind === 'FOLDER'
            ? t('notes.deleteFolderDescription')
            : t('notes.deleteNoteDescription')
        }
        confirmLabel={t('common.delete')}
        variant="destructive"
        onConfirm={confirmDelete}
      />
    </>
  );
}

function TreeNode({
  node,
  childrenByParent,
  activeId,
  onDelete,
  level,
  variant,
}: {
  node: NoteListItem;
  childrenByParent: Map<string, NoteListItem[]>;
  activeId?: string;
  onDelete: (n: NoteListItem) => void;
  level: number;
  variant: 'sidebar' | 'card';
}): React.ReactElement {
  const { locale, t } = useI18n();
  const children = childrenByParent.get(node.id) ?? [];
  const [expanded, setExpanded] = useState(true);
  const isActive = activeId === node.id;
  const list = variant === 'card';
  const updated = new Date(node.updatedAt);
  const row = cn(
    'flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg py-2 pr-1 text-left focus-visible:ring-inset',
    list ? 'text-[15px] font-medium sm:gap-3' : 'text-sm',
  );

  return (
    <div>
      <div
        className={cn(
          'group flex min-w-0 items-center gap-1 rounded-lg pr-1 transition-colors motion-reduce:transition-none',
          isActive
            ? 'bg-[var(--color-accent-primary-soft)] text-[var(--color-accent-primary)]'
            : 'hover:bg-[var(--color-app-surface)] focus-within:bg-[var(--color-app-surface)]',
          list && 'py-1.5',
        )}
        style={{ paddingLeft: 8 + Math.min(level, 6) * 14 }}
      >
        {node.kind === 'FOLDER' ? (
          <button
            type="button"
            className={row}
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
          >
            <ChevronRight
              className={cn(
                'h-3.5 w-3.5 shrink-0 text-[var(--color-app-muted)] transition-transform motion-reduce:transition-none',
                expanded && 'rotate-90',
              )}
            />
            <Folder className="h-4 w-4 shrink-0 text-[var(--color-app-warning-fg)]" />
            <span className="truncate" title={node.title}>
              {node.title}
            </span>
            <span className="text-xs tabular-nums text-[var(--color-app-muted)]">
              {children.length}
            </span>
          </button>
        ) : (
          <Link
            className={row}
            to={`/notas/${node.id}`}
            aria-current={isActive ? 'page' : undefined}
            aria-label={node.title}
            title={node.title}
          >
            <FileText
              className={cn(
                'h-4 w-4 shrink-0',
                level > 0 && 'ml-5',
                !isActive && 'text-[var(--color-app-muted)]',
              )}
            />
            <span className="min-w-0 flex-1 truncate">{node.title}</span>
            {list && (
              <time
                dateTime={node.updatedAt}
                title={formatDateTime(updated, locale)}
                className="hidden text-xs font-normal text-[var(--color-app-muted)] sm:inline"
              >
                {formatRelative(updated, locale)}
              </time>
            )}
          </Link>
        )}
        <button
          type="button"
          onClick={() => onDelete(node)}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-[var(--color-app-muted)] transition-colors hover:text-[var(--color-app-danger)] pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100 motion-reduce:transition-none"
          aria-label={`${t('common.delete')} ${node.title}`}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
      {node.kind === 'FOLDER' &&
        expanded &&
        children.map((child) => (
          <TreeNode
            key={child.id}
            node={child}
            childrenByParent={childrenByParent}
            activeId={activeId}
            onDelete={onDelete}
            level={level + 1}
            variant={variant}
          />
        ))}
    </div>
  );
}
