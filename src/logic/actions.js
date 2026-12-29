// State-changing actions used across screens.
import { getState, setState, today } from '../store.js';
import { generatePlan, uid, defaultProgramFor, reshuffleItems, burnerMuscleFor, burnerOptions, shuffleOne } from './plan.js';
import { lastPerformance, suggest, doneSets } from './progression.js';
import { getExercise } from '../data/exercises.js';
import { adaptiveAdjust } from './nutrition.js';
import { CORE_BY_ID } from '../data/core.js';

// ---------- profile / plan ----------
export function saveProfile(profile, { regenerate = false } = {}) {
  setState((s) => {
    const first = !s.profile;
    const p = { savage: true, eyeColor: 'hazel', minutes: 45, equipment: 'gym', ...s.profile, ...profile };
    if (first) p.startWeight = p.weight;
    const next = { ...s, profile: p };
    if (first || regenerate || !s.plan) next.plan = generatePlan(defaultProgramFor(p), { mode: p.equipment });
    if (first && p.weight) next.weighins = [{ date: today(), w: p.weight }];
    return next;
  });
}

export function setProgram(programId, { shuffle = false } = {}) {
  setState((s) => ({ ...s, plan: generatePlan(programId, { mode: s.profile?.equipment || 'gym', shuffle, previous: s.plan }) }));
}

export function updatePlanDay(dayId, fn) {
  setState((s) => ({
    ...s,
    plan: { ...s.plan, days: s.plan.days.map((d) => (d.id === dayId ? fn(d) : d)) },
  }));
}

export function setNextDay(idx) {
  setState((s) => ({ ...s, plan: { ...s.plan, next: idx } }));
}

export function planItemOps(dayId) {
  const upd = (fn) => updatePlanDay(dayId, (d) => ({ ...d, items: fn(d.items) }));
  return {
    set: (uidv, patch) => upd((items) => items.map((it) => (it.uid === uidv ? { ...it, ...patch } : it))),
    remove: (uidv) => upd((items) => items.filter((it) => it.uid !== uidv)),
    move: (uidv, dir) =>
      upd((items) => {
        const i = items.findIndex((it) => it.uid === uidv);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= items.length) return items;
        const c = [...items];
        [c[i], c[j]] = [c[j], c[i]];
        return c;
      }),
    add: (exId) => {
      const ex = getExercise(exId);
      const timed = ex.unit === 'sec';
      upd((items) => [...items, { uid: uid(), exId, sets: 3, repMin: timed ? 30 : 8, repMax: timed ? 45 : 12, note: '' }]);
    },
    rename: (name) => updatePlanDay(dayId, (d) => ({ ...d, name })),
  };
}

const insertAt = (arr, i, x) => [...arr.slice(0, i), x, ...arr.slice(i)];
const once = (f) => {
  let used = false;
  return () => {
    if (!used) (used = true), f();
  };
};

// ---------- workouts ----------
function buildSets(item, sessions) {
  const last = lastPerformance(sessions, item.exId);
  const sug = suggest(item.exId, last, item);
  return Array.from({ length: item.sets || 3 }, () => ({ w: sug.weight === '' ? '' : String(sug.weight), r: '', done: false }));
}

export function reshuffleDay(dayId) {
  updatePlanDay(dayId, (d) => ({ ...d, items: reshuffleItems(d.items, getState().plan?.mode || 'gym') }));
}

// burner: true for plan days and Full body-part workouts. equip: 'gym' | 'bodyweight'.
export function startWorkout({ title, items, dayId = null, note = '', kind = 'plan', group = null, equip = 'gym', burner = false }) {
  const s = getState();
  const muscle = items.length ? burnerMuscleFor(items[0].exId) : 'full';
  const active = {
    id: uid(),
    title,
    note,
    kind,
    dayId,
    group,
    equip,
    burner: burner ? { muscle, exId: burnerOptions(muscle, equip)[0], w: '', reps: '', logged: false } : null,
    startedAt: new Date().toISOString(),
    items: items.map((it) => ({ uid: uid(), planUid: it.uid, exId: it.exId, repMin: it.repMin, repMax: it.repMax, note: it.note || '', sets: buildSets(it, s.sessions) })),
  };
  setState({ ...s, active });
}

export function updateActive(fn) {
  setState((s) => (s.active ? { ...s, active: fn(s.active) } : s));
}

