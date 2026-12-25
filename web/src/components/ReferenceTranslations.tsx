import { buildAyahGeminiPrompt } from '../geminiPrompt';
import type { AyahEntry, TranslationEdition } from '../types';
import { AskGeminiButton } from './AskGeminiButton';

interface ReferenceTranslationsProps {
  surah: number;
  ayah: AyahEntry;
  translations: TranslationEdition[];
}

export function ReferenceTranslations({
  surah,
  ayah,
  translations,
}: ReferenceTranslationsProps) {
  return (
    <div className="comparison-card">
      <h3>Reference Translations</h3>
      {translations.length > 0 && ayah.t ? (
        translations.map((ed) => (
          <div className="translation-entry" key={ed.id}>
            <span className="translation-edition">{ed.label}</span>
            <p className="translation-body">{ayah.t?.[ed.id]}</p>
          </div>
        ))
      ) : (
        <p className="translation-body">
          {ayah.w.map((w) => w.tr).join(' ')}
        </p>
      )}
      <div className="word-links" style={{ paddingTop: '6px' }}>
        <a
          href={`https://quran.com/${surah}/${ayah.n}?translations=131`}
          target="_blank"
          rel="noopener noreferrer"
          className="ext-link"
        >
          Read The Clear Quran (Mustafa Khattab) on Quran.com ↗
        </a>
        <AskGeminiButton
          label="Ask Gemini about this ayah ↗"
          title="Copy ayah & translations prompt to clipboard and open Gemini"
          getPrompt={() =>
            buildAyahGeminiPrompt({
              surah,
              ayah,
              translations,
            })
          }
        />
      </div>
    </div>
  );
}
