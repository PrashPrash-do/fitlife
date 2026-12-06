// Local photo cache in IndexedDB (localStorage is too small for images).
const store = async (mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest) => {
  const db = await new Promise<IDBDatabase>((ok, no) => {
    const r = indexedDB.open('profit_photos', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('p');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  return new Promise<any>((ok, no) => {
    const t = db.transaction('p', mode);
    const r = run(t.objectStore('p'));
    t.oncomplete = () => { db.close(); ok(r.result); };
    t.onerror = t.onabort = () => { db.close(); no(t.error); };
  });
};
export const writePhoto = (k: string, v: string) => store('readwrite', (s) => s.put(v, k));
export const readPhoto = (k: string): Promise<string | undefined> => store('readonly', (s) => s.get(k));
export const removePhoto = (k: string) => store('readwrite', (s) => s.delete(k));
export const clearPhotos = () => store('readwrite', (s) => s.clear());

export const listPhotos = (): Promise<string[]> => store('readonly', (s) => s.getAllKeys());
