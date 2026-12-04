import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Check, GripVertical, Plus, CalendarClock } from 'lucide-react';
import type { Task, TaskStatus } from '../types';
import { AREAS, AREA_ORDER, STATUS_META } from '../data/mockData';
import { useApp } from '../state/store';
import { fmtShort, iso, parse } from '../lib/dates';
import { AreaChip, FadeUp, cn } from '../components/ui';

const COLS: TaskStatus[] = ['todo', 'doing', 'review', 'done'];

interface Drag {
  id: string;
  x: number;
  y: number;
  offX: number;
  offY: number;
  w: number;
  h: number;
  col: TaskStatus;
  index: number;
}

function CardBody({ t, onCheck }: { t: Task; onCheck?: () => void }) {
  const todayISO = iso(new Date());
  const overdue = !!t.due && t.due < todayISO && t.status !== 'done';
  const pct = t.steps ? Math.round(((t.stepsDone ?? 0) / t.steps) * 100) : 0;
  return (
    <div className="p-3">
      <div className="flex items-start gap-2">
        <button
          data-nodrag
          aria-label={t.status === 'done' ? 'เสร็จแล้ว' : 'ทำเสร็จ'}
          onClick={(e) => { e.stopPropagation(); onCheck?.(); }}
          className={cn('mt-0.5 shrink-0 grid place-items-center size-5 rounded-full border-2 cursor-pointer transition', t.status === 'done' ? 'bg-[#2FB36B] border-[#2FB36B] text-white' : 'border-ink/30 hover:border-ink hover:bg-mint')}
        >
          {t.status === 'done' && <Check size={12} strokeWidth={3.5} />}
        </button>
        <div className="min-w-0 flex-1">
          <div className={cn('text-[13.5px] font-semibold leading-snug', t.status === 'done' && 'line-through text-ink/55')}>{t.title}</div>
        </div>
        <span data-handle className="shrink-0 -mr-1 p-1 text-ink/35 cursor-grab touch-none"><GripVertical size={16} /></span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <AreaChip area={t.area} small />
        {t.due && (
          <span className={cn('inline-flex items-center gap-1 text-[11px] tabular-nums', overdue ? 'text-danger font-semibold' : 'text-muted')}>
            <CalendarClock size={12} /> {overdue ? 'เลยกำหนด ' : ''}{fmtShort(parse(t.due))}
          </span>
        )}
      </div>
      {!!t.steps && (
        <div className="mt-2.5 flex items-center gap-2">
          <div className="h-1.5 flex-1 rounded-full bg-track overflow-hidden">
            <motion.div className="h-full rounded-full" style={{ background: AREAS[t.area].dot }} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.7 }} />
          </div>
          <span className="text-[11px] text-muted tabular-nums">{t.stepsDone ?? 0}/{t.steps}</span>
        </div>
      )}
    </div>
  );
}

