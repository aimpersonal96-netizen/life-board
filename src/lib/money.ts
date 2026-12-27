import {
  Banknote, Bus, Clapperboard, Ellipsis, GraduationCap, HeartPulse, Home, PiggyBank, Receipt, ShoppingBag, Sparkles, Utensils, type LucideIcon,
} from 'lucide-react';
import type { Expense, MoneyKind } from '../types';
import { iso } from './dates';

export interface MoneyCat {
  id: string;
  kind: MoneyKind;
  label: string;
  Icon: LucideIcon;
  color: string;
  /** คำที่ใช้เดาหมวดจากข้อความที่พิมพ์ */
  words: string[];
}

export const MONEY_CATS: MoneyCat[] = [
  { id: 'food', kind: 'out', label: 'อาหาร/เครื่องดื่ม', Icon: Utensils, color: '#f97316', words: ['ข้าว', 'กาแฟ', 'ชา', 'น้ำ', 'ก๋วยเตี๋ยว', 'ขนม', 'อาหาร', 'มื้อ', 'หมู', 'ไก่', 'ส้มตำ', 'ผลไม้', 'นม', 'เบเกอรี่', 'บุฟเฟ่', 'ชาบู', 'หมูกระทะ', 'grab food', 'lineman', 'foodpanda', 'cafe', 'coffee'] },
  { id: 'transport', kind: 'out', label: 'เดินทาง', Icon: Bus, color: '#0ea5e9', words: ['น้ำมัน', 'รถ', 'แท็กซี่', 'วิน', 'bts', 'mrt', 'ทางด่วน', 'ค่าทาง', 'จอดรถ', 'grab', 'bolt', 'รถไฟ', 'ตั๋ว', 'เครื่องบิน', 'ล้างรถ'] },
  { id: 'shopping', kind: 'out', label: 'ช้อปปิ้ง/ของใช้', Icon: ShoppingBag, color: '#ec4899', words: ['เสื้อ', 'รองเท้า', 'กางเกง', 'กระเป๋า', 'shopee', 'lazada', 'ของใช้', 'สบู่', 'แชมพู', 'เซเว่น', '7-11', 'โลตัส', 'บิ๊กซี', 'makro', 'แม็คโคร', 'ห้าง', 'ช้อป'] },
  { id: 'bills', kind: 'out', label: 'บิล/ค่าบริการ', Icon: Receipt, color: '#8b5cf6', words: ['ค่าไฟ', 'ค่าน้ำ', 'เน็ต', 'อินเทอร์เน็ต', 'โทรศัพท์', 'ค่าโทร', 'netflix', 'spotify', 'youtube', 'icloud', 'ค่าเช่า', 'ผ่อน', 'ประกัน', 'บัตรเครดิต', 'ภาษี', 'ค่าส่วนกลาง'] },
  { id: 'health', kind: 'out', label: 'สุขภาพ', Icon: HeartPulse, color: '#10b981', words: ['ยา', 'หมอ', 'คลินิก', 'โรงพยาบาล', 'ฟัน', 'ฟิตเนส', 'วิตามิน', 'นวด', 'ตรวจสุขภาพ'] },
  { id: 'fun', kind: 'out', label: 'บันเทิง/เที่ยว', Icon: Clapperboard, color: '#eab308', words: ['หนัง', 'เกม', 'เที่ยว', 'คอนเสิร์ต', 'โรงแรม', 'ที่พัก', 'ปาร์ตี้', 'หนังสือ', 'สตรีม'] },
  { id: 'family', kind: 'out', label: 'ครอบครัว/บ้าน', Icon: Home, color: '#e0527e', words: ['พ่อ', 'แม่', 'ลูก', 'บ้าน', 'ของขวัญ', 'ทำบุญ', 'ใส่ซอง', 'งานแต่ง', 'งานบวช', 'ซ่อม', 'แมว', 'หมา'] },
  { id: 'work', kind: 'out', label: 'งานครู/สื่อการสอน', Icon: GraduationCap, color: '#2f6fe0', words: ['สื่อ', 'กระดาษ', 'ปริ้น', 'พิมพ์', 'หมึก', 'เครื่องเขียน', 'ปากกา', 'ห้องเรียน', 'นักเรียน', 'อบรม', 'คอร์ส'] },
  { id: 'other', kind: 'out', label: 'อื่นๆ', Icon: Ellipsis, color: '#64748b', words: [] },
  { id: 'salary', kind: 'in', label: 'เงินเดือน', Icon: Banknote, color: '#16a34a', words: ['เงินเดือน', 'salary'] },
  { id: 'extra', kind: 'in', label: 'รายได้เสริม', Icon: Sparkles, color: '#0891b2', words: ['ขาย', 'ใบงาน', 'ค่าสอน', 'ติว', 'ฟรีแลนซ์', 'โบนัส', 'ค่าตอบแทน', 'เบิก'] },
  { id: 'in_other', kind: 'in', label: 'รายรับอื่นๆ', Icon: PiggyBank, color: '#65a30d', words: ['ดอกเบี้ย', 'คืนเงิน', 'ได้เงิน', 'ถูกหวย', 'ปันผล'] },
];

