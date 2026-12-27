// ข้อมูลจำลองทั้งหมดอยู่ที่ไฟล์นี้ไฟล์เดียว
// (วันที่ทั้งหมดคำนวณจาก "วันนี้" เพื่อให้หน้าจอดูมีชีวิตเสมอ)
import type { AppData, AreaId, Expense, Goal, Habit, LifeEvent, Milestone, Semester, Task } from '../types';
import { addDays, iso } from '../lib/dates';

export const AREAS: Record<AreaId, { label: string; bg: string; dot: string }> = {
  work: { label: 'งานครู', bg: 'var(--a-work-bg)', dot: 'var(--a-work-dot)' },
  health: { label: 'สุขภาพ', bg: 'var(--a-health-bg)', dot: 'var(--a-health-dot)' },
  family: { label: 'ครอบครัว', bg: 'var(--a-family-bg)', dot: 'var(--a-family-dot)' },
  money: { label: 'การเงิน', bg: 'var(--a-money-bg)', dot: 'var(--a-money-dot)' },
  growth: { label: 'พัฒนาตัวเอง', bg: 'var(--a-growth-bg)', dot: 'var(--a-growth-dot)' },
  rest: { label: 'พักผ่อน', bg: 'var(--a-rest-bg)', dot: 'var(--a-rest-dot)' },
};
export const AREA_ORDER: AreaId[] = ['work', 'health', 'family', 'money', 'growth', 'rest'];

export const STATUS_META = {
  todo: { label: 'ต้องทำ', bg: 'var(--s-todo-bg)', dot: 'var(--s-todo-dot)' },
  doing: { label: 'กำลังทำ', bg: 'var(--s-doing-bg)', dot: 'var(--s-doing-dot)' },
  review: { label: 'รอส่ง / รอตรวจ', bg: 'var(--s-review-bg)', dot: 'var(--s-review-dot)' },
  done: { label: 'เสร็จแล้ว', bg: 'var(--s-done-bg)', dot: 'var(--s-done-dot)' },
} as const;

// ปฏิทินโรงเรียน (ตัวอย่าง) — แก้เป็นข้อมูลจริงได้ภายหลัง
export const SEMESTERS: Semester[] = [
  { name: 'ภาคเรียนที่ 1', from: [5, 15], to: [9, 30] },
  { name: 'ภาคเรียนที่ 2', from: [11, 1], to: [3, 31] },
];

export const MILESTONES: Milestone[] = [
  { id: 'ms1', month: 1, day: 16, title: 'วันครู', area: 'work' },
  { id: 'ms2', month: 4, day: 13, title: 'สงกรานต์', area: 'family' },
  { id: 'ms3', month: 5, day: 15, title: 'เปิดภาคเรียนที่ 1', area: 'work' },
  { id: 'ms4', month: 8, day: 12, title: 'วันแม่', area: 'family' },
  { id: 'ms5', month: 10, day: 31, title: 'ปิดภาคเรียนที่ 1', area: 'work' },
  { id: 'ms6', month: 11, day: 1, title: 'เปิดภาคเรียนที่ 2', area: 'work' },
  { id: 'ms7', month: 12, day: 5, title: 'วันพ่อ', area: 'family' },
  { id: 'ms8', month: 12, day: 31, title: 'สิ้นปี', area: 'rest' },
];

const ALL = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];

