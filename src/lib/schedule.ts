import type { AppData, AreaId, LifeEvent, Task } from '../types';
import { parse, toMin } from './dates';

export const doneKey = (id: string, date: string) => `${id}|${date}`;

export const occursOn = (e: LifeEvent, date: string) =>
  e.repeat?.length ? e.repeat.includes(parse(date).getDay()) && !e.skip?.includes(date) : e.date === date;

export const eventMinutes = (e: LifeEvent) => Math.max(0, toMin(e.end) - toMin(e.start));

export function eventsOn(events: LifeEvent[], date: string, area: AreaId | null): LifeEvent[] {
  return events
    .filter((e) => occursOn(e, date) && (!area || e.area === area))
    .sort((a, b) => toMin(a.start) - toMin(b.start) || toMin(a.end) - toMin(b.end));
}

export const tasksDueOn = (tasks: Task[], date: string, area: AreaId | null) =>
  tasks.filter((t) => t.due === date && (!area || t.area === area));

/** รวมนาทีที่ถูกจองจริง (ไม่นับซ้ำเมื่อซ้อนทับกัน) */
export function busyMinutes(evs: LifeEvent[]): number {
  const iv = evs.map((e) => [toMin(e.start), toMin(e.end)] as const).sort((a, b) => a[0] - b[0]);
  let total = 0;
  let curS = -1;
  let curE = -1;
  for (const [s, e] of iv) {
    if (s > curE) {
      if (curE > curS) total += curE - curS;
      curS = s;
      curE = e;
    } else if (e > curE) curE = e;
  }
  if (curE > curS) total += curE - curS;
  return total;
}

export function minutesByArea(evs: LifeEvent[]): Record<AreaId, number> {
  const r: Record<AreaId, number> = { work: 0, health: 0, family: 0, money: 0, growth: 0, rest: 0 };
  evs.forEach((e) => (r[e.area] += eventMinutes(e)));
  return r;
}

export interface Placed {
  ev: LifeEvent;
  lane: number;
  lanes: number;
}

/** จัดช่องซ้อนกันของกิจกรรมในวันเดียว */
export function layoutDay(evs: LifeEvent[]): Placed[] {
  const sorted = [...evs].sort((a, b) => toMin(a.start) - toMin(b.start));
  const out: Placed[] = [];
  let cluster: Placed[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;
  const flush = () => {
    cluster.forEach((p) => (p.lanes = laneEnds.length));
    out.push(...cluster);
    cluster = [];
    laneEnds = [];
  };
  for (const ev of sorted) {
    const s = toMin(ev.start);
    const e = Math.max(toMin(ev.end), s + 20);
    if (cluster.length && s >= clusterEnd) flush();
    let lane = laneEnds.findIndex((end) => end <= s);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(e);
    } else laneEnds[lane] = e;
    clusterEnd = cluster.length ? Math.max(clusterEnd, e) : e;
    cluster.push({ ev, lane, lanes: 1 });
  }
  flush();
  return out;
}

export const countDone = (data: AppData, date: string, evs: LifeEvent[]) =>
  evs.filter((e) => data.done[doneKey(e.id, date)]).length;
