import { useEffect, useState } from 'react';
import type { AyahEntry, TranslationEdition } from '../types';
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
              <div className="future-ai-note">
                Planned feature: AI translation feedback grounded in this ayah’s morphology and roots will appear here.
              </div>
            </div>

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
              </div>
            </div>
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
                      <WordLinks surah={surah} ayah={ayah.n} word={word} />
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
