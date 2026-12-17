import { useState } from 'react';
import { useStore } from '../store.js';
import { useUI } from '../App.jsx';
import { PROGRAMS, CARDIO, buildFocus, buildCardio, targetText } from '../logic/plan.js';
import { setProgram, planItemOps, setNextDay } from '../logic/actions.js';
import { getExercise } from '../data/exercises.js';
import { GROUPS } from '../data/core.js';
import { Sheet, Stepper, Seg } from '../components/ui.jsx';
import { say } from '../tags/TagsStage.jsx';

export default function Train() {
  const ui = useUI();
  const plan = useStore((s) => s.plan);
  const profile = useStore((s) => s.profile);
  const [eq, setEq] = useState(profile.equipment || 'gym');
  const [editDay, setEditDay] = useState(null);
  const [progOpen, setProgOpen] = useState(false);

  const focus = (g) => {
    const f = buildFocus(g, eq);
    if (f) ui.openPreview({ ...f, kind: 'focus', group: g });
  };

  return (
    <div className="train">
      <h1 className="title">Train</h1>

      <div className="card program">
        <div className="eyebrow">Your program</div>
        <h2>{plan.name}</h2>
        <p className="muted">{PROGRAMS[plan.programId]?.blurb}</p>
        <div className="row-btns">
          <button className="btn" onClick={() => setProgOpen(true)}>
            Change program
          </button>
          <button
            className="btn ghost"
            onClick={() => {
              setProgram(plan.programId, { shuffle: true });
              say('plan');
            }}
          >
            🔀 New exercises
          </button>
        </div>
      </div>

      {plan.days.map((d, i) => (
        <div key={d.id} className={`card day ${plan.next % plan.days.length === i ? 'next' : ''}`}>
          <div className="row-between">
            <div>
              <div className="eyebrow">
                Day {i + 1}
                {plan.next % plan.days.length === i ? ' · up next' : ''}
              </div>
              <h3>{d.name}</h3>
              <p className="muted small">{d.focus}</p>
            </div>
            <button className="btn ghost small" onClick={() => setEditDay(d.id)}>
              Edit
            </button>
          </div>
          <ul className="mini-list">
            {d.items.map((it) => (
              <li key={it.uid}>
                {getExercise(it.exId).name} <span className="muted">{targetText(it)}</span>
              </li>
            ))}
          </ul>
          <div className="row-btns">
            <button className="btn primary" onClick={() => ui.openPreview({ title: d.name, note: d.focus, items: d.items, kind: 'plan', dayId: d.id })}>
              Start
            </button>
            {plan.next % plan.days.length !== i && (
              <button className="btn ghost small" onClick={() => setNextDay(i)}>
                Make this next
              </button>
            )}
          </div>
        </div>
      ))}

      <h3 className="section">Focus workouts</h3>
      <p className="muted small">One muscle group, ~45 min. New exercises every time you shuffle.</p>
      <Seg options={[{ value: 'gym', label: 'Gym' }, { value: 'bodyweight', label: 'Bodyweight only' }]} value={eq} onChange={setEq} />
      <div className="focus-grid">
        {GROUPS.filter((g) => g.id !== 'cardio').map((g) => (
          <button key={g.id} className="focus-tile" onClick={() => focus(g.id)}>
            <span className="emoji">{g.emoji}</span>
            {g.label}
          </button>
        ))}
      </div>

      <h3 className="section">Cardio</h3>
      <div className="cardio-list">
        {CARDIO.map((c) => (
          <button key={c.id} className="card cardio" onClick={() => ui.openPreview({ ...buildCardio(c.id), kind: 'cardio' })}>
            <div className="row-between">
              <b>{c.name}</b>
              <span className="badge">{c.time}</span>
            </div>
            <p className="muted small">{c.desc}</p>
          </button>
        ))}
      </div>

      <Sheet open={progOpen} onClose={() => setProgOpen(false)} title="Choose a program">
        {Object.entries(PROGRAMS).map(([id, p]) => (
          <button
            key={id}
            className={`card choice ${plan.programId === id ? 'on' : ''}`}
            onClick={() => {
              if (plan.programId !== id && !window.confirm(`Switch to ${p.name}? Your workout history stays.`)) return;
              setProgram(id);
              setProgOpen(false);
              say('plan');
            }}
          >
            <b>{p.name}</b>
            <p className="muted small">{p.blurb}</p>
            <p className="small">{p.days.map((d) => d.name).join(' · ')}</p>
          </button>
        ))}
      </Sheet>

      <DayEditor dayId={editDay} onClose={() => setEditDay(null)} />
    </div>
  );
}

function DayEditor({ dayId, onClose }) {
  const ui = useUI();
  const plan = useStore((s) => s.plan);
  const mode = useStore((s) => s.profile?.equipment || 'gym');
  const day = plan.days.find((d) => d.id === dayId);
  if (!day) return <Sheet open={false} />;
  const ops = planItemOps(day.id);
  return (
    <Sheet open={!!day} onClose={onClose} title="Edit day" full>
      <label className="form">
        Day name
        <input value={day.name} onChange={(e) => ops.rename(e.target.value)} />
      </label>
      <ul className="edit-list">
        {day.items.map((it, i) => {
          const ex = getExercise(it.exId);
          const timed = ex.unit === 'sec' || ex.unit === 'min';
          return (
            <li key={it.uid} className="edit-row">
              <div className="row-between">
                <button className="link" onClick={() => ui.openExercise(it.exId)}>
                  <b>{ex.name}</b>
                </button>
                <div className="ex-actions">
                  <button className="icon-btn" disabled={i === 0} onClick={() => ops.move(it.uid, -1)} aria-label="Move up">
                    ↑
                  </button>
                  <button className="icon-btn" disabled={i === day.items.length - 1} onClick={() => ops.move(it.uid, 1)} aria-label="Move down">
                    ↓
                  </button>
                  <button className="icon-btn" onClick={() => ui.openSwap({ exId: it.exId, mode, onPick: (id) => ops.set(it.uid, { exId: id }) })} aria-label="Swap">
                    ⇄
                  </button>
                  <button className="icon-btn danger" onClick={() => ops.remove(it.uid)} aria-label="Remove">
                    ✕
                  </button>
                </div>
              </div>
              <div className="steppers">
                <Stepper label="Sets" value={it.sets} min={1} max={10} onChange={(v) => ops.set(it.uid, { sets: v })} />
                <Stepper label={timed ? (ex.unit === 'min' ? 'Min from' : 'Sec from') : 'Reps from'} value={it.repMin} min={1} max={300} onChange={(v) => ops.set(it.uid, { repMin: v, repMax: Math.max(v, it.repMax) })} />
                <Stepper label="to" value={it.repMax} min={1} max={300} onChange={(v) => ops.set(it.uid, { repMax: v, repMin: Math.min(v, it.repMin) })} />
              </div>
            </li>
          );
        })}
      </ul>
      <button className="btn ghost wide" onClick={() => ui.openPicker({ mode, onPick: (exId) => ops.add(exId) })}>
        + Add exercise
      </button>
    </Sheet>
  );
}
