import { useEffect } from 'react';
import { Sheet, LineChart } from '../components/ui.jsx';
import { TagsStage, say } from '../tags/TagsStage.jsx';
import { getExercise } from '../data/exercises.js';
import { useStore } from '../store.js';
import { historyFor, formatSets } from '../logic/progression.js';
import { activeOps } from '../logic/actions.js';
import { useUI } from '../App.jsx';

export default function ExerciseSheet({ data, onClose }) {
  const ui = useUI();
  const sessions = useStore((s) => s.sessions);
  const active = useStore((s) => s.active);
  const ex = data ? getExercise(data.exId) : null;

  useEffect(() => {
    if (!ex) return;
    const t = setTimeout(() => say(ex.demo ? 'demo' : 'noDemo'), 400);
    return () => clearTimeout(t);
  }, [data?.exId]);

  if (!ex) return <Sheet open={false} />;
  const hist = historyFor(sessions, ex.id);
  const inActive = active?.items.some((it) => it.exId === ex.id);

  return (
    <Sheet open onClose={onClose} title={ex.name} full>
      <div className="demo-wrap">
        <TagsStage mode={ex.demo ? 'demo' : 'hero'} demo={ex.demo} bubbleSide="top" className="demo-stage" onTap={() => ui.openDemo(ex.id)} />
        <button className="demo-tag" onClick={() => ui.openDemo(ex.id)}>
          {ex.demo ? '⤢ Full-screen demo with Tags' : '⤢ Tags walks you through it'}
        </button>
      </div>
      {ex.demoNote && <p className="hint">🎬 {ex.demoNote}</p>}
      <div className="tag-row">
        <span className="badge">{ex.group}</span>
        <span className="badge">{ex.equip}</span>
        {ex.muscles?.slice(0, 4).map((m) => (
          <span key={m} className="badge muted-b">
            {m}
          </span>
        ))}
      </div>

      {ex.cues && (
        <>
          <h4 className="section">✅ Form tips</h4>
          <ol className="cues">
            {ex.cues.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ol>
        </>
      )}
      {ex.mistakes && (
        <>
          <h4 className="section">🚫 Don't do this</h4>
          <ul className="cues bad">
            {ex.mistakes.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </>
      )}
      {ex.steps && (
        <>
          <h4 className="section">How to</h4>
          <ol className="cues">
            {ex.steps.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ol>
        </>
      )}

      <h4 className="section">📈 Your history</h4>
      {hist.length ? (
        <>
          {hist.length > 1 && <LineChart points={hist.map((h) => ({ x: h.date, y: h.w || h.r }))} unit={hist.at(-1).w ? ' lb' : ''} />}
          <ul className="hist">
            {[...hist]
              .reverse()
              .slice(0, 8)
              .map((h, i) => (
                <li key={i}>
                  <span className="muted">{new Date(h.date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                  <span>{formatSets(h.sets, ex)}</span>
                </li>
              ))}
          </ul>
        </>
      ) : (
        <p className="muted">Not logged yet.</p>
      )}

      {active && !inActive && (
        <button
          className="btn primary wide"
          onClick={() => {
            activeOps.addItem(ex.id);
            onClose();
          }}
        >
          + Add to current workout
        </button>
      )}
      <div style={{ height: 30 }} />
    </Sheet>
  );
}
