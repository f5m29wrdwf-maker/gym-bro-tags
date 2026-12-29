import { useState } from 'react';
import { useStore } from '../store.js';
import { useUI } from '../App.jsx';
import { PROGRAMS, CARDIO, buildFocus, buildCardio, targetText, lastFocusIds, shuffleOne } from '../logic/plan.js';
import { setProgram, planItemOps, setNextDay, reshuffleDay } from '../logic/actions.js';
import { lastPerformance, suggest, formatSets } from '../logic/progression.js';
import { getExercise } from '../data/exercises.js';
import { GROUPS } from '../data/core.js';
import { Sheet, Stepper, Seg } from '../components/ui.jsx';
import { say } from '../tags/TagsStage.jsx';
import { ArrowUp, ArrowDown, ArrowLeftRight, X, Shuffle } from 'lucide-react';
import { toast } from '../components/Toast.jsx';

// Shuffle ONE exercise of a plan day; the rest of the day stays put. Undo puts the old one back.
function shufflePlanItem(day, it, mode) {
  const id = shuffleOne(it.exId, day.items.map((x) => x.exId), mode);
  if (!id) return toast(`Nothing else fits for ${getExercise(it.exId).name}`);
  const ops = planItemOps(day.id);
  ops.set(it.uid, { exId: id });
  let used = false;
  toast(`${getExercise(it.exId).name} → ${getExercise(id).name}`, { undo: () => !used && ((used = true), ops.set(it.uid, { exId: it.exId })) });
}

