import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { AreaId, MoneyKind } from '../types';
import { uid, useApp } from '../state/store';
import { iso, TH_DAYS_SHORT, WEEK_ORDER } from '../lib/dates';
import { catBg, catsFor, guessCategory } from '../lib/money';
import { AreaPicker, Button, Field, Modal, cn, inputCls } from './ui';

/* ================= Expense ================= */
export function ExpenseModal() {
  const { expenseDraft, closeExpense, dispatch, toast } = useApp();
  const open = !!expenseDraft;
  const editing = !!expenseDraft?.id;
  const [kind, setKind] = useState<MoneyKind>('out');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('food');
  const [catTouched, setCatTouched] = useState(false);
  const [date, setDate] = useState(iso(new Date()));
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!expenseDraft) return;
    const k = expenseDraft.kind ?? 'out';
    setKind(k);
    setAmount(expenseDraft.amount ? String(expenseDraft.amount) : '');
    setCategory(expenseDraft.category ?? catsFor(k)[0].id);
    setCatTouched(!!expenseDraft.category);
    setDate(expenseDraft.date ?? iso(new Date()));
    setNote(expenseDraft.note ?? '');
    setErr('');
  }, [expenseDraft]);

  const switchKind = (k: MoneyKind) => {
    if (k === kind) return;
    setKind(k);
    setCategory(guessCategory(note, k));
    setCatTouched(false);
  };
  const onNote = (v: string) => {
    setNote(v);
    if (!catTouched) setCategory(guessCategory(v, kind));
  };

  const save = () => {
    const n = Number(amount.replace(/,/g, ''));
    if (!(n > 0)) return setErr('กรุณาใส่จำนวนเงินที่มากกว่า 0');
    if (!date) return setErr('กรุณาเลือกวันที่');
    dispatch({ type: 'upsertExpense', x: { id: expenseDraft?.id ?? uid('x'), kind, amount: n, category, date, note: note.trim() || undefined } });
    toast(editing ? 'บันทึกการแก้ไขแล้ว' : kind === 'in' ? 'บันทึกรายรับแล้ว' : 'บันทึกรายจ่ายแล้ว');
    closeExpense();
  };
  const remove = () => {
    if (!expenseDraft?.id) return;
    dispatch({ type: 'deleteExpense', id: expenseDraft.id });
    toast('ลบรายการแล้ว');
    closeExpense();
  };

  return (
    <Modal
      open={open}
      onClose={closeExpense}
      title={editing ? 'แก้ไขรายการ' : 'เพิ่มรายการเงิน'}
      footer={
        <>
          {editing && <Button variant="danger" onClick={remove}><Trash2 size={15} />ลบ</Button>}
          <div className="hidden sm:block flex-1" />
          <Button variant="light" className="flex-1 sm:flex-none" onClick={closeExpense}>ยกเลิก</Button>
          <Button className="flex-1 sm:flex-none" onClick={save}>บันทึก</Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-inset p-1 mb-3.5">
        {([['out', 'รายจ่าย'], ['in', 'รายรับ']] as const).map(([v, l]) => (
          <button
            key={v} type="button" onClick={() => switchKind(v)} aria-pressed={kind === v}
            className={cn('rounded-lg py-2 text-sm font-semibold cursor-pointer transition active:scale-95', kind === v ? (v === 'out' ? 'bg-orange text-on-orange shadow-sm' : 'bg-[#16a34a] text-white shadow-sm') : 'text-ink hover:bg-track')}
          >
            {l}
          </button>
        ))}
      </div>
      <Field label="จำนวนเงิน (บาท)">
        <input
          autoFocus inputMode="decimal" className={inputCls + ' !text-2xl !font-bold !h-14 tabular-nums'} value={amount} placeholder="0"
          onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))} onKeyDown={(e) => e.key === 'Enter' && save()}
        />
      </Field>
      <Field label="รายละเอียด (ไม่บังคับ)">
        <input className={inputCls} value={note} onChange={(e) => onNote(e.target.value)} placeholder={kind === 'out' ? 'เช่น ข้าวมันไก่, ค่าไฟ' : 'เช่น เงินเดือน, ขายใบงาน'} onKeyDown={(e) => e.key === 'Enter' && save()} />
      </Field>
      <Field group label="หมวด">
        <div className="flex flex-wrap gap-2">
          {catsFor(kind).map((c) => {
            const on = c.id === category;
            return (
              <button
                key={c.id} type="button" aria-pressed={on}
                onClick={() => { setCategory(c.id); setCatTouched(true); }}
                className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-ink border-2 transition cursor-pointer active:scale-95', on ? 'shadow-sm' : 'border-transparent opacity-70 hover:opacity-100')}
                style={{ background: catBg(c), borderColor: on ? c.color : 'transparent' }}
              >
                <c.Icon size={13} style={{ color: c.color }} strokeWidth={2.4} />
                {c.label}
              </button>
            );
          })}
        </div>
      </Field>
      <Field label="วันที่"><input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      {err && <p role="alert" className="text-sm font-medium text-danger">{err}</p>}
    </Modal>
  );
}

