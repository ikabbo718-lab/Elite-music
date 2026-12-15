const DB_NAME = "elite-music-db";
const DB_VERSION = 1;
let dbPromise;

export function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("songs")) {
        const store = db.createObjectStore("songs", { keyPath: "id" });
        store.createIndex("dateAdded", "dateAdded");
        store.createIndex("title", "title");
      }
      if (!db.objectStoreNames.contains("playlists")) db.createObjectStore("playlists", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open local music database."));
  });
  return dbPromise;
}

async function withStore(name, mode, action) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, mode);
    const store = tx.objectStore(name);
    let result;
    try { result = action(store); } catch (error) { reject(error); return; }
    tx.oncomplete = () => resolve(result && result.result !== undefined ? result.result : result);
    tx.onerror = () => reject(tx.error || new Error("Database operation failed."));
    tx.onabort = () => reject(tx.error || new Error("Database operation was cancelled."));
  });
}

export const getAllSongs = () => withStore("songs", "readonly", s => s.getAll());
export const getSong = id => withStore("songs", "readonly", s => s.get(id));
export const saveSong = song => withStore("songs", "readwrite", s => s.put(song));
export const deleteSong = id => withStore("songs", "readwrite", s => s.delete(id));
export const clearSongs = () => withStore("songs", "readwrite", s => s.clear());
export const getAllPlaylists = () => withStore("playlists", "readonly", s => s.getAll());
export const savePlaylist = playlist => withStore("playlists", "readwrite", s => s.put(playlist));
export const deletePlaylist = id => withStore("playlists", "readwrite", s => s.delete(id));

export async function storageEstimate() {
  if (!navigator.storage?.estimate) return null;
  return navigator.storage.estimate();
}
