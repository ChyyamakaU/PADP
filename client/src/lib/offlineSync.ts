import { API_BASE_URL, getToken } from '../api/client.js';
import { normalizeFullName, normalizePhoneNumber } from './farmerNormalization';

export type OutboxRecordType = 'farmer_registration' | 'field_visit';
export type OutboxRecordStatus = 'pending' | 'failed';

export interface OutboxRecord {
  id: string;
  type: OutboxRecordType;
  payload: Record<string, any>;
  capturedAt: string;
  createdAt: string;
  status: OutboxRecordStatus;
  attempts: number;
  lastError?: string;
  lastAttemptAt?: string;
}

export interface QueueStats {
  pendingCount: number;
  failedCount: number;
  totalCount: number;
  items: OutboxRecord[];
  pending: OutboxRecord[];
  failed: OutboxRecord[];
}

export interface FailedSyncItem {
  id: string;
  error: string;
}

export interface DuplicateSyncItem {
  id: string;
  status: 'already_registered' | string;
  existingRegistrationId?: string | null;
}

export interface SyncResult {
  syncedIds: string[];
  duplicateIds: string[];
  duplicates: DuplicateSyncItem[];
  failedItems: FailedSyncItem[];
  offline?: boolean;
  networkError?: string;
  syncedCount?: number;
  failedCount?: number;
  duplicateCount?: number;
}

const DB_NAME = 'padp_offline_outbox';
const DB_VERSION = 1;
const STORE_NAME = 'outbox';
const SYNC_URL = `${API_BASE_URL}/sync/batch`;
const BATCH_SIZE = 20;
const SYNC_INTERVAL_MS = 30_000;
const SYNC_EVENT = 'padp:sync-updated';

let dbPromise: Promise<IDBDatabase | null> | null = null;
let useMemoryFallback = typeof indexedDB === 'undefined';
const memoryStore = new Map<string, OutboxRecord>();
let engineStarted = false;

export function createClientUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

export function getOfflineReference(idOrRecord: string | { id?: string }): string {
  const raw = typeof idOrRecord === 'string' ? idOrRecord : idOrRecord?.id || '';
  const compact = raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const suffix = (compact.slice(0, 4) || '0000').padEnd(4, '0');
  return `PADP-OFFLINE-${suffix}`;
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (useMemoryFallback) return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('status', 'status', { unique: false });
          store.createIndex('capturedAt', 'capturedAt', { unique: false });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        useMemoryFallback = true;
        resolve(null);
      };
      request.onblocked = () => {
        useMemoryFallback = true;
        resolve(null);
      };
    } catch {
      useMemoryFallback = true;
      resolve(null);
    }
  });

  return dbPromise;
}

async function readAllRecords(): Promise<OutboxRecord[]> {
  const db = await openDatabase();
  if (!db) {
    return Array.from(memoryStore.values()).map((record) => ({ ...record }));
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).getAll();
    request.onsuccess = () => resolve((request.result || []) as OutboxRecord[]);
    request.onerror = () => reject(request.error || new Error('Could not read offline outbox'));
  });
}

async function readRecord(id: string): Promise<OutboxRecord | undefined> {
  const db = await openDatabase();
  if (!db) {
    const record = memoryStore.get(id);
    return record ? { ...record } : undefined;
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).get(id);
    request.onsuccess = () => resolve(request.result as OutboxRecord | undefined);
    request.onerror = () => reject(request.error || new Error('Could not read offline record'));
  });
}

async function writeRecord(record: OutboxRecord): Promise<void> {
  const db = await openDatabase();
  if (!db) {
    memoryStore.set(record.id, { ...record });
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Could not save offline record'));
    tx.onabort = () => reject(tx.error || new Error('Could not save offline record'));
  });
}

async function deleteRecord(id: string): Promise<void> {
  const db = await openDatabase();
  if (!db) {
    memoryStore.delete(id);
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Could not remove synced record'));
    tx.onabort = () => reject(tx.error || new Error('Could not remove synced record'));
  });
}

function emitSyncUpdated(): void {
  if (typeof window === 'undefined') return;
  getQueueStats()
    .then((stats) => {
      window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: stats }));
    })
    .catch(() => {
      window.dispatchEvent(new Event(SYNC_EVENT));
    });
}

export interface EnqueueOptions {
  id?: string;
  capturedAt?: string;
}

/**
 * Saves a record to the IndexedDB outbox with a client-generated UUID and
 * device capture timestamp. Returns the queued record.
 */
