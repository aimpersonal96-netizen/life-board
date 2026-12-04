import { motion } from 'framer-motion';
import { Check, Plus } from 'lucide-react';
import { AREAS, AREA_ORDER } from '../data/mockData';
import { useApp } from '../state/store';
import { addDays, fmtDur, iso, relDay, startOfWeek, TH_DAYS_FULL } from '../lib/dates';
import { doneKey, eventsOn, minutesByArea, tasksDueOn } from '../lib/schedule';
import { FadeUp, cn } from '../components/ui';
import type { AreaId } from '../types';

export function WeekView() {
  const { data, date, areaFilter, setDate, setView, openEvent, openTask } = useApp();
  const start = startOfWeek(date);
  const todayISO = iso(new Date());
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));

  const total: Record<AreaId, number> = { work: 0, health: 0, family: 0, money: 0, growth: 0, rest: 0 };
  days.forEach((d) => {
    const m = minutesByArea(eventsOn(data.events, iso(d), areaFilter));
    AREA_ORDER.forEach((a) => (total[a] += m[a]));
  });
  const sum = Object.values(total).reduce((a, b) => a + b, 0) || 1;

  return (
    <div className="space-y-5">
      <FadeUp i={0}>
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm font-bold">สมดุลสัปดาห์</div>
            <div className="text-[12px] text-muted">รวม {fmtDur(sum === 1 && !Object.values(total).some(Boolean) ? 0 : sum)}</div>
          </div>
          <div className="flex h-3.5 rounded-full overflow-hidden bg-track">
            {AREA_ORDER.map((a) => (
              <motion.div key={a} title={AREAS[a].label} initial={{ width: 0 }} animate={{ width: `${(total[a] / sum) * 100}%` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} style={{ background: AREAS[a].dot }} />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
            {AREA_ORDER.map((a) => (
              <span key={a} className="flex items-center gap-1.5 text-[12px]">
                <span className="size-2 rounded-full" style={{ background: AREAS[a].dot }} />
                {AREAS[a].label}
                <span className="text-muted tabular-nums">{Math.round((total[a] / sum) * 100)}% · {(total[a] / 60).toFixed(0)} ชม.</span>
              </span>
            ))}
          </div>
        </div>
      </FadeUp>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
        {days.map((d, idx) => {
          const dISO = iso(d);
          const evs = eventsOn(data.events, dISO, areaFilter);
          const due = tasksDueOn(data.tasks, dISO, areaFilter);
          const isToday = dISO === todayISO;
          return (
            <FadeUp key={dISO} i={idx + 1}>
              <div className={cn('card p-3 h-full flex flex-col', isToday && 'ring-2 ring-brand-2')}>
                <div className="flex items-center justify-between mb-2.5">
                  <button onClick={() => { setDate(d); setView('today'); }} className="text-left cursor-pointer group">
                    <div className="text-[11px] text-muted flex items-center gap-1.5">
                      {TH_DAYS_FULL[d.getDay()]}
                      {(() => { const r = relDay(d); return !/\d/.test(r.text) ? <span className={cn('rounded-full px-1.5 py-px text-[10px] font-semibold', r.current ? 'bg-brand text-white' : 'bg-orange-tint text-ink')}>{r.text}</span> : null; })()}
                    </div>
                    <div className={cn('text-xl font-bold leading-none group-hover:underline', isToday && 'text-ink')}>{d.getDate()}</div>
                  </button>
                  <button aria-label="เพิ่มกิจกรรม" onClick={() => openEvent({ date: dISO })} className="size-8 grid place-items-center rounded-full bg-lav hover:brightness-95 cursor-pointer transition active:scale-90">
                    <Plus size={15} />
                  </button>
                </div>
                <div className="space-y-1.5 flex-1">
                  {evs.length === 0 && due.length === 0 && <div className="text-[12px] text-muted py-3 text-center">ว่าง</div>}
                  {evs.map((e) => {
                    const dn = data.done[doneKey(e.id, dISO)];
                    return (
                      <button
                        key={e.id}
                        onClick={() => openEvent(e)}
                        className="w-full text-left rounded-lg px-2 py-1.5 cursor-pointer text-ink hover:brightness-95 transition"
                        style={{ background: AREAS[e.area].bg, borderLeft: `3px solid ${AREAS[e.area].dot}` }}
                      >
                        <div className="flex items-center gap-1">
                          {dn && <Check size={11} strokeWidth={3} />}
                          <span className={cn('text-[12px] font-semibold truncate', dn && 'line-through opacity-60')}>{e.title}</span>
                        </div>
                        <div className="text-[10.5px] text-ink/60 tabular-nums">{e.start}–{e.end}</div>
                      </button>
                    );
                  })}
                  {due.map((t) => (
                    <button key={t.id} onClick={() => openTask(t)} className="w-full text-left rounded-lg px-2 py-1.5 cursor-pointer border border-dashed border-ink/25 hover:bg-lav transition">
                      <div className="text-[10.5px] text-muted">ครบกำหนด</div>
                      <div className="text-[12px] font-semibold truncate">{t.title}</div>
                    </button>
                  ))}
                </div>
              </div>
            </FadeUp>
          );
        })}
      </div>
    </div>
  );
}
