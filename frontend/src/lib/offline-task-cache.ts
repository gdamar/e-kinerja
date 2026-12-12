import type {
  MasterPetugas,
  Role,
  StatusTugas,
  TugasHeader,
  TugasLog,
} from '@/types';

const DATABASE_NAME = 'e-kinerja-offline';
const DATABASE_VERSION = 3;
const DATE_SCOPED_CACHE_VERSION = 2;
const TASK_LISTS_STORE = 'task-lists';
const TASK_DETAILS_STORE = 'task-details';
const PHOTOS_STORE = 'task-photos';
const PROFILES_STORE = 'petugas-profiles';

export type CachedTaskSummary = Pick<
  TugasHeader,
  | 'id'
  | 'id_petugas'
  | 'judul_tugas'
  | 'alamat'
  | 'latitude'
  | 'longitude'
  | 'tanggal_tugas'
  | 'status_tugas'
  | 'kode'
  | 'sumber_informasi'
  | 'kondisi_lapangan_url'
  | 'created_at'
  | 'individual_status'
> & {
  petugas?: Pick<MasterPetugas, 'id' | 'nama_phl'>;
};

export type CachedTaskLog = Pick<
  TugasLog,
  | 'id'
  | 'id_tugas'
  | 'id_petugas'
  | 'tahapan'
  | 'latitude'
  | 'longitude'
  | 'deskripsi'
  | 'url_foto'
  | 'created_at'
> & {
  petugas?: Pick<MasterPetugas, 'id' | 'nama_phl'>;
};

export interface CachedTaskDetail extends CachedTaskSummary {
  logs: CachedTaskLog[];
  allPetugas: Array<
    Pick<MasterPetugas, 'id' | 'nama_phl'> & { status_tugas: StatusTugas }
  >;
}

export interface OfflinePetugasProfile
  extends Pick<MasterPetugas, 'id' | 'nama_phl' | 'email' | 'role_id'> {
  role?: Pick<Role, 'nama_role' | 'role_code'>;
}

interface CacheEntry<T> {
  key: string;
  userId: string;
  updatedAt: string;
  value: T;
}

export class OfflineTaskDataUnavailableError extends Error {
  constructor() {
    super('Data tugas belum tersimpan untuk akses offline.');
    this.name = 'OfflineTaskDataUnavailableError';
  }
}

let databasePromise: Promise<IDBDatabase> | null = null;

export function getJakartaDateKey(date = new Date()): string {
  const dateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const parts = Object.fromEntries(
    dateParts.map(({ type, value }) => [type, value])
  );

  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function isLikelyNetworkError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'object' &&
          error !== null &&
          'message' in error
        ? String(error.message)
        : String(error);
  return (
    /failed to fetch|fetch failed|networkerror|network request failed|load failed/i.test(
      message
    )
  );
}

function openDatabase(): Promise<IDBDatabase> {
  if (!('indexedDB' in window)) {
    return Promise.reject(new Error('IndexedDB is not available in this browser.'));
  }
  if (databasePromise) return databasePromise;

  databasePromise = new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

    request.onupgradeneeded = (event) => {
      const database = request.result;
      if (!database.objectStoreNames.contains(TASK_LISTS_STORE)) {
        database.createObjectStore(TASK_LISTS_STORE, { keyPath: 'key' });
      }
      if (!database.objectStoreNames.contains(TASK_DETAILS_STORE)) {
        database.createObjectStore(TASK_DETAILS_STORE, { keyPath: 'key' });
      }
      if (!database.objectStoreNames.contains(PHOTOS_STORE)) {
        database.createObjectStore(PHOTOS_STORE, { keyPath: 'key' });
      }
      if (!database.objectStoreNames.contains(PROFILES_STORE)) {
        database.createObjectStore(PROFILES_STORE, { keyPath: 'key' });
      }
      if (
        event.oldVersion > 0 &&
        event.oldVersion <= DATE_SCOPED_CACHE_VERSION
      ) {
        const transaction = request.transaction;
        [TASK_LISTS_STORE, TASK_DETAILS_STORE, PHOTOS_STORE].forEach(
          (storeName) => transaction?.objectStore(storeName).clear()
        );
      }
    };
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => {
        database.close();
        databasePromise = null;
      };
      resolve(database);
    };
    request.onerror = () => {
      databasePromise = null;
      reject(request.error ?? new Error('Failed to open offline cache.'));
    };
    request.onblocked = () => {
      databasePromise = null;
      reject(new Error('Offline cache database upgrade is blocked.'));
    };
  });

  return databasePromise;
}

