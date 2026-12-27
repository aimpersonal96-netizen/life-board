import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Check, Flame, Plus, Trophy } from 'lucide-react';
import type { Habit } from '../types';
import { AREAS } from '../data/mockData';
import { uid, useApp } from '../state/store';
import { addDays, fmtShort, iso, startOfWeek, TH_DAYS_SHORT } from '../lib/dates';
import { bestStreak, dayRate, habitKey, habitsOn, isDone, isScheduled, rate30, streak } from '../lib/habits';
import { Button, FadeUp, Mascot, Ring, cn } from '../components/ui';

const SUGGESTIONS: Omit<Habit, 'id'>[] = [
  { title: 'ดื่มน้ำ 8 แก้ว', emoji: '💧', area: 'health' },
  { title: 'ออกกำลังกาย 30 นาที', emoji: '🏃', area: 'health', days: [1, 3, 5, 6] },
  { title: 'อ่านหนังสือ 20 นาที', emoji: '📖', area: 'growth' },
  { title: 'จดรายจ่ายทุกวัน', emoji: '💰', area: 'money' },
  { title: 'นอนก่อน 4 ทุ่ม', emoji: '😴', area: 'rest' },
  { title: 'ไม่เล่นมือถือก่อนนอน', emoji: '📵', area: 'rest' },
];

/** ปุ่มติ๊กนิสัย ใช้ร่วมกับหน้า "วันนี้" */
export function HabitCheck({ habit, date, size = 34 }: { habit: Habit; date: string; size?: number }) {
  const { data, dispatch, toast } = useApp();
  const done = isDone(data, habit, date);
  const future = date > iso(new Date());
  const a = AREAS[habit.area];
  return (
    <motion.button
      whileTap={{ scale: 0.85 }}
      disabled={future}
      aria-label={`${habit.title} ${done ? 'ทำแล้ว' : 'ยังไม่ได้ทำ'}`}
      aria-pressed={done}
      onClick={() => {
        dispatch({ type: 'toggleHabit', key: habitKey(habit.id, date) });
        if (!done && date === iso(new Date())) {
          const s = streak({ ...data, habitLog: { ...data.habitLog, [habitKey(habit.id, date)]: true } }, habit);
          toast(s > 1 ? `${habit.emoji} ${habit.title} · ต่อเนื่อง ${s} วัน` : `${habit.emoji} ${habit.title} เรียบร้อย`);
        }
      }}
      className={cn('grid place-items-center rounded-full border-2 transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-30 shrink-0', done ? 'text-white' : 'bg-surface hover:brightness-95')}
      style={{ width: size, height: size, background: done ? a.dot : undefined, borderColor: done ? a.dot : 'var(--line)' }}
    >
      {done && <Check size={size * 0.5} strokeWidth={3.5} />}
    </motion.button>
  );
}

