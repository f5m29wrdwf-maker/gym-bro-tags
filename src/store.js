// Tiny persisted store (localStorage). Everything lives on the phone.
import { useSyncExternalStore } from 'react';

const KEY = 'gym-bro-tags:v1';

export const DEFAULT_STATE = {
  version: 1,
  profile: null, // { age, heightIn, weight, goalWeight, startWeight, days, minutes, equipment, eyeColor, savage }
  plan: null,
  sessions: [], // finished workouts
  burners: [], // { date, exId, w, reps } 1-min AMRAP finishers, kept apart from sessions so they never affect lift suggestions
  active: null, // in-progress workout
  weighins: [], // { date: 'YYYY-MM-DD', w }
  calAdjust: 0,
  lastAdjust: null,
  lastBackup: null,
  createdAt: new Date().toISOString(),
};

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_STATE };
    return { ...DEFAULT_STATE, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

let state = typeof localStorage !== 'undefined' ? load() : { ...DEFAULT_STATE };
const subs = new Set();
let saveTimer = null;

function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      console.error('save failed', e);
    }
  }, 120);
}

export function getState() {
  return state;
}

export function setState(updater) {
  const next = typeof updater === 'function' ? updater(state) : { ...state, ...updater };
  if (next === state) return;
  state = next;
  persist();
  subs.forEach((f) => f());
}

export function replaceState(next) {
  state = { ...DEFAULT_STATE, ...next };
  localStorage.setItem(KEY, JSON.stringify(state));
  subs.forEach((f) => f());
}

export function useStore(selector = (s) => s) {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => selector(state)
  );
}

// flush on hide so nothing is lost when the app is swiped away
if (typeof window !== 'undefined') {
  const flush = () => {
    clearTimeout(saveTimer);
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  };
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush());
  navigator.storage?.persist?.().catch(() => {});
}

export const today = (d = new Date()) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};
