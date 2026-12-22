import { type DBSchema, type IDBPDatabase, openDB } from 'idb';
import type { DeliveryInput } from '@/lib/validators/scoring';

export interface QueuedDeliveryRecord {
  clientEventId: string;
  matchId: string;
  inningsId: string;
  delivery: DeliveryInput;
  queuedAt: string;
}

interface ScorerQueueDbSchema extends DBSchema {
  pending_deliveries: {
    key: string;
    value: QueuedDeliveryRecord;
    indexes: { 'by-innings': string };
  };
}

const DB_NAME = 'creaseiq-scorer-db';
const DB_VERSION = 1;
const STORE_NAME = 'pending_deliveries';

let dbPromise: Promise<IDBPDatabase<ScorerQueueDbSchema>> | null = null;

function canUseIndexedDb(): boolean {
  return typeof window !== 'undefined' && typeof indexedDB !== 'undefined';
}

async function getDb(): Promise<IDBPDatabase<ScorerQueueDbSchema> | null> {
  if (!canUseIndexedDb()) return null;
  if (!dbPromise) {
    dbPromise = openDB<ScorerQueueDbSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'clientEventId' });
          store.createIndex('by-innings', 'inningsId');
        }
      },
    });
  }
  return dbPromise;
}

export async function enqueueDelivery(
  matchId: string,
  inningsId: string,
  delivery: DeliveryInput,
): Promise<QueuedDeliveryRecord> {
  const record: QueuedDeliveryRecord = {
    clientEventId: delivery.clientEventId,
    matchId,
    inningsId,
    delivery,
    queuedAt: new Date().toISOString(),
  };
  const db = await getDb();
  if (db) {
    await db.put(STORE_NAME, record);
  }
  return record;
}

export async function listQueuedDeliveries(inningsId: string): Promise<QueuedDeliveryRecord[]> {
  const db = await getDb();
  if (!db) return [];
  const rows = await db.getAllFromIndex(STORE_NAME, 'by-innings', inningsId);
  return rows.sort((a, b) => a.delivery.sequenceNumber - b.delivery.sequenceNumber);
}

export async function popLastQueuedDelivery(
  inningsId: string,
): Promise<QueuedDeliveryRecord | null> {
  const queued = await listQueuedDeliveries(inningsId);
  if (queued.length === 0) return null;
  const last = queued[queued.length - 1];
  const db = await getDb();
  if (db) {
    await db.delete(STORE_NAME, last.clientEventId);
  }
  return last;
}

export async function removeQueuedDeliveries(clientEventIds: string[]): Promise<void> {
  if (clientEventIds.length === 0) return;
  const db = await getDb();
  if (!db) return;
  const tx = db.transaction(STORE_NAME, 'readwrite');
  await Promise.all([...clientEventIds.map((id) => tx.store.delete(id)), tx.done]);
}
