export const TH_DAYS_SHORT = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
export const TH_DAYS_FULL = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
export const TH_MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
export const TH_MONTHS_FULL = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];
/** ลำดับวันในสัปดาห์แบบเริ่มจันทร์ (ค่า getDay) */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

const pad = (n: number) => String(n).padStart(2, '0');

export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (d: Date, n: number) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + n);
  return x;
};
export const startOfWeek = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));
export const daysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
export const beYear = (y: number) => y + 543;

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
};
export const fromMin = (min: number) => {
  const m = Math.max(0, Math.min(23 * 60 + 59, Math.round(min)));
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
};
export const nowMin = () => {
  const n = new Date();
  return n.getHours() * 60 + n.getMinutes();
};

export const fmtShort = (d: Date) => `${d.getDate()} ${TH_MONTHS_SHORT[d.getMonth()]}`;
export const fmtLong = (d: Date) =>
  `${TH_DAYS_FULL[d.getDay()]}ที่ ${d.getDate()} ${TH_MONTHS_FULL[d.getMonth()]} ${beYear(d.getFullYear())}`;
export const fmtDur = (min: number) => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (h && m) return `${h} ชม. ${m} นาที`;
  if (h) return `${h} ชม.`;
  return `${m} นาที`;
};

const dayDiff = (a: Date, b: Date) => Math.round((new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime() - new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime()) / 86400000);

/** ป้ายบอกตำแหน่งของวันเทียบกับวันนี้จริง */
export function relDay(d: Date, now = new Date()): { text: string; current: boolean } {
  const n = dayDiff(d, now);
  if (n === 0) return { text: 'วันนี้', current: true };
  if (n === -1) return { text: 'เมื่อวาน', current: false };
  if (n === 1) return { text: 'พรุ่งนี้', current: false };
  if (n === 2) return { text: 'มะรืนนี้', current: false };
  return { text: n > 0 ? `อีก ${n} วัน` : `${-n} วันที่แล้ว`, current: false };
}

export function relWeek(d: Date, now = new Date()): { text: string; current: boolean } {
  const n = Math.round(dayDiff(startOfWeek(d), startOfWeek(now)) / 7);
  if (n === 0) return { text: 'สัปดาห์นี้', current: true };
  if (n === -1) return { text: 'สัปดาห์ที่แล้ว', current: false };
  if (n === 1) return { text: 'สัปดาห์หน้า', current: false };
  return { text: n > 0 ? `อีก ${n} สัปดาห์` : `${-n} สัปดาห์ที่แล้ว`, current: false };
}

export function relMonth(d: Date, now = new Date()): { text: string; current: boolean } {
  const n = (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth();
  if (n === 0) return { text: 'เดือนนี้', current: true };
  if (n === -1) return { text: 'เดือนที่แล้ว', current: false };
  if (n === 1) return { text: 'เดือนหน้า', current: false };
  return { text: n > 0 ? `อีก ${n} เดือน` : `${-n} เดือนที่แล้ว`, current: false };
}

export function relYear(d: Date, now = new Date()): { text: string; current: boolean } {
  const n = d.getFullYear() - now.getFullYear();
  if (n === 0) return { text: 'ปีนี้', current: true };
  if (n === -1) return { text: 'ปีที่แล้ว', current: false };
  if (n === 1) return { text: 'ปีหน้า', current: false };
  return { text: n > 0 ? `อีก ${n} ปี` : `${-n} ปีที่แล้ว`, current: false };
}
