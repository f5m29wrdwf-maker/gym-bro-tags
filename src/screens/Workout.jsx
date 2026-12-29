import { useEffect, useState } from 'react';
import { useStore } from '../store.js';
import { useUI } from '../App.jsx';
import { getExercise, isBodyweight } from '../data/exercises.js';
import { lastPerformance, suggest, formatSets, doneSets, sessionVolume, sessionSetCount } from '../logic/progression.js';
import { activeOps, finishWorkout, discardWorkout, lastBurner, burnerVerdict } from '../logic/actions.js';
import { BURNER_MUSCLES, burnerOptions } from '../logic/plan.js';
import { say } from '../tags/TagsStage.jsx';
import { mrsCameo, hasMrsPack } from '../tags/mrsPack.js';
import { Sheet } from '../components/ui.jsx';
import { toast } from '../components/Toast.jsx';
import { ChevronDown, Timer, Play, Info, ArrowLeftRight, X, Flame, Check, Shuffle } from 'lucide-react';

function useElapsed(startedAt) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const s = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export default function Workout() {
  const ui = useUI();
  const active = useStore((s) => s.active);
  const sessions = useStore((s) => s.sessions);
  const mode = useStore((s) => s.profile?.equipment || 'gym');
  const elapsed = useElapsed(active?.startedAt || Date.now());

  if (!active) return null;

  const finish = () => {
    const anyDone = active.items.some((it) => doneSets(it).length);
    if (!anyDone) {
      if (window.confirm('No sets checked off. Discard this workout?')) {
        discardWorkout();
        say('skip');
      }
      return;
    }
    const unfinished = active.items.reduce((n, it) => n + it.sets.filter((s) => !s.done).length, 0);
    if (unfinished && !window.confirm(`${unfinished} set${unfinished > 1 ? 's' : ''} not checked off. Finish anyway? (Unchecked sets won’t be saved.)`)) return;
    const sess = finishWorkout();
    if (sess) {
      ui.setSummary(sess);
      setTimeout(() => say('workoutDone'), 300);
      setTimeout(() => mrsCameo('done'), 2800); // Mrs. Tags always shows up after a finished workout
    }
  };

  const checkSet = (it, idx, set) => {
    const ex = getExercise(it.exId);
    const nowDone = !set.done;
    let r = set.r;
    if (nowDone && (r === '' || r == null)) {
      const last = lastPerformance(sessions, it.exId);
      r = String(suggest(it.exId, last, it).reps || it.repMax);
    }
    activeOps.setField(it.uid, idx, { done: nowDone, r });
    if (!nowDone) return;
    const last = lastPerformance(sessions, it.exId);
    const prev = last?.sets?.[idx] || last?.sets?.at(-1);
    const w = Number(set.w) || 0, reps = Number(r) || 0;
    let kind = 'setDone';
    if (prev && (w > (Number(prev.w) || 0) || (w === (Number(prev.w) || 0) && reps > (Number(prev.r) || 0)))) kind = 'setBeatLast';
    else if (!(ex.unit === 'sec' || ex.unit === 'min') && reps < it.repMin) kind = 'setMissed';
    // Mrs. Tags pops in after about 1 in 3 completed sets
    if (hasMrsPack() && Math.random() < 1 / 3) {
      setTimeout(() => mrsCameo('set'), 250);
      return;
    }
    if (kind !== 'setDone' || Math.random() < 0.45) say(kind);
  };

  const total = active.items.reduce((n, it) => n + it.sets.length, 0);
  const done = active.items.reduce((n, it) => n + it.sets.filter((s) => s.done).length, 0);

  return (
    <div className="workout">
      <header className="workout-head">
        <button className="btn ghost small" onClick={ui.hideWorkout}>
          <ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" /> Hide
        </button>
        <div className="wh-mid">
          <b>{active.title}</b>
          <span className="muted small">
            <Timer size={13} strokeWidth={1.75} aria-hidden="true" className="inline-ic" /> <span className="tnum">{elapsed}</span> · {done}/{total} sets
          </span>
        </div>
        <button className="btn primary small" onClick={finish}>
          Finish
        </button>
      </header>
      <div className="progress-line">
        <div style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
      </div>
      <div className="workout-inner">
        {active.note && <p className="muted small">{active.note}</p>}
        {active.items.map((it) => (
          <ExerciseCard key={it.uid} it={it} sessions={sessions} mode={mode} active={active} onCheck={checkSet} />
        ))}
        <button className="btn ghost wide" onClick={() => ui.openPicker({ mode, onPick: (exId) => activeOps.addItem(exId) })}>
          + Add exercise
        </button>
        {active.burner && <BurnerCard b={active.burner} equip={active.equip || mode} />}
        <button
          className="btn ghost wide danger-text"
          onClick={() => {
            if (window.confirm('Discard this whole workout? Nothing will be saved.')) {
              discardWorkout();
              say('skip');
            }
          }}
        >
          Discard workout
        </button>
        <div style={{ height: 120 }} />
      </div>
    </div>
  );
}