export async function enqueueRecord(
  type: OutboxRecordType,
  payload: Record<string, any>,
  options: EnqueueOptions = {},
): Promise<OutboxRecord> {
  if (type === 'farmer_registration') {
    const phone = normalizePhoneNumber(payload?.phone_number ?? payload?.phone);
    const fullName = normalizeFullName(payload?.full_name ?? payload?.fullName);
    if (phone && fullName) {
      const pending = await getPendingRecords();
      const duplicate = pending.find((existing) => {
        if (existing.type !== 'farmer_registration') return false;
        const existingPhone = normalizePhoneNumber(
          existing.payload?.phone_number ?? existing.payload?.phone,
        );
        const existingName = normalizeFullName(
          existing.payload?.full_name ?? existing.payload?.fullName,
        );
        return existingPhone === phone && existingName === fullName;
      });
      if (duplicate) {
        const error = new Error('Already saved in your offline queue') as Error & {
          code?: string;
          existingRecord?: OutboxRecord;
        };
        error.code = 'DUPLICATE_OFFLINE_QUEUE';
        error.existingRecord = duplicate;
        throw error;
      }
    }
  }

  const now = new Date().toISOString();
  const record: OutboxRecord = {
    id: options.id || createClientUuid(),
    type,
    payload,
    capturedAt: options.capturedAt || now,
    createdAt: now,
    status: 'pending',
    attempts: 0,
  };

  await writeRecord(record);
  emitSyncUpdated();
  return record;
}

export async function getAllRecords(): Promise<OutboxRecord[]> {
  const records = await readAllRecords();
  return records.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}

export async function getPendingRecords(): Promise<OutboxRecord[]> {
  const records = await getAllRecords();
  return records.filter((record) => record.status === 'pending');
}

export async function getPendingFarmerRegistrations(): Promise<OutboxRecord[]> {
  const pending = await getPendingRecords();
  return pending.filter((record) => record.type === 'farmer_registration');
}

export async function getQueueStats(): Promise<QueueStats> {
  const items = await getAllRecords();
  const pending = items.filter((record) => record.status === 'pending');
  const failed = items.filter((record) => record.status === 'failed');
  return {
    pendingCount: pending.length,
    failedCount: failed.length,
    totalCount: items.length,
    items,
    pending,
    failed,
  };
}

async function postBatch(
  records: OutboxRecord[],
): Promise<{
  syncedIds: string[];
  duplicateIds: string[];
  duplicates: DuplicateSyncItem[];
  failedItems: FailedSyncItem[];
}> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(SYNC_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      items: records.map((record) => ({
        id: record.id,
        type: record.type,
        capturedAt: record.capturedAt,
        payload: record.payload,
      })),
    }),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      (data && typeof data === 'object' && (data.error || data.message)) ||
      `Sync request failed (${response.status})`;
    const error = new Error(message) as Error & { status?: number; data?: any };
    error.status = response.status;
    error.data = data;
    throw error;
  }

  const duplicateIds = Array.isArray(data?.duplicateIds)
    ? data.duplicateIds.map(String)
    : [];
  const duplicates: DuplicateSyncItem[] = Array.isArray(data?.duplicates)
    ? data.duplicates
        .filter((entry: any) => entry && typeof entry.id === 'string')
        .map((entry: any) => ({
          id: String(entry.id),
          status: String(entry.status || 'already_registered'),
          existingRegistrationId:
            entry.existingRegistrationId !== undefined
              ? entry.existingRegistrationId
              : null,
        }))
    : [];

  return {
    syncedIds: Array.isArray(data?.syncedIds) ? data.syncedIds.map(String) : [],
    duplicateIds,
    duplicates,
    failedItems: Array.isArray(data?.failedItems) ? data.failedItems : [],
  };
}

/**
 * Sends pending outbox records in batches of 20 to POST /api/sync/batch.
 * Synced records are removed; rejected items are marked failed with their error
 * while network/server failures stay pending for the next automatic retry.
 */
