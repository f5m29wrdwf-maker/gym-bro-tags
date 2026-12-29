// Rules-based plan generator: athletic-build programs for an advanced lifter, ~45 min sessions.
import { CORE, CORE_BY_ID } from '../data/core.js';
import { fitsEquipment, getExercise, alternativesFor } from '../data/exercises.js';

let uidN = 0;
export const uid = () => Date.now().toString(36) + (uidN++).toString(36) + Math.random().toString(36).slice(2, 5);

const S = (prefs, sets, repMin, repMax, note) => ({ prefs, sets, repMin, repMax, note });

export const PROGRAMS = {
  athletic4: {
    name: '4-Day Athletic Split',
    blurb: 'Upper/lower, strength + size + power. Best for leaning out while keeping strength.',
    days: [
      { name: 'Upper Strength', focus: 'Heavy press & pull', slots: [
        S(['benchPress', 'dbBenchPress', 'pushUp'], 4, 4, 6),
        S(['pullUp', 'chinUp', 'latPulldown'], 4, 5, 8, 'Add weight once you hit 8 on all sets'),
        S(['overheadPress', 'dbShoulderPress', 'pikePushUp'], 3, 6, 8),
        S(['barbellRow', 'dbRow', 'seatedCableRow', 'invertedRow'], 3, 6, 8),
        S(['hammerCurl', 'bicepCurl', 'barbellCurl'], 2, 10, 12),
      ] },
      { name: 'Lower Power', focus: 'Explosive legs & heavy squats', slots: [
        S(['boxJump', 'jumpSquat'], 4, 3, 3, 'Full rest. Every rep max height.'),
        S(['squat', 'frontSquat', 'gobletSquat', 'airSquat'], 4, 4, 6),
        S(['rdl', 'dbRdl', 'gluteBridge'], 3, 6, 8),
        S(['bulgarianSplitSquat', 'reverseLunge', 'stepUp'], 3, 8, 10, 'Reps per leg'),
        S(['hangingLegRaise', 'abRollout', 'deadBug'], 3, 10, 15),
      ] },
      { name: 'Upper Hypertrophy', focus: 'Pump, V-taper, arms', slots: [
        S(['inclineDbPress', 'dbBenchPress', 'pushUp'], 3, 8, 12),
        S(['chinUp', 'latPulldown', 'pullUp'], 3, 8, 12),
        S(['dbRow', 'seatedCableRow', 'invertedRow'], 3, 10, 12),
        S(['lateralRaise', 'facePull'], 3, 12, 15, 'Superset with the next exercise'),
        S(['dips', 'tricepPushdown', 'diamondPushUp', 'skullCrusher'], 3, 8, 12),
        S(['bicepCurl', 'barbellCurl', 'hammerCurl'], 3, 10, 12),
      ] },
      { name: 'Lower Athletic + Conditioning', focus: 'Hinge, single-leg, carry, finisher', slots: [
        S(['deadlift', 'rdl', 'kbSwing'], 3, 3, 5),
        S(['reverseLunge', 'walkingLunge', 'stepUp'], 3, 8, 10, 'Reps per leg'),
        S(['hipThrust', 'gluteBridge'], 3, 8, 10),
        S(['farmerCarry'], 3, 40, 40, 'Seconds per carry, go heavy'),
        S(['burpee', 'kbSwing', 'medBallSlam'], 4, 10, 12, 'Finisher: 30 sec rest between rounds'),
        S(['plank', 'sidePlank', 'hollowHold'], 2, 45, 60),
      ] },
    ],
  },
  full3: {
    name: '3-Day Athletic Full Body',
    blurb: 'Three full-body days. Perfect for busy weeks.',
    days: [
      { name: 'Full Body A', focus: 'Squat & bench', slots: [
        S(['squat', 'frontSquat', 'gobletSquat', 'airSquat'], 4, 5, 6),
        S(['benchPress', 'dbBenchPress', 'pushUp'], 4, 5, 6),
        S(['pullUp', 'chinUp', 'latPulldown'], 3, 6, 8),
        S(['lateralRaise', 'facePull'], 3, 12, 15),
        S(['hangingLegRaise', 'abRollout', 'crunch'], 3, 10, 15),
      ] },
      { name: 'Full Body B', focus: 'Deadlift & press', slots: [
        S(['deadlift', 'rdl', 'kbSwing'], 3, 3, 5),
        S(['overheadPress', 'dbShoulderPress', 'pikePushUp'], 3, 6, 8),
        S(['barbellRow', 'dbRow', 'invertedRow'], 3, 6, 8),
        S(['bulgarianSplitSquat', 'reverseLunge'], 3, 8, 10, 'Reps per leg'),
        S(['abRollout', 'deadBug', 'hollowHold'], 3, 8, 12),
      ] },
      { name: 'Full Body C', focus: 'Power & pump', slots: [
        S(['boxJump', 'jumpSquat'], 4, 3, 3),
        S(['frontSquat', 'gobletSquat', 'stepUp'], 3, 6, 8),
        S(['inclineDbPress', 'dips', 'pushUp'], 3, 8, 10),
        S(['chinUp', 'pullUp', 'invertedRow'], 3, 8, 10),
        S(['hipThrust', 'gluteBridge'], 3, 8, 10),
        S(['burpee', 'medBallSlam', 'kbSwing'], 3, 10, 12, 'Finisher'),
      ] },
    ],
  },
  bw3: {
    name: '3-Day Bodyweight Anywhere',
    blurb: 'No gym needed. A pull-up bar helps.',
    equipment: 'bodyweight',
    days: [
      { name: 'Bodyweight A', focus: 'Push & legs', slots: [
        S(['pushUp'], 4, 15, 25),
        S(['jumpSquat', 'airSquat'], 4, 10, 15),
        S(['pullUp', 'chinUp', 'invertedRow'], 4, 6, 10),
        S(['gluteBridge'], 3, 15, 20),
        S(['plank', 'hollowHold'], 3, 45, 60),
        S(['burpee'], 3, 10, 12, 'Finisher'),
      ] },
      { name: 'Bodyweight B', focus: 'Shoulders, back, core', slots: [
        S(['pikePushUp'], 4, 8, 12),
        S(['reverseLunge', 'stepUp', 'bulgarianSplitSquat'], 3, 12, 15, 'Reps per leg'),
        S(['chinUp', 'invertedRow', 'pullUp'], 4, 8, 12),
        S(['diamondPushUp'], 3, 10, 15),
        S(['hollowHold', 'deadBug'], 3, 30, 45),
        S(['mountainClimbers'], 3, 30, 40),
      ] },
      { name: 'Bodyweight C', focus: 'Athletic & conditioning', slots: [
        S(['jumpSquat', 'boxJump'], 4, 8, 10),
        S(['dips', 'pushUp'], 3, 10, 15),
        S(['pullUp', 'chinUp'], 3, 6, 10),
        S(['skaterJumps'], 3, 10, 12, 'Reps per side'),
        S(['hangingLegRaise', 'bicycleCrunch'], 3, 12, 15),
        S(['highKnees', 'jumpingJacks'], 4, 30, 30, '30 sec on, 30 sec off'),
      ] },
    ],
  },
};

