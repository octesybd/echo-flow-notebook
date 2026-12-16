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
  | "serif"
  | "mono"
  | "caveat"
  | "kalam"
  | "indie"
  | "shadows"
  | "patrick"
  | "dancing"
  | "apple"
  | "reenie"
  | "architects";

export type PaperTextureKey = "minimal" | "dot-grid" | "ruled" | "linen";

export type ViewMode =
  | "stacked"
  | "grid"
  | "list"
  | "board"
  | "calendar"
  | "graph";

export type BoardStatus = "todo" | "in_progress" | "done";

export type RecurrenceRule = "none" | "daily" | "weekly";

export type NotificationToneId =
  | "chime"
  | "crystal"
  | "marimba"
  | "zen"
  | "pulse"
  | "aurora"
  | "custom"
  | "silent";

export interface NoteAttachment {
  id: string;
  name: string;
  type: "image" | "video" | "audio" | "pdf";
  mimeType: string;
  url: string; // Either generated asset path or base64 data URL stored offline in IndexedDB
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
  ciphertext: string; // base64
  iv: string; // base64
  salt: string; // base64
  algorithm: "AES-GCM-256";
  iterations: number;
}

export interface Note {
  id: string;
  title: string;
  content: string; // Empty string when encrypted & locked on disk
  excerpt?: string;
  category: string;
  tags: string[];
  color: NoteColorKey;
  font: NoteFontKey;
  fontSize: number; // 14 - 28
  lineHeight: number; // 1.4 - 2.1
  paperTexture?: PaperTextureKey; // Canvas texture behind editor Write & Preview
  pinned: boolean;
  archived: boolean;
  isDraft?: boolean;
  boardStatus?: BoardStatus; // Kanban column status
  deletedAt?: number; // Soft-delete timestamp (30-day Trash retention)
  dueAt?: number; // Optional reminder / deadline timestamp
  recurrence?: RecurrenceRule; // Optional repeating reminder cadence
  reminderDone?: boolean; // Completed reminder state
  completedAt?: number; // Timestamp when reminder was marked completed
  notificationTone?: NotificationToneId; // Optional per-reminder notification sound
  notifyBeforeMinutes?: number; // Minutes before dueAt for advance popup alert (e.g. 5, 10, 15, custom)
  wordGoal?: number; // Optional per-note writing goal
  pomodoroCount?: number; // Completed focus Pomodoro sessions linked to this note/task
  focusMinutes?: number; // Total focus minutes logged on this note/task
  sortOrder?: number; // Manual drag-and-drop ordering
  snapshots?: NoteSnapshot[]; // Version history snapshots
  isEncrypted: boolean;
  encryptedData?: EncryptedPayload;
  attachments: NoteAttachment[];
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
  id: string; // note id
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
  parentId?: string;
  createdAt: number;
}
