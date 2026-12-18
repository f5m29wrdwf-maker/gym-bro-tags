import { describe, it, expect } from 'vitest';
import { suggest, lastPerformance, historyFor } from '../src/logic/progression.js';
import { targets, trend, adaptiveAdjust, bmr } from '../src/logic/nutrition.js';
import { generatePlan, PROGRAMS, buildFocus, buildCardio, CARDIO } from '../src/logic/plan.js';
import { alternativesFor, getExercise, searchExercises, fitsEquipment, LIBRARY } from '../src/data/exercises.js';
import { CORE } from '../src/data/core.js';
import { CLIPS } from '../src/tags/clips.js';
import { mirror, expand } from '../src/tags/pose.js';
import { validateBackup } from '../src/logic/backup.js';
import { quip, QUIPS } from '../src/logic/quips.js';

const sess = (date, exId, sets) => ({ date, items: [{ exId, sets: sets.map(([w, r]) => ({ w, r, done: true })) }] });

describe('progression', () => {
  it('suggests going up when every set hits the top of the range', () => {
    const last = { sets: [{ w: 185, r: 6 }, { w: 185, r: 6 }, { w: 185, r: 6 }] };
    const s = suggest('benchPress', last, { repMin: 4, repMax: 6 });
    expect(s.weight).toBe(190);
    expect(s.text).toMatch(/190/);
  });
  it('uses bigger jumps for lower body barbell lifts', () => {
    const s = suggest('squat', { sets: [{ w: 225, r: 6 }, { w: 225, r: 6 }] }, { repMin: 4, repMax: 6 });
    expect(s.weight).toBe(235);
  });
  it('keeps weight and adds a rep in the middle of the range', () => {
    const s = suggest('benchPress', { sets: [{ w: 185, r: 5 }, { w: 185, r: 4 }] }, { repMin: 4, repMax: 6 });
    expect(s).toMatchObject({ weight: 185, reps: 5 });
  });
  it('holds the weight when reps fall below the minimum', () => {
    const s = suggest('benchPress', { sets: [{ w: 185, r: 3 }] }, { repMin: 4, repMax: 6 });
    expect(s.weight).toBe(185);
    expect(s.text).toMatch(/Stay/);
  });
  it('first time has no weight suggestion', () => {
    expect(suggest('benchPress', null, { repMin: 4, repMax: 6 }).weight).toBe('');
  });
  it('bodyweight pull-ups suggest adding weight after maxing reps', () => {
    const s = suggest('pullUp', { sets: [{ w: 0, r: 8 }, { w: 0, r: 8 }] }, { repMin: 5, repMax: 8 });
    expect(s.weight).toBe(10);
  });
  it('finds the most recent performance', () => {
    const sessions = [sess('2026-12-01', 'squat', [[200, 5]]), sess('2026-12-08', 'squat', [[210, 5]]), sess('2026-12-04', 'benchPress', [[185, 5]])];
    expect(lastPerformance(sessions, 'squat').sets[0].w).toBe(210);
    expect(historyFor(sessions, 'squat').map((h) => h.w)).toEqual([200, 210]);
  });
});

describe('nutrition', () => {
  const me = { age: 34, heightIn: 70, weight: 190, goalWeight: 177, days: 4 };
  it('matches the numbers promised for a 34yo, 5\'10", 190 lb male cutting to 177', () => {
    expect(Math.round(bmr(me))).toBeGreaterThan(1790);
    const t = targets(me);
    expect(t.cutting).toBe(true);
    expect(t.calories).toBeGreaterThanOrEqual(2250);
    expect(t.calories).toBeLessThanOrEqual(2350);
    expect(t.protein).toBe(180);
  });
  it('computes weekly trend and adapts calories when the cut stalls', () => {
    const now = new Date('2026-12-31T12:00:00');
    const w = [['2026-12-14', 190], ['2026-12-18', 190.2], ['2026-12-22', 189.9], ['2026-12-28', 190], ['2026-12-31', 189.9]].map(([date, w]) => ({ date, w }));
    expect(Math.abs(trend(w, 21, now))).toBeLessThan(0.4);
    const adj = adaptiveAdjust({ profile: me, weighins: w, calAdjust: 0, lastAdjust: null }, now);
    expect(adj.delta).toBe(-150);
  });
});

