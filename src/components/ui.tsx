import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Coffee, GraduationCap, HeartPulse, Home, Sprout, Wallet, X, type LucideIcon } from 'lucide-react';
import type { AreaId } from '../types';
import { AREAS } from '../data/mockData';
import { useApp } from '../state/store';
import logoUrl from '../assets/logo.png';

export const cn = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

export const AREA_ICON: Record<AreaId, LucideIcon> = {
  work: GraduationCap,
  health: HeartPulse,
  family: Home,
  money: Wallet,
  growth: Sprout,
  rest: Coffee,
};

/* ---------- Button (press scale + ripple) ---------- */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'dark' | 'light' | 'ghost' | 'danger' };
export function Button({ variant = 'dark', className, children, onClick, ...rest }: BtnProps) {
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const styles = {
    dark: 'bg-[image:linear-gradient(150deg,#FFB300,#FF6A00)] text-on-orange shadow-[0_6px_16px_-8px_rgba(255,106,0,.8)] hover:brightness-105',
    light: 'bg-surface text-ink border border-line hover:bg-lav',
    ghost: 'bg-transparent text-ink hover:bg-track',
    danger: 'bg-danger-soft text-danger hover:brightness-95',
  }[variant];
  return (
    <button
      {...rest}
      onClick={(e) => {
        const b = e.currentTarget.getBoundingClientRect();
        const id = Date.now() + Math.random();
        setRipples((r) => [...r, { id, x: e.clientX - b.left, y: e.clientY - b.top }]);
        window.setTimeout(() => setRipples((r) => r.filter((i) => i.id !== id)), 600);
        onClick?.(e);
      }}
      className={cn(
        'relative overflow-hidden whitespace-nowrap inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 active:scale-[.95] disabled:opacity-40 disabled:pointer-events-none cursor-pointer select-none',
        styles,
        className,
      )}
    >
      {children}
      {ripples.map((r) => (
        <span key={r.id} className="ripple" style={{ left: r.x, top: r.y }} />
      ))}
    </button>
  );
}

