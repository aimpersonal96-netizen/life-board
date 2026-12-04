import { motion } from 'framer-motion';
import { AREAS, MILESTONES } from '../data/mockData';
import { useApp } from '../state/store';
import { daysInMonth, fmtShort, iso, TH_DAYS_SHORT, WEEK_ORDER } from '../lib/dates';
import { FadeUp, cn } from '../components/ui';
import type { AreaId } from '../types';
import { toMin } from '../lib/dates';

interface Item {
  key: string;
  label: string;
  area: AreaId;
  kind: 'event' | 'task' | 'milestone';
  time?: string;
}

export function MonthView() {
  const { data, date, areaFilter, setDate, setView } = useApp();
  const y = date.getFullYear();
  const m = date.getMonth();
  const offset = (new Date(y, m, 1).getDay() + 6) % 7;
  const dim = daysInMonth(y, m);
  const cells = Math.ceil((offset + dim) / 7) * 7;
  const todayISO = iso(new Date());

  const itemsFor = (day: number): Item[] => {
    const dISO = iso(new Date(y, m, day));
    const out: Item[] = [];
    MILESTONES.filter((x) => x.month === m + 1 && x.day === day).forEach((x) => out.push({ key: x.id, label: x.title, area: x.area, kind: 'milestone' }));
    data.events
      .filter((e) => e.date === dISO && !e.repeat?.length && (!areaFilter || e.area === areaFilter))
      .sort((a, b) => toMin(a.start) - toMin(b.start))
      .forEach((e) => out.push({ key: e.id, label: e.title, area: e.area, kind: 'event', time: e.start }));
    data.tasks.filter((t) => t.due === dISO && t.status !== 'done' && (!areaFilter || t.area === areaFilter)).forEach((t) => out.push({ key: t.id, label: t.title, area: t.area, kind: 'task' }));
    return out;
  };

  const monthList = Array.from({ length: dim }, (_, i) => ({ day: i + 1, items: itemsFor(i + 1) })).filter((x) => x.items.length);

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_300px] items-start">
      <FadeUp i={0}>
        <div className="card p-3 lg:p-4">
          <div className="grid grid-cols-7 mb-1.5">
            {WEEK_ORDER.map((d) => (
              <div key={d} className={cn('text-center text-[12px] font-semibold py-1', d === 0 || d === 6 ? 'text-weekend' : 'text-muted')}>{TH_DAYS_SHORT[d]}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: cells }).map((_, i) => {
              const day = i - offset + 1;
              if (day < 1 || day > dim) return <div key={i} className="min-h-16 lg:min-h-[96px] rounded-xl bg-black/[.02]" />;
              const dISO = iso(new Date(y, m, day));
              const items = itemsFor(day);
              const isToday = dISO === todayISO;
              const selected = dISO === iso(date);
              return (
                <motion.button
                  key={i}
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.008, duration: 0.3 }}
                  onClick={() => { setDate(new Date(y, m, day)); setView('today'); }}
                  className={cn(
                    'min-h-16 lg:min-h-[96px] rounded-xl p-1.5 text-left cursor-pointer transition hover:bg-lav align-top flex flex-col',
                    isToday ? 'bg-brand text-white hover:bg-brand' : 'bg-inset',
                    selected && !isToday && 'ring-2 ring-accent/50',
                  )}
                >
                  <span className={cn('text-[13px] font-bold tabular-nums', !isToday && 'text-ink')}>{day}</span>
                  {/* มือถือ: จุดสี */}
                  <div className="flex lg:hidden gap-0.5 flex-wrap mt-1">
                    {items.slice(0, 4).map((it) => (
                      <span key={it.key} className="size-1.5 rounded-full" style={{ background: AREAS[it.area].dot }} />
                    ))}
                  </div>
                  {/* เดสก์ท็อป: ป้ายชื่อ */}
                  <div className="hidden lg:flex flex-col gap-0.5 mt-1">
                    {items.slice(0, 3).map((it) => (
                      <span
                        key={it.key}
                        className={cn('truncate rounded px-1 py-px text-[10.5px] font-medium text-ink', it.kind === 'task' && 'border border-dashed border-ink/30')}
                        style={{ background: it.kind === 'task' ? 'var(--pop)' : AREAS[it.area].bg }}
                      >
                        {it.kind === 'milestone' ? '★ ' : ''}{it.label}
                      </span>
                    ))}
                    {items.length > 3 && <span className={cn('text-[10.5px]', isToday ? 'text-white/80' : 'text-muted')}>+{items.length - 3} รายการ</span>}
                  </div>
                </motion.button>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-muted px-1">เดือนนี้แสดงเฉพาะกิจกรรมครั้งเดียว วันสำคัญ (★) และงานที่ครบกำหนด (เส้นประ) — กดวันเพื่อดูไทม์ไลน์เต็ม</p>
        </div>
      </FadeUp>

      <FadeUp i={1}>
        <div className="card p-4">
          <div className="text-sm font-bold mb-3">สิ่งสำคัญเดือนนี้</div>
          {monthList.length === 0 && <div className="text-[13px] text-muted py-3">เดือนนี้ยังไม่มีรายการ</div>}
          <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
            {monthList.map(({ day, items }) =>
              items.map((it) => (
                <button
                  key={it.key}
                  onClick={() => { setDate(new Date(y, m, day)); setView('today'); }}
                  className="w-full flex items-center gap-3 text-left rounded-xl px-2 py-1.5 hover:bg-lav cursor-pointer transition"
                >
                  <div className="w-11 shrink-0 text-center leading-tight">
                    <div className="text-lg font-bold">{day}</div>
                    <div className="text-[10px] text-muted">{fmtShort(new Date(y, m, day)).split(' ')[1]}</div>
                  </div>
                  <span className="w-1 self-stretch rounded-full" style={{ background: AREAS[it.area].dot }} />
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold truncate">{it.label}</div>
                    <div className="text-[11px] text-muted">{it.kind === 'milestone' ? 'วันสำคัญ' : it.kind === 'task' ? 'งานครบกำหนด' : it.time}</div>
                  </div>
                </button>
              )),
            )}
          </div>
        </div>
      </FadeUp>
    </div>
  );
}