describe('plans', () => {
  it('every program builds with real exercises and ~45 min sized days', () => {
    for (const id of Object.keys(PROGRAMS)) {
      const p = generatePlan(id);
      for (const d of p.days) {
        expect(d.items.length).toBeGreaterThanOrEqual(4);
        expect(d.items.length).toBeLessThanOrEqual(6);
        for (const it of d.items) expect(getExercise(it.exId).name).not.toMatch(/^db:/);
      }
    }
  });
  it('bodyweight program uses only bodyweight-friendly exercises', () => {
    const p = generatePlan('bw3');
    for (const d of p.days) for (const it of d.items) expect(fitsEquipment(getExercise(it.exId), 'bodyweight')).toBe(true);
  });
  it('focus workouts exist for every group in gym and bodyweight modes', () => {
    for (const g of ['abs', 'arms', 'legs', 'chest', 'back', 'shoulders', 'full', 'quick']) {
      for (const m of ['gym', 'bodyweight']) {
        const f = buildFocus(g, m);
        expect(f.items.length, `${g}/${m}`).toBeGreaterThanOrEqual(3);
        for (const it of f.items) expect(fitsEquipment(getExercise(it.exId), m)).toBe(true);
      }
    }
    for (const c of CARDIO) expect(buildCardio(c.id).items.length).toBeGreaterThan(0);
  });
  it('abs-only focus is all abs', () => {
    const f = buildFocus('abs', 'gym');
    for (const it of f.items) expect(getExercise(it.exId).group).toBe('abs');
  });
});

describe('exercise data', () => {
  it('has a big library', () => {
    expect(LIBRARY.length).toBeGreaterThan(800);
    expect(searchExercises({ q: 'curl' }).length).toBeGreaterThan(20);
  });
  it('every core demo points at a real animation clip', () => {
    for (const e of CORE) if (e.demo) expect(CLIPS[e.demo], e.id).toBeTruthy();
    expect(CORE.filter((e) => e.demo).length).toBeGreaterThanOrEqual(45);
  });
  it('swaps offer similar exercises', () => {
    const a = alternativesFor('benchPress');
    expect(a.similar.map((e) => e.id)).toContain('dbBenchPress');
    const bw = alternativesFor('benchPress', 'bodyweight');
    expect(bw.similar.map((e) => e.id)).toContain('pushUp');
    expect(bw.similar.every((e) => fitsEquipment(e, 'bodyweight'))).toBe(true);
  });
});

describe('Tags', () => {
  it('mirrors poses left/right', () => {
    const m = mirror({ lSho: [0.1, 0.2, 0.3], hipsPos: [0.5, 1, 0], lFootIK: { t: [0.2, 0, 0], pole: [1, 0, 0] } });
    expect(m.rSho).toEqual([0.1, -0.2, -0.3]);
    expect(m.hipsPos).toEqual([-0.5, 1, 0]);
    expect(m.rFootIK.t).toEqual([-0.2, 0, 0]);
    expect(expand({ sho: [1, 2, 3] }).rSho).toEqual([1, -2, -3]);
  });
  it('clean mode never curses', () => {
    for (const k of Object.keys(QUIPS)) for (let i = 0; i < 20; i++) expect(quip(k, false).text).not.toMatch(/fuck|shit|bitch|damn|hell yes/i);
  });
});

describe('backup', () => {
  it('validates backup files', () => {
    expect(validateBackup({ app: 'gym-bro-tags', state: { sessions: [], weighins: [] } })).toBeNull();
    expect(validateBackup({ app: 'other' })).toBeTruthy();
  });
});

import { validatePack } from '../src/tags/photoPack.js';
describe('photo pack', () => {
  it('accepts a valid pack and rejects others', () => {
    const ok = { kind: 'gym-bro-tags-pack', version: 1, poses: { flex: { src: 'data:image/webp;base64,AAAA', w: 10, h: 20 } } };
    expect(validatePack(ok)).toBe(null);
    expect(validatePack({ version: 1 })).toMatch(/isn’t a Tags photo pack/);
    expect(validatePack({ ...ok, poses: { thumbsUp: ok.poses.flex } })).toMatch(/main pose/);
    expect(validatePack({ ...ok, poses: { flex: ok.poses.flex, dance: ok.poses.flex } })).toMatch(/Unknown pose/);
  });
});
