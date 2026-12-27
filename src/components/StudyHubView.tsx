import { useEffect, useMemo, useState, type DragEvent, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Award,
  BookMarked,
  BookOpen,
  Calculator,
  CalendarClock,
  Check,
  ClipboardList,
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  GripVertical,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Pause,
  Pin,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { FocusLogEntry, Note, NotificationToneId } from '../types';
import { extractFlashcardsFromNotes } from '../lib/flashcards';
import { getSrsSummary } from '../lib/spacedRepetition';
import { soundscapeEngine } from '../lib/soundscapes';

type StudyCardId =
  | 'exams'
  | 'timer'
  | 'subjects'
  | 'recall'
  | 'assignments'
  | 'formulas'
  | 'gpa';

type CardSpan = 'sm' | 'md' | 'lg';

interface StudyLayoutItem {
  id: StudyCardId;
  visible: boolean;
  span: CardSpan;
}

interface ExamItem {
  id: string;
  subject: string;
  date: string; // YYYY-MM-DD
  room: string;
  color: string;
}

interface ChapterItem {
  id: string;
  title: string;
  done: boolean;
}

interface SubjectItem {
  id: string;
  name: string;
  color: string;
  chapters: ChapterItem[];
}

interface AssignmentItem {
  id: string;
  title: string;
  subject: string;
  due: string;
  priority: 'high' | 'med' | 'low';
  done: boolean;
}

interface FormulaPin {
  id: string;
  title: string;
  body: string;
  color: string;
}

interface CourseGrade {
  id: string;
  name: string;
  credits: number;
  grade: string;
}

interface StudyHubState {
  layout: StudyLayoutItem[];
  exams: ExamItem[];
  subjects: SubjectItem[];
  assignments: AssignmentItem[];
  formulas: FormulaPin[];
  courses: CourseGrade[];
}

const STORAGE_KEY = 'echoflow_study_hub_v1';

const ACCENT_PALETTE = [
  '#4F86E8',
  '#8B5CF6',
  '#10B981',
  '#F59E0B',
  '#F43F5E',
  '#06B6D4',
];

const GRADE_POINTS: Record<string, number> = {
  'A+': 4.0,
  A: 3.75,
  'A-': 3.5,
  'B+': 3.25,
  B: 3.0,
  'B-': 2.75,
  'C+': 2.5,
  C: 2.25,
  D: 2.0,
  F: 0.0,
};

const CARD_META: Record<StudyCardId, { label: string; desc: string }> = {
  exams: { label: 'Exam Countdowns', desc: 'Days left & urgency rings' },
  timer: { label: 'Study Timer', desc: 'Pomodoro / 50-10 / Sprint' },
  subjects: { label: 'Subjects & Syllabus', desc: 'Chapters & progress bars' },
  recall: { label: 'Flashcard Recall', desc: 'Live SM-2 deck status' },
  assignments: { label: 'Assignments & Labs', desc: 'Checklist with priority' },
  formulas: { label: 'Formula Pinboard', desc: 'Draggable cheat-sheet pins' },
  gpa: { label: 'GPA Calculator', desc: 'Live weighted GPA meter' },
};

const DEFAULT_LAYOUT: StudyLayoutItem[] = [
  { id: 'exams', visible: true, span: 'md' },
  { id: 'timer', visible: true, span: 'sm' },
  { id: 'subjects', visible: true, span: 'md' },
  { id: 'recall', visible: true, span: 'sm' },
  { id: 'assignments', visible: true, span: 'md' },
  { id: 'gpa', visible: true, span: 'sm' },
  { id: 'formulas', visible: true, span: 'lg' },
];

function futureDateStr(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const DEFAULT_STATE: StudyHubState = {
  layout: DEFAULT_LAYOUT,
  exams: [
    { id: 'ex-1', subject: 'Algorithms & DS', date: futureDateStr(6), room: 'Hall B-204', color: '#4F86E8' },
    { id: 'ex-2', subject: 'Calculus II', date: futureDateStr(14), room: 'Room 301', color: '#8B5CF6' },
    { id: 'ex-3', subject: 'Physics Lab Viva', date: futureDateStr(23), room: 'Lab 2', color: '#10B981' },
  ],
  subjects: [
    {
      id: 'sub-1',
      name: 'Algorithms & DS',
      color: '#4F86E8',
      chapters: [
        { id: 'c1', title: 'Recursion & Divide-and-Conquer', done: true },
        { id: 'c2', title: 'Dynamic Programming', done: true },
        { id: 'c3', title: 'Graph Traversals (BFS / DFS)', done: false },
        { id: 'c4', title: 'Shortest Paths (Dijkstra)', done: false },
      ],
    },
    {
      id: 'sub-2',
      name: 'Calculus II',
      color: '#8B5CF6',
      chapters: [
        { id: 'c5', title: 'Integration by Parts', done: true },
        { id: 'c6', title: 'Infinite Series & Convergence', done: false },
        { id: 'c7', title: 'Taylor Polynomials', done: false },
      ],
    },
    {
      id: 'sub-3',
      name: 'Modern Physics',
      color: '#10B981',
      chapters: [
        { id: 'c8', title: 'Photoelectric Effect', done: true },
        { id: 'c9', title: 'Wave-Particle Duality', done: true },
        { id: 'c10', title: 'Atomic Spectra', done: false },
      ],
    },
  ],
  assignments: [
    { id: 'a1', title: 'Solve DP Problem Set #4', subject: 'Algorithms', due: futureDateStr(2), priority: 'high', done: false },
    { id: 'a2', title: 'Write Optics Lab Report', subject: 'Physics', due: futureDateStr(4), priority: 'med', done: false },
    { id: 'a3', title: 'Submit Series Practice Sheet', subject: 'Calculus', due: futureDateStr(5), priority: 'low', done: true },
  ],
  formulas: [
    { id: 'f1', title: 'Quadratic Formula', body: 'x = (-b ± √(b² - 4ac)) / 2a', color: '#4F86E8' },
    { id: 'f2', title: 'Euler’s Identity', body: 'e^(iπ) + 1 = 0', color: '#8B5CF6' },
    { id: 'f3', title: 'Master Theorem', body: 'T(n) = aT(n/b) + f(n)', color: '#10B981' },
    { id: 'f4', title: 'Kinematics', body: 'v² = u² + 2as', color: '#F59E0B' },
  ],
  courses: [
    { id: 'g1', name: 'Algorithms', credits: 3, grade: 'A+' },
    { id: 'g2', name: 'Calculus II', credits: 3, grade: 'A' },
    { id: 'g3', name: 'Physics', credits: 3, grade: 'A-' },
    { id: 'g4', name: 'Lab Viva', credits: 1.5, grade: 'A+' },
  ],
};

function loadState(): StudyHubState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<StudyHubState>;
    const validIds = new Set<StudyCardId>(Object.keys(CARD_META) as StudyCardId[]);
    const seen = new Set<StudyCardId>();
    const layout: StudyLayoutItem[] = [];
    for (const item of parsed.layout ?? []) {
      if (!validIds.has(item.id) || seen.has(item.id)) continue;
      seen.add(item.id);
      layout.push(item);
    }
    for (const def of DEFAULT_LAYOUT) {
      if (!seen.has(def.id)) layout.push(def);
    }
    return {
      layout,
      exams: Array.isArray(parsed.exams) ? parsed.exams : DEFAULT_STATE.exams,
      subjects: Array.isArray(parsed.subjects) ? parsed.subjects : DEFAULT_STATE.subjects,
      assignments: Array.isArray(parsed.assignments) ? parsed.assignments : DEFAULT_STATE.assignments,
      formulas: Array.isArray(parsed.formulas) ? parsed.formulas : DEFAULT_STATE.formulas,
      courses: Array.isArray(parsed.courses) ? parsed.courses : DEFAULT_STATE.courses,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function spanToClass(span: CardSpan): string {
  if (span === 'lg') return 'lg:col-span-12';
  if (span === 'md') return 'lg:col-span-8';
  return 'lg:col-span-4';
}

function nextSpan(span: CardSpan): CardSpan {
  return span === 'sm' ? 'md' : span === 'md' ? 'lg' : 'sm';
}

function daysUntil(dateStr: string): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(`${dateStr}T00:00:00`);
  return Math.ceil((target.getTime() - now.getTime()) / 86400000);
}

interface StudyHubViewProps {
  notes: Note[];
  decryptedMap: Record<string, string>;
  focusLog: FocusLogEntry[];
  defaultTone: NotificationToneId;
  onOpenFlashcards: () => void;
  onOpenSoundStudio: () => void;
  onLogStudySession: (minutes: number, label: string) => void;
  onNotify: (msg: string) => void;
}

const TIMER_MODES = [
  { id: 'sprint', label: '15m Sprint', mins: 15, color: '#06B6D4' },
  { id: 'pomodoro', label: '25m Focus', mins: 25, color: '#4F86E8' },
  { id: 'deep', label: '50m Deep', mins: 50, color: '#8B5CF6' },
];

export function StudyHubView({
  notes,
  decryptedMap,
  focusLog,
  defaultTone,
  onOpenFlashcards,
  onOpenSoundStudio,
  onLogStudySession,
  onNotify,
}: StudyHubViewProps) {
  const [state, setState] = useState<StudyHubState>(() => loadState());
  const [showCustomize, setShowCustomize] = useState(false);

  // Card drag state
  const [dragCardId, setDragCardId] = useState<StudyCardId | null>(null);
  const [overCardId, setOverCardId] = useState<StudyCardId | null>(null);

  // Formula drag reorder state
  const [dragFormulaId, setDragFormulaId] = useState<string | null>(null);

  // Inline add forms
  const [newExamSubject, setNewExamSubject] = useState('');
  const [newExamDate, setNewExamDate] = useState(futureDateStr(10));
  const [newExamRoom, setNewExamRoom] = useState('');
  const [newSubjectName, setNewSubjectName] = useState('');
  const [chapterDrafts, setChapterDrafts] = useState<Record<string, string>>({});
  const [newAssignmentTitle, setNewAssignmentTitle] = useState('');
  const [newAssignmentSubj, setNewAssignmentSubj] = useState('');
  const [newAssignmentPrio, setNewAssignmentPrio] = useState<'high' | 'med' | 'low'>('med');
  const [newFormulaTitle, setNewFormulaTitle] = useState('');
  const [newFormulaBody, setNewFormulaBody] = useState('');
  const [newCourseName, setNewCourseName] = useState('');
  const [newCourseCredits, setNewCourseCredits] = useState('3');
  const [newCourseGrade, setNewCourseGrade] = useState('A');

  // Study Timer state
  const [timerModeId, setTimerModeId] = useState('pomodoro');
  const activeMode = TIMER_MODES.find((m) => m.id === timerModeId) ?? TIMER_MODES[1];
  const [secsLeft, setSecsLeft] = useState(activeMode.mins * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          soundscapeEngine.playNotificationTone(defaultTone);
          onLogStudySession(activeMode.mins, `Study Hub · ${activeMode.label}`);
          onNotify(`Study session complete! Logged ${activeMode.mins}m.`);
          return activeMode.mins * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, activeMode, defaultTone, onLogStudySession, onNotify]);

  const liveNotes = useMemo(() => notes.filter((n) => !n.deletedAt && !n.archived), [notes]);
  const srsStats = useMemo(() => {
    const cards = extractFlashcardsFromNotes(liveNotes, decryptedMap);
    const srs = getSrsSummary(cards);
    return {
      total: cards.length,
      due: srs.dueCount,
      mastered: srs.masteredCount,
    };
  }, [liveNotes, decryptedMap]);

  const todayStart = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);
  const todayStudyMins = useMemo(
    () => focusLog.filter((f) => f.completedAt >= todayStart).reduce((s, f) => s + f.minutes, 0),
    [focusLog, todayStart]
  );

  const avgProgress = useMemo(() => {
    const allChapters = state.subjects.flatMap((s) => s.chapters);
    if (allChapters.length === 0) return 0;
    const done = allChapters.filter((c) => c.done).length;
    return Math.round((done / allChapters.length) * 100);
  }, [state.subjects]);

  const nextExam = useMemo(() => {
    const upcoming = state.exams
      .map((e) => ({ ...e, days: daysUntil(e.date) }))
      .filter((e) => e.days >= 0)
      .sort((a, b) => a.days - b.days);
    return upcoming[0] ?? null;
  }, [state.exams]);

  const weightedGpa = useMemo(() => {
    const totalCredits = state.courses.reduce((s, c) => s + Math.max(0, c.credits), 0);
    if (totalCredits <= 0) return 0;
    const pts = state.courses.reduce((s, c) => s + (GRADE_POINTS[c.grade] ?? 0) * Math.max(0, c.credits), 0);
    return pts / totalCredits;
  }, [state.courses]);

  // Card drag-and-drop handlers
  const handleCardDrop = (e: DragEvent, targetId: StudyCardId) => {
    e.preventDefault();
    const src = dragCardId;
    setDragCardId(null);
    setOverCardId(null);
    if (!src || src === targetId) return;
    setState((prev) => {
      const next = [...prev.layout];
      const fromIdx = next.findIndex((i) => i.id === src);
      const toIdx = next.findIndex((i) => i.id === targetId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return { ...prev, layout: next };
    });
  };

  const renderCard = (id: StudyCardId): ReactNode => {
    switch (id) {
      case 'exams':
        return (
          <div className="p-5 space-y-4 h-full flex flex-col">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-[#4F86E8]" />
                <h3 className="text-sm font-bold">Exam Countdowns</h3>
              </div>
              <span className="text-[11px] opacity-60 tabular-nums">{state.exams.length} scheduled</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {state.exams
                .slice()
                .sort((a, b) => daysUntil(a.date) - daysUntil(b.date))
                .map((exam) => {
                  const days = daysUntil(exam.date);
                  const urgent = days >= 0 && days <= 7;
                  return (
                    <motion.div
                      key={exam.id}
                      whileHover={{ y: -3, scale: 1.01 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                      className="group/item relative rounded-2xl border border-black/[0.08] dark:border-white/[0.09] bg-black/[0.02] dark:bg-white/[0.03] p-3.5 overflow-hidden"
                    >
                      <span
                        className="absolute inset-x-0 top-0 h-1"
                        style={{ backgroundColor: exam.color }}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setState((p) => ({ ...p, exams: p.exams.filter((x) => x.id !== exam.id) }))
                        }
                        aria-label="Remove exam"
                        className="absolute top-2.5 right-2.5 opacity-0 group-hover/item:opacity-70 hover:opacity-100 hover:text-rose-500 cursor-pointer transition-opacity"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>

                      <div className="text-xs font-bold truncate pr-5">{exam.subject}</div>
                      <div className="text-[10.5px] opacity-55 mt-0.5 truncate">{exam.room || exam.date}</div>

                      <div className="flex items-baseline justify-between mt-3">
                        <span
                          className="text-2xl font-bold tabular-nums leading-none"
                          style={{ color: urgent ? '#F43F5E' : exam.color, fontFamily: 'var(--font-display)' }}
                        >
                          {days < 0 ? 'Done' : days === 0 ? 'Today!' : `${days}d`}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold ${
                            days < 0
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : urgent
                              ? 'bg-rose-500/15 text-rose-500'
                              : 'bg-blue-500/15 text-blue-400'
                          }`}
                        >
                          {days < 0 ? 'Past' : urgent ? 'Urgent' : 'On Track'}
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newExamSubject.trim()) return;
                const color = ACCENT_PALETTE[state.exams.length % ACCENT_PALETTE.length];
                setState((p) => ({
                  ...p,
                  exams: [
                    ...p.exams,
                    {
                      id: `ex-${Date.now()}`,
                      subject: newExamSubject.trim(),
                      date: newExamDate || futureDateStr(7),
                      room: newExamRoom.trim(),
                      color,
                    },
                  ],
                }));
                setNewExamSubject('');
                setNewExamRoom('');
              }}
              className="mt-auto pt-2 flex flex-wrap gap-2"
            >
              <input
                value={newExamSubject}
                onChange={(e) => setNewExamSubject(e.target.value)}
                placeholder="Add exam (e.g. Organic Chem)"
                className="flex-1 min-w-[140px] h-8 px-2.5 rounded-xl border border-black/10 dark:border-white/12 bg-transparent text-xs outline-none focus:border-[#4F86E8]"
              />
              <input
                type="date"
                value={newExamDate}
                onChange={(e) => setNewExamDate(e.target.value)}
                className="h-8 px-2 rounded-xl border border-black/10 dark:border-white/12 bg-transparent text-xs outline-none"
              />
              <input
                value={newExamRoom}
                onChange={(e) => setNewExamRoom(e.target.value)}
                placeholder="Room"
                className="w-24 h-8 px-2 rounded-xl border border-black/10 dark:border-white/12 bg-transparent text-xs outline-none"
              />
              <button
                type="submit"
                className="h-8 px-3 rounded-xl bg-[#4F86E8] text-white text-xs font-semibold hover:brightness-110 cursor-pointer inline-flex items-center gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>
          </div>
        );

      case 'timer': {
        const totalSecs = activeMode.mins * 60;
        const pct = Math.max(0, Math.min(1, 1 - secsLeft / totalSecs));
        const r = 64;
        const circ = 2 * Math.PI * r;
        const mm = String(Math.floor(secsLeft / 60)).padStart(2, '0');
        const ss = String(secsLeft % 60).padStart(2, '0');

        return (
          <div className="p-5 space-y-4 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#8B5CF6]" />
                <h3 className="text-sm font-bold">Study Timer</h3>
              </div>
              <button
                type="button"
                onClick={onOpenSoundStudio}
                title="Change completion chime"
                className="h-7 px-2 rounded-lg border border-black/10 dark:border-white/12 text-[10px] font-semibold inline-flex items-center gap-1 hover:border-[#8B5CF6]/50 cursor-pointer"
              >
                <Volume2 className="h-3 w-3 text-[#8B5CF6]" />
                Chime
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {TIMER_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setTimerModeId(m.id);
                    setSecsLeft(m.mins * 60);
                  }}
                  className={`py-1.5 rounded-xl text-[10.5px] font-bold border transition-all cursor-pointer ${
                    m.id === timerModeId
                      ? 'text-white border-transparent shadow-sm'
                      : 'border-black/8 dark:border-white/10 opacity-65 hover:opacity-100'
                  }`}
                  style={m.id === timerModeId ? { backgroundColor: m.color } : undefined}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-center py-1">
              <div className="relative h-40 w-40 flex items-center justify-center">
                <svg viewBox="0 0 156 156" className="h-full w-full -rotate-90">
                  <circle cx="78" cy="78" r={r} fill="none" stroke="currentColor" strokeOpacity="0.09" strokeWidth="8" />
                  <motion.circle
                    cx="78"
                    cy="78"
                    r={r}
                    fill="none"
                    stroke={activeMode.color}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circ}
                    initial={false}
                    animate={{ strokeDashoffset: circ * (1 - pct) }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span
                    className="text-3xl font-bold tabular-nums leading-none"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {mm}:{ss}
                  </span>
                  <span className="text-[10px] font-semibold opacity-55 mt-1">
                    {running ? 'Deep focus…' : 'Ready'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => setRunning((r) => !r)}
                className="flex-1 h-9 rounded-xl text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                style={{ backgroundColor: activeMode.color }}
              >
                {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {running ? 'Pause' : 'Start Session'}
              </motion.button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecsLeft(activeMode.mins * 60);
                }}
                className="h-9 w-9 rounded-xl border border-black/10 dark:border-white/12 flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                aria-label="Reset timer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        );
      }

      case 'subjects':
        return (
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#10B981]" />
                <h3 className="text-sm font-bold">Subjects &amp; Syllabus Tracker</h3>
              </div>
              <span className="text-xs font-bold text-[#10B981] tabular-nums">{avgProgress}% avg</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {state.subjects.map((sub) => {
                const done = sub.chapters.filter((c) => c.done).length;
                const pct = sub.chapters.length > 0 ? Math.round((done / sub.chapters.length) * 100) : 0;
                return (
                  <motion.div
                    key={sub.id}
                    whileHover={{ y: -2 }}
                    className="rounded-2xl border border-black/[0.08] dark:border-white/[0.09] bg-black/[0.02] dark:bg-white/[0.025] p-3.5 space-y-3 flex flex-col"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: sub.color }} />
                        <span className="text-xs font-bold truncate">{sub.name}</span>
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10.5px] font-bold tabular-nums opacity-75">{pct}%</span>
                        <button
                          type="button"
                          onClick={() =>
                            setState((p) => ({ ...p, subjects: p.subjects.filter((s) => s.id !== sub.id) }))
                          }
                          aria-label="Remove subject"
                          className="opacity-40 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <div className="h-1.5 rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
                      <motion.div
                        initial={false}
                        animate={{ width: `${pct}%` }}
                        transition={{ type: 'spring', stiffness: 160, damping: 20 }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: sub.color }}
                      />
                    </div>

                    <div className="space-y-1.5 flex-1">
                      {sub.chapters.map((ch) => (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() =>
                            setState((p) => ({
                              ...p,
                              subjects: p.subjects.map((s) =>
                                s.id === sub.id
                                  ? {
                                      ...s,
                                      chapters: s.chapters.map((c) =>
                                        c.id === ch.id ? { ...c, done: !c.done } : c
                                      ),
                                    }
                                  : s
                              ),
                            }))
                          }
                          className="w-full flex items-center gap-2 text-left text-[11px] hover:opacity-100 cursor-pointer group/ch"
                        >
                          <span
                            className={`h-4 w-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                              ch.done ? 'border-transparent text-white' : 'border-black/20 dark:border-white/25'
                            }`}
                            style={ch.done ? { backgroundColor: sub.color } : undefined}
                          >
                            {ch.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                          </span>
                          <span className={`truncate ${ch.done ? 'opacity-50 line-through' : 'opacity-85'}`}>
                            {ch.title}
                          </span>
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const val = (chapterDrafts[sub.id] ?? '').trim();
                        if (!val) return;
                        setState((p) => ({
                          ...p,
                          subjects: p.subjects.map((s) =>
                            s.id === sub.id
                              ? { ...s, chapters: [...s.chapters, { id: `ch-${Date.now()}`, title: val, done: false }] }
                              : s
                          ),
                        }));
                        setChapterDrafts((d) => ({ ...d, [sub.id]: '' }));
                      }}
                      className="flex gap-1.5 pt-1"
                    >
                      <input
                        value={chapterDrafts[sub.id] ?? ''}
                        onChange={(e) => setChapterDrafts((d) => ({ ...d, [sub.id]: e.target.value }))}
                        placeholder="+ Add chapter"
                        className="flex-1 min-w-0 h-7 px-2 rounded-lg border border-black/8 dark:border-white/10 bg-transparent text-[11px] outline-none"
                      />
                    </form>
                  </motion.div>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newSubjectName.trim()) return;
                const color = ACCENT_PALETTE[state.subjects.length % ACCENT_PALETTE.length];
                setState((p) => ({
                  ...p,
                  subjects: [...p.subjects, { id: `sub-${Date.now()}`, name: newSubjectName.trim(), color, chapters: [] }],
                }));
                setNewSubjectName('');
              }}
              className="flex gap-2"
            >
              <input
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                placeholder="New subject name (e.g. Anatomy, Economics)…"
                className="flex-1 h-8 px-3 rounded-xl border border-black/10 dark:border-white/12 bg-transparent text-xs outline-none focus:border-[#10B981]"
              />
              <button
                type="submit"
                className="h-8 px-3.5 rounded-xl bg-[#10B981] text-white text-xs font-semibold hover:brightness-110 cursor-pointer inline-flex items-center gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                Subject
              </button>
            </form>
          </div>
        );

      case 'recall':
        return (
          <div className="p-5 h-full flex flex-col justify-between bg-gradient-to-br from-[#8B5CF6]/14 via-transparent to-[#4F86E8]/10 rounded-2xl space-y-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8B5CF6]">
                <GraduationCap className="h-4 w-4" />
                Active Recall (SM-2)
              </div>
              <h3 className="text-base font-bold">Flashcard Study Deck</h3>
              <p className="text-[11px] opacity-65">
                Supports Q:/A:, toggles, Cloze deletions &amp; Image Occlusion cards from your notes.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-white/60 dark:bg-white/[0.05] border border-black/6 dark:border-white/8 py-3">
                <div className="text-xl font-bold text-amber-500 tabular-nums">{srsStats.due}</div>
                <div className="text-[10px] font-semibold opacity-60">Due Now</div>
              </div>
              <div className="rounded-xl bg-white/60 dark:bg-white/[0.05] border border-black/6 dark:border-white/8 py-3">
                <div className="text-xl font-bold text-emerald-500 tabular-nums">{srsStats.mastered}</div>
                <div className="text-[10px] font-semibold opacity-60">Mastered</div>
              </div>
              <div className="rounded-xl bg-white/60 dark:bg-white/[0.05] border border-black/6 dark:border-white/8 py-3">
                <div className="text-xl font-bold tabular-nums">{srsStats.total}</div>
                <div className="text-[10px] font-semibold opacity-60">Total</div>
              </div>
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={onOpenFlashcards}
              className="w-full h-10 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#4F86E8] text-white text-xs font-bold shadow-md cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Start Flashcard Review
            </motion.button>
          </div>
        );

      case 'assignments':
        return (
          <div className="p-5 space-y-3 h-full flex flex-col">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-[#F59E0B]" />
                <h3 className="text-sm font-bold">Assignments &amp; Lab Board</h3>
              </div>
              <span className="text-[11px] opacity-60 tabular-nums">
                {state.assignments.filter((a) => !a.done).length} pending
              </span>
            </div>

            <div className="space-y-2 flex-1">
              {state.assignments.map((a) => (
                <motion.div
                  key={a.id}
                  layout
                  whileHover={{ x: 2 }}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl border transition-colors ${
                    a.done
                      ? 'border-emerald-500/20 bg-emerald-500/[0.05] opacity-70'
                      : 'border-black/[0.07] dark:border-white/[0.08] bg-black/[0.015] dark:bg-white/[0.025]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setState((p) => ({
                        ...p,
                        assignments: p.assignments.map((x) => (x.id === a.id ? { ...x, done: !x.done } : x)),
                      }))
                    }
                    className={`h-5 w-5 rounded-md border flex items-center justify-center cursor-pointer shrink-0 ${
                      a.done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-black/22 dark:border-white/25'
                    }`}
                  >
                    {a.done && <Check className="h-3 w-3 stroke-[3]" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className={`text-xs font-semibold truncate ${a.done ? 'line-through' : ''}`}>
                      {a.title}
                    </div>
                    <div className="text-[10.5px] opacity-55">
                      {a.subject || 'General'} · due {a.due}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase ${
                      a.priority === 'high'
                        ? 'bg-rose-500/15 text-rose-500'
                        : a.priority === 'med'
                        ? 'bg-amber-500/15 text-amber-500'
                        : 'bg-sky-500/15 text-sky-400'
                    }`}
                  >
                    {a.priority}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setState((p) => ({ ...p, assignments: p.assignments.filter((x) => x.id !== a.id) }))
                    }
                    className="opacity-35 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                    aria-label="Remove assignment"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </motion.div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newAssignmentTitle.trim()) return;
                setState((p) => ({
                  ...p,
                  assignments: [
                    {
                      id: `as-${Date.now()}`,
                      title: newAssignmentTitle.trim(),
                      subject: newAssignmentSubj.trim() || 'Study',
                      due: futureDateStr(3),
                      priority: newAssignmentPrio,
                      done: false,
                    },
                    ...p.assignments,
                  ],
                }));
                setNewAssignmentTitle('');
                setNewAssignmentSubj('');
              }}
              className="flex flex-wrap gap-2 pt-1"
            >
              <input
                value={newAssignmentTitle}
                onChange={(e) => setNewAssignmentTitle(e.target.value)}
                placeholder="Add assignment or lab report…"
                className="flex-1 min-w-[140px] h-8 px-2.5 rounded-xl border border-black/10 dark:border-white/12 bg-transparent text-xs outline-none"
              />
              <input
                value={newAssignmentSubj}
                onChange={(e) => setNewAssignmentSubj(e.target.value)}
                placeholder="Subject"
                className="w-24 h-8 px-2 rounded-xl border border-black/10 dark:border-white/12 bg-transparent text-xs outline-none"
              />
              <select
                value={newAssignmentPrio}
                onChange={(e) => setNewAssignmentPrio(e.target.value as 'high' | 'med' | 'low')}
                className="h-8 px-2 rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#141923] text-xs outline-none"
              >
                <option value="high">High</option>
                <option value="med">Med</option>
                <option value="low">Low</option>
              </select>
              <button
                type="submit"
                className="h-8 px-3 rounded-xl bg-[#F59E0B] text-[#17120A] text-xs font-bold hover:brightness-105 cursor-pointer"
              >
                Add
              </button>
            </form>
          </div>
        );

      case 'gpa':
        return (
          <div className="p-5 space-y-3 h-full flex flex-col">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-[#06B6D4]" />
                <h3 className="text-sm font-bold">GPA Calculator</h3>
              </div>
              <span className="text-lg font-bold text-[#06B6D4] tabular-nums" style={{ fontFamily: 'var(--font-display)' }}>
                {weightedGpa.toFixed(2)}
              </span>
            </div>

            <div className="h-2 rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
              <motion.div
                initial={false}
                animate={{ width: `${Math.min(100, (weightedGpa / 4) * 100)}%` }}
                transition={{ type: 'spring', stiffness: 160, damping: 20 }}
                className="h-full rounded-full bg-gradient-to-r from-[#06B6D4] to-[#10B981]"
              />
            </div>

            <div className="space-y-1.5 flex-1 max-h-48 overflow-y-auto pr-0.5">
              {state.courses.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 text-xs px-2.5 py-1.5 rounded-lg bg-black/[0.03] dark:bg-white/[0.04]">
                  <span className="truncate font-medium flex-1">{c.name}</span>
                  <span className="opacity-55 tabular-nums">{c.credits}cr</span>
                  <select
                    value={c.grade}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        courses: p.courses.map((x) => (x.id === c.id ? { ...x, grade: e.target.value } : x)),
                      }))
                    }
                    className="h-6 px-1 rounded bg-white dark:bg-[#19202C] border border-black/10 dark:border-white/12 text-[11px] font-bold"
                  >
                    {Object.keys(GRADE_POINTS).map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setState((p) => ({ ...p, courses: p.courses.filter((x) => x.id !== c.id) }))}
                    className="opacity-35 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                    aria-label="Delete course"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCourseName.trim()) return;
                setState((p) => ({
                  ...p,
                  courses: [
                    ...p.courses,
                    {
                      id: `c-${Date.now()}`,
                      name: newCourseName.trim(),
                      credits: Math.max(0.5, Number(newCourseCredits) || 3),
                      grade: newCourseGrade,
                    },
                  ],
                }));
                setNewCourseName('');
              }}
              className="flex gap-1.5"
            >
              <input
                value={newCourseName}
                onChange={(e) => setNewCourseName(e.target.value)}
                placeholder="Course"
                className="flex-1 min-w-0 h-7.5 px-2 rounded-lg border border-black/10 dark:border-white/12 bg-transparent text-[11px] outline-none"
              />
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={newCourseCredits}
                onChange={(e) => setNewCourseCredits(e.target.value)}
                className="w-12 h-7.5 px-1.5 rounded-lg border border-black/10 dark:border-white/12 bg-transparent text-[11px] outline-none tabular-nums"
              />
              <select
                value={newCourseGrade}
                onChange={(e) => setNewCourseGrade(e.target.value)}
                className="h-7.5 px-1 rounded-lg border border-black/10 dark:border-white/12 bg-white dark:bg-[#141923] text-[11px]"
              >
                {Object.keys(GRADE_POINTS).map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
              <button type="submit" className="h-7.5 px-2.5 rounded-lg bg-[#06B6D4] text-white text-[11px] font-bold cursor-pointer">
                +
              </button>
            </form>
          </div>
        );

      case 'formulas':
        return (
          <div className="p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Pin className="h-4 w-4 text-[#F43F5E]" />
                <h3 className="text-sm font-bold">Formula &amp; Mnemonic Pinboard</h3>
              </div>
              <span className="text-[11px] opacity-55">Drag pins to rearrange</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {state.formulas.map((f) => (
                <motion.div
                  key={f.id}
                  draggable
                  whileHover={{ y: -3, rotate: 0.4 }}
                  onDragStart={(e) => {
                    (e as unknown as DragEvent).stopPropagation();
                    setDragFormulaId(f.id);
                  }}
                  onDragOver={(e) => {
                    if (!dragFormulaId || dragFormulaId === f.id) return;
                    (e as unknown as DragEvent).preventDefault();
                  }}
                  onDrop={(e) => {
                    (e as unknown as DragEvent).preventDefault();
                    (e as unknown as DragEvent).stopPropagation();
                    if (!dragFormulaId || dragFormulaId === f.id) return;
                    setState((p) => {
                      const next = [...p.formulas];
                      const from = next.findIndex((x) => x.id === dragFormulaId);
                      const to = next.findIndex((x) => x.id === f.id);
                      if (from < 0 || to < 0) return p;
                      const [moved] = next.splice(from, 1);
                      next.splice(to, 0, moved);
                      return { ...p, formulas: next };
                    });
                    setDragFormulaId(null);
                  }}
                  className="group/pin relative rounded-2xl p-3.5 border border-black/[0.08] dark:border-white/[0.1] cursor-grab active:cursor-grabbing overflow-hidden"
                  style={{
                    background: `linear-gradient(135deg, ${f.color}20, ${f.color}08)`,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setState((p) => ({ ...p, formulas: p.formulas.filter((x) => x.id !== f.id) }))}
                    className="absolute top-2.5 right-2.5 opacity-0 group-hover/pin:opacity-75 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                    aria-label="Delete formula"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  <div className="text-[10.5px] font-bold uppercase tracking-wider mb-1.5" style={{ color: f.color }}>
                    {f.title}
                  </div>
                  <div className="text-sm font-semibold font-mono break-words">{f.body}</div>
                </motion.div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newFormulaTitle.trim() || !newFormulaBody.trim()) return;
                const color = ACCENT_PALETTE[state.formulas.length % ACCENT_PALETTE.length];
                setState((p) => ({
                  ...p,
                  formulas: [...p.formulas, { id: `fm-${Date.now()}`, title: newFormulaTitle.trim(), body: newFormulaBody.trim(), color }],
                }));
                setNewFormulaTitle('');
                setNewFormulaBody('');
              }}
              className="flex flex-wrap gap-2"
            >
              <input
                value={newFormulaTitle}
                onChange={(e) => setNewFormulaTitle(e.target.value)}
                placeholder="Label (e.g. Ohm's Law)"
                className="w-44 h-8 px-2.5 rounded-xl border border-black/10 dark:border-white/12 bg-transparent text-xs outline-none"
              />
              <input
                value={newFormulaBody}
                onChange={(e) => setNewFormulaBody(e.target.value)}
                placeholder="Formula or mnemonic…"
                className="flex-1 min-w-[180px] h-8 px-2.5 rounded-xl border border-black/10 dark:border-white/12 bg-transparent text-xs font-mono outline-none"
              />
              <button
                type="submit"
                className="h-8 px-3.5 rounded-xl bg-[#F43F5E] text-white text-xs font-bold hover:brightness-110 cursor-pointer"
              >
                Pin
              </button>
            </form>
          </div>
        );
    }
  };

  const visibleCards = state.layout.filter((i) => i.visible);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="max-w-7xl mx-auto space-y-5 py-2"
    >
      {/* Vibrant Student Hub Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8B5CF6]">
            <GraduationCap className="h-4 w-4" />
            <span>Student Study Hub</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
            Stay sharp. Ace every exam.
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 relative">
          <button
            type="button"
            onClick={onOpenSoundStudio}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-black/12 dark:border-white/12 hover:border-[#8B5CF6]/50 cursor-pointer transition-colors"
          >
            <Volume2 className="h-3.5 w-3.5 text-[#8B5CF6]" />
            Sounds
          </button>

          <button
            type="button"
            onClick={() => setShowCustomize((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
              showCustomize
                ? 'border-[#4F86E8] bg-[#4F86E8]/15 text-[#4F86E8]'
                : 'border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Customize
          </button>

          <button
            type="button"
            onClick={onOpenFlashcards}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#8B5CF6] to-[#4F86E8] text-white shadow-sm hover:brightness-110 cursor-pointer"
          >
            <BookMarked className="h-3.5 w-3.5" />
            Review {srsStats.due} Cards
          </button>

          <AnimatePresence>
            {showCustomize && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                className="absolute right-0 top-12 z-40 w-72 rounded-2xl border border-black/12 dark:border-white/14 bg-white dark:bg-[#131822] shadow-2xl p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between pb-2 border-b border-black/8 dark:border-white/8">
                  <span className="text-xs font-bold">Study Cards</span>
                  <button
                    type="button"
                    onClick={() => setState((p) => ({ ...p, layout: DEFAULT_LAYOUT }))}
                    className="text-[10.5px] font-semibold text-[#4F86E8] hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
                {state.layout.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-black/4 dark:hover:bg-white/5">
                    <button
                      type="button"
                      onClick={() =>
                        setState((p) => ({
                          ...p,
                          layout: p.layout.map((x) => (x.id === item.id ? { ...x, visible: !x.visible } : x)),
                        }))
                      }
                      className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      {item.visible ? <Eye className="h-3.5 w-3.5 text-emerald-500" /> : <EyeOff className="h-3.5 w-3.5 opacity-40" />}
                      <span className="text-xs font-medium truncate">{CARD_META[item.id].label}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setState((p) => ({
                          ...p,
                          layout: p.layout.map((x) => (x.id === item.id ? { ...x, span: nextSpan(x.span) } : x)),
                        }))
                      }
                      className="px-1.5 py-0.5 rounded bg-black/6 dark:bg-white/10 text-[9.5px] font-bold uppercase cursor-pointer"
                    >
                      {item.span}
                    </button>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* 4 Colorful Student KPI Hero Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Next Exam',
            value: nextExam ? `${nextExam.days}d` : '—',
            sub: nextExam ? nextExam.subject : 'Add an exam below',
            icon: CalendarClock,
            gradient: 'from-[#4F86E8] to-[#2563EB]',
          },
          {
            label: 'Due Flashcards',
            value: String(srsStats.due),
            sub: `${srsStats.mastered} mastered · ${srsStats.total} total`,
            icon: GraduationCap,
            gradient: 'from-[#8B5CF6] to-[#6D28D9]',
          },
          {
            label: 'Syllabus Done',
            value: `${avgProgress}%`,
            sub: `${state.subjects.length} active subjects`,
            icon: Award,
            gradient: 'from-[#10B981] to-[#059669]',
          },
          {
            label: 'Studied Today',
            value: `${todayStudyMins}m`,
            sub: `Weighted GPA: ${weightedGpa.toFixed(2)}`,
            icon: Clock,
            gradient: 'from-[#F59E0B] to-[#D97706]',
          },
        ].map((kpi, idx) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05, duration: 0.3 }}
            whileHover={{ y: -3, scale: 1.015 }}
            className={`rounded-2xl p-4 bg-gradient-to-br ${kpi.gradient} text-white shadow-md space-y-2`}
          >
            <div className="flex items-center justify-between text-xs font-semibold opacity-90">
              <span>{kpi.label}</span>
              <kpi.icon className="h-4 w-4" />
            </div>
            <div className="text-3xl font-bold tabular-nums leading-none" style={{ fontFamily: 'var(--font-display)' }}>
              {kpi.value}
            </div>
            <div className="text-[11px] font-semibold opacity-85 truncate">{kpi.sub}</div>
          </motion.div>
        ))}
      </div>

      {/* Movable / Draggable Student Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {visibleCards.map((item) => {
          const isDragging = dragCardId === item.id;
          const isOver = overCardId === item.id;
          return (
            <section
              key={item.id}
              draggable
              onDragStart={(e) => {
                setDragCardId(item.id);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', item.id);
              }}
              onDragOver={(e) => {
                if (!dragCardId || dragCardId === item.id) return;
                e.preventDefault();
                setOverCardId(item.id);
              }}
              onDragLeave={() => {
                if (overCardId === item.id) setOverCardId(null);
              }}
              onDrop={(e) => handleCardDrop(e, item.id)}
              onDragEnd={() => {
                setDragCardId(null);
                setOverCardId(null);
              }}
              className={`group relative rounded-2xl border bg-white/76 dark:bg-[#121824]/70 backdrop-blur-xl transition-all duration-200 ease-out shadow-xs hover:shadow-lg ${spanToClass(
                item.span
              )} ${
                isDragging
                  ? 'opacity-50 ring-2 ring-[#8B5CF6] scale-[0.99]'
                  : isOver
                  ? 'border-[#8B5CF6] ring-2 ring-[#8B5CF6]/40 shadow-lg'
                  : 'border-black/10 dark:border-white/12 hover:border-[#8B5CF6]/40 hover:-translate-y-0.5'
              }`}
            >
              {/* Floating Top-Border Drag / Resize Pill */}
              <div className="absolute -top-3 right-3 z-30 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-white dark:bg-[#19202C] border border-black/12 dark:border-white/15 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shadow-md">
                <button
                  type="button"
                  onClick={() =>
                    setState((p) => ({
                      ...p,
                      layout: p.layout.map((x) => (x.id === item.id ? { ...x, span: nextSpan(x.span) } : x)),
                    }))
                  }
                  title={`Resize (${item.span})`}
                  className="h-5.5 w-5.5 rounded-full flex items-center justify-center cursor-pointer hover:text-[#8B5CF6]"
                >
                  {item.span === 'lg' ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
                </button>
                <span className="h-3 w-px bg-black/10 dark:bg-white/12" />
                <div title="Drag to reorder" className="h-5.5 w-5.5 rounded-full flex items-center justify-center cursor-grab active:cursor-grabbing opacity-80 hover:opacity-100">
                  <GripVertical className="h-3.5 w-3.5" />
                </div>
              </div>

              {renderCard(item.id)}
            </section>
          );
        })}
      </div>
    </motion.div>
  );
}
