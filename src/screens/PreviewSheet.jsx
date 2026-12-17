import { useEffect, useState } from 'react';
import { Sheet } from '../components/ui.jsx';
import { useUI } from '../App.jsx';
import { useStore } from '../store.js';
import { getExercise } from '../data/exercises.js';
import { lastPerformance, formatSets } from '../logic/progression.js';
import { buildFocus, targetText, uid } from '../logic/plan.js';
import { startWorkout } from '../logic/actions.js';
import { say } from '../tags/TagsStage.jsx';

// Review a workout before starting: shuffle, swap or remove exercises (affects this workout only).
export default function PreviewSheet({ data, onClose }) {
  const ui = useUI();
  const sessions = useStore((s) => s.sessions);
  const mode = useStore((s) => s.profile?.equipment || 'gym');
  const [items, setItems] = useState([]);
  const [eq, setEq] = useState(mode);

  useEffect(() => {
    if (data) {
      setItems(data.items.map((it) => ({ ...it })));
      setEq(mode);
    }
  }, [data]);

  if (!data) return <Sheet open={false} />;

  const reshuffle = (m = eq) => {
    const f = buildFocus(data.group, m);
    if (f) setItems(f.items);
  };

  const start = () => {
    startWorkout({ title: data.title + (data.kind === 'focus' && eq === 'bodyweight' && !data.title.includes('Bodyweight') ? ' (Bodyweight)' : ''), items, dayId: data.dayId || null, note: data.note, kind: data.kind });
    onClose();
    ui.showWorkout();
    setTimeout(() => say(data.group === 'abs' ? 'abs' : data.kind === 'cardio' ? 'cardio' : 'workoutStart'), 500);
  };

  return (
    <Sheet
      open={!!data}
      onClose={onClose}
      title={data.title}
      full
      footer={
        <button className="btn primary big" onClick={start} disabled={!items.length}>
          Start ({items.length} exercises)
        </button>
      }
    >
      {data.note && <p className="muted">{data.note}</p>}
      {data.kind === 'focus' && (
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
                  aria-label="Swap"
                  onClick={() =>
                    ui.openSwap({
                      exId: it.exId,
                      mode: eq,
                      onPick: (newId) => setItems((xs) => xs.map((x) => (x.uid === it.uid ? { ...x, exId: newId } : x))),
                    })
                  }
                >
                  ⇄
                </button>
                <button className="icon-btn" aria-label="Remove" onClick={() => setItems((xs) => xs.filter((x) => x.uid !== it.uid))}>
                  ✕
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <button className="btn ghost wide" onClick={() => ui.openPicker({ mode: eq, onPick: (exId) => setItems((xs) => [...xs, { uid: uid(), exId, sets: 3, repMin: 8, repMax: 12, note: '' }]) })}>
        + Add exercise
      </button>
      {data.kind === 'plan' && <p className="hint">Changes here are for today only. To change your plan for good, edit the day in Train.</p>}
    </Sheet>
  );
}