export async function syncNow(): Promise<SyncResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      syncedIds: [],
      duplicateIds: [],
      duplicates: [],
      failedItems: [],
      offline: true,
      syncedCount: 0,
      failedCount: 0,
      duplicateCount: 0,
    };
  }

  const pending = await getPendingRecords();
  if (pending.length === 0) {
    return {
      syncedIds: [],
      duplicateIds: [],
      duplicates: [],
      failedItems: [],
      syncedCount: 0,
      failedCount: 0,
      duplicateCount: 0,
    };
  }

  const allSyncedIds: string[] = [];
  const allDuplicateIds: string[] = [];
  const allDuplicates: DuplicateSyncItem[] = [];
  const allFailedItems: FailedSyncItem[] = [];
  let networkFailureMessage: string | undefined;

  for (let index = 0; index < pending.length; index += BATCH_SIZE) {
    const batch = pending.slice(index, index + BATCH_SIZE);
    try {
      const data = await postBatch(batch);
      const syncedSet = new Set(data.syncedIds);
      const duplicateMap = new Map<string, DuplicateSyncItem>();
      for (const id of data.duplicateIds) {
        duplicateMap.set(id, {
          id,
          status: 'already_registered',
          existingRegistrationId: null,
        });
      }
      for (const item of data.duplicates) {
        duplicateMap.set(item.id, item);
      }
      for (const id of data.duplicateIds) {
        if (!syncedSet.has(id)) {
          syncedSet.add(id);
        }
      }
      const failedMap = new Map<string, string>();
      for (const item of data.failedItems) {
        if (item && typeof item.id === 'string') {
          failedMap.set(item.id, String(item.error || 'Sync failed for this record.'));
        }
      }
      const nowIso = new Date().toISOString();

      for (const record of batch) {
        if (syncedSet.has(record.id)) {
          await deleteRecord(record.id);
          allSyncedIds.push(record.id);
          if (duplicateMap.has(record.id)) {
            const duplicate = duplicateMap.get(record.id)!;
            allDuplicateIds.push(record.id);
            allDuplicates.push(duplicate);
          }
        } else if (failedMap.has(record.id)) {
          const errorMessage = failedMap.get(record.id) || 'Sync failed for this record.';
          await writeRecord({
            ...record,
            status: 'failed',
            attempts: (record.attempts || 0) + 1,
            lastAttemptAt: nowIso,
            lastError: errorMessage,
          });
          allFailedItems.push({ id: record.id, error: errorMessage });
        } else {
          const errorMessage = 'Server did not acknowledge this record.';
          await writeRecord({
            ...record,
            status: 'failed',
            attempts: (record.attempts || 0) + 1,
            lastAttemptAt: nowIso,
            lastError: errorMessage,
          });
          allFailedItems.push({ id: record.id, error: errorMessage });
        }
      }
      emitSyncUpdated();
    } catch (error: any) {
      const status = Number(error?.status) || 0;
      const message = error?.message || 'Unable to reach the PADP sync server.';
      const nowIso = new Date().toISOString();

      if (status >= 400 && status < 500) {
        for (const record of batch) {
          await writeRecord({
            ...record,
            status: 'failed',
            attempts: (record.attempts || 0) + 1,
            lastAttemptAt: nowIso,
            lastError: message,
          });
          allFailedItems.push({ id: record.id, error: message });
        }
        emitSyncUpdated();
        continue;
      }

      // Network / server outage: keep items pending so future auto-retries work.
      for (const record of batch) {
        await writeRecord({
          ...record,
          attempts: (record.attempts || 0) + 1,
          lastAttemptAt: nowIso,
          lastError: message,
        });
      }
      networkFailureMessage = message;
      emitSyncUpdated();
      break;
    }
  }

  return {
    syncedIds: allSyncedIds,
    duplicateIds: allDuplicateIds,
    duplicates: allDuplicates,
    failedItems: allFailedItems,
    ...(networkFailureMessage ? { networkError: networkFailureMessage } : {}),
    syncedCount: allSyncedIds.length,
    failedCount: allFailedItems.length,
    duplicateCount: allDuplicateIds.length,
  };
}

export async function retryRecord(id: string): Promise<SyncResult & { missing?: boolean }> {
  const record = await readRecord(id);
  if (!record) {
    return {
      syncedIds: [],
      duplicateIds: [],
      duplicates: [],
      failedItems: [],
      duplicateCount: 0,
      missing: true,
    };
  }
  const { lastError: _lastError, ...rest } = record;
  await writeRecord({ ...rest, status: 'pending' });
  emitSyncUpdated();
  return syncNow();
}

export async function retryFailedRecords(): Promise<SyncResult> {
  const items = await getAllRecords();
  const failed = items.filter((record) => record.status === 'failed');
  for (const record of failed) {
    const { lastError: _lastError, ...rest } = record;
    await writeRecord({ ...rest, status: 'pending' });
  }
  if (failed.length > 0) emitSyncUpdated();
  return syncNow();
}

async function trySyncPending(): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;
  try {
    const stats = await getQueueStats();
    if (stats.pendingCount > 0) {
      await syncNow();
    }
  } catch {
    // Sync errors are stored on records and surfaced in the staff portal UI.
  }
}

/**
 * Registers automatic sync triggers: online event, 30s background check while
 * online with pending records, and an immediate attempt on app boot.
 */
export function initOfflineSyncEngine(): void {
  if (engineStarted || typeof window === 'undefined') return;
  engineStarted = true;

  window.addEventListener('online', () => {
    emitSyncUpdated();
    void syncNow().catch(() => {});
  });

  window.addEventListener('offline', () => {
    emitSyncUpdated();
  });

  window.setInterval(() => {
    if (typeof navigator === 'undefined' || navigator.onLine) {
      void trySyncPending();
    }
  }, SYNC_INTERVAL_MS);

  emitSyncUpdated();
  void syncNow().catch(() => {});
}
