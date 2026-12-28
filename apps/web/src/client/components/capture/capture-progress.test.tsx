import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { CaptureProgress } from './capture-progress';

test('capture progress exposes the reported value and leaves unknown progress indeterminate', () => {
  function render(percent: number | null): string {
    return renderToStaticMarkup(
      <CaptureProgress label="Reading" stage="Extracting" percent={percent} />,
    );
  }
  expect(render(null)).not.toContain('aria-valuenow');
  expect(render(null)).toContain('Extracting');
  expect(render(0)).toContain('aria-valuenow="0"');
  expect(render(0)).toContain('width:0%');
  expect(render(81.3)).toContain('aria-valuenow="81"');
  expect(render(105)).toContain('aria-valuenow="100"');
  expect(render(-1)).toContain('aria-valuenow="0"');
});