export function HabitsView() {
  const { data, date, dispatch, toast, openHabit } = useApp();
  const todayISO = iso(new Date());
  const weekStart = startOfWeek(date);
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const todays = habitsOn(data.habits, todayISO);
  const doneToday = todays.filter((h) => isDone(data, h, todayISO)).length;
  const pct = todays.length ? doneToday / todays.length : 0;

  const heat = useMemo(() => {
    const end = startOfWeek(new Date());
    return Array.from({ length: 15 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(end, (w - 14) * 7 + d)));
  }, []);

  const pose = data.habits.length === 0 ? 'note' : todays.length && doneToday === todays.length ? 'star' : doneToday > 0 ? 'clap' : 'wai';
  const unused = SUGGESTIONS.filter((s) => !data.habits.some((h) => h.title === s.title));

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_330px] items-start">
      <div className="space-y-5 min-w-0">
        <FadeUp i={0}>
          <div className="rounded-[20px] p-4 lg:p-5 flex items-center gap-4" style={{ background: 'var(--hero)' }}>
            <Mascot size={84} pose={pose} />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">
                {data.habits.length === 0 ? 'เริ่มสร้างนิสัยดีๆ กัน' : todays.length === 0 ? 'วันนี้ไม่มีนิสัยที่ต้องทำ' : doneToday === todays.length ? 'วันนี้ทำครบทุกนิสัยแล้ว เก่งมาก' : `วันนี้เหลืออีก ${todays.length - doneToday} นิสัย`}
              </div>
              <div className="text-[13px] text-ink/75 mt-0.5">ทำทีละนิดทุกวัน ดีกว่าทำเยอะแล้วหยุด · ติ๊กย้อนหลังได้ในตารางสัปดาห์</div>
            </div>
            {todays.length > 0 && (
              <Ring value={pct} size={74} stroke={8}>
                <div>
                  <div className="text-[15px] font-bold tabular-nums">{doneToday}/{todays.length}</div>
                  <div className="text-[9px] text-muted">วันนี้</div>
                </div>
              </Ring>
            )}
          </div>
        </FadeUp>

        <FadeUp i={1}>
          <div className="card p-3 lg:p-4">
            <div className="flex items-center justify-between px-1 mb-2">
              <div className="text-sm font-bold">นิสัยของฉัน</div>
              <Button variant="light" className="!py-1.5 !px-3" onClick={() => openHabit({})}><Plus size={14} />เพิ่ม</Button>
            </div>
            {data.habits.length > 0 && (
              <div className="grid grid-cols-7 gap-1 sm:ml-[42%] mb-1 px-1">
                {week.map((d) => (
                  <div key={iso(d)} className={cn('text-center text-[10.5px] leading-tight', iso(d) === todayISO ? 'text-orange font-bold' : 'text-muted')}>
                    {TH_DAYS_SHORT[d.getDay()]}<br /><span className="tabular-nums">{d.getDate()}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="space-y-1.5">
              {data.habits.map((h) => {
                const s = streak(data, h);
                return (
                  <div key={h.id} className="rounded-xl bg-inset px-2.5 py-2 sm:flex sm:items-center">
                    <button onClick={() => openHabit(h)} className="flex items-center gap-2.5 min-w-0 sm:w-[42%] text-left cursor-pointer mb-1.5 sm:mb-0">
                      <span className="text-[22px] leading-none">{h.emoji}</span>
                      <span className="min-w-0">
                        <span className="block text-[13.5px] font-semibold truncate">{h.title}</span>
                        <span className="flex items-center gap-1 text-[11px] text-muted">
                          {s > 0 ? <><Flame size={12} className="text-orange" />ต่อเนื่อง {s} วัน</> : 'เริ่มนับวันนี้'}
                          {h.days?.length ? ` · ${h.days.length} วัน/สัปดาห์` : ''}
                        </span>
                      </span>
                    </button>
                    <div className="grid grid-cols-7 gap-1 flex-1">
                      {week.map((d) => (
                        <div key={iso(d)} className="grid place-items-center">
                          {isScheduled(h, d) ? <HabitCheck habit={h} date={iso(d)} size={30} /> : <span className="text-muted text-xs">–</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            {unused.length > 0 && (
              <div className="mt-3 px-1">
                <div className="text-[11.5px] text-muted mb-1.5">{data.habits.length ? 'ไอเดียเพิ่มเติม' : 'แตะเพื่อเพิ่มนิสัยยอดนิยม'}</div>
                <div className="flex flex-wrap gap-1.5">
                  {unused.map((s) => (
                    <button
                      key={s.title}
                      onClick={() => { dispatch({ type: 'upsertHabit', h: { ...s, id: uid('h'), created: todayISO } }); toast(`เพิ่ม “${s.title}” แล้ว`); }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-line px-3 py-1.5 text-[12px] font-medium cursor-pointer hover:bg-track active:scale-95 transition"
                    >
                      <span>{s.emoji}</span>{s.title}<Plus size={12} className="text-muted" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </FadeUp>
      </div>

      <div className="space-y-5">
        <FadeUp i={2}>
          <div className="card p-4">
            <div className="text-sm font-bold mb-1">ความสม่ำเสมอ 15 สัปดาห์</div>
            <div className="text-[11px] text-muted mb-3">สีเข้มขึ้นเมื่อทำครบมากขึ้น · ช่องเส้นประคือวันที่ยังไม่มีนิสัยให้ทำ</div>
            <div className="flex gap-[3px]">
              <div className="grid grid-rows-7 gap-[3px] mr-1 text-[9px] text-muted">
                {[1, 2, 3, 4, 5, 6, 0].map((d) => <span key={d} className="h-[15px] leading-[15px]">{d % 2 ? TH_DAYS_SHORT[d] : ''}</span>)}
              </div>
              {heat.map((col, w) => (
                <div key={w} className="grid grid-rows-7 gap-[3px] flex-1">
                  {col.map((d) => {
                    const k = iso(d);
                    const future = k > todayISO;
                    const r = future ? null : dayRate(data, k);
                    return (
                      <span
                        key={k} title={`${fmtShort(d)}${r === null ? '' : ` · ${Math.round(r * 100)}%`}`}
                        className={cn('h-[15px] rounded-[4px]', r === null && !future && 'border border-dashed border-line', k === todayISO && 'ring-2 ring-orange/70')}
                        style={{
                          background: future ? 'var(--track)' : r === null ? 'transparent' : r === 0 ? 'var(--track)' : `color-mix(in srgb, var(--a-health-dot) ${25 + r * 75}%, transparent)`,
                          opacity: future ? 0.35 : 1,
                        }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </FadeUp>

        {data.habits.length > 0 && (
          <FadeUp i={3}>
            <div className="card p-4">
              <div className="flex items-center gap-1.5 text-sm font-bold mb-3"><Trophy size={15} />สถิติ 30 วัน</div>
              <div className="space-y-3">
                {data.habits.map((h) => {
                  const r = rate30(data, h);
                  return (
                    <div key={h.id}>
                      <div className="flex items-center justify-between text-[12.5px] mb-1">
                        <span className="truncate font-medium">{h.emoji} {h.title}</span>
                        <span className="text-muted tabular-nums shrink-0 ml-2">{Math.round(r * 100)}% · สูงสุด {bestStreak(data, h)} วัน</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-track overflow-hidden">
                        <motion.div className="h-full rounded-full" style={{ background: AREAS[h.area].dot }} initial={{ width: 0 }} animate={{ width: `${r * 100}%` }} transition={{ duration: 0.8 }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </FadeUp>
        )}
      </div>
    </div>
  );
}
