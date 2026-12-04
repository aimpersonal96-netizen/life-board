import type { AppData } from '../types';
import { parseData } from './storage';

/**
 * ซิงก์ข้อมูลข้ามเครื่องผ่านที่เก็บส่วนตัวของ artifact (capability `db`)
 * เก็บที่ data/users/<id>/life-board — เป็นพื้นที่ส่วนตัวของผู้ใช้เท่านั้น
 * ถ้าใช้ไม่ได้ (ไม่ได้ล็อกอิน / เปิดนอก claude.ai) จะคืน null แล้วแอปใช้ข้อมูลในเครื่องต่อ
 */
export interface CloudPayload {
  data: AppData;
  updatedAt: number;
}
export interface Cloud {
  load(): Promise<CloudPayload | null>;
  save(data: AppData, updatedAt: number): Promise<void>;
  subscribe(cb: (p: CloudPayload) => void): () => void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T | null> =>
  Promise.race([p, new Promise<null>((r) => window.setTimeout(() => r(null), ms))]);

function readSnap(s: Any): CloudPayload | null {
  if (!s) return null;
  const exists = typeof s.exists === 'function' ? s.exists() : s.exists;
  if (exists === false) return null;
  const d = typeof s.data === 'function' ? s.data() : s.data ?? s;
  if (!d || typeof d.json !== 'string') return null;
  const data = parseData(d.json);
  return data ? { data, updatedAt: Number(d.updatedAt) || 0 } : null;
}

export async function openCloud(): Promise<Cloud | null> {
  try {
    const claude = (window as Any).claude;
    if (!claude?.use) return null;
    const [db, user] = (await Promise.all([withTimeout<Any>(claude.use('db'), 10000), withTimeout<Any>(claude.use('user'), 10000)])) as [Any, Any];
    if (!db || !user) return null;
    const id = await withTimeout<Any>(Promise.resolve(user.id()), 10000);
    if (!id) return null;
    const ref = db.doc(`data/users/${id}/life-board`);
    return {
      async load() {
        return readSnap(await ref.get());
      },
      async save(data, updatedAt) {
        await ref.set({ json: JSON.stringify(data), updatedAt });
      },
      subscribe(cb) {
        const un = ref.onSnapshot((s: Any) => {
          const p = readSnap(s);
          if (p) cb(p);
        });
        return typeof un === 'function' ? un : () => {};
      },
    };
  } catch {
    return null;
  }
}
