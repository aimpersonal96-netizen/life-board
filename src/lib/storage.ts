import type { AppData } from '../types';

/**
 * ชั้นเก็บข้อมูล — ตอนนี้ใช้ localStorage ในเบราว์เซอร์
 * ภายหลังเปลี่ยนเป็น Supabase ได้โดยเขียน adapter ที่มี load/save เหมือนกัน
 * โดยไม่ต้องแก้หน้าจอใดๆ
 */
const KEY = 'life-board-v1';

const TS_KEY = 'life-board-ts';

/** แปลงข้อความ JSON เป็นข้อมูลแอป (ตรวจโครงสร้างก่อน) */
export function parseData(raw: string): AppData | null {
  try {
    const d = JSON.parse(raw) as AppData;
    if (!Array.isArray(d.events) || !Array.isArray(d.tasks) || !d.settings) return null;
    return { ...d, goals: d.goals ?? [], done: d.done ?? {} };
  } catch {
    return null;
  }
}

export const storage = {
  /** เวลาที่ข้อมูลในเครื่องถูกแก้ล่าสุด (ใช้เทียบกับข้อมูลบนคลาวด์) */
  getTs(): number {
    try {
      return Number(localStorage.getItem(TS_KEY)) || 0;
    } catch {
      return 0;
    }
  },
  setTs(ts: number) {
    try {
      localStorage.setItem(TS_KEY, String(ts));
    } catch {
      /* ignore */
    }
  },
  load(): AppData | null {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const d = JSON.parse(raw) as AppData;
      if (!Array.isArray(d.events) || !Array.isArray(d.tasks) || !d.settings) return null;
      return { ...d, goals: d.goals ?? [], done: d.done ?? {} };
    } catch {
      return null;
    }
  },
  save(data: AppData) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* พื้นที่เต็มหรือถูกบล็อก — ข้ามไป */
    }
  },
  clear() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  },
};
