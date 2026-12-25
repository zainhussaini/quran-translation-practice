import { useState } from 'react';
import { copyPromptAndOpenGemini } from '../geminiPrompt';

interface AskGeminiButtonProps {
  label: string;
  title: string;
  getPrompt: () => string;
}

export function AskGeminiButton({ label, title, getPrompt }: AskGeminiButtonProps) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle');
  const [fallbackPrompt, setFallbackPrompt] = useState<string | null>(null);

  const handleClick = async () => {
    if (status === 'manual') {
      setStatus('idle');
      setFallbackPrompt(null);
      return;
    }

    const prompt = getPrompt();
    const { copied, opened } = await copyPromptAndOpenGemini(prompt);

    if (copied && opened) {
      setStatus('copied');
      setFallbackPrompt(null);
      setTimeout(() => setStatus('idle'), 2500);
    } else {
      setFallbackPrompt(prompt);
      setStatus('manual');
    }
  };

  return (
    <>
      <button
        type="button"
        className="ext-link ext-link-btn"
        onClick={handleClick}
        title={title}
      >
        {status === 'copied'
          ? 'Prompt copied — paste in Gemini ✓'
          : status === 'manual'
            ? 'Hide prompt'
            : label}
      </button>

      {status === 'manual' && fallbackPrompt && (
        <div className="gemini-fallback-box">
          <div className="gemini-fallback-header">
            <span>Copy this prompt and paste it into Gemini:</span>
            <a
              href="https://gemini.google.com/app"
              target="_blank"
              rel="noopener noreferrer"
              className="ext-link"
            >
              Open Gemini ↗
            </a>
          </div>
          <textarea
            readOnly
            className="gemini-fallback-textarea"
            value={fallbackPrompt}
            rows={6}
            onFocus={(e) => e.currentTarget.select()}
          />
        </div>
      )}
    </>
  );
}
