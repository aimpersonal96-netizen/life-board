import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import type { AppData, AreaId, Expense, Goal, Habit, LifeEvent, Task, TaskStatus, ViewId } from '../types';
import { buildSample } from '../data/mockData';
import { storage } from '../lib/storage';
import { openCloud, type Cloud } from '../lib/cloud';
import { supabase } from '../lib/supabase';

type Action =
  | { type: 'addEvent'; e: LifeEvent }
  | { type: 'updateEvent'; e: LifeEvent }
  | { type: 'deleteEvent'; id: string }
  | { type: 'toggleDone'; key: string }
  | { type: 'addTask'; t: Task }
  | { type: 'updateTask'; t: Task }
  | { type: 'deleteTask'; id: string }
  | { type: 'moveTask'; id: string; status: TaskStatus; index?: number }
  | { type: 'upsertGoal'; g: Goal }
  | { type: 'deleteGoal'; id: string }
  | { type: 'settings'; s: Partial<AppData['settings']> }
  | { type: 'upsertExpense'; x: Expense }
  | { type: 'deleteExpense'; id: string }
  | { type: 'upsertHabit'; h: Habit }
  | { type: 'deleteHabit'; id: string }
  | { type: 'toggleHabit'; key: string }
  | { type: 'replace'; data: AppData };

function reducer(state: AppData, a: Action): AppData {
  switch (a.type) {
    case 'addEvent':
      return { ...state, events: [...state.events, a.e] };
    case 'updateEvent':
      return { ...state, events: state.events.map((e) => (e.id === a.e.id ? a.e : e)) };
    case 'deleteEvent':
      return { ...state, events: state.events.filter((e) => e.id !== a.id) };
    case 'toggleDone': {
      const done = { ...state.done };
      if (done[a.key]) delete done[a.key];
      else done[a.key] = true;
      return { ...state, done };
    }
    case 'addTask':
      return { ...state, tasks: [...state.tasks, a.t] };
    case 'updateTask':
      return { ...state, tasks: state.tasks.map((t) => (t.id === a.t.id ? a.t : t)) };
    case 'deleteTask':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== a.id) };
    case 'moveTask': {
      const t = state.tasks.find((x) => x.id === a.id);
      if (!t) return state;
      const rest = state.tasks.filter((x) => x.id !== a.id);
      const moved: Task = { ...t, status: a.status };
      if (a.status === 'done' && t.steps) moved.stepsDone = t.steps;
      const inCol = rest.filter((x) => x.status === a.status);
      let pos: number;
      if (a.index === undefined || a.index >= inCol.length) {
        pos = inCol.length ? rest.indexOf(inCol[inCol.length - 1]) + 1 : rest.length;
      } else pos = rest.indexOf(inCol[a.index]);
      rest.splice(pos, 0, moved);
      return { ...state, tasks: rest };
    }
    case 'upsertGoal': {
      const has = state.goals.some((g) => g.id === a.g.id);
      return { ...state, goals: has ? state.goals.map((g) => (g.id === a.g.id ? a.g : g)) : [...state.goals, a.g] };
    }
    case 'deleteGoal':
      return { ...state, goals: state.goals.filter((g) => g.id !== a.id) };
    case 'settings':
      return { ...state, settings: { ...state.settings, ...a.s } };
    case 'upsertExpense': {
      const has = state.expenses.some((x) => x.id === a.x.id);
      return { ...state, expenses: has ? state.expenses.map((x) => (x.id === a.x.id ? a.x : x)) : [...state.expenses, a.x] };
    }
    case 'deleteExpense':
      return { ...state, expenses: state.expenses.filter((x) => x.id !== a.id) };
    case 'upsertHabit': {
      const has = state.habits.some((h) => h.id === a.h.id);
      return { ...state, habits: has ? state.habits.map((h) => (h.id === a.h.id ? a.h : h)) : [...state.habits, a.h] };
    }
    case 'deleteHabit': {
      const prefix = `${a.id}|`;
      const habitLog = Object.fromEntries(Object.entries(state.habitLog).filter(([k]) => !k.startsWith(prefix)));
      return { ...state, habits: state.habits.filter((h) => h.id !== a.id), habitLog };
    }
    case 'toggleHabit': {
      const habitLog = { ...state.habitLog };
      if (habitLog[a.key]) delete habitLog[a.key];
      else habitLog[a.key] = true;
      return { ...state, habitLog };
    }
    case 'replace':
      return a.data;
    default:
      return state;
  }
}

export type ThemePref = 'system' | 'light' | 'dark';
export type SyncStatus = 'off' | 'connecting' | 'synced' | 'saving' | 'error';
export type BgMode = 'scene' | 'photo' | 'none';
const BG_MODE_KEY = 'life-board-bg-mode';
const BG_PHOTO_KEY = 'life-board-bg-photo';
const THEME_KEY = 'life-board-theme';

