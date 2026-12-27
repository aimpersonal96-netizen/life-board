export type AreaId = 'work' | 'health' | 'family' | 'money' | 'growth' | 'rest';
export type ViewId = 'today' | 'week' | 'month' | 'year' | 'board' | 'money' | 'habits';
export type TaskStatus = 'todo' | 'doing' | 'review' | 'done';

export interface LifeEvent {
  id: string;
  title: string;
  area: AreaId;
  start: string; // HH:MM
  end: string; // HH:MM
  date?: string; // YYYY-MM-DD (กิจกรรมครั้งเดียว)
  repeat?: number[]; // 0=อา ... 6=ส (กิจกรรมซ้ำทุกสัปดาห์)
  /** วันที่ (YYYY-MM-DD) ที่ข้ามกิจกรรมซ้ำนี้ เช่น วันเข้าเวร */
  skip?: string[];
  note?: string;
}

export interface Task {
  id: string;
  title: string;
  area: AreaId;
  status: TaskStatus;
  due?: string;
  steps?: number;
  stepsDone?: number;
}

export interface Goal {
  id: string;
  title: string;
  area: AreaId;
  progress: number; // 0-100
  target: string;
}

export interface Milestone {
  id: string;
  month: number; // 1-12
  day: number;
  title: string;
  area: AreaId;
}

export interface Semester {
  name: string;
  from: [number, number];
  to: [number, number];
}

export interface Shortcut {
  id: string;
  label: string;
  url: string;
  kind: 'line' | 'web';
}

export interface Settings {
  name: string;
  wake: string;
  sleep: string;
  shortcuts?: Shortcut[];
  /** งบใช้จ่ายต่อเดือน (บาท) */
  budget?: number;
}

export type MoneyKind = 'out' | 'in';

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  kind: MoneyKind;
  amount: number; // บาท (บวกเสมอ)
  category: string; // id ใน MONEY_CATS
  note?: string;
}

export interface Habit {
  id: string;
  title: string;
  emoji: string;
  area: AreaId;
  /** วันที่ต้องทำ 0=อา ... 6=ส (ว่าง = ทุกวัน) */
  days?: number[];
  /** วันที่เริ่มนิสัย (YYYY-MM-DD) ไม่นับวันก่อนหน้านี้ว่าขาด */
  created?: string;
}

/** ข้อมูลทั้งหมดที่ถูกบันทึก (ชั้นเก็บข้อมูลเปลี่ยนเป็น Supabase ได้ภายหลัง) */
export interface AppData {
  events: LifeEvent[];
  tasks: Task[];
  goals: Goal[];
  done: Record<string, boolean>; // `${eventId}|${date}`
  settings: Settings;
  expenses: Expense[];
  habits: Habit[];
  habitLog: Record<string, boolean>; // `${habitId}|${date}`
}
