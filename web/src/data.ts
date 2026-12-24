import type { RawWordEntry, Reciter, SurahData, SurahsIndex } from './types';

// Standard Buckwalter transliteration -> Arabic letters for Quranic Corpus roots
const BUCKWALTER_TO_ARABIC: Record<string, string> = {
  A: 'أ', b: 'ب', t: 'ت', v: 'ث', j: 'ج', H: 'ح', x: 'خ',
  d: 'د', '*': 'ذ', r: 'ر', z: 'ز', s: 'س', '$': 'ش', S: 'ص',
  D: 'ض', T: 'ط', Z: 'ظ', E: 'ع', g: 'غ', f: 'ف', q: 'ق',
  k: 'ك', l: 'ل', m: 'م', n: 'ن', h: 'ه', w: 'و', y: 'ي',
};

export function buckwalterToArabicRoot(bwRoot: string): string {
  return [...bwRoot].map((ch) => BUCKWALTER_TO_ARABIC[ch] ?? ch).join('');
}

export function formatRootLetters(arabicRoot: string): string {
  return [...arabicRoot].join(' - ');
}

const GRAMMAR_GUIDE_BY_POS: Record<string, { label: string; url: string }> = {
  Preposition: {
    label: 'Prepositions Guide',
    url: 'https://corpus.quran.com/documentation/prepositionphrase.jsp',
  },
  'Relative Pronoun': {
    label: 'Relative Clauses Guide',
    url: 'https://corpus.quran.com/documentation/subordinate.jsp',
  },
  Subordinating: {
    label: 'Subordinate Clauses Guide',
    url: 'https://corpus.quran.com/documentation/subordinate.jsp',
  },
  Pronoun: {
    label: 'Pronouns Guide',
    url: 'https://corpus.quran.com/documentation/tagset.jsp',
  },
  Demonstrative: {
    label: 'Demonstratives Guide',
    url: 'https://corpus.quran.com/documentation/tagset.jsp',
  },
  Negation: {
    label: 'Negation & Moods Guide',
    url: 'https://corpus.quran.com/documentation/mood.jsp',
  },
  Prohibition: {
    label: 'Prohibition & Moods Guide',
    url: 'https://corpus.quran.com/documentation/mood.jsp',
  },
  'Accusative Particle': {
    label: 'Particle inna Guide',
    url: 'https://corpus.quran.com/documentation/particleinna.jsp',
  },
  Conditional: {
    label: 'Conditionals Guide',
    url: 'https://corpus.quran.com/documentation/condition.jsp',
  },
  Conjunction: {
    label: 'Conjunctions Guide',
    url: 'https://corpus.quran.com/documentation/conjunction.jsp',
  },
  Restriction: {
    label: 'Exceptives (illā) Guide',
    url: 'https://corpus.quran.com/documentation/exceptive.jsp',
  },
  Exceptive: {
    label: 'Exceptives (illā) Guide',
    url: 'https://corpus.quran.com/documentation/exceptive.jsp',
  },
  Vocative: {
    label: 'Particles Guide',
    url: 'https://corpus.quran.com/documentation/tagset.jsp',
  },
  Interrogative: {
    label: 'Particles Guide',
    url: 'https://corpus.quran.com/documentation/tagset.jsp',
  },
  'Particle of Certainty': {
    label: 'Grammar Guide',
    url: 'https://corpus.quran.com/documentation/grammar.jsp',
  },
};

/** Word Grammar link + two root links (or a curated grammar article for rootless words) */
export function getWordLinks(surah: number, ayah: number, word: RawWordEntry) {
  const corpusWordUrl = `https://corpus.quran.com/wordmorphology.jsp?location=${surah}:${ayah}:${word.n}`;
  const corpusRootUrl = word.bw
    ? `https://corpus.quran.com/qurandictionary.jsp?q=${encodeURIComponent(word.bw)}`
    : null;
  const arabicRoot = word.bw ? buckwalterToArabicRoot(word.bw) : null;
  const ejtaalUrl = word.bw
    ? `https://ejtaal.net/aa/#bwq=${encodeURIComponent(word.bw)}`
    : null;
  const grammarGuide =
    !word.bw && word.pos && word.pos !== 'Initials' && word.pos !== 'Proper Noun'
      ? (GRAMMAR_GUIDE_BY_POS[word.pos] ?? {
          label: 'Grammar Guide',
          url: 'https://corpus.quran.com/documentation/grammar.jsp',
        })
      : null;

  return {
    corpusWordUrl,
    corpusRootUrl,
    ejtaalUrl,
    arabicRoot,
    grammarGuide,
  };
}

export const RECITERS: Reciter[] = [
  {
    id: 'husary',
    name: 'Mahmoud Khalil Al-Husary',
    style: 'Murattal (slow & clear)',
    folder: 'Husary_128kbps',
  },
  {
    id: 'minshawi',
    name: 'Mohamed Siddiq Al-Minshawi',
    style: 'Murattal',
    folder: 'Minshawy_Murattal_128kbps',
  },
  {
    id: 'alafasy',
    name: 'Mishary Rashid Alafasy',
    style: 'Murattal',
    folder: 'Alafasy_128kbps',
  },
];

export function getEveryAyahAudioUrl(reciter: Reciter, surah: number, ayah: number): string {
  const s = String(surah).padStart(3, '0');
  const a = String(ayah).padStart(3, '0');
  return `https://everyayah.com/data/${reciter.folder}/${s}${a}.mp3`;
}

