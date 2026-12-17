// Gym equipment built from simple shapes.
import * as THREE from 'three';

const iron = new THREE.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.55, metalness: 0.4 });
const steel = new THREE.MeshStandardMaterial({ color: '#b9bcc2', roughness: 0.3, metalness: 0.85 });
const gold = new THREE.MeshStandardMaterial({ color: '#e8b923', roughness: 0.35, metalness: 0.6 });
const pad = new THREE.MeshStandardMaterial({ color: '#202124', roughness: 0.8 });
const wood = new THREE.MeshStandardMaterial({ color: '#8a6440', roughness: 0.8 });
const rubber = new THREE.MeshStandardMaterial({ color: '#2a2b2e', roughness: 0.95 });
const red = new THREE.MeshStandardMaterial({ color: '#b3362b', roughness: 0.6 });

function cyl(material, r, len, axis = 'x') {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 20), material);
  if (axis === 'x') m.rotation.z = Math.PI / 2;
  if (axis === 'z') m.rotation.x = Math.PI / 2;
  m.castShadow = true;
  return m;
}

function box(material, w, h, d, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function buildProps() {
  const P = {};

  // Barbell (long axis = local X)
  const bb = new THREE.Group();
  bb.add(cyl(steel, 0.014, 2.0));
  for (const s of [1, -1]) {
    const sleeve = cyl(steel, 0.026, 0.42);
    sleeve.position.x = 0.82 * s;
    bb.add(sleeve);
    const plate = cyl(iron, 0.225, 0.05);
    plate.position.x = 0.68 * s;
    bb.add(plate);
    const rim = cyl(gold, 0.228, 0.012);
    rim.position.x = 0.68 * s + 0.026 * s;
    bb.add(rim);
    const plate2 = cyl(iron, 0.16, 0.035);
    plate2.position.x = 0.73 * s;
    bb.add(plate2);
    const collar = cyl(steel, 0.035, 0.03);
    collar.position.x = 0.77 * s;
    bb.add(collar);
  }
  P.barbell = bb;

  // Dumbbells (one per hand; long axis = local X)
  P.dumbbells = [0, 1].map(() => {
    const d = new THREE.Group();
    d.add(cyl(steel, 0.016, 0.16));
    for (const s of [1, -1]) {
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.075, 6), iron);
      head.rotation.z = Math.PI / 2;
      head.position.x = 0.115 * s;
      head.castShadow = true;
      d.add(head);
    }
    return d;
  });

  // Kettlebell (handle on top, origin = handle)
  const kb = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 16), iron);
  ball.position.y = -0.13;
  ball.castShadow = true;
  kb.add(ball);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 20, Math.PI), iron);
  handle.position.y = -0.06;
  handle.rotation.z = 0;
  handle.scale.set(1, 1.1, 1);
  kb.add(handle);
  P.kettlebell = kb;

  // Med ball
  const mb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), red);
  mb.castShadow = true;
  P.medball = mb;

  // Ab wheel
  const aw = new THREE.Group();
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 24), red);
  wheel.rotation.z = Math.PI / 2;
  aw.add(wheel);
  aw.add(cyl(steel, 0.012, 0.3));
  P.abwheel = aw;

  // Flat bench (long axis Z), origin at floor center
  const bench = new THREE.Group();
  bench.add(box(pad, 0.3, 0.08, 1.2, 0, 0.41, 0));
  bench.add(box(iron, 0.06, 0.37, 0.06, 0, 0.185, 0.45));
  bench.add(box(iron, 0.06, 0.37, 0.06, 0, 0.185, -0.45));
  bench.add(box(iron, 0.4, 0.04, 0.06, 0, 0.02, 0.45));
  bench.add(box(iron, 0.4, 0.04, 0.06, 0, 0.02, -0.45));
  P.bench = bench;

  // Incline bench: seat + backrest at ~31 degrees (back end toward -Z)
  const inc = new THREE.Group();
  inc.add(box(pad, 0.3, 0.08, 0.42, 0, 0.47, 0.27));
  const back = box(pad, 0.3, 0.08, 0.95, 0, 0.0, 0);
  back.rotation.x = 0.55;
  back.position.set(0, 0.69, -0.33);
  inc.add(back);
  inc.add(box(iron, 0.06, 0.45, 0.06, 0, 0.22, 0.3));
  inc.add(box(iron, 0.06, 0.6, 0.06, 0, 0.3, -0.55));
  inc.add(box(iron, 0.4, 0.04, 1.1, 0, 0.02, -0.1));
  P.inclineBench = inc;

  // Plyo box
  const pbox = new THREE.Group();
  pbox.add(box(wood, 0.6, 0.5, 0.5, 0, 0.25, 0));
  P.box = pbox;

  // Pull-up bar (along X) with uprights, origin at floor; bar at y = 2.25
  const pull = new THREE.Group();
  const bar = cyl(steel, 0.018, 1.4);
  bar.position.y = 2.25;
  pull.add(bar);
  for (const s of [1, -1]) {
    const up = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.3, 0.07), iron);
    up.position.set(0.7 * s, 1.15, 0);
    pull.add(up);
  }
  P.pullbar = pull;

  // Dip bars (along Z), height 1.2
  const dip = new THREE.Group();
  for (const s of [1, -1]) {
    const b = cyl(steel, 0.022, 0.9, 'z');
    b.position.set(0.27 * s, 1.2, 0);
    dip.add(b);
    for (const zz of [0.4, -0.4]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.2, 0.05), iron);
      post.position.set(0.3 * s, 0.6, zz);
      dip.add(post);
    }
  }
  P.dipbars = dip;

  // Floor mat
  const mat = box(rubber, 0.7, 0.015, 1.9, 0, 0.008, 0);
  mat.castShadow = false;
  P.mat = mat;

  // Cable: tower + rope line (line updated each frame)
  const tower = new THREE.Group();
  tower.add(box(iron, 0.12, 2.2, 0.12, 0, 1.1, 0));
  tower.add(box(steel, 0.08, 0.08, 0.08, 0, 0, 0)); // pulley marker (moved per clip)
  P.cableTower = tower;
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 6), new THREE.MeshStandardMaterial({ color: '#cccccc' }));
  P.cableLine = line;
  const rope = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), iron);
  P.cableHandle = rope;

  // Jump rope: a tube regenerated per frame
  P.jumprope = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#e8b923' }));

  for (const k of Object.keys(P)) {
    const v = P[k];
    (Array.isArray(v) ? v : [v]).forEach((o) => (o.visible = false));
  }
  return P;
}
