import { readFileSync } from 'node:fs';
import { expect, test } from 'bun:test';
import { themeColor } from '../src/client/lib/theme';
import { resolveGraphPalette } from '../src/client/lib/graph-model';
import { renderPreviewSvg } from '../src/lib/preview-art';

function luminance(hex: string): number {
  const channels = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4));
  return channels[0]! * 0.2126 + channels[1]! * 0.7152 + channels[2]! * 0.0722;
}
function contrast(a: string, b: string) {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
const css = readFileSync(new URL('../src/client/index.css', import.meta.url), 'utf8');
for (const theme of ['dark', 'light'] as const) {
  test('workspace hierarchy and theme parity in ' + theme, () => {
    const block = css
      .split(theme === 'dark' ? '@theme {' : "[data-theme='light'] {")[1]!
      .split('}')[0]!;
    const token = (key: string) =>
      block.match(new RegExp('--color-' + key + ': (#[a-f0-9]{6});'))![1]!;
    expect(contrast(token('app-action'), token('app-action-ink'))).toBeGreaterThanOrEqual(4.5);
    const ground = token('app-bg');
    expect(themeColor(theme)).toBe(ground);
    expect(resolveGraphPalette(theme)).toMatchObject({ canvas: ground });
    expect(token('accent-primary')).not.toBe(token('app-success-fg'));
    for (const surface of ['app-bg', 'app-bg-elevated', 'app-surface', 'app-surface-hover']) {
      for (const text of [
        'app-fg',
        'app-muted',
        'app-subtle',
        'accent-primary',
        'app-success-fg',
        'app-danger',
        'app-warning-fg',
      ]) {
        expect(
          contrast(token(surface), token(text)),
          surface + ' / ' + text,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
    expect(contrast(token('app-border-strong'), token('app-bg-elevated'))).toBeGreaterThanOrEqual(
      3,
    );
  });
}
test('cover artwork is deterministic, source specific and contains no executable markup', () => {
  const title = 'A & B <script>alert("title")</script>';
  const cover = renderPreviewSvg(title, 'WEB');
  expect(cover).toContain('A &amp; B &lt;script&gt;');
  expect(cover).not.toMatch(/<script|foreignObject|<image|<text|https:|javascript:/i);
  expect(cover).toEqual(renderPreviewSvg(title, 'WEB'));
  expect(cover).not.toEqual(renderPreviewSvg(title, 'YOUTUBE'));
});
