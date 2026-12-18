// Optional "photo pack": real-looking pictures of Tags that the owner loads on their own phone.
// The pictures are stored only in this browser (IndexedDB); they are never part of the app's code.
import { useSyncExternalStore } from 'react';

const DB = 'gym-bro-tags-photos';
const STORE = 'pack';
const KEY = 'v1';
export const POSES = ['flex', 'doubleBiceps', 'thumbsUp', 'point', 'armsCrossed', 'facepalm', 'celebrate'];

// Engine reactions -> photo poses
const REACTION_POSE = {
  flex: 'doubleBiceps',
  mostMuscular: 'doubleBiceps',
  latSpread: 'armsCrossed',
  wave: 'point',
  point: 'point',
  facepalm: 'facepalm',
  celebrate: 'celebrate',
  thumbsUp: 'thumbsUp',
};

let pack = null; // { poses: { name: { url, w, h, ax, top, hx } }, ref }
let pose = { name: 'flex', id: 0 };
let poseTimer = null;
const subs = new Set();
const emit = () => subs.forEach((f) => f());

function openDb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function dbGet() {
  const db = await openDb();
  return new Promise((res, rej) => {
    const t = db.transaction(STORE).objectStore(STORE).get(KEY);
    t.onsuccess = () => res(t.result || null);
    t.onerror = () => rej(t.error);
  });
}
async function dbPut(v) {
  const db = await openDb();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, 'readwrite');
    v === null ? tx.objectStore(STORE).delete(KEY) : tx.objectStore(STORE).put(v, KEY);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

function activate(stored) {
  if (pack) Object.values(pack.poses).forEach((p) => URL.revokeObjectURL(p.url));
  if (!stored) {
    pack = null;
  } else {
    const poses = {};
    for (const [name, p] of Object.entries(stored.poses)) poses[name] = { ...p, blob: undefined, url: URL.createObjectURL(p.blob) };
    pack = { ref: stored.ref, poses };
  }
  emit();
}

let loading = null;
export function loadPhotoPack() {
  if (!loading) {
    loading = (typeof indexedDB === 'undefined' ? Promise.resolve(null) : dbGet())
      .then((v) => activate(v))
      .catch(() => activate(null));
  }
  return loading;
}

function dataUrlToBlob(url) {
  const m = /^data:(image\/(?:webp|png|jpeg));base64,(.+)$/.exec(url || '');
  if (!m) throw new Error('bad image');
  const bin = atob(m[2]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: m[1] });
}

export function validatePack(json) {
  if (!json || json.kind !== 'gym-bro-tags-pack' || json.version !== 1 || typeof json.poses !== 'object') return 'That file isn’t a Tags photo pack.';
  if (!json.poses.flex) return 'The photo pack is missing Tags’s main pose.';
  for (const [name, p] of Object.entries(json.poses)) {
    if (!POSES.includes(name)) return `Unknown pose “${name}” in the photo pack.`;
    if (!(p.w > 0 && p.h > 0) || typeof p.src !== 'string') return 'The photo pack is damaged.';
  }
  return null;
}

export async function importPhotoPack(file) {
  let json;
  try {
    json = JSON.parse(await file.text());
  } catch {
    return { ok: false, error: 'Couldn’t read that file.' };
  }
  const err = validatePack(json);
  if (err) return { ok: false, error: err };
  try {
    const stored = { ref: json.ref || json.poses.flex.h, poses: {} };
    for (const [name, p] of Object.entries(json.poses)) {
      stored.poses[name] = { w: p.w, h: p.h, ax: p.ax ?? 0.5, top: p.top ?? 0, hx: p.hx ?? p.ax ?? 0.5, blob: dataUrlToBlob(p.src) };
    }
    await dbPut(stored);
    activate(stored);
    return { ok: true, count: Object.keys(stored.poses).length };
  } catch {
    return { ok: false, error: 'Couldn’t save the photos on this phone.' };
  }
}

export async function removePhotoPack() {
  await dbPut(null);
  activate(null);
}

export function usePhotoPack() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => pack
  );
}

export function usePhotoPose() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => pose
  );
}

// Show a reaction pose for a moment, then go back to the main flex.
export function photoReact(reaction) {
  if (!pack) return;
  const name = REACTION_POSE[reaction] || reaction;
  if (!pack.poses[name]) return;
  pose = { name, id: pose.id + 1 };
  emit();
  clearTimeout(poseTimer);
  poseTimer = setTimeout(() => {
    pose = { name: 'flex', id: pose.id + 1 };
    emit();
  }, 3000);
}

export const hasPhotoPack = () => !!pack;