function pick(prefs, mode, shuffle, avoid = new Set()) {
  const ok = prefs.filter((id) => CORE_BY_ID[id] && fitsEquipment(CORE_BY_ID[id], mode));
  const pool = ok.length ? ok : prefs;
  if (!shuffle) return pool[0];
  const fresh = pool.filter((id) => !avoid.has(id));
  const list = fresh.length ? fresh : pool;
  return list[Math.floor(Math.random() * list.length)];
}

export function itemFromSlot(slot, exId) {
  return { uid: uid(), exId, sets: slot.sets, repMin: slot.repMin, repMax: slot.repMax, note: slot.note || '' };
}

export function generatePlan(programId = 'athletic4', { mode = 'gym', shuffle = false, previous } = {}) {
  const prog = PROGRAMS[programId] || PROGRAMS.athletic4;
  const m = prog.equipment || mode;
  const days = prog.days.map((d, i) => {
    const avoid = new Set((previous?.days?.[i]?.items || []).map((it) => it.exId));
    return {
      id: uid(),
      name: d.name,
      focus: d.focus,
      items: d.slots.map((s) => itemFromSlot(s, pick(s.prefs, m, shuffle, avoid))),
    };
  });
  return { programId, name: prog.name, mode: m, days, next: 0, createdAt: new Date().toISOString() };
}

