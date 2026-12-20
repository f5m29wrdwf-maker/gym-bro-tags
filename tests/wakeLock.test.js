import { describe, it, expect } from 'vitest';
import { createKeepAwake } from '../src/logic/wakeLock.js';

// A stand-in for the browser: navigator.wakeLock + document visibility.
function fakeBrowser({ supported = true } = {}) {
  const docListeners = new Set();
  const doc = {
    visibilityState: 'visible',
    addEventListener: (t, f) => t === 'visibilitychange' && docListeners.add(f),
    removeEventListener: (t, f) => t === 'visibilitychange' && docListeners.delete(f),
  };
  const locks = [];
  const nav = supported
    ? {
        wakeLock: {
          request: async (type) => {
            const l = { type, released: false, onrelease: null };
            const listeners = new Set();
            l.addEventListener = (t, f) => t === 'release' && listeners.add(f);
            l.release = async () => {
              if (l.released) return;
              l.released = true;
              listeners.forEach((f) => f());
            };
            locks.push(l);
            return l;
          },
        },
      }
    : {};
  const held = () => locks.filter((l) => !l.released);
  // What iOS does when the app goes to the background: drops the lock, page hidden.
  const background = () => {
    doc.visibilityState = 'hidden';
    held().forEach((l) => l.release());
    docListeners.forEach((f) => f());
  };
  const foreground = () => {
    doc.visibilityState = 'visible';
    docListeners.forEach((f) => f());
  };
  return { nav, doc, locks, held, background, foreground };
}
const tick = () => new Promise((r) => setTimeout(r, 0));

describe('keep the screen awake during a workout', () => {
  it('asks for a screen wake lock when started', async () => {
    const b = fakeBrowser();
    const awake = createKeepAwake({ nav: b.nav, doc: b.doc });
    awake.start();
    await tick();
    expect(b.held().map((l) => l.type)).toEqual(['screen']);
  });

  it('takes the lock back after you leave the app and come back', async () => {
    const b = fakeBrowser();
    const awake = createKeepAwake({ nav: b.nav, doc: b.doc });
    awake.start();
    await tick();
    b.background();
    expect(b.held().length).toBe(0);
    b.foreground();
    await tick();
    expect(b.held().length).toBe(1);
  });

  it('lets the screen sleep again once the workout ends, and stays off', async () => {
    const b = fakeBrowser();
    const awake = createKeepAwake({ nav: b.nav, doc: b.doc });
    awake.start();
    await tick();
    await awake.stop();
    expect(b.held().length).toBe(0);
    b.background();
    b.foreground();
    await tick();
    expect(b.held().length).toBe(0);
  });

  it('does nothing (and never throws) on phones without the feature or when refused', async () => {
    const old = fakeBrowser({ supported: false });
    const a = createKeepAwake({ nav: old.nav, doc: old.doc });
    expect(() => a.start()).not.toThrow();
    await expect(a.stop()).resolves.toBeUndefined();

    const b = fakeBrowser();
    b.nav.wakeLock.request = () => Promise.reject(new Error('NotAllowedError'));
    const r = createKeepAwake({ nav: b.nav, doc: b.doc });
    r.start();
    await tick();
    await expect(r.stop()).resolves.toBeUndefined();
  });

  it('does not leave the screen stuck on when the workout ends while the lock is still being granted', async () => {
    const b = fakeBrowser();
    const awake = createKeepAwake({ nav: b.nav, doc: b.doc });
    awake.start();
    await awake.stop(); // before the request has resolved
    await tick();
    expect(b.held().length).toBe(0);
  });
});
