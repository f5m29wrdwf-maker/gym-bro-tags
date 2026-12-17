// Backup / restore as a JSON file. On iPhone, the share sheet offers "Save to Files" -> iCloud Drive.
import { getState, replaceState, setState, today } from '../store.js';

export async function exportBackup() {
  const data = { app: 'gym-bro-tags', exportedAt: new Date().toISOString(), state: getState() };
  const json = JSON.stringify(data, null, 1);
  const name = `gym-bro-tags-backup-${today()}.json`;
  const file = new File([json], name, { type: 'application/json' });
  let method = 'download';
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Gym Bro Tags backup' });
      method = 'share';
    } else {
      downloadFile(file);
    }
  } catch (e) {
    if (e?.name === 'AbortError') return { ok: false, cancelled: true };
    downloadFile(file);
  }
  setState((s) => ({ ...s, lastBackup: new Date().toISOString() }));
  return { ok: true, method };
}

function downloadFile(file) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function validateBackup(obj) {
  const st = obj?.state;
  if (!obj || obj.app !== 'gym-bro-tags' || !st) return 'This is not a Gym Bro Tags backup file.';
  if (!Array.isArray(st.sessions) || !Array.isArray(st.weighins)) return 'Backup file looks damaged.';
  return null;
}

export async function importBackup(file) {
  const text = await file.text();
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Could not read that file.' };
  }
  const err = validateBackup(obj);
  if (err) return { ok: false, error: err };
  replaceState(obj.state);
  return { ok: true, sessions: obj.state.sessions.length };
}
