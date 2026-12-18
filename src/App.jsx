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

const UI = createContext(null);
export const useUI = () => useContext(UI);

const TABS = [
  { id: 'home', label: 'Home', icon: '🏠' },
  { id: 'train', label: 'Train', icon: '🏋️' },
  { id: 'library', label: 'Library', icon: '📚' },
  { id: 'progress', label: 'Progress', icon: '📈' },
  { id: 'me', label: 'Me', icon: '👤' },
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
            ▶ Workout in progress: <b>{active.title}</b> <span>Resume</span>
          </button>
        )}
        <nav className="tabbar">
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
              <span className="tab-icon">{t.icon}</span>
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
      <MrsCameo />
      {sheetOpen ? <div className="sheet-lock" /> : null}
    </UI.Provider>
  );
}