export function buildSample(today: Date = new Date()): AppData {
  let n = 0;
  const id = (p: string) => `${p}${++n}`;
  const at = (k: number) => iso(addDays(today, k));

  const rep = (title: string, area: AreaId, start: string, end: string, repeat: number[], note?: string): LifeEvent => ({
    id: id('e'), title, area, start, end, repeat, note,
  });
  const one = (title: string, area: AreaId, k: number, start: string, end: string, note?: string): LifeEvent => ({
    id: id('e'), title, area, start, end, date: at(k), note,
  });

  // ตารางสอนตัวอย่าง ป.6 (วันจันทร์=1 ... ศุกร์=5)
  const timetable: Record<number, [string, string, string][]> = {
    1: [['คณิตศาสตร์', '08:40', '09:30'], ['ภาษาไทย', '09:30', '10:20'], ['วิทยาศาสตร์', '10:40', '11:30'], ['ทักษะชีวิต', '13:00', '13:50']],
    2: [['ภาษาไทย', '08:40', '09:30'], ['คณิตศาสตร์', '09:30', '10:20'], ['ศิลปะ', '10:40', '11:30'], ['พลศึกษา', '13:00', '13:50']],
    3: [['คณิตศาสตร์', '08:40', '09:30'], ['วิทยาศาสตร์', '09:30', '10:20'], ['ภาษาไทย', '10:40', '11:30'], ['งานอาชีพ', '13:00', '13:50']],
    4: [['ภาษาไทย', '08:40', '09:30'], ['ทักษะชีวิต', '09:30', '10:20'], ['คณิตศาสตร์', '10:40', '11:30'], ['ดนตรี', '13:00', '13:50']],
    5: [['วิทยาศาสตร์', '08:40', '09:30'], ['ภาษาไทย', '09:30', '10:20'], ['คณิตศาสตร์', '10:40', '11:30'], ['กิจกรรมพัฒนาผู้เรียน', '13:00', '13:50']],
  };
  const teaching: LifeEvent[] = [];
  Object.entries(timetable).forEach(([day, list]) =>
    list.forEach(([t, s, e]) => teaching.push(rep(`สอน${t} ป.6`, 'work', s, e, [Number(day)]))),
  );

  const events: LifeEvent[] = [
    rep('ตื่นนอน · เตรียมตัว', 'health', '05:30', '06:15', ALL),
    rep('ออกกำลังกายเช้า', 'health', '06:15', '06:45', [1, 3, 5]),
    rep('เดินทางไปโรงเรียน', 'work', '07:30', '08:15', WEEKDAYS),
    rep('เข้าแถว · โฮมรูม', 'work', '08:20', '08:40', WEEKDAYS),
    ...teaching,
    rep('พักเที่ยง', 'rest', '11:30', '12:30', WEEKDAYS),
    rep('บันทึกผลนักเรียน', 'work', '14:00', '14:50', [1, 2, 4]),
    rep('ประชุมกลุ่มสาระ', 'work', '15:30', '16:30', [3]),
    rep('เดินทางกลับบ้าน', 'work', '16:30', '17:15', WEEKDAYS),
    rep('ตลาด · ทำงานบ้าน', 'family', '09:00', '11:00', [6]),
    rep('มื้อเที่ยงกับครอบครัว', 'family', '12:00', '13:30', [6, 0]),
    rep('วิ่ง / ปั่นจักรยาน', 'health', '16:00', '17:00', [6]),
    rep('เวลาครอบครัว', 'family', '18:30', '19:30', ALL),
    rep('เตรียมแผนสอนพรุ่งนี้', 'work', '19:30', '20:15', [0, 1, 2, 3, 4]),
    rep('เรียนคอร์สออนไลน์', 'growth', '20:30', '21:15', [2, 4]),
    rep('อ่านหนังสือ', 'growth', '20:30', '21:00', [1, 3]),
    rep('ทบทวนสัปดาห์ · วางแผนสัปดาห์หน้า', 'growth', '20:00', '20:30', [0]),
    rep('เข้านอน', 'health', '22:00', '22:30', ALL),
    // กิจกรรมครั้งเดียว
    one('โทรหาผู้ปกครองนักเรียน', 'work', 0, '14:30', '15:00', 'แจ้งความก้าวหน้าและนัดพบ'),
    one('ส่งแผน IEP ให้ผู้อำนวยการ', 'work', 1, '15:00', '16:00'),
    one('นัดหมอฟัน', 'health', 2, '10:00', '11:00'),
    one('จ่ายค่าไฟ · ค่าน้ำ', 'money', 4, '18:00', '18:30'),
    one('พาครอบครัวไปทานข้าวนอกบ้าน', 'family', 6, '17:00', '19:00'),
    one('ประชุมผู้ปกครอง', 'work', 9, '09:00', '11:00'),
    one('ซื้อของขวัญปีใหม่', 'family', 11, '10:00', '12:00'),
    one('ส่งคะแนนปลายภาค', 'work', 14, '13:00', '15:00'),
    one('เวิร์กช็อปทำสื่อด้วย AI', 'growth', -2, '13:00', '16:00'),
  ];

  const task = (title: string, area: AreaId, status: Task['status'], due?: number, steps?: number, stepsDone?: number): Task => ({
    id: id('t'), title, area, status, due: due === undefined ? undefined : at(due), steps, stepsDone,
  });

  const tasks: Task[] = [
    task('ทำสื่อสอนเรื่องเงินและการทอนเงิน', 'work', 'todo', 5, 6, 0),
    task('วางแผนงบประมาณต้นปี', 'money', 'todo', 10),
    task('จองตั๋วเดินทางกลับบ้าน', 'family', 'todo', 7),
    task('สมัครคอร์ส AI สำหรับครู', 'growth', 'todo'),
    task('เขียน IEP นักเรียน 3 คน', 'work', 'doing', 1, 3, 1),
    task('อ่านหนังสือ Atomic Habits', 'growth', 'doing', 12, 12, 7),
    task('จัดบอร์ดห้องเรียน ป.6', 'work', 'doing', 3, 4, 2),
    task('ส่งเอกสารเบิกค่าอบรม', 'money', 'review', 2),
    task('แผนการสอนสัปดาห์หน้า', 'work', 'review', 0, 5, 5),
    task('ตรวจใบงานคณิตศาสตร์', 'work', 'done', -1, 30, 30),
    task('ชำระเบี้ยประกัน', 'money', 'done', -3),
    task('นัดตรวจสุขภาพประจำปี', 'health', 'done', -2),
  ];

  const goals: Goal[] = [
    { id: id('g'), title: 'เรียนคอร์ส AI อย่างน้อย 3 คอร์ส', area: 'growth', progress: 40, target: 'ภายในสิ้นปี' },
    { id: id('g'), title: 'ออมเงิน 60,000 บาท', area: 'money', progress: 55, target: 'ภายในสิ้นปี' },
    { id: id('g'), title: 'ออกกำลังกายให้ได้ 150 ครั้ง', area: 'health', progress: 62, target: 'ภายในสิ้นปี' },
    { id: id('g'), title: 'ทำสื่อการสอนดิจิทัล 12 ชิ้น', area: 'work', progress: 33, target: 'ภายในสิ้นปี' },
    { id: id('g'), title: 'พาครอบครัวเที่ยวอย่างน้อย 4 ครั้ง', area: 'family', progress: 25, target: 'ภายในสิ้นปี' },
  ];

  const habits: Habit[] = [
    { id: id('h'), title: 'ดื่มน้ำ 8 แก้ว', emoji: '💧', area: 'health', created: at(-40) },
    { id: id('h'), title: 'ออกกำลังกาย 30 นาที', emoji: '🏃', area: 'health', days: [1, 3, 5, 6], created: at(-40) },
    { id: id('h'), title: 'อ่านหนังสือ 20 นาที', emoji: '📖', area: 'growth', created: at(-40) },
  ];
  const habitLog: Record<string, boolean> = {};
  for (let k = -40; k < 0; k++) {
    habits.forEach((h, i) => {
      if ((k * 7 + i * 3) % 5 !== 0) habitLog[`${h.id}|${at(k)}`] = true;
    });
  }

  const spend = (k: number, amount: number, category: string, note: string, kind: Expense['kind'] = 'out'): Expense => ({
    id: id('x'), date: at(k), kind, amount, category, note,
  });
  const expenses: Expense[] = [
    spend(-today.getDate() + 1, 28000, 'salary', 'เงินเดือน', 'in'),
    spend(-6, 850, 'bills', 'ค่าไฟ'),
    spend(-5, 599, 'bills', 'ค่าเน็ตบ้าน'),
    spend(-4, 1200, 'transport', 'เติมน้ำมัน'),
    spend(-3, 450, 'work', 'กระดาษทำสื่อการสอน'),
    spend(-2, 380, 'shopping', 'ของใช้ในบ้าน'),
    spend(-1, 65, 'food', 'ข้าวมันไก่'),
    spend(-1, 55, 'food', 'กาแฟ'),
    spend(0, 50, 'food', 'ก๋วยเตี๋ยว'),
  ].filter((x) => x.date.slice(0, 7) === iso(today).slice(0, 7));

  return {
    events,
    tasks,
    goals,
    done: {},
    settings: { name: 'คุณ', wake: '05:30', sleep: '22:30', budget: 15000 },
    expenses,
    habits,
    habitLog,
  };
}

/** ทางลัดเริ่มต้น: LINE เปิดแอป LINE, เว็บหลังบ้านใบงานรอให้ใส่ลิงก์ในตั้งค่า */
export const DEFAULT_SHORTCUTS: import('../types').Shortcut[] = [
  { id: 'sc-line', label: 'LINE', url: 'https://line.me/R/', kind: 'line' },
  { id: 'sc-worksheet', label: 'หลังบ้านใบงาน', url: '', kind: 'web' },
];