export function defaultProgramFor(profile) {
  if (profile?.equipment === 'bodyweight') return 'bw3';
  return (profile?.days || 4) >= 4 ? 'athletic4' : 'full3';
}

// ---------------- focus sessions ----------------
const rnd = (arr) => arr[Math.floor(Math.random() * arr.length)];
// Random pick that fits the equipment, isn't already in the workout and (if possible) wasn't in the last one.
function pickFrom(ids, mode, used, avoid = new Set()) {
  const ok = ids.filter((id) => CORE_BY_ID[id] && fitsEquipment(CORE_BY_ID[id], mode) && !used.has(id));
  if (!ok.length) return null;
  const fresh = ok.filter((id) => !avoid.has(id));
  const id = rnd(fresh.length ? fresh : ok);
  used.add(id);
  return id;
}

const byPattern = (p) => CORE.filter((e) => e.pattern === p).map((e) => e.id);
const byGroup = (g) => CORE.filter((e) => e.group === g).map((e) => e.id);

const FOCUS_RECIPES = {
  abs: { title: 'Abs Shred', slots: [[byGroup('abs'), 3, 12, 15], [byGroup('abs'), 3, 12, 15], [byGroup('abs'), 3, 12, 15], [byGroup('abs'), 3, 12, 15], [byGroup('abs'), 3, 30, 45]] },
  arms: { title: 'Arm Day (Sleeve Busters)', slots: [[byPattern('biceps').concat('chinUp'), 4, 8, 10], [byPattern('triceps').concat('dips'), 4, 8, 10], [byPattern('biceps'), 3, 10, 12], [byPattern('triceps'), 3, 10, 12], [['farmerCarry', 'hammerCurl'], 3, 30, 40]] },
  legs: { title: 'Leg Day (No Skipping)', slots: [[byPattern('power'), 3, 3, 5], [byPattern('squat'), 4, 6, 8], [byPattern('hinge'), 3, 8, 10], [byPattern('lunge'), 3, 10, 12], [byPattern('glute').concat(byPattern('hamstringIso')), 3, 10, 12], [['calfRaise', 'jumpRope'], 3, 12, 15]] },
  chest: { title: 'Chest Day', slots: [[byPattern('hpush'), 4, 6, 8], [byPattern('hpush'), 3, 8, 12], [byPattern('fly'), 3, 12, 15], [['dips', 'pushUp', 'diamondPushUp'], 3, 10, 15], [byGroup('abs'), 2, 12, 15]] },
  back: { title: 'Back Day (Wings)', slots: [[byPattern('vpull'), 4, 6, 10], [byPattern('hpull'), 4, 8, 10], [byPattern('vpull'), 3, 10, 12], [byPattern('hpull'), 3, 10, 12], [['facePull', 'invertedRow'], 3, 15, 20], [['rdl', 'dbRdl', 'kbSwing', 'gluteBridge'], 3, 10, 12]] },
  shoulders: { title: 'Boulder Shoulders', slots: [[byPattern('vpush'), 4, 6, 8], [byPattern('sideDelt'), 4, 12, 15], [byPattern('rearDelt').concat('invertedRow'), 3, 15, 20], [byPattern('vpush'), 3, 10, 12], [['lateralRaise', 'pikePushUp'], 3, 15, 20]] },
  full: { title: 'Full Body Blast', slots: [[byPattern('squat').concat(byPattern('lunge')), 3, 8, 10], [byPattern('hpush'), 3, 8, 10], [byPattern('vpull').concat(byPattern('hpull')), 3, 8, 10], [byPattern('hinge').concat(byPattern('glute')), 3, 8, 10], [byGroup('abs'), 3, 12, 15], [['burpee', 'medBallSlam', 'mountainClimbers', 'jumpSquat'], 3, 10, 12]] },
  quick: { title: 'Quick 20 Circuit', note: '3 rounds, minimal rest. Go!', slots: [[['jumpSquat', 'gobletSquat', 'kbSwing', 'airSquat'], 3, 12, 15], [['pushUp', 'dbBenchPress', 'dips'], 3, 10, 15], [['dbRow', 'chinUp', 'pullUp', 'invertedRow'], 3, 10, 12], [['burpee', 'mountainClimbers', 'medBallSlam'], 3, 10, 15]] },
};

