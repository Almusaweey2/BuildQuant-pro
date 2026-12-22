export interface StoredSheetImageRecord {
  id: string;
  imageDataUrl: string;
  thumbnailDataUrl?: string;
  updatedAt: number;
}

const DB_NAME = 'buildquant_sheet_media_v1';
const DB_VERSION = 1;
const STORE_NAME = 'sheet_images';

function openSheetMediaDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveSheetImagesBulk(
  entries: Array<{ id: string; imageDataUrl: string; thumbnailDataUrl?: string }>
): Promise<void> {
  if (entries.length === 0) return;
  const db = await openSheetMediaDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const now = Date.now();
      for (const item of entries) {
        if (!item.id || !item.imageDataUrl) continue;
        const record: StoredSheetImageRecord = {
          id: item.id,
          imageDataUrl: item.imageDataUrl,
          thumbnailDataUrl: item.thumbnailDataUrl,
          updatedAt: now,
        };
        store.put(record);
      }
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
      tx.onabort = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function loadSheetImagesBulk(
  ids: string[]
): Promise<Map<string, { imageDataUrl: string; thumbnailDataUrl?: string }>> {
  const result = new Map<string, { imageDataUrl: string; thumbnailDataUrl?: string }>();
  if (ids.length === 0) return result;
  const db = await openSheetMediaDb();
  if (!db) return result;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      let pending = ids.length;

      for (const id of ids) {
        const req = store.get(id);
        req.onsuccess = () => {
          const rec = req.result as StoredSheetImageRecord | undefined;
          if (rec && rec.imageDataUrl) {
            result.set(id, {
              imageDataUrl: rec.imageDataUrl,
              thumbnailDataUrl: rec.thumbnailDataUrl,
            });
          }
          pending -= 1;
          if (pending === 0) {
            db.close();
            resolve();
          }
        };
        req.onerror = () => {
          pending -= 1;
          if (pending === 0) {
            db.close();
            resolve();
          }
        };
      }
    } catch {
      db.close();
      resolve();
    }
  });

  return result;
}

export async function deleteSheetImages(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = await openSheetMediaDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const id of ids) {
        store.delete(id);
      }
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}
