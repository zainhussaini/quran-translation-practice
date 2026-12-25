import { getWordLinks } from '../data';
import { buildWordGeminiPrompt } from '../geminiPrompt';
import type { AyahEntry, RawWordEntry } from '../types';
import { AskGeminiButton } from './AskGeminiButton';

interface WordLinksProps {
  surah: number;
  ayah: AyahEntry;
  word: RawWordEntry;
  userTranslation?: string;
}

export function WordLinks({ surah, ayah, word, userTranslation }: WordLinksProps) {
  const { corpusWordUrl, corpusRootUrl, ejtaalUrl, arabicRoot } = getWordLinks(
    surah,
    ayah.n,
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
      <AskGeminiButton
        label="Ask Gemini ↗"
        title="Copy word & grammar prompt to clipboard and open Gemini"
        getPrompt={() =>
          buildWordGeminiPrompt({
            surah,
            ayah,
            word,
            userTranslation,
          })
        }
      />
    </div>
  );
}
