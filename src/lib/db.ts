import { openDB, type IDBPDatabase } from 'idb';
import type { GeneratedImage } from '../types';

const DB_NAME = 'ai-image-studio';
const STORE = 'images';

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: 'id' });
          store.createIndex('createdAt', 'createdAt');
          store.createIndex('mode', 'mode');
        }
      },
    });
  }
  return dbPromise;
}

export async function saveImage(img: GeneratedImage): Promise<void> {
  const db = await getDb();
  await db.put(STORE, img);
}

export async function saveImages(imgs: GeneratedImage[]): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(STORE, 'readwrite');
  await Promise.all(imgs.map((i) => tx.store.put(i)));
  await tx.done;
}

export async function getAllImages(): Promise<GeneratedImage[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex(STORE, 'createdAt');
  return all.reverse();
}

export async function getImage(id: string): Promise<GeneratedImage | undefined> {
  const db = await getDb();
  return db.get(STORE, id);
}

export async function deleteImage(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(STORE, id);
}

export async function clearImages(): Promise<void> {
  const db = await getDb();
  await db.clear(STORE);
}
