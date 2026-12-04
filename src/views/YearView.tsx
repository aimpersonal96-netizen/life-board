import { motion } from 'framer-motion';
import { Minus, Plus, Target } from 'lucide-react';
import { AREAS, MILESTONES, SEMESTERS } from '../data/mockData';
import { useApp } from '../state/store';
import { daysInMonth, iso, TH_MONTHS_FULL } from '../lib/dates';
import { AreaChip, Button, FadeUp, cn } from '../components/ui';

const inRange = (m: number, d: number, from: [number, number], to: [number, number]) => {
  const v = m * 100 + d;
  const f = from[0] * 100 + from[1];
  const t = to[0] * 100 + to[1];
  return f <= t ? v >= f && v <= t : v >= f || v <= t;
};

export function YearView() {
  const { data, date, areaFilter, setDate, setView, dispatch, openGoal, toast } = useApp();
  const y = date.getFullYear();
  const todayISO = iso(new Date());
  const now = new Date();

  const countOn = (m: number, d: number) => {
    const dISO = iso(new Date(y, m, d));
    let n = 0;
    data.events.forEach((e) => e.date === dISO && !e.repeat?.length && (!areaFilter || e.area === areaFilter) && n++);
    data.tasks.forEach((t) => t.due === dISO && t.status !== 'done' && (!areaFilter || t.area === areaFilter) && n++);
    MILESTONES.forEach((x) => x.month === m + 1 && x.day === d && n++);
    return n;
  };

  const goals = data.goals.filter((g) => !areaFilter || g.area === areaFilter);
  const avg = goals.length ? Math.round(goals.reduce((s, g) => s + g.progress, 0) / goals.length) : 0;

  return (
    <div className="space-y-5">
      <FadeUp i={0}>
        <div className="card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="text-sm font-bold">ภาคเรียนและวันสำคัญ</div>
            <div className="flex gap-3 text-[12px]">
              {SEMESTERS.map((s, i) => (
                <span key={s.name} className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: i === 0 ? 'var(--sem1)' : 'var(--sem2)', border: '1px solid var(--line)' }} />{s.name}</span>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-12 gap-1">
            {Array.from({ length: 12 }).map((_, m) => {
              const sem = SEMESTERS.findIndex((s) => inRange(m + 1, 15, s.from, s.to));
              const isNow = now.getFullYear() === y && now.getMonth() === m;
              return (
                <motion.div
                  key={m}
                  initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: m * 0.04, duration: 0.4 }}
                  style={{ originY: 1, background: sem === 0 ? 'var(--sem1)' : sem === 1 ? 'var(--sem2)' : 'var(--inset)' }}
                  className={cn('h-8 rounded-lg grid place-items-center text-[11px] font-semibold text-ink', isNow && 'ring-2 ring-brand-2')}
                >
                  {TH_MONTHS_FULL[m].slice(0, 3)}
                </motion.div>
              );
            })}
          </div>
        </div>
      </FadeUp>

      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 12 }).map((_, m) => {
          const dim = daysInMonth(y, m);
          const offset = (new Date(y, m, 1).getDay() + 6) % 7;
          const isNow = now.getFullYear() === y && now.getMonth() === m;
          const total = Array.from({ length: dim }).reduce<number>((s, _, i) => s + countOn(m, i + 1), 0);
          return (
            <FadeUp key={m} i={m * 0.5 + 1}>
              <button
                onClick={() => { setDate(new Date(y, m, 1)); setView('month'); }}
                className={cn('card w-full p-3 text-left cursor-pointer hover:-translate-y-0.5 hover:shadow-lg transition', isNow && 'ring-2 ring-brand-2')}
              >
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-[13px] font-bold">{TH_MONTHS_FULL[m]}</span>
                  <span className="text-[11px] text-muted">{total} รายการ</span>
                </div>
                <div className="grid grid-cols-7 gap-[3px]">
                  {Array.from({ length: offset }).map((_, i) => <span key={`o${i}`} />)}
                  {Array.from({ length: dim }).map((_, i) => {
                    const n = countOn(m, i + 1);
                    const isToday = iso(new Date(y, m, i + 1)) === todayISO;
                    return (
                      <span
                        key={i}
                        className={cn('aspect-square rounded-[3px]', isToday && 'ring-2 ring-brand-2')}
                        style={{ background: n === 0 ? 'var(--inset)' : `color-mix(in srgb, var(--brand-2) ${Math.round(Math.min(0.3 + n * 0.25, 1) * 100)}%, transparent)` }}
                      />
                    );
                  })}
                </div>
              </button>
            </FadeUp>
          );
        })}
      </div>

      <FadeUp i={3}>
        <div className="card p-4 lg:p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="grid place-items-center size-9 rounded-xl bg-lav"><Target size={17} /></span>
              <div>
                <div className="text-sm font-bold">เป้าหมายประจำปี {y + 543}</div>
                <div className="text-[12px] text-muted">ความคืบหน้าเฉลี่ย {avg}%</div>
              </div>
            </div>
            <Button onClick={() => openGoal({})}><Plus size={15} />เพิ่มเป้าหมาย</Button>
          </div>
          {goals.length === 0 && <div className="text-sm text-muted py-4 text-center">ยังไม่มีเป้าหมาย กด “เพิ่มเป้าหมาย” เพื่อเริ่มต้น</div>}
          <div className="space-y-3">
            {goals.map((g) => (
              <div key={g.id} className="rounded-2xl bg-inset p-3.5">
                <div className="flex items-center gap-3">
                  <button onClick={() => openGoal(g)} className="flex-1 min-w-0 text-left cursor-pointer">
                    <div className="text-[14px] font-semibold truncate hover:underline">{g.title}</div>
                    <div className="mt-1 flex items-center gap-2"><AreaChip area={g.area} small /><span className="text-[11px] text-muted">{g.target}</span></div>
                  </button>
                  <div className="flex items-center gap-1">
                    <button aria-label="ลดความคืบหน้า" onClick={() => dispatch({ type: 'upsertGoal', g: { ...g, progress: Math.max(0, g.progress - 5) } })} className="size-8 grid place-items-center rounded-full bg-surface shadow-sm hover:bg-lav cursor-pointer active:scale-90 transition"><Minus size={14} /></button>
                    <span className="w-11 text-center text-sm font-bold tabular-nums">{g.progress}%</span>
                    <button
                      aria-label="เพิ่มความคืบหน้า"
                      onClick={() => {
                        const p = Math.min(100, g.progress + 5);
                        dispatch({ type: 'upsertGoal', g: { ...g, progress: p } });
                        if (p === 100) toast(`บรรลุเป้าหมาย: ${g.title}`);
                      }}
                      className="size-8 grid place-items-center rounded-full bg-surface shadow-sm hover:bg-lav cursor-pointer active:scale-90 transition"
                    ><Plus size={14} /></button>
                  </div>
                </div>
                <div className="mt-2.5 h-2 rounded-full bg-track overflow-hidden">
                  <motion.div className="h-full rounded-full" style={{ background: AREAS[g.area].dot }} initial={{ width: 0 }} animate={{ width: `${g.progress}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </FadeUp>
    </div>
  );
}
