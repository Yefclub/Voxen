import { useState } from 'react';
import { Check, Clock, Eye, Loader2, Pencil, Save } from '@/components/ui/icons';
import { useI18n } from '../../lib/i18n';
import { Button } from '../ui/button';
import { ConfirmDialog } from '../ui/confirm-dialog';

interface NoteEditorActionsProps {
  revision: number;
  previewMode: boolean;
  conflict: boolean;
  dirty: boolean;
  saving: boolean;
  saveFailed: boolean;
  onHistory: () => void;
  onTogglePreview: () => void;
  onSave: () => void;
  onDiscard: () => void;
}

export function NoteEditorActions({
  revision,
  previewMode,
  conflict,
  dirty,
  saving,
  saveFailed,
  onHistory,
  onTogglePreview,
  onSave,
  onDiscard,
}: NoteEditorActionsProps): React.ReactElement {
  const { t } = useI18n();
  const [discardOpen, setDiscardOpen] = useState(false);
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      <span role="status" className="inline-flex items-center text-xs font-medium tabular-nums">
        {conflict ? (
          <span className="text-[var(--color-app-danger)]">{t('notes.conflict')}</span>
        ) : saving ? (
          <span className="inline-flex items-center gap-1.5 text-[var(--color-app-muted)]">
            <Loader2 className="h-3 w-3 animate-spin motion-reduce:animate-none" />{' '}
            {t('common.saving')}
          </span>
        ) : saveFailed ? (
          <span className="text-[var(--color-app-danger)]">{t('notes.saveError')}</span>
        ) : dirty ? (
          <span className="text-[var(--color-app-warning-fg)]">{t('notes.pending')}</span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[var(--color-app-success-fg)]">
            <Check className="size-3.5" />
            {t('common.saved')}
          </span>
        )}
      </span>
      <span className="mr-auto shrink-0 text-xs tabular-nums text-[var(--color-app-muted)]">
        {t('notes.revisionLabel', { revision })}
      </span>
      <div className="flex w-full min-w-0 flex-wrap items-center gap-1 @xl:w-auto">
        <Button className="px-2" size="sm" variant="ghost" onClick={onHistory}>
          <Clock className="h-3.5 w-3.5" />
          {t('notes.history')}
        </Button>
        <Button
          className="px-2.5"
          size="sm"
          variant={previewMode && !dirty ? 'primary' : 'ghost'}
          onClick={onTogglePreview}
        >
          {previewMode ? (
            <>
              <Pencil className="h-3.5 w-3.5" />
              {t('notes.edit')}
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" />
              {t('notes.preview')}
            </>
          )}
        </Button>
        {saveFailed && (
          <>
            <Button variant="ghost" size="sm" onClick={() => setDiscardOpen(true)}>
              {t('notes.discard')}
            </Button>
            <ConfirmDialog
              open={discardOpen}
              onOpenChange={setDiscardOpen}
              title={t('notes.discardTitle')}
              description={t('notes.discardDescription')}
              confirmLabel={t('notes.discard')}
              variant="destructive"
              onConfirm={onDiscard}
            />
          </>
        )}
        {(!previewMode || dirty) && (
          <Button
            className="px-2.5"
            size="sm"
            variant={dirty ? 'primary' : 'outline'}
            data-note-recovery={saveFailed || undefined}
            onClick={onSave}
            disabled={!dirty || saving || conflict}
          >
            <Save className="h-3.5 w-3.5" />
            {saveFailed ? t('common.fetchErrorRetry') : t('common.save')}
          </Button>
        )}
      </div>
    </div>
  );
}
