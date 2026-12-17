// Pose helpers shared by the engine and the clip library.
const SYM = ['sho', 'elb', 'wri', 'hip', 'knee', 'ank'];

// Expand symmetric keys: {sho:[x,y,z]} -> lSho + mirrored rSho. IK too: {hand:{t,pole}} -> lHandIK/rHandIK.
export function expand(p) {
  const out = {};
  for (const [k, v] of Object.entries(p)) {
    if (SYM.includes(k)) {
      const cap = k[0].toUpperCase() + k.slice(1);
      out['l' + cap] ??= v;
      out['r' + cap] ??= [v[0], -v[1], -v[2]];
    } else if (k === 'hand' || k === 'foot') {
      const cap = k[0].toUpperCase() + k.slice(1);
      out['l' + cap + 'IK'] ??= v;
      out['r' + cap + 'IK'] ??= mirrorIK(v);
    } else out[k] = v;
  }
  return out;
}

function mirrorIK(v) {
  const mir = (a) => a && [-a[0], a[1], a[2]];
  return { ...v, t: mir(v.t), pole: mir(v.pole), rot: v.rot && [v.rot[0], -v.rot[1], -v.rot[2]] };
}

const negYZ = (a) => a && [a[0], -a[1], -a[2]];

// Mirror a whole pose left<->right (used for alternating-side exercises)
export function mirror(p) {
  const e = expand(p);
  const out = {};
  for (const [k, v] of Object.entries(e)) {
    let nk = k;
    if (/^[lr][A-Z]/.test(k)) nk = (k[0] === 'l' ? 'r' : 'l') + k.slice(1);
    if (k.endsWith('IK')) out[nk] = mirrorIK(v);
    else if (k.endsWith('FK')) out[nk] = v;
    else if (k === 'hipsPos') out[k] = [-v[0], v[1], v[2]];
    else if (Array.isArray(v) && v.length === 3) out[nk] = negYZ(v);
    else out[nk] = v;
  }
  return out;
}

export const BASE = {
  hipsPos: [0, 0.935, 0],
  hipsRot: [0, 0, 0],
  lFootIK: { t: [0.125, 0.075, 0.0], pole: [0.15, 0, 1] },
  rFootIK: { t: [-0.125, 0.075, 0.0], pole: [-0.15, 0, 1] },
};
