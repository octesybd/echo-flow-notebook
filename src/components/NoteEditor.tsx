import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlignCenterVertical,
  ArrowLeft,
  Bold,
  BookOpen,
  BookOpenText,
  Brain,
  CalendarClock,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Code,
  Columns2,
  Download,
  ExternalLink,
  Eye,
  FileCode2,
  FilePenLine,
  FileText,
  FlaskConical,
  Folder,
  GraduationCap,
  Heading1,
  Heading2,
  Headphones,
  Highlighter,
  History,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTree,
  Loader2,
  Lock,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  MoreVertical,
  Palette,
  Paperclip,
  PenLine,
  PenTool,
  Pin,
  Printer,
  Quote,
  Redo2,
  Replace,
  Save,
  Search,
  Share2,
  Slash,
  Sparkles,
  Square,
  Strikethrough,
  Table,
  Target,
  Trash2,
  Type as TypeIcon,
  Underline,
  Unlock,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import type {
  BoardStatus,
  CustomColorScheme,
  Note,
  NoteAttachment,
  NoteColorKey,
  NoteFolder,
  NoteFontKey,
  NoteSnapshot,
  PaperTextureKey,
  RecurrenceRule,
} from '../types';
import {
  BUILT_IN_COLOR_KEYS,
  BUILT_IN_PALETTES,
  getFontOption,
  NOTE_FONTS,
  resolvePalette,
} from '../lib/palettes';
import {
  exportNoteAsEpub,
  exportNoteAsHtml,
  exportNoteAsMarkdown,
  exportNoteAsPdf,
  exportNoteAsTxt,
} from '../lib/export';
import { REMINDER_LEAD_OPTIONS } from './ReminderPopup';
import {
  createEmptyTable,
  serializeSegmentsToMarkdown,
  splitMarkdownIntoSegments,
} from '../lib/markdownTables';
import type { MarkdownSegment, ParsedTable } from '../lib/markdownTables';
import { extractFlashcardsFromText, type FlashcardItem } from '../lib/flashcards';
import { extractHeadings, findBacklinks } from '../lib/wikiLinks';
import { InteractiveTable, TableGridPicker } from './InteractiveTable';
import { RichMarkdown } from './RichMarkdown';
import { SketchModal } from './SketchModal';
import { VersionHistoryModal } from './VersionHistoryModal';
import { ReadAloudButton } from './ReadAloudButton';
import { PdfAnnotatorModal } from './PdfAnnotatorModal';
import {
  NOTE_COVER_PRESETS,
  NOTE_ICON_OPTIONS,
  getCoverPreset,
  getMinimalIcon,
} from '../lib/noteCovers';
import {
  KEYSTROKE_SOUND_OPTIONS,
  tactileAudio,
  type KeystrokeSoundMode,
} from '../lib/tactileAudio';

interface AutoGrowTextareaProps {
  value: string;
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
  minHeightPx?: number;
  spellCheck?: boolean;
  registerRef: (el: HTMLTextAreaElement | null) => void;
  onFocus: () => void;
  onSelect?: () => void;
  onChange: (value: string) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
}