export interface ToastItem {
  id: number;
  text: string;
}

export interface EventDraft extends Partial<LifeEvent> {}
export interface TaskDraft extends Partial<Task> {}

interface Ctx {
  data: AppData;
  dispatch: (a: Action) => void;
  view: ViewId;
  setView: (v: ViewId) => void;
  date: Date;
  setDate: (d: Date) => void;
  areaFilter: AreaId | null;
  setAreaFilter: (a: AreaId | null) => void;
  toast: (text: string) => void;
  toasts: ToastItem[];
  // modals
  eventDraft: EventDraft | null;
  openEvent: (d?: EventDraft) => void;
  closeEvent: () => void;
  taskDraft: TaskDraft | null;
  openTask: (d?: TaskDraft) => void;
  closeTask: () => void;
  goalDraft: Partial<Goal> | null;
  openGoal: (d?: Partial<Goal>) => void;
  closeGoal: () => void;
  expenseDraft: Partial<Expense> | null;
  openExpense: (d?: Partial<Expense>) => void;
  closeExpense: () => void;
  habitDraft: Partial<Habit> | null;
  openHabit: (d?: Partial<Habit>) => void;
  closeHabit: () => void;
  settingsOpen: boolean;
  setSettingsOpen: (b: boolean) => void;
  paletteOpen: boolean;
  setPaletteOpen: (b: boolean) => void;
  resetSample: () => void;
  themePref: ThemePref;
  setThemePref: (t: ThemePref) => void;
  theme: 'light' | 'dark';
  syncStatus: SyncStatus;
  /** อีเมลที่ล็อกอินอยู่ (null = ยังไม่ได้ล็อกอิน, undefined = กำลังตรวจสอบ) */
  authEmail: string | null | undefined;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  bgMode: BgMode;
  setBgMode: (m: BgMode) => void;
  bgPhoto: string | null;
  /** คืน true ถ้าบันทึกลงเครื่องสำเร็จ */
  setBgPhoto: (url: string | null) => boolean;
}

const AppCtx = createContext<Ctx | null>(null);

