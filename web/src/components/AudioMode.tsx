import { useEffect, useRef, useState } from 'react';
import { getEveryAyahAudioUrl, RECITERS } from '../data';
import type { AyahEntry, TranslationEdition } from '../types';

interface AudioModeProps {
  surah: number;
  ayah: AyahEntry;
  translations: TranslationEdition[];
}

export function AudioMode({ surah, ayah, translations }: AudioModeProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [reciterId, setReciterId] = useState(RECITERS[0].id);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [loop, setLoop] = useState(false);
  const [draft, setDraft] = useState('');
  const [showArabic, setShowArabic] = useState(false);
  const [showTranslations, setShowTranslations] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  const reciter = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];
  const audioUrl = getEveryAyahAudioUrl(reciter, surah, ayah.n);

  useEffect(() => {
    setDraft('');
    setShowArabic(false);
    setShowTranslations(false);
    setAudioError(null);
  }, [surah, ayah.n]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, audioUrl]);

  const handleReplay = () => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = 0;
    el.play().catch(() => {
      setAudioError('Audio could not start automatically. Press play on the player above.');
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="audio-panel">
        <div className="ayah-meta">
          <span className="ayah-ref-badge">
            Listening · {surah}:{ayah.n}
          </span>
          <span>Audio streamed from EveryAyah</span>
        </div>

        <audio
          ref={audioRef}
          key={audioUrl}
          controls
          loop={loop}
          preload="metadata"
          src={audioUrl}
          className="audio-el"
          onError={() =>
            setAudioError(
              'Unable to load audio for this ayah/reciter. Try switching reciters or check your connection.',
            )
          }
          onCanPlay={() => setAudioError(null)}
        />

        {audioError && <div className="audio-error">{audioError}</div>}

        <div className="audio-controls-row">
          <div className="selector-group" style={{ flex: '1 1 220px' }}>
            <label htmlFor="reciter-select" className="selector-label">
              Reciter
            </label>
            <select
              id="reciter-select"
              className="select-control"
              value={reciterId}
              onChange={(e) => {
                setReciterId(e.target.value);
                setAudioError(null);
              }}
            >
              {RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div className="toggle-row">
            {[0.75, 1, 1.25].map((rate) => (
              <button
                key={rate}
                type="button"
                className={`toggle-chip ${playbackRate === rate ? 'active' : ''}`}
                onClick={() => setPlaybackRate(rate)}
              >
                {rate}×
              </button>
            ))}
            <button
              type="button"
              className={`toggle-chip ${loop ? 'active' : ''}`}
              onClick={() => setLoop((v) => !v)}
            >
              Loop
            </button>
            <button type="button" className="btn btn-sm" onClick={handleReplay}>
              Replay
            </button>
          </div>
        </div>
      </div>

      <div className="draft-card">
        <label htmlFor="audio-draft" className="draft-label">
          Listen and type what you hear translated into English
        </label>
        <textarea
          id="audio-draft"
          className="draft-textarea"
          placeholder="Write your translation based on the recitation…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <div className="toolbar-actions" style={{ justifyContent: 'space-between' }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setShowArabic((v) => !v)}
          >
            {showArabic ? 'Hide Arabic Text' : 'Reveal Arabic Text'}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowTranslations((v) => !v)}
          >
            {showTranslations ? 'Hide Translations' : 'Reveal Translations'}
          </button>
        </div>
      </div>

      {showArabic && (
        <div className="ayah-card">
          <div className="ayah-meta">
            <span className="ayah-ref-badge">Arabic · {surah}:{ayah.n}</span>
          </div>
          <p className="ayah-main-text">{ayah.ar}</p>
        </div>
      )}

      {showTranslations && (
        <div className="comparison-grid">
          <div className="comparison-card">
            <h3>Your Draft</h3>
            <p className="user-draft-display">
              {draft.trim() || '(No draft entered — compare the translations directly.)'}
            </p>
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
      )}
    </div>
  );
}