export function Summary({ summary, onDone }) {
  return (
    <div className="workout">
      <div className="workout-inner summary">
        <h1 className="brand">
          DONE. <span>💪</span>
        </h1>
        <h2>{summary.title}</h2>
        <div className="stats">
          <div className="stat">
            <div className="stat-num">{summary.minutes}</div>
            <div className="stat-lbl">minutes</div>
          </div>
          <div className="stat">
            <div className="stat-num">{sessionSetCount(summary)}</div>
            <div className="stat-lbl">sets</div>
          </div>
          <div className="stat">
            <div className="stat-num">{Math.round(sessionVolume(summary)).toLocaleString()}</div>
            <div className="stat-lbl">lb moved</div>
          </div>
        </div>
        <ul className="sum-list">
          {summary.items.map((it, i) => {
            const ex = getExercise(it.exId);
            return (
              <li key={i}>
                <b>{ex.name}</b>
                <span>{formatSets(it.sets, ex)}</span>
              </li>
            );
          })}
        </ul>
        {summary.burner && (
          <p className="burner-sum">
            🔥 Burner: <b>{burnerText(summary.burner)}</b>
          </p>
        )}
        <button className="btn primary big" onClick={onDone}>
          Back to Home
        </button>
      </div>
    </div>
  );
}

