// "Last time" + "try this today" suggestions (double progression).
import { getExercise, isBodyweight } from '../data/exercises.js';

export function doneSets(item) {
  return (item.sets || []).filter((s) => s.done && (Number(s.r) > 0 || Number(s.w) > 0));
}

// Most recent finished session containing this exercise (sessions newest first or any order)
export function lastPerformance(sessions, exId, beforeDate) {
  let best = null;
  for (const s of sessions) {
    if (beforeDate && s.date >= beforeDate) continue;
    const it = s.items.find((i) => i.exId === exId && doneSets(i).length);
    if (it && (!best || s.date > best.date)) best = { date: s.date, sets: doneSets(it) };
  }
  return best;
}

export function formatSets(sets, ex) {
  const unit = ex?.unit === 'sec' ? 's' : ex?.unit === 'min' ? ' min' : '';
  return sets
    .map((s) => {
      const w = Number(s.w) || 0;
      const r = Number(s.r) || 0;
      return w ? `${w}×${r}${unit}` : `${r}${unit}`;
    })
    .join(', ');
}

const round5 = (x) => Math.round(x / 5) * 5;

// Returns { weight, reps, text } for today's target.
export function suggest(exId, last, target = {}) {
  const ex = getExercise(exId);
  const repMin = target.repMin ?? 8;
  const repMax = target.repMax ?? 12;
  const timed = ex.unit === 'sec' || ex.unit === 'min';
  const bw = isBodyweight(ex);
  const inc = ex.inc || 5;
  const range = repMin === repMax ? `${repMin}` : `${repMin}–${repMax}`;

  if (!last) {
    if (timed) return { weight: '', reps: repMin, text: `First time. Aim for ${range}${ex.unit === 'min' ? ' min' : ' sec'}.` };
    if (bw) return { weight: '', reps: repMax, text: `First time. Get ${range} clean reps. Leave 1-2 in the tank.` };
    return { weight: '', reps: repMax, text: `First time. Pick a weight you can do for ${repMax} with 2 reps left in the tank.` };
  }

  const sets = last.sets;
  const topW = Math.max(...sets.map((s) => Number(s.w) || 0));
  const topSets = sets.filter((s) => (Number(s.w) || 0) === topW);
  const reps = topSets.map((s) => Number(s.r) || 0);
  const minReps = Math.min(...reps);
  const maxReps = Math.max(...reps);

  if (timed) {
    const step = ex.unit === 'min' ? 2 : 5;
    if (minReps >= repMax) return { weight: topW || '', reps: maxReps + step, text: `Crushed it last time. Go ${maxReps + step}${ex.unit === 'min' ? ' min' : ' sec'}.` };
    return { weight: topW || '', reps: Math.max(repMin, maxReps), text: `Beat ${maxReps}${ex.unit === 'min' ? ' min' : ' sec'}.` };
  }

  if (bw && !topW) {
    if (minReps >= repMax) {
      return ex.inc
        ? { weight: 10, reps: repMin, text: `You owned ${repMax}s. Strap on 10 lb and go ${range}, or add reps.` }
        : { weight: '', reps: maxReps + 1, text: `You owned it. Go for ${maxReps + 1}+ every set, or slow the tempo.` };
    }
    return { weight: '', reps: Math.min(repMax, maxReps + 1), text: `Beat last time: ${Math.min(repMax, maxReps + 1)} reps per set.` };
  }

  if (minReps >= repMax) {
    const w = round5(topW + inc) || topW + inc;
    return { weight: w, reps: repMin, text: `All sets hit ${repMax}. Go up: ${w} × ${range}.` };
  }
  if (minReps < repMin) {
    return { weight: topW, reps: repMin, text: `Stay at ${topW} and own ${repMin}+ on every set.` };
  }
  const goal = Math.min(repMax, minReps + 1);
  return { weight: topW, reps: goal, text: `Same weight, more reps: ${topW} × ${goal}.` };
}

export function sessionVolume(session) {
  let v = 0;
  for (const it of session.items) for (const s of doneSets(it)) v += (Number(s.w) || 0) * (Number(s.r) || 0);
  return v;
}

export function sessionSetCount(session) {
  return session.items.reduce((n, it) => n + doneSets(it).length, 0);
}

// Best estimated 1RM per session for charts (Epley)
export function historyFor(sessions, exId) {
  const out = [];
  for (const s of sessions) {
    for (const it of s.items) {
      if (it.exId !== exId) continue;
      const ds = doneSets(it);
      if (!ds.length) continue;
      const top = ds.reduce((a, b) => ((Number(b.w) || 0) > (Number(a.w) || 0) || ((Number(b.w) || 0) === (Number(a.w) || 0) && (Number(b.r) || 0) > (Number(a.r) || 0)) ? b : a));
      const w = Number(top.w) || 0, r = Number(top.r) || 0;
      out.push({ date: s.date, w, r, e1rm: w ? Math.round(w * (1 + r / 30)) : r, sets: ds });
    }
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : 1));
}
