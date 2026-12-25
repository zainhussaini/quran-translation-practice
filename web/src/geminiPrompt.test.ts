import { describe, expect, it } from 'vitest';
import { buildAyahGeminiPrompt, buildWordGeminiPrompt } from './geminiPrompt';
import type { AyahEntry, TranslationEdition } from './types';

const SAMPLE_TRANSLATIONS: TranslationEdition[] = [
  { id: 'sahih', label: 'Sahih International' },
  { id: 'qarai', label: 'Ali Quli Qarai (Literal)' },
];

const SAMPLE_AYAH: AyahEntry = {
  n: 2,
  ar: 'ذَٰلِكَ ٱلۡكِتَٰبُ لَا رَيۡبَۛ فِيهِۛ هُدٗى لِّلۡمُتَّقِينَ',
  w: [
    {
      n: 1,
      ar: 'ذَٰلِكَ',
      tr: 'That',
      lem: '*a`lik',
      pos: 'Demonstrative',
      grammar: 'Demonstrative · masc. sing.',
    },
    {
      n: 7,
      ar: 'لِّلْمُتَّقِينَ',
      tr: 'for the God-conscious',
      bw: 'wqy',
      arRoot: 'وقي',
      pos: 'Noun',
      form: 'Form VIII',
      grammar: 'Noun · Form VIII · active participle · masc. pl.',
    },
  ],
  t: {
    sahih: 'This is the Book about which there is no doubt, a guidance for those conscious of Allah -',
    qarai: 'This is the Book, there is no doubt in it, a guidance to the Godwary,',
  },
};

describe('buildWordGeminiPrompt', () => {
  it('includes Hawramani and Corpus links for rooted words with no attempt', () => {
    const prompt = buildWordGeminiPrompt({
      surah: 2,
      ayah: SAMPLE_AYAH,
      word: SAMPLE_AYAH.w[1],
    });
    expect(prompt).toContain('Quran 2:2, word #7 (2:2:7)');
    expect(prompt).toContain('Root: و - ق - ي');
    expect(prompt).toContain('https://corpus.quran.com/wordmorphology.jsp?location=2:2:7');
    expect(prompt).toContain('https://corpus.quran.com/qurandictionary.jsp?q=wqy');
    expect(prompt).toContain('https://arabiclexicon.hawramani.com/%D9%88%D9%82%D9%8A/');
    expect(prompt).toContain('Reference translation (Sahih International):');
    expect(prompt).toContain("I'm unfamiliar with لِّلْمُتَّقِينَ");
  });

  it('omits root links for rootless words and evaluates user attempt when provided', () => {
    const prompt = buildWordGeminiPrompt({
      surah: 2,
      ayah: SAMPLE_AYAH,
      word: SAMPLE_AYAH.w[0],
      userTranslation: 'that',
    });
    expect(prompt).not.toContain('Root dictionary reference:');
    expect(prompt).not.toContain('arabiclexicon.hawramani.com');
    expect(prompt).toContain('My translation attempt for this word: "that"');
    expect(prompt).toContain('Evaluate my translation ("that") against the app gloss ("That")');
  });
});

describe('buildAyahGeminiPrompt', () => {
  it('includes draft and word-by-word breakdown when userDraft is provided', () => {
    const prompt = buildAyahGeminiPrompt({
      surah: 2,
      ayah: SAMPLE_AYAH,
      translations: SAMPLE_TRANSLATIONS,
      userDraft: 'That is the Book, no doubt in it.',
    });
    expect(prompt).toContain('My draft translation:');
    expect(prompt).toContain('Word-by-word morphology & glosses:');
    expect(prompt).toContain('7. لِّلْمُتَّقِينَ');
  });

  it('asks for general grammatical breakdown when no draft is provided', () => {
    const prompt = buildAyahGeminiPrompt({
      surah: 2,
      ayah: SAMPLE_AYAH,
      translations: SAMPLE_TRANSLATIONS,
    });
    expect(prompt).not.toContain('My draft translation:');
    expect(prompt).toContain('Sahih International:');
    expect(prompt).toContain('key grammatical structures');
  });
});