export const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(reducer, undefined, () => storage.load() ?? buildSample());
  const [view, setView] = useState<ViewId>('today');
  const [date, setDate] = useState(() => new Date());
  const [areaFilter, setAreaFilter] = useState<AreaId | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [eventDraft, setEventDraft] = useState<EventDraft | null>(null);
  const [taskDraft, setTaskDraft] = useState<TaskDraft | null>(null);
  const [goalDraft, setGoalDraft] = useState<Partial<Goal> | null>(null);
  const [expenseDraft, setExpenseDraft] = useState<Partial<Expense> | null>(null);
  const [habitDraft, setHabitDraft] = useState<Partial<Habit> | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const toastId = useRef(0);

  const [themePref, setThemePref] = useState<ThemePref>(() => {
    try {
      const v = localStorage.getItem(THEME_KEY);
      return v === 'light' || v === 'dark' ? v : 'system';
    } catch {
      return 'system';
    }
  });
  const [sysDark, setSysDark] = useState(() => (typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)').matches : false));
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const h = (e: MediaQueryListEvent) => setSysDark(e.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  const [bgMode, setBgModeState] = useState<BgMode>(() => {
    try {
      const v = localStorage.getItem(BG_MODE_KEY);
      return v === 'photo' || v === 'none' ? v : 'scene';
    } catch {
      return 'scene';
    }
  });
  const [bgPhoto, setBgPhotoState] = useState<string | null>(() => {
    try {
      return localStorage.getItem(BG_PHOTO_KEY);
    } catch {
      return null;
    }
  });
  const setBgMode = useCallback((m: BgMode) => {
    setBgModeState(m);
    try {
      localStorage.setItem(BG_MODE_KEY, m);
    } catch {
      /* ignore */
    }
  }, []);
  const setBgPhoto = useCallback((url: string | null) => {
    setBgPhotoState(url);
    try {
      if (url) localStorage.setItem(BG_PHOTO_KEY, url);
      else localStorage.removeItem(BG_PHOTO_KEY);
      return true;
    } catch {
      return false;
    }
  }, []);
  const theme: 'light' | 'dark' = themePref === 'system' ? (sysDark ? 'dark' : 'light') : themePref;
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#070b1a' : '#eaf1fb');
    try {
      if (themePref === 'system') localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, themePref);
    } catch {
      /* ignore */
    }
  }, [theme, themePref]);

  // ---- ซิงก์ข้อมูลข้ามเครื่อง (คลาวด์ส่วนตัว) ----
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('connecting');
  const [auth, setAuth] = useState<{ id: string; email: string } | null | undefined>(undefined);
  const cloudRef = useRef<Cloud | null>(null);
  const firstRun = useRef(true);
  const fromRemote = useRef(false);
  const knownTs = useRef(storage.getTs());
  const saveTimer = useRef<number>(0);
  const dataRef = useRef(data);
  dataRef.current = data;

  const upload = useCallback(async (d: AppData, ts: number) => {
    const c = cloudRef.current;
    if (!c) return;
    setSyncStatus('saving');
    try {
      await c.save(d, ts);
      setSyncStatus('synced');
    } catch {
      setSyncStatus('error');
    }
  }, []);

  useEffect(() => {
    storage.save(data);
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    if (fromRemote.current) {
      fromRemote.current = false;
      return;
    }
    const ts = Date.now();
    knownTs.current = ts;
    storage.setTs(ts);
    if (cloudRef.current) {
      window.clearTimeout(saveTimer.current);
      saveTimer.current = window.setTimeout(() => void upload(dataRef.current, ts), 900);
    }
  }, [data, upload]);

  useEffect(() => {
    const toAuth = (u?: { id: string; email?: string } | null) => (u ? { id: u.id, email: u.email ?? '' } : null);
    supabase.auth.getSession().then(({ data: s }) => setAuth(toAuth(s.session?.user)));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setAuth((prev) => {
        const next = toAuth(session?.user);
        return prev?.id === next?.id ? prev : next;
      });
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return error ? error.message : null;
  }, []);
  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const authId = auth === undefined ? undefined : auth?.id ?? null;
  useEffect(() => {
    let off = () => {};
    let alive = true;
    if (authId === undefined) {
      setSyncStatus('connecting');
      return;
    }
    if (authId === null) {
      cloudRef.current = null;
      setSyncStatus('off');
      return;
    }
    (async () => {
      const cloud = openCloud(authId);
      setSyncStatus('connecting');
      try {
        const remote = await cloud.load();
        if (!alive) return;
        cloudRef.current = cloud;
        const localTs = storage.getTs();
        if (remote && remote.updatedAt > localTs) {
          knownTs.current = remote.updatedAt;
          storage.setTs(remote.updatedAt);
          fromRemote.current = true;
          dispatch({ type: 'replace', data: remote.data });
          setSyncStatus('synced');
        } else {
          const ts = localTs || Date.now();
          knownTs.current = ts;
          storage.setTs(ts);
          await upload(dataRef.current, ts);
        }
        off = cloud.subscribe((p) => {
          if (p.updatedAt > knownTs.current) {
            knownTs.current = p.updatedAt;
            storage.setTs(p.updatedAt);
            fromRemote.current = true;
            dispatch({ type: 'replace', data: p.data });
          }
        });
      } catch {
        setSyncStatus('error');
      }
    })();
    return () => {
      alive = false;
      cloudRef.current = null;
      off();
    };
  }, [upload, authId]);

  const toast = useCallback((text: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, text }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  }, []);

  const resetSample = useCallback(() => {
    dispatch({ type: 'replace', data: buildSample() });
    toast('คืนค่าข้อมูลตัวอย่างแล้ว');
  }, [toast]);

  const value = useMemo<Ctx>(
    () => ({
      data, dispatch, view, setView, date, setDate, areaFilter, setAreaFilter, toast, toasts,
      eventDraft, openEvent: (d = {}) => setEventDraft(d), closeEvent: () => setEventDraft(null),
      taskDraft, openTask: (d = {}) => setTaskDraft(d), closeTask: () => setTaskDraft(null),
      goalDraft, openGoal: (d = {}) => setGoalDraft(d), closeGoal: () => setGoalDraft(null),
      expenseDraft, openExpense: (d = {}) => setExpenseDraft(d), closeExpense: () => setExpenseDraft(null),
      habitDraft, openHabit: (d = {}) => setHabitDraft(d), closeHabit: () => setHabitDraft(null),
      settingsOpen, setSettingsOpen, paletteOpen, setPaletteOpen, resetSample,
      themePref, setThemePref, theme, syncStatus, authEmail: auth === undefined ? undefined : auth?.email ?? null, signIn, signOut, bgMode, setBgMode, bgPhoto, setBgPhoto,
    }),
    [data, view, date, areaFilter, toast, toasts, eventDraft, taskDraft, goalDraft, expenseDraft, habitDraft, settingsOpen, paletteOpen, resetSample, themePref, theme, syncStatus, auth, signIn, signOut, bgMode, setBgMode, bgPhoto, setBgPhoto],
  );

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp must be used inside AppProvider');
  return c;
}
