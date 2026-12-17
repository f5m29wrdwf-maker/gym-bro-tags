// Gym Bro Tags — a stylized 3D character built entirely from code (no paid assets).
// Rig: a hierarchy of Groups ("joints"). Rotating a joint moves everything below it.
// Facing +Z. Limbs hang along -Y from their joint.
import * as THREE from 'three';

export const EYE_COLORS = {
  hazel: { iris: '#7d8442', ring: '#5a4a28' },
  blue: { iris: '#4f8fc9', ring: '#2c5a85' },
};

const COLORS = {
  skin: '#e9b896',
  skinShade: '#d9a07e',
  hair: '#5b3920',
  hairHi: '#7a4f2c',
  brow: '#4a2f1c',
  stubble: '#6b4a33',
  tank: '#121212',
  gold: '#e8b923',
  shorts: '#5c6168',
  shoe: '#f4f1ea',
  sole: '#cfc8bb',
};

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.0, ...opts });
}

function blob(material, sx, sy, sz, x = 0, y = 0, z = 0, seg = 24) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, seg, Math.max(12, seg / 2)), material);
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

function capsule(material, r, len, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 16), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

function taper(material, rTop, rBot, len, y) {
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 18), material);
  c.position.y = y;
  c.castShadow = true;
  g.add(c);
  g.add(blob(material, rTop, rTop, rTop, 0, y + len / 2, 0, 18));
  g.add(blob(material, rBot, rBot, rBot, 0, y - len / 2, 0, 18));
  return g;
}

function joint(name, parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

function logoTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = COLORS.gold;
  ctx.font = '900 78px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TAGS', 128, 70);
  ctx.fillRect(40, 112, 176, 6);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Mouth shapes: drawn as tubes along a curve.
function mouthGeometry(kind) {
  const pts = {
    smirk: [[-0.026, 0.002], [-0.008, -0.004], [0.012, -0.002], [0.03, 0.01]],
    smile: [[-0.03, 0.008], [-0.012, -0.006], [0.012, -0.006], [0.03, 0.008]],
    neutral: [[-0.024, 0], [-0.008, -0.002], [0.008, -0.002], [0.024, 0]],
    frown: [[-0.026, -0.008], [-0.01, 0.002], [0.01, 0.002], [0.026, -0.008]],
  }[kind];
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)));
  return new THREE.TubeGeometry(curve, 16, 0.0042, 6, false);
}

