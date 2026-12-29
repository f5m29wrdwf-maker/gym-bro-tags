import { createContext, useContext, useEffect, useState } from 'react';
import { useStore } from './store.js';
import { TagsStage } from './tags/TagsStage.jsx';
import Onboarding from './screens/Onboarding.jsx';
import Home from './screens/Home.jsx';
import Train from './screens/Train.jsx';
import Library from './screens/Library.jsx';
import Progress from './screens/Progress.jsx';
import Me from './screens/Me.jsx';
import Workout, { Summary } from './screens/Workout.jsx';
import ExerciseSheet from './screens/ExerciseSheet.jsx';
import SwapSheet from './screens/SwapSheet.jsx';
import PreviewSheet from './screens/PreviewSheet.jsx';
import PickerSheet from './screens/PickerSheet.jsx';
import DemoOverlay from './screens/DemoOverlay.jsx';
import { MrsCameo } from './tags/MrsCameo.jsx';
import { Toaster } from './components/Toast.jsx';
import { createKeepAwake } from './logic/wakeLock.js';

const keepAwake = createKeepAwake();

const UI = createContext(null);
export const useUI = () => useContext(UI);

// Line icons for the tab bar (24×24, stroked in the tab's text colour).
const ICONS = {
  home: <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />,
  train: <path d="M2.5 12h19M6 7.5v9M3.5 9v6M18 7.5v9M20.5 9v6" />,
  library: <path d="M4 4h4v16H4zM10 4h4v16h-4zM15.5 5.2l3.4-.9 3.6 14.5-3.4.9z" />,
  progress: <path d="M3.5 19.5h17M5 16l4.5-5 3.5 3 6-7M15 7h4v4" />,
  me: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5" />,
};
const TABS = [
  { id: 'home', label: 'Home' },
  { id: 'train', label: 'Train' },
  { id: 'library', label: 'Library' },
  { id: 'progress', label: 'Progress' },
  { id: 'me', label: 'Me' },
];

export default function App() {
  const profile = useStore((s) => s.profile);
  const active = useStore((s) => s.active);
  const [tab, setTab] = useState('home');
  const [exercise, setExercise] = useState(null); // {exId, ctx}
  const [swap, setSwap] = useState(null);
  const [preview, setPreview] = useState(null);
  const [picker, setPicker] = useState(null);
  const [demo, setDemo] = useState(null); // exId shown in the full-screen demo
  const [showWorkout, setShowWorkout] = useState(!!active);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    if (active) setShowWorkout(true);
    else setShowWorkout(false);
  }, [!!active]);

  // Screen stays on for the whole workout, even with the workout screen hidden.
  useEffect(() => {
    if (!active) return;
    keepAwake.start();
    return () => keepAwake.stop();
  }, [!!active]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, !!profile]);

  const ui = {
    tab,
    setTab,
    // Tapping an exercise anywhere opens the full-screen demo pop-up.
    openExercise: (exId) => setDemo(exId),
    openDetails: (exId, ctx = {}) => setExercise({ exId, ctx }),
    openSwap: (opts) => setSwap(opts),
    openPreview: (opts) => setPreview(opts),
    openPicker: (opts) => setPicker(opts),
    openDemo: (exId) => setDemo(exId),
    showWorkout: () => setShowWorkout(true),
    hideWorkout: () => setShowWorkout(false),
    setSummary,
  };

  if (!profile) {
    return (
      <UI.Provider value={ui}>
        <Onboarding />
      </UI.Provider>
    );
  }

  const workoutOpen = active && showWorkout;
  const sheetOpen = exercise || swap || preview || picker || demo;

  return (
    <UI.Provider value={ui}>
      <div className={`app ${workoutOpen || summary ? 'behind' : ''}`}>
        <main className="screen">
          {tab === 'home' && <Home />}
          {tab === 'train' && <Train />}
          {tab === 'library' && <Library />}
          {tab === 'progress' && <Progress />}
          {tab === 'me' && <Me />}
        </main>
        {active && !showWorkout && (
          <button className="resume-bar" onClick={() => setShowWorkout(true)}>
            Workout in progress: <b>{active.title}</b> <span>Resume</span>
          </button>
        )}
        <nav className="tabbar">
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)} aria-current={tab === t.id ? 'page' : undefined}>
              <svg className="tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {ICONS[t.id]}
              </svg>
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {workoutOpen && <Workout />}
      {summary && !workoutOpen && (
        <Summary
          summary={summary}
          onDone={() => {
            setSummary(null);
            setTab('home');
          }}
        />
      )}

      {/* Corner Tags when he isn't the hero */}
      {(tab !== 'home' || workoutOpen || summary) && !exercise && !demo && <TagsStage mode="dock" bubbleSide="left" className={workoutOpen || summary ? 'dock-workout' : ''} />}

      <ExerciseSheet data={exercise} onClose={() => setExercise(null)} />
      <SwapSheet data={swap} onClose={() => setSwap(null)} />
      <PreviewSheet data={preview} onClose={() => setPreview(null)} />
      <PickerSheet data={picker} onClose={() => setPicker(null)} />
      <DemoOverlay
        exId={demo}
        onClose={() => setDemo(null)}
        onDetails={(exId) => {
          setDemo(null);
          setExercise({ exId, ctx: {} });
        }}
      />
      <Toaster inWorkout={!!(workoutOpen || summary)} />
      <MrsCameo />
      {sheetOpen ? <div className="sheet-lock" /> : null}
    </UI.Provider>
  );
}
