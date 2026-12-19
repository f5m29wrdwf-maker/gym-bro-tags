import { useMemo, useState } from 'react';
import { useUI } from '../App.jsx';
import { searchExercises } from '../data/exercises.js';
import { Chips } from '../components/ui.jsx';

export const GROUP_OPTS = [
  { value: 'all', label: 'All' },
  { value: 'abs', label: 'Abs' },
  { value: 'arms', label: 'Arms' },
  { value: 'legs', label: 'Legs' },
  { value: 'chest', label: 'Chest' },
  { value: 'back', label: 'Back' },
  { value: 'shoulders', label: 'Shoulders' },
  { value: 'cardio', label: 'Cardio' },
  { value: 'mobility', label: 'Mobility' },
];
export const EQUIP_OPTS = [
  { value: 'all', label: 'Any gear' },
  { value: 'bodyweight', label: 'Bodyweight' },
  { value: 'barbell', label: 'Barbell' },
  { value: 'dumbbell', label: 'Dumbbell' },
  { value: 'cable', label: 'Cable' },
  { value: 'machine', label: 'Machine' },
  { value: 'kettlebell', label: 'Kettlebell' },
];

export function ExerciseBrowser({ onPick, initialEquip = 'all' }) {
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('all');
  const [equip, setEquip] = useState(initialEquip);
  const [demosOnly, setDemosOnly] = useState(false);
  const [limit, setLimit] = useState(60);
  const results = useMemo(() => searchExercises({ q, group, equip, demosOnly }), [q, group, equip, demosOnly]);

  return (
    <div className="browser">
      <input className="search" type="search" placeholder="Search 900+ exercises or muscles…" value={q} onChange={(e) => { setQ(e.target.value); setLimit(60); }} />
      <Chips options={GROUP_OPTS} value={group} onChange={(v) => { setGroup(v); setLimit(60); }} />
      <Chips options={EQUIP_OPTS} value={equip} onChange={(v) => { setEquip(v); setLimit(60); }} />
      <label className="toggle">
        <input type="checkbox" checked={demosOnly} onChange={(e) => setDemosOnly(e.target.checked)} /> Only exercises Tags demos in 3D
      </label>
      <p className="muted small result-count">{results.length} exercises</p>
      <ul className="group-list">
        {results.slice(0, limit).map((e) => (
          <li key={e.id}>
            <button className="group-row" onClick={() => onPick(e.id)}>
              <span>
                <b>{e.name}</b>
                <small>
                  {e.group} · {e.equip}
                </small>
              </span>
              {e.demo ? <span className="demo-mark">▶ Demo</span> : <span className="chev" aria-hidden="true">›</span>}
            </button>
          </li>
        ))}
      </ul>
      {results.length > limit && (
        <button className="btn ghost wide" onClick={() => setLimit((l) => l + 80)}>
          Show more
        </button>
      )}
    </div>
  );
}

export default function Library() {
  const ui = useUI();
  return (
    <div className="library">
      <h1 className="title">Library</h1>
      <ExerciseBrowser onPick={(id) => ui.openExercise(id)} />
    </div>
  );
}
