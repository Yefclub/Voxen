import { describe, expect, test } from 'bun:test';
import { libraryReturnTo } from './reader-navigation';

describe('library return from the reader', () => {
  test('preserves search, filters and pagination without interpreting the query', () => {
    const href = '/transcricoes?q=vida%20urbana&folder=abc&tag=a%23b&page=3';
    expect(libraryReturnTo(href)).toBe(href);
  });

  test('falls back to the library for direct visits and unrelated routes', () => {
    for (const invalid of [
      undefined,
      null,
      { pathname: '/transcricoes' },
      '//example.com/transcricoes',
      'https://example.com/transcricoes',
      '/transcricoes/123',
      '/transcricoes-extra',
      '/transcricoes?test#different-view',
      '/conta',
    ]) {
      expect(libraryReturnTo(invalid)).toBe('/transcricoes');
    }
  });
});
