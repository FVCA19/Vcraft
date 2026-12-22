const DATABASE_NAME = 'vcraft-frontend-drafts';
const STORE_NAME = 'files';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transact<T>(key: string, mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = operation(database.transaction(STORE_NAME, mode).objectStore(STORE_NAME));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    database.close();
  }
}

export const draftImageStore = {
  get: (key: string) => transact<File | undefined>(key, 'readonly', (store) => store.get(key)),
  put: (key: string, file: File) => transact<IDBValidKey>(key, 'readwrite', (store) => store.put(file, key)),
  remove: (key: string) => transact<undefined>(key, 'readwrite', (store) => store.delete(key)),
};
