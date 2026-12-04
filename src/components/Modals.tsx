import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, Columns3, Download, Plus, Search, Trash2, Upload, RotateCcw } from 'lucide-react';
import type { AppData, AreaId, TaskStatus, ViewId } from '../types';
import { STATUS_META } from '../data/mockData';
import { uid, useApp } from '../state/store';
import { iso, parse, toMin, TH_DAYS_SHORT, WEEK_ORDER, fmtShort } from '../lib/dates';
import { occursOn } from '../lib/schedule';
import { normalizeUrl, useShortcuts } from './Shortcuts';
import { AreaChip, AreaSelect, Button, Field, Modal, cn, inputCls } from './ui';
import { VIEWS } from './Shell';
import { fileToDataUrl } from '../lib/image';

/* ================= Event ================= */
export function EventModal() {
  const { eventDraft, closeEvent, dispatch, toast, data } = useApp();
  const open = !!eventDraft;
  const editing = !!eventDraft?.id;
  const [title, setTitle] = useState('');
  const [area, setArea] = useState<AreaId>('work');
  const [date, setDate] = useState(iso(new Date()));
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('10:00');
  const [repeatOn, setRepeatOn] = useState(false);
  const [days, setDays] = useState<number[]>([]);
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!eventDraft) return;
    setTitle(eventDraft.title ?? '');
    setArea(eventDraft.area ?? 'work');
    setDate(eventDraft.date ?? iso(new Date()));
    setStart(eventDraft.start ?? '09:00');
    setEnd(eventDraft.end ?? '10:00');
    setRepeatOn(!!eventDraft.repeat?.length);
    setDays(eventDraft.repeat ?? []);
    setNote(eventDraft.note ?? '');
    setErr('');
  }, [eventDraft]);

  const save = () => {
    if (!title.trim()) return setErr('กรุณาใส่ชื่อกิจกรรม');
    if (toMin(end) <= toMin(start)) return setErr('เวลาสิ้นสุดต้องหลังเวลาเริ่ม');
    if (repeatOn && !days.length) return setErr('เลือกวันที่ต้องการให้ซ้ำอย่างน้อย 1 วัน');
    if (!repeatOn && !date) return setErr('กรุณาเลือกวันที่');
    const ev = {
      id: eventDraft?.id ?? uid('e'),
      title: title.trim(), area, start, end, note: note.trim() || undefined,
      ...(repeatOn ? { repeat: [...days].sort() } : { date }),
    };
    dispatch({ type: editing ? 'updateEvent' : 'addEvent', e: ev });
    toast(editing ? 'บันทึกการแก้ไขแล้ว' : 'เพิ่มกิจกรรมแล้ว');
    closeEvent();
  };
  const remove = () => {
    if (!eventDraft?.id) return;
    dispatch({ type: 'deleteEvent', id: eventDraft.id });
    toast('ลบกิจกรรมแล้ว');
    closeEvent();
  };
  void data;

  return (
    <Modal
      open={open}
      onClose={closeEvent}
      title={editing ? 'แก้ไขกิจกรรม' : 'เพิ่มกิจกรรม'}
      footer={
        <>
          {editing && <Button variant="danger" onClick={remove}><Trash2 size={15} />ลบ</Button>}
          <div className="hidden sm:block flex-1" />
          <Button variant="light" className="flex-1 sm:flex-none" onClick={closeEvent}>ยกเลิก</Button>
          <Button className="flex-1 sm:flex-none" onClick={save}>บันทึก</Button>
        </>
      }
    >
      <Field label="ชื่อกิจกรรม">
        <input autoFocus className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="เช่น เตรียมแผนการสอน" onKeyDown={(e) => e.key === 'Enter' && save()} />
      </Field>
      <div className="grid grid-cols-[1fr_auto] gap-3">
        <Field group label="หมวดชีวิต"><AreaSelect value={area} onChange={setArea} /></Field>
        <Field group label="ทำซ้ำทุกสัปดาห์">
          <div className="h-11 px-3 rounded-xl bg-lav flex items-center justify-center">
            <button
              type="button"
              role="switch"
              aria-label="ทำซ้ำทุกสัปดาห์"
              aria-checked={repeatOn}
              onClick={() => setRepeatOn((v) => !v)}
              className={cn('relative h-6 w-11 rounded-full transition cursor-pointer', repeatOn ? 'bg-orange' : 'bg-muted/40')}
            >
              <span className={cn('absolute top-0.5 size-5 rounded-full bg-white shadow transition-all', repeatOn ? 'left-[22px]' : 'left-0.5')} />
            </button>
          </div>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="เริ่ม"><input type="time" className={inputCls} value={start} onChange={(e) => setStart(e.target.value)} /></Field>
        <Field label="สิ้นสุด"><input type="time" className={inputCls} value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
      </div>
      {repeatOn ? (
        <Field label="ซ้ำในวัน">
          <div className="flex gap-1.5">
            {WEEK_ORDER.map((d) => {
              const on = days.includes(d);
              return (
                <button
                  key={d} type="button"
                  onClick={() => setDays((p) => (on ? p.filter((x) => x !== d) : [...p, d]))}
                  className={cn('flex-1 rounded-lg py-2 text-xs font-semibold cursor-pointer transition active:scale-95', on ? 'bg-orange text-on-orange' : 'bg-inset text-ink')}
                >
                  {TH_DAYS_SHORT[d]}
                </button>
              );
            })}
          </div>
          {editing && <p className="mt-2 text-[11px] text-muted">การแก้ไขจะมีผลกับทุกครั้งที่ซ้ำ</p>}
        </Field>
      ) : (
        <Field label="วันที่"><input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      )}
      <Field label="บันทึก (ไม่บังคับ)"><textarea rows={2} className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      {err && <p role="alert" className="text-sm font-medium text-danger">{err}</p>}
    </Modal>
  );
}