/* ================= Habit ================= */
const EMOJIS = ['💧', '🏃', '📖', '🧘', '😴', '🥗', '💊', '🦷', '🧹', '✍️', '🙏', '📵', '💰', '🎸', '🌱', '⭐'];

export function HabitModal() {
  const { habitDraft, closeHabit, dispatch, toast } = useApp();
  const open = !!habitDraft;
  const editing = !!habitDraft?.id;
  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const [area, setArea] = useState<AreaId>('health');
  const [days, setDays] = useState<number[]>([]);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!habitDraft) return;
    setTitle(habitDraft.title ?? '');
    setEmoji(habitDraft.emoji ?? EMOJIS[0]);
    setArea(habitDraft.area ?? 'health');
    setDays(habitDraft.days ?? []);
    setErr('');
  }, [habitDraft]);

  const save = () => {
    if (!title.trim()) return setErr('กรุณาตั้งชื่อนิสัย');
    const all = days.length === 0 || days.length === 7;
    dispatch({
      type: 'upsertHabit',
      h: { id: habitDraft?.id ?? uid('h'), title: title.trim(), emoji, area, days: all ? undefined : [...days].sort(), created: habitDraft?.created ?? iso(new Date()) },
    });
    toast(editing ? 'บันทึกการแก้ไขแล้ว' : 'เพิ่มนิสัยแล้ว');
    closeHabit();
  };
  const remove = () => {
    if (!habitDraft?.id) return;
    if (!window.confirm(`ลบนิสัย “${habitDraft.title}” และประวัติทั้งหมดของนิสัยนี้?`)) return;
    dispatch({ type: 'deleteHabit', id: habitDraft.id });
    toast('ลบนิสัยแล้ว');
    closeHabit();
  };
  const everyDay = days.length === 0;

  return (
    <Modal
      open={open}
      onClose={closeHabit}
      title={editing ? 'แก้ไขนิสัย' : 'เพิ่มนิสัยใหม่'}
      footer={
        <>
          {editing && <Button variant="danger" onClick={remove}><Trash2 size={15} />ลบ</Button>}
          <div className="hidden sm:block flex-1" />
          <Button variant="light" className="flex-1 sm:flex-none" onClick={closeHabit}>ยกเลิก</Button>
          <Button className="flex-1 sm:flex-none" onClick={save}>บันทึก</Button>
        </>
      }
    >
      <Field label="ชื่อนิสัย">
        <input autoFocus className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="เช่น ดื่มน้ำ 8 แก้ว" onKeyDown={(e) => e.key === 'Enter' && save()} />
      </Field>
      <Field group label="ไอคอน">
        <div className="grid grid-cols-8 gap-1.5">
          {EMOJIS.map((e) => (
            <button
              key={e} type="button" aria-pressed={emoji === e} onClick={() => setEmoji(e)}
              className={cn('aspect-square rounded-xl text-xl grid place-items-center cursor-pointer transition active:scale-90', emoji === e ? 'bg-orange-tint ring-2 ring-orange' : 'bg-inset hover:bg-track')}
            >
              {e}
            </button>
          ))}
        </div>
      </Field>
      <Field group label="หมวดชีวิต"><AreaPicker value={area} onChange={setArea} /></Field>
      <Field group label="ทำวันไหนบ้าง">
        <div className="flex gap-1.5">
          <button
            type="button" onClick={() => setDays([])}
            className={cn('px-3 rounded-lg py-2 text-xs font-semibold cursor-pointer transition active:scale-95', everyDay ? 'bg-orange text-on-orange' : 'bg-inset text-ink')}
          >
            ทุกวัน
          </button>
          {WEEK_ORDER.map((d) => {
            const on = !everyDay && days.includes(d);
            return (
              <button
                key={d} type="button"
                onClick={() => setDays((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]))}
                className={cn('flex-1 rounded-lg py-2 text-xs font-semibold cursor-pointer transition active:scale-95', on ? 'bg-orange text-on-orange' : 'bg-inset text-ink')}
              >
                {TH_DAYS_SHORT[d]}
              </button>
            );
          })}
        </div>
      </Field>
      {err && <p role="alert" className="text-sm font-medium text-danger">{err}</p>}
    </Modal>
  );
}
