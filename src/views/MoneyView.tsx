import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Pencil, Plus, Target, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import type { Expense } from '../types';
import { uid, useApp } from '../state/store';
import { daysInMonth, fmtShort, iso, parse, TH_DAYS_FULL, TH_MONTHS_FULL } from '../lib/dates';
import { baht, byCategory, catBg, catOf, entryDate, inMonth, monthKey, parseQuick, totals } from '../lib/money';
import { Button, FadeUp, Mascot, Ring, cn, inputCls } from '../components/ui';

export function MoneyView() {
  const { data, date, dispatch, toast, openExpense } = useApp();
  const month = useMemo(() => inMonth(data.expenses, date), [data.expenses, date]);
  const t = totals(month);
  const cats = byCategory(month, 'out');
  const budget = data.settings.budget ?? 0;
  const now = new Date();
  const isCurrent = monthKey(date) === monthKey(now);
  const dim = daysInMonth(date.getFullYear(), date.getMonth());
  const daysLeft = isCurrent ? dim - now.getDate() + 1 : 0;
  const remain = budget - t.out;
  const perDay = daysLeft > 0 ? Math.floor(remain / daysLeft) : 0;
  const used = budget ? t.out / budget : 0;

  const [quick, setQuick] = useState('');
  const parsed = parseQuick(quick);
  const [editBudget, setEditBudget] = useState(false);
  const [budgetText, setBudgetText] = useState('');

  const add = (x: Omit<Expense, 'id' | 'date'>) => {
    dispatch({ type: 'upsertExpense', x: { ...x, id: uid('x'), date: entryDate(date) } });
    toast(`${x.kind === 'in' ? 'รายรับ' : 'จ่าย'} ${baht(x.amount)}${x.note ? ` · ${x.note}` : ''}`);
  };
  const submitQuick = () => {
    if (!parsed) return toast('พิมพ์รายละเอียดตามด้วยจำนวนเงิน เช่น ข้าวมันไก่ 50');
    add({ kind: parsed.kind, amount: parsed.amount, category: parsed.category, note: parsed.note || undefined });
    setQuick('');
  };
  const saveBudget = () => {
    const n = Number(budgetText.replace(/,/g, ''));
    dispatch({ type: 'settings', s: { budget: n > 0 ? n : undefined } });
    setEditBudget(false);
    toast(n > 0 ? `ตั้งงบเดือนละ ${baht(n)} แล้ว` : 'ยกเลิกงบรายเดือนแล้ว');
  };

  /** รายการที่บันทึกบ่อย แตะครั้งเดียวเพื่อบันทึกซ้ำ */
  const recent = useMemo(() => {
    const seen = new Set<string>();
    const out: Expense[] = [];
    for (const x of [...data.expenses].sort((a, b) => (a.date < b.date ? 1 : -1))) {
      if (!x.note) continue;
      const k = `${x.kind}|${x.note}|${x.amount}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(x);
      if (out.length >= 6) break;
    }
    return out;
  }, [data.expenses]);

  const daily = useMemo(() => {
    const arr = Array.from({ length: dim }, () => 0);
    for (const x of month) if (x.kind === 'out') arr[Number(x.date.slice(8, 10)) - 1] += x.amount;
    return arr;
  }, [month, dim]);
  const maxDay = Math.max(1, ...daily);

  const groups = useMemo(() => {
    const m = new Map<string, Expense[]>();
    for (const x of month) m.set(x.date, [...(m.get(x.date) ?? []), x]);
    return [...m.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [month]);

  const pose = month.length === 0 ? 'note' : budget && t.out > budget ? 'tired' : budget && used > 0.85 ? 'watch' : 'clap';

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_330px] items-start">
      <div className="space-y-5 min-w-0">
        <FadeUp i={0}>
          <div className="rounded-[20px] p-4 lg:p-5" style={{ background: 'var(--hero)' }}>
            <div className="flex items-center gap-4">
              <Mascot size={84} pose={pose} />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold text-ink/75">ใช้ไปเดือน{TH_MONTHS_FULL[date.getMonth()]}</div>
                <div className="text-[30px] lg:text-[36px] font-bold leading-tight tabular-nums">{baht(t.out)}</div>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px]">
                  <span className="inline-flex items-center gap-1 text-ok font-semibold"><TrendingUp size={14} />รับ {baht(t.inc)}</span>
                  <span className={cn('inline-flex items-center gap-1 font-semibold', t.net < 0 ? 'text-danger' : 'text-ink/80')}>
                    <Wallet size={14} />คงเหลือ {t.net < 0 ? '-' : ''}{baht(Math.abs(t.net))}
                  </span>
                </div>
              </div>
              {budget > 0 && (
                <Ring value={used} size={74} stroke={8} color={t.out > budget ? 'var(--danger)' : 'var(--orange)'}>
                  <div>
                    <div className="text-[15px] font-bold tabular-nums">{Math.round(used * 100)}%</div>
                    <div className="text-[9px] text-muted">ของงบ</div>
                  </div>
                </Ring>
              )}
            </div>

            <div className="mt-4 rounded-2xl bg-surface/80 px-3.5 py-3">
              {editBudget ? (
                <div className="flex items-center gap-2">
                  <input
                    autoFocus inputMode="decimal" aria-label="งบต่อเดือน" placeholder="งบต่อเดือน เช่น 15000" className={inputCls}
                    value={budgetText} onChange={(e) => setBudgetText(e.target.value.replace(/[^\d.,]/g, ''))} onKeyDown={(e) => e.key === 'Enter' && saveBudget()}
                  />
                  <Button onClick={saveBudget} className="shrink-0"><Check size={15} />บันทึก</Button>
                </div>
              ) : budget > 0 ? (
                <div className="flex items-center gap-3">
                  <Target size={18} className="text-orange shrink-0" />
                  <div className="min-w-0 flex-1 text-[13px] leading-snug">
                    <div className="font-semibold">
                      {remain >= 0 ? `เหลืองบ ${baht(remain)}` : `ใช้เกินงบ ${baht(-remain)}`} <span className="text-muted font-normal">จาก {baht(budget)}</span>
                    </div>
                    {isCurrent && remain > 0 && <div className="text-muted">ใช้ได้อีกวันละประมาณ {baht(perDay)} ({daysLeft} วันที่เหลือ)</div>}
                  </div>
                  <button aria-label="แก้งบรายเดือน" onClick={() => { setBudgetText(String(budget)); setEditBudget(true); }} className="size-9 grid place-items-center rounded-full hover:bg-track cursor-pointer shrink-0"><Pencil size={15} /></button>
                </div>
              ) : (
                <button onClick={() => { setBudgetText(''); setEditBudget(true); }} className="w-full flex items-center gap-2 text-[13px] font-semibold cursor-pointer">
                  <Target size={17} className="text-orange" /> ตั้งงบใช้จ่ายรายเดือน <span className="text-muted font-normal">เพื่อดูว่าเหลือใช้ได้วันละเท่าไร</span>
                </button>
              )}
            </div>
          </div>
        </FadeUp>

        <FadeUp i={1}>
          <div className="card p-4">
            <div className="text-sm font-bold mb-2">จดเร็ว</div>
            <div className="flex gap-2">
              <input
                className={inputCls} value={quick} onChange={(e) => setQuick(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submitQuick()}
                placeholder="เช่น ข้าวมันไก่ 50  หรือ  +เงินเดือน 25000" aria-label="จดรายการแบบเร็ว" enterKeyHint="done"
              />
              <Button onClick={submitQuick} disabled={!parsed} className="shrink-0" aria-label="บันทึก"><Plus size={16} /><span className="hidden sm:inline">บันทึก</span></Button>
            </div>
            <div className="min-h-[30px] mt-2 flex items-center gap-2 text-[12px]">
              {parsed ? (
                <>
                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold" style={{ background: catBg(catOf(parsed.category)) }}>
                    {(() => { const c = catOf(parsed.category); return <><c.Icon size={12} style={{ color: c.color }} />{c.label}</>; })()}
                  </span>
                  <span className={cn('font-bold tabular-nums', parsed.kind === 'in' ? 'text-ok' : '')}>{parsed.kind === 'in' ? '+' : '-'}{baht(parsed.amount)}</span>
                  <span className="text-muted truncate">{parsed.note}</span>
                  <button onClick={() => { openExpense({ ...parsed, note: parsed.note || undefined, date: entryDate(date) }); setQuick(''); }} className="ml-auto shrink-0 text-accent font-semibold cursor-pointer hover:underline">แก้หมวด</button>
                </>
              ) : (
                <span className="text-muted">ขึ้นต้นด้วย + ถ้าเป็นรายรับ · แอพจะเดาหมวดให้จากคำที่พิมพ์</span>
              )}
            </div>
            {recent.length > 0 && (
              <div className="mt-2 flex gap-1.5 overflow-x-auto no-scrollbar">
                {recent.map((x) => {
                  const c = catOf(x.category);
                  return (
                    <button
                      key={x.id} onClick={() => add({ kind: x.kind, amount: x.amount, category: x.category, note: x.note })}
                      className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-line bg-inset px-3 py-1.5 text-[12px] font-medium cursor-pointer hover:bg-track active:scale-95 transition"
                    >
                      <c.Icon size={12} style={{ color: c.color }} />{x.note} <span className="text-muted tabular-nums">{baht(x.amount)}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </FadeUp>

        <FadeUp i={2}>
          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm font-bold">ใช้จ่ายรายวัน</div>
              <div className="text-[11px] text-muted">เฉลี่ย {baht(Math.round(t.out / (isCurrent ? now.getDate() : dim)))} ต่อวัน</div>
            </div>
            <div className="flex items-end gap-[3px] h-28">
              {daily.map((v, i) => {
                const today = isCurrent && i + 1 === now.getDate();
                return (
                  <div key={i} className="flex-1 h-full flex flex-col justify-end items-center gap-1" title={`${i + 1} · ${baht(v)}`}>
                    <motion.div
                      className={cn('w-full rounded-t-[4px] min-h-[3px]', today ? 'bg-orange' : v ? 'bg-brand-2/70' : 'bg-track')}
                      initial={{ height: 0 }} animate={{ height: `${(v / maxDay) * 100}%` }} transition={{ duration: 0.7, delay: i * 0.01 }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between mt-1 text-[10px] text-muted tabular-nums">
              <span>1</span><span>{Math.ceil(dim / 2)}</span><span>{dim}</span>
            </div>
          </div>
        </FadeUp>

        <FadeUp i={3}>
          <div className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-bold">รายการเดือนนี้</div>
              <span className="text-[11px] text-muted">{month.length} รายการ</span>
            </div>
            {groups.length === 0 && (
              <div className="py-6 text-center text-[13px] text-muted">ยังไม่มีรายการในเดือนนี้ ลองพิมพ์ในช่อง “จดเร็ว” ด้านบน</div>
            )}
            <div className="space-y-4">
              {groups.map(([d, list]) => {
                const day = parse(d);
                const dayOut = totals(list).out;
                return (
                  <div key={d}>
                    <div className="flex items-center justify-between text-[12px] text-muted font-semibold px-1 mb-1.5">
                      <span>{d === iso(now) ? 'วันนี้' : `${TH_DAYS_FULL[day.getDay()]} ${fmtShort(day)}`}</span>
                      {dayOut > 0 && <span className="tabular-nums">-{baht(dayOut)}</span>}
                    </div>
                    <div className="space-y-1.5">
                      {list.map((x) => {
                        const c = catOf(x.category);
                        return (
                          <button key={x.id} onClick={() => openExpense(x)} className="w-full flex items-center gap-3 rounded-xl bg-inset px-3 py-2.5 text-left cursor-pointer hover:bg-track transition">
                            <span className="grid place-items-center size-9 rounded-xl shrink-0" style={{ background: catBg(c) }}>
                              <c.Icon size={17} style={{ color: c.color }} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[13.5px] font-semibold truncate">{x.note || c.label}</span>
                              <span className="block text-[11px] text-muted">{c.label}</span>
                            </span>
                            <span className={cn('text-[14px] font-bold tabular-nums', x.kind === 'in' && 'text-ok')}>{x.kind === 'in' ? '+' : '-'}{baht(x.amount)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </FadeUp>
      </div>

      <div className="space-y-5">
        <FadeUp i={2}>
          <div className="card p-4">
            <div className="flex items-center gap-1.5 text-sm font-bold mb-3"><TrendingDown size={15} />ใช้ไปกับอะไร</div>
            {cats.length === 0 && <div className="text-[13px] text-muted py-2">ยังไม่มีรายจ่ายในเดือนนี้</div>}
            <div className="space-y-3">
              {cats.map(({ cat, sum }) => (
                <div key={cat.id}>
                  <div className="flex items-center justify-between text-[12.5px] mb-1">
                    <span className="flex items-center gap-2 font-medium">
                      <span className="grid place-items-center size-6 rounded-lg" style={{ background: catBg(cat) }}><cat.Icon size={13} style={{ color: cat.color }} /></span>
                      {cat.label}
                    </span>
                    <span className="tabular-nums"><b>{baht(sum)}</b> <span className="text-muted">{Math.round((sum / t.out) * 100)}%</span></span>
                  </div>
                  <div className="h-1.5 rounded-full bg-track overflow-hidden">
                    <motion.div className="h-full rounded-full" style={{ background: cat.color }} initial={{ width: 0 }} animate={{ width: `${(sum / cats[0].sum) * 100}%` }} transition={{ duration: 0.8 }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </FadeUp>
        <FadeUp i={3}>
          <Button variant="light" className="w-full" onClick={() => openExpense({ date: entryDate(date) })}><Plus size={15} />เพิ่มรายการแบบละเอียด</Button>
        </FadeUp>
      </div>
    </div>
  );
}
