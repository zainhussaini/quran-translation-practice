import { buckwalterToArabicRoot, formatRootLetters, getWordLinks } from './data';
import type { AyahEntry, RawWordEntry, TranslationEdition } from './types';

const GEMINI_APP_URL = 'https://gemini.google.com/app';

function formatGrammar(word: RawWordEntry): string | null {
  if (word.grammar) return word.grammar;
  const bits = [word.pos, word.form, word.tense].filter(Boolean);
  return bits.length > 0 ? bits.join(' · ') : null;
}

export interface WordPromptOptions {
  surah: number;
  ayah: AyahEntry;
  word: RawWordEntry;
  userTranslation?: string;
}

export function buildWordGeminiPrompt({
  surah,
  ayah,
  word,
  userTranslation,
}: WordPromptOptions): string {
  const location = `${surah}:${ayah.n}:${word.n}`;
  const { corpusWordUrl, corpusRootUrl, arabicRoot } = getWordLinks(
    surah,
    ayah.n,
    word,
  );
  const grammar = formatGrammar(word);
  const sahih = ayah.t?.sahih;
  const attempt = userTranslation?.trim();

  const lines: string[] = [
    `I'm studying Quranic Arabic on Quran ${surah}:${ayah.n}, word #${word.n} (${location}).`,
    '',
    `Full ayah (${surah}:${ayah.n}):`,
    ayah.ar,
    '',
    `Word (${location}): ${word.ar}`,
  ];

  if (grammar) lines.push(`Grammar: ${grammar}`);
  if (arabicRoot) lines.push(`Root: ${formatRootLetters(arabicRoot)}`);
  if (word.lem) lines.push(`Lemma: ${word.lem}`);
  lines.push(`App gloss: "${word.tr}"`);
  if (sahih) lines.push(`Reference translation (Sahih International): "${sahih}"`);

  lines.push('');
  lines.push(`Morphology reference: ${corpusWordUrl}`);
  if (corpusRootUrl) lines.push(`Root dictionary reference: ${corpusRootUrl}`);
  if (arabicRoot) {
    lines.push(
      `Classical Arabic Lexicon (Lane's Lexicon, Lisan al-Arab, Mufradat): https://arabiclexicon.hawramani.com/${encodeURIComponent(arabicRoot)}/`,
    );
  }

  lines.push('');
  if (attempt) {
    lines.push(`My translation attempt for this word: "${attempt}"`);
    lines.push(
      `Question: Evaluate my translation ("${attempt}") against the app gloss ("${word.tr}") and the full ayah. Explain the Classical Arabic grammar, root/etymology, and any nuances concisely.`,
    );
  } else {
    lines.push(
      `Question: I'm unfamiliar with ${word.ar}. Please explain it from a Classical Arabic perspective—its root meaning and etymology (e.g., Lane's Lexicon / classical usage), how its morphological form and affixes shape the meaning, and how it fits into this ayah.`,
    );
  }

  return lines.join('\n');
}

export interface AyahPromptOptions {
  surah: number;
  ayah: AyahEntry;
  translations: TranslationEdition[];
  userDraft?: string;
}

export function buildAyahGeminiPrompt({
  surah,
  ayah,
  translations,
  userDraft,
}: AyahPromptOptions): string {
  const draft = userDraft?.trim();
  const lines: string[] = [
    draft
      ? `I practiced translating Quran ${surah}:${ayah.n} and want feedback on my draft.`
      : `I'm studying Quran ${surah}:${ayah.n}.`,
    '',
    `Arabic (${surah}:${ayah.n}):`,
    ayah.ar,
  ];

  if (draft) {
    lines.push('');
    lines.push('My draft translation:');
    lines.push(`"${draft}"`);
  }

  if (translations.length > 0 && ayah.t) {
    lines.push('');
    lines.push('Reference translations:');
    for (const ed of translations) {
      const text = ayah.t[ed.id];
      if (text) lines.push(`- ${ed.label}: "${text}"`);
    }
  }

  if (draft) {
    lines.push('');
    lines.push('Word-by-word morphology & glosses:');
    for (const w of ayah.w) {
      const meta: string[] = [];
      const grammar = formatGrammar(w);
      if (grammar) meta.push(grammar);
      if (w.bw) meta.push(`root: ${formatRootLetters(buckwalterToArabicRoot(w.bw))}`);
      const metaStr = meta.length > 0 ? ` (${meta.join(', ')})` : '';
      lines.push(`${w.n}. ${w.ar}${metaStr} — "${w.tr}"`);
    }
    lines.push('');
    lines.push(
      'Compare my draft against the Arabic grammar and reference translations. Highlight what I got right, any grammatical or classical Arabic nuances I missed, and any phrasing improvements.',
    );
  } else {
    lines.push('');
    lines.push(
      "Please break down the key grammatical structures (i'rab, verb forms, particles, and notable classical Arabic or rhetorical choices) in this ayah concisely.",
    );
  }

  return lines.join('\n');
}

function legacyCopy(text: string): boolean {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export async function copyPromptAndOpenGemini(prompt: string): Promise<{
  copied: boolean;
  opened: boolean;
}> {
  let copied = false;
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(prompt);
      copied = true;
    } catch {
      copied = legacyCopy(prompt);
    }
  } else {
    copied = legacyCopy(prompt);
  }

  const win = window.open(GEMINI_APP_URL, '_blank', 'noopener,noreferrer');
  return { copied, opened: Boolean(win) };
}
