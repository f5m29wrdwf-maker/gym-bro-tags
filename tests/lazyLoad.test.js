import { describe, it, expect } from 'vitest';
import { getExercise, LIBRARY, loadSteps, searchExercises, alternativesFor } from '../src/data/exercises.js';
import { coachTips } from '../src/screens/DemoOverlay.jsx';

const LIB_ID = 'db:Barbell_Curl'; // a Free Exercise DB entry (not one of the curated core lifts)

describe('exercise library loads its heavy parts later', () => {
  it('names, muscles and equipment are there right away', () => {
    const ex = getExercise(LIB_ID);
    expect(ex.name).toBe('Barbell Curl');
    expect(ex.equip).toBe('barbell');
    expect(ex.muscles).toContain('biceps');
    expect(searchExercises({ q: 'barbell curl' }).some((e) => e.id === LIB_ID)).toBe(true);
    expect(LIBRARY.length).toBeGreaterThan(800);
  });

  it('step-by-step instructions arrive once loaded, and Tags coaches them', async () => {
    await loadSteps();
    const ex = getExercise(LIB_ID);
    expect(ex.steps.length).toBeGreaterThan(2);
    expect(ex.steps[0]).toMatch(/\w/);
    expect(coachTips(ex).filter((t) => t.k === 'step').length).toBe(ex.steps.length);
    expect(alternativesFor(LIB_ID).more.every((e) => Array.isArray(e.steps))).toBe(true);
  });
});