/* ================= Task ================= */
export function TaskModal() {
  const { taskDraft, closeTask, dispatch, toast } = useApp();
  const editing = !!taskDraft?.id;
  const [title, setTitle] = useState('');
  const [area, setArea] = useState<AreaId>('work');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [due, setDue] = useState('');
  const [steps, setSteps] = useState(0);
  const [stepsDone, setStepsDone] = useState(0);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!taskDraft) return;
    setTitle(taskDraft.title ?? '');
    setArea(taskDraft.area ?? 'work');
    setStatus(taskDraft.status ?? 'todo');
    setDue(taskDraft.due ?? '');
    setSteps(taskDraft.steps ?? 0);
    setStepsDone(taskDraft.stepsDone ?? 0);
    setErr('');
  }, [taskDraft]);

  const save = () => {
    if (!title.trim()) return setErr('กรุณาใส่ชื่องาน');
    const s = Math.max(0, Math.floor(steps));
    const t = {
      id: taskDraft?.id ?? uid('t'),
      title: title.trim(), area, status,
      due: due || undefined,
      steps: s || undefined,
      stepsDone: s ? Math.min(s, Math.max(0, Math.floor(stepsDone))) : undefined,
    };
    dispatch({ type: editing ? 'updateTask' : 'addTask', t });
    toast(editing ? 'บันทึกการแก้ไขแล้ว' : 'เพิ่มงานแล้ว');
    closeTask();
  };

  return (
    <Modal
      open={!!taskDraft}
      onClose={closeTask}
      title={editing ? 'แก้ไขงาน' : 'เพิ่มงาน'}
      footer={
        <>
          {editing && (
            <Button variant="danger" onClick={() => { dispatch({ type: 'deleteTask', id: taskDraft!.id! }); toast('ลบงานแล้ว'); closeTask(); }}>
              <Trash2 size={15} />ลบ
            </Button>
          )}
          <div className="hidden sm:block flex-1" />
          <Button variant="light" className="flex-1 sm:flex-none" onClick={closeTask}>ยกเลิก</Button>
          <Button className="flex-1 sm:flex-none" onClick={save}>บันทึก</Button>
        </>
      }
    >
      <Field label="ชื่องาน">
        <input autoFocus className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} />
      </Field>
      <Field group label="หมวดชีวิต"><AreaSelect value={area} onChange={setArea} /></Field>
      <Field label="สถานะ (บนมือถือใช้ส่วนนี้ย้ายคอลัมน์ได้)">
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(STATUS_META) as TaskStatus[]).map((s) => (
            <button
              key={s} type="button" onClick={() => setStatus(s)}
              className={cn('rounded-xl px-3 py-2 text-sm font-semibold text-ink border-2 cursor-pointer transition active:scale-95', status === s ? '' : 'border-transparent opacity-70')}
              style={{ background: STATUS_META[s].bg, borderColor: status === s ? STATUS_META[s].dot : 'transparent' }}
            >
              {STATUS_META[s].label}
            </button>
          ))}
        </div>
      </Field>
      <Field label="วันครบกำหนด (ไม่บังคับ)"><input type="date" className={inputCls} value={due} onChange={(e) => setDue(e.target.value)} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="จำนวนขั้นตอน"><input type="number" min={0} className={inputCls} value={steps} onChange={(e) => setSteps(Number(e.target.value))} /></Field>
        <Field label="ทำแล้ว"><input type="number" min={0} className={inputCls} value={stepsDone} onChange={(e) => setStepsDone(Number(e.target.value))} /></Field>
      </div>
      {err && <p role="alert" className="text-sm font-medium text-danger">{err}</p>}
    </Modal>
  );
}

