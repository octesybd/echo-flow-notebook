import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  FileDown,
  Film,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  FULL_SALES_SCRIPT_TEXT,
  PROMO_SCENES,
  PROMO_TOTAL_DURATION_SEC,
  buildPromoSrt,
  formatTimecode,
  getSceneAtTime,
  recordPromoVideo,
  renderPromoFrame,
  startPromoAmbientScore,
  type PromoSubtitleMode,
  type PromoVideoAspect,
  type PromoVideoQuality,
} from '../lib/promoVideoRenderer';
import {
  LATEST_RELEASE_VERSION,
  pickBestVideoRecorderFormat,
} from '../lib/carouselRenderer';

interface PromoVideoStudioProps {
  onNotify: (msg: string) => void;
}

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
}

export function PromoVideoStudio({ onNotify }: PromoVideoStudioProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const elapsedRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);
  const audioStopRef = useRef<(() => void) | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [playing, setPlaying] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [aspect, setAspect] = useState<PromoVideoAspect>('landscape');
  const [quality, setQuality] = useState<PromoVideoQuality>('1080p');
  const [subtitleMode, setSubtitleMode] = useState<PromoSubtitleMode>('both');
  const [musicEnabled, setMusicEnabled] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordPct, setRecordPct] = useState(0);
  const [recordSec, setRecordSec] = useState(0);
  const [copiedScript, setCopiedScript] = useState(false);

  const { scene: activeScene, cue: activeCue, cueIndex, cueT } = getSceneAtTime(elapsedSec);
  const durationLabel = formatTimecode(PROMO_TOTAL_DURATION_SEC);
  const recorderFmt = pickBestVideoRecorderFormat(musicEnabled);
  const isFullHd = quality === '1080p';
  // Live preview renders crisp at 1080p/720p while CSS scales cleanly on mobile
  const width = aspect === 'vertical' ? (isFullHd ? 1080 : 720) : isFullHd ? 1920 : 1280;
  const height = aspect === 'vertical' ? (isFullHd ? 1920 : 1280) : isFullHd ? 1080 : 720;

  // Manage live preview music
  useEffect(() => {
    const cleanupAudio = () => {
      audioStopRef.current?.();
      audioStopRef.current = null;
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };

    if (!playing || !musicEnabled || recording) {
      cleanupAudio();
      return;
    }

    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtor();
      audioCtxRef.current = ctx;
      audioStopRef.current = startPromoAmbientScore(ctx, ctx.destination);
    } catch {
      // Ignore Web Audio errors
    }

    return cleanupAudio;
  }, [playing, musicEnabled, recording]);

  // Cleanup any in-flight export on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  // Main live animation loop
  useEffect(() => {
    let rafId = 0;

    const drawCurrent = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      renderPromoFrame(ctx, width, height, elapsedRef.current, subtitleMode);
    };

    drawCurrent();
    lastTickRef.current = null;

    const tick = (now: number) => {
      if (playing && !recording) {
        if (lastTickRef.current === null) {
          lastTickRef.current = now;
        }
        const delta = Math.min(0.1, (now - lastTickRef.current) / 1000);
        lastTickRef.current = now;
        elapsedRef.current += delta;
        if (elapsedRef.current >= PROMO_TOTAL_DURATION_SEC) {
          elapsedRef.current = 0;
        }
        setElapsedSec(elapsedRef.current);
      } else {
        lastTickRef.current = now;
      }
      drawCurrent();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [playing, recording, width, height, subtitleMode]);

  const jumpToScene = (startSec: number) => {
    elapsedRef.current = startSec;
    setElapsedSec(startSec);
    lastTickRef.current = null;
  };

  const handleRestart = () => {
    jumpToScene(0);
    setPlaying(true);
  };

  const handleExportVideo = async () => {
    if (recording) return;
    setPlaying(false);
    setRecording(true);
    setRecordPct(0);
    setRecordSec(0);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const savedFmt = await recordPromoVideo({
        aspect,
        quality,
        subtitleMode,
        includeMusic: musicEnabled,
        signal: controller.signal,
        onProgress: (pct, sec) => {
          setRecordPct(pct);
          setRecordSec(sec);
        },
      });
      onNotify(
        `Exported EchoFlow v${LATEST_RELEASE_VERSION} ${durationLabel} sales video (.${savedFmt.ext} · ${quality})!`
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        onNotify('Video export cancelled.');
      } else {
        onNotify(
          err instanceof Error
            ? `Video export failed: ${err.message}`
            : 'Video export failed in this browser.'
        );
      }
    } finally {
      setRecording(false);
      abortRef.current = null;
      setRecordPct(0);
      setRecordSec(0);
    }
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(FULL_SALES_SCRIPT_TEXT);
      setCopiedScript(true);
      onNotify(`Copied full ${durationLabel} Bangla + English word-synced script!`);
      window.setTimeout(() => setCopiedScript(false), 2200);
    } catch {
      onNotify('Could not copy script.');
    }
  };

  return (
    <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto">
      {/* Live Canvas Preview Stage */}
      <div className="lg:col-span-7 p-4 sm:p-5 flex flex-col gap-3 border-b lg:border-b-0 lg:border-r border-black/8 dark:border-white/10">
        {/* Aspect, Quality & Subtitle Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-black/5 dark:bg-white/6">
              <button
                type="button"
                disabled={recording}
                onClick={() => setAspect('landscape')}
                className={`px-2 sm:px-2.5 py-1 rounded-md text-[10.5px] sm:text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  aspect === 'landscape'
                    ? 'bg-(--echo-accent) text-(--echo-accent-fg)'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                16:9 YouTube
              </button>
              <button
                type="button"
                disabled={recording}
                onClick={() => setAspect('vertical')}
                className={`px-2 sm:px-2.5 py-1 rounded-md text-[10.5px] sm:text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  aspect === 'vertical'
                    ? 'bg-(--echo-accent) text-(--echo-accent-fg)'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                9:16 Reels
              </button>
            </div>

            <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-black/5 dark:bg-white/6">
              {(['1080p', '720p'] as const).map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={recording}
                  onClick={() => setQuality(q)}
                  className={`px-2 py-1 rounded-md text-[10.5px] font-semibold cursor-pointer whitespace-nowrap ${
                    quality === q
                      ? 'bg-emerald-500 text-[#0B0D10]'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {q === '1080p' ? '1080p HD' : '720p'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-black/5 dark:bg-white/6">
              {(
                [
                  ['both', 'BN+EN'],
                  ['en', 'EN'],
                  ['bn', 'BN'],
                  ['none', 'Clean'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  disabled={recording}
                  onClick={() => setSubtitleMode(mode)}
                  className={`px-2 py-1 rounded-md text-[10.5px] font-semibold cursor-pointer whitespace-nowrap ${
                    subtitleMode === mode
                      ? 'bg-(--echo-accent) text-(--echo-accent-fg)'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={recording}
              onClick={() => setMusicEnabled((v) => !v)}
              title={musicEnabled ? 'Mute background music' : 'Enable soft ambient music'}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10.5px] font-semibold border cursor-pointer whitespace-nowrap ${
                musicEnabled
                  ? 'border-(--echo-accent)/50 bg-(--echo-accent)/12 text-(--echo-accent)'
                  : 'border-black/10 dark:border-white/12 opacity-75 hover:opacity-100'
              }`}
            >
              {musicEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              {musicEnabled ? 'Music On' : 'Muted'}
            </button>
          </div>
        </div>

        {/* Canvas Container (mobile-safe crisp aspect scaling) */}
        <div className="relative flex-1 min-h-[220px] sm:min-h-[280px] flex items-center justify-center rounded-2xl bg-[#06080C] border border-white/10 overflow-hidden p-2 sm:p-3">
          <canvas
            ref={canvasRef}
            width={width}
            height={height}
            className={
              aspect === 'vertical'
                ? 'h-auto w-auto max-h-[62vh] sm:max-h-[440px] max-w-full rounded-xl shadow-2xl object-contain'
                : 'w-full h-auto max-h-[54vh] sm:max-h-[420px] rounded-xl shadow-2xl object-contain'
            }
          />
          {recording && (
            <div className="absolute inset-0 bg-black/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3 p-4 text-center">
              <Film className="h-7 w-7 text-amber-400 animate-pulse" />
              <div className="text-sm font-bold text-white">
                Rendering Sales Video… {recordPct}%
              </div>
              <div className="text-xs text-white/70 tabular-nums">
                {formatTimecode(recordSec)} / {formatTimecode(PROMO_TOTAL_DURATION_SEC)} · Keep this tab open until finished
              </div>
              <div className="w-60 h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-amber-500 transition-all duration-150"
                  style={{ width: `${Math.max(2, recordPct)}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/12 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </button>
            </div>
          )}
        </div>

        {/* Playback Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={recording}
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-black/6 dark:bg-white/8 hover:bg-black/10 dark:hover:bg-white/12 cursor-pointer disabled:opacity-50"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            disabled={recording}
            onClick={handleRestart}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium opacity-75 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </button>
          <input
            type="range"
            min={0}
            max={PROMO_TOTAL_DURATION_SEC}
            step={0.1}
            disabled={recording}
            value={elapsedSec}
            onChange={(e) => jumpToScene(Number(e.target.value))}
            aria-label="Seek promo video timeline"
            className="flex-1 accent-amber-500 cursor-pointer"
          />
          <span className="font-mono text-[11px] opacity-70 tabular-nums whitespace-nowrap">
            {formatTimecode(elapsedSec)} / {formatTimecode(PROMO_TOTAL_DURATION_SEC)}
          </span>
        </div>

        {/* Live Word-Synced Teleprompter Card */}
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/8 p-3 space-y-2">
          <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-[0.1em] text-amber-600 dark:text-amber-400">
            <span>
              Scene {activeScene.index + 1}/{PROMO_SCENES.length} · {activeScene.title} · Cue {cueIndex + 1}/{activeScene.cues.length}
            </span>
            <span className="font-mono tabular-nums">
              {formatTimecode(activeScene.startSec + activeCue.startOffsetSec)} – {formatTimecode(activeScene.startSec + activeCue.endOffsetSec)}
            </span>
          </div>
          <p className="text-xs sm:text-[13.5px] font-semibold leading-relaxed text-[#14161A] dark:text-[#FDE68A]">
            {activeCue.bn.split(/\s+/).map((word, wi, arr) => {
              const activeIdx = Math.min(arr.length - 1, Math.floor(cueT * arr.length));
              return (
                <span
                  key={`${word}-${wi}`}
                  className={
                    wi === activeIdx
                      ? 'bg-amber-500/30 text-[#14161A] dark:text-white rounded px-0.5'
                      : wi < activeIdx
                        ? 'opacity-100'
                        : 'opacity-55'
                  }
                >
                  {word}{' '}
                </span>
              );
            })}
          </p>
          <p className="text-[11.5px] leading-snug">
            {activeCue.en.split(/\s+/).map((word, wi, arr) => {
              const activeIdx = Math.min(arr.length - 1, Math.floor(cueT * arr.length));
              return (
                <span
                  key={`${word}-${wi}`}
                  className={
                    wi === activeIdx
                      ? 'bg-amber-500/25 text-amber-700 dark:text-amber-300 font-semibold rounded px-0.5'
                      : wi < activeIdx
                        ? 'opacity-90'
                        : 'opacity-50'
                  }
                >
                  {word}{' '}
                </span>
              );
            })}
          </p>
        </div>
      </div>

      {/* Right Column: Chapters & Export */}
      <div className="lg:col-span-5 p-4 sm:p-5 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] opacity-60 px-1">
            {PROMO_SCENES.length} Scenes · Total {durationLabel} · {PROMO_SCENES.reduce((n, s) => n + s.cues.length, 0)} Synced Cues
          </div>
          <div className="divide-y divide-black/6 dark:divide-white/6 rounded-xl border border-black/8 dark:border-white/10 overflow-hidden max-h-[340px] overflow-y-auto">
            {PROMO_SCENES.map((s) => {
              const selected = s.index === activeScene.index;
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={recording}
                  onClick={() => jumpToScene(s.startSec)}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors cursor-pointer disabled:opacity-50 ${
                    selected ? 'bg-amber-500/12' : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: s.accentHex, opacity: selected ? 1 : 0.45 }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className={`text-xs truncate ${selected ? 'font-bold' : 'font-medium'}`}>
                      {s.title}
                    </div>
                    <div className="text-[10px] opacity-55 truncate">{s.badge}</div>
                  </div>
                  <span className="font-mono text-[10.5px] opacity-55 tabular-nums whitespace-nowrap">
                    {formatTimecode(s.startSec)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Export Controls */}
        <div className="space-y-2 pt-3 border-t border-black/8 dark:border-white/10">
          <button
            type="button"
            disabled={recording}
            onClick={() => void handleExportVideo()}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-(--echo-accent) text-(--echo-accent-fg) hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Film className="h-4 w-4 shrink-0" />
            {recording
              ? `Exporting ${quality} ${recorderFmt.ext.toUpperCase()}… ${recordPct}%`
              : `Export ${durationLabel} Sales Video (.${recorderFmt.ext} · ${quality})`}
          </button>

          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => {
                downloadTextFile(
                  `echoflow-v${LATEST_RELEASE_VERSION}-subtitles-en.srt`,
                  buildPromoSrt('en')
                );
                onNotify('Downloaded cue-synced English .srt subtitles!');
              }}
              className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-xl text-[10.5px] font-semibold border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer whitespace-nowrap"
            >
              <FileDown className="h-3.5 w-3.5 shrink-0" />
              EN .SRT
            </button>
            <button
              type="button"
              onClick={() => {
                downloadTextFile(
                  `echoflow-v${LATEST_RELEASE_VERSION}-subtitles-bn.srt`,
                  buildPromoSrt('bn')
                );
                onNotify('Downloaded cue-synced Bangla .srt subtitles!');
              }}
              className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-xl text-[10.5px] font-semibold border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer whitespace-nowrap"
            >
              <FileDown className="h-3.5 w-3.5 shrink-0" />
              BN .SRT
            </button>
            <button
              type="button"
              onClick={() => {
                downloadTextFile(
                  `echoflow-v${LATEST_RELEASE_VERSION}-subtitles-bn-en.srt`,
                  buildPromoSrt('both')
                );
                onNotify('Downloaded bilingual BN+EN .srt subtitles!');
              }}
              className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-xl text-[10.5px] font-semibold border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer whitespace-nowrap"
            >
              <FileDown className="h-3.5 w-3.5 shrink-0" />
              BN+EN
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleCopyScript()}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium opacity-80 hover:opacity-100 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] cursor-pointer whitespace-nowrap"
          >
            {copiedScript ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedScript ? 'Copied Full BN + EN Script' : 'Copy Full BN + EN Voiceover Script'}
          </button>

          <div className="rounded-xl border border-black/8 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] p-2.5 space-y-1.5 text-[10.5px]">
            <div className="flex items-center justify-between font-semibold gap-2">
              <span>
                {recorderFmt.isMp4
                  ? 'Direct H.264 .MP4 ready (WhatsApp / Reels)'
                  : 'Optional FFmpeg .MP4 re-encode'}
              </span>
              <button
                type="button"
                onClick={() => {
                  const cmd = `ffmpeg -i echoflow-v${LATEST_RELEASE_VERSION}-sales-promo-${aspect === 'vertical' ? '9x16' : '16x9'}-${quality}.${recorderFmt.ext} -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k echoflow-v${LATEST_RELEASE_VERSION}.mp4`;
                  void navigator.clipboard.writeText(cmd);
                  onNotify('Copied FFmpeg HQ MP4 command!');
                }}
                className="text-[#E5A235] hover:underline cursor-pointer shrink-0"
              >
                Copy FFmpeg
              </button>
            </div>
            <p className="opacity-65 leading-snug">
              {recorderFmt.isMp4
                ? `Exports native ${quality} H.264 .mp4 at ${isFullHd ? '8 Mbps' : '4.5 Mbps'} / 30fps. Use FFmpeg above only if you want smaller WhatsApp compression.`
                : 'Your browser lacks native MP4 recording so it saves high-bitrate VP9 .webm — run FFmpeg above to convert to H.264 .mp4.'}
            </p>
          </div>
          <p className="text-[10.5px] opacity-60 text-center leading-snug">
            Tip: Export <b>Muted + Clean</b> to layer voiceover in CapCut, or <b>Music On + BN+EN</b> to post straight away.
          </p>
        </div>
      </div>
    </div>
  );
}
