import { ExternalLink, MessageCircle, Plus } from 'lucide-react';
import type { Shortcut } from '../types';
import { DEFAULT_SHORTCUTS } from '../data/mockData';
import { useApp } from '../state/store';
import { cn } from './ui';

/** ยอมรับเฉพาะ http/https เพื่อความปลอดภัย; เติม https:// ให้ถ้าพิมพ์มาแค่โดเมน */
export function normalizeUrl(raw: string): string {
  const t = raw.trim();
  if (!t) return '';
  const u = /^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`;
  return /^https?:\/\//i.test(u) ? u : '';
}

export function useShortcuts(): Shortcut[] {
  const { data } = useApp();
  return data.settings.shortcuts ?? DEFAULT_SHORTCUTS;
}

function Icon({ s }: { s: Shortcut }) {
  return s.kind === 'line' ? (
    <span className="grid place-items-center size-7 rounded-lg" style={{ background: '#06C755' }}>
      <MessageCircle size={15} className="text-white" strokeWidth={2.6} />
    </span>
  ) : (
    <span className="grid place-items-center size-7 rounded-lg bg-brand">
      <ExternalLink size={14} className="text-white" strokeWidth={2.6} />
    </span>
  );
}

export function ShortcutBar() {
  const { setSettingsOpen, toast } = useApp();
  const list = useShortcuts();
  const base = 'shrink-0 inline-flex items-center gap-2 rounded-full bg-surface border border-line pl-1.5 pr-3.5 py-1.5 text-[13px] font-semibold text-ink shadow-sm cursor-pointer transition active:scale-95 hover:bg-lav';
  return (
    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-1 px-1" aria-label="ทางลัด">
      {list.map((s) => {
        const url = normalizeUrl(s.url);
        return url ? (
          <a key={s.id} href={url} target="_blank" rel="noopener noreferrer" className={base}>
            <Icon s={s} /> {s.label}
          </a>
        ) : (
          <button key={s.id} type="button" className={cn(base, 'opacity-80')} onClick={() => { toast(`ใส่ลิงก์ "${s.label}" ในตั้งค่าก่อน`); setSettingsOpen(true); }}>
            <Icon s={s} /> {s.label}
          </button>
        );
      })}
      <button type="button" aria-label="เพิ่มทางลัด" onClick={() => setSettingsOpen(true)} className="shrink-0 grid place-items-center size-9 rounded-full bg-surface border border-line text-muted cursor-pointer hover:bg-lav active:scale-90 transition">
        <Plus size={16} />
      </button>
    </div>
  );
}