function ExerciseCard({ it, sessions, mode, active, onCheck }) {
  const ui = useUI();
  const ex = getExercise(it.exId);
  const last = lastPerformance(sessions, it.exId);
  const sug = suggest(it.exId, last, it);
  const timed = ex.unit === 'sec' || ex.unit === 'min';
  const bw = isBodyweight(ex);
  const repLabel = ex.unit === 'sec' ? 'sec' : ex.unit === 'min' ? 'min' : 'reps';
  const [swapAsk, setSwapAsk] = useState(null);
  const target = it.repMin === it.repMax ? `${it.repMin}` : `${it.repMin}–${it.repMax}`;

  const doSwap = (newId) => {
    if (active.dayId && it.planUid) setSwapAsk(newId);
    else {
      activeOps.swap(it.uid, newId, false);
      say('swap');
    }
  };

  return (
    <section className="ex-card">
      <div className="ex-card-head">
        <button className="link" onClick={() => ui.openExercise(it.exId)}>
          <h3>{ex.name}</h3>
        </button>
        <div className="ex-actions">
          <button className="icon-btn demo" onClick={() => ui.openDemo(it.exId)} aria-label="How to">
            {ex.demo ? <Play size={17} strokeWidth={1.75} /> : <Info size={18} strokeWidth={1.75} />}
          </button>
          <button
            className="icon-btn"
            onClick={() => {
              const r = activeOps.shuffle(it.uid, active.equip || mode);
              if (!r) return toast(`Nothing else fits for ${ex.name}`);
              toast(`${ex.name} → ${getExercise(r.exId).name}`, { undo: r.undo });
              if (Math.random() < 0.5) say('swap');
            }}
            aria-label="Shuffle this exercise"
          >
            <Shuffle size={17} strokeWidth={1.75} />
          </button>
          <button className="icon-btn" onClick={() => ui.openSwap({ exId: it.exId, mode, onPick: doSwap })} aria-label="Swap exercise">
            <ArrowLeftRight size={17} strokeWidth={1.75} />
          </button>
          <button
            className="icon-btn"
            onClick={() => {
              toast(`${ex.name} removed`, { undo: activeOps.removeItem(it.uid) });
            }}
            aria-label="Remove exercise"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>
      </div>
      <div className="ex-meta">
        <span>
          Target {target} {repLabel}
        </span>
        {it.note && <span>· {it.note}</span>}
      </div>
      <div className="last-box">
        <div>
          <span className="muted">Last time:</span> {last ? <b>{formatSets(last.sets, ex)}</b> : <span className="muted">no history yet</span>}
        </div>
        <div className="sug">{sug.text}</div>
      </div>
      <div className="set-grid">
        <span className="sg-h">Set</span>
        <span className="sg-h">{bw ? '+lb' : 'lb'}</span>
        <span className="sg-h">{repLabel}</span>
        <span className="sg-h" />
        {it.sets.map((s, i) => (
          <SetRow key={i} i={i} s={s} it={it} sug={sug} timed={timed} bwEx={bw} onCheck={onCheck} />
        ))}
      </div>
      <div className="row-btns">
        <button className="btn ghost small" onClick={() => activeOps.addSet(it.uid)}>
          + Set
        </button>
        {it.sets.length > 1 && (
          <button className="btn ghost small" onClick={() => toast(`Set ${it.sets.length} removed`, { undo: activeOps.removeSet(it.uid, it.sets.length - 1) })}>
            − Set
          </button>
        )}
      </div>

      <Sheet open={!!swapAsk} onClose={() => setSwapAsk(null)} title="Swap for…">
        <p>
          Swap <b>{ex.name}</b> → <b>{swapAsk && getExercise(swapAsk).name}</b>
        </p>
        <button
          className="btn primary wide"
          onClick={() => {
            activeOps.swap(it.uid, swapAsk, false);
            setSwapAsk(null);
            say('swap');
          }}
        >
          Just today
        </button>
        <button
          className="btn wide"
          onClick={() => {
            activeOps.swap(it.uid, swapAsk, true);
            setSwapAsk(null);
            say('swap');
          }}
        >
          Today + update my plan
        </button>
      </Sheet>
    </section>
  );
}

function SetRow({ i, s, it, sug, timed, bwEx, onCheck }) {
  return (
    <>
      <span className={`sg-n ${s.done ? 'done' : ''}`}>{i + 1}</span>
      <input
        className="sg-in"
        inputMode="decimal"
        placeholder={sug.weight !== '' && sug.weight != null ? String(sug.weight) : timed || bwEx ? '—' : 'lb'}
        value={s.w}
        onChange={(e) => activeOps.setField(it.uid, i, { w: e.target.value.replace(/[^0-9.]/g, '') })}
        aria-label={`Set ${i + 1} weight`}
      />
      <input
        className="sg-in"
        inputMode="numeric"
        placeholder={String(sug.reps || it.repMax)}
        value={s.r}
        onChange={(e) => activeOps.setField(it.uid, i, { r: e.target.value.replace(/[^0-9]/g, '') })}
        aria-label={`Set ${i + 1} reps`}
      />
      <button className={`check ${s.done ? 'on' : ''}`} onClick={() => onCheck(it, i, s)} aria-label={`Complete set ${i + 1}`}>
        <Check size={22} strokeWidth={2.5} />
      </button>
    </>
  );
}

const burnerText = (b) => {
  const ex = getExercise(b.exId);
  return `${b.reps} ${ex.name.toLowerCase()}${b.w ? ` @ ${b.w} lb` : ''} in 60 sec`;
};