export function buildTags({ eyeColor = 'hazel' } = {}) {
  const M = {
    skin: mat(COLORS.skin),
    skinShade: mat(COLORS.skinShade),
    hair: mat(COLORS.hair, { roughness: 0.8 }),
    hairHi: mat(COLORS.hairHi, { roughness: 0.75 }),
    brow: mat(COLORS.brow, { roughness: 0.9 }),
    stubble: mat(COLORS.stubble, { transparent: true, opacity: 0.2, roughness: 1, depthWrite: false }),
    tank: mat(COLORS.tank, { roughness: 0.85 }),
    shorts: mat(COLORS.shorts, { roughness: 0.9 }),
    shoe: mat(COLORS.shoe, { roughness: 0.7 }),
    sole: mat(COLORS.sole, { roughness: 0.8 }),
    white: mat('#fbfbf7', { roughness: 0.3 }),
    iris: mat(EYE_COLORS[eyeColor].iris, { roughness: 0.35 }),
    pupil: mat('#111111', { roughness: 0.2 }),
    lip: mat('#a8604f', { roughness: 0.7 }),
    mouthDark: mat('#3a1612'),
    teeth: mat('#ffffff', { roughness: 0.4 }),
  };

  const root = new THREE.Group();
  root.name = 'root';
  const J = {};
  J.root = root;

  // ---------- pelvis / hips ----------
  J.hips = joint('hips', root, 0, 0.935, 0);
  J.hips.add(blob(M.shorts, 0.178, 0.115, 0.125, 0, -0.01, 0));
  J.hips.add(blob(M.shorts, 0.085, 0.085, 0.08, 0.07, -0.05, -0.055)); // glutes
  J.hips.add(blob(M.shorts, 0.085, 0.085, 0.08, -0.07, -0.05, -0.055));
  // waistband
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.014, 8, 32), mat('#3e4248'));
  band.rotation.x = Math.PI / 2;
  band.scale.set(1.12, 0.78, 1);
  band.position.y = 0.06;
  J.hips.add(band);

  // ---------- spine (abs/waist) ----------
  J.spine = joint('spine', J.hips, 0, 0.05, 0);
  J.spine.add(blob(M.tank, 0.162, 0.16, 0.115, 0, 0.1, 0));

  // ---------- chest ----------
  J.chest = joint('chest', J.spine, 0, 0.21, 0);
  J.chest.add(blob(M.tank, 0.25, 0.165, 0.138, 0, 0.14, -0.01)); // upper back / chest mass
  J.chest.add(blob(M.tank, 0.215, 0.15, 0.115, 0, 0.05, -0.01)); // lats -> V taper
  J.chest.add(blob(M.tank, 0.112, 0.075, 0.06, 0.082, 0.165, 0.082)); // pecs
  J.chest.add(blob(M.tank, 0.112, 0.075, 0.06, -0.082, 0.165, 0.082));
  // skin: traps & scoop neckline
  J.chest.add(blob(M.skin, 0.15, 0.075, 0.085, 0, 0.255, -0.03));
  // logo
  const logo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.2, 0.1),
    new THREE.MeshStandardMaterial({ map: logoTexture(), transparent: true, roughness: 0.5, metalness: 0.4 })
  );
  logo.position.set(0, 0.075, 0.128);
  logo.rotation.x = -0.12;
  J.chest.add(logo);

  // ---------- neck & head ----------
  J.neck = joint('neck', J.chest, 0, 0.27, 0);
  J.neck.add(capsule(M.skin, 0.056, 0.06, 0, 0.03, 0));
  J.head = joint('head', J.neck, 0, 0.085, 0.005);
  const H = new THREE.Group();
  H.position.y = 0.125;
  H.scale.setScalar(1.17);
  J.head.add(H);
  J.face = H;
  H.add(blob(M.skin, 0.106, 0.125, 0.112, 0, 0, 0, 32)); // cranium
  H.add(blob(M.skin, 0.09, 0.062, 0.085, 0, -0.062, 0.02, 24)); // jaw
  H.add(blob(M.skin, 0.034, 0.03, 0.03, 0, -0.092, 0.066)); // chin
  // stubble shells
  H.add(blob(M.stubble, 0.094, 0.066, 0.089, 0, -0.064, 0.022));
  H.add(blob(M.stubble, 0.036, 0.032, 0.032, 0, -0.093, 0.068));
  H.add(blob(M.stubble, 0.03, 0.008, 0.01, 0, -0.045, 0.104)); // upper lip shadow
  // ears
  H.add(blob(M.skin, 0.016, 0.032, 0.024, 0.104, -0.005, -0.005));
  H.add(blob(M.skin, 0.016, 0.032, 0.024, -0.104, -0.005, -0.005));
  // nose
  const bridge = capsule(M.skin, 0.012, 0.03, 0, -0.008, 0.104);
  bridge.rotation.x = -0.25;
  H.add(bridge);
  H.add(blob(M.skin, 0.018, 0.014, 0.016, 0, -0.03, 0.113));

  // eyes
  J.eyes = [];
  for (const s of [1, -1]) {
    const e = new THREE.Group();
    e.position.set(0.039 * s, 0.012, 0.094);
    e.add(blob(M.white, 0.02, 0.014, 0.01, 0, 0, 0, 16));
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0098, 20), M.iris);
    iris.position.z = 0.0095;
    e.add(iris);
    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.0045, 16), M.pupil);
    pupil.position.z = 0.0098;
    e.add(pupil);
    const hi = new THREE.Mesh(new THREE.CircleGeometry(0.0022, 10), M.white);
    hi.position.set(0.003, 0.003, 0.0101);
    e.add(hi);
    H.add(e);
    J.eyes.push(e);
    // brow
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.01, 0.014), M.brow);
    brow.position.set(0.041 * s, 0.04, 0.1);
    brow.rotation.z = -0.08 * s;
    H.add(brow);
    (J.brows ||= []).push(brow);
  }

  // mouth
  J.mouths = {};
  for (const k of ['smirk', 'smile', 'neutral', 'frown']) {
    const m = new THREE.Mesh(mouthGeometry(k), M.lip);
    m.position.set(0, -0.062, 0.104);
    m.visible = k === 'smirk';
    H.add(m);
    J.mouths[k] = m;
  }
  const open = new THREE.Group();
  open.add(blob(M.mouthDark, 0.026, 0.014, 0.006, 0, 0, 0, 16));
  open.add(blob(M.teeth, 0.022, 0.0045, 0.004, 0, 0.007, 0.002, 12));
  open.position.set(0, -0.066, 0.102);
  open.visible = false;
  H.add(open);
  J.mouths.grin = open;

  // hair: cap + volume + signature swoop falling over (his right) forehead
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.118, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), M.hair);
  cap.scale.set(0.96, 1.0, 1.02);
  cap.position.set(0, 0.012, -0.006);
  cap.rotation.x = -0.5;
  H.add(cap);
  H.add(blob(M.hair, 0.092, 0.045, 0.09, 0, 0.1, 0.0)); // top volume
  H.add(blob(M.hairHi, 0.07, 0.04, 0.06, 0.02, 0.112, 0.03));
  // sideburns
  H.add(blob(M.hair, 0.008, 0.025, 0.014, 0.1, 0.012, 0.025));
  H.add(blob(M.hair, 0.008, 0.025, 0.014, -0.1, 0.012, 0.025));
  // swoop lock: chain of tapering blobs
  const swoop = [
    [0.035, 0.115, 0.06, 0.05],
    [0.015, 0.11, 0.085, 0.045],
    [-0.005, 0.098, 0.103, 0.038],
    [-0.022, 0.082, 0.113, 0.03],
    [-0.035, 0.066, 0.115, 0.022],
    [-0.042, 0.054, 0.112, 0.014],
  ];
  swoop.forEach(([x, y, z, r], i) => H.add(blob(i % 2 ? M.hairHi : M.hair, r * 1.1, r * 0.55, r * 0.8, x, y, z, 14)));
  // front quiff on the other side
  H.add(blob(M.hair, 0.045, 0.028, 0.04, 0.045, 0.105, 0.07));

  // ---------- arms ----------
  for (const s of [1, -1]) {
    const side = s === 1 ? 'l' : 'r';
    const sho = joint(side + 'Sho', J.chest, 0.232 * s, 0.205, -0.01);
    sho.add(blob(M.skin, 0.082, 0.078, 0.08, 0.008 * s, 0, 0)); // delt
    sho.add(capsule(M.skin, 0.056, 0.18, 0, -0.15, 0)); // humerus
    sho.add(blob(M.skin, 0.054, 0.085, 0.052, 0, -0.155, 0.03)); // biceps
    sho.add(blob(M.skin, 0.05, 0.09, 0.05, 0, -0.13, -0.03)); // triceps
    const elb = joint(side + 'Elb', sho, 0, -0.29, 0);
    elb.add(taper(M.skin, 0.05, 0.036, 0.2, -0.11));
    elb.add(blob(M.skin, 0.045, 0.07, 0.045, 0.012 * s, -0.06, 0.008)); // forearm belly
    const wri = joint(side + 'Wri', elb, 0, -0.245, 0);
    wri.add(blob(M.skin, 0.038, 0.05, 0.042, 0, -0.04, 0.005)); // fist
    wri.add(blob(M.skin, 0.014, 0.024, 0.014, -0.02 * s, -0.03, 0.03)); // thumb
    const hand = joint(side + 'Hand', wri, 0, -0.05, 0.005); // grip point
    J[side + 'Sho'] = sho;
    J[side + 'Elb'] = elb;
    J[side + 'Wri'] = wri;
    J[side + 'Hand'] = hand;
  }

  // ---------- legs ----------
  for (const s of [1, -1]) {
    const side = s === 1 ? 'l' : 'r';
    const hip = joint(side + 'Hip', J.hips, 0.095 * s, -0.03, 0);
    hip.add(taper(M.shorts, 0.098, 0.088, 0.2, -0.11));
    hip.add(capsule(M.skin, 0.074, 0.14, 0, -0.32, 0)); // lower thigh
    hip.add(blob(M.skin, 0.07, 0.1, 0.06, 0.008 * s, -0.31, 0.03)); // quad sweep
    const knee = joint(side + 'Knee', hip, 0, -0.43, 0);
    knee.add(taper(M.skin, 0.055, 0.04, 0.3, -0.18));
    knee.add(blob(M.skin, 0.056, 0.1, 0.058, 0, -0.12, -0.028)); // calf
    const ank = joint(side + 'Ank', knee, 0, -0.4, 0);
    ank.add(blob(M.shoe, 0.055, 0.045, 0.115, 0, -0.03, 0.045));
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.25), M.sole);
    sole.position.set(0, -0.064, 0.045);
    sole.castShadow = true;
    ank.add(sole);
    J[side + 'Hip'] = hip;
    J[side + 'Knee'] = knee;
    J[side + 'Ank'] = ank;
  }

  root.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });

  return {
    root,
    joints: J,
    materials: M,
    setEyeColor(name) {
      const c = EYE_COLORS[name] || EYE_COLORS.hazel;
      M.iris.color.set(c.iris);
    },
    setMouth(kind) {
      for (const [k, m] of Object.entries(J.mouths)) m.visible = k === kind;
    },
    setBrows(angle = 0, lift = 0) {
      J.brows.forEach((b, i) => {
        const s = i === 0 ? 1 : -1;
        b.rotation.z = (-0.08 + angle) * s;
        b.position.y = 0.04 + lift;
      });
    },
  };
}

// Pose-able joint list (order matters for nothing, just documentation)
export const JOINTS = [
  'hips', 'spine', 'chest', 'neck', 'head',
  'lSho', 'lElb', 'lWri', 'rSho', 'rElb', 'rWri',
  'lHip', 'lKnee', 'lAnk', 'rHip', 'rKnee', 'rAnk',
];
