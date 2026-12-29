import { describe, it, expect, beforeEach } from 'vitest';
import { getState, setState, DEFAULT_STATE } from '../src/store.js';
import { activeOps, deleteSession } from '../src/logic/actions.js';

const set = (w, r, done = false) => ({ w, r, done });
const item = (uid, exId, sets) => ({ uid, exId, repMin: 8, repMax: 12, note: '', sets });

beforeEach(() => {
  setState(() => ({
    ...DEFAULT_STATE,
    active: { id: 'w1', title: 'Push', items: [item('a', 'benchPress', [set('185', '8', true), set('185', '')]), item('b', 'ohp', [set('95', '')]), item('c', 'dips', [set('', '')])] },
    sessions: [{ id: 's1', date: '2026-12-01', items: [] }, { id: 's2', date: '2026-12-03', items: [] }, { id: 's3', date: '2026-12-05', items: [] }],
  }));
});

describe('undo for quick deletes', () => {
  it('putting a removed exercise back returns it to the same spot', () => {
    const undo = activeOps.removeItem('b');
    expect(getState().active.items.map((x) => x.uid)).toEqual(['a', 'c']);
    undo();
    expect(getState().active.items.map((x) => x.uid)).toEqual(['a', 'b', 'c']);
    expect(getState().active.items[1].sets[0].w).toBe('95');
  });
  it('undo keeps sets logged after the delete', () => {
    const undo = activeOps.removeItem('b');
    activeOps.setField('a', 1, { r: '7', done: true });
    undo();
    const a = getState().active.items[0];
    expect(a.sets[1]).toMatchObject({ r: '7', done: true });
    expect(getState().active.items).toHaveLength(3);
  });
  it('a removed set comes back where it was', () => {
    const undo = activeOps.removeSet('a', 0);
    expect(getState().active.items[0].sets).toHaveLength(1);
    undo();
    expect(getState().active.items[0].sets[0]).toMatchObject({ w: '185', r: '8', done: true });
    expect(getState().active.items[0].sets).toHaveLength(2);
  });
  it('undo does nothing once the workout is over', () => {
    const undo = activeOps.removeItem('b');
    setState((s) => ({ ...s, active: null }));
    undo();
    expect(getState().active).toBeNull();
  });
  it('a deleted workout returns to its place in history', () => {
    const undo = deleteSession('s2');
    expect(getState().sessions.map((x) => x.id)).toEqual(['s1', 's3']);
    undo();
    expect(getState().sessions.map((x) => x.id)).toEqual(['s1', 's2', 's3']);
  });
  it('undo twice does not duplicate', () => {
    const undo = deleteSession('s2');
    undo();
    undo();
    expect(getState().sessions).toHaveLength(3);
  });
});

describe('shuffle one exercise mid-workout', () => {
  it('changes only that exercise, and undo brings back the original with its sets', () => {
    const before = getState().active.items;
    const { exId, undo } = activeOps.shuffle('a', 'gym');
    const after = getState().active.items;
    expect(exId).not.toBe('benchPress');
    expect(after[0].exId).toBe(exId);
    expect(after.slice(1)).toEqual(before.slice(1));
    expect(after[0].sets.every((s) => !s.done)).toBe(true);
    undo();
    expect(getState().active.items[0]).toEqual(before[0]);
  });
});
