export type BuiltInColorKey =
  | "amber"
  | "sage"
  | "cobalt"
  | "rose"
  | "violet"
  | "teal"
  | "sand"
  | "graphite";

export type NoteColorKey = BuiltInColorKey | `custom:${string}`;

export type NoteFontKey =
  | "sans"
  | "inter"
  | "dmsans"
  | "outfit"
  | "manrope"
  | "hindsiliguri"
  | "serif"
  | "newsreader"
  | "literata"
  | "playfair"
  | "merriweather"
  | "garamond"
  | "crimson"
  | "baskerville"
  | "fraunces"
  | "spacegrotesk"
  | "mono"
  | "firacode"
  | "ibmmono"
  | "caveat"
  | "kalam"
  | "indie"
  | "shadows"
  | "patrick"
  | "dancing"
  | "apple"
  | "reenie"
  | "architects"
  | "pacifico"
  | "sacramento";

export type ReminderPriority = "low" | "normal" | "high" | "urgent";

export type PaperTextureKey = "minimal" | "dot-grid" | "ruled" | "linen";

export type ViewMode =
  | "stacked"
  | "grid"
  | "list"
  | "board"
  | "calendar"
  | "graph"
  | "canvas"
  | "blocks";

export type BoardStatus = string;

export interface KanbanColumnConfig {
  id: string;
  label: string;
  wipLimit?: number; // 0 or undefined = unlimited
  colorHex?: string;
}

export const DEFAULT_KANBAN_COLUMNS: KanbanColumnConfig[] = [
  { id: "todo", label: "To Do", wipLimit: 0, colorHex: "#8E96A4" },
  { id: "in_progress", label: "In Progress", wipLimit: 4, colorHex: "#E5A235" },
  { id: "done", label: "Done", wipLimit: 0, colorHex: "#5EA37A" },
];

export type RecurrenceRule = "none" | "daily" | "weekly";

export type NotificationToneId =
  | "chime"
  | "crystal"
  | "marimba"
  | "zen"
  | "pulse"
  | "aurora"
  | "celestial-harp"
  | "kalimba"
  | "wind-chime"
  | "fajr-breeze"
  | "ocean-bell"
  | "music-box"
  | "morning-dew"
  | "sanctuary"
  | "custom"
  | "silent";

export type StartupSoundId =
  | "aurora-bloom"
  | "crystal-harp"
  | "velvet-bowl"
  | "minimal-pulse"
  | "midnight-chime"
  | "off";

export type BinauralMode = "off" | "alpha" | "theta" | "beta";

export interface SubtaskItem {
  id: string;
  text: string;
  done: boolean;
}

export type BlockType =
  | "text"
  | "heading"
  | "todo"
  | "callout"
  | "quote"
  | "code"
  | "divider"
  | "table"
  | "database"
  | "embed"
  | "canvasEmbed"
  | "subpage"
  | "ai";

export interface DatabaseRow {
  id: string;
  title: string;
  status: string;
  priority: "Low" | "Medium" | "High";
  dueDate?: string;
  tag?: string;
  owner?: string;
}

export interface ModularBlock {
  id: string;
  type: BlockType;
  content: string;
  checked?: boolean;
  level?: 1 | 2 | 3;
  calloutTone?: "amber" | "emerald" | "cobalt" | "rose";
  embedNoteId?: string;
  embedCanvasId?: string;
  subpageId?: string;
  dbRows?: DatabaseRow[];
  dbView?: "table" | "board" | "gallery";
  aiPrompt?: string;
  aiOutput?: string;
}

export interface SmartViewRule {
  id: string;
  field:
    | "tag"
    | "notTag"
    | "folder"
    | "pinned"
    | "encrypted"
    | "hasDue"
    | "hasMedia"
    | "status"
    | "contextTag"
    | "updatedWithinDays"
    | "dateRange"
    | "textContains"
    | "textRegex";
  value: string;
}

export interface SmartView {
  id: string;
  name: string;
  colorHex: string;
  matchMode: "all" | "any";
  rules: SmartViewRule[];
  pinnedChip?: boolean;
  createdAt: number;
}