export const activeOps = {
  setField: (itemUid, idx, patch) =>
    updateActive((a) => ({ ...a, items: a.items.map((it) => (it.uid === itemUid ? { ...it, sets: it.sets.map((st, i) => (i === idx ? { ...st, ...patch } : st)) } : it)) })),
  addSet: (itemUid) =>
    updateActive((a) => ({
      ...a,
      items: a.items.map((it) => {
        if (it.uid !== itemUid) return it;
        const prev = it.sets.at(-1) || { w: '', r: '' };
        return { ...it, sets: [...it.sets, { w: prev.w, r: '', done: false }] };
      }),
    })),
  // Both removes return an undo function that puts the thing back where it was,
  // keeping anything logged in between. Undo is ignored once that workout is over.
  removeSet: (itemUid, idx) => {
    const a0 = getState().active;
    const gone = a0?.items.find((it) => it.uid === itemUid)?.sets[idx];
    updateActive((a) => ({ ...a, items: a.items.map((it) => (it.uid === itemUid ? { ...it, sets: it.sets.filter((_, i) => i !== idx) } : it)) }));
    return once(() => {
      if (!gone || getState().active?.id !== a0.id) return;
      updateActive((a) => ({ ...a, items: a.items.map((it) => (it.uid === itemUid ? { ...it, sets: insertAt(it.sets, idx, gone) } : it)) }));
    });
  },
  removeItem: (itemUid) => {
    const a0 = getState().active;
    const idx = a0?.items.findIndex((it) => it.uid === itemUid) ?? -1;
    const gone = a0?.items[idx];
    updateActive((a) => ({ ...a, items: a.items.filter((it) => it.uid !== itemUid) }));
    return once(() => {
      if (!gone || getState().active?.id !== a0.id) return;
      updateActive((a) => (a.items.some((it) => it.uid === itemUid) ? a : { ...a, items: insertAt(a.items, idx, gone) }));
    });
  },
  addItem: (exId) => {
    const s = getState();
    const ex = getExercise(exId);
    const timed = ex.unit === 'sec' || ex.unit === 'min';
    const item = { uid: uid(), exId, repMin: timed ? 30 : 8, repMax: timed ? 45 : 12, sets: 3 };
    updateActive((a) => ({ ...a, items: [...a.items, { ...item, note: '', sets: buildSets(item, s.sessions) }] }));
  },
  burner: (patch) => updateActive((a) => (a.burner ? { ...a, burner: { ...a.burner, ...patch } } : a)),
  // New random pick for one exercise. Returns { exId, undo } or null when nothing else fits.
  shuffle: (itemUid, mode) => {
    const a0 = getState().active;
    const it = a0?.items.find((x) => x.uid === itemUid);
    if (!it) return null;
    const exId = shuffleOne(it.exId, a0.items.map((x) => x.exId), mode);
    if (!exId) return null;
    activeOps.swap(itemUid, exId, false);
    const undo = once(() => {
      if (getState().active?.id !== a0.id) return;
      updateActive((a) => ({ ...a, items: a.items.map((x) => (x.uid === itemUid ? it : x)) }));
    });
    return { exId, undo };
  },
  swap: (itemUid, exId, alsoPlan) => {
    const s = getState();
    const a = s.active;
    const it = a?.items.find((x) => x.uid === itemUid);
    if (!it) return;
    const fresh = buildSets({ ...it, exId, sets: it.sets.length }, s.sessions);
    updateActive((a) => ({ ...a, items: a.items.map((x) => (x.uid === itemUid ? { ...x, exId, sets: fresh } : x)) }));
    if (alsoPlan && a.dayId && it.planUid) planItemOps(a.dayId).set(it.planUid, { exId });
  },
};

export function finishWorkout() {
  const s = getState();
  const a = s.active;
  if (!a) return null;
  const items = a.items
    .map((it) => ({ exId: it.exId, repMin: it.repMin, repMax: it.repMax, sets: doneSets(it).map(({ w, r }) => ({ w: Number(w) || 0, r: Number(r) || 0, done: true })) }))
    .filter((it) => it.sets.length);
  const minutes = Math.max(1, Math.round((Date.now() - new Date(a.startedAt).getTime()) / 60000));
  const b = a.burner?.logged && Number(a.burner.reps) > 0 ? { date: today(), exId: a.burner.exId, w: Number(a.burner.w) || 0, reps: Number(a.burner.reps) } : null;
  const session = { id: a.id, date: today(), finishedAt: new Date().toISOString(), title: a.title, kind: a.kind, dayId: a.dayId, group: a.group || null, minutes, items };
  if (b) session.burner = { exId: b.exId, w: b.w, reps: b.reps };
  setState((st) => {
    const next = { ...st, active: null };
    if (items.length) next.sessions = [...st.sessions, session];
    if (b && items.length) next.burners = [...(st.burners || []), b];
    if (items.length && a.dayId && st.plan) {
      const idx = st.plan.days.findIndex((d) => d.id === a.dayId);
      if (idx >= 0) next.plan = { ...st.plan, next: (idx + 1) % st.plan.days.length };
    }
    return next;
  });
  return items.length ? session : null;
}

