import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { TranscriptFlowBlock, TranscriptSummaryBlock } from './transcript-derived-content';

test('a document without generated content or generation controls has no empty tools', () => {
  for (const missing of [null, '', '   ']) {
    expect(
      renderToStaticMarkup(
        <>
          <TranscriptSummaryBlock summary={missing} generating={false} t={(key) => key} />
          <TranscriptFlowBlock flowchart={missing} generating={false} t={(key) => key} />
        </>,
      ),
    ).toBe('');
  }
});

test('available summary still has readable content and a copy control', () => {
  const html = renderToStaticMarkup(
    <TranscriptSummaryBlock summary="Connected sources" generating={false} t={(key) => key} />,
  );
  expect(html).toContain('Connected sources');
  expect(html).toContain('library.copySummary');
});