export interface NoteAttachment {
  id: string;
  name: string;
  type: "image" | "video" | "audio" | "pdf";
  mimeType: string;
  url: string;
  size?: number;
  durationSec?: number;
  addedAt: number;
}

export interface NoteSnapshot {
  id: string;
  title: string;
  content: string;
  savedAt: number;
  wordCount: number;
  label?: string;
}

export interface EncryptedPayload {
  ciphertext: string;
  iv: string;
  salt: string;
  algorithm: "AES-GCM-256";
  iterations: number;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  excerpt?: string;
  category: string;
  tags: string[];
  color: NoteColorKey;
  font: NoteFontKey;
  fontSize: number;
  lineHeight: number;
  paperTexture?: PaperTextureKey;
  pinned: boolean;
  archived: boolean;
  isDraft?: boolean;
  boardStatus?: BoardStatus;
  deletedAt?: number;
  dueAt?: number;
  durationMinutes?: number;
  recurrence?: RecurrenceRule;
  reminderDone?: boolean;
  completedAt?: number;
  notificationTone?: NotificationToneId;
  notifyBeforeMinutes?: number;
  priority?: ReminderPriority;
  subtasks?: SubtaskItem[];
  dependsOnIds?: string[];
  contextTags?: string[];
  wordGoal?: number;
  pomodoroCount?: number;
  focusMinutes?: number;
  sortOrder?: number;
  snapshots?: NoteSnapshot[];
  blocks?: ModularBlock[];
  parentPageId?: string;
  pageType?: "note" | "wiki" | "project" | "database";
  isEncrypted: boolean;
  encryptedData?: EncryptedPayload;
  attachments: NoteAttachment[];
  coverId?: string;
  coverImageUrl?: string;
  iconKey?: string;
  createdAt: number;
  updatedAt: number;
  syncedAt?: number;
  dirty?: boolean;
}

export interface CustomColorScheme {
  id: string;
  name: string;
  lightBg: string;
  lightText: string;
  darkBg: string;
  darkText: string;
  accent: string;
}

export interface SyncQueueItem {
  id: string;
  action: "upsert" | "delete";
  updatedAt: number;
}

export type SoundscapeId =
  | "rain"
  | "forest"
  | "fireplace"
  | "cafe"
  | "brown"
  | "drone";

export interface CustomMixPreset {
  id: string;
  name: string;
  volumes: Partial<Record<SoundscapeId, number>>;
  binaural?: BinauralMode;
}

export interface FocusLogEntry {
  id: string;
  taskId?: string | null;
  noteId?: string | null;
  taskTitle?: string;
  folder: string;
  intention?: string;
  minutes: number;
  distractions: number;
  completedAt: number;
}

export interface CanvasNodeItem {
  id: string;
  kind: "sticky" | "note" | "task";
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  body: string;
  color: string;
  noteId?: string;
  checked?: boolean;
}

export interface CanvasConnector {
  id: string;
  fromId: string;
  toId: string;
  label?: string;
  color?: string;
}

export interface CanvasInkStroke {
  id: string;
  color: string;
  width: number;
  points: Array<{ x: number; y: number }>;
}

export interface CanvasBoard {
  id: string;
  name: string;
  nodes: CanvasNodeItem[];
  connectors: CanvasConnector[];
  strokes: CanvasInkStroke[];
  updatedAt: number;
}

export interface ReaderHighlight {
  id: string;
  quote: string;
  color: "yellow" | "mint" | "coral";
  note: string;
  createdAt: number;
}

export interface AppSettings {
  theme: "dark" | "light";
  viewMode: ViewMode;
  defaultFont: NoteFontKey;
  defaultColor: NoteColorKey;
  simulatedOffline: boolean;
  autoSync: boolean;
  dailyWordGoal?: number;
  scratchpad?: string;
  streakDays?: number;
  lastWriteDate?: string;
  todayWords?: number;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: number;
}

export interface NoteFolder {
  id: string;
  name: string;
  color: NoteColorKey;
  customHex?: string;
  iconKey?: string;
  parentId?: string;
  createdAt: number;
}
