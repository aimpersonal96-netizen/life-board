import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell, CalendarDays, CalendarRange, ChevronLeft, ChevronRight, Columns3, Ellipsis, Flame, LayoutGrid, Moon, Plus, Search, Settings, Sun, Wallet, type LucideIcon,
} from 'lucide-react';
import type { AreaId, ViewId } from '../types';
import { AREAS, AREA_ORDER } from '../data/mockData';
import { useApp } from '../state/store';
import { addDays, beYear, fmtLong, fmtShort, iso, relDay, relMonth, relWeek, relYear, startOfWeek, TH_MONTHS_FULL } from '../lib/dates';
import { countDone, eventsOn, minutesByArea } from '../lib/schedule';
import logoUrl from '../assets/logo.png';
import { AreaChip, Button, LogoTile, Mascot, Ring, cn } from './ui';
import { entryDate } from '../lib/money';

export const VIEWS: { id: ViewId; label: string; Icon: LucideIcon }[] = [
  { id: 'today', label: 'วันนี้', Icon: Sun },
  { id: 'week', label: 'สัปดาห์', Icon: CalendarRange },
  { id: 'month', label: 'เดือน', Icon: CalendarDays },
  { id: 'year', label: 'ปี', Icon: LayoutGrid },
  { id: 'board', label: 'Board', Icon: Columns3 },
  { id: 'money', label: 'รายจ่าย', Icon: Wallet },
  { id: 'habits', label: 'นิสัย', Icon: Flame },
];

type Unit = 'day' | 'week' | 'month' | 'year' | null;
const UNIT: Record<ViewId, Unit> = { today: 'day', week: 'week', month: 'month', year: 'year', board: null, money: 'month', habits: 'week' };

