import { useEffect, useState } from 'react';
import { useStore, today } from '../store.js';
import { TagsStage, say } from '../tags/TagsStage.jsx';
import { useUI } from '../App.jsx';
import { getExercise } from '../data/exercises.js';
import { GROUPS } from '../data/core.js';
import { buildFocus } from '../logic/plan.js';
import { targets, trend } from '../logic/nutrition.js';
import { greetingKind } from '../logic/quips.js';
import { pickGreeting, workoutsThisWeek, weekStreak, addWeighin } from '../logic/actions.js';

let greeted = false;

export default function Home() {
  const s = useStore();
  const ui = useUI();
  const { profile, plan, sessions, weighins, active } = s;
  const [wIn, setWIn] = useState('');

  useEffect(() => {
    if (greeted) return;
    greeted = true;
    const t = setTimeout(() => say(pickGreeting(s) || greetingKind()), 900);
    return () => clearTimeout(t);
  }, []);

  const day = plan?.days[plan.next % plan.days.length];
  const t = targets(profile, weighins, s.calAdjust);
  const cur = t?.current ?? profile.weight;
  const start = profile.startWeight || profile.weight;
  const goal = profile.goalWeight;
  const pct = goal && start !== goal ? Math.min(100, Math.max(0, ((start - cur) / (start - goal)) * 100)) : 0;
  const thisWeek = workoutsThisWeek(sessions);
  const streak = weekStreak(sessions, profile.days);
  const rate = trend(weighins);
  const weighedToday = weighins.some((w) => w.date === today());

  const quick = (g) => {
    const f = buildFocus(g, profile.equipment);
    if (f) ui.openPreview({ ...f, kind: 'focus', group: g });
  };

  const logWeight = () => {
    const v = parseFloat(wIn);
    if (!(v > 80 && v < 500)) return;
    const prev = [...weighins].sort((a, b) => (a.date < b.date ? -1 : 1)).at(-1)?.w;
    const note = addWeighin(v);
    setWIn('');
    if (note) say(note, { raw: true, reaction: 'point', ms: 6000 });
    else say(prev == null || Math.abs(v - prev) < 0.3 ? 'weighSame' : v < prev ? 'weighDown' : 'weighUp');
  };

  return (
    <div className="home">
      <header className="home-head">
        <div>
          <div className="date">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</div>
          <h1 className="brand">
            GYM BRO <span>TAGS</span>
          </h1>
        </div>
        <div className="streak-pill" title="Week streak">
          🔥 {streak} wk
        </div>
      </header>

      <TagsStage mode="hero" className="home-stage" />
      <p className="tap-hint">Tap Tags</p>

      {active ? (
        <div className="card up-next glow">
          <div className="kicker">In progress</div>
          <h2>{active.title}</h2>
          <button className="btn primary big" onClick={ui.showWorkout}>
            Resume workout
          </button>
        </div>
      ) : (
        day && (
          <div className="card up-next glow">
            <div className="kicker">
              Up next <span>Day {plan.next % plan.days.length + 1} of {plan.days.length}</span>
            </div>
            <h2>{day.name}</h2>
            <p className="muted">{day.focus} · ~{profile.minutes} min</p>
            <ul className="mini-list">
              {day.items.map((it) => (
                <li key={it.uid}>{getExercise(it.exId).name}</li>
              ))}
            </ul>
            <div className="row-btns">
              <button className="btn primary big" onClick={() => ui.openPreview({ title: day.name, note: day.focus, items: day.items, kind: 'plan', dayId: day.id })}>
                Start workout
              </button>
              <button className="btn ghost" onClick={() => ui.setTab('train')}>
                Change
              </button>
            </div>
          </div>
        )
      )}

      <h3 className="section">Just want to hit one thing?</h3>
      <div className="focus-row">
        {GROUPS.map((g) => (
          <button key={g.id} className="focus-chip" onClick={() => (g.id === 'cardio' ? ui.setTab('train') : quick(g.id))}>
            <span>{g.emoji}</span>
            {g.label}
          </button>
        ))}
      </div>

      <div className="stats">
        <div className="stat">
          <div className="stat-num">
            {thisWeek}
            <small>/{profile.days}</small>
          </div>
          <div className="stat-lbl">workouts this week</div>
        </div>
        <div className="stat">
          <div className="stat-num">{t?.calories ?? '—'}</div>
          <div className="stat-lbl">calories / day</div>
        </div>
        <div className="stat">
          <div className="stat-num">
            {t?.protein ?? '—'}
            <small>g</small>
          </div>
          <div className="stat-lbl">protein / day</div>
        </div>
      </div>

      <div className="card">
        <div className="row-between">
          <h3 className="weight-goal">
            {cur} <small>lb</small> <span className="muted">to</span> {goal} <small>lb</small>
          </h3>
          <span className="muted small">{rate != null ? `${rate > 0 ? '+' : ''}${rate.toFixed(1)} lb/wk` : 'Weigh in to track'}</span>
        </div>
        <div className="bar">
          <div style={{ width: `${pct}%` }} />
        </div>
        <div className="row-between muted small">
          <span>Start {start}</span>
          <span>{Math.max(0, +(cur - goal).toFixed(1))} lb to go</span>
        </div>
        {!weighedToday && (
          <div className="weigh-row">
            <input inputMode="decimal" placeholder="Today's weight" value={wIn} onChange={(e) => setWIn(e.target.value)} />
            <button className="btn" onClick={logWeight}>
              Log
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
