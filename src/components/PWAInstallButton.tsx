import { useState } from "react";
import { Download, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";
import { isDesktopApp } from "../lib/desktopBridge";

interface PWAInstallButtonProps {
  onNotify?: (msg: string) => void;
}

export function PWAInstallButton({ onNotify }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled || isDesktopApp()) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) onNotify?.("EchoFlow installed to your device.");
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#525866] dark:text-[#9BA3B0] hover:bg-black/4 dark:hover:bg-white/5 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
      >
        <Download className="h-4 w-4 shrink-0 text-[#E5A235]" />
        <span className="truncate">
          {isIOS ? "Install on iOS" : "Install Desktop App"}
        </span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#14171D] text-[#14161A] dark:text-[#F1F3F5] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-3">
              <h3
                className="text-base font-semibold"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {isIOS
                  ? "Install on iPhone / iPad"
                  : "Install EchoFlow on Desktop"}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {isIOS ? (
              <ol className="space-y-2 text-xs leading-relaxed text-[#525866] dark:text-[#A4ACB8] list-decimal pl-4">
                <li>
                  Tap the <strong>Share</strong> button in Safari&apos;s
                  toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong>Add</strong> to launch EchoFlow full-screen
                  offline.
                </li>
              </ol>
            ) : (
              <ol className="space-y-2 text-xs leading-relaxed text-[#525866] dark:text-[#A4ACB8] list-decimal pl-4">
                <li>
                  Open EchoFlow directly in its own Chrome or Edge tab (outside
                  preview frames).
                </li>
                <li>
                  Click the <strong>Install</strong> icon in the address bar (or
                  Menu &rarr; <em>Apps &rarr; Install EchoFlow</em>).
                </li>
                <li>
                  Pin it to your Windows Taskbar or Start Menu for native
                  offline launch.
                </li>
              </ol>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full py-2 rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
