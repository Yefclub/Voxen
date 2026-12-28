import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from '../../lib/i18n';
import { NoteEditorActions } from './note-editor-actions';

function render(state: Partial<React.ComponentProps<typeof NoteEditorActions>>): string {
  return renderToStaticMarkup(
    <I18nProvider>
      <NoteEditorActions
        revision={4}
        previewMode
        dirty={false}
        conflict={false}
        saving={false}
        saveFailed={false}
        onHistory={() => {}}
        onTogglePreview={() => {}}
        onSave={() => {}}
        onDiscard={() => {}}
        {...state}
      />
    </I18nProvider>,
  );
}

test('a clean preview keeps edit and history available without a redundant save action', () => {
  const view = render({});
  expect(view).toContain('role="status"');
  expect(view).toContain('Rev. 4');
  expect(view).toContain('Editar');
  expect(view).toContain('Histórico');
  expect(view).not.toContain('Salvar');
  expect(view).not.toContain('Descartar alterações');
});

test('a failed save is still actionable when previewing a pending draft', () => {
  const retry = render({ dirty: true, saveFailed: true });
  expect(retry).toContain('Falha ao salvar.');
  expect(retry).toContain('Tentar novamente');
  expect(retry).toContain('Descartar alterações');
  expect(render({ dirty: true, saving: true })).not.toContain('Tentar novamente');
});
