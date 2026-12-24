import { getWordLinks } from '../data';
import type { RawWordEntry } from '../types';

interface WordLinksProps {
  surah: number;
  ayah: number;
  word: RawWordEntry;
}

export function WordLinks({ surah, ayah, word }: WordLinksProps) {
  const { corpusWordUrl, corpusRootUrl, ejtaalUrl, arabicRoot, grammarGuide } = getWordLinks(
    surah,
    ayah,
    word,
  );

  return (
    <div className="word-links">
      <a
        href={corpusWordUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="ext-link"
      >
        Word Grammar ↗
      </a>
      {corpusRootUrl && (
        <a
          href={corpusRootUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ext-link"
        >
          Quranic Corpus ({arabicRoot}) ↗
        </a>
      )}
      {ejtaalUrl && (
        <a
          href={ejtaalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ext-link"
        >
          Arabic Almanac ({arabicRoot}) ↗
        </a>
      )}
      {grammarGuide && (
        <a
          href={grammarGuide.url}
          target="_blank"
          rel="noopener noreferrer"
          className="ext-link"
        >
          {grammarGuide.label} ↗
        </a>
      )}
    </div>
  );
}
