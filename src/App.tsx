import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AppProvider, useApp } from './state/store';
import { BottomNav, Header, Sidebar } from './components/Shell';
import { CommandPalette, EventModal, GoalModal, SettingsModal, TaskModal } from './components/Modals';
import { Toasts } from './components/ui';
import { Scenery } from './components/Scenery';
import { TodayView } from './views/TodayView';
import { WeekView } from './views/WeekView';
import { MonthView } from './views/MonthView';
import { YearView } from './views/YearView';
import { BoardView } from './views/BoardView';
import { MoneyView } from './views/MoneyView';
import { HabitsView } from './views/HabitsView';
import { ExpenseModal, HabitModal } from './components/TrackerModals';

function Views() {
  const { view } = useApp();
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={view}
        initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        exit={{ opacity: 0, y: -6, filter: 'blur(4px)', transition: { duration: 0.15 } }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        {view === 'today' && <TodayView />}
        {view === 'week' && <WeekView />}
        {view === 'month' && <MonthView />}
        {view === 'year' && <YearView />}
        {view === 'board' && <BoardView />}
        {view === 'money' && <MoneyView />}
        {view === 'habits' && <HabitsView />}
      </motion.div>
    </AnimatePresence>
  );
}

function Shell() {
  return (
    <>
      <Scenery />

      <div className="min-h-screen lg:h-screen lg:p-4 box-border">
        <div className="app-panel flex min-h-screen lg:min-h-0 lg:h-full lg:rounded-[26px] lg:max-w-[1600px] lg:mx-auto">
          <Sidebar />
          <div className="flex-1 min-w-0 flex flex-col lg:min-h-0">
            <Header />
            <main className="flex-1 lg:overflow-y-auto px-4 lg:px-7 pt-5 pb-32 lg:pb-8">
              <Views />
            </main>
          </div>
        </div>
      </div>

      <BottomNav />
      <EventModal />
      <TaskModal />
      <GoalModal />
      <ExpenseModal />
      <HabitModal />
      <SettingsModal />
      <CommandPalette />
      <Toasts />
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <Shell />
      </AppProvider>
    </MotionConfig>
  );
}
