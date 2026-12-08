import { useEffect, useState } from 'react';
import { Pause, Play, Square, Volume2 } from 'lucide-react';
import { stripMarkdownForSpeech } from '../lib/wikiLinks';

interface ReadAloudButtonProps {
  title: string;
  content: string;
  disabled?: boolean;
  compact?: boolean;
  onNotify?: (msg: string) => void;
}

const RATES = [0.85, 1, 1.25, 1.5] as const;

export function ReadAloudButton({
  title,
  content,
  disabled = false,
  compact = true,
  onNotify,
}: ReadAloudButtonProps) {
  const [status, setStatus] = useState<'idle' | 'speaking' | 'paused'>('idle');
  const [rateIdx, setRateIdx] = useState(1);

  const stop = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setStatus('idle');
  };

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const startSpeaking = (rate: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onNotify?.('Read-aloud is not supported in this browser.');
      return;
    }
    const clean = `${title ? `${title}. ` : ''}${stripMarkdownForSpeech(content)}`;
    if (!clean.trim()) {
      onNotify?.('Nothing to read aloud yet.');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.rate = rate;
    utter.onend = () => setStatus('idle');
    utter.onerror = () => setStatus('idle');
    setStatus('speaking');
    window.speechSynthesis.speak(utter);
  };

  const handleToggle = () => {
    if (status === 'idle') {
      startSpeaking(RATES[rateIdx]);
    } else if (status === 'speaking') {
      window.speechSynthesis.pause();
      setStatus('paused');
    } else {
      window.speechSynthesis.resume();
      setStatus('speaking');
    }
  };

  const cycleRate = () => {
    const nextIdx = (rateIdx + 1) % RATES.length;
    setRateIdx(nextIdx);
    if (status === 'speaking') {
      startSpeaking(RATES[nextIdx]);
    }
  };

  if (status === 'idle') {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        title="Read note aloud (Text-to-Speech)"
        className={`${
          compact ? 'p-2' : 'inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs'
        } rounded-lg hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-40 transition-colors cursor-pointer shrink-0`}
      >
        <Volume2 className="h-4 w-4" />
        {!compact && <span>Read</span>}
      </button>
    );
  }

  return (
    <div className="inline-flex items-center gap-0.5 rounded-lg border border-[#E5A235]/40 bg-[#E5A235]/12 px-1 py-0.5 shrink-0">
      <button
        type="button"
        onClick={handleToggle}
        title={status === 'speaking' ? 'Pause reading' : 'Resume reading'}
        className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer text-[#E5A235]"
      >
        {status === 'speaking' ? (
          <Pause className="h-3.5 w-3.5" />
        ) : (
          <Play className="h-3.5 w-3.5" />
        )}
      </button>
      <button
        type="button"
        onClick={cycleRate}
        title="Change reading speed"
        className="px-1 text-[10px] font-mono tabular-nums font-semibold hover:underline cursor-pointer"
      >
        {RATES[rateIdx]}x
      </button>
      <button
        type="button"
        onClick={stop}
        title="Stop reading"
        className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
      >
        <Square className="h-3 w-3" />
      </button>
    </div>
  );
}