/* ---------- Chips ---------- */
export function AreaChip({ area, small }: { area: AreaId; small?: boolean }) {
  const a = AREAS[area];
  const Icon = AREA_ICON[area];
  return (
    <span
      className={cn('inline-flex items-center gap-1 rounded-full font-medium text-ink', small ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs')}
      style={{ background: a.bg }}
    >
      <Icon size={small ? 11 : 13} style={{ color: a.dot }} strokeWidth={2.4} />
      {a.label}
    </span>
  );
}

export function AreaPicker({ value, onChange }: { value: AreaId; onChange: (a: AreaId) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {(Object.keys(AREAS) as AreaId[]).map((id) => {
        const a = AREAS[id];
        const Icon = AREA_ICON[id];
        const on = value === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-ink border-2 transition cursor-pointer active:scale-95',
              on ? 'shadow-sm' : 'border-transparent opacity-70 hover:opacity-100',
            )}
            style={{ background: a.bg, borderColor: on ? a.dot : 'transparent' }}
          >
            <Icon size={13} style={{ color: a.dot }} strokeWidth={2.4} />
            {a.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Area select (กดแล้วแสดงรายการให้เลือก) ---------- */
export function AreaSelect({ value, onChange }: { value: AreaId; onChange: (a: AreaId) => void }) {
  const [open, setOpen] = useState(false);
  const a = AREAS[value];
  const Icon = AREA_ICON[value];
  return (
    <div className="relative">
      {open && <button type="button" aria-hidden tabIndex={-1} className="fixed inset-0 z-10 cursor-default" onClick={() => setOpen(false)} />}
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative z-20 w-full h-11 flex items-center gap-2 rounded-xl border border-line px-3 text-sm font-semibold text-ink cursor-pointer transition active:scale-[.98]"
        style={{ background: a.bg }}
      >
        <Icon size={16} style={{ color: a.dot }} strokeWidth={2.4} />
        <span className="flex-1 text-left truncate">{a.label}</span>
        <ChevronDown size={16} className={cn('text-muted transition-transform', open && 'rotate-180')} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="absolute z-30 left-0 right-0 top-[calc(100%+6px)] rounded-xl border border-line bg-pop p-1.5 shadow-2xl"
          >
            {(Object.keys(AREAS) as AreaId[]).map((id) => {
              const x = AREAS[id];
              const I = AREA_ICON[id];
              const on = id === value;
              return (
                <li key={id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={on}
                    onClick={() => { onChange(id); setOpen(false); }}
                    className={cn('w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-ink cursor-pointer hover:bg-track', on && 'bg-track')}
                  >
                    <span className="grid place-items-center size-7 rounded-lg" style={{ background: x.bg }}>
                      <I size={15} style={{ color: x.dot }} strokeWidth={2.4} />
                    </span>
                    <span className="flex-1 text-left">{x.label}</span>
                    {on && <Check size={15} className="text-brand-2" strokeWidth={3} />}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- Motion helpers ---------- */
export function FadeUp({ i = 0, className, children }: { i?: number; className?: string; children: ReactNode }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.5, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* ---------- Progress ring ---------- */
export function Ring({ value, size = 56, stroke = 6, color = 'var(--orange)', children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: 'var(--track)' }} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: color }} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - v) }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-center leading-none">{children}</div>
    </div>
  );
}

/* ---------- Mascot (ตัวการ์ตูนแบบสติกเกอร์) ---------- */
const MASCOT_FILES = import.meta.glob('../assets/mascot/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
export type MascotPose =
  | 'star' | 'clap' | 'tired' | 'thanks' | 'papers' | 'board' | 'duty' | 'watch'
  | 'wai' | 'school' | 'bag' | 'pe' | 'note' | 'holiday' | 'announce';
const mascotSrc = (p: MascotPose) => MASCOT_FILES[`../assets/mascot/${p}.webp`];

export function Mascot({ size = 44, pose = 'wai', className }: { size?: number; pose?: MascotPose; className?: string }) {
  return (
    <img
      src={mascotSrc(pose)}
      alt=""
      draggable={false}
      className={cn('mascot shrink-0 object-contain select-none drop-shadow-[0_6px_10px_rgba(0,0,0,.25)]', className)}
      style={{ height: size, width: 'auto', maxWidth: size * 1.3 }}
    />
  );
}

/* ---------- Modal ---------- */
export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-[#050816]/55 backdrop-blur-[3px]" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-label={title}
            className={cn('relative w-full bg-pop border border-line shadow-2xl rounded-t-[26px] sm:rounded-[22px] max-h-[92vh] flex flex-col', wide ? 'sm:max-w-xl' : 'sm:max-w-md')}
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          >
            <div className="flex items-center justify-between px-5 pt-5 pb-3">
              <h2 className="text-lg font-bold">{title}</h2>
              <button onClick={onClose} aria-label="ปิด" className="grid place-items-center size-9 rounded-full hover:bg-track cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <div className="px-5 pb-4 overflow-y-auto overflow-x-hidden">{children}</div>
            {footer && <div className="px-5 py-4 border-t border-line flex items-center gap-2 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export const inputCls =
  'block w-full min-w-0 max-w-full appearance-none [&:is(input)]:h-11 [&::-webkit-date-and-time-value]:text-left rounded-xl border border-line bg-inset px-3 py-2.5 text-sm text-ink outline-none focus:border-orange focus:ring-2 focus:ring-orange/30 transition';

export function Field({ label, children, group }: { label: string; children: ReactNode; group?: boolean }) {
  const Tag = group ? 'div' : 'label';
  return (
    <Tag className="block min-w-0 mb-3.5">
      <span className="block text-xs font-semibold text-muted mb-1.5">{label}</span>
      {children}
    </Tag>
  );
}

/* ---------- Toasts ---------- */
export function Toasts() {
  const { toasts } = useApp();
  return (
    <div className="fixed left-0 right-0 bottom-24 lg:bottom-8 z-[60] flex flex-col items-center gap-2 pointer-events-none px-4">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ y: 30, opacity: 0, scale: 0.95 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="flex items-center gap-2 rounded-full bg-toast text-white border border-line pl-2 pr-4 py-2 text-sm shadow-xl"
          >
            <span className="grid place-items-center size-5 rounded-full bg-[#22C55E]">
              <Check size={13} strokeWidth={3} />
            </span>
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ---------- Brand logo tile (พื้นขาวเสมอ เพื่อให้เห็นตัว C สีน้ำเงินทั้งสองโหมด) ---------- */
export function LogoTile({ className }: { className?: string }) {
  return (
    <div className={cn('grid place-items-center rounded-xl p-1.5 shadow-sm border border-black/5', className)} style={{ background: '#fff' }}>
      <img src={logoUrl} alt="AiM" draggable={false} className="size-full object-contain" />
    </div>
  );
}
