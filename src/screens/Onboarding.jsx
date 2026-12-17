import { useEffect, useState } from 'react';
import { TagsStage, say } from '../tags/TagsStage.jsx';
import { saveProfile } from '../logic/actions.js';
import { Seg } from '../components/ui.jsx';

export function ProfileFields({ p, set }) {
  return (
    <div className="form">
      <div className="row2">
        <label>
          Age
          <input inputMode="numeric" value={p.age} onChange={(e) => set({ age: e.target.value })} placeholder="34" />
        </label>
        <label>
          Height
          <div className="row2 tight">
            <input inputMode="numeric" value={p.ft} onChange={(e) => set({ ft: e.target.value })} placeholder="5" aria-label="feet" />
            <span className="unit">ft</span>
            <input inputMode="numeric" value={p.inch} onChange={(e) => set({ inch: e.target.value })} placeholder="10" aria-label="inches" />
            <span className="unit">in</span>
          </div>
        </label>
      </div>
      <div className="row2">
        <label>
          Current weight (lb)
          <input inputMode="decimal" value={p.weight} onChange={(e) => set({ weight: e.target.value })} placeholder="190" />
        </label>
        <label>
          Goal weight (lb)
          <input inputMode="decimal" value={p.goalWeight} onChange={(e) => set({ goalWeight: e.target.value })} placeholder="177" />
        </label>
      </div>
      <label>Training days per week</label>
      <Seg options={[{ value: 3, label: '3 days' }, { value: 4, label: '4 days' }]} value={Number(p.days)} onChange={(v) => set({ days: v })} />
      <label>Session length</label>
      <Seg options={[30, 45, 60].map((m) => ({ value: m, label: `${m} min` }))} value={Number(p.minutes)} onChange={(v) => set({ minutes: v })} />
      <label>Where do you train?</label>
      <Seg options={[{ value: 'gym', label: 'Full gym' }, { value: 'bodyweight', label: 'Bodyweight' }]} value={p.equipment} onChange={(v) => set({ equipment: v })} />
      <p className="hint">You can switch any day. Bodyweight workouts are always one tap away.</p>
    </div>
  );
}

export function toForm(profile) {
  const h = profile?.heightIn || '';
  return {
    age: profile?.age ?? '',
    ft: h ? Math.floor(h / 12) : '',
    inch: h ? h % 12 : '',
    weight: profile?.weight ?? '',
    goalWeight: profile?.goalWeight ?? '',
    days: profile?.days ?? 4,
    minutes: profile?.minutes ?? 45,
    equipment: profile?.equipment ?? 'gym',
  };
}

export function fromForm(f) {
  const age = parseInt(f.age, 10);
  const heightIn = parseInt(f.ft, 10) * 12 + (parseInt(f.inch, 10) || 0);
  const weight = parseFloat(f.weight);
  const goalWeight = parseFloat(f.goalWeight) || weight;
  if (!(age > 12 && age < 100)) return { error: 'Enter your age.' };
  if (!(heightIn > 48 && heightIn < 96)) return { error: 'Enter your height in feet and inches.' };
  if (!(weight > 80 && weight < 500)) return { error: 'Enter your current weight in pounds.' };
  return { profile: { age, heightIn, weight, goalWeight, days: Number(f.days), minutes: Number(f.minutes), equipment: f.equipment, sex: 'male', experience: 'advanced' } };
}

export default function Onboarding() {
  const [f, setF] = useState(toForm(null));
  const [err, setErr] = useState('');
  const set = (patch) => setF((x) => ({ ...x, ...patch }));

  useEffect(() => {
    const t = setTimeout(() => say("Yo. I'm Gym Bro Tags: you, at 177 and shredded. Tell me about yourself and I'll build your plan.", { raw: true, reaction: 'wave', ms: 7000 }), 600);
    return () => clearTimeout(t);
  }, []);

  const submit = () => {
    const r = fromForm(f);
    if (r.error) return setErr(r.error);
    saveProfile(r.profile);
    setTimeout(() => say(`Plan built. ${r.profile.days} days a week of making you dangerous. Let’s go.`, { raw: true, reaction: 'flex' }), 400);
  };

  return (
    <div className="onboard">
      <TagsStage mode="hero" className="onboard-stage" />
      <div className="card">
        <h1 className="brand">
          GYM BRO <span>TAGS</span>
        </h1>
        <p className="sub">Your athletic-build coach. Built for an advanced lifter.</p>
        <ProfileFields p={f} set={set} />
        {err && <p className="error">{err}</p>}
        <button className="btn primary big" onClick={submit}>
          Build my plan 💪
        </button>
        <p className="hint center">Everything stays on your phone.</p>
      </div>
    </div>
  );
}