const FALLBACK: Record<MoneyKind, string> = { out: 'other', in: 'in_other' };
/** ข้อความที่ขึ้นต้นด้วยคำเหล่านี้นับเป็นรายรับ แม้ไม่ได้พิมพ์ + นำหน้า (เช่น "ร้านขายยา" ยังเป็นรายจ่าย) */
const INCOME_HINTS = ['เงินเดือน', 'salary', 'ขาย', 'ค่าสอน', 'โบนัส', 'ได้เงิน', 'คืนเงิน', 'ดอกเบี้ย', 'ปันผล', 'ถูกหวย'];

export const catOf = (id: string): MoneyCat => MONEY_CATS.find((c) => c.id === id) ?? MONEY_CATS.find((c) => c.id === 'other')!;
export const catsFor = (kind: MoneyKind) => MONEY_CATS.filter((c) => c.kind === kind);
/** พื้นสีอ่อนของหมวด ใช้ได้ทั้งโหมดสว่างและมืด */
export const catBg = (c: MoneyCat) => `color-mix(in srgb, ${c.color} 16%, transparent)`;

/** เลือกหมวดที่มีคำตรงยาวที่สุด เช่น "ค่าน้ำ" ชนะ "น้ำ" */
export function guessCategory(text: string, kind: MoneyKind): string {
  const t = text.toLowerCase();
  let best = FALLBACK[kind];
  let len = 0;
  for (const c of catsFor(kind)) {
    for (const w of c.words) {
      if (w.length > len && t.includes(w)) {
        best = c.id;
        len = w.length;
      }
    }
  }
  return best;
}

/**
 * แยกข้อความสั้นๆ เช่น "ข้าวมันไก่ 50" หรือ "+เงินเดือน 25000" เป็นรายการ
 * ขึ้นต้นด้วย + หมายถึงรายรับ
 */
export function parseQuick(input: string): { kind: MoneyKind; amount: number; note: string; category: string } | null {
  let s = input.trim();
  if (!s) return null;
  let kind: MoneyKind = 'out';
  if (s.startsWith('+')) {
    kind = 'in';
    s = s.slice(1).trim();
  }
  // ใช้ตัวเลขชุดสุดท้ายเป็นจำนวนเงิน เพราะรายละเอียดอาจมีตัวเลขด้วย เช่น "ข้าว 2 จาน 120"
  const m = [...s.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(?:บาท|฿|บ\.?)?/g)].at(-1);
  if (!m) return null;
  const amount = Number(m[1].replace(/,/g, ''));
  if (!(amount > 0)) return null;
  const note = (s.slice(0, m.index) + ' ' + s.slice(m.index! + m[0].length)).replace(/\s+/g, ' ').trim();
  if (kind === 'out' && INCOME_HINTS.some((w) => note.toLowerCase().startsWith(w))) kind = 'in';
  return { kind, amount, note, category: guessCategory(note, kind) };
}

const nf = new Intl.NumberFormat('th-TH', { maximumFractionDigits: 2 });
export const baht = (n: number) => `฿${nf.format(Math.round(n * 100) / 100)}`;

export const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

/** วันที่ใช้บันทึกรายการใหม่: วันนี้ถ้าดูเดือนปัจจุบัน ไม่งั้นใช้วันที่ที่เลือกอยู่ */
export const entryDate = (viewDate: Date) => (monthKey(viewDate) === monthKey(new Date()) ? iso(new Date()) : iso(viewDate));
export const inMonth = (list: Expense[], d: Date) => {
  const k = monthKey(d);
  return list.filter((x) => x.date.startsWith(k));
};

export function totals(list: Expense[]) {
  let out = 0;
  let inc = 0;
  for (const x of list) {
    if (x.kind === 'in') inc += x.amount;
    else out += x.amount;
  }
  return { out, inc, net: inc - out };
}

export function byCategory(list: Expense[], kind: MoneyKind) {
  const m = new Map<string, number>();
  for (const x of list) if (x.kind === kind) m.set(x.category, (m.get(x.category) ?? 0) + x.amount);
  return [...m.entries()].map(([id, sum]) => ({ cat: catOf(id), sum })).sort((a, b) => b.sum - a.sum);
}
