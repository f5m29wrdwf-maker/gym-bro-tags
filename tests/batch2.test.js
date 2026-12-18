import { describe, it, expect } from 'vitest';
import { buildFocus, lastFocusIds, reshuffleItems, generatePlan, burnerMuscleFor, burnerOptions, BURNERS, QUICK_COUNT } from '../src/logic/plan.js';
import { lastBurner, burnerVerdict } from '../src/logic/actions.js';
import { lastPerformance } from '../src/logic/progression.js';
import { getExercise, fitsEquipment } from '../src/data/exercises.js';
import { CORE_BY_ID } from '../src/data/core.js';
import { QUIPS, quip } from '../src/logic/quips.js';
import { coachTips } from '../src/screens/DemoOverlay.jsx';

const GROUPS = ['abs', 'arms', 'legs', 'chest', 'back', 'shoulders', 'full'];

describe('quick body-part workouts', () => {
  it('Quick = 4 different exercises x 3 sets for every body part, gym and bodyweight', () => {
    for (const g of GROUPS)
      for (const m of ['gym', 'bodyweight']) {
        for (let k = 0; k < 20; k++) {
          const f = buildFocus(g, m, { size: 'quick' });
          expect(f.items.length, `${g} ${m}`).toBe(QUICK_COUNT);
          expect(new Set(f.items.map((i) => i.exId)).size).toBe(QUICK_COUNT);
          expect(f.items.every((i) => i.sets === 3)).toBe(true);
          if (m === 'bodyweight') expect(f.items.every((i) => fitsEquipment(getExercise(i.exId), 'bodyweight'))).toBe(true);
        }
      }
  });
  it('Full keeps the long version', () => {
    expect(buildFocus('legs', 'gym', { size: 'full' }).items.length).toBeGreaterThan(QUICK_COUNT);
  });
  it('avoids last session exercises when there are other options', () => {
    for (let k = 0; k < 30; k++) {
      const a = buildFocus('chest', 'gym', { size: 'quick' });
      const b = buildFocus('chest', 'gym', { size: 'quick', avoid: a.items.map((i) => i.exId) });
      const overlap = b.items.filter((i) => a.items.some((x) => x.exId === i.exId)).length;
      expect(overlap).toBeLessThan(QUICK_COUNT);
    }
  });
  it('finds the last focus session for a body part', () => {
    const sessions = [
      { kind: 'focus', group: 'arms', date: '2026-01-01', items: [{ exId: 'bicepCurl' }] },
      { kind: 'focus', group: 'arms', date: '2026-01-05', items: [{ exId: 'hammerCurl' }] },
      { kind: 'plan', date: '2026-01-06', items: [{ exId: 'squat' }] },
    ];
    expect(lastFocusIds(sessions, 'arms')).toEqual(['hammerCurl']);
    expect(lastFocusIds(sessions, 'legs')).toEqual([]);
  });
});

describe('per-day new exercises', () => {
  it('swaps each exercise for one with the same movement pattern', () => {
    const plan = generatePlan('athletic4', { mode: 'gym' });
    const day = plan.days[0];
    const out = reshuffleItems(day.items, 'gym');
    expect(out.length).toBe(day.items.length);
    let changed = 0;
    out.forEach((it, i) => {
      const before = CORE_BY_ID[day.items[i].exId];
      expect(CORE_BY_ID[it.exId].pattern).toBe(before.pattern);
      if (it.exId !== before.id) changed++;
    });
    expect(changed).toBeGreaterThan(day.items.length / 2);
    expect(new Set(out.map((i) => i.exId)).size).toBe(out.length);
  });
  it('stays bodyweight on bodyweight plans', () => {
    const plan = generatePlan('bw3', { mode: 'bodyweight' });
    for (const d of plan.days) for (const it of reshuffleItems(d.items, 'bodyweight')) expect(fitsEquipment(getExercise(it.exId), 'bodyweight')).toBe(true);
  });
});

