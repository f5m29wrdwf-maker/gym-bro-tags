// Mrs. Tags: an optional photo pack of the owner's wife, loaded on the owner's phone only
// (IndexedDB, same store as Tags's photo pack). Never part of the app's code.
import { useSyncExternalStore } from 'react';

const DB = 'gym-bro-tags-photos';
const STORE = 'pack';
const KEY = 'mrs-v1';
export const MRS_POSES = ['hips', 'smile', 'heart', 'flex', 'blowKiss', 'cheer', 'kiss', 'squeeze'];

let pack = null; // { ref, poses: { name: { url, w, h, top, hx, lipX?, lipY? } } }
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
  if (!stored) pack = null;
  else {
    const poses = {};
    for (const [name, p] of Object.entries(stored.poses)) poses[name] = { ...p, blob: undefined, url: URL.createObjectURL(p.blob) };
    pack = { ref: stored.ref, poses };
  }
  emit();
}

let loading = null;
export function loadMrsPack() {
  if (!loading) {
    loading = (typeof indexedDB === 'undefined' ? Promise.resolve(null) : dbGet()).then(activate).catch(() => activate(null));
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

export function validateMrsPack(json) {
  if (!json || json.kind !== 'mrs-tags-pack' || json.version !== 1 || typeof json.poses !== 'object') return 'That file isn’t a Mrs. Tags pack.';
  if (!Object.keys(json.poses).length) return 'The Mrs. Tags pack is empty.';
  for (const [name, p] of Object.entries(json.poses)) {
    if (!MRS_POSES.includes(name)) return `Unknown pose “${name}” in the Mrs. Tags pack.`;
    if (!(p.w > 0 && p.h > 0) || typeof p.src !== 'string') return 'The Mrs. Tags pack is damaged.';
  }
  return null;
}

export async function importMrsPack(file) {
  let json;
  try {
    json = JSON.parse(await file.text());
  } catch {
    return { ok: false, error: 'Couldn’t read that file.' };
  }
  const err = validateMrsPack(json);
  if (err) return { ok: false, error: err };
  try {
    const stored = { ref: json.ref || 840, poses: {} };
    for (const [name, p] of Object.entries(json.poses)) {
      const { src, ...meta } = p;
      stored.poses[name] = { ...meta, blob: dataUrlToBlob(src) };
    }
    await dbPut(stored);
    activate(stored);
    return { ok: true, count: Object.keys(stored.poses).length };
  } catch {
    return { ok: false, error: 'Couldn’t save the photos on this phone.' };
  }
}

export async function removeMrsPack() {
  await dbPut(null);
  activate(null);
}

export function useMrsPack() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => pack
  );
}
export const hasMrsPack = () => !!pack;

// ---- cameo bus: Mrs. Tags pops in for a few seconds ----
let cameo = null;
const cameoSubs = new Set();
let cameoTimer = null;
export function mrsCameo(moment, { ms } = {}) {
  if (!pack) return false;
  cameo = { moment, id: Math.random() };
  cameoSubs.forEach((f) => f());
  clearTimeout(cameoTimer);
  cameoTimer = setTimeout(endCameo, ms || (moment === 'done' ? 5200 : 3800));
  return true;
}
export function endCameo() {
  clearTimeout(cameoTimer);
  cameo = null;
  cameoSubs.forEach((f) => f());
}
export function useCameo() {
  return useSyncExternalStore(
    (f) => {
      cameoSubs.add(f);
      return () => cameoSubs.delete(f);
    },
    () => cameo
  );
}
