import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Copy, ExternalLink, Mail, Share2, X } from 'lucide-react';
import type { Note } from '../types';

interface ShareModalProps {
  note: Note;
  content: string;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function ShareModal({ note, content, onClose, onNotify }: ShareModalProps) {
  const defaultSnippet = `${note.title}\n\n${content
    .replace(/[#*_`>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220)}${content.length > 220 ? '…' : ''}\n\nWritten in EchoFlow — Powered by Octesy`;

  const [snippet, setSnippet] = useState(defaultSnippet);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const shareUrl = typeof window !== 'undefined' ? window.location.href : 'https://octesy.app';
  const encodedText = encodeURIComponent(snippet);
  const encodedTitle = encodeURIComponent(note.title || 'EchoFlow Note');
  const encodedUrl = encodeURIComponent(shareUrl);

  const copyValue = async (key: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      onNotify(`${label} copied to clipboard.`);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onNotify('Clipboard access unavailable in this browser context.');
    }
  };

  const handleMediumClick = () => {
    void copyValue('medium', `# ${note.title}\n\n${content}`, 'Formatted story');
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: note.title,
          text: snippet,
          url: shareUrl,
        });
      } catch {
        // user cancelled
      }
    } else {
      void copyValue('snippet', snippet, 'Share snippet');
    }
  };

  const platforms = [
    {
      name: 'X (Twitter)',
      subtitle: 'Post short excerpt',
      href: `https://twitter.com/intent/tweet?text=${encodedText}`,
      accent: '#1DA1F2',
    },
    {
      name: 'LinkedIn',
      subtitle: 'Share insight post',
      href: `https://www.linkedin.com/feed/?shareActive=true&text=${encodedText}`,
      accent: '#0A66C2',
    },
    {
      name: 'Facebook',
      subtitle: 'Publish to feed',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`,
      accent: '#1877F2',
    },
    {
      name: 'Medium',
      subtitle: 'Copy & open story editor',
      href: 'https://medium.com/new-story',
      accent: '#10B981',
      onClick: handleMediumClick,
    },
    {
      name: 'Reddit',
      subtitle: 'Submit text post',
      href: `https://www.reddit.com/submit?title=${encodedTitle}&text=${encodeURIComponent(content.slice(0, 1500))}`,
      accent: '#FF4500',
    },
    {
      name: 'Email',
      subtitle: 'Send full note draft',
      href: `mailto:?subject=${encodedTitle}&body=${encodeURIComponent(`${note.title}\n\n${content}`)}`,
      accent: '#E5A235',
      isMail: true,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#14171D] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/8 dark:border-white/10">
          <div>
            <h3
              className="text-base font-semibold"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Share & Publish
            </h3>
            <p className="text-xs text-[#6B7280] dark:text-[#8E96A4] truncate max-w-xs">
              {note.title || 'Untitled Note'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-medium text-[#6B7280] dark:text-[#98A0AE] mb-1.5">
              Social preview snippet
            </label>
            <textarea
              rows={4}
              value={snippet}
              onChange={(e) => setSnippet(e.target.value)}
              className="w-full rounded-xl border border-black/12 dark:border-white/12 bg-[#F7F7F5] dark:bg-[#0D1015] px-3.5 py-2.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#E5A235]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {platforms.map((p) => (
              <a
                key={p.name}
                href={p.href}
                target={p.isMail ? undefined : '_blank'}
                rel={p.isMail ? undefined : 'noopener noreferrer'}
                onClick={p.onClick}
                className="flex items-center justify-between gap-2 px-3.5 py-3 rounded-xl border border-black/10 dark:border-white/10 hover:bg-black/[0.03] dark:hover:bg-white/[0.05] transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: p.accent }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{p.name}</div>
                    <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] truncate">
                      {p.subtitle}
                    </div>
                  </div>
                </div>
                {p.isMail ? (
                  <Mail className="h-3.5 w-3.5 opacity-50 shrink-0" />
                ) : (
                  <ExternalLink className="h-3.5 w-3.5 opacity-50 shrink-0" />
                )}
              </a>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-black/8 dark:border-white/10">
            <button
              type="button"
              onClick={() => void copyValue('md', `# ${note.title}\n\n${content}`, 'Markdown')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedKey === 'md' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              Copy Markdown
            </button>
            <button
              type="button"
              onClick={() => void copyValue('snippet', snippet, 'Snippet')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedKey === 'snippet' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              Copy Snippet
            </button>
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Share2 className="h-3.5 w-3.5" />
              System Share
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
