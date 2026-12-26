/** IndexedDB: чертежи-подложки и история версий. Для localStorage они слишком велики. */
const NAME = "atelier8";
const STORES = ["images", "versions"];

/** Приватный режим и старые браузеры могут запретить базу; тогда данные живут до закрытия страницы. */
const memory = new Map(STORES.map((name) => [name, new Map()]));
let opening = null;

function open() {
  opening ??= new Promise((resolve) => {
    if (!globalThis.indexedDB) return resolve(null);
    try {
      const request = indexedDB.open(NAME, 1);
      request.onupgradeneeded = () => {
        for (const name of STORES) request.result.createObjectStore(name);
      };
      request.onsuccess = () => {
        request.result.onversionchange = () => request.result.close();
        resolve(request.result);
      };
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
    return undefined;
  });
  return opening;
}

async function run(store, mode, action, fallback) {
  const db = await open();
  if (!db) return fallback(memory.get(store));
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(store, mode);
      const request = action(transaction.objectStore(store));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } catch (error) {
    console.info("База браузера недоступна, данные останутся до закрытия страницы:", error?.name);
    return fallback(memory.get(store));
  }
}

export const database = {
  get: async (store, key) => (await run(store, "readonly", (s) => s.get(key), (m) => m.get(key))) ?? memory.get(store).get(key),
  set: (store, key, value) => run(store, "readwrite", (s) => s.put(value, key), (m) => void m.set(key, value)),
  remove: (store, key) => run(store, "readwrite", (s) => s.delete(key), (m) => void m.delete(key)),
  keys: (store) => run(store, "readonly", (s) => s.getAllKeys(), (m) => [...m.keys()]),
  isPersistent: async () => Boolean(await open()),
};