describe('burner', () => {
  it('targets the first exercise muscle and has options for every muscle', () => {
    expect(burnerMuscleFor('benchPress')).toBe('chest');
    expect(burnerMuscleFor('squat')).toBe('legs');
    expect(burnerMuscleFor('burpee')).toBe('full');
    for (const m of Object.keys(BURNERS))
      for (const mode of ['gym', 'bodyweight']) {
        const opts = burnerOptions(m, mode);
        expect(opts.length).toBeGreaterThan(0);
        for (const id of opts) {
          expect(CORE_BY_ID[id], id).toBeTruthy();
          expect(CORE_BY_ID[id].unit || 'reps').toBe('reps');
          if (mode === 'bodyweight') expect(fitsEquipment(CORE_BY_ID[id], 'bodyweight')).toBe(true);
        }
      }
  });
  it('keeps its own last-time and verdicts', () => {
    const burners = [
      { date: '2026-01-01', exId: 'pushUp', reps: 30, w: 0 },
      { date: '2026-01-08', exId: 'pushUp', reps: 34, w: 0 },
      { date: '2026-01-09', exId: 'airSquat', reps: 50, w: 0 },
    ];
    expect(lastBurner(burners, 'pushUp').reps).toBe(34);
    expect(burnerVerdict(null, 10)).toBe('first');
    expect(burnerVerdict({ reps: 34 }, 35)).toBe('beat');
    expect(burnerVerdict({ reps: 34 }, 34)).toBe('tie');
    expect(burnerVerdict({ reps: 34 }, 20)).toBe('miss');
  });
  it('never counts toward the main lifts', () => {
    const sessions = [
      { date: '2026-01-01', items: [{ exId: 'pushUp', sets: [{ w: 0, r: 15, done: true }] }] },
      { date: '2026-01-08', items: [{ exId: 'benchPress', sets: [{ w: 185, r: 8, done: true }] }], burner: { exId: 'pushUp', reps: 40, w: 0 } },
    ];
    const last = lastPerformance(sessions, 'pushUp');
    expect(last.date).toBe('2026-01-01');
    expect(last.sets[0].r).toBe(15);
  });
});

describe('demo coach + new lines', () => {
  it('builds tips from cues, steps and mistakes', () => {
    const t = coachTips(getExercise('squat'));
    expect(t.filter((x) => x.k === 'tip').length).toBe(getExercise('squat').cues.length);
    expect(t.some((x) => x.k === 'bad')).toBe(true);
    expect(t.at(-1).k).toBe('end');
    expect(coachTips({ name: 'x' }).length).toBe(2);
  });
  it('has the new pools', () => {
    expect(QUIPS.weak.length).toBeGreaterThanOrEqual(12);
    expect(QUIPS.cocky.length).toBeGreaterThanOrEqual(15);
    expect(QUIPS.pump.length).toBeGreaterThanOrEqual(15);
    for (const k of ['burnerBeat', 'burnerMiss', 'burnerTie', 'burnerFirst', 'burnerStart', 'skip', 'dayShuffle']) expect(QUIPS[k]?.length, k).toBeGreaterThan(0);
  });
  it('clean mode never curses, even when mixing pools', () => {
    for (let i = 0; i < 400; i++)
      for (const k of ['poke', 'setMissed', 'workoutStart', 'skip', 'missed', 'burnerMiss']) expect(quip(k, false).text).not.toMatch(/fuck|shit|bitch|damn|bastard|pissed|ass\b/i);
  });
});

import { stepPics, picsForTips } from '../src/data/stepPics.js';
import { LIBRARY } from '../src/data/exercises.js';
import { existsSync } from 'node:fs';

describe('step photos', () => {
  it('every library exercise with photos points at real files', () => {
    let n = 0;
    for (const e of LIBRARY) {
      const p = stepPics(e);
      if (!p) continue;
      n++;
      for (const src of p) expect(existsSync('public/' + decodeURIComponent(src)), src).toBe(true);
    }
    expect(n).toBeGreaterThan(850);
    for (const id of ['legPress', 'latPulldown', 'cableFly']) for (const src of stepPics(getExercise(id))) expect(existsSync('public/' + decodeURIComponent(src))).toBe(true);
  });
  it('setup steps show the start photo, the movement shows the finish', () => {
    const tips = [
      { k: 'step', text: 'Grab the bar. This will be your starting position.' },
      { k: 'step', text: 'Pull the bar to your chest.' },
      { k: 'step', text: 'Slowly return to the starting position.' },
      { k: 'end', text: 'done' },
    ];
    expect(picsForTips(tips)).toEqual([0, 1, 0, 1]);
  });
});
