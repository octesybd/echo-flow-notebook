import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileArchive,
  FileText,
  Moon,
  Sun,
  X,
} from "lucide-react";
import {
  CAROUSEL_SLIDES_V150,
  V150_SOCIAL_CAPTION,
  downloadAllCarouselSlidesZip,
  downloadCarouselPdf,
  downloadSingleCarouselSlide,
  renderCarouselSlideToCanvas,
  type CarouselFormat,
  type CarouselTheme,
} from "../lib/carouselRenderer";

interface ReleaseCarouselModalProps {
  initialTheme?: CarouselTheme;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function ReleaseCarouselModal({
  initialTheme = "dark",
  onClose,
  onNotify,
}: ReleaseCarouselModalProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [format, setFormat] = useState<CarouselFormat>("portrait");
  const [slideTheme, setSlideTheme] = useState<CarouselTheme>(initialTheme);
  const [exporting, setExporting] = useState<"png" | "zip" | "pdf" | null>(
    null,
  );
  const [copiedCaption, setCopiedCaption] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeSlide =
    CAROUSEL_SLIDES_V150[activeIndex] ?? CAROUSEL_SLIDES_V150[0];

  useEffect(() => {
    if (!canvasRef.current) return;
    renderCarouselSlideToCanvas(
      canvasRef.current,
      activeIndex,
      format,
      slideTheme,
    );
  }, [activeIndex, format, slideTheme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowRight") {
        setActiveIndex((i) => (i + 1) % CAROUSEL_SLIDES_V150.length);
      } else if (e.key === "ArrowLeft") {
        setActiveIndex(
          (i) =>
            (i - 1 + CAROUSEL_SLIDES_V150.length) % CAROUSEL_SLIDES_V150.length,
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleDownloadPng = async () => {
    setExporting("png");
    try {
      await downloadSingleCarouselSlide(activeIndex, format, slideTheme);
      onNotify(
        `Downloaded Slide ${String(activeIndex + 1).padStart(2, "0")} PNG.`,
      );
    } catch {
      onNotify("Could not export slide PNG.");
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadZip = async () => {
    setExporting("zip");
    try {
      await downloadAllCarouselSlidesZip(format, slideTheme);
      onNotify("Downloaded all 7 v1.5.0 carousel slides + caption as ZIP.");
    } catch {
      onNotify("Could not export ZIP bundle.");
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPdf = async () => {
    setExporting("pdf");
    try {
      await downloadCarouselPdf(format, slideTheme);
      onNotify("Downloaded 7-page v1.5.0 carousel PDF.");
    } catch {
      onNotify("Could not export PDF carousel.");
    } finally {
      setExporting(null);
    }
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(V150_SOCIAL_CAPTION);
      setCopiedCaption(true);
      onNotify("v1.5.0 launch post caption copied.");
      window.setTimeout(() => setCopiedCaption(false), 1800);
    } catch {
      onNotify("Clipboard unavailable in this browser context.");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[92vh] rounded-2xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#12151B] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top Header */}
        <div className="px-5 py-3.5 border-b border-black/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/icon.svg"
              alt="EchoFlow"
              className="h-8 w-8 rounded-lg shrink-0"
            />
            <div className="min-w-0">
              <h2
                className="text-sm sm:text-base font-bold tracking-tight truncate"
                style={{ fontFamily: "var(--font-display)" }}
              >
                EchoFlow v1.5.0 — 7-Page Release Carousel
              </h2>
              <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] truncate">
                Latest v1.5.0 updates · High-resolution PNG, 7-slide ZIP &amp;
                LinkedIn PDF export
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Aspect Ratio Switch */}
            <div className="flex items-center gap-0.5 p-0.5 rounded-lg border border-black/10 dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.04]">
              <button
                type="button"
                onClick={() => setFormat("portrait")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  format === "portrait"
                    ? "bg-white dark:bg-[#222732] text-[#14161A] dark:text-white shadow-xs"
                    : "text-[#6B7280] dark:text-[#8E96A4]"
                }`}
              >
                4:5 (1080×1350)
              </button>
              <button
                type="button"
                onClick={() => setFormat("square")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  format === "square"
                    ? "bg-white dark:bg-[#222732] text-[#14161A] dark:text-white shadow-xs"
                    : "text-[#6B7280] dark:text-[#8E96A4]"
                }`}
              >
                1:1 (1080×1080)
              </button>
            </div>

            {/* Slide Theme Toggle */}
            <button
              type="button"
              onClick={() =>
                setSlideTheme((t) => (t === "dark" ? "light" : "dark"))
              }
              title={
                slideTheme === "dark"
                  ? "Switch slides to Light Paper"
                  : "Switch slides to Dark Studio"
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer whitespace-nowrap"
            >
              {slideTheme === "dark" ? (
                <Moon className="h-3.5 w-3.5" />
              ) : (
                <Sun className="h-3.5 w-3.5" />
              )}
              {slideTheme === "dark" ? "Dark Slides" : "Light Slides"}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close carousel studio"
              className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main Body: Slide Preview Left + Slide Navigator & Exports Right */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto">
          {/* Canvas Preview Stage */}
          <div className="lg:col-span-7 bg-[#090B0E]/5 dark:bg-black/35 p-4 sm:p-6 flex flex-col items-center justify-center gap-4 border-b lg:border-b-0 lg:border-r border-black/8 dark:border-white/10">
            <div className="relative flex items-center justify-center w-full">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex(
                    (i) =>
                      (i - 1 + CAROUSEL_SLIDES_V150.length) %
                      CAROUSEL_SLIDES_V150.length,
                  )
                }
                aria-label="Previous slide"
                className="p-2 rounded-xl border border-black/12 dark:border-white/14 bg-white/90 dark:bg-[#1A1F29] hover:bg-white dark:hover:bg-[#242B38] shadow-md cursor-pointer shrink-0 mr-3"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="rounded-xl overflow-hidden shadow-2xl border border-black/15 dark:border-white/15 bg-[#0B0D10]">
                <canvas
                  ref={canvasRef}
                  className="block max-h-[58vh] w-auto h-auto object-contain"
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  setActiveIndex((i) => (i + 1) % CAROUSEL_SLIDES_V150.length)
                }
                aria-label="Next slide"
                className="p-2 rounded-xl border border-black/12 dark:border-white/14 bg-white/90 dark:bg-[#1A1F29] hover:bg-white dark:hover:bg-[#242B38] shadow-md cursor-pointer shrink-0 ml-3"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Quick Page Switcher */}
            <div className="flex items-center gap-1.5">
              {CAROUSEL_SLIDES_V150.map((s) => (
                <button
                  key={s.slug}
                  type="button"
                  onClick={() => setActiveIndex(s.index)}
                  className={`h-7 px-2.5 rounded-lg text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                    activeIndex === s.index
                      ? "bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] font-bold"
                      : "bg-black/[0.06] dark:bg-white/[0.08] text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#14161A] dark:hover:text-white"
                  }`}
                >
                  {String(s.index + 1).padStart(2, "0")}
                </button>
              ))}
            </div>
          </div>

          {/* Right Rail: 7-Page Outline + Download Actions */}
          <div className="lg:col-span-5 p-5 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--echo-accent)]">
                  Slide {String(activeIndex + 1).padStart(2, "0")} of 07 ·{" "}
                  {activeSlide.tag}
                </div>
                <h3 className="text-base font-bold mt-1">
                  {activeSlide.title}
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1 leading-relaxed">
                  {activeSlide.subtitle}
                </p>
              </div>

              <div className="divide-y divide-black/6 dark:divide-white/6 rounded-xl border border-black/8 dark:border-white/10 overflow-hidden">
                {CAROUSEL_SLIDES_V150.map((s) => {
                  const selected = s.index === activeIndex;
                  return (
                    <button
                      key={s.slug}
                      type="button"
                      onClick={() => setActiveIndex(s.index)}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                        selected
                          ? "bg-[var(--echo-accent)]/12 text-[#14161A] dark:text-white"
                          : "hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                      }`}
                    >
                      <span
                        className={`font-mono text-xs tabular-nums shrink-0 ${
                          selected
                            ? "text-[var(--echo-accent)] font-bold"
                            : "text-[#6B7280] dark:text-[#8E96A4]"
                        }`}
                      >
                        0{s.index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold truncate">
                          {s.title}
                        </div>
                        <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] truncate">
                          {s.tag}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Download Controls */}
            <div className="space-y-2.5 pt-3 border-t border-black/8 dark:border-white/10">
              <button
                type="button"
                disabled={exporting !== null}
                onClick={() => void handleDownloadZip()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <FileArchive className="h-4 w-4" />
                {exporting === "zip"
                  ? "Packaging 7 PNG Slides…"
                  : "Download All 7 Slides (ZIP + Caption)"}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={exporting !== null}
                  onClick={() => void handleDownloadPng()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  {exporting === "png"
                    ? "Saving…"
                    : `Slide 0${activeIndex + 1} PNG`}
                </button>

                <button
                  type="button"
                  disabled={exporting !== null}
                  onClick={() => void handleDownloadPdf()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {exporting === "pdf" ? "Building…" : "7-Page PDF"}
                </button>
              </div>

              <button
                type="button"
                onClick={() => void handleCopyCaption()}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] cursor-pointer whitespace-nowrap"
              >
                {copiedCaption ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedCaption
                  ? "Copied v1.5.0 Social Caption"
                  : "Copy v1.5.0 Post Caption"}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