export default function Train() {
  const ui = useUI();
  const plan = useStore((s) => s.plan);
  const profile = useStore((s) => s.profile);
  const [eq, setEq] = useState(profile.equipment || 'gym');
  const [editDay, setEditDay] = useState(null);
  const [progOpen, setProgOpen] = useState(false);
  const [viewDay, setViewDay] = useState(null);
  const sessions = useStore((s) => s.sessions);

  const focus = (g) => {
    const f = buildFocus(g, eq, { size: 'quick', avoid: lastFocusIds(sessions, g) });
    if (f) ui.openPreview({ ...f, kind: 'focus', group: g, equip: eq, size: 'quick' });
  };
  const startDay = (d) => ui.openPreview({ title: d.name, note: d.focus, items: d.items, kind: 'plan', dayId: d.id, equip: plan.mode });
  const shuffleDay = (d) => {
    if (!window.confirm(`New exercises for ${d.name}? Only this day changes.`)) return;
    reshuffleDay(d.id);
    say('dayShuffle');
  };

  return (
    <div className="train">
      <h1 className="title">Train</h1>

      <div className="card program">
        <div className="kicker">Your program</div>
        <h2>{plan.name}</h2>
        <p className="muted small">{PROGRAMS[plan.programId]?.blurb}</p>
        <div className="text-actions">
          <button className="text-btn" onClick={() => setProgOpen(true)}>
            Change program
          </button>
          <button
            className="text-btn"
            onClick={() => {
              setProgram(plan.programId, { shuffle: true });
              say('plan');
            }}
          >
            Shuffle all days
          </button>
        </div>
      </div>

      {plan.days.map((d, i) => {
        const isNext = plan.next % plan.days.length === i;
        return (
          <div key={d.id} className={`card day ${isNext ? 'next' : ''}`}>
            <button className="day-open" onClick={() => setViewDay(d.id)} aria-label={`View ${d.name}`}>
              <div className="kicker">
                Day {i + 1}
                {isNext && <span>Up next</span>}
              </div>
              <div className="day-title">
                <h3>{d.name}</h3>
                <span className="chev" aria-hidden="true">›</span>
              </div>
              <p className="muted small">{d.focus}</p>
              <ul className="day-items">
                {d.items.map((it) => (
                  <li key={it.uid}>
                    <span>{getExercise(it.exId).name}</span> <span className="muted">{targetText(it)}</span>
                  </li>
                ))}
              </ul>
            </button>
            <div className="day-foot">
              <button className={`btn ${isNext ? 'primary' : ''}`} onClick={() => startDay(d)}>
                Start
              </button>
              <div className="text-actions">
                <button className="text-btn" onClick={() => setEditDay(d.id)}>
                  Edit
                </button>
                <button className="text-btn" onClick={() => shuffleDay(d)}>
                  Shuffle
                </button>
                {!isNext && (
                  <button className="text-btn" onClick={() => setNextDay(i)}>
                    Make next
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}

      <h3 className="section">Focus workouts</h3>
      <p className="muted small section-sub">One muscle group. Quick (4 random exercises, 15–20 min) or Full (~45 min). Different exercises each time.</p>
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
      <ul className="group-list">
        {CARDIO.map((c) => (
          <li key={c.id}>
            <button className="group-row" onClick={() => ui.openPreview({ ...buildCardio(c.id), kind: 'cardio' })}>
              <span>
                <b>{c.name}</b>
                <small>{c.desc}</small>
              </span>
              <span className="row-meta">{c.time}</span>
            </button>
          </li>
        ))}
      </ul>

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
      <DayView
        dayId={viewDay}
        onClose={() => setViewDay(null)}
        onStart={(d) => {
          setViewDay(null);
          startDay(d);
        }}
        onEdit={(d) => {
          setViewDay(null);
          setEditDay(d.id);
        }}
        onShuffle={shuffleDay}
      />
    </div>
  );
}

// Look ahead at a day without starting it: last numbers and Tags's suggestion for each exercise.
function DayView({ dayId, onClose, onStart, onEdit, onShuffle }) {
  const ui = useUI();
  const plan = useStore((s) => s.plan);
  const sessions = useStore((s) => s.sessions);
  const day = plan.days.find((d) => d.id === dayId);
  if (!day) return <Sheet open={false} />;
  const idx = plan.days.indexOf(day);
  return (
    <Sheet
      open
      onClose={onClose}
      title={`Day ${idx + 1}: ${day.name}`}
      full
      footer={
        <button className="btn primary big" onClick={() => onStart(day)}>
          Start this workout
        </button>
      }
    >
      <p className="muted">{day.focus}</p>
      <ul className="ex-list day-view">
        {day.items.map((it, i) => {
          const ex = getExercise(it.exId);
          const last = lastPerformance(sessions, it.exId);
          const sug = suggest(it.exId, last, it);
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
                  <small className="last">{last ? `Last: ${formatSets(last.sets, ex)}` : 'Last: no history yet'}</small>
                  <small className="sug">{sug.text}</small>
                </span>
              </button>
              <div className="ex-actions">
                <button className="icon-btn" onClick={() => shufflePlanItem(day, it, plan.mode || 'gym')} aria-label="Shuffle this exercise">
                  <Shuffle size={17} strokeWidth={1.75} />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="hint">🔥 Ends with an optional 1-minute burner.</p>
      <div className="row-btns">
        <button className="btn" onClick={() => onShuffle(day)}>
          <Shuffle size={16} strokeWidth={1.75} aria-hidden="true" /> Shuffle whole day
        </button>
        <button className="btn ghost" onClick={() => onEdit(day)}>
          Edit day
        </button>
      </div>
    </Sheet>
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
                    <ArrowUp size={17} strokeWidth={1.75} />
                  </button>
                  <button className="icon-btn" disabled={i === day.items.length - 1} onClick={() => ops.move(it.uid, 1)} aria-label="Move down">
                    <ArrowDown size={17} strokeWidth={1.75} />
                  </button>
                  <button className="icon-btn" onClick={() => shufflePlanItem(day, it, mode)} aria-label="Shuffle this exercise">
                    <Shuffle size={17} strokeWidth={1.75} />
                  </button>
                  <button className="icon-btn" onClick={() => ui.openSwap({ exId: it.exId, mode, onPick: (id) => ops.set(it.uid, { exId: id }) })} aria-label="Swap">
                    <ArrowLeftRight size={17} strokeWidth={1.75} />
                  </button>
                  <button className="icon-btn danger" onClick={() => ops.remove(it.uid)} aria-label="Remove">
                    <X size={18} strokeWidth={1.75} />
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