export const CARDIO = [
  { id: 'sprints', name: 'Sprint Intervals', time: '20 min', desc: '5 min warm-up, then 8 × 20 sec all-out sprint / 70 sec walk. Cool down 3 min.', items: [['treadmillSprint', 1, 20, 20]] },
  { id: 'rower', name: 'Rower Repeats', time: '25 min', desc: '6 × 500 m hard with 90 sec easy rowing between. Log your splits in the notes.', items: [['rower', 1, 25, 25]] },
  { id: 'bike', name: 'Air Bike Tabata', time: '15 min', desc: '3 min easy, then 10 × 15 sec max effort / 45 sec easy. Leave nothing.', items: [['bike', 1, 15, 15]] },
  { id: 'zone2', name: 'Zone 2 Incline Walk', time: '35 min', desc: '12% incline, 3.0-3.5 mph. Fat-burning without killing your legs. Great on rest days.', items: [['inclineWalk', 1, 35, 35]] },
  { id: 'burner', name: 'Bodyweight Burner', time: '18 min', desc: '40 sec on / 20 sec off. 3 rounds of all 5 moves. No equipment.', items: [['burpee', 3, 10, 12], ['jumpingJacks', 3, 40, 40], ['mountainClimbers', 3, 40, 40], ['highKnees', 3, 40, 40], ['skaterJumps', 3, 12, 14]] },
  { id: 'rope', name: 'Jump Rope + Slams', time: '15 min', desc: 'EMOM: odd minutes 60 sec rope, even minutes 12 med ball slams. 14 minutes.', items: [['jumpRope', 7, 60, 60], ['medBallSlam', 7, 12, 12]] },
  { id: 'kb', name: 'Kettlebell Conditioning', time: '20 min', desc: '5 rounds: 15 swings, 10 goblet squats, 30 sec farmer carry. Rest 60 sec.', items: [['kbSwing', 5, 15, 15], ['gobletSquat', 5, 10, 10], ['farmerCarry', 5, 30, 30]] },
];

// size 'quick' = 4 random exercises x 3 sets (~15-20 min). 'full' = the whole ~45 min recipe.
// avoid = exercise ids from the last workout for this body part (used only if there are other options).
export const QUICK_COUNT = 4;
export function buildFocus(group, mode = 'gym', { size = 'full', avoid = [] } = {}) {
  const r = FOCUS_RECIPES[group];
  if (!r) return null;
  const quick = size === 'quick' && group !== 'quick';
  const avoidSet = new Set(avoid);
  let slots = r.slots.map((sl, i) => [...sl, i]);
  if (quick) {
    // Random 4 slots, kept in the recipe's order (big lifts first).
    slots = [...slots].sort(() => Math.random() - 0.5).slice(0, QUICK_COUNT).sort((a, b) => a[4] - b[4]);
  }
  const used = new Set();
  const items = [];
  for (const [ids, sets, repMin, repMax] of slots) {
    const id = pickFrom(ids, mode, used, avoidSet);
    if (id) {
      const ex = getExercise(id);
      const timed = ex.unit === 'sec';
      items.push({ uid: uid(), exId: id, sets: quick ? 3 : sets, repMin: timed ? Math.max(30, repMin) : repMin, repMax: timed ? Math.max(40, repMax) : repMax, note: '' });
    }
  }
  if (quick && items.length < QUICK_COUNT) {
    // Top up from anything in the recipe we haven't used yet.
    const all = [...new Set(r.slots.flatMap((sl) => sl[0]))];
    while (items.length < QUICK_COUNT) {
      const id = pickFrom(all, mode, used, avoidSet);
      if (!id) break;
      items.push({ uid: uid(), exId: id, sets: 3, repMin: 10, repMax: 12, note: '' });
    }
  }
  return { title: r.title + (quick ? ' · Quick' : '') + (mode === 'bodyweight' ? ' (Bodyweight)' : ''), note: quick ? '' : r.note || '', items };
}

// Exercises from the most recent focus workout of this body part.
export function lastFocusIds(sessions, group) {
  let best = null;
  for (const s of sessions) if (s.kind === 'focus' && s.group === group && (!best || (s.finishedAt || s.date) > (best.finishedAt || best.date))) best = s;
  return best ? best.items.map((it) => it.exId) : [];
}

