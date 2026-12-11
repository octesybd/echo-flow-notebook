import type {
  AppSettings,
  CustomColorScheme,
  Note,
  NoteFolder,
  SyncQueueItem,
} from "../types";

const DB_VERSION = 2;

const STORE_NOTES = "notes";
const STORE_QUEUE = "sync_queue";
const STORE_PALETTES = "custom_palettes";
const STORE_FOLDERS = "folders";
const STORE_META = "meta";

function dbNameForUser(userId: string): string {
  const safeId = userId.replace(/[^a-zA-Z0-9_-]/g, "");
  return `echoflow_octesy_u_${safeId}`;
}

const dbPromiseCache = new Map<string, Promise<IDBDatabase>>();

function openDB(userId: string): Promise<IDBDatabase> {
  const dbName = dbNameForUser(userId);
  const cached = dbPromiseCache.get(dbName);
  if (cached) return cached;

  const promise = new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(dbName, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NOTES)) {
        db.createObjectStore(STORE_NOTES, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_QUEUE)) {
        db.createObjectStore(STORE_QUEUE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_PALETTES)) {
        db.createObjectStore(STORE_PALETTES, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_FOLDERS)) {
        db.createObjectStore(STORE_FOLDERS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: "key" });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onclose = () => dbPromiseCache.delete(dbName);
      db.onversionchange = () => {
        db.close();
        dbPromiseCache.delete(dbName);
      };
      resolve(db);
    };
    req.onerror = () => {
      dbPromiseCache.delete(dbName);
      reject(req.error);
    };
  });

  dbPromiseCache.set(dbName, promise);
  return promise;
}

async function getAll<T>(userId: string, storeName: string): Promise<T[]> {
  const db = await openDB(userId);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

async function putItem<T>(
  userId: string,
  storeName: string,
  item: T,
): Promise<void> {
  const db = await openDB(userId);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteItem(
  userId: string,
  storeName: string,
  key: string,
): Promise<void> {
  const db = await openDB(userId);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getMeta<T>(userId: string, key: string): Promise<T | undefined> {
  const db = await openDB(userId);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, "readonly");
    const req = tx.objectStore(STORE_META).get(key);
    req.onsuccess = () => resolve(req.result?.value as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function setMeta<T>(
  userId: string,
  key: string,
  value: T,
): Promise<void> {
  await putItem(userId, STORE_META, { key, value });
}

export const echoDB = {
  getAllNotes: (userId: string) => getAll<Note>(userId, STORE_NOTES),
  saveNote: (userId: string, note: Note) =>
    putItem<Note>(userId, STORE_NOTES, note),
  saveNotesBulk: async (userId: string, notes: Note[]) => {
    const db = await openDB(userId);
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NOTES, "readwrite");
      const store = tx.objectStore(STORE_NOTES);
      for (const note of notes) {
        store.put(note);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },
  deleteNote: (userId: string, id: string) =>
    deleteItem(userId, STORE_NOTES, id),

  getSyncQueue: (userId: string) => getAll<SyncQueueItem>(userId, STORE_QUEUE),
  enqueueSync: (userId: string, item: SyncQueueItem) =>
    putItem<SyncQueueItem>(userId, STORE_QUEUE, item),
  clearSyncQueue: async (userId: string, ids?: string[]) => {
    const db = await openDB(userId);
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_QUEUE, "readwrite");
      const store = tx.objectStore(STORE_QUEUE);
      if (!ids) {
        store.clear();
      } else {
        for (const id of ids) store.delete(id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  getCustomPalettes: (userId: string) =>
    getAll<CustomColorScheme>(userId, STORE_PALETTES),
  saveCustomPalette: (userId: string, palette: CustomColorScheme) =>
    putItem<CustomColorScheme>(userId, STORE_PALETTES, palette),
  deleteCustomPalette: (userId: string, id: string) =>
    deleteItem(userId, STORE_PALETTES, id),

  getFolders: (userId: string) => getAll<NoteFolder>(userId, STORE_FOLDERS),
  saveFolder: (userId: string, folder: NoteFolder) =>
    putItem<NoteFolder>(userId, STORE_FOLDERS, folder),
  saveFoldersBulk: async (userId: string, folders: NoteFolder[]) => {
    const db = await openDB(userId);
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_FOLDERS, "readwrite");
      const store = tx.objectStore(STORE_FOLDERS);
      for (const f of folders) store.put(f);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },
  deleteFolder: (userId: string, id: string) =>
    deleteItem(userId, STORE_FOLDERS, id),

  getSeededFlag: (userId: string) => getMeta<boolean>(userId, "seeded_v1"),
  setSeededFlag: (userId: string) =>
    setMeta<boolean>(userId, "seeded_v1", true),

  getLastSyncedAt: (userId: string) =>
    getMeta<number>(userId, "last_synced_at"),
  setLastSyncedAt: (userId: string, ts: number) =>
    setMeta<number>(userId, "last_synced_at", ts),

  getSettings: (userId: string) => getMeta<AppSettings>(userId, "settings"),
  saveSettings: (userId: string, s: AppSettings) =>
    setMeta<AppSettings>(userId, "settings", s),
};