/* ================= Goal ================= */
export function GoalModal() {
  const { goalDraft, closeGoal, dispatch, toast } = useApp();
  const editing = !!goalDraft?.id;
  const [title, setTitle] = useState('');
  const [area, setArea] = useState<AreaId>('growth');
  const [progress, setProgress] = useState(0);
  const [target, setTarget] = useState('ภายในสิ้นปี');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!goalDraft) return;
    setTitle(goalDraft.title ?? '');
    setArea(goalDraft.area ?? 'growth');
    setProgress(goalDraft.progress ?? 0);
    setTarget(goalDraft.target ?? 'ภายในสิ้นปี');
    setErr('');
  }, [goalDraft]);

  const save = () => {
    if (!title.trim()) return setErr('กรุณาใส่ชื่อเป้าหมาย');
    dispatch({ type: 'upsertGoal', g: { id: goalDraft?.id ?? uid('g'), title: title.trim(), area, progress: Math.max(0, Math.min(100, progress)), target } });
    toast(editing ? 'บันทึกเป้าหมายแล้ว' : 'เพิ่มเป้าหมายแล้ว');
    closeGoal();
  };

  return (
    <Modal
      open={!!goalDraft}
      onClose={closeGoal}
      title={editing ? 'แก้ไขเป้าหมาย' : 'เพิ่มเป้าหมายประจำปี'}
      footer={
        <>
          {editing && <Button variant="danger" onClick={() => { dispatch({ type: 'deleteGoal', id: goalDraft!.id! }); toast('ลบเป้าหมายแล้ว'); closeGoal(); }}><Trash2 size={15} />ลบ</Button>}
          <div className="hidden sm:block flex-1" />
          <Button variant="light" className="flex-1 sm:flex-none" onClick={closeGoal}>ยกเลิก</Button>
          <Button className="flex-1 sm:flex-none" onClick={save}>บันทึก</Button>
        </>
      }
    >
      <Field label="เป้าหมาย"><input autoFocus className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} /></Field>
      <Field group label="หมวดชีวิต"><AreaSelect value={area} onChange={setArea} /></Field>
      <Field label="กำหนดเสร็จ"><input className={inputCls} value={target} onChange={(e) => setTarget(e.target.value)} /></Field>
      <Field label={`ความคืบหน้า ${progress}%`}><input type="range" min={0} max={100} step={5} value={progress} onChange={(e) => setProgress(Number(e.target.value))} className="w-full accent-[var(--brand-2)]" /></Field>
      {err && <p role="alert" className="text-sm font-medium text-danger">{err}</p>}
    </Modal>
  );
}