let indexCache: SurahsIndex | null = null;
const surahCache = new Map<number, SurahData>();

const DATA_VERSION = '3';

export async function loadSurahsIndex(): Promise<SurahsIndex> {
  if (indexCache) return indexCache;
  const res = await fetch(`/data/surahs.json?v=${DATA_VERSION}`);
  if (!res.ok) throw new Error('Failed to load surah index.');
  const data = (await res.json()) as SurahsIndex;
  indexCache = data;
  return data;
}

export async function loadSurahData(surahNumber: number): Promise<SurahData> {
  const cached = surahCache.get(surahNumber);
  if (cached) return cached;
  const res = await fetch(`/data/surahs/${surahNumber}.json?v=${DATA_VERSION}`);
  if (!res.ok) throw new Error(`Failed to load Surah ${surahNumber}.`);
  const data = (await res.json()) as SurahData;
  surahCache.set(surahNumber, data);
  return data;
}

/**
 * Light strict auto-check for word-by-word answers.
 * - Normalizes case, whitespace, and outer/minor punctuation.
 * - PRESERVES articles ("the" vs "a"/"an"), pronouns, prepositions, number, and tense.
 * - Accepts exact matches against slash-separated gloss variants and with/without
 *   parenthetical clarifications (e.g., "the Book (Quran)" accepts "the book" or "the book quran").
 */
function normalizeStrict(value: string): string {
  return value
    .toLowerCase()
    .replace(/[.,!?;:'"“”‘’]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export type MatchStatus = 'empty' | 'exact' | 'mismatch';

export function checkWordAnswer(input: string, reference: string): MatchStatus {
  const userNorm = normalizeStrict(input);
  if (!userNorm) return 'empty';

  const candidates = new Set<string>();
  // Full reference normalized
  candidates.add(normalizeStrict(reference));
  // Without parenthetical notes: "of (the) Most Merciful" -> "of Most Merciful"
  const withoutParens = reference.replace(/\([^)]*\)/g, ' ');
  candidates.add(normalizeStrict(withoutParens));
  // With parentheses unwrapped: "of (the) Most Merciful" -> "of the Most Merciful"
  const unwrappedParens = reference.replace(/[()]/g, ' ');
  candidates.add(normalizeStrict(unwrappedParens));

  // Split slash alternatives on each base form
  for (const base of Array.from(candidates)) {
    if (base.includes('/')) {
      for (const part of base.split('/')) {
        const normPart = normalizeStrict(part);
        if (normPart) candidates.add(normPart);
      }
    }
  }

  return candidates.has(userNorm) ? 'exact' : 'mismatch';
}

/**
 * Splits a long ayah's word list into logical phrase chunks if requested,
 * based on common pause/punctuation marks in the word text or evenly sized chunks.
 */
const WAQF_MARKS = /[ۖۗۚۘۙۛ]/;

export function chunkWords(
  words: RawWordEntry[],
  targetMax = 10,
  hardMax = 14,
  minChunk = 4,
): RawWordEntry[][] {
  const n = words.length;
  if (n <= targetMax + 2) return [words];

  const chunks: RawWordEntry[][] = [];
  let start = 0;

  while (start < n) {
    const remaining = n - start;
    if (remaining <= targetMax + 2) {
      chunks.push(words.slice(start));
      break;
    }

    // Look for a waqf mark between start + minChunk - 1 and start + hardMax - 1
    const upper = Math.min(start + hardMax, n - 1);
    const candidates: number[] = [];
    for (let i = start + minChunk - 1; i < upper; i++) {
      if (WAQF_MARKS.test(words[i].ar)) {
        candidates.push(i);
      }
    }

    if (candidates.length > 0) {
      // Prefer candidates that don't leave a tiny tail (< minChunk words)
      const good = candidates.filter((i) => n - (i + 1) === 0 || n - (i + 1) >= minChunk);
      const pool = good.length > 0 ? good : candidates;
      // Pick the waqf mark closest to targetMax
      const cut = pool.reduce((best, i) =>
        Math.abs(i - start + 1 - targetMax) < Math.abs(best - start + 1 - targetMax)
          ? i
          : best,
      );
      chunks.push(words.slice(start, cut + 1));
      start = cut + 1;
    } else if (remaining <= hardMax * 2 - 4) {
      // No waqf mark in range: split remaining words evenly
      const mid = Math.ceil(remaining / 2);
      chunks.push(words.slice(start, start + mid));
      start += mid;
    } else {
      chunks.push(words.slice(start, start + targetMax));
      start += targetMax;
    }
  }

  // Eliminate tiny trailing chunks (<= 3 words) by merging or rebalancing
  if (chunks.length > 1 && chunks[chunks.length - 1].length < minChunk) {
    const last = chunks[chunks.length - 1];
    const prev = chunks[chunks.length - 2];
    if (prev.length + last.length <= hardMax + 1) {
      chunks[chunks.length - 2] = [...prev, ...last];
      chunks.pop();
    } else {
      const combined = [...prev, ...last];
      const mid = Math.ceil(combined.length / 2);
      chunks[chunks.length - 2] = combined.slice(0, mid);
      chunks[chunks.length - 1] = combined.slice(mid);
    }
  }

  return chunks;
}
