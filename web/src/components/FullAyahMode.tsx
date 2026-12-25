import { useEffect, useState } from 'react';
import { buildAyahGeminiPrompt } from '../geminiPrompt';
import type { AyahEntry, TranslationEdition } from '../types';
import { AskGeminiButton } from './AskGeminiButton';
import { ReferenceTranslations } from './ReferenceTranslations';
import { WordLinks } from './WordLinks';

interface FullAyahModeProps {
  surah: number;
  ayah: AyahEntry;
  translations: TranslationEdition[];
}

export function FullAyahMode({ surah, ayah, translations }: FullAyahModeProps) {
  const [draft, setDraft] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [showWordBreakdown, setShowWordBreakdown] = useState(false);

  useEffect(() => {
    setDraft('');
    setRevealed(false);
    setShowWordBreakdown(false);
  }, [surah, ayah.n]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="draft-card">
        <label htmlFor="full-ayah-draft" className="draft-label">
          Your translation of {surah}:{ayah.n}
        </label>
        <textarea
          id="full-ayah-draft"
          className="draft-textarea"
          placeholder="Write your full translation of the ayah here before revealing the reference translations…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <div className="toolbar-actions" style={{ justifyContent: 'space-between' }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setDraft('');
              setRevealed(false);
              setShowWordBreakdown(false);
            }}
          >
            Clear
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setRevealed((v) => !v)}
          >
            {revealed ? 'Hide Translations' : 'Compare Translations'}
          </button>
        </div>
      </div>

      {revealed && (
        <>
          <div className="comparison-grid">
            <div className="comparison-card">
              <h3>Your Draft</h3>
              <p className="user-draft-display">
                {draft.trim() || '(No draft entered — compare the translations directly.)'}
              </p>
              {draft.trim() && (
                <div className="word-links" style={{ marginTop: 'auto', paddingTop: '8px' }}>
                  <AskGeminiButton
                    label="Ask Gemini to review my draft ↗"
                    title="Copy draft, reference translations, and word morphology to clipboard and open Gemini"
                    getPrompt={() =>
                      buildAyahGeminiPrompt({
                        surah,
                        ayah,
                        translations,
                        userDraft: draft,
                      })
                    }
                  />
                </div>
              )}
            </div>

            <ReferenceTranslations
              surah={surah}
              ayah={ayah}
              translations={translations}
            />
          </div>

          <div className="draft-card">
            <div className="toolbar-actions" style={{ justifyContent: 'space-between' }}>
              <span className="draft-label">Need to inspect individual words & roots?</span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setShowWordBreakdown((v) => !v)}
              >
                {showWordBreakdown ? 'Hide Word Breakdown' : 'Show Word Breakdown'}
              </button>
            </div>
            {showWordBreakdown && (
              <div className="word-list" style={{ marginTop: '4px' }}>
                {ayah.w.map((word) => (
                  <div
                    className="word-row"
                    key={word.n}
                    style={{ padding: '10px 14px' }}
                  >
                    <div className="word-arabic-col">
                      <span className="word-index">#{word.n}</span>
                      <span className="word-arabic" style={{ fontSize: 'calc(1.45rem * var(--arabic-scale))' }}>
                        {word.ar}
                      </span>
                    </div>
                    <div className="word-input-col">
                      <div className="answer-text">{word.tr}</div>
                      <WordLinks surah={surah} ayah={ayah} word={word} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
