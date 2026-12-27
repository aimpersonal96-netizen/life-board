import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Clock, Moon, Sun, Sunrise, Sunset, Wallet } from 'lucide-react';
import { habitsOn, isDone } from '../lib/habits';
import { baht } from '../lib/money';
import { HabitCheck } from './HabitsView';
import { AREAS, AREA_ORDER } from '../data/mockData';
import { useApp } from '../state/store';
import { fmtDur, fromMin, iso, nowMin, toMin } from '../lib/dates';
import { busyMinutes, countDone, doneKey, eventMinutes, eventsOn, layoutDay, minutesByArea, tasksDueOn } from '../lib/schedule';
import { ShortcutBar } from '../components/Shortcuts';
import { AreaChip, FadeUp, Mascot, cn, type MascotPose } from '../components/ui';

const PPH = 64;

/** เลือกท่าของตัวการ์ตูนตามสถานการณ์ของวัน */
function poseFor(h: number, total: number, done: number, currentTitle: string | undefined): MascotPose {
  if (total === 0) return 'holiday';
  if (done === total) return 'star';
  if (h >= 21 || h < 5) return 'tired';
  if (currentTitle) {
    if (/เวร/.test(currentTitle)) return 'duty';
    if (/ประชุม|ประกาศ|เข้าแถว/.test(currentTitle)) return 'announce';
    if (/พละ|กีฬา|ออกกำลัง/.test(currentTitle)) return 'pe';
    if (/เดินทาง|เตรียม/.test(currentTitle)) return 'bag';
    if (/พัก|เที่ยง/.test(currentTitle)) return 'watch';
  }
  if (total >= 14) return 'papers';
  if (h < 9) return 'school';
  return 'note';
} // px ต่อชั่วโมง

function greeting(h: number) {
  if (h < 5) return { t: 'ดึกแล้ว พักผ่อนนะครับ', Icon: Moon };
  if (h < 12) return { t: 'อรุณสวัสดิ์', Icon: Sunrise };
  if (h < 17) return { t: 'สวัสดีตอนบ่าย', Icon: Sun };
  if (h < 21) return { t: 'สวัสดีตอนเย็น', Icon: Sunset };
  return { t: 'ราตรีสวัสดิ์', Icon: Moon };
}

