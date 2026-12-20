// Unified exercise lookup: curated core exercises + the 800+ public-domain Free Exercise DB.
// library.json holds what every screen needs (names, muscles, equipment). The step-by-step
// text is three quarters of the data and only read in demos and details, so it loads later.
import { useSyncExternalStore } from 'react';
import LIB_RAW from './library.json';
import { CORE, CORE_BY_ID } from './core.js';

const GROUP_OF = {
  abdominals: 'abs', biceps: 'arms', triceps: 'arms', forearms: 'arms', chest: 'chest',
  lats: 'back', 'middle back': 'back', 'lower back': 'back', traps: 'back',
  shoulders: 'shoulders', neck: 'shoulders',
  quadriceps: 'legs', hamstrings: 'legs', glutes: 'legs', calves: 'legs', adductors: 'legs', abductors: 'legs',
};
const EQUIP_OF = {
  'body only': 'bodyweight', barbell: 'barbell', 'e-z curl bar': 'barbell', dumbbell: 'dumbbell', cable: 'cable',
  machine: 'machine', kettlebells: 'kettlebell', bands: 'bands', 'medicine ball': 'medball',
  'exercise ball': 'other', 'foam roll': 'other', other: 'other',
};

export const LIBRARY = LIB_RAW.map((x) => {
  const group = x.category === 'cardio' ? 'cardio' : x.category === 'stretching' ? 'mobility' : GROUP_OF[x.primary[0]] || 'full';
  const equip = EQUIP_OF[x.equipment] || 'other';
  const legs = group === 'legs';
  return {
    id: x.id,
    name: x.name,
    group,
    muscles: [...x.primary, ...x.secondary],
    equip,
    bw: equip === 'bodyweight',
    level: x.level,
    category: x.category,
    inc: equip === 'barbell' && legs ? 10 : 5,
    unit: x.category === 'stretching' ? 'sec' : 'reps',
    demo: null,
  };
});

const LIB_BY_ID = Object.fromEntries(LIBRARY.map((e) => [e.id, e]));

let stepsPromise = null;
const stepSubs = new Set();
export function loadSteps() {
  stepsPromise ||= import('./library-steps.json').then(({ default: steps }) => {
    for (const e of LIBRARY) e.steps = steps[e.id] || [];
    stepSubs.forEach((f) => f());
  });
  return stepsPromise;
}
export const stepsLoaded = () => !!LIBRARY[0]?.steps;
export function onStepsLoaded(f) {
  stepSubs.add(f);
  return () => stepSubs.delete(f);
}
// Re-renders a screen once the steps arrive (and starts loading them if nothing has yet).
export function useStepsLoaded() {
  return useSyncExternalStore(
    (f) => {
      loadSteps();
      return onStepsLoaded(f);
    },
    stepsLoaded
  );
}

export const ALL = [...CORE, ...LIBRARY];

export function getExercise(id) {
  return CORE_BY_ID[id] || LIB_BY_ID[id] || { id, name: id.replace(/^db:/, '').replace(/_/g, ' '), group: 'full', muscles: [], equip: 'other', demo: null, inc: 5, unit: 'reps' };
}

export const unitOf = (ex) => ex.unit || 'reps';
export const isBodyweight = (ex) => !!ex.bw || ex.equip === 'bodyweight';

const BW_EQUIP = new Set(['bodyweight', 'bar']);
export function fitsEquipment(ex, mode) {
  if (mode === 'bodyweight') return BW_EQUIP.has(ex.equip) || !!ex.bwOk;
  return true;
}

// Swap candidates: same movement pattern first (core), then library exercises hitting the same group/muscle.
export function alternativesFor(id, mode = 'gym', limit = 30) {
  const ex = getExercise(id);
  const same = CORE.filter((e) => e.id !== id && ex.pattern && e.pattern === ex.pattern && fitsEquipment(e, mode));
  const sameGroupCore = CORE.filter((e) => e.id !== id && !same.includes(e) && e.group === ex.group && fitsEquipment(e, mode));
  const m0 = ex.muscles?.[0];
  const lib = LIBRARY.filter(
    (e) => e.id !== id && e.group === ex.group && e.category !== 'stretching' && fitsEquipment(e, mode) && (!m0 || e.muscles.some((m) => m0.includes(m) || m.includes(m0)))
  );
  return { similar: same, sameGroup: sameGroupCore, more: lib.slice(0, limit) };
}

export function searchExercises({ q = '', group = 'all', equip = 'all', demosOnly = false }) {
  const needle = q.trim().toLowerCase();
  return ALL.filter((e) => {
    if (demosOnly && !e.demo) return false;
    if (group !== 'all' && e.group !== group) return false;
    if (equip !== 'all') {
      if (equip === 'bodyweight' ? !BW_EQUIP.has(e.equip) : e.equip !== equip) return false;
    }
    if (needle && !e.name.toLowerCase().includes(needle) && !e.muscles.some((m) => m.includes(needle))) return false;
    return true;
  });
}