function AutoGrowTextarea({
  value,
  placeholder,
  className,
  style,
  minHeightPx = 36,
  spellCheck = true,
  registerRef,
  onFocus,
  onSelect,
  onChange,
  onKeyDown,
}: AutoGrowTextareaProps) {
  const localRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = localRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(minHeightPx, el.scrollHeight)}px`;
  }, [value, minHeightPx, style?.fontSize, style?.lineHeight]);

  return (
    <textarea
      ref={(el) => {
        localRef.current = el;
        registerRef(el);
      }}
      rows={1}
      value={value}
      placeholder={placeholder}
      spellCheck={spellCheck}
      onFocus={onFocus}
      onSelect={onSelect}
      onMouseUp={onSelect}
      onKeyUp={onSelect}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKeyDown}
      className={className}
      style={{ ...style, overflow: 'hidden', minHeight: `${minHeightPx}px` }}
    />
  );
}

interface NoteEditorProps {
  note: Note;
  allNotes: Note[];
  initialContent: string;
  isDark: boolean;
  isOnline: boolean;
  isAuthenticated: boolean;
  localAutoSave?: boolean;
  defaultReminderLeadMinutes?: number;
  customPalettes: CustomColorScheme[];
  folders: NoteFolder[];
  timerRunning: boolean;
  timerClock: string;
  audioPlaying: boolean;
  onSaveDraft: (updated: Note, plainContent: string) => void;
  onBack: () => void;
  onOpenNewFolder: () => void;
  onNavigateWikiLink: (targetTitle: string) => void;
  onSelectNote: (note: Note) => void;
  onOpenEncrypt: (note: Note) => void;
  onOpenShare: (note: Note, content: string) => void;
  onOpenThink: (note: Note, content: string) => void;
  onStudyFlashcards?: (cards: FlashcardItem[], title: string) => void;
  onOpenSoundscapes: () => void;
  onNotify: (msg: string) => void;
  openTabs?: Note[];
  onSelectTab?: (note: Note) => void;
  onCloseTab?: (noteId: string) => void;
  editorMaxWidth?: 'narrow' | 'standard' | 'wide';
  spellCheck?: boolean;
  defaultPaperTexture?: PaperTextureKey;
  keystrokeSound?: KeystrokeSoundMode;
  onChangeKeystrokeSound?: (mode: KeystrokeSoundMode) => void;
  onPopOutSticky?: (note: Note, content: string) => void;
  initialQuickAction?: 'voice' | 'sketch' | null;
  onConsumeInitialQuickAction?: () => void;
}

type EditorPaneMode = 'write' | 'split' | 'preview';

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const str = String(reader.result);
      const comma = str.indexOf(',');
      resolve(comma >= 0 ? str.slice(comma + 1) : str);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function toLocalDateTimeInput(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function NoteEditor({
  note,
  allNotes,
  initialContent,
  isDark,
  isOnline,
  isAuthenticated,
  localAutoSave = false,
  defaultReminderLeadMinutes = 10,
  customPalettes,
  folders,
  timerRunning,
  timerClock,
  audioPlaying,
  onSaveDraft,
  onBack,
  onOpenNewFolder,
  onNavigateWikiLink,
  onSelectNote,
  onOpenEncrypt,
  onOpenShare,
  onOpenThink,
  onStudyFlashcards,
  onOpenSoundscapes,
  onNotify,
  openTabs = [],
  onSelectTab,
  onCloseTab,
  editorMaxWidth = 'standard',
  spellCheck = true,
  defaultPaperTexture = 'minimal',
  keystrokeSound = 'off',
  onChangeKeystrokeSound,
  onPopOutSticky,
  initialQuickAction = null,
  onConsumeInitialQuickAction,
}: NoteEditorProps) {
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(initialContent);
  const [category, setCategory] = useState(note.category);
  const [tagsInput, setTagsInput] = useState(note.tags.join(', '));
  const [color, setColor] = useState<NoteColorKey>(note.color);
  const [font, setFont] = useState<NoteFontKey>(note.font);
  const [fontSize, setFontSize] = useState(note.fontSize);
  const [lineHeight, setLineHeight] = useState(note.lineHeight);
  const [paperTexture, setPaperTexture] = useState<PaperTextureKey>(
    note.paperTexture ?? defaultPaperTexture
  );
  const [pinned, setPinned] = useState(note.pinned);
  const [isDraft, setIsDraft] = useState(Boolean(note.isDraft));
  const [boardStatus, setBoardStatus] = useState<BoardStatus>(note.boardStatus ?? 'todo');
  const [dueAt, setDueAt] = useState<number | undefined>(note.dueAt);
  const [recurrence, setRecurrence] = useState<RecurrenceRule>(note.recurrence ?? 'none');
  const [notifyBeforeMinutes, setNotifyBeforeMinutes] = useState<number>(
    note.notifyBeforeMinutes ?? defaultReminderLeadMinutes
  );
  const [customLeadMode, setCustomLeadMode] = useState<boolean>(() => {
    const val = note.notifyBeforeMinutes ?? defaultReminderLeadMinutes;
    return !REMINDER_LEAD_OPTIONS.some((o) => o.minutes === val);
  });
  const [wordGoal, setWordGoal] = useState<number | undefined>(note.wordGoal);
  const [snapshots, setSnapshots] = useState<NoteSnapshot[]>(note.snapshots ?? []);
  const [attachments, setAttachments] = useState<NoteAttachment[]>(note.attachments);
  const [coverId, setCoverId] = useState<string | undefined>(note.coverId);
  const [coverImageUrl, setCoverImageUrl] = useState<string | undefined>(note.coverImageUrl);
  const [iconKey, setIconKey] = useState<string | undefined>(note.iconKey);
  const [showCoverPicker, setShowCoverPicker] = useState(false);
  const [coverTab, setCoverTab] = useState<'cover' | 'icon'>('cover');
  const [annotatingPdf, setAnnotatingPdf] = useState<NoteAttachment | null>(null);

  const [paneMode, setPaneMode] = useState<EditorPaneMode>('write');
  const [zenMode, setZenMode] = useState(false);
  const [zenChromeHidden, setZenChromeHidden] = useState(false);
  const [typewriterMode, setTypewriterMode] = useState(false);
  const [focusedSegIdx, setFocusedSegIdx] = useState<number>(0);
  const [showOutline, setShowOutline] = useState(false);
  const [activeHeadingIdx, setActiveHeadingIdx] = useState<number>(0);
  const [foldedHeadingKeys, setFoldedHeadingKeys] = useState<string[]>([]);
  const [dragSectionIdx, setDragSectionIdx] = useState<number | null>(null);
  const [compareNoteId, setCompareNoteId] = useState<string | null>(null);
  const [showComparePane, setShowComparePane] = useState(false);
  const [compareTab, setCompareTab] = useState<'note' | 'pdf' | 'formulas'>('note');
  const [compareWidth, setCompareWidth] = useState<number>(360);
  const [showSketchModal, setShowSketchModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [editingGoal, setEditingGoal] = useState(false);
  const [showStyleMenu, setShowStyleMenu] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showVoiceMenu, setShowVoiceMenu] = useState(false);
  const [showTablePicker, setShowTablePicker] = useState(false);
  const [showMobileActions, setShowMobileActions] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  // Find & Replace + Floating Selection Toolbar state
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [showReplaceRow, setShowReplaceRow] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [findCaseSensitive, setFindCaseSensitive] = useState(false);
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const findInputRef = useRef<HTMLInputElement | null>(null);
  const [selectionBar, setSelectionBar] = useState<{
    segIdx: number;
    start: number;
    end: number;
    text: string;
  } | null>(null);

  // Voice-to-text & offline Voice Memo state
  const [dictating, setDictating] = useState(false);
  const [recordingAudio, setRecordingAudio] = useState(false);
  const [recordingMemo, setRecordingMemo] = useState(false);
  const [memoSeconds, setMemoSeconds] = useState(0);
  const [transcribing, setTranscribing] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const memoTimerRef = useRef<number | null>(null);

  const segmentRefs = useRef<Map<number, HTMLTextAreaElement>>(new Map());
  const activeSegIdxRef = useRef<number>(0);
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const audioUploadRef = useRef<HTMLInputElement>(null);
  const saveTimerRef = useRef<number | null>(null);
  const onSaveDraftRef = useRef(onSaveDraft);
  onSaveDraftRef.current = onSaveDraft;
  const hasPendingChangesRef = useRef(false);
  const lastSavedSigRef = useRef(
    JSON.stringify({
      id: note.id,
      title: note.title,
      content: initialContent,
      category: note.category,
      tags: note.tags.join(','),
      color: note.color,
      font: note.font,
      fontSize: note.fontSize,
      lineHeight: note.lineHeight,
      paperTexture: note.paperTexture ?? defaultPaperTexture,
      pinned: note.pinned,
      isDraft: Boolean(note.isDraft),
      boardStatus: note.boardStatus ?? 'todo',
      dueAt: note.dueAt,
      recurrence: note.recurrence ?? 'none',
      notifyBeforeMinutes: note.notifyBeforeMinutes ?? defaultReminderLeadMinutes,
      wordGoal: note.wordGoal,
      snapLen: note.snapshots?.length ?? 0,
      attLen: note.attachments.length,
    })
  );
  const [justSaved, setJustSaved] = useState(false);
  const savedFlashRef = useRef<number | null>(null);

  const segments = useMemo(() => splitMarkdownIntoSegments(content), [content]);

  // Sync external content insertions (e.g. from Deep Think panel)
  useEffect(() => {
    setContent(initialContent);
  }, [initialContent, note.id]);

  const buildPendingSavePayload = (overrideDraft?: boolean): { updated: Note; plainContent: string } => {
    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);
    const resolvedDraft = overrideDraft !== undefined ? overrideDraft : isDraft;
    let nextSnapshots = snapshots;
    const lastSnap = snapshots[0];
    const now = Date.now();
    if (
      !note.isEncrypted &&
      content.trim().length > 0 &&
      (!lastSnap ||
        (now - lastSnap.savedAt > 120_000 &&
          Math.abs(content.length - lastSnap.content.length) >= 40))
    ) {
      const wc = content.trim() ? content.trim().split(/\s+/).length : 0;
      const autoSnap: NoteSnapshot = {
        id: `snap-${now}`,
        title: title.trim() || 'Untitled Note',
        content,
        savedAt: now,
        wordCount: wc,
        label: 'Auto-saved revision',
      };
      nextSnapshots = [autoSnap, ...snapshots].slice(0, 20);
      setSnapshots(nextSnapshots);
    }

    return {
      updated: {
        ...note,
        title: title.trim() || (resolvedDraft ? 'Untitled Draft' : 'Untitled Note'),
        category: category.trim() || 'General',
        tags: parsedTags,
        color,
        font,
        fontSize,
        lineHeight,
        paperTexture,
        pinned,
        isDraft: resolvedDraft,
        boardStatus,
        dueAt,
        recurrence,
        notifyBeforeMinutes: dueAt ? notifyBeforeMinutes : undefined,
        reminderDone: dueAt !== note.dueAt ? false : note.reminderDone,
        wordGoal,
        snapshots: nextSnapshots,
        attachments,
        coverId,
        coverImageUrl,
        iconKey,
        updatedAt: now,
        dirty: true,
      },
      plainContent: content,
    };
  };

  const latestBuildPayloadRef = useRef(buildPendingSavePayload);
  latestBuildPayloadRef.current = buildPendingSavePayload;

  const markSavedNow = (sigOverride?: string) => {
    hasPendingChangesRef.current = false;
    if (sigOverride) lastSavedSigRef.current = sigOverride;
    setJustSaved(true);
    if (savedFlashRef.current) window.clearTimeout(savedFlashRef.current);
    savedFlashRef.current = window.setTimeout(() => setJustSaved(false), 1800);
  };

  // Debounced autosave to IndexedDB + sync queue
  useEffect(() => {
    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);

    const currentSig = JSON.stringify({
      id: note.id,
      title,
      content,
      category,
      tags: parsedTags.join(','),
      color,
      font,
      fontSize,
      lineHeight,
      paperTexture,
      pinned,
      isDraft,
      boardStatus,
      dueAt,
      recurrence,
      notifyBeforeMinutes,
      wordGoal,
      snapLen: snapshots.length,
      attLen: attachments.length,
      coverId: coverId ?? '',
      coverImageUrl: coverImageUrl ?? '',
      iconKey: iconKey ?? '',
    });

    if (currentSig === lastSavedSigRef.current) {
      hasPendingChangesRef.current = false;
      return;
    }

    hasPendingChangesRef.current = true;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      const { updated, plainContent } = latestBuildPayloadRef.current();
      hasPendingChangesRef.current = false;
      lastSavedSigRef.current = currentSig;
      onSaveDraftRef.current(updated, plainContent);
    }, 450);

    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [
    note.id,
    title,
    content,
    category,
    tagsInput,
    color,
    font,
    fontSize,
    lineHeight,
    paperTexture,
    pinned,
    isDraft,
    boardStatus,
    dueAt,
    recurrence,
    notifyBeforeMinutes,
    wordGoal,
    snapshots,
    attachments,
    coverId,
    coverImageUrl,
    iconKey,
  ]);

  // Flush any unsaved edits on tab close, app quit, or component unmount
  useEffect(() => {
    const flushIfDirty = () => {
      if (!hasPendingChangesRef.current) return;
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      const { updated, plainContent } = latestBuildPayloadRef.current();
      hasPendingChangesRef.current = false;
      onSaveDraftRef.current(updated, plainContent);
    };
    window.addEventListener('beforeunload', flushIfDirty);
    return () => {
      window.removeEventListener('beforeunload', flushIfDirty);
      if (savedFlashRef.current) window.clearTimeout(savedFlashRef.current);
      flushIfDirty();
    };
  }, []);

  // Clean up mic & timers on unmount
  useEffect(() => {
    return () => {
      try {
        if (memoTimerRef.current) window.clearInterval(memoTimerRef.current);
        recognitionRef.current?.stop();
        if (mediaRecorderRef.current?.state === 'recording') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
    };
  }, []);

  const palette = resolvePalette(color, customPalettes);
  const fontOption = getFontOption(font);
  const bg = isDark ? palette.darkBg : palette.lightBg;
  const border = isDark ? palette.darkBorder : palette.lightBorder;
  const text = isDark ? palette.darkText : palette.lightText;
  const muted = isDark ? palette.darkMuted : palette.lightMuted;

  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  const chars = content.length;
  const readMins = Math.max(1, Math.ceil(words / 200));
  const headings = useMemo(() => extractHeadings(content), [content]);
  const flashcards = useMemo(
    () => extractFlashcardsFromText(content, title, category),
    [content, title, category]
  );
  const backlinks = useMemo(() => findBacklinks(note, allNotes), [note, allNotes]);
  const unlinkedMentions = useMemo(() => {
    const cleanTitle = title.trim();
    if (cleanTitle.length < 3) return [];
    const lowerTitle = cleanTitle.toLowerCase();
    const linkedIds = new Set(backlinks.map((b) => b.id));
    return allNotes
      .filter((n) => {
        if (n.id === note.id || n.deletedAt || n.isEncrypted || linkedIds.has(n.id)) return false;
        const lowerBody = n.content.toLowerCase();
        return lowerBody.includes(lowerTitle) && !lowerBody.includes(`[[${lowerTitle}]]`);
      })
      .slice(0, 6);
  }, [title, allNotes, note.id, backlinks]);

  const outlineSections = useMemo(() => {
    const lines = content.split(/\r?\n/);
    const sections: Array<{ headingLine: string; level: number; text: string; startLine: number; endLine: number; key: string }> = [];
    lines.forEach((line, idx) => {
      const m = line.match(/^(#{1,4})\s+(.+)$/);
      if (m) {
        if (sections.length > 0) sections[sections.length - 1].endLine = idx;
        sections.push({
          headingLine: line,
          level: m[1].length,
          text: m[2].trim(),
          startLine: idx,
          endLine: lines.length,
          key: `${idx}:${m[2].trim()}`,
        });
      }
    });
    return sections;
  }, [content]);

  const previewContentWithFolds = useMemo(() => {
    if (foldedHeadingKeys.length === 0) return content;
    const lines = content.split(/\r?\n/);
    const hidden = new Set<number>();
    for (const sec of outlineSections) {
      if (foldedHeadingKeys.includes(sec.key)) {
        for (let i = sec.startLine + 1; i < sec.endLine; i += 1) hidden.add(i);
      }
    }
    return lines
      .map((line, i) => (hidden.has(i) ? null : line))
      .filter((l): l is string => l !== null)
      .join('\n');
  }, [content, foldedHeadingKeys, outlineSections]);

  const reorderSection = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= outlineSections.length || toIdx >= outlineSections.length) return;
    const lines = content.split(/\r?\n/);
    const preamble = lines.slice(0, outlineSections[0].startLine);
    const chunks = outlineSections.map((s) => lines.slice(s.startLine, s.endLine));
    const [moved] = chunks.splice(fromIdx, 1);
    chunks.splice(toIdx, 0, moved);
    const next = [...preamble, ...chunks.flat()].join('\n');
    setContent(next);
  };

  const toggleFoldHeading = (key: string) => {
    setFoldedHeadingKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const comparableNotes = useMemo(
    () => allNotes.filter((n) => n.id !== note.id && !n.deletedAt && !n.isEncrypted),
    [allNotes, note.id]
  );
  const compareNote = useMemo(
    () =>
      comparableNotes.find((n) => n.id === compareNoteId) ??
      comparableNotes[0] ??
      null,
    [comparableNotes, compareNoteId]
  );

  // Find & Replace match scanning across markdown content
  const findMatches = useMemo(() => {
    const q = findQuery;
    if (!q) return [];
    const hay = findCaseSensitive ? content : content.toLowerCase();
    const needle = findCaseSensitive ? q : q.toLowerCase();
    const hits: Array<{ start: number; end: number }> = [];
    let pos = 0;
    while (pos <= hay.length - needle.length) {
      const idx = hay.indexOf(needle, pos);
      if (idx === -1) break;
      hits.push({ start: idx, end: idx + needle.length });
      pos = idx + Math.max(1, needle.length);
      if (hits.length >= 500) break;
    }
    return hits;
  }, [content, findQuery, findCaseSensitive]);

  const jumpToMatch = (targetIdx: number) => {
    if (findMatches.length === 0) return;
    const wrapped = ((targetIdx % findMatches.length) + findMatches.length) % findMatches.length;
    setActiveMatchIdx(wrapped);
    const match = findMatches[wrapped];
    if (!match) return;

    // Locate which text segment contains match.start
    let cursor = 0;
    for (let i = 0; i < segments.length; i += 1) {
      const seg = segments[i];
      if (seg.type === 'text') {
        const segStart = cursor;
        const segEnd = segStart + seg.value.length;
        if (match.start >= segStart && match.start <= segEnd) {
          const el = segmentRefs.current.get(i);
          if (el) {
            const localStart = match.start - segStart;
            const localEnd = Math.min(seg.value.length, match.end - segStart);
            el.focus();
            el.setSelectionRange(localStart, localEnd);
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
          break;
        }
        cursor = segEnd;
      } else {
        // Approximate serialized table length when skipping table segments
        const serializedTable = serializeSegmentsToMarkdown([seg]);
        const foundInContent = content.indexOf(serializedTable, cursor);
        cursor = foundInContent >= 0 ? foundInContent + serializedTable.length : cursor;
      }
      // Account for separator newlines between segments
      while (cursor < content.length && content[cursor] === '\n') {
        cursor += 1;
      }
    }
  };

  const handleReplaceOne = () => {
    if (findMatches.length === 0) return;
    const idx = Math.min(activeMatchIdx, findMatches.length - 1);
    const hit = findMatches[idx];
    const nextContent =
      content.slice(0, hit.start) + replaceQuery + content.slice(hit.end);
    setContent(nextContent);
    onNotify('Replaced 1 match.');
  };

  const handleReplaceAll = () => {
    if (findMatches.length === 0 || !findQuery) return;
    const count = findMatches.length;
    let out = '';
    let last = 0;
    for (const hit of findMatches) {
      out += content.slice(last, hit.start) + replaceQuery;
      last = hit.end;
    }
    out += content.slice(last);
    setContent(out);
    setActiveMatchIdx(0);
    onNotify(`Replaced ${count} ${count === 1 ? 'match' : 'matches'}.`);
  };

  const syncSelectionBar = (segIdx: number) => {
    const el = segmentRefs.current.get(segIdx);
    if (!el) {
      setSelectionBar(null);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    if (end > start) {
      const selected = el.value.slice(start, end);
      if (selected.trim().length > 0) {
        setSelectionBar({ segIdx, start, end, text: selected });
        return;
      }
    }
    setSelectionBar(null);
  };

  const handleCreateManualSnapshot = (label = 'Manual snapshot') => {
    const now = Date.now();
    const snap: NoteSnapshot = {
      id: `snap-${now}-${Math.random().toString(36).slice(2, 5)}`,
      title: title.trim() || 'Untitled Note',
      content,
      savedAt: now,
      wordCount: words,
      label,
    };
    setSnapshots((prev) => [snap, ...prev].slice(0, 25));
    onNotify('Saved version snapshot.');
  };

  const handleSaveSketch = (dataUrl: string, filename: string) => {
    const att: NoteAttachment = {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: filename,
      type: 'image',
      mimeType: 'image/png',
      url: dataUrl,
      addedAt: Date.now(),
    };
    setAttachments((prev) => [...prev, att]);
    onNotify('Sketch embedded into note.');
  };

  const commitSegments = (nextSegments: MarkdownSegment[]) => {
    setContent(serializeSegmentsToMarkdown(nextSegments));
  };

  const updateTextSegment = (segIdx: number, nextValue: string) => {
    // Open slash command menu when user types a lone "/" at the end of a new line
    const lines = nextValue.split('\n');
    const lastLine = lines[lines.length - 1] ?? '';
    if (lastLine === '/') {
      setShowSlashMenu(true);
    } else if (showSlashMenu && !lastLine.startsWith('/')) {
      setShowSlashMenu(false);
    }
    const next = segments.map((s, i) =>
      i === segIdx && s.type === 'text' ? { ...s, value: nextValue } : s
    );
    commitSegments(next);
  };

  const runSlashCommand = (cmd: string) => {
    setShowSlashMenu(false);
    const targetIdx = getTargetTextIndex();
    const seg = segments[targetIdx];
    if (seg?.type === 'text' && /(?:^|\n)\/$/.test(seg.value)) {
      const stripped = seg.value.replace(/\/$/, '');
      const next = segments.map((s, i) =>
        i === targetIdx && s.type === 'text' ? { ...s, value: stripped } : s
      );
      commitSegments(next);
    }
    if (cmd === 'table') {
      insertVisualTable(3, 3);
    } else if (cmd === 'sketch') {
      setShowSketchModal(true);
    } else if (cmd === 'callout') {
      insertSnippet('\n> [!NOTE] Note\n> ', '\n', 'Highlight an important idea…');
    } else if (cmd === 'tip') {
      insertSnippet('\n> [!TIP] Tip\n> ', '\n', 'Share a helpful shortcut or insight…');
    } else if (cmd === 'warning') {
      insertSnippet('\n> [!WARNING] Warning\n> ', '\n', 'Call out a risk or edge case…');
    } else if (cmd === 'toggle') {
      insertSnippet('\n:::toggle Click to expand\n', '\n:::\n', 'Hidden details go here…');
    } else if (cmd === 'code') {
      insertSnippet('\n```\n', '\n```\n', '// code block');
    } else if (cmd === 'divider') {
      insertSnippet('\n---\n', '', '');
    } else if (cmd === 'checklist') {
      insertSnippet('\n- [ ] ', '\n- [ ] ', 'First action item');
    } else if (cmd === 'date') {
      const stamp = new Date().toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      insertSnippet(stamp, '', '');
    } else if (cmd === 'math') {
      insertSnippet('\n$$\n', '\n$$\n', '\\int_0^\\infty e^{-x^2} dx = \\frac{\\sqrt{\\pi}}{2}');
    } else if (cmd === 'diagram') {
      insertSnippet(
        '\n```mermaid\nflowchart LR\n  A[Start] --> B[Next Step]\n  B --> C[Done]\n```\n',
        '',
        ''
      );
    } else if (cmd === 'link') {
      const sample = comparableNotes[0]?.title ?? 'Note Title';
      insertSnippet('[[', ']]', sample);
    }
  };

  const updateTableSegment = (segIdx: number, nextTable: ParsedTable) => {
    const next = segments.map((s, i) =>
      i === segIdx && s.type === 'table' ? { ...s, table: nextTable } : s
    );
    commitSegments(next);
  };

  const deleteTableSegment = (segIdx: number) => {
    const next = segments.filter((_, i) => i !== segIdx);
    commitSegments(next.length > 0 ? next : [{ type: 'text', value: '' }]);
  };

  const getTargetTextIndex = (): number => {
    if (segments[activeSegIdxRef.current]?.type === 'text') {
      return activeSegIdxRef.current;
    }
    for (let i = segments.length - 1; i >= 0; i -= 1) {
      if (segments[i].type === 'text') return i;
    }
    return 0;
  };

  const insertSnippet = (before: string, after = '', placeholder = '') => {
    const targetIdx = getTargetTextIndex();
    const seg = segments[targetIdx];
    const el = segmentRefs.current.get(targetIdx);

    if (!seg || seg.type !== 'text') {
      setContent((prev) => `${prev}${before}${placeholder}${after}`);
      return;
    }

    const start = el ? el.selectionStart : seg.value.length;
    const end = el ? el.selectionEnd : seg.value.length;
    const selected = seg.value.slice(start, end) || placeholder;
    const nextValue = seg.value.slice(0, start) + before + selected + after + seg.value.slice(end);
    updateTextSegment(targetIdx, nextValue);

    window.requestAnimationFrame(() => {
      const updatedEl = segmentRefs.current.get(targetIdx);
      if (updatedEl) {
        updatedEl.focus();
        const cursorStart = start + before.length;
        updatedEl.setSelectionRange(cursorStart, cursorStart + selected.length);
      }
    });
  };

  const toggleWrapFormat = (
    before: string,
    after: string,
    placeholder: string,
    segIdxOverride?: number
  ) => {
    const targetIdx = segIdxOverride ?? getTargetTextIndex();
    const seg = segments[targetIdx];
    const el = segmentRefs.current.get(targetIdx);
    if (!seg || seg.type !== 'text') {
      insertSnippet(before, after, placeholder);
      return;
    }

    const start = el ? el.selectionStart : seg.value.length;
    const end = el ? el.selectionEnd : seg.value.length;
    const selected = seg.value.slice(start, end);

    // Case 1: markers immediately surround the selection -> unwrap
    if (
      start >= before.length &&
      seg.value.slice(start - before.length, start) === before &&
      seg.value.slice(end, end + after.length) === after
    ) {
      const nextValue =
        seg.value.slice(0, start - before.length) +
        selected +
        seg.value.slice(end + after.length);
      updateTextSegment(targetIdx, nextValue);
      window.requestAnimationFrame(() => {
        const updatedEl = segmentRefs.current.get(targetIdx);
        if (updatedEl) {
          updatedEl.focus();
          updatedEl.setSelectionRange(start - before.length, end - before.length);
        }
      });
      return;
    }

    // Case 2: markers are inside the selection -> unwrap
    if (
      selected.startsWith(before) &&
      selected.endsWith(after) &&
      selected.length >= before.length + after.length
    ) {
      const inner = selected.slice(before.length, selected.length - after.length);
      const nextValue = seg.value.slice(0, start) + inner + seg.value.slice(end);
      updateTextSegment(targetIdx, nextValue);
      window.requestAnimationFrame(() => {
        const updatedEl = segmentRefs.current.get(targetIdx);
        if (updatedEl) {
          updatedEl.focus();
          updatedEl.setSelectionRange(start, start + inner.length);
        }
      });
      return;
    }

    // Case 3: wrap selection or insert placeholder
    const inner = selected || placeholder;
    const nextValue = seg.value.slice(0, start) + before + inner + after + seg.value.slice(end);
    updateTextSegment(targetIdx, nextValue);
    window.requestAnimationFrame(() => {
      const updatedEl = segmentRefs.current.get(targetIdx);
      if (updatedEl) {
        updatedEl.focus();
        const cursorStart = start + before.length;
        updatedEl.setSelectionRange(cursorStart, cursorStart + inner.length);
      }
    });
  };

  const toggleLinePrefix = (prefix: string, segIdxOverride?: number) => {
    const targetIdx = segIdxOverride ?? getTargetTextIndex();
    const seg = segments[targetIdx];
    const el = segmentRefs.current.get(targetIdx);
    if (!seg || seg.type !== 'text') return;

    const start = el ? el.selectionStart : 0;
    const end = el ? el.selectionEnd : 0;
    const lineStart = seg.value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
    const rawLineEnd = seg.value.indexOf('\n', end);
    const lineEnd = rawLineEnd === -1 ? seg.value.length : rawLineEnd;

    const block = seg.value.slice(lineStart, lineEnd);
    const blockLines = block.split('\n');
    const allHavePrefix = blockLines.every((l) => l.startsWith(prefix));
    const nextBlock = blockLines
      .map((l) => (allHavePrefix ? l.slice(prefix.length) : `${prefix}${l}`))
      .join('\n');

    const nextValue = seg.value.slice(0, lineStart) + nextBlock + seg.value.slice(lineEnd);
    updateTextSegment(targetIdx, nextValue);

    window.requestAnimationFrame(() => {
      const updatedEl = segmentRefs.current.get(targetIdx);
      if (updatedEl) {
        updatedEl.focus();
        updatedEl.setSelectionRange(lineStart, lineStart + nextBlock.length);
      }
    });
  };

  const indentSelectionLines = (outdent: boolean, segIdxOverride?: number) => {
    const targetIdx = segIdxOverride ?? getTargetTextIndex();
    const seg = segments[targetIdx];
    const el = segmentRefs.current.get(targetIdx);
    if (!seg || seg.type !== 'text') return;

    const start = el ? el.selectionStart : 0;
    const end = el ? el.selectionEnd : 0;
    const lineStart = seg.value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
    const rawLineEnd = seg.value.indexOf('\n', end);
    const lineEnd = rawLineEnd === -1 ? seg.value.length : rawLineEnd;

    const block = seg.value.slice(lineStart, lineEnd);
    const blockLines = block.split('\n');
    const nextBlock = blockLines
      .map((l) => (outdent ? l.replace(/^ {1,2}/, '') : `  ${l}`))
      .join('\n');

    const delta = nextBlock.length - block.length;
    const nextValue = seg.value.slice(0, lineStart) + nextBlock + seg.value.slice(lineEnd);
    updateTextSegment(targetIdx, nextValue);

    window.requestAnimationFrame(() => {
      const updatedEl = segmentRefs.current.get(targetIdx);
      if (updatedEl) {
        updatedEl.focus();
        if (start === end) {
          const pos = Math.max(lineStart, start + delta);
          updatedEl.setSelectionRange(pos, pos);
        } else {
          updatedEl.setSelectionRange(lineStart, lineStart + nextBlock.length);
        }
      }
    });
  };

  const handleSegmentKeyDown = (
    segIdx: number,
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      tactileAudio.playKey(keystrokeSound, e.key);
    }
    if (zenMode && typewriterMode && e.key !== 'Escape') {
      setZenChromeHidden(true);
    }
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();

    if (mod && !e.shiftKey && !e.altKey) {
      if (key === 'b') {
        e.preventDefault();
        toggleWrapFormat('**', '**', 'bold text', segIdx);
      } else if (key === 'i') {
        e.preventDefault();
        toggleWrapFormat('*', '*', 'italic text', segIdx);
      } else if (key === 'u') {
        e.preventDefault();
        toggleWrapFormat('<u>', '</u>', 'underlined text', segIdx);
      } else if (key === 'k') {
        e.preventDefault();
        insertSnippet('[', '](https://)', 'link text');
      }
    } else if (mod && e.shiftKey) {
      if (key === 'x') {
        e.preventDefault();
        toggleWrapFormat('~~', '~~', 'text', segIdx);
      } else if (key === 'h') {
        e.preventDefault();
        toggleWrapFormat('<mark>', '</mark>', 'highlighted text', segIdx);
      } else if (e.key === '7' || e.key === '&') {
        e.preventDefault();
        toggleLinePrefix('1. ', segIdx);
      } else if (e.key === '8' || e.key === '*') {
        e.preventDefault();
        toggleLinePrefix('- ', segIdx);
      } else if (key === 'c') {
        e.preventDefault();
        toggleLinePrefix('- [ ] ', segIdx);
      }
    } else if (mod && e.altKey) {
      if (e.key === '1') {
        e.preventDefault();
        toggleLinePrefix('# ', segIdx);
      } else if (e.key === '2') {
        e.preventDefault();
        toggleLinePrefix('## ', segIdx);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      indentSelectionLines(e.shiftKey, segIdx);
    }
  };

  const insertVisualTable = (bodyRows: number, cols: number) => {
    const newTable = createEmptyTable(bodyRows, cols);
    const targetIdx = getTargetTextIndex();
    const seg = segments[targetIdx];
    const el = segmentRefs.current.get(targetIdx);

    if (seg && seg.type === 'text') {
      const pos = el ? el.selectionStart : seg.value.length;
      const before = seg.value.slice(0, pos).trimEnd();
      const after = seg.value.slice(pos).trimStart();
      const next: MarkdownSegment[] = [
        ...segments.slice(0, targetIdx),
        { type: 'text', value: before },
        { type: 'table', table: newTable },
        { type: 'text', value: after },
        ...segments.slice(targetIdx + 1),
      ];
      commitSegments(next);
    } else {
      commitSegments([
        ...segments,
        { type: 'table', table: newTable },
        { type: 'text', value: '' },
      ]);
    }
  };

  const handleAttachFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const added: NoteAttachment[] = [];
    for (const file of Array.from(fileList)) {
      const isImg = file.type.startsWith('image/');
      const isVid = file.type.startsWith('video/');
      const isAud = file.type.startsWith('audio/');
      const isPdf =
        file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      if (!isImg && !isVid && !isAud && !isPdf) {
        onNotify(`Skipped "${file.name}" — attach image, video, audio, or PDF files.`);
        continue;
      }
      if (file.size > 18 * 1024 * 1024) {
        onNotify(`"${file.name}" exceeds the 18 MB offline attachment limit.`);
        continue;
      }
      const url = await fileToDataUrl(file);
      added.push({
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        type: isPdf ? 'pdf' : isImg ? 'image' : isAud ? 'audio' : 'video',
        mimeType: file.type || (isPdf ? 'application/pdf' : 'application/octet-stream'),
        url,
        size: file.size,
        addedAt: Date.now(),
      });
    }
    if (added.length > 0) {
      setAttachments((prev) => [...prev, ...added]);
      onNotify(`Attached ${added.length} ${added.length === 1 ? 'file' : 'files'} offline.`);
    }
  };

  // Live browser SpeechRecognition dictation
  const toggleLiveDictation = () => {
    setShowVoiceMenu(false);
    if (dictating) {
      recognitionRef.current?.stop();
      setDictating(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      onNotify('Live dictation is unavailable in this browser. Try Record & Transcribe instead.');
      return;
    }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = 'en-US';
    rec.onresult = (event) => {
      let chunk = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) {
          chunk += `${event.results[i][0].transcript} `;
        }
      }
      if (chunk.trim()) {
        setContent((prev) => (prev && !prev.endsWith('\n') && !prev.endsWith(' ') ? `${prev} ${chunk.trim()}` : `${prev}${chunk.trim()}`));
      }
    };
    rec.onerror = (ev) => {
      setDictating(false);
      onNotify(`Dictation stopped: ${ev.error}`);
    };
    rec.onend = () => setDictating(false);
    recognitionRef.current = rec;
    rec.start();
    setDictating(true);
    onNotify('Live dictation started — speak naturally.');
  };

  // Send recorded/uploaded audio to Gemini transcription endpoint
  const transcribeBlob = async (blob: Blob, mimeType: string) => {
    if (!isOnline) {
      onNotify('Audio file transcription requires an active connection. Use live dictation or reconnect.');
      return;
    }
    setTranscribing(true);
    try {
      const audioBase64 = await blobToBase64(blob);
      const res = await fetch('/api/ai/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioBase64, mimeType }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || `Transcription failed (${res.status})`);
      }
      if (data.text) {
        setContent((prev) => `${prev}${prev.trim() ? '\n\n' : ''}${data.text}`);
        onNotify('Voice recording transcribed into your note.');
      } else {
        onNotify('No speech detected in the recording.');
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Transcription failed.');
    } finally {
      setTranscribing(false);
    }
  };

  const toggleGeminiAudioRecord = async () => {
    setShowVoiceMenu(false);
    if (recordingAudio && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecordingAudio(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const mr = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        void transcribeBlob(blob, mimeType);
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecordingAudio(true);
      onNotify('Recording audio… click Stop when finished to transcribe.');
    } catch {
      onNotify('Microphone permission denied or unavailable.');
    }
  };

  const toggleOfflineVoiceMemo = async () => {
    setShowVoiceMenu(false);
    if (recordingMemo && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecordingMemo(false);
      if (memoTimerRef.current) {
        window.clearInterval(memoTimerRef.current);
        memoTimerRef.current = null;
      }
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const mr = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];
      const startedAt = Date.now();
      setMemoSeconds(0);
      memoTimerRef.current = window.setInterval(() => {
        setMemoSeconds(Math.round((Date.now() - startedAt) / 1000));
      }, 500);
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (memoTimerRef.current) {
          window.clearInterval(memoTimerRef.current);
          memoTimerRef.current = null;
        }
        const durationSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        void blobToDataUrl(blob).then((url) => {
          const stamp = new Date().toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit',
          });
          const att: NoteAttachment = {
            id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: `Voice Memo (${stamp})`,
            type: 'audio',
            mimeType,
            url,
            size: blob.size,
            durationSec,
            addedAt: Date.now(),
          };
          setAttachments((prev) => [...prev, att]);
          onNotify('Voice memo saved inside note.');
        });
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecordingMemo(true);
      onNotify('Recording offline voice memo…');
    } catch {
      onNotify('Microphone permission denied or unavailable.');
    }
  };

  const handleAudioFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setShowVoiceMenu(false);
    if (!file) return;
    await transcribeBlob(file, file.type || 'audio/mp3');
    if (audioUploadRef.current) audioUploadRef.current.value = '';
  };

  const currentSnapshot: Note = {
    ...note,
    title: title.trim() || 'Untitled Note',
    category: category.trim() || 'General',
    tags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean),
    color,
    font,
    fontSize,
    lineHeight,
    paperTexture,
    pinned,
    isDraft,
    boardStatus,
    dueAt,
    recurrence,
    notifyBeforeMinutes: dueAt ? notifyBeforeMinutes : undefined,
    wordGoal,
    attachments,
    coverId,
    coverImageUrl,
    iconKey,
  };

  // Trigger quick-launch Voice Memo or Sketch if opened from Studio Pulse
  const consumedQuickActionRef = useRef(false);
  useEffect(() => {
    if (!initialQuickAction || consumedQuickActionRef.current) return;
    consumedQuickActionRef.current = true;
    onConsumeInitialQuickAction?.();
    if (initialQuickAction === 'sketch') {
      setShowSketchModal(true);
    } else if (initialQuickAction === 'voice') {
      void toggleOfflineVoiceMemo();
    }
  });

  const handleExplicitSave = (asDraft: boolean) => {
    const wasDraft = isDraft;
    setIsDraft(asDraft);
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    const { updated, plainContent } = buildPendingSavePayload(asDraft);
    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);
    markSavedNow(
      JSON.stringify({
        id: note.id,
        title,
        content,
        category,
        tags: parsedTags.join(','),
        color,
        font,
        fontSize,
        lineHeight,
        paperTexture,
        pinned,
        isDraft: asDraft,
        boardStatus,
        dueAt,
        recurrence,
        notifyBeforeMinutes,
        wordGoal,
        snapLen: updated.snapshots?.length ?? snapshots.length,
        attLen: attachments.length,
        coverId: coverId ?? '',
        coverImageUrl: coverImageUrl ?? '',
        iconKey: iconKey ?? '',
      })
    );
    onSaveDraft(updated, plainContent);
    if (asDraft) {
      onNotify('Saved to Drafts.');
    } else if (wasDraft) {
      onNotify(`Saved & published to "${updated.category}".`);
    } else {
      onNotify('Note saved.');
    }
  };

  // Support Ctrl/Cmd + S, Ctrl/Cmd + F, Ctrl/Cmd + H inside editor
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod || e.shiftKey) return;
      const key = e.key.toLowerCase();
      if (key === 's') {
        e.preventDefault();
        handleExplicitSave(isDraft);
      } else if (key === 'f') {
        e.preventDefault();
        setShowFindReplace(true);
        window.requestAnimationFrame(() => findInputRef.current?.focus());
      } else if (key === 'h') {
        e.preventDefault();
        setShowFindReplace(true);
        setShowReplaceRow(true);
        window.requestAnimationFrame(() => findInputRef.current?.focus());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const flushPendingNow = () => {
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    if (hasPendingChangesRef.current) {
      const { updated, plainContent } = buildPendingSavePayload();
      hasPendingChangesRef.current = false;
      onSaveDraft(updated, plainContent);
    }
  };

  const flushAndBack = () => {
    flushPendingNow();
    onBack();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        void handleAttachFiles(e.dataTransfer.files);
      }}
      onMouseMove={() => {
        if (zenChromeHidden) setZenChromeHidden(false);
      }}
      className={`flex flex-col h-full w-full transition-colors duration-200 ${
        zenMode ? 'fixed inset-0 z-40' : 'relative'
      }`}
      style={{ backgroundColor: bg, color: text }}
    >
      {/* Top Studio Header */}
      <header
        className={`pt-safe flex items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 min-h-13.5 py-2 border-b shrink-0 no-print transition-opacity duration-300 ${
          zenMode && typewriterMode && zenChromeHidden ? 'opacity-10 hover:opacity-100' : 'opacity-100'
        }`}
        style={{ borderColor: `${border}cc` }}
      >
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={flushAndBack}
            aria-label="Back to notes"
            className="inline-flex items-center justify-center gap-1.5 min-h-9.5 min-w-9.5 sm:min-w-0 px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-medium hover:bg-black/10 dark:hover:bg-white/10 active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Stacks</span>
          </button>

          {!zenMode && (
            <>
              <button
                type="button"
                onClick={() => handleExplicitSave(false)}
                title={isDraft ? 'Save & publish note to folder (Ctrl+S)' : 'Save note now (Ctrl+S)'}
                className="inline-flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-xl text-xs font-semibold bg-(--echo-accent) text-(--echo-accent-fg) hover:opacity-90 active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
              >
                <Save className="h-3.5 w-3.5" />
                <span className="sm:hidden">
                  {justSaved && !isDraft ? 'Saved!' : isDraft ? 'Publish' : 'Save'}
                </span>
                <span className="hidden sm:inline">
                  {justSaved && !isDraft ? 'Saved!' : isDraft ? 'Save & Publish' : 'Save Note'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleExplicitSave(true)}
                title="Save in Drafts"
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border hover:bg-black/8 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                style={{ borderColor: border }}
              >
                <FilePenLine className="h-3.5 w-3.5" />
                <span>
                  {justSaved && isDraft ? 'Draft Saved!' : isDraft ? 'Save Draft' : 'Save as Draft'}
                </span>
              </button>

              <span className="hidden xl:inline text-[11px] truncate max-w-45" style={{ color: muted }}>
                {isDraft ? 'Draft · ' : ''}
                {isAuthenticated
                  ? isOnline
                    ? 'Auto-saved · Synced'
                    : 'Auto-saved offline'
                  : localAutoSave
                    ? 'Auto-saved on device'
                    : 'Guest session · Not saved'}
              </span>
            </>
          )}
        </div>

        {/* Right & Center Studio Controls (zero-overlap on phones) */}
        <div className="flex items-center justify-end gap-1 sm:gap-1.5 shrink-0">
          {/* Mode switch */}
          <div
            className="flex items-center gap-0.5 p-0.5 rounded-xl border shrink-0"
            style={{ borderColor: border, backgroundColor: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.45)' }}
          >
            {(
              [
                { id: 'write', icon: PenLine, label: 'Write', hideMobile: false },
                { id: 'split', icon: Columns2, label: 'Split', hideMobile: true },
                { id: 'preview', icon: Eye, label: 'Preview', hideMobile: false },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPaneMode(m.id)}
                title={m.label}
                aria-label={`${m.label} mode`}
                className={`${m.hideMobile ? 'hidden sm:inline-flex' : 'inline-flex'} items-center justify-center gap-1.5 min-h-8 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  paneMode === m.id
                    ? 'bg-[#E5A235] text-[#171208]'
                    : 'opacity-75 hover:opacity-100'
                }`}
              >
                <m.icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{m.label}</span>
              </button>
            ))}
          </div>

          {/* Font & Color Scheme */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowStyleMenu((v) => !v);
                setShowExportMenu(false);
                setShowVoiceMenu(false);
                setShowMobileActions(false);
              }}
              title="Typography & color palette"
              aria-label="Typography and color palette"
              className="inline-flex items-center justify-center gap-1.5 min-h-9.5 min-w-9.5 sm:min-w-0 px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-medium hover:bg-black/10 dark:hover:bg-white/10 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <TypeIcon className="h-4 w-4" />
              <Palette className="h-3.5 w-3.5 hidden sm:block" />
            </button>
            {showStyleMenu && (
              <div className="fixed inset-x-3 top-16 sm:inset-auto sm:absolute sm:right-0 sm:top-11 sm:w-80 max-h-[72dvh] overflow-y-auto rounded-2xl border border-black/12 dark:border-white/12 bg-white dark:bg-[#151920] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl p-4 z-40 space-y-4">
                <div>
                  <div className="text-xs font-semibold text-[#6B7280] dark:text-[#98A0AE] mb-2">
                    Note Color Palette
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {BUILT_IN_COLOR_KEYS.map((k) => {
                      const p = BUILT_IN_PALETTES[k];
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setColor(k)}
                          title={`${p.label} (${p.suggestedTag})`}
                          className={`h-7 w-7 rounded-lg cursor-pointer transition-transform ${
                            color === k ? 'ring-2 ring-[#E5A235] ring-offset-2 ring-offset-white dark:ring-offset-[#151920] scale-105' : 'hover:scale-105'
                          }`}
                          style={{ backgroundColor: p.swatch }}
                        />
                      );
                    })}
                    {customPalettes.map((cp) => {
                      const key: NoteColorKey = `custom:${cp.id}`;
                      return (
                        <button
                          key={cp.id}
                          type="button"
                          onClick={() => setColor(key)}
                          title={cp.name}
                          className={`h-7 w-7 rounded-lg cursor-pointer border border-white/30 transition-transform ${
                            color === key ? 'ring-2 ring-[#E5A235] ring-offset-2 scale-105' : 'hover:scale-105'
                          }`}
                          style={{ backgroundColor: cp.accent }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-[#6B7280] dark:text-[#98A0AE]">Font Size</span>
                    <span className="font-mono tabular-nums">{fontSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={13}
                    max={28}
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    className="w-full h-1.5 rounded-lg accent-[#E5A235] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-[#6B7280] dark:text-[#98A0AE]">Line Height</span>
                    <span className="font-mono tabular-nums">{lineHeight.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={140}
                    max={210}
                    value={Math.round(lineHeight * 100)}
                    onChange={(e) => setLineHeight(Number(e.target.value) / 100)}
                    className="w-full h-1.5 rounded-lg accent-[#E5A235] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="text-xs font-semibold text-[#6B7280] dark:text-[#98A0AE] mb-2">
                    Paper Canvas Texture
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'minimal', label: 'Minimal', previewClass: 'echo-paper-minimal' },
                        { id: 'dot-grid', label: 'Dot Grid', previewClass: 'echo-paper-dot-grid' },
                        { id: 'ruled', label: 'Ruled Paper', previewClass: 'echo-paper-ruled' },
                        { id: 'linen', label: 'Warm Linen', previewClass: 'echo-paper-linen' },
                      ] as const
                    ).map((tex) => {
                      const active = paperTexture === tex.id;
                      return (
                        <button
                          key={tex.id}
                          type="button"
                          onClick={() => setPaperTexture(tex.id)}
                          className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'border-[#E5A235] bg-[#E5A235]/12 ring-1 ring-[#E5A235]'
                              : 'border-black/10 dark:border-white/10 hover:bg-black/4 dark:hover:bg-white/6'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-7 w-7 rounded-lg border border-black/12 dark:border-white/12 shrink-0 ${tex.previewClass}`}
                            style={{ backgroundColor: bg }}
                          />
                          <span className="text-xs font-medium truncate">{tex.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#6B7280] dark:text-[#98A0AE]">
                    Standard & Handwriting Fonts
                  </div>
                  <div className="space-y-1">
                    {NOTE_FONTS.map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => {
                          setFont(f.key);
                          setFontSize(f.defaultSize);
                        }}
                        className={`w-full px-3 py-2 rounded-lg text-left border transition-colors cursor-pointer ${
                          font === f.key
                            ? 'border-[#E5A235] bg-[#E5A235]/12'
                            : 'border-transparent hover:bg-black/5 dark:hover:bg-white/6'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                          <span>{f.label}</span>
                          <span>{f.group}</span>
                        </div>
                        <div className={`${f.className} text-base leading-snug mt-0.5`}>
                          {f.sample}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {onChangeKeystrokeSound && (
                  <div className="pt-2 border-t border-black/8 dark:border-white/10 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6B7280] dark:text-[#98A0AE]">
                      <Volume2 className="h-3.5 w-3.5 text-(--echo-accent)" />
                      <span>Tactile Keystroke Sound</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {KEYSTROKE_SOUND_OPTIONS.map((opt) => {
                        const active = keystrokeSound === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              onChangeKeystrokeSound(opt.id);
                              if (opt.id !== 'off') tactileAudio.playKey(opt.id, 'a');
                            }}
                            className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium text-left cursor-pointer transition-colors ${
                              active
                                ? 'border-[#E5A235] bg-[#E5A235]/15 text-[#E5A235] font-semibold'
                                : 'border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/6'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Voice-to-text & Offline Voice Memo (Tablet/Desktop header; mobile uses Studio Sheet) */}
          <div className="relative hidden md:block">
            {recordingMemo ? (
              <button
                type="button"
                onClick={() => void toggleOfflineVoiceMemo()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-rose-600 text-white hover:bg-rose-700 cursor-pointer whitespace-nowrap tabular-nums"
              >
                <Square className="h-3 w-3 fill-white" />
                Save Memo ({Math.floor(memoSeconds / 60)}:{String(memoSeconds % 60).padStart(2, '0')})
              </button>
            ) : recordingAudio ? (
              <button
                type="button"
                onClick={() => void toggleGeminiAudioRecord()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-rose-600 text-white hover:bg-rose-700 cursor-pointer whitespace-nowrap"
              >
                <Square className="h-3 w-3 fill-white" />
                Stop Rec
              </button>
            ) : dictating ? (
              <button
                type="button"
                onClick={toggleLiveDictation}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-rose-600 text-white hover:bg-rose-700 cursor-pointer whitespace-nowrap"
              >
                <MicOff className="h-3.5 w-3.5" />
                Stop
              </button>
            ) : transcribing ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setShowVoiceMenu((v) => !v);
                  setShowStyleMenu(false);
                  setShowExportMenu(false);
                }}
                title="Voice memo & speech-to-text"
                className="p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              >
                <Mic className="h-4 w-4" />
              </button>
            )}
            {showVoiceMenu && (
              <div className="absolute right-0 top-10 w-64 rounded-xl border border-black/12 dark:border-white/12 bg-white dark:bg-[#151920] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl py-1.5 z-30 text-xs">
                <button
                  type="button"
                  onClick={() => void toggleOfflineVoiceMemo()}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                >
                  <div className="font-medium flex items-center gap-2">
                    <Mic className="h-3.5 w-3.5 text-rose-500" />
                    Record Voice Memo (Offline)
                  </div>
                  <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
                    Saves an audio clip directly in this note
                  </div>
                </button>
                <button
                  type="button"
                  onClick={toggleLiveDictation}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                >
                  <div className="font-medium flex items-center gap-2">
                    <Mic className="h-3.5 w-3.5 text-[#E5A235]" />
                    Live Browser Dictation
                  </div>
                  <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
                    Streams speech right as you talk
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => void toggleGeminiAudioRecord()}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                >
                  <div className="font-medium flex items-center gap-2">
                    <Mic className="h-3.5 w-3.5 text-emerald-500" />
                    Record & Transcribe
                  </div>
                  <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
                    High-accuracy AI audio transcription
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => audioUploadRef.current?.click()}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                >
                  <div className="font-medium flex items-center gap-2">
                    <Upload className="h-3.5 w-3.5" />
                    Upload Audio File
                  </div>
                  <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
                    Transcribe MP3, WAV, M4A, WebM
                  </div>
                </button>
              </div>
            )}
            <input
              ref={audioUploadRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => void handleAudioFileUpload(e)}
            />
          </div>

          {/* Read-Aloud TTS (Tablet/Desktop) */}
          <div className="hidden md:block">
            <ReadAloudButton
              title={title}
              content={content}
              onNotify={onNotify}
            />
          </div>

          {/* Soundscapes & Timer (Tablet/Desktop) */}
          <button
            type="button"
            onClick={onOpenSoundscapes}
            title="Ambient soundscapes & focus timer"
            className={`hidden md:inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer whitespace-nowrap ${
              timerRunning || audioPlaying ? 'text-[#E5A235] font-medium' : ''
            }`}
          >
            <Headphones className="h-4 w-4" />
            {timerRunning && <span className="font-mono tabular-nums">{timerClock}</span>}
          </button>

          {/* Study Flashcards if note contains :::toggle or Q :: A pairs */}
          {flashcards.length > 0 && onStudyFlashcards && (
            <button
              type="button"
              onClick={() => onStudyFlashcards(flashcards, title.trim() || 'Untitled Note')}
              title={`Study ${flashcards.length} flashcards`}
              className="hidden md:inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer whitespace-nowrap"
            >
              <GraduationCap className="h-4 w-4 text-(--echo-accent)" />
              <span className="tabular-nums">{flashcards.length}</span>
            </button>
          )}

          {/* Deep Think (Tablet/Desktop) */}
          <button
            type="button"
            onClick={() => onOpenThink(currentSnapshot, content)}
            title="Deep Think analysis"
            className="hidden md:inline-flex p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <Brain className="h-4 w-4" />
          </button>

          {!zenMode && (
            <>
              <button
                type="button"
                onClick={() => setShowHistoryModal(true)}
                title="Version history & snapshots"
                className="hidden md:inline-flex p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              >
                <History className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowOutline((v) => !v)}
                title="Document outline & backlinks"
                className={`hidden md:inline-flex p-2 rounded-lg transition-colors cursor-pointer ${
                  showOutline
                    ? 'bg-[#E5A235]/20 text-[#E5A235]'
                    : 'hover:bg-black/10 dark:hover:bg-white/10'
                }`}
              >
                <ListTree className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowComparePane((v) => !v)}
                title="Resizable Split View (Note, PDF, or Study Formulas)"
                className={`hidden lg:inline-flex p-2 rounded-lg transition-colors cursor-pointer ${
                  showComparePane
                    ? 'bg-[#E5A235]/20 text-[#E5A235]'
                    : 'hover:bg-black/10 dark:hover:bg-white/10'
                }`}
              >
                <BookOpenText className="h-4 w-4" />
              </button>

              {onPopOutSticky && (
                <button
                  type="button"
                  onClick={() => onPopOutSticky(currentSnapshot, content)}
                  title="Pop out as always-on-top floating sticky note"
                  className="hidden sm:inline-flex p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  <ExternalLink className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setPinned((p) => !p)}
                title={pinned ? 'Unpin' : 'Pin note'}
                className="hidden sm:inline-flex p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              >
                <Pin className={`h-4 w-4 ${pinned ? 'text-[#E5A235] fill-[#E5A235]' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => onOpenEncrypt(currentSnapshot)}
                title="Encrypt note"
                className="hidden sm:inline-flex p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              >
                {note.isEncrypted ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => onOpenShare(currentSnapshot, content)}
                title="Share & publish"
                className="hidden sm:inline-flex p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              >
                <Share2 className="h-4 w-4" />
              </button>

              {/* Export dropdown */}
              <div className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => {
                    setShowExportMenu((v) => !v);
                    setShowStyleMenu(false);
                    setShowVoiceMenu(false);
                  }}
                  title="Export note"
                  className="p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                </button>
                {showExportMenu && (
                  <div className="absolute right-0 top-10 w-48 rounded-xl border border-black/12 dark:border-white/12 bg-white dark:bg-[#151920] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl py-1.5 z-30 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setShowExportMenu(false);
                        exportNoteAsPdf(currentSnapshot, content);
                        onNotify('Exported PDF document.');
                      }}
                      className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" /> PDF Document
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowExportMenu(false);
                        void exportNoteAsEpub(currentSnapshot, content).then(() =>
                          onNotify('Exported ePub 3.0 book.')
                        );
                      }}
                      className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5" /> ePub 3.0 Book
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowExportMenu(false);
                        exportNoteAsMarkdown(currentSnapshot, content);
                        onNotify('Exported Markdown.');
                      }}
                      className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                    >
                      <FileCode2 className="h-3.5 w-3.5" /> Markdown (.md)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowExportMenu(false);
                        exportNoteAsHtml(currentSnapshot, content, customPalettes);
                        onNotify('Exported HTML.');
                      }}
                      className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                    >
                      <FileCode2 className="h-3.5 w-3.5" /> HTML (.html)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowExportMenu(false);
                        exportNoteAsTxt(currentSnapshot, content);
                        onNotify('Exported plain text.');
                      }}
                      className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" /> Plain Text (.txt)
                    </button>
                    <div className="my-1 border-t border-black/8 dark:border-white/10" />
                    <button
                      type="button"
                      onClick={() => {
                        setShowExportMenu(false);
                        window.print();
                      }}
                      className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                    >
                      <Printer className="h-3.5 w-3.5" /> Print
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Distraction-free Zen mode (Tablet/Desktop; mobile inside Studio Sheet) */}
          <button
            type="button"
            onClick={() => setZenMode((z) => !z)}
            title={zenMode ? 'Exit Zen Mode' : 'Distraction-free Zen Mode'}
            className="hidden md:inline-flex p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            {zenMode ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          {/* Mobile Studio Actions Sheet Button (< md) */}
          <button
            type="button"
            onClick={() => {
              setShowMobileActions((v) => !v);
              setShowStyleMenu(false);
              setShowExportMenu(false);
              setShowVoiceMenu(false);
            }}
            aria-label="Note tools and options"
            title="Note tools and options"
            className={`md:hidden relative inline-flex items-center justify-center min-h-9.5 min-w-9.5 rounded-xl transition-all active:scale-95 cursor-pointer ${
              recordingMemo || recordingAudio || dictating
                ? 'bg-rose-600 text-white'
                : showMobileActions
                  ? 'bg-(--echo-accent)/20 text-(--echo-accent)'
                  : 'hover:bg-black/10 dark:hover:bg-white/10'
            }`}
          >
            <MoreVertical className="h-4 w-4" />
            {(dueAt || recordingMemo || recordingAudio || dictating) && (
              <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-(--echo-accent)" />
            )}
          </button>
        </div>
      </header>

      {/* Multi-Note Tab Strip */}
      {!zenMode && openTabs.length > 0 && (
        <div
          className="flex items-center gap-1.5 px-3 sm:px-6 py-1.5 border-b overflow-x-auto no-scrollbar shrink-0 no-print bg-black/2 dark:bg-black/15"
          style={{ borderColor: `${border}77` }}
        >
          {openTabs.map((tab) => {
            const active = tab.id === note.id;
            return (
              <div
                key={tab.id}
                className={`group inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 min-h-8 rounded-lg text-xs border transition-colors shrink-0 max-w-45 sm:max-w-50 ${
                  active
                    ? 'bg-(--echo-accent)/18 border-(--echo-accent)/45 font-semibold'
                    : 'border-transparent hover:bg-black/6 dark:hover:bg-white/8 opacity-75 hover:opacity-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (!active && onSelectTab) {
                      flushPendingNow();
                      onSelectTab(tab);
                    }
                  }}
                  className="truncate cursor-pointer text-left"
                  title={tab.title || 'Untitled Note'}
                >
                  {tab.title || 'Untitled Note'}
                </button>
                {openTabs.length > 1 && onCloseTab && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (active) flushPendingNow();
                      onCloseTab(tab.id);
                    }}
                    title="Close tab"
                    aria-label={`Close ${tab.title || 'Untitled Note'}`}
                    className="p-1 rounded hover:bg-black/12 dark:hover:bg-white/14 opacity-70 group-hover:opacity-100 cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Subtle Markdown Toolbar */}
      {paneMode !== 'preview' && !zenMode && (
        <div
          className="relative flex items-center gap-1 px-3 sm:px-6 py-1.5 border-b shrink-0 no-print"
          style={{ borderColor: `${border}88`, color: muted }}
        >
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {[
              { icon: Heading1, title: 'Heading 1 (Ctrl+Alt+1)', fn: () => toggleLinePrefix('# ') },
              { icon: Heading2, title: 'Heading 2 (Ctrl+Alt+2)', fn: () => toggleLinePrefix('## ') },
              { icon: Bold, title: 'Bold (Ctrl+B)', fn: () => toggleWrapFormat('**', '**', 'bold text') },
              { icon: Italic, title: 'Italic (Ctrl+I)', fn: () => toggleWrapFormat('*', '*', 'italic text') },
              { icon: Underline, title: 'Underline (Ctrl+U)', fn: () => toggleWrapFormat('<u>', '</u>', 'underlined text') },
              { icon: Strikethrough, title: 'Strikethrough (Ctrl+Shift+X)', fn: () => toggleWrapFormat('~~', '~~', 'text') },
              { icon: Highlighter, title: 'Highlight (Ctrl+Shift+H)', fn: () => toggleWrapFormat('<mark>', '</mark>', 'highlighted text') },
              { icon: Quote, title: 'Blockquote', fn: () => toggleLinePrefix('> ') },
              { icon: Code, title: 'Code block', fn: () => insertSnippet('```\n', '\n```', 'code') },
              { icon: List, title: 'Bullet list (Ctrl+Shift+8)', fn: () => toggleLinePrefix('- ') },
              { icon: ListOrdered, title: 'Numbered list (Ctrl+Shift+7)', fn: () => toggleLinePrefix('1. ') },
              { icon: CheckSquare, title: 'Checklist (Ctrl+Shift+C)', fn: () => toggleLinePrefix('- [ ] ') },
              { icon: Link2, title: 'Link (Ctrl+K)', fn: () => insertSnippet('[', '](https://)', 'link text') },
            ].map((btn) => (
              <button
                key={btn.title}
                type="button"
                onClick={btn.fn}
                title={btn.title}
                className="p-1.5 rounded-md hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <btn.icon className="h-3.5 w-3.5" />
              </button>
            ))}

            {/* Visual Table Picker Trigger */}
            <button
              type="button"
              onClick={() => {
                setShowTablePicker((v) => !v);
                setShowStyleMenu(false);
                setShowExportMenu(false);
                setShowVoiceMenu(false);
              }}
              title="Insert Table"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                showTablePicker
                  ? 'bg-[#E5A235] text-[#171208] font-medium'
                  : 'hover:bg-black/10 dark:hover:bg-white/10'
              }`}
            >
              <Table className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Table</span>
            </button>

            {/* Slash Insert Trigger */}
            <button
              type="button"
              onClick={() => {
                setShowSlashMenu((v) => !v);
                setShowTablePicker(false);
              }}
              title="Insert block (/)"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                showSlashMenu
                  ? 'bg-[#E5A235] text-[#171208] font-medium'
                  : 'hover:bg-black/10 dark:hover:bg-white/10'
              }`}
            >
              <Slash className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Blocks</span>
            </button>

            {/* Freehand Sketch Pad */}
            <button
              type="button"
              onClick={() => setShowSketchModal(true)}
              title="Open freehand sketch canvas"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <PenTool className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sketch</span>
            </button>

            {/* Typewriter Focus Scroll */}
            <button
              type="button"
              onClick={() => setTypewriterMode((v) => !v)}
              title="Typewriter scrolling & focus dimming"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                typewriterMode
                  ? 'bg-[#E5A235]/20 text-[#E5A235] font-medium'
                  : 'hover:bg-black/10 dark:hover:bg-white/10'
              }`}
            >
              <AlignCenterVertical className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Typewriter</span>
            </button>

            <div className="h-4 w-px bg-current opacity-20 mx-1 shrink-0" />

            <button
              type="button"
              onClick={() => {
                setShowFindReplace((v) => !v);
                window.requestAnimationFrame(() => findInputRef.current?.focus());
              }}
              title="Find & Replace (Ctrl+F / Ctrl+H)"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                showFindReplace
                  ? 'bg-[#E5A235]/20 text-[#E5A235] font-medium'
                  : 'hover:bg-black/10 dark:hover:bg-white/10'
              }`}
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Find</span>
            </button>

            <button
              type="button"
              onClick={() => mediaInputRef.current?.click()}
              title="Attach image, video, audio, or PDF"
              className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Paperclip className="h-3.5 w-3.5" />
              Attach
            </button>
          </div>

          {/* Slash Command Block Picker */}
          {showSlashMenu && (
            <div className="fixed inset-x-3 top-36 sm:inset-auto sm:absolute sm:left-80 sm:top-11 z-40 sm:w-64 max-h-[60dvh] overflow-y-auto rounded-2xl border border-black/12 dark:border-white/14 bg-white dark:bg-[#151920] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl py-2 text-xs">
              <div className="px-3 py-1 text-[10px] font-medium opacity-55">
                Slash Commands (type / on a new line)
              </div>
              {[
                { id: 'table', label: '/table', desc: 'Visual editable 3×3 table' },
                { id: 'callout', label: '/callout', desc: 'Note callout box' },
                { id: 'tip', label: '/tip', desc: 'Emerald tip box' },
                { id: 'warning', label: '/warning', desc: 'Warning callout box' },
                { id: 'toggle', label: '/toggle', desc: 'Collapsible section' },
                { id: 'math', label: '/math', desc: 'LaTeX equation block' },
                { id: 'diagram', label: '/diagram', desc: 'Mermaid flowchart' },
                { id: 'sketch', label: '/sketch', desc: 'Freehand drawing pad' },
                { id: 'link', label: '/link', desc: '[[WikiLink]] to another note' },
                { id: 'checklist', label: '/checklist', desc: 'Interactive tasks' },
                { id: 'code', label: '/code', desc: 'Fenced code block' },
                { id: 'divider', label: '/divider', desc: 'Horizontal rule' },
                { id: 'date', label: '/date', desc: 'Insert today’s date' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => runSlashCommand(item.id)}
                  className="w-full px-3.5 py-2 sm:py-1.5 flex items-center justify-between gap-2 hover:bg-black/5 dark:hover:bg-white/8 text-left cursor-pointer"
                >
                  <span className="font-mono font-semibold text-[#C8861A] dark:text-[#F0B956]">
                    {item.label}
                  </span>
                  <span className="text-[11px] opacity-65 truncate">{item.desc}</span>
                </button>
              ))}
            </div>
          )}

          {/* MS Word-style Table Grid Size Picker Popover */}
          {showTablePicker && (
            <div className="fixed left-1/2 -translate-x-1/2 top-36 sm:translate-x-0 sm:inset-auto sm:absolute sm:left-64 sm:top-11 z-40">
              <TableGridPicker
                onPick={(bodyRows, cols) => insertVisualTable(bodyRows, cols)}
                onClose={() => setShowTablePicker(false)}
              />
            </div>
          )}

          <input
            ref={mediaInputRef}
            type="file"
            multiple
            accept="image/*,video/*,audio/*,application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              void handleAttachFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>
      )}

      {/* Find & Replace Bar (Ctrl+F / Ctrl+H) */}
      {showFindReplace && !zenMode && paneMode !== 'preview' && (
        <div
          className="px-4 sm:px-6 py-2 border-b bg-black/3 dark:bg-black/25 flex flex-wrap items-center gap-2 text-xs shrink-0 no-print"
          style={{ borderColor: `${border}88` }}
        >
          <div className="flex items-center gap-1.5 bg-white/75 dark:bg-black/30 border border-black/12 dark:border-white/14 rounded-lg px-2.5 py-1">
            <Search className="h-3.5 w-3.5 opacity-60 shrink-0" />
            <input
              ref={findInputRef}
              type="text"
              value={findQuery}
              onChange={(e) => {
                setFindQuery(e.target.value);
                setActiveMatchIdx(0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  jumpToMatch(e.shiftKey ? activeMatchIdx - 1 : activeMatchIdx + 1);
                } else if (e.key === 'Escape') {
                  setShowFindReplace(false);
                }
              }}
              placeholder="Find in note…"
              className="w-40 sm:w-52 bg-transparent focus:outline-none text-xs"
            />
            <span className="text-[11px] opacity-65 tabular-nums shrink-0">
              {findQuery
                ? findMatches.length > 0
                  ? `${Math.min(activeMatchIdx + 1, findMatches.length)}/${findMatches.length}`
                  : '0/0'
                : ''}
            </span>
          </div>

          <button
            type="button"
            onClick={() => jumpToMatch(activeMatchIdx - 1)}
            disabled={findMatches.length === 0}
            title="Previous match"
            className="p-1.5 rounded-lg border border-black/10 dark:border-white/12 hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer"
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => jumpToMatch(activeMatchIdx + 1)}
            disabled={findMatches.length === 0}
            title="Next match"
            className="p-1.5 rounded-lg border border-black/10 dark:border-white/12 hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setFindCaseSensitive((v) => !v)}
            title="Match case"
            className={`px-2 py-1 rounded-lg border text-[11px] font-mono cursor-pointer ${
              findCaseSensitive
                ? 'border-(--echo-accent) bg-(--echo-accent)/18 text-(--echo-accent) font-semibold'
                : 'border-black/10 dark:border-white/12 opacity-75 hover:opacity-100'
            }`}
          >
            Aa
          </button>
          <button
            type="button"
            onClick={() => setShowReplaceRow((v) => !v)}
            title="Toggle Replace"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] cursor-pointer ${
              showReplaceRow
                ? 'border-(--echo-accent) bg-(--echo-accent)/15'
                : 'border-black/10 dark:border-white/12'
            }`}
          >
            <Replace className="h-3 w-3" />
            <span>Replace</span>
          </button>

          {showReplaceRow && (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={replaceQuery}
                onChange={(e) => setReplaceQuery(e.target.value)}
                placeholder="Replace with…"
                className="w-36 sm:w-44 bg-white/75 dark:bg-black/30 border border-black/12 dark:border-white/14 rounded-lg px-2.5 py-1 text-xs focus:outline-none"
              />
              <button
                type="button"
                onClick={handleReplaceOne}
                disabled={findMatches.length === 0}
                className="px-2.5 py-1 rounded-lg bg-(--echo-accent) text-(--echo-accent-fg) font-semibold text-[11px] disabled:opacity-40 cursor-pointer"
              >
                One
              </button>
              <button
                type="button"
                onClick={handleReplaceAll}
                disabled={findMatches.length === 0}
                className="px-2.5 py-1 rounded-lg border border-black/12 dark:border-white/14 hover:bg-black/6 dark:hover:bg-white/10 font-medium text-[11px] disabled:opacity-40 cursor-pointer"
              >
                All
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowFindReplace(false)}
            aria-label="Close find bar"
            className="ml-auto p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Writing Canvas */}
      <div
        className="flex-1 overflow-hidden flex divide-x"
        style={{ borderColor: `${border}99` }}
      >
        {/* Optional Resizable Split-View Reference Pane (Note / PDF / Study Formulas) */}
        {showComparePane && !zenMode && (
          <>
            <aside
              style={{ width: `${compareWidth}px`, borderColor: `${border}99` }}
              className="hidden lg:flex shrink-0 flex-col overflow-hidden bg-black/3 dark:bg-black/22"
            >
              <div
                className="flex items-center justify-between gap-2 px-3 py-2 border-b text-xs"
                style={{ borderColor: `${border}88`, color: muted }}
              >
                <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-black/6 dark:bg-white/6">
                  {(
                    [
                      { id: 'note', label: 'Note' },
                      { id: 'pdf', label: 'PDF' },
                      { id: 'formulas', label: 'Formulas' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setCompareTab(t.id)}
                      className={`px-2 py-1 rounded-md text-[10.5px] font-semibold transition-colors cursor-pointer ${
                        compareTab === t.id
                          ? 'bg-white dark:bg-[#1E2433] text-[#14161A] dark:text-white shadow-xs'
                          : 'opacity-65 hover:opacity-100'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setShowComparePane(false)}
                  aria-label="Close split reference pane"
                  className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {compareTab === 'note' && (
                <>
                  <div className="px-3 py-2 border-b" style={{ borderColor: `${border}66` }}>
                    <select
                      value={compareNote?.id ?? ''}
                      onChange={(e) => setCompareNoteId(e.target.value)}
                      aria-label="Choose note to compare"
                      className="w-full min-w-0 bg-transparent text-xs font-medium focus:outline-none cursor-pointer truncate"
                    >
                      {comparableNotes.length === 0 ? (
                        <option value="">No other notes</option>
                      ) : (
                        comparableNotes.map((cn) => (
                          <option
                            key={cn.id}
                            value={cn.id}
                            className="bg-white dark:bg-[#151920] text-[#14161A] dark:text-white"
                          >
                            {cn.title || 'Untitled Note'}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                  <div className="flex-1 overflow-y-auto px-5 py-4 text-sm">
                    {compareNote ? (
                      <>
                        <h3
                          className="text-lg font-semibold mb-3"
                          style={{ fontFamily: 'var(--font-display)' }}
                        >
                          {compareNote.title || 'Untitled Note'}
                        </h3>
                        <RichMarkdown
                          content={compareNote.content}
                          isDark={isDark}
                          onNavigateWikiLink={onNavigateWikiLink}
                        />
                      </>
                    ) : (
                      <p className="text-xs opacity-60">Create another unencrypted note to compare side by side.</p>
                    )}
                  </div>
                </>
              )}

              {compareTab === 'pdf' && (() => {
                const pdfs = attachments.filter((a) => a.type === 'pdf');
                const activePdf = pdfs[0];
                return activePdf ? (
                  <div className="flex-1 flex flex-col min-h-0">
                    <div className="flex items-center justify-between gap-2 px-3 py-2 border-b text-[11px]" style={{ borderColor: `${border}66` }}>
                      <span className="truncate font-medium">{activePdf.name}</span>
                      <button
                        type="button"
                        onClick={() => setAnnotatingPdf(activePdf)}
                        className="px-2 py-1 rounded-md bg-(--echo-accent) text-(--echo-accent-fg) font-semibold shrink-0 cursor-pointer"
                      >
                        Annotate
                      </button>
                    </div>
                    <iframe src={activePdf.url} title={activePdf.name} className="flex-1 w-full bg-white" />
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-2 text-xs opacity-70">
                    <FileText className="h-7 w-7 opacity-45" />
                    <p>Attach a PDF to this note to read &amp; annotate it side by side.</p>
                    <button
                      type="button"
                      onClick={() => mediaInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg border border-black/15 dark:border-white/15 font-semibold cursor-pointer hover:bg-black/5 dark:hover:bg-white/8"
                    >
                      Attach PDF
                    </button>
                  </div>
                );
              })()}

              {compareTab === 'formulas' && (() => {
                let formulas: Array<{ id: string; title: string; body: string; color?: string }> = [];
                try {
                  const raw = window.localStorage.getItem('echoflow_study_hub_v1');
                  if (raw) {
                    const parsed = JSON.parse(raw) as { formulas?: Array<{ id: string; title: string; body: string; color?: string }> };
                    if (Array.isArray(parsed.formulas)) formulas = parsed.formulas;
                  }
                } catch {
                  formulas = [];
                }
                return (
                  <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold opacity-70">
                      <FlaskConical className="h-3.5 w-3.5 text-violet-400" />
                      <span>Study Hub Formula Sheet</span>
                    </div>
                    {formulas.length === 0 ? (
                      <p className="text-xs opacity-60 leading-relaxed">
                        Pin formulas inside the Student Study Hub and they&apos;ll appear here for 1-click insertion while taking notes.
                      </p>
                    ) : (
                      formulas.map((f) => (
                        <div
                          key={f.id}
                          className="rounded-xl border p-3 space-y-1.5 bg-white/60 dark:bg-white/[0.04]"
                          style={{ borderColor: `${border}88` }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold truncate">{f.title}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setContent((prev) => `${prev.trimEnd()}\n\n> **${f.title}:** \`${f.body}\`\n`);
                                onNotify(`Inserted "${f.title}".`);
                              }}
                              className="px-2 py-0.5 rounded-md bg-(--echo-accent)/15 text-(--echo-accent) text-[10px] font-semibold cursor-pointer hover:bg-(--echo-accent)/25 shrink-0"
                            >
                              Insert
                            </button>
                          </div>
                          <div className="font-mono text-[11px] opacity-80 whitespace-pre-wrap break-words">
                            {f.body}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                );
              })()}
            </aside>
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize split pane"
              title="Drag to resize split pane"
              onMouseDown={(e) => {
                e.preventDefault();
                const startX = e.clientX;
                const startW = compareWidth;
                const onMove = (ev: MouseEvent) => {
                  const next = Math.min(640, Math.max(260, startW + (ev.clientX - startX)));
                  setCompareWidth(next);
                };
                const onUp = () => {
                  window.removeEventListener('mousemove', onMove);
                  window.removeEventListener('mouseup', onUp);
                };
                window.addEventListener('mousemove', onMove);
                window.addEventListener('mouseup', onUp);
              }}
              className="hidden lg:block w-1.5 cursor-col-resize hover:bg-(--echo-accent)/60 active:bg-(--echo-accent) transition-colors shrink-0"
            />
          </>
        )}

        {/* Write Pane */}
        {paneMode !== 'preview' && (
          <div
            className={`flex-1 overflow-y-auto px-4 sm:px-10 lg:px-12 echo-paper-${paperTexture} ${
              typewriterMode ? 'py-[24vh]' : 'py-5 sm:py-8'
            }`}
          >
            <div
              className={`${
                paneMode === 'split'
                  ? 'max-w-2xl'
                  : editorMaxWidth === 'narrow'
                    ? 'max-w-2xl'
                    : editorMaxWidth === 'wide'
                      ? 'max-w-5xl'
                      : 'max-w-3xl'
              } mx-auto`}
            >
              {/* Floating Selection Formatting & Color Bar */}
              {selectionBar && (
                <div className="sticky top-2 z-30 mb-3 inline-flex flex-wrap items-center gap-1 px-2.5 py-1.5 rounded-xl border border-black/15 dark:border-white/15 bg-white/95 dark:bg-[#161B24]/95 text-[#14161A] dark:text-[#F3F4F6] shadow-xl backdrop-blur-md text-xs">
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      toggleWrapFormat('**', '**', 'bold', selectionBar.segIdx);
                    }}
                    title="Bold"
                    className="p-1.5 rounded hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Bold className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      toggleWrapFormat('*', '*', 'italic', selectionBar.segIdx);
                    }}
                    title="Italic"
                    className="p-1.5 rounded hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Italic className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      toggleWrapFormat('<u>', '</u>', 'underline', selectionBar.segIdx);
                    }}
                    title="Underline"
                    className="p-1.5 rounded hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Underline className="h-3.5 w-3.5" />
                  </button>
                  <div className="h-4 w-px bg-black/12 dark:bg-white/12 mx-0.5" />
                  {/* Highlight Swatches */}
                  {(
                    [
                      { id: 'amber', hex: '#FCD34D' },
                      { id: 'emerald', hex: '#6EE7B7' },
                      { id: 'rose', hex: '#FDA4AF' },
                      { id: 'sky', hex: '#7DD3FC' },
                    ] as const
                  ).map((hl) => (
                    <button
                      key={`hl-${hl.id}`}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        const openTag = hl.id === 'amber' ? '<mark>' : `<mark data-color="${hl.id}">`;
                        toggleWrapFormat(openTag, '</mark>', 'highlight', selectionBar.segIdx);
                      }}
                      title={`Highlight ${hl.id}`}
                      className="h-4 w-4 rounded-sm border border-black/15 cursor-pointer hover:scale-110 transition-transform"
                      style={{ backgroundColor: hl.hex }}
                    />
                  ))}
                  <div className="h-4 w-px bg-black/12 dark:bg-white/12 mx-0.5" />
                  {/* Text Color Swatches */}
                  {(
                    [
                      { id: 'amber', hex: '#D97706' },
                      { id: 'emerald', hex: '#059669' },
                      { id: 'rose', hex: '#E11D48' },
                      { id: 'sky', hex: '#0284C7' },
                      { id: 'violet', hex: '#7C3AED' },
                    ] as const
                  ).map((ink) => (
                    <button
                      key={`ink-${ink.id}`}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        toggleWrapFormat(
                          `<span data-color="${ink.id}">`,
                          '</span>',
                          'text',
                          selectionBar.segIdx
                        );
                      }}
                      title={`Text color ${ink.id}`}
                      className="h-4 w-4 rounded-full border border-black/15 cursor-pointer hover:scale-110 transition-transform flex items-center justify-center text-[9px] font-bold text-white"
                      style={{ backgroundColor: ink.hex }}
                    >
                      A
                    </button>
                  ))}
                  <div className="h-4 w-px bg-black/12 dark:bg-white/12 mx-0.5" />
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      toggleLinePrefix('- [ ] ', selectionBar.segIdx);
                    }}
                    title="Convert to To-Do item"
                    className="px-2 py-1 rounded hover:bg-black/8 dark:hover:bg-white/10 text-[11px] font-medium cursor-pointer"
                  >
                    To-Do
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      toggleWrapFormat('[[', ']]', 'Note Title', selectionBar.segIdx);
                    }}
                    title="Turn selection into [[WikiLink]]"
                    className="px-2 py-1 rounded hover:bg-black/8 dark:hover:bg-white/10 text-[11px] font-medium cursor-pointer"
                  >
                    [[Link]]
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      const snippet = `\n\n${selectionBar.text.trim()} :: Add answer here\n`;
                      setContent((prev) => `${prev.trimEnd()}${snippet}`);
                      setSelectionBar(null);
                      onNotify('Flashcard created at bottom of note.');
                    }}
                    title="Create a Q::A flashcard from selection"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/25 text-[11px] font-semibold cursor-pointer"
                  >
                    <GraduationCap className="h-3 w-3" />
                    Card
                  </button>
                </div>
              )}

              {/* Magazine Page Cover Banner & Custom Minimalist Icon */}
              {(() => {
                const activeCover = getCoverPreset(coverId);
                const IconComp = getMinimalIcon(iconKey);
                const hasCover = Boolean(coverImageUrl || activeCover);
                return (
                  <div className="mb-4 relative">
                    {hasCover && (
                      <div
                        className="group/cov relative h-36 sm:h-44 w-full rounded-2xl overflow-hidden border shadow-sm mb-3"
                        style={{
                          borderColor: `${border}99`,
                          background: coverImageUrl
                            ? undefined
                            : activeCover?.css,
                        }}
                      >
                        {coverImageUrl && (
                          <img
                            src={coverImageUrl}
                            alt="Note cover"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        )}
                        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/35 to-transparent pointer-events-none" />
                        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 opacity-0 group-hover/cov:opacity-100 focus-within:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => {
                              setCoverTab('cover');
                              setShowCoverPicker((v) => !v);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-black/55 backdrop-blur-md text-white text-[11px] font-semibold hover:bg-black/75 cursor-pointer"
                          >
                            Change cover
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCoverId(undefined);
                              setCoverImageUrl(undefined);
                            }}
                            className="p-1.5 rounded-lg bg-black/55 backdrop-blur-md text-white hover:bg-rose-600/90 cursor-pointer"
                            title="Remove cover"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}

                    <div className={`flex flex-wrap items-center gap-2 ${hasCover ? '-mt-8 px-3 relative z-10 mb-2' : 'mb-1.5'}`}>
                      {IconComp && (
                        <button
                          type="button"
                          onClick={() => {
                            setCoverTab('icon');
                            setShowCoverPicker((v) => !v);
                          }}
                          title="Change icon"
                          className={`h-11 w-11 rounded-2xl border flex items-center justify-center shadow-md cursor-pointer transition-transform hover:scale-105 ${
                            isDark
                              ? 'bg-[#161B26]/95 border-white/15 text-[#F1F3F5]'
                              : 'bg-white/95 border-black/10 text-[#14161A]'
                          }`}
                        >
                          <IconComp className="h-5 w-5 text-(--echo-accent)" />
                        </button>
                      )}
                      {!zenMode && (
                        <div className="inline-flex items-center gap-1 opacity-55 hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => {
                              setCoverTab('icon');
                              setShowCoverPicker((v) => !v);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium hover:bg-black/6 dark:hover:bg-white/8 cursor-pointer"
                          >
                            <Sparkles className="h-3 w-3" />
                            {IconComp ? 'Icon' : 'Add icon'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCoverTab('cover');
                              setShowCoverPicker((v) => !v);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium hover:bg-black/6 dark:hover:bg-white/8 cursor-pointer"
                          >
                            <ImagePlus className="h-3 w-3" />
                            {hasCover ? 'Cover' : 'Add cover'}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Inline Cover & Icon Picker Popover */}
                    {showCoverPicker && (
                      <div className="absolute left-0 top-full mt-1 z-40 w-80 sm:w-96 rounded-2xl border border-black/12 dark:border-white/14 bg-white/95 dark:bg-[#141924]/95 backdrop-blur-xl text-[#14161A] dark:text-[#F1F3F5] shadow-2xl p-3.5 space-y-3">
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-black/8 dark:border-white/10">
                          <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-black/5 dark:bg-white/8">
                            {(['cover', 'icon'] as const).map((t) => (
                              <button
                                key={t}
                                type="button"
                                onClick={() => setCoverTab(t)}
                                className={`px-3 py-1 rounded-md text-xs font-semibold capitalize cursor-pointer ${
                                  coverTab === t
                                    ? 'bg-(--echo-accent) text-(--echo-accent-fg)'
                                    : 'opacity-65 hover:opacity-100'
                                }`}
                              >
                                {t}
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowCoverPicker(false)}
                            className="p-1 rounded hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {coverTab === 'cover' ? (
                          <div className="space-y-2.5">
                            <div className="grid grid-cols-4 gap-2">
                              {NOTE_COVER_PRESETS.map((preset) => (
                                <button
                                  key={preset.id}
                                  type="button"
                                  title={preset.label}
                                  onClick={() => {
                                    setCoverId(preset.id);
                                    setCoverImageUrl(undefined);
                                  }}
                                  style={{ background: preset.css }}
                                  className={`h-11 rounded-xl border transition-transform hover:scale-105 cursor-pointer ${
                                    coverId === preset.id && !coverImageUrl
                                      ? 'ring-2 ring-(--echo-accent) border-white'
                                      : 'border-black/10 dark:border-white/12'
                                  }`}
                                />
                              ))}
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <input
                                type="url"
                                placeholder="Paste custom cover image URL…"
                                value={coverImageUrl ?? ''}
                                onChange={(e) => setCoverImageUrl(e.target.value.trim() || undefined)}
                                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-[11px] border border-black/12 dark:border-white/14 bg-transparent focus:outline-none focus:ring-1 focus:ring-(--echo-accent)"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setCoverId(undefined);
                                  setCoverImageUrl(undefined);
                                }}
                                className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer shrink-0"
                              >
                                Clear
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="grid grid-cols-6 gap-1.5">
                              {NOTE_ICON_OPTIONS.map((opt) => {
                                const OptIcon = opt.Icon;
                                const active = iconKey === opt.key;
                                return (
                                  <button
                                    key={opt.key}
                                    type="button"
                                    title={opt.label}
                                    onClick={() => setIconKey(opt.key)}
                                    className={`h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                                      active
                                        ? 'border-(--echo-accent) bg-(--echo-accent)/15 text-(--echo-accent)'
                                        : 'border-black/8 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8'
                                    }`}
                                  >
                                    <OptIcon className="h-4 w-4" />
                                  </button>
                                );
                              })}
                            </div>
                            {iconKey && (
                              <button
                                type="button"
                                onClick={() => setIconKey(undefined)}
                                className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                              >
                                Remove icon
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Title input */}
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Untitled Note"
                className="w-full bg-transparent text-2xl sm:text-4xl font-semibold tracking-tight leading-tight focus:outline-none placeholder:opacity-35 mb-3 sm:mb-4"
                style={{ fontFamily: 'var(--font-display)' }}
              />

              {/* Attached media & PDF strip */}
              {attachments.length > 0 && (
                <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className={`relative group rounded-xl overflow-hidden border ${
                        att.type === 'audio'
                          ? 'sm:col-span-2 px-3.5 py-2.5 bg-black/4 dark:bg-white/4'
                          : att.type === 'pdf'
                            ? 'sm:col-span-2 bg-black/4 dark:bg-white/4'
                            : ''
                      }`}
                      style={{ borderColor: border }}
                    >
                      {att.type === 'image' ? (
                        <img
                          src={att.url}
                          alt={att.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-44 object-cover"
                        />
                      ) : att.type === 'audio' ? (
                        <div className="space-y-1.5 pr-7">
                          <div className="flex items-center justify-between text-xs font-medium">
                            <span className="inline-flex items-center gap-1.5 truncate">
                              <Mic className="h-3.5 w-3.5 text-(--echo-accent) shrink-0" />
                              <span className="truncate">{att.name}</span>
                            </span>
                            {att.durationSec !== undefined && (
                              <span className="text-[11px] font-mono opacity-65 tabular-nums">
                                {Math.floor(att.durationSec / 60)}:
                                {String(att.durationSec % 60).padStart(2, '0')}
                              </span>
                            )}
                          </div>
                          <audio src={att.url} controls className="w-full h-8" />
                        </div>
                      ) : att.type === 'pdf' ? (
                        <div>
                          <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b text-xs pr-10" style={{ borderColor: border }}>
                            <span className="inline-flex items-center gap-1.5 font-medium truncate">
                              <FileText className="h-3.5 w-3.5 text-(--echo-accent) shrink-0" />
                              <span className="truncate">{att.name}</span>
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => setAnnotatingPdf(att)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-(--echo-accent)/15 text-(--echo-accent) text-[11px] font-semibold hover:bg-(--echo-accent)/25 cursor-pointer"
                              >
                                <Highlighter className="h-3 w-3" />
                                Annotate
                              </button>
                              <a
                                href={att.url}
                                download={att.name}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold opacity-75 hover:opacity-100 hover:underline shrink-0"
                              >
                                <Download className="h-3 w-3" />
                                Save PDF
                              </a>
                            </div>
                          </div>
                          <iframe
                            src={att.url}
                            title={att.name}
                            className="w-full h-72 bg-white"
                          />
                        </div>
                      ) : (
                        <video src={att.url} controls className="w-full h-44 bg-black" />
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                        }
                        title="Remove attachment"
                        className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Hybrid Writing Canvas: seamless text blocks + visual MS Word-style tables */}
              <div
                className="space-y-1 pb-24"
                onClick={() => {
                  if (showTablePicker) setShowTablePicker(false);
                  if (showSlashMenu) setShowSlashMenu(false);
                }}
              >
                {segments.map((seg, idx) => {
                  const dimmed = typewriterMode && segments.length > 1 && focusedSegIdx !== idx;
                  if (seg.type === 'table') {
                    return (
                      <div
                        key={`tbl-${idx}`}
                        className={`transition-opacity duration-200 ${dimmed ? 'opacity-40' : 'opacity-100'}`}
                        onFocus={() => setFocusedSegIdx(idx)}
                      >
                        <InteractiveTable
                          table={seg.table}
                          isDark={isDark}
                          border={border}
                          muted={muted}
                          fontClassName={fontOption.className}
                          fontSize={fontSize}
                          onChange={(nextTable) => updateTableSegment(idx, nextTable)}
                          onDeleteTable={() => deleteTableSegment(idx)}
                        />
                      </div>
                    );
                  }
                  const isOnlyBlock = segments.length === 1;
                  const isLastBlock = idx === segments.length - 1;
                  return (
                    <AutoGrowTextarea
                      key={`txt-${idx}`}
                      value={seg.value}
                      minHeightPx={isOnlyBlock ? 380 : isLastBlock ? 180 : 32}
                      spellCheck={spellCheck}
                      registerRef={(el) => {
                        if (el) segmentRefs.current.set(idx, el);
                        else segmentRefs.current.delete(idx);
                      }}
                      onFocus={() => {
                        activeSegIdxRef.current = idx;
                        setFocusedSegIdx(idx);
                      }}
                      onSelect={() => syncSelectionBar(idx)}
                      onChange={(val) => updateTextSegment(idx, val)}
                      onKeyDown={(e) => handleSegmentKeyDown(idx, e)}
                      placeholder={
                        isOnlyBlock
                          ? 'Begin writing in Markdown… type / for blocks (table, callout, toggle, math, diagram, sketch), or link notes with [[Title]].'
                          : isLastBlock
                            ? 'Continue writing below…'
                            : ''
                      }
                      className={`w-full resize-none bg-transparent focus:outline-none placeholder:opacity-35 transition-opacity duration-200 ${
                        dimmed ? 'opacity-40' : 'opacity-100'
                      } ${fontOption.className}`}
                      style={{
                        fontSize: `${fontSize}px`,
                        lineHeight,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Live Preview Pane */}
        {paneMode !== 'write' && (
          <div
            onScroll={(e) => {
              if (headings.length === 0) return;
              const containerTop = e.currentTarget.getBoundingClientRect().top;
              let best = 0;
              headings.forEach((h, i) => {
                const el = document.getElementById(h.id);
                if (el && el.getBoundingClientRect().top - containerTop <= 120) {
                  best = i;
                }
              });
              setActiveHeadingIdx(best);
            }}
            className={`flex-1 overflow-y-auto px-4 sm:px-10 lg:px-12 py-5 sm:py-8 echo-paper-${paperTexture}`}
          >
            <div className={`${paneMode === 'split' ? 'max-w-2xl' : 'max-w-3xl'} mx-auto`}>
              {(() => {
                const activeCover = getCoverPreset(coverId);
                const IconComp = getMinimalIcon(iconKey);
                if (!coverImageUrl && !activeCover && !IconComp) return null;
                return (
                  <div className="mb-4">
                    {(coverImageUrl || activeCover) && (
                      <div
                        className="h-36 sm:h-44 w-full rounded-2xl overflow-hidden border shadow-sm mb-3"
                        style={{
                          borderColor: `${border}99`,
                          background: coverImageUrl ? undefined : activeCover?.css,
                        }}
                      >
                        {coverImageUrl && (
                          <img
                            src={coverImageUrl}
                            alt="Note cover"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                    )}
                    {IconComp && (
                      <div className={`${coverImageUrl || activeCover ? '-mt-8 ml-3 relative z-10' : ''} h-11 w-11 rounded-2xl border flex items-center justify-center shadow-md ${isDark ? 'bg-[#161B26]/95 border-white/15' : 'bg-white/95 border-black/10'}`}>
                        <IconComp className="h-5 w-5 text-(--echo-accent)" />
                      </div>
                    )}
                  </div>
                );
              })()}
              <h1
                className="text-3xl sm:text-4xl font-semibold tracking-tight leading-tight mb-5"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {title || 'Untitled Note'}
              </h1>
              {attachments.length > 0 && paneMode === 'preview' && (
                <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {attachments.map((att) =>
                    att.type === 'image' ? (
                      <img
                        key={att.id}
                        src={att.url}
                        alt={att.name}
                        referrerPolicy="no-referrer"
                        className="w-full max-h-72 object-cover rounded-xl border"
                        style={{ borderColor: border }}
                      />
                    ) : att.type === 'audio' ? (
                      <div
                        key={att.id}
                        className="sm:col-span-2 rounded-xl border px-3.5 py-2.5 bg-black/4 dark:bg-white/4 space-y-1.5"
                        style={{ borderColor: border }}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-medium">
                          <Mic className="h-3.5 w-3.5 text-(--echo-accent)" />
                          <span>{att.name}</span>
                        </div>
                        <audio src={att.url} controls className="w-full h-8" />
                      </div>
                    ) : att.type === 'pdf' ? (
                      <div
                        key={att.id}
                        className="sm:col-span-2 rounded-xl border overflow-hidden bg-black/4 dark:bg-white/4"
                        style={{ borderColor: border }}
                      >
                        <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b text-xs" style={{ borderColor: border }}>
                          <span className="inline-flex items-center gap-1.5 font-medium truncate">
                            <FileText className="h-3.5 w-3.5 text-(--echo-accent) shrink-0" />
                            <span className="truncate">{att.name}</span>
                          </span>
                          <a
                            href={att.url}
                            download={att.name}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-(--echo-accent) hover:underline shrink-0"
                          >
                            <Download className="h-3 w-3" />
                            Download PDF
                          </a>
                        </div>
                        <iframe src={att.url} title={att.name} className="w-full h-80 bg-white" />
                      </div>
                    ) : (
                      <video
                        key={att.id}
                        src={att.url}
                        controls
                        className="w-full max-h-72 rounded-xl bg-black border"
                        style={{ borderColor: border }}
                      />
                    )
                  )}
                </div>
              )}
              <div
                className={fontOption.className}
                style={{ fontSize: `${fontSize}px`, lineHeight }}
              >
                {content.trim() ? (
                  <RichMarkdown
                    content={previewContentWithFolds}
                    isDark={isDark}
                    onNavigateWikiLink={onNavigateWikiLink}
                  />
                ) : (
                  <p className="italic opacity-45">Live Markdown preview appears here…</p>
                )}
              </div>

              {/* Inline Incoming Backlinks & Unlinked Mentions Footer */}
              {(backlinks.length > 0 || unlinkedMentions.length > 0) && (
                <div
                  className="mt-8 pt-4 border-t text-xs space-y-2.5"
                  style={{ borderColor: `${border}77`, color: muted }}
                >
                  {backlinks.length > 0 && (
                    <div>
                      <div className="font-semibold mb-1.5" style={{ color: text }}>
                        Incoming Backlinks ({backlinks.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {backlinks.map((bl) => (
                          <button
                            key={bl.id}
                            type="button"
                            onClick={() => onSelectNote(bl)}
                            className="px-2.5 py-1 rounded-lg border text-[11px] font-medium hover:border-[#E5A235] cursor-pointer"
                            style={{ borderColor: border, color: '#E5A235' }}
                          >
                            [[{bl.title || 'Untitled'}]]
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {unlinkedMentions.length > 0 && (
                    <div>
                      <div className="font-semibold mb-1.5 opacity-85" style={{ color: text }}>
                        Unlinked Mentions ({unlinkedMentions.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {unlinkedMentions.map((um) => (
                          <button
                            key={um.id}
                            type="button"
                            onClick={() => onSelectNote(um)}
                            title={`Open "${um.title}" (mentions "${title}")`}
                            className="px-2.5 py-1 rounded-lg border border-dashed text-[11px] hover:border-[#E5A235] cursor-pointer"
                            style={{ borderColor: border }}
                          >
                            {um.title || 'Untitled'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Document Outline & Backlinks Drawer */}
        {showOutline && !zenMode && (
          <aside
            className="hidden md:flex w-60 shrink-0 flex-col overflow-y-auto px-4 py-5 space-y-6 bg-black/2.5 dark:bg-black/20 text-xs"
            style={{ borderColor: `${border}99`, color: muted }}
          >
            <div>
              <div className="flex items-center justify-between mb-2.5 font-semibold" style={{ color: text }}>
                <span>Outline</span>
                <button
                  type="button"
                  onClick={() => setShowOutline(false)}
                  aria-label="Close outline"
                  className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              {outlineSections.length === 0 ? (
                <p className="opacity-65">Add # H1, ## H2, or ### H3 headings to fold &amp; drag-reorder sections.</p>
              ) : (
                <div className="space-y-1">
                  {outlineSections.map((sec, secIdx) => {
                    const isFolded = foldedHeadingKeys.includes(sec.key);
                    return (
                      <div
                        key={sec.key}
                        draggable
                        onDragStart={() => setDragSectionIdx(secIdx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragSectionIdx !== null) reorderSection(dragSectionIdx, secIdx);
                          setDragSectionIdx(null);
                        }}
                        className="flex items-center gap-1 rounded hover:bg-black/6 dark:hover:bg-white/8 pr-1"
                        style={{ paddingLeft: `${(sec.level - 1) * 8}px` }}
                      >
                        <button
                          type="button"
                          onClick={() => toggleFoldHeading(sec.key)}
                          title={isFolded ? 'Unfold section in preview' : 'Fold section in preview'}
                          className="p-0.5 text-[10px] opacity-60 hover:opacity-100 cursor-pointer shrink-0"
                        >
                          {isFolded ? '▸' : '▾'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveHeadingIdx(secIdx);
                            const h = headings[secIdx];
                            if (!h) return;
                            const el = document.getElementById(h.id);
                            if (el) {
                              el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            } else {
                              setPaneMode('split');
                              window.setTimeout(() => {
                                document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                              }, 80);
                            }
                          }}
                          className={`flex-1 text-left py-1 truncate cursor-grab active:cursor-grabbing transition-colors ${
                            activeHeadingIdx === secIdx
                              ? 'text-(--echo-accent) font-semibold opacity-100'
                              : 'opacity-80 hover:opacity-100'
                          }`}
                          title="Drag to reorder section"
                        >
                          {sec.text}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="pt-4 border-t" style={{ borderColor: `${border}77` }}>
              <div className="font-semibold mb-2" style={{ color: text }}>
                Backlinks ({backlinks.length})
              </div>
              {backlinks.length === 0 ? (
                <p className="opacity-65">No other notes link to [[{title || 'Untitled'}]] yet.</p>
              ) : (
                <div className="space-y-1">
                  {backlinks.map((bl) => (
                    <button
                      key={bl.id}
                      type="button"
                      onClick={() => onSelectNote(bl)}
                      className="block w-full text-left py-1 rounded text-[#C8861A] dark:text-[#F0B956] hover:underline truncate cursor-pointer"
                    >
                      {bl.title || 'Untitled Note'}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {unlinkedMentions.length > 0 && (
              <div className="pt-4 border-t" style={{ borderColor: `${border}77` }}>
                <div className="font-semibold mb-2" style={{ color: text }}>
                  Unlinked Mentions ({unlinkedMentions.length})
                </div>
                <div className="space-y-1">
                  {unlinkedMentions.map((um) => (
                    <button
                      key={um.id}
                      type="button"
                      onClick={() => onSelectNote(um)}
                      className="block w-full text-left py-1 rounded opacity-80 hover:opacity-100 hover:underline truncate cursor-pointer"
                    >
                      {um.title || 'Untitled Note'}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Quiet Bottom Metadata Footer */}
      <footer
        className="pb-safe flex flex-wrap items-center justify-between gap-2 sm:gap-3 px-3.5 sm:px-6 py-2.5 border-t text-xs shrink-0 no-print"
        style={{ borderColor: `${border}99`, color: muted }}
      >
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 flex-wrap">
          <div className="inline-flex items-center gap-1.5 shrink-0">
            <Folder className="h-3.5 w-3.5 opacity-70" />
            <select
              value={category}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '__new_folder__') {
                  onOpenNewFolder();
                  return;
                }
                setCategory(val);
                const matched = folders.find((f) => f.name === val);
                if (matched) setColor(matched.color);
              }}
              aria-label="Note folder"
              className="bg-transparent font-medium focus:outline-none cursor-pointer pr-1 max-w-35 truncate"
            >
              {!folders.some((f) => f.name === category) && (
                <option value={category} className="bg-white dark:bg-[#151920] text-[#14161A] dark:text-white">
                  {category}
                </option>
              )}
              {folders.map((f) => (
                <option
                  key={f.id}
                  value={f.name}
                  className="bg-white dark:bg-[#151920] text-[#14161A] dark:text-white"
                >
                  {f.name}
                </option>
              ))}
              <option
                value="__new_folder__"
                className="bg-white dark:bg-[#151920] text-[#E5A235]"
              >
                + New folder…
              </option>
            </select>
          </div>
          <span aria-hidden="true">·</span>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            aria-label="Note tags"
            placeholder="Add comma-separated tags…"
            className="min-w-30 flex-1 max-w-50 bg-transparent border-b border-transparent focus:border-current focus:outline-none"
          />
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <label
            className="hidden sm:inline-flex items-center gap-1 cursor-pointer shrink-0"
            title="Schedule reminder date & time"
          >
            <CalendarClock className={`h-3.5 w-3.5 ${dueAt ? 'text-[#E5A235]' : 'opacity-65'}`} />
            <input
              type="datetime-local"
              value={dueAt ? toLocalDateTimeInput(dueAt) : ''}
              onChange={(e) => {
                const v = e.target.value;
                const parsed = v ? new Date(v).getTime() : undefined;
                setDueAt(parsed && Number.isFinite(parsed) ? parsed : undefined);
              }}
              className="bg-transparent text-xs focus:outline-none cursor-pointer"
            />
          </label>
          {dueAt && (
            <>
              <select
                value={customLeadMode ? 'custom' : String(notifyBeforeMinutes)}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'custom') {
                    setCustomLeadMode(true);
                    if (notifyBeforeMinutes <= 0) setNotifyBeforeMinutes(10);
                  } else {
                    setCustomLeadMode(false);
                    setNotifyBeforeMinutes(Number(val));
                  }
                }}
                aria-label="Early popup alert timing"
                title="Early notification before scheduled time"
                className="hidden sm:inline bg-transparent text-xs focus:outline-none cursor-pointer"
              >
                {REMINDER_LEAD_OPTIONS.map((opt) => (
                  <option
                    key={opt.minutes}
                    value={String(opt.minutes)}
                    className="bg-white dark:bg-[#151920] text-[#14161A] dark:text-white"
                  >
                    {opt.label}
                  </option>
                ))}
                <option
                  value="custom"
                  className="bg-white dark:bg-[#151920] text-[#14161A] dark:text-white"
                >
                  Custom mins…
                </option>
              </select>
              {customLeadMode && (
                <label className="hidden sm:inline-flex items-center gap-0.5 text-xs">
                  <input
                    type="number"
                    min={1}
                    max={1440}
                    value={notifyBeforeMinutes}
                    onChange={(e) =>
                      setNotifyBeforeMinutes(
                        Math.max(1, Math.min(1440, Number(e.target.value) || 1))
                      )
                    }
                    className="w-10 bg-transparent border-b border-current text-center text-xs focus:outline-none tabular-nums"
                    aria-label="Custom minutes before alert"
                  />
                  <span className="opacity-70">m early</span>
                </label>
              )}
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as RecurrenceRule)}
                aria-label="Reminder recurrence"
                className="hidden sm:inline bg-transparent text-xs focus:outline-none cursor-pointer"
              >
                <option value="none" className="bg-white dark:bg-[#151920] text-[#14161A] dark:text-white">
                  Once
                </option>
                <option value="daily" className="bg-white dark:bg-[#151920] text-[#14161A] dark:text-white">
                  Daily
                </option>
                <option value="weekly" className="bg-white dark:bg-[#151920] text-[#14161A] dark:text-white">
                  Weekly
                </option>
              </select>
              <button
                type="button"
                onClick={() => setDueAt(undefined)}
                title="Clear reminder"
                aria-label="Clear reminder"
                className="hidden sm:inline-flex p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 opacity-65 hover:opacity-100 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </>
          )}
          <span aria-hidden="true" className="hidden md:inline">·</span>
          <select
            value={boardStatus}
            onChange={(e) => setBoardStatus(e.target.value as BoardStatus)}
            aria-label="Board status"
            title="Kanban board column"
            className="hidden md:inline bg-transparent text-xs focus:outline-none cursor-pointer"
          >
            <option value="todo" className="bg-white dark:bg-[#151920] text-[#14161A] dark:text-white">
              To Do
            </option>
            <option value="in_progress" className="bg-white dark:bg-[#151920] text-[#14161A] dark:text-white">
              In Progress
            </option>
            <option value="done" className="bg-white dark:bg-[#151920] text-[#14161A] dark:text-white">
              Done
            </option>
          </select>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
          {/* Per-note Word Goal */}
          {editingGoal ? (
            <input
              type="number"
              min={0}
              max={100000}
              autoFocus
              defaultValue={wordGoal ?? 500}
              onBlur={(e) => {
                const n = Number(e.target.value);
                setWordGoal(n > 0 ? n : undefined);
                setEditingGoal(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                if (e.key === 'Escape') setEditingGoal(false);
              }}
              className="w-16 px-1.5 py-0.5 rounded border border-current/30 bg-transparent text-xs focus:outline-none"
              aria-label="Word count goal"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingGoal(true)}
              title="Set per-note word goal"
              className="inline-flex items-center gap-1.5 hover:opacity-100 opacity-85 cursor-pointer"
            >
              <Target className="h-3 w-3" />
              {wordGoal && wordGoal > 0 ? (
                <>
                  <span>
                    {words}/{wordGoal}w
                  </span>
                  <span className="w-12 h-1.5 rounded-full bg-black/15 dark:bg-white/15 overflow-hidden">
                    <span
                      className="block h-full bg-[#E5A235] transition-all"
                      style={{ width: `${Math.min(100, Math.round((words / wordGoal) * 100))}%` }}
                    />
                  </span>
                </>
              ) : (
                <span>{words} words</span>
              )}
            </button>
          )}
          <span aria-hidden="true">·</span>
          <span className="hidden sm:inline">{chars} chars · </span>
          <span>{readMins} min read</span>
        </div>
      </footer>

      {/* Drag & drop overlay */}
      {dragOver && (
        <div className="pointer-events-none absolute inset-3 rounded-2xl border-2 border-dashed border-[#E5A235] bg-black/45 backdrop-blur-xs flex items-center justify-center z-40">
          <div className="text-center text-white">
            <Paperclip className="h-7 w-7 mx-auto mb-2 text-[#E5A235]" />
            <div className="text-sm font-semibold">Drop images or videos to attach offline</div>
          </div>
        </div>
      )}

      {/* Freehand Sketch Pad Modal */}
      <AnimatePresence>
        {showSketchModal && (
          <SketchModal
            isDark={isDark}
            onSave={handleSaveSketch}
            onClose={() => setShowSketchModal(false)}
          />
        )}
      </AnimatePresence>

      {/* Mobile / Compact Studio Tools Bottom Sheet (< md) */}
      <AnimatePresence>
        {showMobileActions && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setShowMobileActions(false)}
            className="md:hidden fixed inset-0 z-50 flex items-end bg-black/55 backdrop-blur-xs"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[82dvh] overflow-y-auto rounded-t-3xl border-t border-black/12 dark:border-white/12 bg-white dark:bg-[#151920] text-[#14161A] dark:text-[#F1F3F5] px-4 pt-3 pb-safe shadow-2xl space-y-4"
            >
              <div className="w-10 h-1.5 rounded-full bg-black/15 dark:bg-white/20 mx-auto" />

              <div className="flex items-center justify-between">
                <div>
                  <h3
                    className="text-base font-semibold tracking-tight"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Studio Tools
                  </h3>
                  <p className="text-[11px] opacity-65">
                    Voice, focus, export, security &amp; schedule
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMobileActions(false)}
                  aria-label="Close studio tools"
                  className="p-2 rounded-xl hover:bg-black/8 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Primary Quick Tools Grid */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileActions(false);
                    handleExplicitSave(true);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/2.5 dark:bg-white/4 font-medium text-left active:scale-[0.98] transition-transform"
                >
                  <FilePenLine className="h-4 w-4 text-(--echo-accent) shrink-0" />
                  <span className="truncate">{isDraft ? 'Save Draft' : 'Save as Draft'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowMobileActions(false);
                    onOpenThink(currentSnapshot, content);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/2.5 dark:bg-white/4 font-medium text-left active:scale-[0.98] transition-transform"
                >
                  <Brain className="h-4 w-4 text-(--echo-accent) shrink-0" />
                  <span className="truncate">Deep Think</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowMobileActions(false);
                    void toggleOfflineVoiceMemo();
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border font-medium text-left active:scale-[0.98] transition-transform ${
                    recordingMemo
                      ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                      : 'border-black/10 dark:border-white/10 bg-black/2.5 dark:bg-white/4'
                  }`}
                >
                  <Mic className="h-4 w-4 text-rose-500 shrink-0" />
                  <span className="truncate">
                    {recordingMemo ? `Stop Memo (${memoSeconds}s)` : 'Voice Memo'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowMobileActions(false);
                    toggleLiveDictation();
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border font-medium text-left active:scale-[0.98] transition-transform ${
                    dictating
                      ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                      : 'border-black/10 dark:border-white/10 bg-black/2.5 dark:bg-white/4'
                  }`}
                >
                  {dictating ? (
                    <MicOff className="h-4 w-4 text-rose-500 shrink-0" />
                  ) : (
                    <Mic className="h-4 w-4 text-emerald-500 shrink-0" />
                  )}
                  <span className="truncate">{dictating ? 'Stop Dictation' : 'Live Dictation'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowMobileActions(false);
                    onOpenSoundscapes();
                  }}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/2.5 dark:bg-white/4 font-medium text-left active:scale-[0.98] transition-transform"
                >
                  <Headphones className="h-4 w-4 text-(--echo-accent) shrink-0" />
                  <span className="truncate">{timerRunning ? `Timer ${timerClock}` : 'Focus & Audio'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowMobileActions(false);
                    setPinned((p) => !p);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/2.5 dark:bg-white/4 font-medium text-left active:scale-[0.98] transition-transform"
                >
                  <Pin className={`h-4 w-4 shrink-0 ${pinned ? 'text-[#E5A235] fill-[#E5A235]' : ''}`} />
                  <span className="truncate">{pinned ? 'Unpin Note' : 'Pin Note'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowMobileActions(false);
                    onOpenEncrypt(currentSnapshot);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/2.5 dark:bg-white/4 font-medium text-left active:scale-[0.98] transition-transform"
                >
                  {note.isEncrypted ? (
                    <Unlock className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Lock className="h-4 w-4 shrink-0" />
                  )}
                  <span className="truncate">{note.isEncrypted ? 'Manage Lock' : 'Encrypt Note'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowMobileActions(false);
                    onOpenShare(currentSnapshot, content);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/2.5 dark:bg-white/4 font-medium text-left active:scale-[0.98] transition-transform"
                >
                  <Share2 className="h-4 w-4 shrink-0" />
                  <span className="truncate">Share Note</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowMobileActions(false);
                    setShowHistoryModal(true);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/2.5 dark:bg-white/4 font-medium text-left active:scale-[0.98] transition-transform"
                >
                  <History className="h-4 w-4 shrink-0" />
                  <span className="truncate">Version History</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowMobileActions(false);
                    setZenMode((z) => !z);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/2.5 dark:bg-white/4 font-medium text-left active:scale-[0.98] transition-transform"
                >
                  {zenMode ? (
                    <Minimize2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <Maximize2 className="h-4 w-4 shrink-0" />
                  )}
                  <span className="truncate">{zenMode ? 'Exit Zen' : 'Zen Focus Mode'}</span>
                </button>

                {flashcards.length > 0 && onStudyFlashcards && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowMobileActions(false);
                      onStudyFlashcards(flashcards, title.trim() || 'Untitled Note');
                    }}
                    className="col-span-2 flex items-center justify-between px-3 py-2.5 rounded-xl border border-(--echo-accent)/35 bg-(--echo-accent)/10 font-medium text-left active:scale-[0.98] transition-transform"
                  >
                    <span className="inline-flex items-center gap-2">
                      <GraduationCap className="h-4 w-4 text-(--echo-accent)" />
                      Study Flashcards
                    </span>
                    <span className="font-mono tabular-nums text-(--echo-accent)">
                      {flashcards.length} cards
                    </span>
                  </button>
                )}
              </div>

              {/* Read Aloud Row */}
              <div className="flex items-center justify-between px-3 py-2 rounded-xl border border-black/10 dark:border-white/10 bg-black/2 dark:bg-white/3 text-xs">
                <span className="font-medium">Listen (Read Aloud)</span>
                <ReadAloudButton title={title} content={content} onNotify={onNotify} />
              </div>

              {/* Schedule Reminder inside mobile sheet */}
              <div className="p-3 rounded-xl border border-black/10 dark:border-white/10 bg-black/2 dark:bg-white/3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold inline-flex items-center gap-1.5">
                    <CalendarClock className="h-3.5 w-3.5 text-(--echo-accent)" />
                    Reminder &amp; Kanban Status
                  </span>
                  {dueAt && (
                    <button
                      type="button"
                      onClick={() => setDueAt(undefined)}
                      className="text-[11px] text-rose-500 font-medium"
                    >
                      Clear due
                    </button>
                  )}
                </div>
                <input
                  type="datetime-local"
                  value={dueAt ? toLocalDateTimeInput(dueAt) : ''}
                  onChange={(e) => {
                    const v = e.target.value;
                    const parsed = v ? new Date(v).getTime() : undefined;
                    setDueAt(parsed && Number.isFinite(parsed) ? parsed : undefined);
                  }}
                  className="w-full px-2.5 py-2 rounded-lg border border-black/12 dark:border-white/12 bg-white dark:bg-[#10141B] text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={boardStatus}
                    onChange={(e) => setBoardStatus(e.target.value as BoardStatus)}
                    aria-label="Board status"
                    className="px-2.5 py-2 rounded-lg border border-black/12 dark:border-white/12 bg-white dark:bg-[#10141B] text-xs"
                  >
                    <option value="todo">Board: To Do</option>
                    <option value="in_progress">Board: In Progress</option>
                    <option value="done">Board: Done</option>
                  </select>
                  <select
                    value={recurrence}
                    onChange={(e) => setRecurrence(e.target.value as RecurrenceRule)}
                    aria-label="Reminder recurrence"
                    className="px-2.5 py-2 rounded-lg border border-black/12 dark:border-white/12 bg-white dark:bg-[#10141B] text-xs"
                  >
                    <option value="none">Repeat: Once</option>
                    <option value="daily">Repeat: Daily</option>
                    <option value="weekly">Repeat: Weekly</option>
                  </select>
                </div>
              </div>

              {/* Export Shortcuts */}
              <div className="pb-4 space-y-2">
                <div className="text-[11px] font-semibold opacity-65">Export Note</div>
                <div className="grid grid-cols-4 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setShowMobileActions(false);
                      exportNoteAsPdf(currentSnapshot, content);
                      onNotify('Exported PDF document.');
                    }}
                    className="py-2 rounded-lg border border-black/10 dark:border-white/12 font-medium text-center"
                  >
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMobileActions(false);
                      void exportNoteAsEpub(currentSnapshot, content).then(() =>
                        onNotify('Exported ePub 3.0 book.')
                      );
                    }}
                    className="py-2 rounded-lg border border-black/10 dark:border-white/12 font-medium text-center"
                  >
                    ePub
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMobileActions(false);
                      exportNoteAsMarkdown(currentSnapshot, content);
                      onNotify('Exported Markdown.');
                    }}
                    className="py-2 rounded-lg border border-black/10 dark:border-white/12 font-medium text-center"
                  >
                    .MD
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMobileActions(false);
                      exportNoteAsTxt(currentSnapshot, content);
                      onNotify('Exported plain text.');
                    }}
                    className="py-2 rounded-lg border border-black/10 dark:border-white/12 font-medium text-center"
                  >
                    .TXT
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Version History Modal */}
      <AnimatePresence>
        {showHistoryModal && (
          <VersionHistoryModal
            currentTitle={title}
            currentContent={content}
            snapshots={snapshots}
            onCreateSnapshot={handleCreateManualSnapshot}
            onRestore={(snap) => {
              setTitle(snap.title);
              setContent(snap.content);
              onNotify('Restored note to selected snapshot.');
            }}
            onClose={() => setShowHistoryModal(false)}
          />
        )}
      </AnimatePresence>

      {/* Inline PDF & Lecture Annotator Modal */}
      <AnimatePresence>
        {annotatingPdf && (
          <PdfAnnotatorModal
            attachment={annotatingPdf}
            isDark={isDark}
            onClipToNote={(markdown) => {
              setContent((prev) => `${prev.trimEnd()}\n\n${markdown}`);
              onNotify('Clipped PDF highlight into note.');
            }}
            onCreateFlashcard={(front, back) => {
              setContent((prev) => `${prev.trimEnd()}\n\n${front} :: ${back}\n`);
              onNotify('Flashcard added from PDF annotation.');
            }}
            onClose={() => setAnnotatingPdf(null)}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
