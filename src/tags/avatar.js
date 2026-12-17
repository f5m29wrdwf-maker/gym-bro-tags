// Gym Bro Tags skeleton. The joints are posed in 3D (so the same animation clips work from any
// camera angle) and the character is DRAWN in flat 2D cartoon style by draw2d.js.
// Facing +Z. Limbs hang along -Y from their joint.
import * as THREE from 'three';

export const EYE_COLORS = {
  hazel: { iris: '#8a8a3c', ring: '#5c4a22' },
  blue: { iris: '#4f9be0', ring: '#2a5a8c' },
};

function joint(name, parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

export function buildTags() {
  const root = new THREE.Group();
  root.name = 'root';
  const J = { root };
  J.hips = joint('hips', root, 0, 0.935, 0);
  J.spine = joint('spine', J.hips, 0, 0.05, 0);
  J.chest = joint('chest', J.spine, 0, 0.21, 0);
  J.neck = joint('neck', J.chest, 0, 0.27, 0);
  J.head = joint('head', J.neck, 0, 0.085, 0.005);
  for (const s of [1, -1]) {
    const side = s === 1 ? 'l' : 'r';
    const sho = joint(side + 'Sho', J.chest, 0.232 * s, 0.205, -0.01);
    const elb = joint(side + 'Elb', sho, 0, -0.29, 0);
    const wri = joint(side + 'Wri', elb, 0, -0.245, 0);
    const hand = joint(side + 'Hand', wri, 0, -0.05, 0.005);
    Object.assign(J, { [side + 'Sho']: sho, [side + 'Elb']: elb, [side + 'Wri']: wri, [side + 'Hand']: hand });
    const hip = joint(side + 'Hip', J.hips, 0.095 * s, -0.03, 0);
    const knee = joint(side + 'Knee', hip, 0, -0.43, 0);
    const ank = joint(side + 'Ank', knee, 0, -0.4, 0);
    Object.assign(J, { [side + 'Hip']: hip, [side + 'Knee']: knee, [side + 'Ank']: ank });
  }
  return { root, joints: J };
}
