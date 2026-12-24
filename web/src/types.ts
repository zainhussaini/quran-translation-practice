export interface SurahMeta {
  number: number;
  name: string;
  ayahCount: number;
}

export interface TranslationEdition {
  id: string;
  label: string;
}

export interface SurahsIndex {
  surahs: SurahMeta[];
  translations: TranslationEdition[];
}

export interface RawWordEntry {
  n: number;
  ar: string;
  tr: string;
  bw?: string;
  arRoot?: string;
  lem?: string;
  tag?: string;
  pos?: string;
  form?: string;
  tense?: string;
  grammar?: string;
}

export interface AyahEntry {
  n: number;
  ar: string;
  w: RawWordEntry[];
  t?: Record<string, string>;
}

export interface SurahData {
  number: number;
  name: string;
  ayahCount: number;
  ayahs: AyahEntry[];
}

export type PracticeMode = 'word' | 'ayah' | 'audio';

export interface Reciter {
  id: string;
  name: string;
  style: string;
  folder: string;
}