function transactionComplete(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => {
      reject(transaction.error ?? new Error('Offline cache transaction failed.'));
    };
    transaction.onabort = () => {
      reject(transaction.error ?? new Error('Offline cache transaction aborted.'));
    };
  });
}

function getEntry<T>(
  storeName: string,
  key: string
): Promise<CacheEntry<T> | null> {
  return openDatabase().then(
    (database) =>
      new Promise((resolve, reject) => {
        const transaction = database.transaction(storeName, 'readonly');
        const request = transaction.objectStore(storeName).get(key);
        request.onsuccess = () =>
          resolve((request.result as CacheEntry<T> | undefined) ?? null);
        request.onerror = () =>
          reject(request.error ?? new Error('Failed to read offline cache.'));
      })
  );
}

async function putEntry<T>(
  storeName: string,
  entry: CacheEntry<T>
): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(storeName, 'readwrite');
  transaction.objectStore(storeName).put(entry);
  await transactionComplete(transaction);
}

function taskListKey(userId: string): string {
  return userId;
}

function taskDetailKey(userId: string, taskId: string): string {
  return `${userId}:${taskId}`;
}

function photoKey(userId: string, url: string): string {
  return `${userId}:${encodeURIComponent(url)}`;
}

export async function saveTaskList(
  userId: string,
  tasks: CachedTaskSummary[]
): Promise<void> {
  const key = taskListKey(userId);
  await putEntry(TASK_LISTS_STORE, {
    key,
    userId,
    updatedAt: new Date().toISOString(),
    value: tasks,
  });
}

export function getTaskList(
  userId: string
): Promise<CacheEntry<CachedTaskSummary[]> | null> {
  return getEntry(TASK_LISTS_STORE, taskListKey(userId));
}

export function saveTaskDetail(
  userId: string,
  taskId: string,
  detail: CachedTaskDetail
): Promise<void> {
  return putEntry(TASK_DETAILS_STORE, {
    key: taskDetailKey(userId, taskId),
    userId,
    updatedAt: new Date().toISOString(),
    value: detail,
  });
}

export function getTaskDetail(
  userId: string,
  taskId: string
): Promise<CacheEntry<CachedTaskDetail> | null> {
  return getEntry(TASK_DETAILS_STORE, taskDetailKey(userId, taskId));
}

export function saveTaskPhoto(
  userId: string,
  url: string,
  blob: Blob
): Promise<void> {
  return putEntry(PHOTOS_STORE, {
    key: photoKey(userId, url),
    userId,
    updatedAt: new Date().toISOString(),
    value: blob,
  });
}

export async function getTaskPhoto(
  userId: string,
  url: string
): Promise<Blob | null> {
  const entry = await getEntry<Blob>(PHOTOS_STORE, photoKey(userId, url));
  return entry?.value ?? null;
}

export function saveOfflinePetugasProfile(
  authUserId: string,
  profile: MasterPetugas
): Promise<void> {
  const cachedProfile: OfflinePetugasProfile = {
    id: profile.id,
    nama_phl: profile.nama_phl,
    email: profile.email,
    role_id: profile.role_id,
    role: profile.role
      ? {
          nama_role: profile.role.nama_role,
          role_code: profile.role.role_code,
        }
      : undefined,
  };

  return putEntry(PROFILES_STORE, {
    key: authUserId,
    userId: profile.id,
    updatedAt: new Date().toISOString(),
    value: cachedProfile,
  });
}

export async function getOfflinePetugasProfile(
  authUserId: string
): Promise<OfflinePetugasProfile | null> {
  const entry = await getEntry<OfflinePetugasProfile>(PROFILES_STORE, authUserId);
  return entry?.value ?? null;
}

async function deleteEntries(
  storeName: string,
  shouldDelete: (entry: CacheEntry<unknown>) => boolean
): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(storeName, 'readwrite');
  const store = transaction.objectStore(storeName);
  const request = store.openCursor();

  request.onsuccess = () => {
    const cursor = request.result;
    if (!cursor) return;
    if (shouldDelete(cursor.value as CacheEntry<unknown>)) cursor.delete();
    cursor.continue();
  };
  request.onerror = () => {
    transaction.abort();
  };
  await transactionComplete(transaction);
}

export async function clearUserTaskCache(userId: string): Promise<void> {
  await Promise.all(
    [
      TASK_LISTS_STORE,
      TASK_DETAILS_STORE,
      PHOTOS_STORE,
      PROFILES_STORE,
    ].map((storeName) =>
      deleteEntries(storeName, (entry) => entry.userId === userId)
    )
  );
}