// ---------------- per-day reshuffle ----------------
// Each exercise becomes a different one that trains the same thing (same movement pattern).
export function reshuffleItems(items, mode = 'gym') {
  const used = new Set(items.map((it) => it.exId));
  return items.map((it) => {
    const ex = CORE_BY_ID[it.exId] || getExercise(it.exId);
    const pool = ex.pattern
      ? CORE.filter((e) => e.pattern === ex.pattern && !used.has(e.id) && fitsEquipment(e, mode) && (e.unit || 'reps') === (ex.unit || 'reps')).map((e) => e.id)
      : [];
    if (!pool.length) return it;
    const id = rnd(pool);
    used.add(id);
    return { ...it, uid: uid(), exId: id };
  });
}

// One exercise only: a random different pick for the same movement, never one already in the workout.
// Falls back to the same muscle group, then the big library, so one-of-a-kind lifts still shuffle.
export function shuffleOne(exId, takenIds = [], mode = 'gym') {
  const ex = getExercise(exId);
  if (!ex) return null;
  const taken = new Set([exId, ...takenIds]);
  const unit = ex.unit || 'reps';
  const ok = (e) => !taken.has(e.id) && fitsEquipment(e, mode) && (e.unit || 'reps') === unit;
  const alt = alternativesFor(exId, mode);
  for (const pool of [alt.similar, alt.sameGroup, alt.more]) {
    const ids = pool.filter(ok).map((e) => e.id);
    if (ids.length) return rnd(ids);
  }
  return null;
}

// ---------------- burner (1 min AMRAP finisher) ----------------
export const BURNER_MUSCLES = [
  { id: 'chest', label: 'Chest' },
  { id: 'back', label: 'Back' },
  { id: 'shoulders', label: 'Shoulders' },
  { id: 'arms', label: 'Arms' },
  { id: 'legs', label: 'Legs' },
  { id: 'abs', label: 'Abs' },
  { id: 'full', label: 'Full body' },
];
export const BURNERS = {
  chest: { gym: ['pushUp', 'dips', 'dbBenchPress'], bodyweight: ['pushUp', 'dips'] },
  back: { gym: ['invertedRow', 'latPulldown', 'pullUp'], bodyweight: ['invertedRow', 'pullUp'] },
  shoulders: { gym: ['lateralRaise', 'dbShoulderPress', 'pikePushUp'], bodyweight: ['pikePushUp'] },
  arms: { gym: ['bicepCurl', 'tricepPushdown', 'hammerCurl', 'diamondPushUp'], bodyweight: ['diamondPushUp', 'benchDip', 'underhandInvertedRow'] },
  legs: { gym: ['gobletSquat', 'airSquat', 'kbSwing', 'jumpSquat'], bodyweight: ['airSquat', 'jumpSquat'] },
  abs: { gym: ['bicycleCrunch', 'crunch', 'hangingLegRaise'], bodyweight: ['bicycleCrunch', 'crunch', 'hangingLegRaise'] },
  full: { gym: ['burpee', 'kbSwing', 'jumpSquat'], bodyweight: ['burpee', 'jumpSquat'] },
};
export function burnerMuscleFor(exId) {
  const g = getExercise(exId)?.group;
  return BURNERS[g] ? g : 'full';
}
export function burnerOptions(muscle, mode = 'gym') {
  const b = BURNERS[muscle] || BURNERS.full;
  return mode === 'bodyweight' ? b.bodyweight : b.gym;
}

export function buildCardio(id) {
  const c = CARDIO.find((x) => x.id === id);
  if (!c) return null;
  return { title: c.name, note: c.desc, items: c.items.map(([exId, sets, repMin, repMax]) => ({ uid: uid(), exId, sets, repMin, repMax, note: '' })) };
}

export function targetText(item) {
  const ex = getExercise(item.exId);
  const u = ex.unit === 'sec' ? ' sec' : ex.unit === 'min' ? ' min' : '';
  const r = item.repMin === item.repMax ? `${item.repMin}` : `${item.repMin}–${item.repMax}`;
  return `${item.sets} × ${r}${u}`;
}
