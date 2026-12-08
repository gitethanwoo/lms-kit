/**
 * Unsent assignment work kept on this device (IndexedDB) while the learner is
 * offline, so a photograph and note survive a reload until they can be sent.
 */

export type LocalDraft = { file?: File; note?: string; savedAt: string }

const dbName = 'folio'
const storeName = 'assignment-drafts'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(storeName)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function run<T>(
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T | undefined> {
  if (typeof indexedDB === 'undefined') return undefined
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = work(db.transaction(storeName, mode).objectStore(storeName))
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  } finally {
    db.close()
  }
}

export async function loadLocalDraft(key: string): Promise<LocalDraft | undefined> {
  return run<LocalDraft>('readonly', (store) => store.get(key)).catch(() => undefined)
}

export async function saveLocalDraft(key: string, draft: LocalDraft) {
  await run('readwrite', (store) => store.put(draft, key)).catch(() => undefined)
}

export async function clearLocalDraft(key: string) {
  await run('readwrite', (store) => store.delete(key)).catch(() => undefined)
}
