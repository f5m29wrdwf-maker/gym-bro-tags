import { describe, it, expect } from 'vitest';
import { validateMrsPack, MRS_POSES, hasMrsPack, mrsCameo } from '../src/tags/mrsPack.js';
import { QUIPS, quip } from '../src/logic/quips.js';

const pose = { src: 'data:image/webp;base64,AA', w: 300, h: 840, top: 0, hx: 0.4, ax: 0.5 };

describe('Mrs. Tags', () => {
  it('accepts a valid pack and rejects bad ones', () => {
    expect(validateMrsPack({ kind: 'mrs-tags-pack', version: 1, ref: 840, poses: { heart: pose, kiss: { ...pose, lipX: 0.5, lipY: 80 } } })).toBeNull();
    expect(validateMrsPack({ kind: 'gym-bro-tags-pack', version: 1, poses: { flex: pose } })).toMatch(/isn’t a Mrs/);
    expect(validateMrsPack({ kind: 'mrs-tags-pack', version: 1, poses: {} })).toMatch(/empty/);
    expect(validateMrsPack({ kind: 'mrs-tags-pack', version: 1, poses: { moonwalk: pose } })).toMatch(/Unknown pose/);
    expect(validateMrsPack({ kind: 'mrs-tags-pack', version: 1, poses: { heart: { ...pose, w: 0 } } })).toMatch(/damaged/);
    expect(MRS_POSES).toContain('kiss');
    expect(MRS_POSES).toContain('squeeze');
  });
  it('stays quiet without a pack', () => {
    expect(hasMrsPack()).toBe(false);
    expect(mrsCameo('done')).toBe(false);
  });
  it('has lines for every moment, and never curses in clean mode', () => {
    expect(QUIPS.mrsHype.length).toBeGreaterThanOrEqual(10);
    expect(QUIPS.mrsSet.length).toBeGreaterThan(0);
    expect(QUIPS.mrsDone.length).toBeGreaterThan(0);
    for (let i = 0; i < 300; i++)
      for (const k of ['mrsHype', 'mrsSet', 'mrsDone', 'mrsSqueeze']) expect(quip(k, false).text).not.toMatch(/fuck|shit|bitch|damn|bastard|pissed|ass\b/i);
  });
});