export function BoardView() {
  const { data, areaFilter, setAreaFilter, dispatch, openTask, toast } = useApp();
  const [drag, setDrag] = useState<Drag | null>(null);

  const colRefs = useRef<Partial<Record<TaskStatus, HTMLDivElement | null>>>({});
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  const pending = useRef<{ id: string; sx: number; sy: number; rect: DOMRect } | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const suppressClick = useRef(false);

  const visible = data.tasks.filter((t) => !areaFilter || t.area === areaFilter);
  const latest = useRef({ tasks: data.tasks, visible, dispatch, toast });
  latest.current = { tasks: data.tasks, visible, dispatch, toast };

  const cleanup = useCallback(() => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    document.body.style.userSelect = '';
    pending.current = null;
    dragRef.current = null;
    setDrag(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onMove = useCallback((e: PointerEvent) => {
    const p = pending.current;
    if (!p) return;
    if (!dragRef.current) {
      if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 6) return;
      const t = latest.current.tasks.find((x) => x.id === p.id);
      if (!t) return;
      dragRef.current = { id: p.id, x: e.clientX, y: e.clientY, offX: p.sx - p.rect.left, offY: p.sy - p.rect.top, w: p.rect.width, h: p.rect.height, col: t.status, index: 0 };
      document.body.style.userSelect = 'none';
    }
    const d = dragRef.current;
    let col = d.col;
    for (const s of COLS) {
      const r = colRefs.current[s]?.getBoundingClientRect();
      if (r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top - 20 && e.clientY <= r.bottom + 20) col = s;
    }
    let index = 0;
    latest.current.visible
      .filter((t) => t.status === col && t.id !== d.id)
      .forEach((t) => {
        const r = cardRefs.current[t.id]?.getBoundingClientRect();
        if (r && e.clientY > r.top + r.height / 2) index++;
      });
    // เลื่อนแนวนอนอัตโนมัติบนจอเล็ก
    const sc = scrollRef.current;
    if (sc) {
      if (e.clientX < 48) sc.scrollLeft -= 14;
      else if (e.clientX > window.innerWidth - 48) sc.scrollLeft += 14;
    }
    const next = { ...d, x: e.clientX, y: e.clientY, col, index };
    dragRef.current = next;
    setDrag(next);
  }, []);

  const onUp = useCallback(() => {
    const d = dragRef.current;
    if (d) {
      const { tasks, dispatch: dp, toast: tt } = latest.current;
      const t = tasks.find((x) => x.id === d.id);
      if (t) {
        // ดัชนีนับเฉพาะงานที่มองเห็น — แปลงเป็นดัชนีของงานทั้งหมดในคอลัมน์
        const visibleInCol = latest.current.visible.filter((x) => x.status === d.col && x.id !== d.id);
        const allInCol = tasks.filter((x) => x.status === d.col && x.id !== d.id);
        const anchor = visibleInCol[d.index];
        const realIndex = anchor ? allInCol.findIndex((x) => x.id === anchor.id) : undefined;
        dp({ type: 'moveTask', id: d.id, status: d.col, index: realIndex });
        if (t.status !== d.col) tt(`ย้าย “${t.title}” ไป ${STATUS_META[d.col].label}`);
      }
      suppressClick.current = true;
      window.setTimeout(() => (suppressClick.current = false), 0);
    }
    cleanup();
  }, [cleanup]);

  useEffect(() => () => cleanup(), [cleanup]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>, t: Task) => {
    const target = e.target as HTMLElement;
    if (target.closest('[data-nodrag]')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.pointerType !== 'mouse' && !target.closest('[data-handle]')) return; // สัมผัส: ลากจากไอคอนจับเท่านั้น
    pending.current = { id: t.id, sx: e.clientX, sy: e.clientY, rect: e.currentTarget.getBoundingClientRect() };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const dragged = drag ? data.tasks.find((t) => t.id === drag.id) : null;
  const doneCount = data.tasks.filter((t) => t.status === 'done').length;

  return (
    <div className="space-y-4">
      <FadeUp i={0}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] font-semibold text-muted mr-1">กรองตามหมวด</span>
          <button onClick={() => setAreaFilter(null)} className={cn('rounded-full px-3 py-1 text-xs font-semibold cursor-pointer transition', !areaFilter ? 'bg-orange text-on-orange' : 'bg-surface text-ink shadow-sm hover:bg-lav')}>ทั้งหมด</button>
          {AREA_ORDER.map((a) => (
            <button key={a} onClick={() => setAreaFilter(areaFilter === a ? null : a)} className={cn('rounded-full cursor-pointer transition', areaFilter && areaFilter !== a && 'opacity-40')}>
              <AreaChip area={a} />
            </button>
          ))}
        </div>
      </FadeUp>

      <div ref={scrollRef} className="flex lg:grid lg:grid-cols-4 gap-3 overflow-x-auto lg:overflow-visible snap-x snap-mandatory pb-3 -mx-4 px-4 lg:mx-0 lg:px-0 no-scrollbar">
        {COLS.map((status, ci) => {
          const meta = STATUS_META[status];
          const list = visible.filter((t) => t.status === status && t.id !== drag?.id);
          const over = drag?.col === status;
          const nodes: React.ReactNode[] = [];
          list.forEach((t, i) => {
            if (over && drag!.index === i) nodes.push(<Placeholder key="ph" h={drag!.h} />);
            nodes.push(
              <motion.div
                key={t.id}
                layout="position"
                ref={(el: HTMLDivElement | null) => { cardRefs.current[t.id] = el; }}
                onPointerDown={(e) => onPointerDown(e, t)}
                onClick={() => !suppressClick.current && openTask(t)}
                className="rounded-2xl bg-surface border border-line shadow-[var(--card-shadow)] cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow"
              >
                <CardBody t={t} onCheck={() => { dispatch({ type: 'moveTask', id: t.id, status: t.status === 'done' ? 'todo' : 'done' }); toast(t.status === 'done' ? `ย้าย “${t.title}” กลับไปต้องทำ` : `เสร็จแล้ว: ${t.title}`); }} />
              </motion.div>,
            );
          });
          if (over && drag!.index >= list.length) nodes.push(<Placeholder key="ph" h={drag!.h} />);

          return (
            <FadeUp key={status} i={ci + 1} className="snap-start shrink-0 w-[82vw] sm:w-[300px] lg:w-auto lg:min-w-0">
              <div
                ref={(el) => { colRefs.current[status] = el; }}
                className={cn('rounded-[20px] p-3 min-h-[320px] lg:min-h-[480px] transition-all duration-200', over && 'ring-2 shadow-[0_0_0_6px_var(--glow-ring)]')}
                style={{ background: meta.bg, ['--tw-ring-color' as string]: meta.dot }}
              >
                <div className="flex items-center justify-between px-1 pb-3">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <span className="size-2.5 rounded-full" style={{ background: meta.dot }} />
                    {meta.label}
                    <motion.span key={list.length + (over ? 1 : 0)} initial={{ scale: 1.5 }} animate={{ scale: 1 }} className="rounded-full bg-surface/80 px-2 py-0.5 text-[11px] font-semibold tabular-nums">
                      {visible.filter((t) => t.status === status).length}
                    </motion.span>
                  </div>
                  <button aria-label={`เพิ่มงานใน ${meta.label}`} onClick={() => openTask({ status })} className="size-8 grid place-items-center rounded-full bg-surface/70 hover:bg-surface cursor-pointer transition active:scale-90">
                    <Plus size={15} />
                  </button>
                </div>
                <div className="space-y-2.5">
                  {nodes}
                  {list.length === 0 && !over && <div className="rounded-2xl border-2 border-dashed border-ink/10 py-8 text-center text-[12px] text-muted">ลากงานมาวางที่นี่</div>}
                </div>
                {status === 'done' && (
                  <div className="mt-3 rounded-2xl bg-surface/70 p-3">
                    <div className="text-[12px] font-semibold">ทำสำเร็จทั้งหมด {doneCount} งาน</div>
                    <div className="mt-2 flex items-end gap-1 h-8">
                      {[3, 5, 4, 7, 6, 9, Math.max(doneCount, 1)].map((v, i) => (
                        <motion.span key={i} className="flex-1 rounded-sm bg-[#2FB36B]" initial={{ height: 0 }} animate={{ height: `${Math.min(100, (v / 12) * 100)}%` }} transition={{ delay: 0.3 + i * 0.06, duration: 0.5 }} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </FadeUp>
          );
        })}
      </div>
      <p className="text-[11px] text-muted lg:hidden">บนมือถือ: ลากจากไอคอนจับ (⋮⋮) หรือแตะการ์ดเพื่อเปลี่ยนสถานะ</p>

      {drag && dragged &&
        createPortal(
          <div
            className="pointer-events-none fixed left-0 top-0 z-[70] rounded-2xl bg-pop"
            style={{
              width: drag.w,
              transform: `translate3d(${drag.x - drag.offX}px, ${drag.y - drag.offY}px, 0) rotate(3deg) scale(1.03)`,
              boxShadow: '0 24px 50px -12px rgba(5,15,60,.5), 0 0 0 2px rgba(47,111,224,.65)',
            }}
          >
            <CardBody t={dragged} />
          </div>,
          document.body,
        )}
    </div>
  );
}

function Placeholder({ h }: { h: number }) {
  return <motion.div layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl border-2 border-dashed border-accent/50 bg-surface/40" style={{ height: h }} />;
}