// Most recent logged burner for this exercise (optionally before a date).
export function lastBurner(burners, exId) {
  let best = null;
  for (const b of burners || []) if (b.exId === exId && (!best || b.date >= best.date)) best = b;
  return best;
}

// 'first' | 'beat' | 'tie' | 'miss'
export function burnerVerdict(last, reps) {
  if (!last) return 'first';
  if (reps > last.reps) return 'beat';
  if (reps === last.reps) return 'tie';
  return 'miss';
}

export function discardWorkout() {
  setState((s) => ({ ...s, active: null }));
}

export function deleteSession(id) {
  const all = getState().sessions;
  const idx = all.findIndex((x) => x.id === id);
  const gone = all[idx];
  setState((s) => ({ ...s, sessions: s.sessions.filter((x) => x.id !== id) }));
  return once(() => {
    if (gone) setState((s) => (s.sessions.some((x) => x.id === id) ? s : { ...s, sessions: insertAt(s.sessions, idx, gone) }));
  });
}

// ---------- weigh-ins ----------
export function addWeighin(w, date = today()) {
  let note = null;
  setState((s) => {
    const weighins = [...s.weighins.filter((x) => x.date !== date), { date, w: Number(w) }].sort((a, b) => (a.date < b.date ? -1 : 1));
    const next = { ...s, weighins };
    const adj = adaptiveAdjust({ ...next });
    if (adj) {
      next.calAdjust = (s.calAdjust || 0) + adj.delta;
      next.lastAdjust = new Date().toISOString();
      note = adj.reason;
    }
    return next;
  });
  return note;
}

// ---------- insights for Tags ----------
export function daysSince(dateStr) {
  if (!dateStr) return Infinity;
  const d = new Date(dateStr + 'T12:00:00');
  return Math.floor((Date.now() - d.getTime()) / 864e5);
}

export function lastSessionDate(sessions) {
  return sessions.reduce((m, s) => (!m || s.date > m ? s.date : m), null);
}

export function legDaySkipped(sessions) {
  const recent = sessions.filter((s) => daysSince(s.date) <= 8);
  if (recent.length < 2) return false;
  return !recent.some((s) => s.items.some((it) => getExercise(it.exId).group === 'legs'));
}

export function weekStart(d = new Date()) {
  const x = new Date(d);
  const day = (x.getDay() + 6) % 7; // Monday = 0
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - day);
  return x;
}

export function workoutsThisWeek(sessions) {
  const ws = weekStart();
  return new Set(sessions.filter((s) => new Date(s.date + 'T12:00:00') >= ws).map((s) => s.date)).size;
}

export function weekStreak(sessions, target) {
  let streak = 0;
  const ws = weekStart();
  const countIn = (start) => {
    const end = new Date(start.getTime() + 7 * 864e5);
    return new Set(sessions.filter((s) => {
      const d = new Date(s.date + 'T12:00:00');
      return d >= start && d < end;
    }).map((s) => s.date)).size;
  };
  if (countIn(ws) >= target) streak++;
  for (let k = 1; k < 200; k++) {
    const start = new Date(ws.getTime() - k * 7 * 864e5);
    if (countIn(start) >= target) streak++;
    else break;
  }
  return streak;
}

export function pickGreeting(state) {
  const { sessions, lastBackup } = state;
  const last = lastSessionDate(sessions);
  const ds = daysSince(last);
  if (sessions.length && ds >= 7) return 'longGone';
  if (sessions.length && ds >= 3) return 'missed';
  if (legDaySkipped(sessions)) return 'legDay';
  if (sessions.length >= 2 && (!lastBackup || Date.now() - new Date(lastBackup) > 7 * 864e5)) return 'backup';
  if (weekStreak(sessions, state.profile?.days || 4) >= 2 && Math.random() < 0.4) return 'streak';
  return null;
}

export const isCore = (id) => !!CORE_BY_ID[id];
