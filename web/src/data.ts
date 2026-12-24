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

/** Two root links per word (Quranic Corpus + Arabic Almanac / Ejtaal) + Word Grammar */
export function getWordLinks(surah: number, ayah: number, word: RawWordEntry) {
  const corpusWordUrl = `https://corpus.quran.com/wordmorphology.jsp?location=${surah}:${ayah}:${word.n}`;
  const corpusRootUrl = word.bw
    ? `https://corpus.quran.com/qurandictionary.jsp?q=${encodeURIComponent(word.bw)}`
    : null;
  const arabicRoot = word.bw ? buckwalterToArabicRoot(word.bw) : null;
  const ejtaalUrl = word.bw
    ? `https://ejtaal.net/aa/#bwq=${encodeURIComponent(word.bw)}`
    : null;

  return {
    corpusWordUrl,
    corpusRootUrl,
    ejtaalUrl,
    arabicRoot,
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

export async function loadSurahsIndex(): Promise<SurahsIndex> {
  if (indexCache) return indexCache;
  const res = await fetch('/data/surahs.json');
  if (!res.ok) throw new Error('Failed to load surah index.');
  const data = (await res.json()) as SurahsIndex;
  indexCache = data;
  return data;
}

export async function loadSurahData(surahNumber: number): Promise<SurahData> {
  const cached = surahCache.get(surahNumber);
  if (cached) return cached;
  const res = await fetch(`/data/surahs/${surahNumber}.json`);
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

export function chunkWords(words: RawWordEntry[], maxChunkSize = 10): RawWordEntry[][] {
  if (words.length <= maxChunkSize) return [words];

  const chunks: RawWordEntry[][] = [];
  let current: RawWordEntry[] = [];

  for (const word of words) {
    current.push(word);
    const hasPause = WAQF_MARKS.test(word.ar);
    if ((hasPause && current.length >= 4) || current.length >= maxChunkSize) {
      chunks.push(current);
      current = [];
    }
  }
  if (current.length > 0) {
    // Merge tiny trailing fragment into previous chunk if reasonable
    if (current.length <= 2 && chunks.length > 0 && chunks[chunks.length - 1].length + current.length <= maxChunkSize + 2) {
      chunks[chunks.length - 1].push(...current);
    } else {
      chunks.push(current);
    }
  }
  return chunks;
}
