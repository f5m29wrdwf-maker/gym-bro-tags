import { describe, it, expect } from 'vitest';
import { shuffleOne } from '../src/logic/plan.js';
import { getExercise } from '../src/data/exercises.js';

const many = (f, n = 60) => Array.from({ length: n }, f);

describe('shuffle a single exercise', () => {
  it('picks a different exercise for the same movement', () => {
    const picks = new Set(many(() => shuffleOne('benchPress', ['benchPress', 'barbellRow'], 'gym')));
    expect(picks.has('benchPress')).toBe(false);
    for (const id of picks) expect(['dbBenchPress', 'inclineDbPress', 'pushUp', 'dips']).toContain(id);
    expect(picks.size).toBeGreaterThan(1); // it's random, not always the same swap
  });
  it('never picks something already in the workout', () => {
    const day = ['benchPress', 'dbBenchPress', 'inclineDbPress', 'pushUp'];
    for (const id of many(() => shuffleOne('benchPress', day, 'gym'))) expect(id).toBe('dips');
  });
  it('stays bodyweight on a bodyweight plan', () => {
    for (const id of many(() => shuffleOne('pushUp', ['pushUp'], 'bodyweight'))) expect(getExercise(id).equip).toMatch(/bodyweight|bar/);
  });
  it('still finds something for a one-of-a-kind exercise (lateral raise)', () => {
    const id = shuffleOne('lateralRaise', ['lateralRaise'], 'gym');
    expect(id).toBeTruthy();
    expect(id).not.toBe('lateralRaise');
    expect(getExercise(id).group).toBe('shoulders');
  });
  it('keeps timed holds as timed holds', () => {
    for (const id of many(() => shuffleOne('plank', ['plank'], 'gym'), 30)) expect(getExercise(id).unit).toBe('sec');
  });
});
