import type { AppData } from '../types';
import { parseData } from './storage';
import { supabase } from './supabase';

/**
 * ซิงก์ข้อมูลข้ามเครื่องผ่าน Supabase (ตาราง life_board 1 แถวต่อผู้ใช้)
 * ป้องกันด้วย Row Level Security: ผู้ใช้เห็นและแก้ได้เฉพาะแถวของตัวเอง
 */
export interface CloudPayload {
  data: AppData;
  updatedAt: number;
}
export interface Cloud {
  load(): Promise<CloudPayload | null>;
  save(data: AppData, updatedAt: number): Promise<void>;
  subscribe(cb: (p: CloudPayload) => void): () => void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = { json?: unknown; updated_at?: unknown } | null | undefined | any;

function readRow(r: Row): CloudPayload | null {
  if (!r || typeof r.json !== 'string') return null;
  const data = parseData(r.json);
  return data ? { data, updatedAt: Number(r.updated_at) || 0 } : null;
}

export function openCloud(userId: string): Cloud {
  return {
    async load() {
      const { data, error } = await supabase.from('life_board').select('json, updated_at').eq('user_id', userId).maybeSingle();
      if (error) throw error;
      return readRow(data);
    },
    async save(data, updatedAt) {
      const { error } = await supabase
        .from('life_board')
        .upsert({ user_id: userId, json: JSON.stringify(data), updated_at: updatedAt });
      if (error) throw error;
    },
    subscribe(cb) {
      const ch = supabase
        .channel(`life-board-${userId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'life_board', filter: `user_id=eq.${userId}` }, (payload) => {
          const p = readRow(payload.new);
          if (p) cb(p);
        })
        .subscribe();
      return () => void supabase.removeChannel(ch);
    },
  };
}
