import { useEffect, useState } from 'react';
import { Sheet } from '../components/ui.jsx';
import { useUI } from '../App.jsx';
import { useStore, getState } from '../store.js';
import { getExercise } from '../data/exercises.js';
import { lastPerformance, formatSets } from '../logic/progression.js';
import { buildFocus, lastFocusIds, targetText, uid, shuffleOne } from '../logic/plan.js';
import { toast } from '../components/Toast.jsx';
import { startWorkout } from '../logic/actions.js';
import { say } from '../tags/TagsStage.jsx';
import { ArrowLeftRight, X, Shuffle } from 'lucide-react';

// Review a workout before starting: shuffle, swap or remove exercises (affects this workout only).
export default function PreviewSheet({ data, onClose }) {
  const ui = useUI();
  const sessions = useStore((s) => s.sessions);
  const mode = useStore((s) => s.profile?.equipment || 'gym');
  const [items, setItems] = useState([]);
  const [eq, setEq] = useState(mode);
  const [size, setSize] = useState('quick'); // body-part workouts always open on Quick
  const [built, setBuilt] = useState(null); // title/note of the current focus build

  useEffect(() => {
    if (data) {
      setItems(data.items.map((it) => ({ ...it })));
      setEq(data.equip || mode);
      setSize(data.size || 'quick');
      setBuilt(null);
    }
  }, [data]);

  if (!data) return <Sheet open={false} />;

  const isFocus = data.kind === 'focus';
  const sizable = isFocus && data.group !== 'quick';
  const reshuffle = (m = eq, sz = size) => {
    const f = buildFocus(data.group, m, { size: sz, avoid: lastFocusIds(sessions, data.group) });
    if (f) {
      setItems(f.items);
      setBuilt({ title: f.title, note: f.note });
    }
  };
  const title = built?.title || data.title;
  const note = built ? built.note : data.note;
  const equip = isFocus ? eq : data.equip || (data.kind === 'cardio' ? 'gym' : getState().plan?.mode || mode);
  const burner = data.kind === 'plan' || (sizable && size === 'full');

  const start = () => {
    startWorkout({ title, items, dayId: data.dayId || null, note, kind: data.kind, group: data.group || null, equip, burner });
    onClose();
    ui.showWorkout();
    setTimeout(() => say(data.group === 'abs' ? 'abs' : data.kind === 'cardio' ? 'cardio' : 'workoutStart'), 500);
  };

  return (
    <Sheet
      open={!!data}
      onClose={onClose}
      title={title}
      full
      footer={
        <button className="btn primary big" onClick={start} disabled={!items.length}>
          Start ({items.length} exercises)
        </button>
      }
    >
      {note && <p className="muted">{note}</p>}
      {sizable && (
        <div className="seg size-seg">
          {[
            ['quick', 'Quick · 4 exercises · 15–20 min'],
            ['full', 'Full · ~45 min'],
          ].map(([v, label]) => (
            <button
              key={v}
              className={size === v ? 'on' : ''}
              onClick={() => {
                if (v === size) return;
                setSize(v);
                reshuffle(eq, v);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {isFocus && (
        <div className="row-btns">
          <div className="seg">
            {['gym', 'bodyweight'].map((m) => (
              <button
                key={m}
                className={eq === m ? 'on' : ''}
                onClick={() => {
                  setEq(m);
                  reshuffle(m);
                }}
              >
                {m === 'gym' ? 'Gym' : 'Bodyweight'}
              </button>
            ))}
          </div>
          <button className="btn ghost" onClick={() => reshuffle()}>
            🔀 Shuffle
          </button>
        </div>
      )}
      <ul className="ex-list">
        {items.map((it, i) => {
          const ex = getExercise(it.exId);
          const last = lastPerformance(sessions, it.exId);
          return (
            <li key={it.uid} className="ex-row">
              <button className="ex-main" onClick={() => ui.openExercise(it.exId)}>
                <span className="ex-num">{i + 1}</span>
                <span>
                  <b>{ex.name}</b> {ex.demo && <span className="badge">▶ demo</span>}
                  <small>
                    {targetText(it)}
                    {it.note ? ` · ${it.note}` : ''}
                  </small>
                  {last && <small className="last">Last: {formatSets(last.sets, ex)}</small>}
                </span>
              </button>
              <div className="ex-actions">
                <button
                  className="icon-btn"
                  aria-label="Shuffle this exercise"
                  onClick={() => {
                    const id = shuffleOne(it.exId, items.map((x) => x.exId), eq);
                    if (!id) return toast(`Nothing else fits for ${ex.name}`);
                    setItems((xs) => xs.map((x) => (x.uid === it.uid ? { ...x, exId: id } : x)));
                  }}
                >
                  <Shuffle size={17} strokeWidth={1.75} />
                </button>
                <button
                  className="icon-btn"
                  aria-label="Swap"
                  onClick={() =>
                    ui.openSwap({
                      exId: it.exId,
                      mode: eq,
                      onPick: (newId) => setItems((xs) => xs.map((x) => (x.uid === it.uid ? { ...x, exId: newId } : x))),
                    })
                  }
                >
                  <ArrowLeftRight size={17} strokeWidth={1.75} />
                </button>
                <button className="icon-btn" aria-label="Remove" onClick={() => setItems((xs) => xs.filter((x) => x.uid !== it.uid))}>
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <button className="btn ghost wide" onClick={() => ui.openPicker({ mode: eq, onPick: (exId) => setItems((xs) => [...xs, { uid: uid(), exId, sets: 3, repMin: 8, repMax: 12, note: '' }]) })}>
        + Add exercise
      </button>
      {burner && <p className="hint">🔥 Ends with an optional 1-minute burner.</p>}
      {data.kind === 'plan' && <p className="hint">Changes here are for today only. To change your plan for good, edit the day in Train.</p>}
    </Sheet>
  );
}