/* ================= Theme toggle ================= */
export function ThemeButton({ className }: { className?: string }) {
  const { theme, setThemePref } = useApp();
  const dark = theme === 'dark';
  return (
    <button
      aria-label={dark ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
      title={dark ? 'โหมดสว่าง' : 'โหมดมืด'}
      onClick={() => setThemePref(dark ? 'light' : 'dark')}
      className={cn('grid place-items-center rounded-full cursor-pointer transition active:scale-90', className)}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

/* ================= Sidebar ================= */
export function Sidebar() {
  const { data, date, areaFilter, setAreaFilter, setPaletteOpen, setSettingsOpen, view, setView } = useApp();

  const weekMins = useMemo(() => {
    const start = startOfWeek(date);
    const total: Record<AreaId, number> = { work: 0, health: 0, family: 0, money: 0, growth: 0, rest: 0 };
    for (let i = 0; i < 7; i++) {
      const m = minutesByArea(eventsOn(data.events, iso(addDays(start, i)), null));
      AREA_ORDER.forEach((a) => (total[a] += m[a]));
    }
    return total;
  }, [data.events, date]);
  const max = Math.max(1, ...Object.values(weekMins));

  const today = new Date();
  const dayIdx = (today.getDay() + 6) % 7; // จันทร์=0
  const left = 6 - dayIdx;

  return (
    <aside className="side-grad hidden lg:flex flex-col w-[264px] shrink-0 p-5 rounded-l-[26px]">
      <div className="flex items-center gap-2.5 mb-5">
        <LogoTile className="size-10" />
        <div className="leading-tight">
          <div className="font-bold text-[15px]">Life Board</div>
          <div className="text-[11px] text-muted">ตารางชีวิตของ{data.settings.name}</div>
        </div>
      </div>

      <button
        onClick={() => setPaletteOpen(true)}
        className="flex items-center gap-2 rounded-xl bg-surface/80 border border-line px-3 py-2 text-sm text-muted mb-4 cursor-pointer hover:bg-surface transition"
      >
        <Search size={15} />
        <span className="flex-1 text-left">ค้นหา...</span>
        <kbd className="rounded-md bg-lav px-1.5 py-0.5 text-[10px] font-semibold text-ink">Ctrl K</kbd>
      </button>

      <nav className="space-y-1 mb-5">
        {VIEWS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setView(id)}
            className={cn(
              'w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium cursor-pointer transition',
              view === id ? 'bg-surface shadow-sm text-ink' : 'text-ink/70 hover:bg-surface/60',
            )}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </nav>

      <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-muted mb-2 px-1">
        <span>หมวดชีวิต</span>
        {areaFilter && (
          <button onClick={() => setAreaFilter(null)} className="text-accent font-semibold underline-offset-2 hover:underline cursor-pointer">
            ล้างตัวกรอง
          </button>
        )}
      </div>
      <div className="space-y-1.5">
        {AREA_ORDER.map((a) => {
          const m = AREAS[a];
          const on = areaFilter === a;
          return (
            <button
              key={a}
              onClick={() => setAreaFilter(on ? null : a)}
              className={cn('w-full rounded-xl px-3 py-2 text-left cursor-pointer transition', on ? 'bg-surface shadow-sm' : 'hover:bg-surface/60', areaFilter && !on && 'opacity-55')}
            >
              <div className="flex items-center gap-2 text-[13px] font-medium">
                <span className="size-2 rounded-full" style={{ background: m.dot }} />
                <span className="flex-1 truncate">{m.label}</span>
                <span className="text-[11px] text-muted tabular-nums">{(weekMins[a] / 60).toFixed(0)} ชม.</span>
              </div>
              <div className="mt-1.5 h-1 rounded-full bg-track overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: m.dot }}
                  initial={{ width: 0 }}
                  animate={{ width: `${(weekMins[a] / max) * 100}%` }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-auto pt-4">
        <div className="rounded-2xl bg-surface/85 p-3.5 shadow-sm">
          <div className="flex items-center gap-3">
            <Mascot size={52} pose="clap" />
            <div className="leading-tight">
              <div className="text-[13px] font-bold">สัปดาห์นี้จบวันอาทิตย์</div>
              <div className="text-[11px] text-muted">{left === 0 ? 'วันสุดท้ายของสัปดาห์' : `เหลืออีก ${left} วัน`}</div>
            </div>
          </div>
          <div className="mt-3 flex gap-1">
            {Array.from({ length: 7 }).map((_, i) => (
              <motion.span
                key={i}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3 + i * 0.05, type: 'spring', stiffness: 400, damping: 18 }}
                className={cn('h-2.5 flex-1 rounded-[4px]', i < dayIdx ? 'bg-brand' : i === dayIdx ? 'bg-orange' : 'bg-track')}
              />
            ))}
          </div>
        </div>
        <button onClick={() => setSettingsOpen(true)} className="mt-2 w-full flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-ink/70 hover:bg-surface/60 cursor-pointer transition">
          <Settings size={15} /> ตั้งค่าและสำรองข้อมูล
        </button>
      </div>
    </aside>
  );
}

/* ================= Header ================= */
export function Header() {
  const { data, view, setView, date, setDate, openEvent, openTask, openExpense, openHabit, setPaletteOpen, areaFilter, setAreaFilter, toast } = useApp();
  const unit = UNIT[view];

  const title = (() => {
    if (unit === 'day') return fmtLong(date);
    if (unit === 'week') {
      const s = startOfWeek(date);
      return `${fmtShort(s)} – ${fmtShort(addDays(s, 6))} ${beYear(addDays(s, 6).getFullYear())}`;
    }
    if (unit === 'month') return `${TH_MONTHS_FULL[date.getMonth()]} ${beYear(date.getFullYear())}`;
    if (unit === 'year') return `ปี ${beYear(date.getFullYear())}`;
    return 'งานทั้งหมดของฉัน';
  })();
  const crumb = { today: 'รายวัน', week: 'รายสัปดาห์', month: 'รายเดือน', year: 'รายปี', board: 'Board', money: 'รายรับรายจ่าย', habits: 'ติดตามนิสัย' }[view];
  const rel = unit === 'day' ? relDay(date) : unit === 'week' ? relWeek(date) : unit === 'month' ? relMonth(date) : unit === 'year' ? relYear(date) : null;

  const step = (dir: number) => {
    if (unit === 'day') setDate(addDays(date, dir));
    else if (unit === 'week') setDate(addDays(date, dir * 7));
    else if (unit === 'month') setDate(new Date(date.getFullYear(), date.getMonth() + dir, 1));
    else if (unit === 'year') setDate(new Date(date.getFullYear() + dir, 0, 1));
  };

  const evs = eventsOn(data.events, iso(date), areaFilter);
  const done = countDone(data, iso(date), evs);
  const pct = evs.length ? done / evs.length : 0;
  const showNav = unit !== null;
  const tracker = view === 'money' || view === 'habits';
  const addLabel = view === 'board' ? 'เพิ่มงาน' : view === 'money' ? 'เพิ่มรายการ' : view === 'habits' ? 'เพิ่มนิสัย' : 'เพิ่มกิจกรรม';
  const onAdd = () => {
    if (view === 'board') openTask({ status: 'todo' });
    else if (view === 'money') openExpense({ date: entryDate(date) });
    else if (view === 'habits') openHabit({});
    else openEvent({ date: iso(date) });
  };

  return (
    <>
      {/* แถบบนมือถือ: ค้างไว้เสมอ ความสูงคงที่ (ไม่กระพริบตอนเลื่อน) */}
      <div className="lg:hidden sticky top-0 z-30 px-4 pt-3 pb-2.5 flex items-center justify-between gap-2 backdrop-blur-xl bg-[color-mix(in_srgb,var(--pop)_94%,transparent)] border-b border-line">
        <div className="flex items-center gap-2.5 min-w-0">
          <LogoTile className="size-10 shrink-0" />
          <div className="min-w-0 leading-tight">
            <div className="font-bold text-[15px]">Life Board</div>
            <div className="text-[11.5px] text-muted truncate">
              {title}{rel ? ` · ${rel.text}` : ''}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <ThemeButton className="size-10 hover:bg-track" />
          <button aria-label="ค้นหา" onClick={() => setPaletteOpen(true)} className="size-10 grid place-items-center rounded-full hover:bg-track cursor-pointer"><Search size={19} /></button>
        </div>
      </div>
      <header className="px-4 lg:px-7 pt-4 lg:pt-6">
      <div className="flex items-start gap-3 lg:gap-4">
        <LogoTile className="hidden sm:grid size-12 lg:size-14 shrink-0 !rounded-2xl" />
        <div className="min-w-0 flex-1">
          <div className={'flex items-center gap-2 text-xs text-muted'}>
            <span>ตารางชีวิต / {crumb}</span>
            {rel && (
              <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold', rel.current ? 'bg-mint text-ok' : 'bg-orange-tint text-ink')}>
                <span className={cn('size-1.5 rounded-full', rel.current ? 'pulse-dot bg-[#22C55E]' : 'bg-orange')} />
                {rel.text}
              </span>
            )}
          </div>
          <h1 className={'text-[22px] lg:text-[30px] font-bold leading-tight tracking-tight truncate'}>{title}</h1>
        </div>

        <div className="hidden sm:flex items-center gap-3">
          {showNav && !tracker && (
            <Ring value={pct} size={54}>
              <div>
                <div className="text-[13px] font-bold tabular-nums">{done}/{evs.length}</div>
                <div className="text-[8px] text-muted">เสร็จวันนี้</div>
              </div>
            </Ring>
          )}
          <ThemeButton className="size-10 bg-surface border border-line shadow-sm hover:bg-lav" />
          <button aria-label="การแจ้งเตือน" onClick={() => toast(done === evs.length && evs.length ? 'วันนี้ทำครบทุกอย่างแล้ว เยี่ยมมาก' : `วันนี้ยังเหลืออีก ${evs.length - done} กิจกรรม`)} className="size-10 grid place-items-center rounded-full bg-surface shadow-sm hover:bg-lav cursor-pointer transition">
            <Bell size={17} />
          </button>
          <Button onClick={onAdd}>
            <Plus size={16} /> {addLabel}
          </Button>
        </div>
      </div>

      {/* nav row */}
      <div className={'mt-4 flex items-center gap-2'}>
        {showNav && (
          <div className="flex items-center gap-1">
            <button aria-label="ก่อนหน้า" onClick={() => step(-1)} className="size-9 grid place-items-center rounded-full bg-surface shadow-sm hover:bg-lav cursor-pointer transition active:scale-90"><ChevronLeft size={17} /></button>
            <button aria-label="ถัดไป" onClick={() => step(1)} className="size-9 grid place-items-center rounded-full bg-surface shadow-sm hover:bg-lav cursor-pointer transition active:scale-90"><ChevronRight size={17} /></button>
            <Button variant={rel?.current ? 'dark' : 'light'} className="!py-1.5 !px-3 ml-1" onClick={() => setDate(new Date())}>{(rel?.current ? '' : 'กลับ') + (unit === 'week' ? 'สัปดาห์นี้' : unit === 'month' ? 'เดือนนี้' : unit === 'year' ? 'ปีนี้' : 'วันนี้')}</Button>
          </div>
        )}
        <div className="flex-1" />
        <div className={cn('lg:hidden gap-1.5 overflow-x-auto no-scrollbar max-w-[60%]', view === 'board' || tracker ? 'hidden' : 'flex')}>
          {AREA_ORDER.map((a) => (
            <button key={a} onClick={() => setAreaFilter(areaFilter === a ? null : a)} className={cn('shrink-0 rounded-full cursor-pointer', areaFilter && areaFilter !== a && 'opacity-40')}>
              <AreaChip area={a} small />
            </button>
          ))}
        </div>
      </div>

      {/* desktop tabs with springy underline */}
      <div className="hidden lg:flex items-center gap-1 mt-3 border-b border-line">
        {VIEWS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setView(id)}
            className={cn('relative flex items-center gap-2 px-4 py-3 text-sm font-semibold cursor-pointer transition-colors', view === id ? 'text-ink' : 'text-muted hover:text-ink')}
          >
            <Icon size={15} />
            {label}
            {view === id && (
              <motion.span layoutId="tab-underline" className="absolute left-2 right-2 -bottom-px h-[3px] rounded-full bg-orange" transition={{ type: 'spring', stiffness: 520, damping: 30 }} />
            )}
          </button>
        ))}
      </div>
    </header>
    </>
  );
}

/* ================= Mobile bottom nav ================= */
const MORE_VIEWS: ViewId[] = ['year', 'board'];

export function BottomNav() {
  const { view, setView, openEvent, openTask, openExpense, openHabit, date, setSettingsOpen } = useApp();
  const [moreOpen, setMoreOpen] = useState(false);
  const pill = <motion.span layoutId="bn-pill" className="absolute inset-x-0.5 inset-y-0 rounded-2xl bg-orange-tint" transition={{ type: 'spring', stiffness: 500, damping: 32 }} />;
  const tab = (id: ViewId) => {
    const { label, Icon } = VIEWS.find((v) => v.id === id)!;
    return (
      <button key={id} onClick={() => { setMoreOpen(false); setView(id); }} className="relative flex-1 flex flex-col items-center gap-0.5 py-1.5 cursor-pointer">
        {view === id && pill}
        <Icon size={20} className="relative" />
        <span className={cn('relative text-[10.5px]', view === id ? 'font-bold' : 'text-muted')}>{label}</span>
      </button>
    );
  };
  const inMore = MORE_VIEWS.includes(view);
  const moreMeta = inMore ? VIEWS.find((v) => v.id === view)! : { label: 'เพิ่มเติม', Icon: Ellipsis };
  const onAdd = () => {
    setMoreOpen(false);
    if (view === 'board') openTask({ status: 'todo' });
    else if (view === 'money') openExpense({ date: entryDate(date) });
    else if (view === 'habits') openHabit({});
    else openEvent({ date: iso(date) });
  };
  return (
    <>
    <AnimatePresence>
      {moreOpen && (
        <>
          <motion.button aria-label="ปิดเมนู" className="lg:hidden fixed inset-0 z-40 bg-[#050816]/30 cursor-default" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMoreOpen(false)} />
          <motion.div
            role="menu"
            className="lg:hidden fixed right-2 z-50 bottom-[calc(76px+env(safe-area-inset-bottom))] w-52 rounded-2xl border border-line bg-pop p-1.5 shadow-2xl"
            initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.16 }}
          >
            {[...MORE_VIEWS.map((id) => VIEWS.find((v) => v.id === id)!), { id: 'settings' as const, label: 'ตั้งค่าและสำรองข้อมูล', Icon: Settings }].map(({ id, label, Icon }) => (
              <button
                key={id} role="menuitem"
                onClick={() => { setMoreOpen(false); if (id === 'settings') setSettingsOpen(true); else setView(id); }}
                className={cn('w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium cursor-pointer hover:bg-track', view === id && 'bg-orange-tint font-bold')}
              >
                <Icon size={18} />{label}
              </button>
            ))}
          </motion.div>
        </>
      )}
    </AnimatePresence>
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/90 backdrop-blur-xl border-t border-line px-1.5 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-end">
      {tab('today')}
      {tab('week')}
      {tab('month')}
      {/* ปุ่มเพิ่มตรงกลาง: โลโก้ AiM + เครื่องหมาย + */}
      <div className="w-[72px] shrink-0 flex justify-center">
        <button
          aria-label="เพิ่ม"
          onClick={onAdd}
          className="relative -mt-7 mb-1 size-[58px] rounded-full bg-white border-[3px] border-orange grid place-items-center shadow-[0_10px_22px_-8px_rgba(255,106,0,.75)] active:scale-90 transition cursor-pointer"
        >
          <img src={logoUrl} alt="" draggable={false} className="size-8 object-contain" />
          <span className="absolute -right-0.5 -bottom-0.5 size-5 rounded-full bg-orange text-on-orange grid place-items-center border-2 border-white">
            <Plus size={12} strokeWidth={3.5} />
          </span>
        </button>
      </div>
      {tab('money')}
      {tab('habits')}
      <button aria-haspopup="menu" aria-expanded={moreOpen} onClick={() => setMoreOpen((v) => !v)} className="relative flex-1 flex flex-col items-center gap-0.5 py-1.5 cursor-pointer">
        {inMore && pill}
        <moreMeta.Icon size={20} className="relative" />
        <span className={cn('relative text-[10.5px]', inMore ? 'font-bold' : 'text-muted')}>{moreMeta.label}</span>
      </button>
    </nav>
    </>
  );
}