/* ================= Settings / Backup ================= */
export function SettingsModal() {
  const { settingsOpen, setSettingsOpen, data, dispatch, toast, resetSample, themePref, setThemePref, syncStatus, authEmail, signIn, signOut, bgMode, setBgMode, bgPhoto, setBgPhoto } = useApp();
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPw, setLoginPw] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const doLogin = async () => {
    if (!loginEmail.trim() || !loginPw) return toast('กรอกอีเมลและรหัสผ่าน');
    setLoginBusy(true);
    const err = await signIn(loginEmail, loginPw);
    setLoginBusy(false);
    if (err) toast(/invalid/i.test(err) ? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' : 'เข้าสู่ระบบไม่สำเร็จ');
    else { setLoginPw(''); toast('เข้าสู่ระบบแล้ว'); }
  };
  const photoRef = useRef<HTMLInputElement>(null);
  const shortcuts = useShortcuts();
  const setShortcuts = (list: typeof shortcuts) => dispatch({ type: 'settings', s: { shortcuts: list } });
  const fileRef = useRef<HTMLInputElement>(null);

  const [paste, setPaste] = useState('');
  const [shown, setShown] = useState('');

  const exportJson = async () => {
    const text = JSON.stringify(data);
    setShown(text);
    try {
      await navigator.clipboard.writeText(text);
      toast('คัดลอกข้อมูลสำรองแล้ว ไปวางเก็บไว้ในโน้ตได้เลย');
    } catch {
      toast('คัดลอกอัตโนมัติไม่ได้ กดคัดลอกจากช่องด้านล่างแทน');
    }
  };
  const applyImport = (text: string) => {
    try {
      const d = JSON.parse(text) as AppData;
      if (!Array.isArray(d.events) || !Array.isArray(d.tasks) || !d.settings) throw new Error('bad');
      dispatch({ type: 'replace', data: { ...d, goals: d.goals ?? [], done: d.done ?? {} } });
      toast('นำเข้าข้อมูลแล้ว');
      setPaste('');
      setSettingsOpen(false);
    } catch {
      toast('ข้อความหรือไฟล์ไม่ถูกต้อง นำเข้าไม่สำเร็จ');
    }
  };
  const importJson = async (f: File) => applyImport(await f.text());

  return (
    <Modal open={settingsOpen} onClose={() => setSettingsOpen(false)} title="ตั้งค่าและสำรองข้อมูล">
      <Field label="ธีม">
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-inset p-1">
          {([['system', 'ตามระบบ'], ['light', 'สว่าง'], ['dark', 'มืด']] as const).map(([v, l]) => (
            <button
              key={v} type="button" onClick={() => setThemePref(v)} aria-pressed={themePref === v}
              className={cn('rounded-lg py-2 text-sm font-semibold cursor-pointer transition active:scale-95', themePref === v ? 'bg-orange text-on-orange shadow-sm' : 'text-ink hover:bg-track')}
            >
              {l}
            </button>
          ))}
        </div>
      </Field>
      <Field label="พื้นหลัง">
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-inset p-1">
          {([['scene', 'ภาพภูเขา'], ['photo', 'รูปของฉัน'], ['none', 'ไม่ใช้']] as const).map(([v, l]) => (
            <button
              key={v} type="button" aria-pressed={bgMode === v}
              onClick={() => (v === 'photo' && !bgPhoto ? photoRef.current?.click() : setBgMode(v))}
              className={cn('rounded-lg py-2 text-sm font-semibold cursor-pointer transition active:scale-95', bgMode === v ? 'bg-orange text-on-orange shadow-sm' : 'text-ink hover:bg-track')}
            >
              {l}
            </button>
          ))}
        </div>
        <Button variant="light" className="mt-2 w-full" onClick={() => photoRef.current?.click()}>
          <Upload size={15} />{bgPhoto ? 'เปลี่ยนรูปพื้นหลัง' : 'เลือกรูปจากเครื่อง'}
        </Button>
        <input
          ref={photoRef} type="file" accept="image/*" hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            try {
              const url = await fileToDataUrl(f);
              const saved = setBgPhoto(url);
              setBgMode('photo');
              toast(saved ? 'ตั้งรูปพื้นหลังแล้ว' : 'ใช้รูปนี้ได้เฉพาะรอบนี้ (บันทึกลงเครื่องไม่ได้)');
            } catch {
              toast('เปิดรูปนี้ไม่ได้ ลองเลือกรูปอื่น');
            }
          }}
        />
        <p className="mt-1.5 text-[11px] text-muted">รูปจะถูกย่อและเก็บไว้ในเครื่องนี้เท่านั้น ไม่ถูกอัปโหลดไปที่อื่น</p>
      </Field>
      <div className="rounded-xl bg-inset px-3.5 py-3 mb-3.5 flex items-center gap-3">
        <span className={cn('size-2.5 rounded-full shrink-0', syncStatus === 'synced' ? 'bg-[#22C55E]' : syncStatus === 'saving' || syncStatus === 'connecting' ? 'bg-orange animate-pulse' : syncStatus === 'error' ? 'bg-danger' : 'bg-muted')} />
        <div className="min-w-0">
          <div className="text-sm font-semibold">
            {{ synced: 'ซิงก์ข้อมูลแล้ว', saving: 'กำลังบันทึกขึ้นคลาวด์…', connecting: 'กำลังเชื่อมต่อ…', error: 'ซิงก์ไม่สำเร็จ', off: 'เก็บเฉพาะในเครื่องนี้' }[syncStatus]}
          </div>
          <div className="text-[11px] text-muted">
            {authEmail ? `ล็อกอินอยู่ · ${authEmail} (รูปพื้นหลังและธีมอยู่เฉพาะเครื่อง)` : 'เข้าสู่ระบบด้านล่างเพื่อซิงก์ข้ามเครื่อง'}
          </div>
        </div>
      </div>
      {authEmail === null && (
        <div className="rounded-xl bg-inset px-3.5 py-3 mb-3.5 space-y-2">
          <div className="text-sm font-semibold">เข้าสู่ระบบ</div>
          <input type="email" autoComplete="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="อีเมล" className={inputCls} />
          <input type="password" autoComplete="current-password" value={loginPw} onChange={(e) => setLoginPw(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void doLogin()} placeholder="รหัสผ่าน" className={inputCls} />
          <Button onClick={() => void doLogin()} disabled={loginBusy} className="w-full">{loginBusy ? 'กำลังเข้าสู่ระบบ…' : 'เข้าสู่ระบบ'}</Button>
        </div>
      )}
      {authEmail && (
        <div className="mb-3.5">
          <Button variant="light" onClick={() => void signOut()}>ออกจากระบบ</Button>
        </div>
      )}
      <Field group label="ทางลัด (LINE / เว็บหลังบ้านใบงาน)">
        <div className="space-y-2">
          {shortcuts.map((sc) => (
            <div key={sc.id} className="rounded-xl bg-inset p-2 flex items-center gap-2">
              <div className="flex-1 min-w-0 space-y-1.5">
                <input className={inputCls} aria-label="ชื่อทางลัด" value={sc.label} placeholder="ชื่อ" onChange={(e) => setShortcuts(shortcuts.map((x) => (x.id === sc.id ? { ...x, label: e.target.value } : x)))} />
                <input className={inputCls} aria-label="ลิงก์" inputMode="url" value={sc.url} placeholder="https://..." onChange={(e) => setShortcuts(shortcuts.map((x) => (x.id === sc.id ? { ...x, url: e.target.value } : x)))} onBlur={(e) => setShortcuts(shortcuts.map((x) => (x.id === sc.id ? { ...x, url: normalizeUrl(e.target.value) || e.target.value.trim() } : x)))} />
              </div>
              <button type="button" aria-label="ลบทางลัด" onClick={() => setShortcuts(shortcuts.filter((x) => x.id !== sc.id))} className="size-9 shrink-0 grid place-items-center rounded-full hover:bg-track text-danger cursor-pointer"><Trash2 size={16} /></button>
            </div>
          ))}
          <Button variant="light" className="w-full" onClick={() => setShortcuts([...shortcuts, { id: uid('sc'), label: '', url: '', kind: 'web' }])}><Plus size={15} />เพิ่มทางลัด</Button>
        </div>
        <p className="mt-1.5 text-[11px] text-muted">ทางลัดจะแสดงในหน้า "วันนี้" กดแล้วเปิดในแท็บใหม่ ใช้ได้เฉพาะลิงก์ http/https</p>
      </Field>
      <Field label="ชื่อที่ให้เรียก"><input className={inputCls} value={data.settings.name} onChange={(e) => dispatch({ type: 'settings', s: { name: e.target.value } })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="เวลาตื่น"><input type="time" className={inputCls} value={data.settings.wake} onChange={(e) => dispatch({ type: 'settings', s: { wake: e.target.value } })} /></Field>
        <Field label="เวลานอน"><input type="time" className={inputCls} value={data.settings.sleep} onChange={(e) => dispatch({ type: 'settings', s: { sleep: e.target.value } })} /></Field>
      </div>
      <div className="rounded-xl bg-butter px-3.5 py-3 text-[13px] leading-relaxed mb-3">
        ข้อมูลถูกเก็บในเบราว์เซอร์เครื่องนี้ หากล้างข้อมูลเบราว์เซอร์ ข้อมูลจะหาย ควรกดสำรองข้อมูลเป็นระยะ แล้วใช้ข้อความสำรองนี้ย้ายข้อมูลระหว่างมือถือกับคอมพิวเตอร์ได้
      </div>
      <div className="grid gap-2">
        <Button variant="light" onClick={exportJson}><Download size={15} />คัดลอกข้อมูลสำรอง</Button>
        {shown && <textarea readOnly rows={3} value={shown} onFocus={(e) => e.currentTarget.select()} className={inputCls + ' text-[11px] font-mono'} />}
        <Field label="นำเข้า: วางข้อความสำรองที่นี่">
          <textarea rows={3} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="วางข้อความที่คัดลอกไว้" className={inputCls + ' text-[11px] font-mono'} />
        </Field>
        <Button variant="light" disabled={!paste.trim()} onClick={() => applyImport(paste)}><Upload size={15} />นำเข้าจากข้อความที่วาง</Button>
        <Button variant="light" onClick={() => fileRef.current?.click()}><Upload size={15} />นำเข้าจากไฟล์</Button>
        <input ref={fileRef} type="file" accept="application/json,.json,.txt" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) importJson(f); e.target.value = ''; }} />
        <Button variant="danger" onClick={() => { resetSample(); setSettingsOpen(false); }}><RotateCcw size={15} />คืนค่าข้อมูลตัวอย่าง</Button>
      </div>
    </Modal>
  );
}