/** นิสัยและรายจ่ายของวันที่เลือก แบบย่อ */
function DailyTrackers({ dISO }: { dISO: string }) {
  const { data, setView } = useApp();
  const habits = habitsOn(data.habits, dISO);
  const spent = data.expenses.filter((x) => x.date === dISO && x.kind === 'out').reduce((s, x) => s + x.amount, 0);
  const day = dISO === iso(new Date()) ? 'วันนี้' : 'วันนั้น';
  return (
    <div className="card p-4">
      <button onClick={() => setView('money')} className="w-full flex items-center gap-3 rounded-xl bg-inset px-3 py-2.5 cursor-pointer hover:bg-track transition text-left">
        <span className="grid place-items-center size-9 rounded-xl bg-butter"><Wallet size={17} className="text-orange" /></span>
        <span className="flex-1 min-w-0">
          <span className="block text-[11px] text-muted">ใช้จ่าย{day}</span>
          <span className="block text-[15px] font-bold tabular-nums">{baht(spent)}</span>
        </span>
        <span className="text-[12px] font-semibold text-accent">จดรายจ่าย</span>
      </button>
      <div className="flex items-center justify-between mt-3.5 mb-2">
        <div className="text-sm font-bold">นิสัย{day}</div>
        <button onClick={() => setView('habits')} className="text-[11px] font-semibold text-accent cursor-pointer hover:underline">ดูทั้งหมด</button>
      </div>
      {habits.length === 0 ? (
        <button onClick={() => setView('habits')} className="text-[13px] text-muted py-1 cursor-pointer hover:text-ink">ยังไม่มีนิสัยสำหรับ{day} · แตะเพื่อเพิ่ม</button>
      ) : (
        <div className="space-y-1.5">
          {habits.map((h) => (
            <div key={h.id} className="flex items-center gap-2.5">
              <HabitCheck habit={h} date={dISO} size={26} />
              <span className={cn('text-[13px] font-medium truncate', isDone(data, h, dISO) && 'line-through text-muted')}>{h.emoji} {h.title}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TodayView() {
  const { data, date, areaFilter, openEvent, dispatch, toast } = useApp();
  const dISO = iso(date);
  const isToday = dISO === iso(new Date());
  const [now, setNow] = useState(nowMin());
  useEffect(() => {
    const t = window.setInterval(() => setNow(nowMin()), 30000);
    return () => window.clearInterval(t);
  }, []);

  const evs = useMemo(() => eventsOn(data.events, dISO, areaFilter), [data.events, dISO, areaFilter]);
  const placed = useMemo(() => layoutDay(evs), [evs]);
  const wake = toMin(data.settings.wake);
  const sleep = toMin(data.settings.sleep);
  const startH = Math.floor(Math.min(wake, ...evs.map((e) => toMin(e.start))) / 60);
  const endH = Math.min(24, Math.ceil(Math.max(sleep, ...evs.map((e) => toMin(e.end))) / 60));
  const height = (endH - startH) * PPH;
  const nowTop = ((now - startH * 60) / 60) * PPH;
  const nowVisible = isToday && now >= startH * 60 && now <= endH * 60;

  const busy = busyMinutes(evs);
  const free = Math.max(0, sleep - wake - busy);
  const byArea = minutesByArea(evs);
  const maxArea = Math.max(1, ...Object.values(byArea));
  const g = greeting(new Date().getHours());

  const next = isToday ? evs.find((e) => toMin(e.start) > now) : evs[0];
  const current = isToday ? evs.find((e) => toMin(e.start) <= now && toMin(e.end) > now) : undefined;
  const dueTasks = data.tasks.filter((t) => t.status !== 'done' && t.due && (areaFilter ? t.area === areaFilter : true) && (isToday ? t.due <= dISO : t.due === dISO));
  void tasksDueOn;

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_330px] items-start">
      {/* ----- timeline ----- */}
      <div className="space-y-5 min-w-0">
        <FadeUp i={0}>
          <div className="rounded-[20px] p-4 lg:p-5 flex items-center gap-4" style={{ background: 'var(--hero)' }}>
            <Mascot size={92} pose={poseFor(new Date().getHours(), evs.length, countDone(data, dISO, evs), current?.title)} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-semibold">
                <g.Icon size={16} /> {g.t} {data.settings.name}
              </div>
              <div className="text-[13px] text-ink/75 mt-0.5">
                {evs.length === 0
                  ? 'วันนี้ยังไม่มีกิจกรรม แตะบนไทม์ไลน์เพื่อเพิ่มได้เลย'
                  : `มี ${evs.length} กิจกรรม ใช้เวลา ${fmtDur(busy)} · เหลือเวลาว่างตอนตื่น ${fmtDur(free)}`}
              </div>
            </div>
          </div>
        </FadeUp>

        <FadeUp i={1}>
          <ShortcutBar />
        </FadeUp>

        <FadeUp i={1}>
          <div className="card p-3 lg:p-4">
            <div className="flex items-center justify-between px-1 pb-2">
              <div className="text-sm font-bold">ไทม์ไลน์วัน</div>
              <div className="text-[11px] text-muted">แตะช่องว่างเพื่อเพิ่มกิจกรรม · ตื่น {data.settings.wake} นอน {data.settings.sleep}</div>
            </div>
            <div className="relative flex">
              <div className="w-12 shrink-0 relative" style={{ height }}>
                {Array.from({ length: endH - startH + 1 }).map((_, i) => (
                  <div
                    key={i}
                    className={cn('absolute right-2 -translate-y-1/2 text-[11px] text-muted tabular-nums', nowVisible && Math.abs(i * PPH - nowTop) < 13 && 'opacity-0')}
                    style={{ top: i * PPH }}
                  >
                    {String(startH + i).padStart(2, '0')}:00
                  </div>
                ))}
                {nowVisible && (
                  <div className="absolute right-0.5 -translate-y-1/2 z-20 pointer-events-none rounded-full bg-orange px-1.5 py-0.5 text-[10.5px] font-bold leading-none text-on-orange tabular-nums shadow-sm" style={{ top: nowTop }}>
                    {fromMin(now)}
                  </div>
                )}
              </div>
              <div
                className="relative flex-1 cursor-copy"
                style={{ height }}
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  const m = startH * 60 + Math.round((((e.clientY - r.top) / PPH) * 60) / 30) * 30;
                  openEvent({ date: dISO, start: fromMin(m), end: fromMin(m + 60) });
                }}
              >
                {Array.from({ length: endH - startH + 1 }).map((_, i) => (
                  <div key={i} className="absolute inset-x-0 border-t border-black/[.06]" style={{ top: i * PPH }} />
                ))}
                {nowVisible && (
                  <div className="absolute inset-x-0 z-0 pointer-events-none" style={{ top: nowTop }}>
                    <div className="relative h-[2px] rounded-full bg-orange/70">
                      <span className="pulse-now absolute -left-1 -top-[3px] size-2 rounded-full bg-orange" />
                    </div>
                  </div>
                )}
                {placed.map(({ ev, lane, lanes }, i) => {
                  const a = AREAS[ev.area];
                  const top = ((toMin(ev.start) - startH * 60) / 60) * PPH;
                  const h = Math.max((eventMinutes(ev) / 60) * PPH, 26);
                  const isDone = !!data.done[doneKey(ev.id, dISO)];
                  const short = h < 46;
                  return (
                    <motion.div
                      key={ev.id}
                      initial={{ opacity: 0, scale: 0.96, y: 6 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ delay: 0.15 + Math.min(i, 14) * 0.03, duration: 0.35 }}
                      onClick={(e) => { e.stopPropagation(); openEvent(ev); }}
                      className={cn('absolute z-10 rounded-xl overflow-hidden cursor-pointer text-ink hover:shadow-md transition-shadow', isDone && 'opacity-55', current?.id === ev.id && 'ring-2 ring-orange/70 shadow-md')}
                      style={{
                        top: top + 1, height: h - 2,
                        left: `calc(${(lane / lanes) * 100}% + 3px)`,
                        width: `calc(${100 / lanes}% - 6px)`,
                        background: a.bg, borderLeft: `4px solid ${a.dot}`,
                      }}
                    >
                      <div className={cn('flex gap-2 px-2.5 h-full', short ? 'items-center' : 'pt-1.5 items-start')}>
                        <button
                          aria-label={isDone ? 'ยกเลิกเสร็จ' : 'ทำเสร็จแล้ว'}
                          onClick={(e) => { e.stopPropagation(); dispatch({ type: 'toggleDone', key: doneKey(ev.id, dISO) }); if (!isDone) toast(`เสร็จแล้ว: ${ev.title}`); }}
                          className={cn('shrink-0 grid place-items-center size-[18px] rounded-full border-2 cursor-pointer transition', isDone ? 'bg-brand border-brand text-white' : 'bg-surface/70 border-ink/30 hover:border-ink')}
                        >
                          {isDone && <Check size={11} strokeWidth={3.5} />}
                        </button>
                        <div className="min-w-0 leading-tight">
                          <div className={cn('text-[13px] font-semibold truncate', isDone && 'line-through')}>{ev.title}</div>
                          {!short && <div className="text-[11px] text-ink/65 tabular-nums">{ev.start}–{ev.end}</div>}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        </FadeUp>
      </div>

      {/* ----- side cards ----- */}
      <div className="space-y-5">
        <FadeUp i={2}>
          <div className="rounded-[20px] p-5 text-white" style={{ background: 'var(--next)' }}>
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-white/80"><Clock size={13} /> {current ? 'กำลังทำอยู่' : 'ถัดไป'}</div>
            {current || next ? (
              <>
                <div className="mt-2 text-xl font-bold leading-snug">{(current ?? next)!.title}</div>
                <div className="mt-1 text-sm text-white/85 tabular-nums">
                  {(current ?? next)!.start}–{(current ?? next)!.end}
                  {isToday && !current && next && <> · อีก {fmtDur(toMin(next.start) - now)}</>}
                  {current && <> · เหลือ {fmtDur(toMin(current.end) - now)}</>}
                </div>
              </>
            ) : (
              <div className="mt-2 text-lg font-bold">ไม่มีกิจกรรมที่เหลือแล้ว</div>
            )}
          </div>
        </FadeUp>

        <FadeUp i={3}>
          <DailyTrackers dISO={dISO} />
        </FadeUp>

        <FadeUp i={3}>
          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm font-bold">งานที่ต้องจัดการ</div>
              <span className="text-[11px] text-muted">{dueTasks.length} รายการ</span>
            </div>
            {dueTasks.length === 0 && <div className="text-[13px] text-muted py-2">ไม่มีงานที่ครบกำหนดในวันนี้</div>}
            <div className="space-y-2">
              {dueTasks.map((t) => {
                const overdue = t.due! < dISO;
                return (
                  <div key={t.id} className="flex items-center gap-2.5 rounded-xl bg-inset px-3 py-2.5">
                    <button
                      aria-label="ทำเสร็จแล้ว"
                      onClick={() => { dispatch({ type: 'moveTask', id: t.id, status: 'done' }); toast(`ย้าย “${t.title}” ไปเสร็จแล้ว`); }}
                      className="shrink-0 grid place-items-center size-5 rounded-full border-2 border-ink/30 hover:border-ink hover:bg-mint cursor-pointer transition"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-semibold truncate">{t.title}</div>
                      <div className={cn('text-[11px]', overdue ? 'text-danger font-semibold' : 'text-muted')}>{overdue ? 'เลยกำหนดแล้ว' : 'ครบกำหนดวันนี้'}</div>
                    </div>
                    <AreaChip area={t.area} small />
                  </div>
                );
              })}
            </div>
          </div>
        </FadeUp>

        <FadeUp i={4}>
          <div className="card p-4">
            <div className="text-sm font-bold mb-3">สมดุลของวัน</div>
            <div className="space-y-2.5">
              {AREA_ORDER.map((a) => (
                <div key={a}>
                  <div className="flex justify-between text-[12px] mb-1">
                    <span className="flex items-center gap-1.5 font-medium"><span className="size-2 rounded-full" style={{ background: AREAS[a].dot }} />{AREAS[a].label}</span>
                    <span className="text-muted tabular-nums">{byArea[a] ? fmtDur(byArea[a]) : '–'}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-track overflow-hidden">
                    <motion.div className="h-full rounded-full" style={{ background: AREAS[a].dot }} initial={{ width: 0 }} animate={{ width: `${(byArea[a] / maxArea) * 100}%` }} transition={{ duration: 0.8 }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-1 text-[12px] text-muted"><ArrowRight size={12} />แยกตามเวลาที่จองไว้ในวันนี้</div>
          </div>
        </FadeUp>
      </div>
    </div>
  );
}
