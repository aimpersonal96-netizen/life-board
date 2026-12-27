import type { AppData, Habit } from '../types';
import { addDays, iso, parse } from './dates';

export const habitKey = (habitId: string, date: string) => `${habitId}|${date}`;

export const isScheduled = (h: Habit, d: Date) => !h.days?.length || h.days.includes(d.getDay());

export const isDone = (data: AppData, h: Habit, date: string) => !!data.habitLog[habitKey(h.id, date)];

export function habitsOn(habits: Habit[], date: string) {
  const d = parse(date);
  return habits.filter((h) => isScheduled(h, d));
}

/** วันแรกที่นับสถิติ: วันที่สร้าง หรือวันแรกที่ติ๊กย้อนหลังไว้ ถ้าเก่ากว่า */
export function habitStart(data: AppData, h: Habit): string {
  let start = h.created ?? iso(new Date());
  const prefix = `${h.id}|`;
  for (const k in data.habitLog) {
    if (k.startsWith(prefix)) {
      const d = k.slice(prefix.length);
      if (d < start) start = d;
    }
  }
  return start;
}

/**
 * จำนวนวันที่ทำต่อเนื่องนับย้อนจากวันที่กำหนด (ข้ามวันที่ไม่ได้ตั้งให้ทำ)
 * ถ้าวันนี้ยังไม่ได้ทำ จะเริ่มนับจากเมื่อวาน เพื่อไม่ให้สถิติหายระหว่างวัน
 */
export function streak(data: AppData, h: Habit, today = new Date()): number {
  let d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (isScheduled(h, d) && !isDone(data, h, iso(d))) d = addDays(d, -1);
  let n = 0;
  for (let i = 0; i < 730; i++) {
    if (isScheduled(h, d)) {
      if (!isDone(data, h, iso(d))) break;
      n++;
    }
    d = addDays(d, -1);
  }
  return n;
}

export function bestStreak(data: AppData, h: Habit, today = new Date()): number {
  const dates = Object.keys(data.habitLog)
    .filter((k) => k.startsWith(`${h.id}|`))
    .map((k) => k.slice(h.id.length + 1))
    .sort();
  if (!dates.length) return 0;
  let best = 0;
  let run = 0;
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  for (let d = parse(dates[0]); d <= end; d = addDays(d, 1)) {
    if (!isScheduled(h, d)) continue;
    if (isDone(data, h, iso(d))) best = Math.max(best, ++run);
    else if (iso(d) !== iso(end)) run = 0;
  }
  return best;
}

/** สัดส่วนนิสัยที่ทำแล้วในวันนั้น (null = วันนั้นไม่มีนิสัยที่ต้องทำ) */
export function dayRate(data: AppData, date: string): number | null {
  const list = habitsOn(data.habits, date).filter((h) => habitStart(data, h) <= date);
  if (!list.length) return null;
  return list.filter((h) => isDone(data, h, date)).length / list.length;
}

/** อัตราการทำสำเร็จ 30 วันล่าสุดของนิสัยหนึ่ง (นับเฉพาะตั้งแต่วันเริ่มนิสัย) */
export function rate30(data: AppData, h: Habit, today = new Date()): number {
  let due = 0;
  let done = 0;
  const start = habitStart(data, h);
  for (let i = 0; i < 30; i++) {
    const d = addDays(today, -i);
    if (iso(d) < start) break;
    if (!isScheduled(h, d)) continue;
    due++;
    if (isDone(data, h, iso(d))) done++;
  }
  return due ? done / due : 0;
}
