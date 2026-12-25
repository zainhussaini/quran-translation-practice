import { useEffect, useState } from 'react';
import { loadSurahData, loadSurahsIndex } from './data';
import type { PracticeMode, SurahData, SurahsIndex } from './types';
import { WordByWordMode } from './components/WordByWordMode';
import { FullAyahMode } from './components/FullAyahMode';
import { AudioMode } from './components/AudioMode';

const DEFAULT_SURAH = 2;
const DEFAULT_AYAH = 255;
const PREFS_KEY = 'qtp_prefs';

interface StoredPrefs {
  surah: number;
  ayah: number;
  mode: PracticeMode;
  theme: 'light' | 'dark';
  arabicScale: number;
}

function getDefaultTheme(): 'light' | 'dark' {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

function loadStoredPrefs(): StoredPrefs {
  const defaults: StoredPrefs = {
    surah: DEFAULT_SURAH,
    ayah: DEFAULT_AYAH,
    mode: 'word',
    theme: getDefaultTheme(),
    arabicScale: 1,
  };
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<StoredPrefs>;
    const surah =
      typeof parsed.surah === 'number' &&
      Number.isInteger(parsed.surah) &&
      parsed.surah >= 1 &&
      parsed.surah <= 114
        ? parsed.surah
        : defaults.surah;
    const ayah =
      typeof parsed.ayah === 'number' &&
      Number.isInteger(parsed.ayah) &&
      parsed.ayah >= 1 &&
      parsed.ayah <= 286
        ? parsed.ayah
        : defaults.ayah;
    const mode: PracticeMode =
      parsed.mode === 'word' || parsed.mode === 'ayah' || parsed.mode === 'audio'
        ? parsed.mode
        : defaults.mode;
    const theme: 'light' | 'dark' =
      parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : defaults.theme;
    const arabicScale =
      typeof parsed.arabicScale === 'number' && Number.isFinite(parsed.arabicScale)
        ? Math.min(1.4, Math.max(0.85, +parsed.arabicScale.toFixed(2)))
        : defaults.arabicScale;
    return { surah, ayah, mode, theme, arabicScale };
  } catch {
    return defaults;
  }
}

