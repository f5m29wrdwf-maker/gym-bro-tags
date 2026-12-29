import { useMemo, useState } from 'react';
import { useStore, today } from '../store.js';
import { LineChart, Sheet } from '../components/ui.jsx';
import { targets, trend, eta } from '../logic/nutrition.js';
import { historyFor, sessionVolume, sessionSetCount, formatSets } from '../logic/progression.js';
import { getExercise } from '../data/exercises.js';
import { addWeighin, deleteSession, workoutsThisWeek, weekStreak } from '../logic/actions.js';
import { say } from '../tags/TagsStage.jsx';
import { toast } from '../components/Toast.jsx';

const fmtDate = (d) => new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

export default function Progress() {
  const s = useStore();
  const { profile, weighins, sessions } = s;
  const t = targets(profile, weighins, s.calAdjust);
  const rate = trend(weighins);
  const [w, setW] = useState('');
  const [exSel, setExSel] = useState('');
  const [open, setOpen] = useState(null);

  const logged = useMemo(() => {
    const count = {};
    for (const se of sessions) for (const it of se.items) count[it.exId] = (count[it.exId] || 0) + 1;
    return Object.entries(count).sort((a, b) => b[1] - a[1]).map(([id]) => id);
  }, [sessions]);
  const sel = exSel || logged[0] || '';
  const hist = sel ? historyFor(sessions, sel) : [];
  const selEx = sel ? getExercise(sel) : null;

  const log = () => {
    const v = parseFloat(w);
    if (!(v > 80 && v < 500)) return;
    const prev = [...weighins].sort((a, b) => (a.date < b.date ? -1 : 1)).at(-1)?.w;
    const note = addWeighin(v);
    setW('');
    if (note) say(note, { raw: true, reaction: 'point', ms: 6000 });
    else say(prev == null || Math.abs(v - prev) < 0.3 ? 'weighSame' : v < prev ? 'weighDown' : 'weighUp');
  };

  const e = t && t.cutting ? eta(t.current, t.goal, rate && rate < -0.2 ? rate : -1) : null;
  const sorted = [...sessions].sort((a, b) => (a.finishedAt || a.date) < (b.finishedAt || b.date) ? 1 : -1);

  return (
    <div className="progress">
      <h1 className="title">Progress</h1>

      <div className="card">
        <div className="row-between">
          <h3>Body weight</h3>
          <span className="muted small">{rate != null ? `${rate > 0 ? '+' : ''}${rate.toFixed(1)} lb/week` : 'Need 3+ weigh-ins over a week for a trend'}</span>
        </div>
        <LineChart points={weighins.map((x) => ({ x: x.date, y: x.w }))} goal={profile.goalWeight} unit=" lb" />
        <div className="weigh-row">
          <input inputMode="decimal" placeholder={`Weight for ${today()}`} value={w} onChange={(e) => setW(e.target.value)} />
          <button className="btn" onClick={log}>
            Log
          </button>
        </div>
        {e && <p className="small muted">At this pace you hit {t.goal} lb in about {e.weeks} weeks (~{e.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}).</p>}
        <p className="hint">Weigh in first thing in the morning, 3+ times a week. Tags adjusts your calories every 2 weeks based on the trend.</p>
      </div>

      {t && (
        <div className="card">
          <h3>Daily targets {t.cutting ? '(cut)' : ''}</h3>
          <div className="macros">
            <div>
              <b>{t.calories}</b>
              <small>calories</small>
            </div>
            <div>
              <b>{t.protein}g</b>
              <small>protein</small>
            </div>
            <div>
              <b>{t.carbs}g</b>
              <small>carbs</small>
            </div>
            <div>
              <b>{t.fat}g</b>
              <small>fat</small>
            </div>
          </div>
          <p className="hint">
            Maintenance is about {t.tdee} calories{t.cutting ? ', so this is a ~500 calorie deficit' : ''}
            {s.calAdjust ? ` (${s.calAdjust > 0 ? '+' : ''}${s.calAdjust} adjusted from your trend)` : ''}. These are estimates, not medical advice.
          </p>
        </div>
      )}

      <div className="stats">
        <div className="stat">
          <div className="stat-num">{sessions.length}</div>
          <div className="stat-lbl">workouts</div>
        </div>
        <div className="stat">
          <div className="stat-num">
            {workoutsThisWeek(sessions)}
            <small>/{profile.days}</small>
          </div>
          <div className="stat-lbl">this week</div>
        </div>
        <div className="stat">
          <div className="stat-num">{weekStreak(sessions, profile.days)}</div>
          <div className="stat-lbl">week streak</div>
        </div>
      </div>

      <div className="card">
        <h3>Lift progress</h3>
        {logged.length ? (
          <>
            <select value={sel} onChange={(e) => setExSel(e.target.value)}>
              {logged.map((id) => (
                <option key={id} value={id}>
                  {getExercise(id).name}
                </option>
              ))}
            </select>
            <LineChart points={hist.map((h) => ({ x: h.date, y: h.w || h.r }))} unit={hist.at(-1)?.w ? ' lb' : ''} />
            <p className="small muted">Top set each session{hist.at(-1)?.w ? `. Est. 1-rep max now: ${hist.at(-1).e1rm} lb` : ''}.</p>
          </>
        ) : (
          <p className="muted">Finish a workout and your lifts show up here.</p>
        )}
      </div>

      <h3 className="section">History</h3>
      {sorted.length ? (
        <ul className="group-list">
          {sorted.map((se) => (
            <li key={se.id}>
              <button className="group-row" onClick={() => setOpen(se)}>
                <span>
                  <b>{se.title}</b>
                  <small>
                    {fmtDate(se.date)} · {se.minutes} min · {sessionSetCount(se)} sets · {Math.round(sessionVolume(se)).toLocaleString()} lb
                  </small>
                </span>
                <span className="chev">›</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">No workouts yet. Tags is waiting.</p>
      )}

      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.title || ''}>
        {open && (
          <>
            <p className="muted">
              {fmtDate(open.date)} · {open.minutes} min
            </p>
            <ul className="sum-list">
              {open.items.map((it, i) => {
                const ex = getExercise(it.exId);
                return (
                  <li key={i}>
                    <b>{ex.name}</b>
                    <span>{formatSets(it.sets, ex)}</span>
                  </li>
                );
              })}
            </ul>
            <button
              className="btn ghost wide danger-text"
              onClick={() => {
                const undo = deleteSession(open.id);
                setOpen(null);
                toast('Workout deleted', { undo });
              }}
            >
              Delete workout
            </button>
          </>
        )}
      </Sheet>
    </div>
  );
}
