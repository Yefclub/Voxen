import { Check, Clock, Eye, Loader2, Pencil, Save } from '@/components/ui/icons';
import { useI18n } from '../../lib/i18n';
import { Button } from '../ui/button';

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
}: NoteEditorActionsProps): React.ReactElement {
  const { t } = useI18n();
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
        {(!previewMode || dirty) && (
          <Button
            className="px-2.5"
            size="sm"
            variant={dirty ? 'primary' : 'outline'}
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