export default function App() {
  const [initialPrefs] = useState(loadStoredPrefs);
  const [index, setIndex] = useState<SurahsIndex | null>(null);
  const [surahNumber, setSurahNumber] = useState(initialPrefs.surah);
  const [ayahNumber, setAyahNumber] = useState(initialPrefs.ayah);
  const [surahData, setSurahData] = useState<SurahData | null>(null);
  const [mode, setMode] = useState<PracticeMode>(initialPrefs.mode);
  const [showContext, setShowContext] = useState(false);
  const [chunkLongAyahs, setChunkLongAyahs] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>(initialPrefs.theme);
  const [arabicScale, setArabicScale] = useState(initialPrefs.arabicScale);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const prefs: StoredPrefs = {
        surah: surahNumber,
        ayah: ayahNumber,
        mode,
        theme,
        arabicScale,
      };
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  }, [surahNumber, ayahNumber, mode, theme, arabicScale]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.style.setProperty('--arabic-scale', String(arabicScale));
  }, [arabicScale]);

  useEffect(() => {
    loadSurahsIndex()
      .then((data) => {
        setIndex(data);
      })
      .catch((err: Error) => {
        setError(err.message);
      });
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    loadSurahData(surahNumber)
      .then((data) => {
        if (!active) return;
        setSurahData(data);
        setAyahNumber((prev) => (prev > data.ayahCount ? 1 : prev));
        setLoading(false);
      })
      .catch((err: Error) => {
        if (!active) return;
        setError(err.message);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [surahNumber]);

  const currentSurahMeta = index?.surahs.find((s) => s.number === surahNumber);
  const ayahCount = currentSurahMeta?.ayahCount ?? surahData?.ayahCount ?? 1;
  const currentAyah = surahData?.ayahs.find((a) => a.n === ayahNumber);
  const prevAyah = surahData?.ayahs.find((a) => a.n === ayahNumber - 1);
  const nextAyah = surahData?.ayahs.find((a) => a.n === ayahNumber + 1);

  const handleSurahChange = (nextSurah: number) => {
    setSurahNumber(nextSurah);
    setAyahNumber(1);
  };

  const handlePrev = () => {
    if (ayahNumber > 1) {
      setAyahNumber((n) => n - 1);
    } else if (surahNumber > 1) {
      const prevMeta = index?.surahs.find((s) => s.number === surahNumber - 1);
      setSurahNumber(surahNumber - 1);
      setAyahNumber(prevMeta?.ayahCount ?? 1);
    }
  };

  const handleNext = () => {
    if (ayahNumber < ayahCount) {
      setAyahNumber((n) => n + 1);
    } else if (surahNumber < 114) {
      setSurahNumber(surahNumber + 1);
      setAyahNumber(1);
    }
  };

  const canPrev = surahNumber > 1 || ayahNumber > 1;
  const canNext = surahNumber < 114 || ayahNumber < ayahCount;

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <h1>Quran Translation Practice</h1>
            <span className="brand-subtitle">Word · Ayah · Audio</span>
          </div>
          <div className="header-actions">
            <button
              type="button"
              className="icon-button"
              onClick={() => setArabicScale((s) => Math.max(0.85, +(s - 0.1).toFixed(2)))}
              disabled={arabicScale <= 0.85}
              title="Decrease Arabic font size"
              aria-label="Decrease Arabic font size"
            >
              A−
            </button>
            <button
              type="button"
              className="icon-button"
              onClick={() => setArabicScale((s) => Math.min(1.4, +(s + 0.1).toFixed(2)))}
              disabled={arabicScale >= 1.4}
              title="Increase Arabic font size"
              aria-label="Increase Arabic font size"
            >
              A+
            </button>
            <button
              type="button"
              className="icon-button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              aria-label="Toggle color theme"
            >
              {theme === 'light' ? 'Dark' : 'Light'}
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        <nav className="mode-tabs" aria-label="Practice mode">
          <button
            id="mode-word"
            type="button"
            className={`mode-tab ${mode === 'word' ? 'active' : ''}`}
            onClick={() => setMode('word')}
          >
            Word by Word
          </button>
          <button
            id="mode-ayah"
            type="button"
            className={`mode-tab ${mode === 'ayah' ? 'active' : ''}`}
            onClick={() => setMode('ayah')}
          >
            Full Ayah
          </button>
          <button
            id="mode-audio"
            type="button"
            className={`mode-tab ${mode === 'audio' ? 'active' : ''}`}
            onClick={() => setMode('audio')}
          >
            Audio Only
          </button>
        </nav>

        <section className="selector-card" aria-label="Surah and ayah selector">
          <div className="selector-group">
            <label htmlFor="surah-select" className="selector-label">
              Surah
            </label>
            <select
              id="surah-select"
              className="select-control"
              value={surahNumber}
              onChange={(e) => handleSurahChange(Number(e.target.value))}
            >
              {index
                ? index.surahs.map((s) => (
                    <option key={s.number} value={s.number}>
                      {s.name}
                    </option>
                  ))
                : (
                  <option value={surahNumber}>Loading…</option>
                )}
            </select>
          </div>

          <div className="selector-group compact">
            <label htmlFor="ayah-select" className="selector-label">
              Ayah
            </label>
            <select
              id="ayah-select"
              className="select-control"
              value={ayahNumber}
              onChange={(e) => setAyahNumber(Number(e.target.value))}
              style={{ minWidth: '76px' }}
            >
              {Array.from({ length: ayahCount }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div className="nav-buttons">
            <button
              id="prev-ayah-btn"
              type="button"
              className="btn btn-sm"
              onClick={handlePrev}
              disabled={!canPrev}
            >
              Prev
            </button>
            <button
              id="next-ayah-btn"
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleNext}
              disabled={!canNext}
            >
              Next
            </button>
          </div>
        </section>

        {error && <div className="status-panel">{error}</div>}

        {!error && (loading || !currentAyah) && (
          <div className="status-panel">Loading ayah…</div>
        )}

        {!error && !loading && currentAyah && (
          <>
            {mode !== 'audio' && (
              <section className="ayah-card" aria-label="Selected ayah">
                <div className="ayah-meta">
                  <span className="ayah-ref-badge">
                    {surahNumber}:{ayahNumber}
                  </span>
                  <div className="toggle-row">
                    <button
                      type="button"
                      className={`toggle-chip ${showContext ? 'active' : ''}`}
                      onClick={() => setShowContext((v) => !v)}
                    >
                      Context
                    </button>
                    {mode === 'word' && currentAyah.w.length > 10 && (
                      <button
                        type="button"
                        className={`toggle-chip ${chunkLongAyahs ? 'active' : ''}`}
                        onClick={() => setChunkLongAyahs((v) => !v)}
                      >
                        Chunk Long Ayah
                      </button>
                    )}
                  </div>
                </div>

                {showContext && prevAyah && (
                  <div className="context-ayah" title={`Previous ayah (${surahNumber}:${prevAyah.n})`}>
                    {prevAyah.ar}
                  </div>
                )}

                <p className="ayah-main-text">{currentAyah.ar}</p>

                {showContext && nextAyah && (
                  <div className="context-ayah" title={`Next ayah (${surahNumber}:${nextAyah.n})`}>
                    {nextAyah.ar}
                  </div>
                )}
              </section>
            )}

            {mode === 'word' && (
              <WordByWordMode
                surah={surahNumber}
                ayah={currentAyah}
                chunkLongAyahs={chunkLongAyahs}
              />
            )}

            {mode === 'ayah' && (
              <FullAyahMode
                surah={surahNumber}
                ayah={currentAyah}
                translations={index?.translations ?? []}
              />
            )}

            {mode === 'audio' && (
              <AudioMode
                surah={surahNumber}
                ayah={currentAyah}
                translations={index?.translations ?? []}
              />
            )}
          </>
        )}
      </main>

      <footer className="app-footer">
        Morphology &amp; root data from{' '}
        <a href="https://corpus.quran.com" target="_blank" rel="noopener noreferrer">
          Quranic Arabic Corpus
        </a>
        {' · '}Lexicon entries via{' '}
        <a href="https://ejtaal.net/aa/" target="_blank" rel="noopener noreferrer">
          Arabic Almanac (Ejtaal)
        </a>
        {' · '}Audio via{' '}
        <a href="https://everyayah.com" target="_blank" rel="noopener noreferrer">
          EveryAyah
        </a>
      </footer>
    </div>
  );
}
