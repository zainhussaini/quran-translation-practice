import { useEffect, useMemo, useState } from 'react';
import { checkWordAnswer, chunkWords, formatRootLetters } from '../data';
import type { AyahEntry, RawWordEntry } from '../types';
import { WordLinks } from './WordLinks';

interface WordByWordModeProps {
  surah: number;
  ayah: AyahEntry;
  chunkLongAyahs: boolean;
}

function getHintContent(word: RawWordEntry, level: number) {
  const parts: Array<{ label: string; value: string; isArabic?: boolean }> = [];
  if (level >= 1) {
    const grammarBits = [word.pos, word.form, word.tense].filter(Boolean);
    if (grammarBits.length > 0) {
      parts.push({ label: 'Grammar', value: grammarBits.join(' · ') });
    } else {
      parts.push({ label: 'Grammar', value: 'Particle / unanalyzed form' });
    }
  }
  if (level >= 2) {
    if (word.arRoot) {
      parts.push({
        label: 'Root',
        value: formatRootLetters(word.arRoot),
        isArabic: true,
      });
    } else {
      parts.push({ label: 'Root', value: 'No trilateral root' });
    }
  }
  if (level >= 3) {
    const firstWord = word.tr.replace(/^\(/, '').trim();
    const preview = firstWord ? `${firstWord.slice(0, 2)}…` : '—';
    parts.push({ label: 'Starts with', value: preview });
  }
  return parts;
}

export function WordByWordMode({
  surah,
  ayah,
  chunkLongAyahs,
}: WordByWordModeProps) {
  const [inputs, setInputs] = useState<Record<number, string>>({});
  const [hintLevels, setHintLevels] = useState<Record<number, number>>({});
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [showAllAnswers, setShowAllAnswers] = useState(false);
  const [showLinks, setShowLinks] = useState(true);
  const [chunkIndex, setChunkIndex] = useState(0);

  // Reset per-ayah state when ayah changes
  useEffect(() => {
    setInputs({});
    setHintLevels({});
    setRevealed({});
    setShowAllAnswers(false);
    setChunkIndex(0);
  }, [surah, ayah.n, chunkLongAyahs]);

  const chunks = useMemo(
    () => (chunkLongAyahs ? chunkWords(ayah.w, 10) : [ayah.w]),
    [ayah.w, chunkLongAyahs],
  );
  const activeChunk = chunks[chunkIndex] ?? chunks[0] ?? [];

  const handleToggleAllAnswers = () => {
    setShowAllAnswers((prev) => !prev);
  };

  const handleClear = () => {
    setInputs({});
    setHintLevels({});
    setRevealed({});
    setShowAllAnswers(false);
  };

  const handleNextHint = (wordNum: number) => {
    setHintLevels((prev) => ({
      ...prev,
      [wordNum]: Math.min((prev[wordNum] ?? 0) + 1, 3),
    }));
  };

  const handleToggleReveal = (wordNum: number) => {
    setRevealed((prev) => ({
      ...prev,
      [wordNum]: !prev[wordNum],
    }));
  };

  const exactCount = activeChunk.filter(
    (word) => checkWordAnswer(inputs[word.n] ?? '', word.tr) === 'exact',
  ).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {chunks.length > 1 && (
        <div className="chunk-bar">
          <span>
            Long ayah split into <strong>{chunks.length}</strong> phrases (words{' '}
            {activeChunk[0]?.n}–{activeChunk[activeChunk.length - 1]?.n} of {ayah.w.length})
          </span>
          <div className="chunk-pills">
            {chunks.map((_, idx) => (
              <button
                key={idx}
                type="button"
                className={`toggle-chip ${idx === chunkIndex ? 'active' : ''}`}
                onClick={() => setChunkIndex(idx)}
              >
                Part {idx + 1}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="word-toolbar">
        <div className="toggle-row">
          <span className="answer-note">
            Strict check: exact gloss ({exactCount}/{activeChunk.length} matched)
          </span>
        </div>
        <div className="toolbar-actions">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setShowLinks((v) => !v)}
          >
            {showLinks ? 'Hide Links' : 'Show Links'}
          </button>
          <button type="button" className="btn btn-sm" onClick={handleClear}>
            Clear
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleToggleAllAnswers}
          >
            {showAllAnswers ? 'Hide Answers' : 'Check & Reveal All'}
          </button>
        </div>
      </div>

      <div className="word-list">
        {activeChunk.map((word, idx) => {
          const userValue = inputs[word.n] ?? '';
          const status = checkWordAnswer(userValue, word.tr);
          const isAnswerVisible = showAllAnswers || Boolean(revealed[word.n]);
          const hintLevel = hintLevels[word.n] ?? 0;
          const hints = hintLevel > 0 ? getHintContent(word, hintLevel) : [];

          const rowStatusClass =
            isAnswerVisible && status !== 'empty' ? `status-${status}` : '';

          const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
            if (e.key !== 'Tab') return;
            const targetWord = e.shiftKey ? activeChunk[idx - 1] : activeChunk[idx + 1];
            if (!targetWord) return;
            e.preventDefault();
            document.getElementById(`word-input-${surah}-${ayah.n}-${targetWord.n}`)?.focus();
          };

          return (
            <div className={`word-row ${rowStatusClass}`} key={word.n}>
              <div className="word-arabic-col">
                <span className="word-index">#{word.n}</span>
                <span className="word-arabic">{word.ar}</span>
              </div>

              <div className="word-input-col">
                <div className="word-input-wrap">
                  <input
                    id={`word-input-${surah}-${ayah.n}-${word.n}`}
                    type="text"
                    className="text-input"
                    placeholder="Type English translation…"
                    value={userValue}
                    onChange={(e) =>
                      setInputs((prev) => ({
                        ...prev,
                        [word.n]: e.target.value,
                      }))
                    }
                    onKeyDown={handleInputKeyDown}
                    autoComplete="off"
                    spellCheck="false"
                  />
                  {isAnswerVisible && status === 'exact' && (
                    <span className="status-badge exact">Exact</span>
                  )}
                  {isAnswerVisible && status === 'mismatch' && (
                    <span className="status-badge mismatch">Compare</span>
                  )}
                </div>

                <div className="word-inline-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleNextHint(word.n)}
                    disabled={hintLevel >= 3}
                  >
                    {hintLevel === 0
                      ? 'Hint'
                      : hintLevel < 3
                        ? `Next Hint (${hintLevel}/3)`
                        : 'All Hints Shown'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleToggleReveal(word.n)}
                  >
                    {isAnswerVisible ? 'Hide Answer' : 'Show Answer'}
                  </button>
                </div>

                {hints.length > 0 && (
                  <div className="hint-box">
                    {hints.map((h, i) => (
                      <span key={h.label}>
                        {i > 0 && (
                          <span aria-hidden="true" style={{ opacity: 0.45, marginRight: '10px' }}>
                            ·
                          </span>
                        )}
                        <strong>{h.label}:</strong>{' '}
                        <span className={h.isArabic ? 'hint-root-ar' : undefined}>
                          {h.value}
                        </span>
                      </span>
                    ))}
                  </div>
                )}

                {isAnswerVisible && (
                  <div className="answer-panel">
                    <div className="answer-text">{word.tr}</div>
                    {showLinks && (
                      <WordLinks surah={surah} ayah={ayah.n} word={word} />
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