// Optional 1-minute AMRAP finisher. Logged on its own so it never changes the main lifts' "last time".
function BurnerCard({ b, equip }) {
  const ui = useUI();
  const burners = useStore((s) => s.burners);
  const [open, setOpen] = useState(false);
  const [left, setLeft] = useState(null);
  const ex = getExercise(b.exId);
  const last = lastBurner(burners, b.exId);
  const options = burnerOptions(b.muscle, equip);
  const bw = isBodyweight(ex);

  useEffect(() => {
    if (left == null || left <= 0) return;
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  useEffect(() => {
    if (left === 0) {
      say('TIME! Drop it. How many did you get?', { raw: true, reaction: 'point' });
      try {
        navigator.vibrate?.([200, 100, 200]);
      } catch {}
    }
  }, [left]);

  const setMuscle = (m) => {
    setLeft(null);
    activeOps.burner({ muscle: m, exId: burnerOptions(m, equip)[0], logged: false, reps: '', w: '' });
  };
  const nextEx = () => {
    const i = options.indexOf(b.exId);
    setLeft(null);
    activeOps.burner({ exId: options[(i + 1) % options.length], logged: false, reps: '', w: '' });
  };
  const log = () => {
    const reps = Number(b.reps) || 0;
    if (!reps) return;
    activeOps.burner({ logged: true });
    setLeft(null);
    const v = burnerVerdict(last, reps);
    say(v === 'first' ? 'burnerFirst' : v === 'beat' ? 'burnerBeat' : v === 'tie' ? 'burnerTie' : 'burnerMiss');
  };

  if (!open && !b.logged) {
    return (
      <section className="ex-card burner collapsed">
        <div className="row-between">
          <div>
            <div className="eyebrow"><Flame size={14} strokeWidth={2} aria-hidden="true" className="inline-ic" /> Optional burner</div>
            <b>1 min, as many reps as possible</b>
            <p className="muted small">
              {ex.name}
              {last ? ` · Last: ${burnerText(last)}` : ''}
            </p>
          </div>
          <button className="btn primary small" onClick={() => setOpen(true)}>
            Do it
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="ex-card burner">
      <div className="ex-card-head">
        <div>
          <div className="eyebrow"><Flame size={14} strokeWidth={2} aria-hidden="true" className="inline-ic" /> Burner · 1 min AMRAP</div>
          <h3>{ex.name}</h3>
        </div>
        <div className="ex-actions">
          <button className="icon-btn demo" onClick={() => ui.openDemo(b.exId)} aria-label="How to">
            {ex.demo ? <Play size={17} strokeWidth={1.75} /> : <Info size={18} strokeWidth={1.75} />}
          </button>
          {options.length > 1 && (
            <button className="icon-btn" onClick={nextEx} aria-label="Different burner exercise">
              <ArrowLeftRight size={17} strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>
      <div className="burner-muscles" role="group" aria-label="Burner muscle">
        {BURNER_MUSCLES.map((m) => (
          <button key={m.id} className={`chip ${b.muscle === m.id ? 'on' : ''}`} onClick={() => setMuscle(m.id)}>
            {m.label}
          </button>
        ))}
      </div>
      <div className="last-box">
        <div>
          <span className="muted">Last burner:</span> {last ? <b>{burnerText(last)}</b> : <span className="muted">none yet. Set the bar.</span>}
        </div>
        {last && <div className="sug">Beat {last.reps}. That’s the only rule.</div>}
      </div>
      {b.logged ? (
        <div className="burner-done">
          <b>✓ {burnerText(b)}</b>
          <button className="btn ghost small" onClick={() => activeOps.burner({ logged: false })}>
            Edit
          </button>
        </div>
      ) : (
        <>
          <button
            className={`burner-clock ${left > 0 ? 'running' : ''} ${left === 0 ? 'done' : ''}`}
            onClick={() => {
              if (left > 0) setLeft(null);
              else {
                setLeft(60);
                say('burnerStart');
              }
            }}
          >
            {left == null ? '▶ Start 60 sec' : left > 0 ? `${left}s · tap to stop` : "Time! Log your reps ↓"}
          </button>
          <div className="burner-log">
            {!bw && (
              <input
                className="sg-in"
                inputMode="decimal"
                placeholder={last?.w ? String(last.w) : 'lb'}
                value={b.w}
                onChange={(e) => activeOps.burner({ w: e.target.value.replace(/[^0-9.]/g, '') })}
                aria-label="Burner weight"
              />
            )}
            <input
              className="sg-in"
              inputMode="numeric"
              placeholder="reps"
              value={b.reps}
              onChange={(e) => activeOps.burner({ reps: e.target.value.replace(/[^0-9]/g, '') })}
              aria-label="Burner reps"
            />
            <button className="btn primary" onClick={log} disabled={!Number(b.reps)}>
              Log burner
            </button>
          </div>
        </>
      )}
    </section>
  );
}
