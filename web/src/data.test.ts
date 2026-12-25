import { describe, expect, it } from 'vitest';
import { buckwalterToArabicRoot, checkWordAnswer, chunkWords } from './data';
import type { RawWordEntry } from './types';

describe('buckwalterToArabicRoot', () => {
  it('converts standard Buckwalter roots to Arabic', () => {
    expect(buckwalterToArabicRoot('kyl')).toBe('كيل');
    expect(buckwalterToArabicRoot('wqy')).toBe('وقي');
    expect(buckwalterToArabicRoot('Alh')).toBe('أله');
    expect(buckwalterToArabicRoot('*kr')).toBe('ذكر');
  });
});

describe('checkWordAnswer', () => {
  it('returns empty for blank input', () => {
    expect(checkWordAnswer('   ', 'the Book')).toBe('empty');
  });

  it('normalizes case and punctuation while preserving articles', () => {
    expect(checkWordAnswer('the book!', 'The Book')).toBe('exact');
    expect(checkWordAnswer('a book', 'the book')).toBe('mismatch');
  });

  it('handles parenthetical clarifications and slash alternatives', () => {
    expect(checkWordAnswer('of Most Merciful', 'of (the) Most Merciful')).toBe('exact');
    expect(checkWordAnswer('of the Most Merciful', 'of (the) Most Merciful')).toBe('exact');
    expect(checkWordAnswer('by', 'in / with / by')).toBe('exact');
    expect(checkWordAnswer('with', 'in / with / by')).toBe('exact');
  });
});

describe('chunkWords', () => {
  const makeWords = (count: number, waqfAt: number[] = []): RawWordEntry[] =>
    Array.from({ length: count }, (_, i) => ({
      n: i + 1,
      ar: waqfAt.includes(i + 1) ? `كلمةۖ` : `كلمة`,
      tr: 'word',
    }));

  it('keeps short ayahs as a single chunk', () => {
    const chunks = chunkWords(makeWords(12), 10);
    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toHaveLength(12);
  });

  it('splits long ayahs near waqf marks without leaving tiny trailing chunks', () => {
    const chunks = chunkWords(makeWords(18, [8]), 10);
    expect(chunks).toHaveLength(2);
    expect(chunks[0]).toHaveLength(8);
    expect(chunks[1]).toHaveLength(10);
  });
});
