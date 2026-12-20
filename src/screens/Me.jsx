import { useRef, useState } from 'react';
import { useStore, setState, getState, DEFAULT_STATE, replaceState } from '../store.js';
import { ProfileFields, toForm, fromForm } from './Onboarding.jsx';
import { saveProfile } from '../logic/actions.js';
import { exportBackup, importBackup } from '../logic/backup.js';
import { Seg } from '../components/ui.jsx';
import { say, tagsEngine } from '../tags/TagsStage.jsx';
import { usePhotoPack, importPhotoPack, removePhotoPack } from '../tags/photoPack.js';
import { useMrsPack, importMrsPack, removeMrsPack, mrsCameo } from '../tags/mrsPack.js';

export default function Me() {
  const profile = useStore((s) => s.profile);
  const lastBackup = useStore((s) => s.lastBackup);
  const sessions = useStore((s) => s.sessions);
  const [f, setF] = useState(toForm(profile));
  const [msg, setMsg] = useState('');
  const fileRef = useRef(null);
  const packRef = useRef(null);
  const pack = usePhotoPack();
  const mrsRef = useRef(null);
  const mrs = useMrsPack();

  const loadMrs = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const r = await importMrsPack(file);
    setMsg(r.ok ? `Mrs. Tags loaded ✓ (${r.count} poses)` : r.error);
    if (r.ok) setTimeout(() => mrsCameo('hello'), 400);
    setTimeout(() => setMsg(''), 3000);
  };

  const loadPack = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const r = await importPhotoPack(file);
    setMsg(r.ok ? `Tags photos loaded ✓ (${r.count} poses)` : r.error);
    if (r.ok) setTimeout(() => say('Now THAT’S the guy. Look at these arms.', { raw: true, reaction: 'flex' }), 300);
    setTimeout(() => setMsg(''), 3000);
  };

  const save = () => {
    const r = fromForm(f);
    if (r.error) return setMsg(r.error);
    const daysChanged = r.profile.days !== profile.days || r.profile.equipment !== profile.equipment;
    let regenerate = false;
    if (daysChanged) regenerate = window.confirm('Rebuild your plan to match? (Your history stays.)');
    saveProfile(r.profile, { regenerate });
    setMsg('Saved ✓');
    setTimeout(() => setMsg(''), 2000);
  };

  const setTags = (patch) => {
    setState((s) => ({ ...s, profile: { ...s.profile, ...patch } }));
    if (patch.eyeColor) tagsEngine()?.setEyeColor(patch.eyeColor);
  };

  const backup = async () => {
    const r = await exportBackup();
    if (r.ok) setMsg(r.method === 'share' ? 'Backup shared ✓ (choose “Save to Files” → iCloud Drive)' : 'Backup file downloaded ✓');
  };

  const restore = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!window.confirm('Restoring replaces everything in the app with the backup. Continue?')) return;
    const r = await importBackup(file);
    setMsg(r.ok ? `Restored ✓ (${r.sessions} workouts)` : r.error);
    if (r.ok && getState().profile) setF(toForm(getState().profile));
  };

  const days = lastBackup ? Math.floor((Date.now() - new Date(lastBackup)) / 864e5) : null;

  return (
    <div className="me">
      <h1 className="title">Me</h1>

      <div className="card">
        <h3>Gym Bro Tags</h3>
        <label>Tags’s look</label>
        <p className="muted small">
          {pack
            ? `Using your photo pack (${Object.keys(pack.poses).length} poses). The photos are stored only on this phone. Exercise demos still use the drawn Tags.`
            : 'Load your Tags photo pack file to make Tags look like you. It stays on this phone only and is never uploaded.'}
        </p>
        <button className="btn ghost wide" onClick={() => packRef.current?.click()}>
          📸 {pack ? 'Replace photo pack' : 'Load photo pack'}
        </button>
        {pack && (
          <button
            className="btn ghost wide danger-text"
            onClick={() => {
              if (window.confirm('Remove the Tags photos from this phone?')) removePhotoPack();
            }}
          >
            Remove photo pack
          </button>
        )}
        <input ref={packRef} type="file" accept="application/json,.json" hidden onChange={loadPack} />
        <label>Mrs. Tags</label>
        <p className="muted small">
          {mrs
            ? `Mrs. Tags is here (${Object.keys(mrs.poses).length} poses). She pops in after every workout and after about 1 in 3 sets. Her photos are stored only on this phone.`
            : 'Load the Mrs. Tags pack to have her pop in after workouts and sets. It stays on this phone only and is never uploaded.'}
        </p>
        <button className="btn ghost wide" onClick={() => mrsRef.current?.click()}>
          💋 {mrs ? 'Replace Mrs. Tags pack' : 'Load Mrs. Tags pack'}
        </button>
        {mrs && (
          <>
            <button className="btn ghost wide" onClick={() => mrsCameo('hello')}>
              👋 Preview Mrs. Tags
            </button>
            <button
              className="btn ghost wide danger-text"
              onClick={() => {
                if (window.confirm('Remove Mrs. Tags’s photos from this phone?')) removeMrsPack();
              }}
            >
              Remove Mrs. Tags
            </button>
          </>
        )}
        <input ref={mrsRef} type="file" accept="application/json,.json" hidden onChange={loadMrs} />
        <label>Eye color (drawn Tags)</label>
        <Seg options={[{ value: 'hazel', label: 'Hazel' }, { value: 'blue', label: 'Blue' }]} value={profile.eyeColor || 'hazel'} onChange={(v) => setTags({ eyeColor: v })} />
        <label>Personality</label>
        <Seg
          options={[{ value: true, label: 'Savage 🤬' }, { value: false, label: 'Clean 😇' }]}
          value={profile.savage !== false}
          onChange={(v) => {
            setTags({ savage: v });
            setTimeout(() => say(v ? 'Savage mode back on. Let’s fucking go.' : 'Fine. I’ll keep it PG. For now.', { raw: true, reaction: v ? 'flex' : 'thumbsUp' }), 100);
          }}
        />
      </div>

      <div className="card">
        <h3>Backup</h3>
        <p className="muted small">
          Your data lives on this iPhone. Back it up to iCloud Drive: tap the button, then choose <b>Save to Files → iCloud Drive</b>.
        </p>
        <p className="small">{lastBackup ? `Last backup: ${days === 0 ? 'today' : `${days} day${days > 1 ? 's' : ''} ago`}` : 'Never backed up.'} · {sessions.length} workouts saved</p>
        <button className="btn primary wide" onClick={backup}>
          ☁️ Back up to iCloud
        </button>
        <button className="btn ghost wide" onClick={() => fileRef.current?.click()}>
          Restore from backup file
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={restore} />
      </div>

      <div className="card">
        <h3>Profile</h3>
        <ProfileFields p={f} set={(patch) => setF((x) => ({ ...x, ...patch }))} />
        <button className="btn primary wide" onClick={save}>
          Save profile
        </button>
      </div>

      {msg && <div className="toast">{msg}</div>}

      <div className="card">
        <h3>About</h3>
        <p className="small muted">
          Gym Bro Tags v1.8 (updated {typeof __BUILD__ !== 'undefined' ? __BUILD__ : 'dev'}). Free and open source (MIT). Exercise library: Free Exercise DB (public domain). Pose math: three.js. Calorie targets are estimates, not medical advice.
        </p>
        <button
          className="btn ghost wide danger-text"
          onClick={() => {
            if (window.confirm('Erase ALL data (workouts, weigh-ins, plan)? Back up first!') && window.confirm('Really erase everything?')) replaceState({ ...DEFAULT_STATE });
          }}
        >
          Erase all data
        </button>
      </div>
    </div>
  );
}