/* ================= Command palette (Ctrl K) ================= */
export function CommandPalette() {
  const { paletteOpen, setPaletteOpen, data, setView, setDate, openTask, openEvent } = useApp();
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(!paletteOpen);
      } else if (e.key === 'Escape') setPaletteOpen(false);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [paletteOpen, setPaletteOpen]);

  useEffect(() => {
    if (paletteOpen) {
      setQ('');
      setIdx(0);
    }
  }, [paletteOpen]);

  type Item = { key: string; label: string; sub: string; kind: 'view' | 'event' | 'task'; run: () => void; area?: AreaId; view?: ViewId };
  const items = useMemo<Item[]>(() => {
    const s = q.trim().toLowerCase();
    const list: Item[] = [];
    VIEWS.forEach((v) => {
      if (!s || v.label.toLowerCase().includes(s)) list.push({ key: `v-${v.id}`, label: `ไปที่ ${v.label}`, sub: 'หน้าจอ', kind: 'view', view: v.id, run: () => setView(v.id) });
    });
    if (s) {
      data.tasks.filter((t) => t.title.toLowerCase().includes(s)).slice(0, 6).forEach((t) =>
        list.push({ key: `t-${t.id}`, label: t.title, sub: `งาน · ${STATUS_META[t.status].label}`, kind: 'task', area: t.area, run: () => { setView('board'); openTask(t); } }),
      );
      data.events.filter((e) => e.title.toLowerCase().includes(s)).slice(0, 8).forEach((e) =>
        list.push({
          key: `e-${e.id}`, label: e.title, kind: 'event', area: e.area,
          sub: `${e.start}–${e.end} · ${e.repeat?.length ? 'ซ้ำทุกสัปดาห์' : e.date ? fmtShort(parse(e.date)) : ''}`,
          run: () => { if (e.date && !e.repeat?.length) { setDate(parse(e.date)); setView('today'); } openEvent(e); },
        }),
      );
    }
    return list.slice(0, 12);
  }, [q, data.tasks, data.events, setView, setDate, openTask, openEvent]);

  const run = (i: Item | undefined) => {
    if (!i) return;
    setPaletteOpen(false);
    i.run();
  };
  void occursOn;

  return (
    <AnimatePresence>
      {paletteOpen && (
        <motion.div className="fixed inset-0 z-[55] flex items-start justify-center pt-[12vh] px-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-[#050816]/55 backdrop-blur-[3px]" onClick={() => setPaletteOpen(false)} />
          <motion.div
            className="relative w-full max-w-lg rounded-[20px] bg-pop border border-line shadow-2xl overflow-hidden"
            initial={{ y: -14, opacity: 0, scale: 0.98 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -10, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          >
            <div className="flex items-center gap-2 px-4 border-b border-line">
              <Search size={17} className="text-muted" />
              <input
                autoFocus value={q} onChange={(e) => { setQ(e.target.value); setIdx(0); }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(items.length - 1, i + 1)); }
                  if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
                  if (e.key === 'Enter') run(items[idx]);
                }}
                placeholder="ค้นหากิจกรรม งาน หรือไปยังหน้าจอ..."
                className="flex-1 py-4 text-[15px] outline-none bg-transparent"
              />
              <kbd className="rounded-md bg-lav px-1.5 py-0.5 text-[10px] font-semibold">Esc</kbd>
            </div>
            <div className="max-h-[50vh] overflow-y-auto p-2">
              {items.length === 0 && <div className="px-3 py-8 text-center text-sm text-muted">ไม่พบรายการที่ตรงกับ “{q}”</div>}
              {items.map((it, i) => (
                <button
                  key={it.key} onMouseEnter={() => setIdx(i)} onClick={() => run(it)}
                  className={cn('w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left cursor-pointer', i === idx && 'bg-lav')}
                >
                  <span className="grid place-items-center size-8 rounded-lg bg-surface shadow-sm">
                    {it.kind === 'task' ? <Columns3 size={15} /> : it.kind === 'event' ? <CalendarDays size={15} /> : <Search size={15} />}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-semibold truncate">{it.label}</span>
                    <span className="block text-[11px] text-muted truncate">{it.sub}</span>
                  </span>
                  {it.area && <AreaChip area={it.area} small />}
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
