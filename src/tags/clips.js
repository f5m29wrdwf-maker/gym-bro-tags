// Animation clips for Gym Bro Tags.
// Conventions (radians): spine/chest/neck/head +X = lean/nod forward.
// Shoulders & hips use XZY order: X = flex (negative = forward/up), Z = raise out to the side
// (positive for the left limb; right side is mirrored automatically), Y = twist.
// Elbows bend with negative X; knees bend with positive X.
// IK: hand/foot {t: target, pole: where the elbow/knee points, space?: joint the target is relative to,
//     rot?: world rotation for the foot}.
import { mirror } from './pose.js';

const PI = Math.PI;
const FLOOR = 0.075; // ankle height when standing

// ---------- shared poses ----------
const feet = (w = 0.125, z = 0, y = FLOOR, rot) => ({ foot: { t: [w, y, z], pole: [0.15, 0, 1], rot } });
const STAND = { ...feet(), sho: [0.04, 0, 0.16], elb: [-0.22, 0, 0], spine: [0.02, 0, 0] };
const ARMS_HANG = { sho: [0.04, 0, 0.16], elb: [-0.22, 0, 0] };
const HANDS_SIDE = { hand: { t: [0.3, 0.86, 0.04], pole: [0.3, 0, -1] } };
const LIE_BACK = (y, z) => ({ hipsPos: [0, y, z], hipsRot: [-PI / 2, 0, 0] });
const lf = (t, pole = [0.15, 0, 1], rot) => ({ lFootIK: { t, pole, rot } });
const rf = (t, pole = [-0.15, 0, 1], rot) => ({ rFootIK: { t, pole, rot } });

// rep: A (start) -> B (end of the concentric/eccentric) -> back to A, with short holds
const rep = (A, B, holdA = 0.12, holdB = 0.08, mid = 0.52) => [[0, A], [holdA, A], [mid, B], [mid + holdB, B]];
// alternate: A, mirror(A)
const alt = (A, between) => (between ? [[0, A], [0.25, between], [0.5, mirror(A)], [0.75, between]] : [[0, A], [0.5, mirror(A)]]);

// Tags's idle stance: confident, slight lean, arms out from the lats
export const IDLE = {
  id: 'idle', dur: 4, breathe: true, face: 'smirk',
  keys: [
    [0, { ...feet(0.14), sho: [0.02, 0, 0.24], elb: [-0.35, 0, 0], hipsPos: [0, 0.932, 0] }],
    [0.5, { ...feet(0.14), sho: [0.06, 0, 0.26], elb: [-0.42, 0, 0], hipsPos: [0.012, 0.926, 0], hipsRot: [0, 0.04, 0.012], spine: [0, 0, -0.012] }],
  ],
};

// ---------- reactions (flexes & emotes) ----------
const DOUBLE_BI = { ...feet(0.2), hipsPos: [0, 0.91, 0], sho: [-0.05, 1.45, 1.42], elb: [-2.15, 0, 0], wri: [-0.4, 0, 0], chest: [-0.06, 0, 0], head: [-0.05, 0, 0] };
const MOST_MUSC = { ...feet(0.22), hipsPos: [0, 0.89, 0], spine: [0.15, 0, 0], chest: [0.12, 0, 0], neck: [-0.15, 0, 0], hand: { t: [0.06, 1.02, 0.3], pole: [1, -0.2, 0.2] } };
const LAT = { ...feet(0.2), hipsPos: [0, 0.92, 0], chest: [-0.08, 0, 0], hand: { t: [0.19, 1.0, 0.02], pole: [1, 0.1, -0.3] } };
export const REACTIONS = {
  flex: {
    id: 'flex', dur: 1.8, aura: true, face: 'grin', brows: [0.12, 0.006],
    keys: [[0, { ...feet(0.18), ...ARMS_HANG }], [0.22, DOUBLE_BI], [0.55, { ...DOUBLE_BI, elb: [-2.35, 0, 0], hipsPos: [0, 0.905, 0] }], [0.85, DOUBLE_BI], [1, { ...feet(0.16), ...ARMS_HANG }]],
  },
  mostMuscular: {
    id: 'mostMuscular', dur: 1.8, aura: true, face: 'grin', brows: [0.25, -0.004],
    keys: [[0, { ...feet(0.18), ...HANDS_SIDE }], [0.3, MOST_MUSC], [0.7, { ...MOST_MUSC, hipsPos: [0, 0.885, 0], spine: [0.18, 0, 0] }], [1, { ...feet(0.18), ...HANDS_SIDE }]],
  },
  latSpread: {
    id: 'latSpread', dur: 1.8, aura: true, face: 'smirk', brows: [0.1, 0],
    keys: [[0, { ...feet(0.18), ...HANDS_SIDE }], [0.3, LAT], [0.7, { ...LAT, chest: [-0.12, 0, 0], hipsPos: [0, 0.925, 0] }], [1, { ...feet(0.18), ...HANDS_SIDE }]],
  },
  wave: {
    id: 'wave', dur: 1.6, face: 'smile',
    keys: [
      [0, { ...STAND }],
      [0.2, { ...STAND, rSho: [-0.2, 0.4, -2.5], rElb: [-0.4, 0, 0] }],
      [0.4, { ...STAND, rSho: [-0.2, 0.4, -2.5], rElb: [-0.9, 0, 0] }],
      [0.6, { ...STAND, rSho: [-0.2, 0.4, -2.5], rElb: [-0.3, 0, 0] }],
      [0.8, { ...STAND, rSho: [-0.2, 0.4, -2.5], rElb: [-0.9, 0, 0] }],
      [1, { ...STAND }],
    ],
  },
  point: {
    id: 'point', dur: 1.6, face: 'smirk', brows: [0.15, 0],
    keys: [
      [0, { ...STAND }],
      [0.25, { ...STAND, rSho: [-1.45, 0, -0.15], rElb: [-0.1, 0, 0], head: [0.05, 0, 0] }],
      [0.8, { ...STAND, rSho: [-1.5, 0, -0.12], rElb: [-0.08, 0, 0], head: [0.08, 0, 0] }],
      [1, { ...STAND }],
    ],
  },
  facepalm: {
    id: 'facepalm', dur: 1.8, face: 'frown', brows: [-0.2, -0.004],
    keys: [
      [0, { ...STAND }],
      [0.3, { ...STAND, neck: [0.25, 0, 0], head: [0.1, 0, 0], rHandIK: { t: [-0.02, 0.17, 0.16], pole: [-1, -0.6, 0.4], space: 'head' } }],
      [0.8, { ...STAND, neck: [0.3, 0, 0], head: [0.1, 0.1, 0], rHandIK: { t: [-0.02, 0.17, 0.16], pole: [-1, -0.6, 0.4], space: 'head' } }],
      [1, { ...STAND }],
    ],
  },
  celebrate: {
    id: 'celebrate', dur: 1.6, aura: true, face: 'grin', brows: [0.1, 0.008],
    keys: [
      [0, { ...STAND }],
      [0.25, { ...feet(0.16, 0, 0.2), hipsPos: [0, 1.06, 0], sho: [-0.3, 0, 2.6], elb: [-0.2, 0, 0], head: [-0.15, 0, 0] }],
      [0.5, { ...feet(0.16), hipsPos: [0, 0.9, 0], sho: [-0.3, 0, 2.5], elb: [-0.3, 0, 0], head: [-0.1, 0, 0] }],
      [0.75, { ...feet(0.16, 0, 0.2), hipsPos: [0, 1.06, 0], sho: [-0.3, 0, 2.6], elb: [-0.2, 0, 0], head: [-0.15, 0, 0] }],
      [1, { ...STAND }],
    ],
  },
  thumbsUp: {
    id: 'thumbsUp', dur: 1.4, face: 'smile',
    keys: [
      [0, { ...STAND }],
      [0.3, { ...STAND, rSho: [-0.9, 0.3, -0.35], rElb: [-1.3, 0, 0], head: [0, -0.1, 0.08] }],
      [0.8, { ...STAND, rSho: [-0.95, 0.3, -0.35], rElb: [-1.4, 0, 0], head: [0, -0.1, 0.1] }],
      [1, { ...STAND }],
    ],
  },
};

// ---------- cameras ----------
const FRONT_CAM = { pos: [1.6, 1.35, 3.5], target: [0, 0.9, 0], fov: 34 };
const Q_CAM = { pos: [2.6, 1.3, 2.6], target: [0, 0.85, 0], fov: 34 };
const SIDE_CAM = { pos: [3.7, 1.35, 1.1], target: [0, 0.95, 0.15], fov: 40 };
const BENCH_CAM = { pos: [2.5, 1.9, 1.9], target: [0, 0.7, 0.15], fov: 36 };
const FLOOR_CAM = { pos: [2.6, 1.5, 1.6], target: [0, 0.35, -0.25], fov: 36 };
const JUMP_CAM = { pos: [3.0, 1.45, 3.4], target: [0, 1.0, 0], fov: 40 };
const LOW_CAM = { pos: [2.2, 1.1, 2.6], target: [0, 0.6, 0], fov: 36 };
const HANG_CAM = { pos: [2.4, 1.6, 3.2], target: [0, 1.5, 0], fov: 38 };

// ---------- lower body ----------
const sqTop = { ...feet(0.17), spine: [0.05, 0, 0], hand: { t: [0.4, 0.25, -0.16], pole: [0.2, -1, -0.6], space: 'chest' } };
const sqBot = { ...sqTop, hipsPos: [0, 0.5, -0.22], spine: [0.42, 0, 0], chest: [0.22, 0, 0], neck: [-0.35, 0, 0], head: [-0.15, 0, 0], foot: { t: [0.17, FLOOR, 0], pole: [0.5, 0, 1] } };
const fsTop = { ...feet(0.17), spine: [0.0, 0, 0], hand: { t: [0.2, 0.27, 0.2], pole: [0.2, 0.2, 1], space: 'chest' } };
const fsBot = { ...fsTop, hipsPos: [0, 0.49, -0.16], spine: [0.28, 0, 0], chest: [0.05, 0, 0], neck: [-0.2, 0, 0], foot: { t: [0.17, FLOOR, 0], pole: [0.5, 0, 1] } };
const gsTop = { ...feet(0.19), spine: [0.02, 0, 0], hand: { t: [0.06, 0.11, 0.24], pole: [1, -1, 0.2], space: 'chest' } };
const gsBot = { ...gsTop, hipsPos: [0, 0.47, -0.17], spine: [0.32, 0, 0], chest: [0.08, 0, 0], neck: [-0.25, 0, 0], foot: { t: [0.19, FLOOR, 0], pole: [0.6, 0, 1] } };
const jsBot = { ...feet(0.16), hipsPos: [0, 0.52, -0.2], spine: [0.45, 0, 0], chest: [0.15, 0, 0], neck: [-0.35, 0, 0], hand: { t: [0.2, 0.72, 0.42], pole: [0.5, -1, 0] }, foot: { t: [0.16, FLOOR, 0], pole: [0.5, 0, 1] } };
const jsAir = { ...feet(0.15, 0, 0.32, [0.5, 0, 0]), hipsPos: [0, 1.2, 0], spine: [0.0, 0, 0], hand: { t: [0.32, 0.92, -0.18], pole: [0.2, 0, -1] } };

const dlBot = { ...feet(0.15), hipsPos: [0, 0.68, -0.28], spine: [0.72, 0, 0], chest: [0.28, 0, 0], neck: [-0.55, 0, 0], hand: { t: [0.25, 0.225, 0.08], pole: [0.3, 0, -1] }, foot: { t: [0.15, FLOOR, 0], pole: [0.4, 0, 1] } };
const dlTop = { ...feet(0.15), spine: [-0.04, 0, 0], hand: { t: [0.25, 0.81, 0.12], pole: [0.3, 0, -1] } };
const rdlBot = { ...feet(0.13), hipsPos: [0, 0.87, -0.24], spine: [0.85, 0, 0], chest: [0.3, 0, 0], neck: [-0.6, 0, 0], hand: { t: [0.24, 0.42, 0.18], pole: [0.3, 0, -1] }, foot: { t: [0.13, FLOOR, 0], pole: [0.2, 0, 1] } };
const rdlTop = { ...feet(0.13), spine: [0.0, 0, 0], hand: { t: [0.24, 0.81, 0.12], pole: [0.3, 0, -1] } };

const lungeStand = { ...feet(0.12), ...ARMS_HANG, sho: [0.0, 0, 0.1], elb: [-0.05, 0, 0] };
const lungeR = { ...ARMS_HANG, sho: [0.0, 0, 0.1], elb: [-0.05, 0, 0], hipsPos: [0, 0.52, -0.14], spine: [0.06, 0, 0], ...lf([0.12, FLOOR, 0.3], [0.15, 0, 1]), ...rf([-0.12, 0.11, -0.66], [0, -1, 0.5], [1.05, 0, 0]) };

const bssTop = { ...ARMS_HANG, sho: [0.0, 0, 0.1], elb: [-0.05, 0, 0], hipsPos: [0, 0.86, -0.2], spine: [0.15, 0, 0], ...lf([0.12, FLOOR, 0.28]), ...rf([-0.1, 0.56, -0.74], [0, -1, 0.6], [2.0, 0, 0]) };
const bssBot = { ...bssTop, hipsPos: [0, 0.55, -0.26], spine: [0.3, 0, 0], neck: [-0.2, 0, 0] };

const htTop = { hipsPos: [0, 0.56, 0.18], hipsRot: [-PI / 2, 0, 0], neck: [0.35, 0, 0], foot: { t: [0.17, FLOOR, 0.62], pole: [0.2, 1, 0.2] }, hand: { t: [0.42, 0.0, 0.18], pole: [1, 0, -1], space: 'hips' } };
const htBot = { ...htTop, hipsPos: [0, 0.26, -0.03], hipsRot: [-0.78, 0, 0], neck: [0.3, 0, 0] };
const gbBot = { ...LIE_BACK(0.135, 0.2), foot: { t: [0.15, FLOOR, 0.62], pole: [0.2, 1, 0.2] }, sho: [0.1, 0, 0.25], elb: [0, 0, 0] };
const gbTop = { ...gbBot, hipsPos: [0, 0.4, 0.17], hipsRot: [-2.2, 0, 0], neck: [0.5, 0, 0], sho: [0.1, 0, 0.25] };

const kbBot = { ...feet(0.2), hipsPos: [0, 0.82, -0.24], spine: [0.9, 0, 0], chest: [0.2, 0, 0], neck: [-0.6, 0, 0], hand: { t: [0.04, 0.6, -0.12], pole: [0.2, 0, -1] }, foot: { t: [0.2, FLOOR, 0], pole: [0.5, 0, 1] } };
const kbTop = { ...feet(0.2), spine: [-0.03, 0, 0], hand: { t: [0.04, 1.38, 0.58], pole: [1, -1, 0] } };

const cr = (up) => ({ ...feet(0.13, 0, FLOOR + (up ? 0.075 : 0), up ? [0.62, 0, 0] : undefined), hipsPos: [0, 0.935 + (up ? 0.075 : 0), 0], ...ARMS_HANG, sho: [0, 0, 0.12], elb: [-0.05, 0, 0] });

const suFloor = { ...feet(0.12, -0.1), ...HANDS_SIDE, hipsPos: [0, 0.935, -0.1] };
const suOne = { ...HANDS_SIDE, hipsPos: [0, 0.95, 0.12], spine: [0.25, 0, 0], ...lf([0.12, 0.575, 0.45]), ...rf([-0.12, FLOOR, -0.1]) };
const suTop = { ...HANDS_SIDE, hipsPos: [0, 1.435, 0.45], spine: [0.02, 0, 0], ...lf([0.12, 0.575, 0.45]), ...rf([-0.12, 0.575, 0.45]) };

const bxStand = { ...feet(0.15), ...HANDS_SIDE };
const bxLoad = { ...feet(0.15), hipsPos: [0, 0.68, -0.18], spine: [0.55, 0, 0], chest: [0.15, 0, 0], neck: [-0.4, 0, 0], hand: { t: [0.3, 0.75, -0.45], pole: [0, 0, -1] }, foot: { t: [0.15, FLOOR, 0], pole: [0.4, 0, 1] } };
const bxAir = { ...feet(0.15, 0.45, 0.72, [0.3, 0, 0]), hipsPos: [0, 1.32, 0.2], spine: [0.3, 0, 0], hand: { t: [0.25, 1.55, 0.6], pole: [1, -1, 0] } };
const bxLand = { ...feet(0.16, 0.62, 0.575), hipsPos: [0, 1.15, 0.45], spine: [0.45, 0, 0], neck: [-0.3, 0, 0], hand: { t: [0.22, 1.25, 0.85], pole: [1, -1, 0] } };
const bxTop = { ...feet(0.15, 0.62, 0.575), ...HANDS_SIDE, hand: { t: [0.3, 1.36, 0.66], pole: [0.3, 0, -1] }, hipsPos: [0, 1.435, 0.62] };

// ---------- upper body ----------
const benchLegs = { foot: { t: [0.3, FLOOR, 0.82], pole: [0.3, 1, 0.3] }, neck: [0.05, 0, 0] };
const bpTop = { ...LIE_BACK(0.585, 0.38), ...benchLegs, hand: { t: [0.4, 1.12, -0.06], pole: [1, -1, 0] } };
const bpBot = { ...bpTop, hand: { t: [0.4, 0.77, 0.02], pole: [1, -1, 0.3] } };
const dbpTop = { ...bpTop, hand: { t: [0.27, 1.12, -0.06], pole: [1, -1, 0] } };
const dbpBot = { ...bpTop, hand: { t: [0.38, 0.79, 0.0], pole: [1, -1, 0.3] } };
const flyTop = { ...bpTop, hand: { t: [0.13, 1.1, -0.08], pole: [1, -0.4, 0] } };
const flyBot = { ...bpTop, hand: { t: [0.68, 0.73, -0.06], pole: [0.2, -1, 0] } };
const incBase = { hipsPos: [0, 0.6, 0.25], hipsRot: [-1.0, 0, 0], neck: [0.1, 0, 0], foot: { t: [0.27, FLOOR, 0.78], pole: [0.3, 1, 0.3] } };
const incTop = { ...incBase, hand: { t: [0.24, 1.42, -0.02], pole: [1, -1, 0] } };
const incBot = { ...incBase, hand: { t: [0.38, 1.02, 0.06], pole: [1, -1, 0.2] } };

const ohpRack = { ...feet(0.15), hand: { t: [0.27, 1.47, 0.15], pole: [0.2, -0.5, 1] }, neck: [-0.1, 0, 0] };
const ohpTop = { ...feet(0.15), hand: { t: [0.29, 1.97, -0.02], pole: [1, 0, 0] }, neck: [0.05, 0, 0] };
const dspBot = { ...feet(0.15), hand: { t: [0.34, 1.5, 0.06], pole: [1, -1, 0] } };
const dspTop = { ...feet(0.15), hand: { t: [0.17, 1.98, 0.0], pole: [1, 0, 0] } };

const puFeet = { foot: { t: [0.12, 0.1, -1.25], pole: [0, -1, 0], rot: [1.15, 0, 0] } };
const puTop = { hipsPos: [0, 0.45, -0.43], hipsRot: [1.18, 0, 0], ...puFeet, neck: [-0.2, 0, 0], hand: { t: [0.3, 0.04, 0.02], pole: [0.4, 1, -0.6] } };
const puBot = { ...puTop, hipsPos: [0, 0.22, -0.46], hipsRot: [1.44, 0, 0], neck: [-0.25, 0, 0] };
const dpuTop = { ...puTop, hand: { t: [0.06, 0.04, 0.05], pole: [0.2, 0.6, -1] } };
const dpuBot = { ...puBot, hand: { t: [0.06, 0.04, 0.05], pole: [0.2, 0.6, -1] } };

const hangLegs = { hip: [-0.25, 0, 0.02], knee: [1.1, 0, 0], ank: [0.5, 0, 0], lFootFK: true, rFootFK: true };
const pullBot = { hipsPos: [0, 1.2, 0], spine: [-0.08, 0, 0], ...hangLegs, hand: { t: [0.38, 2.25, 0], pole: [1, -1, 0.2] } };
const pullTop = { hipsPos: [0, 1.5, -0.04], spine: [-0.15, 0, 0], neck: [-0.2, 0, 0], ...hangLegs, hip: [-0.3, 0, 0.02], knee: [1.2, 0, 0], hand: { t: [0.38, 2.25, 0], pole: [1, -1, -0.2] } };
const chinBot = { ...pullBot, hand: { t: [0.18, 2.25, 0], pole: [0.4, -1, 0.6] } };
const chinTop = { ...pullTop, hipsPos: [0, 1.5, -0.08], hand: { t: [0.18, 2.25, 0], pole: [0.4, -1, 0.6] } };

const dipLegs = { hip: [-0.1, 0, 0.02], knee: [1.3, 0, 0], ank: [0.4, 0, 0], lFootFK: true, rFootFK: true };
const dipTop = { hipsPos: [0, 1.31, -0.02], ...dipLegs, hand: { t: [0.27, 1.22, 0.02], pole: [0, 0, -1] } };
const dipBot = { hipsPos: [0, 1.02, -0.08], spine: [0.25, 0, 0], neck: [-0.2, 0, 0], ...dipLegs, hand: { t: [0.27, 1.22, 0.02], pole: [0, 0.2, -1] } };

const rowHinge = { ...feet(0.15), hipsPos: [0, 0.84, -0.2], spine: [0.95, 0, 0], chest: [0.22, 0, 0], neck: [-0.65, 0, 0], foot: { t: [0.15, FLOOR, 0], pole: [0.3, 0, 1] } };
const rowBot = { ...rowHinge, hand: { t: [0.27, 0.5, 0.18], pole: [0.3, 0.2, -1] } };
const rowTop = { ...rowHinge, hand: { t: [0.25, 0.86, 0.06], pole: [0.4, 1, -0.6] } };

const lrBot = { ...feet(0.14), spine: [0.08, 0, 0], sho: [-0.1, -0.3, 0.18], elb: [-0.25, 0, 0] };
const lrTop = { ...lrBot, sho: [-0.15, -0.3, 1.45], elb: [-0.25, 0, 0] };

const fpAnchor = [0, 1.62, 1.1];
const fpStart = { ...feet(0.15, -0.05), hipsPos: [0, 0.93, -0.06], spine: [-0.05, 0, 0], hand: { t: [0.1, 1.55, 0.55], pole: [1, 0, 0] } };
const fpEnd = { ...fpStart, hand: { t: [0.26, 1.62, 0.1], pole: [1, 0.5, -0.4] } };

const pdAnchor = [0, 2.05, 0.55];
const pdTop = { ...feet(0.15), spine: [0.18, 0, 0], hand: { t: [0.09, 1.18, 0.3], pole: [0.2, 0, -1] } };
const pdBot = { ...pdTop, hand: { t: [0.1, 0.86, 0.17], pole: [0.2, 0, -1] } };

// curls
const curlBot = { ...feet(0.13), sho: [0.02, 0, 0.12], elb: [-0.1, 0, 0] };
const curlTop = { ...feet(0.13), sho: [-0.12, 0, 0.12], elb: [-2.35, 0, 0], wri: [-0.25, 0, 0] };
const bcBot = { ...feet(0.13), hand: { t: [0.22, 0.83, 0.1], pole: [0.1, 0, -1] } };
const bcTop = { ...feet(0.13), hand: { t: [0.22, 1.32, 0.16], pole: [0.1, -0.6, -1] } };
const scTop = { ...LIE_BACK(0.585, 0.38), ...benchLegs, sho: [-1.72, 0, 0.1], elb: [-0.05, 0, 0] };
const scBot = { ...scTop, sho: [-1.9, 0, 0.1], elb: [-1.95, 0, 0] };
const oheBot = { ...feet(0.15), sho: [-2.85, 0, 0.1], elb: [-2.3, 0, 0], neck: [0.05, 0, 0] };
const oheTop = { ...oheBot, sho: [-2.95, 0, 0.1], elb: [-0.1, 0, 0] };

// ---------- core ----------
const plank = { hipsPos: [0, 0.27, -0.46], hipsRot: [1.38, 0, 0], neck: [-0.15, 0, 0], foot: { t: [0.11, 0.1, -1.3], pole: [0, -1, 0], rot: [1.15, 0, 0] }, hand: { t: [0.12, 0.06, 0.28], pole: [0.1, -1, -0.3] } };
const sidePlank = { hipsPos: [-0.32, 0.4, 0], hipsRot: [0, 0, -1.37], neck: [0, 0, 0.25], lFootFK: true, rFootFK: true, hip: [0, 0, 0.0], rHip: [0, 0, -0.05], lHandIK: { t: [0.22, 0.05, 0.3], pole: [0, -1, -0.3] }, rSho: [0, 0, -1.55], rElb: [0, 0, 0] };
const hlrBot = { hipsPos: [0, 1.2, 0], spine: [-0.05, 0, 0], hip: [-0.05, 0, 0.03], knee: [0.08, 0, 0], ank: [0.3, 0, 0], lFootFK: true, rFootFK: true, hand: { t: [0.38, 2.25, 0], pole: [1, -1, 0] } };
const hlrTop = { ...hlrBot, hipsPos: [0, 1.22, -0.06], spine: [0.15, 0, 0], hip: [-1.7, 0, 0.03], knee: [0.08, 0, 0] };
const crLegs = { foot: { t: [0.14, FLOOR, 0.7], pole: [0.2, 1, 0.2] } };
const crDown = { ...LIE_BACK(0.135, 0.3), ...crLegs, hand: { t: [0.1, 0.11, -0.07], pole: [1, 0.2, 0], space: 'head' } };
const crUp = { ...crDown, spine: [0.38, 0, 0], chest: [0.28, 0, 0], neck: [0.15, 0, 0] };
const bikeA = { ...LIE_BACK(0.135, 0.3), spine: [0.35, 0, 0], chest: [0.3, 0.45, 0], neck: [0.15, 0, 0], hand: { t: [0.1, 0.11, -0.07], pole: [1, 0.2, 0], space: 'head' }, lFootFK: true, rFootFK: true, lHip: [-1.75, 0, 0.05], lKnee: [1.9, 0, 0], rHip: [-0.55, 0, -0.03], rKnee: [0.1, 0, 0] };
const rtBase = { hipsPos: [0, 0.17, 0], hipsRot: [-0.6, 0, 0], neck: [0.25, 0, 0], lFootFK: true, rFootFK: true, hip: [-1.67, 0, 0.1], knee: [1.05, 0, 0], ank: [0.3, 0, 0], hand: { t: [0.06, 0.08, 0.38], pole: [1, -1, 0], space: 'chest' } };
const rtL = { ...rtBase, spine: [0, 0.25, 0], chest: [0, 0.55, 0] };
const dbBase = { ...LIE_BACK(0.135, 0.3), lFootFK: true, rFootFK: true, hip: [-1.57, 0, 0.05], knee: [1.57, 0, 0], sho: [-1.57, 0, 0.08], elb: [0, 0, 0] };
const dbExt = { ...dbBase, lSho: [-2.9, 0, 0.08], rHip: [-0.3, 0, -0.03], rKnee: [0.05, 0, 0] };
const hollow = { ...LIE_BACK(0.135, 0.3), spine: [0.2, 0, 0], chest: [0.15, 0, 0], neck: [0.15, 0, 0], sho: [-2.75, 0, 0.1], elb: [0, 0, 0], lFootFK: true, rFootFK: true, hip: [-0.4, 0, 0.02], knee: [0, 0, 0], ank: [-0.3, 0, 0] };
const kneel = { foot: { t: [0.12, 0.07, -0.42], pole: [0, -1, 0.4], rot: [1.45, 0, 0] } };
const arStart = { hipsPos: [0, 0.5, -0.05], hipsRot: [1.2, 0, 0], neck: [-0.3, 0, 0], ...kneel, hand: { t: [0.1, 0.1, 0.42], pole: [0, 0, -1] } };
const arExt = { ...arStart, hipsPos: [0, 0.36, 0.22], hipsRot: [1.45, 0, 0], hand: { t: [0.1, 0.1, 1.02], pole: [0, 1, -0.2] } };

// ---------- conditioning ----------
const mcA = { ...puTop, ...lf([0.12, 0.28, -0.55], [0, -0.3, 1], [0.4, 0, 0]), ...rf([-0.12, 0.1, -1.25], [0, -1, 0], [1.15, 0, 0]) };
const bpStand = { ...feet(0.15), ...HANDS_SIDE };
const bpSquat = { ...feet(0.18), hipsPos: [0, 0.5, -0.22], spine: [0.9, 0, 0], chest: [0.3, 0, 0], neck: [-0.6, 0, 0], hand: { t: [0.22, 0.04, 0.38], pole: [0.5, 0, -1] }, foot: { t: [0.18, FLOOR, 0], pole: [0.5, 0, 1] } };
const bpJump = { ...feet(0.15, 0, 0.3, [0.5, 0, 0]), hipsPos: [0, 1.2, 0], hand: { t: [0.25, 2.18, 0.02], pole: [1, 0, 0] } };
const jjIn = { ...feet(0.12), hand: { t: [0.3, 0.86, 0.04], pole: [0.3, 0, -1] } };
const jjMid = { ...feet(0.27, 0, 0.16), hipsPos: [0, 0.99, 0], hand: { t: [0.78, 1.42, 0.02], pole: [0, -1, -0.5] } };
const jjOut = { ...feet(0.4), hipsPos: [0, 0.89, 0], hand: { t: [0.2, 2.07, 0.05], pole: [1, 0, -0.2] } };
const hkA = { hipsPos: [0, 0.96, 0], spine: [-0.04, 0, 0], ...lf([0.12, 0.52, 0.3], [0, 0.2, 1], [0.4, 0, 0]), ...rf([-0.12, 0.09, 0], [0, 0, 1], [0.2, 0, 0]), lSho: [0.6, 0, 0.12], lElb: [-1.4, 0, 0], rSho: [-0.9, 0, -0.12], rElb: [-1.4, 0, 0] };
const fcA = { hipsPos: [0, 0.94, 0], ...lf([0.12, 0.16, 0.18], [0, 0, 1], [-0.1, 0, 0]), ...rf([-0.12, FLOOR, -0.12]), sho: [0, 0, 0.17], elb: [-0.05, 0, 0], spine: [-0.03, 0, 0] };
const fcB = { ...mirror(fcA) };
const fcMid = { hipsPos: [0, 0.915, 0], ...feet(0.12), sho: [0, 0, 0.17], elb: [-0.05, 0, 0], spine: [-0.03, 0, 0] };
const msTop = { ...feet(0.16, 0, FLOOR + 0.06, [0.5, 0, 0]), hipsPos: [0, 0.99, 0], spine: [-0.12, 0, 0], neck: [-0.15, 0, 0], hand: { t: [0.12, 2.12, -0.05], pole: [1, 0.3, 0] } };
const msBot = { ...feet(0.18), hipsPos: [0, 0.6, -0.26], spine: [0.85, 0, 0], chest: [0.35, 0, 0], neck: [-0.4, 0, 0], hand: { t: [0.13, 0.22, 0.5], pole: [1, -0.2, -0.3] }, foot: { t: [0.18, FLOOR, 0], pole: [0.5, 0, 1] } };
const skA = { hipsPos: [0.5, 0.72, -0.08], hipsRot: [0, 0.2, 0], spine: [0.45, 0, 0], neck: [-0.3, 0, 0], ...lf([0.6, FLOOR, 0.02], [0.4, 0, 1]), ...rf([0.32, 0.17, -0.38], [0, -0.3, 1], [0.5, 0, 0]), lSho: [0.7, 0, 0.2], lElb: [-0.3, 0, 0], rSho: [-0.9, 0, -0.1], rElb: [-0.4, 0, 0] };
const skAir = { hipsPos: [0, 1.06, 0], spine: [0.25, 0, 0], ...feet(0.15, 0, 0.3), sho: [-0.2, 0, 0.3], elb: [-0.3, 0, 0] };
const jrDown = { ...feet(0.1, 0, FLOOR, [0.15, 0, 0]), hipsPos: [0, 0.92, 0], hand: { t: [0.3, 0.98, 0.14], pole: [0.2, 0, -1] } };
const jrUp = { ...feet(0.1, 0, FLOOR + 0.08, [0.45, 0, 0]), hipsPos: [0, 1.0, 0], hand: { t: [0.31, 1.0, 0.16], pole: [0.2, 0, -1] } };

// ---------- machines, cables & bodyweight extras ----------
const SIT_LEGS = { lFootFK: true, rFootFK: true, hip: [-1.5, 0, 0.1], knee: [1.5, 0, 0], ank: [0.05, 0, 0] };
// lat pulldown: sitting, knees under the roller, bar overhead -> upper chest
const lpdTop = { hipsPos: [0, 0.5, 0], spine: [-0.06, 0, 0], ...SIT_LEGS, hand: { t: [0.42, 1.55, 0.02], pole: [1, -0.3, 0] } };
const lpdBot = { ...lpdTop, spine: [-0.22, 0, 0], chest: [-0.08, 0, 0], neck: [0.1, 0, 0], hand: { t: [0.36, 1.12, 0.2], pole: [1, -1, -0.5] } };
// seated cable row: legs out to the foot plate, arms long -> elbows back
const scrLegs = { lFootFK: true, rFootFK: true, hip: [-1.32, 0, 0.12], knee: [0.45, 0, 0], ank: [-0.55, 0, 0] };
const scrStart = { hipsPos: [0, 0.48, -0.08], spine: [0.22, 0, 0], neck: [-0.15, 0, 0], ...scrLegs, hand: { t: [0.12, 0.62, 0.66], pole: [0.4, -0.2, -1] } };
const scrEnd = { ...scrStart, spine: [-0.06, 0, 0], neck: [0, 0, 0], hand: { t: [0.15, 0.68, 0.16], pole: [0.6, 0, -1] } };
// inverted row: heels on the floor, body straight, chest to the low bar
const irLegs = { lFootFK: true, rFootFK: true, hip: [0, 0, 0.03], knee: [0.02, 0, 0], ank: [-0.6, 0, 0] };
const irBot = { hipsPos: [0, 0.28, 0.31], hipsRot: [-1.36, 0, 0], neck: [0.25, 0, 0], ...irLegs, hand: { t: [0.32, 0.92, -0.02], pole: [1, -0.5, 0] } };
const irTop = { ...irBot, hipsPos: [0, 0.585, 0.44], hipsRot: [-0.98, 0, 0], neck: [0.15, 0, 0], hand: { t: [0.32, 0.92, -0.02], pole: [1, 0.5, 0.6] } };
const uirBot = { ...irBot, hand: { t: [0.17, 0.92, -0.02], pole: [0.5, -0.5, 0.6] } };
const uirTop = { ...irTop, hand: { t: [0.17, 0.92, -0.02], pole: [0.3, 0, 1] } };
// pike push-up: hips high, head drops between the hands
const pikeFeet = { foot: { t: [0.13, 0.08, -0.62], pole: [0, 1, 0], rot: [0.9, 0, 0] } };
const pikeTop = { hipsPos: [0, 0.98, -0.32], hipsRot: [2.15, 0, 0], neck: [-0.35, 0, 0], ...pikeFeet, hand: { t: [0.3, 0.05, 0.42], pole: [1, 1, 0] } };
const pikeBot = { ...pikeTop, hipsPos: [0, 0.8, -0.2], hipsRot: [2.3, 0, 0], neck: [-0.55, 0, 0], hand: { t: [0.3, 0.05, 0.42], pole: [1, 0.3, -0.6] } };
// wall handstand hold: upside down, chest to the wall
const hsLegs = { lFootFK: true, rFootFK: true, hip: [0.02, 0, 0.03], knee: [0.02, 0, 0], ank: [-0.4, 0, 0] };
const handstand = { hipsPos: [0, 1.36, -0.12], hipsRot: [PI - 0.1, 0, 0], neck: [-0.55, 0, 0], ...hsLegs, hand: { t: [0.27, 0.05, 0.1], pole: [0, 0, -1] } };
// leg press: reclined, feet on the plate, knees toward the chest -> legs long
const lpBase = { hipsPos: [0, 0.48, 0.05], hipsRot: [-0.85, 0, 0], neck: [0.3, 0, 0], hand: { t: [0.3, 0.42, 0.18], pole: [1, 0, -1] } };
const lprBot = { ...lpBase, foot: { t: [0.16, 0.86, 0.66], pole: [0.4, 1, 0.3], rot: [-0.7, 0, 0] } };
const lprTop = { ...lpBase, foot: { t: [0.16, 1.16, 1.08], pole: [0.4, 1, 0.3], rot: [-0.7, 0, 0] } };
// leg curl: face down on the bench, heels to the glutes
const lcLegs = { lFootFK: true, rFootFK: true, hip: [0.05, 0, 0.04], ank: [-0.3, 0, 0] };
const lcDown = { hipsPos: [0, 0.6, -0.05], hipsRot: [PI / 2, 0, 0], neck: [-0.45, 0, 0], ...lcLegs, knee: [0.08, 0, 0], hand: { t: [0.2, 0.47, 0.66], pole: [1, 0.3, 0] } };
const lcUp = { ...lcDown, knee: [1.85, 0, 0] };
// leg extension: seated, shins hanging -> legs straight
const leBase = { hipsPos: [0, 0.6, 0.02], spine: [-0.05, 0, 0], lFootFK: true, rFootFK: true, hip: [-1.5, 0, 0.08], ank: [-0.25, 0, 0], hand: { t: [0.3, 0.58, 0.05], pole: [1, 0, -1] } };
const leDown = { ...leBase, knee: [1.45, 0, 0] };
const leUp = { ...leBase, knee: [0.1, 0, 0] };
// cable fly (standing crossover): arms wide -> hands meet in front
const cfStart = { ...feet(0.16), spine: [0.18, 0, 0], neck: [-0.12, 0, 0], hand: { t: [0.85, 1.42, -0.1], pole: [0.2, -1, -0.4] } };
const cfEnd = { ...cfStart, hand: { t: [0.07, 1.12, 0.5], pole: [1, -0.4, -0.3] } };
// Y-T-W raise: face down on the mat, arms make a Y, then a T, then a W
const prone = { hipsPos: [0, 0.13, -0.2], hipsRot: [PI / 2, 0, 0], neck: [-0.4, 0, 0], lFootFK: true, rFootFK: true, hip: [0, 0, 0.04], knee: [0.05, 0, 0], ank: [-1.2, 0, 0] };
const ytwY = { ...prone, chest: [-0.12, 0, 0], hand: { t: [0.45, 0.33, 0.95], pole: [1, 1, 0] } };
const ytwT = { ...prone, chest: [-0.12, 0, 0], hand: { t: [0.8, 0.3, 0.3], pole: [0, 1, 1] } };
const ytwW = { ...prone, chest: [-0.15, 0, 0], hand: { t: [0.38, 0.3, 0.38], pole: [1, 1, -0.4] } };
const ytwRest = { ...prone, hand: { t: [0.45, 0.06, 0.85], pole: [1, 1, 0] } };
// bench dip: hands on the bench behind, legs long, dip down
const bdTop = { hipsPos: [0, 0.6, -0.12], spine: [0.05, 0, 0], foot: { t: [0.14, FLOOR, 0.72], pole: [0.2, 1, 0.5] }, hand: { t: [0.22, 0.47, -0.42], pole: [0, 0.2, -1] } };
const bdBot = { ...bdTop, hipsPos: [0, 0.3, -0.16], spine: [0.12, 0, 0], neck: [-0.1, 0, 0] };

export const CLIPS = {
  // legs & glutes
  squat: { dur: 3.2, cam: Q_CAM, face: 'neutral', props: { barbell: {} }, keys: rep(sqTop, sqBot) },
  frontSquat: { dur: 3.2, cam: Q_CAM, face: 'neutral', props: { barbell: {} }, keys: rep(fsTop, fsBot) },
  gobletSquat: { dur: 3, cam: Q_CAM, face: 'neutral', props: { dumbbell: { axis: [0, 1, 0], dy: -0.05 } }, keys: rep(gsTop, gsBot) },
  jumpSquat: { dur: 1.8, cam: JUMP_CAM, face: 'grin', keys: [[0, jsBot], [0.25, jsBot], [0.5, jsAir], [0.8, jsBot]] },
  deadlift: { dur: 3.4, cam: SIDE_CAM, face: 'neutral', props: { barbell: {} }, keys: [[0, dlBot], [0.12, dlBot], [0.5, dlTop], [0.62, dlTop]] },
  rdl: { dur: 3.4, cam: SIDE_CAM, face: 'neutral', props: { barbell: {} }, keys: rep(rdlTop, rdlBot, 0.1, 0.08, 0.5) },
  reverseLunge: { dur: 4, cam: Q_CAM, face: 'neutral', props: { dumbbells: { rot: [0, PI / 2, 0] } }, keys: [[0, lungeStand], [0.25, lungeR], [0.5, lungeStand], [0.75, mirror(lungeR)]] },
  bulgarianSplitSquat: { dur: 3, cam: SIDE_CAM, face: 'neutral', props: { dumbbells: { rot: [0, PI / 2, 0] }, bench: { pos: [0, 0, -0.8], rotY: PI / 2 } }, keys: rep(bssTop, bssBot) },
  hipThrust: { dur: 2.8, cam: SIDE_CAM, face: 'neutral', props: { barbell: {}, bench: { pos: [0, 0, -0.34], rotY: PI / 2 } }, keys: rep(htBot, htTop, 0.1, 0.15) },
  gluteBridge: { dur: 2.6, cam: FLOOR_CAM, face: 'neutral', props: { mat: {} }, keys: rep(gbBot, gbTop, 0.1, 0.15) },
  stepUp: { dur: 3.6, cam: SIDE_CAM, face: 'neutral', props: { box: { pos: [0, 0, 0.47] } }, keys: [[0, suFloor], [0.25, suOne], [0.55, suTop], [0.8, suOne]] },
  legPress: { dur: 3, cam: { pos: [3.2, 1.4, 1.3], target: [0, 0.75, 0.45], fov: 42 }, face: 'neutral', props: { legPress: {}, footPlate: { offset: [0, 0.03, 0.05], rotX: -0.85 } }, keys: rep(lprTop, lprBot) },
  legCurl: { dur: 2.6, cam: { pos: [3.0, 1.5, 1.0], target: [0, 0.6, -0.3], fov: 40 }, face: 'neutral', props: { bench: { pos: [0, 0, 0.0] }, legRoller: { offset: [0, 0.08, 0] } }, keys: rep(lcDown, lcUp) },
  legExtension: { dur: 2.6, cam: { pos: [3.0, 1.3, 1.4], target: [0, 0.65, 0.15], fov: 40 }, face: 'neutral', props: { extSeat: {}, legRoller: { offset: [0, 0.02, 0.08] } }, keys: rep(leDown, leUp) },
  calfRaise: { dur: 2, cam: SIDE_CAM, face: 'neutral', props: { dumbbells: { rot: [0, PI / 2, 0] } }, keys: rep(cr(false), cr(true), 0.1, 0.15, 0.45) },
  kbSwing: { dur: 1.8, cam: SIDE_CAM, face: 'grin', props: { kettlebell: {} }, keys: [[0, kbBot], [0.45, kbTop], [0.55, kbTop]] },
  boxJump: { dur: 3.2, cam: SIDE_CAM, face: 'grin', props: { box: { pos: [0, 0, 0.62] } }, keys: [[0, bxStand], [0.15, bxLoad], [0.28, bxAir], [0.4, bxLand], [0.58, bxTop], [0.78, bxTop], [0.86, { ...bxStand, hipsPos: [0, 0.935, 0] }]] },

  // push
  benchPress: { dur: 3, cam: BENCH_CAM, face: 'neutral', props: { barbell: {}, bench: { pos: [0, 0, -0.1] } }, keys: rep(bpTop, bpBot, 0.12, 0.05) },
  dbBenchPress: { dur: 3, cam: BENCH_CAM, face: 'neutral', props: { dumbbells: {}, bench: { pos: [0, 0, -0.1] } }, keys: rep(dbpTop, dbpBot, 0.12, 0.05) },
  inclineDbPress: { dur: 3, cam: BENCH_CAM, face: 'neutral', props: { dumbbells: {}, inclineBench: { pos: [0, 0, 0] } }, keys: rep(incTop, incBot, 0.12, 0.05) },
  dbFly: { dur: 3.2, cam: BENCH_CAM, face: 'neutral', props: { dumbbells: { rot: [0, PI / 2, 0] }, bench: { pos: [0, 0, -0.1] } }, keys: rep(flyTop, flyBot) },
  overheadPress: { dur: 3, cam: Q_CAM, face: 'neutral', props: { barbell: {} }, keys: rep(ohpRack, ohpTop) },
  dbShoulderPress: { dur: 3, cam: FRONT_CAM, face: 'neutral', props: { dumbbells: {} }, keys: rep(dspBot, dspTop) },
  lateralRaise: { dur: 2.6, cam: FRONT_CAM, face: 'neutral', props: { dumbbells: {} }, keys: rep(lrBot, lrTop) },
  pikePushUp: { dur: 2.8, cam: { pos: [3.0, 1.2, 0.9], target: [0, 0.55, -0.05], fov: 40 }, face: 'neutral', props: { mat: {} }, keys: rep(pikeTop, pikeBot) },
  wallHandstandHold: { dur: 3, cam: { pos: [3.6, 1.3, 0.25], target: [0, 1.08, -0.15], fov: 46 }, face: 'neutral', props: { wall: { pos: [0, 0, -0.42] } }, keys: [[0, handstand], [0.5, { ...handstand, hipsPos: [0, 1.35, -0.13] }]] },
  cableFly: { dur: 3, cam: { pos: [1.4, 1.5, 3.4], target: [0, 1.15, 0], fov: 42 }, face: 'neutral', props: { cables: { l: [1.0, 1.95, -0.25], r: [-1.0, 1.95, -0.25] } }, keys: rep(cfStart, cfEnd) },
  benchDip: { dur: 2.6, cam: { pos: [3.0, 1.2, 1.4], target: [0, 0.5, 0.0], fov: 40 }, face: 'neutral', props: { bench: { pos: [0, 0, -0.5], rotY: PI / 2 } }, keys: rep(bdTop, bdBot) },
  pushUp: { dur: 2.6, cam: FLOOR_CAM, face: 'neutral', props: { mat: {} }, keys: rep(puTop, puBot, 0.1, 0.05, 0.5) },
  diamondPushUp: { dur: 2.6, cam: FLOOR_CAM, face: 'neutral', props: { mat: {} }, keys: rep(dpuTop, dpuBot, 0.1, 0.05, 0.5) },
  dips: { dur: 2.8, cam: { pos: [2.6, 1.6, 2.4], target: [0, 1.15, 0], fov: 36 }, face: 'neutral', props: { dipbars: {} }, keys: rep(dipTop, dipBot) },

  // pull
  pullUp: { dur: 3, cam: HANG_CAM, face: 'neutral', props: { pullbar: {} }, keys: rep(pullBot, pullTop, 0.15, 0.1) },
  chinUp: { dur: 3, cam: HANG_CAM, face: 'neutral', props: { pullbar: {} }, keys: rep(chinBot, chinTop, 0.15, 0.1) },
  barbellRow: { dur: 2.6, cam: SIDE_CAM, face: 'neutral', props: { barbell: {} }, keys: rep(rowBot, rowTop) },
  dbRow: { dur: 2.6, cam: SIDE_CAM, face: 'neutral', props: { dumbbells: { rot: [0, PI / 2, 0] } }, keys: rep({ ...rowBot, hand: { ...rowBot.hand, t: [0.22, 0.5, 0.18] } }, { ...rowTop, hand: { ...rowTop.hand, t: [0.24, 0.86, 0.02] } }) },
  latPulldown: { dur: 3, cam: { pos: [3.0, 1.55, 1.9], target: [0, 1.1, 0], fov: 42 }, face: 'neutral', props: { pulldown: {}, latbar: {}, pulley: [0, 2.2, -0.05] }, keys: rep(lpdTop, lpdBot) },
  seatedCableRow: { dur: 2.8, cam: { pos: [3.2, 1.3, 1.4], target: [0, 0.6, 0.35], fov: 38 }, face: 'neutral', props: { rowStation: {}, pulley: [0, 0.32, 0.92] }, keys: rep(scrStart, scrEnd) },
  invertedRow: { dur: 2.8, cam: { pos: [3.0, 1.3, 1.8], target: [0, 0.65, 0.3], fov: 40 }, face: 'neutral', props: { lowbar: {} }, keys: rep(irBot, irTop) },
  underhandInvertedRow: { dur: 2.8, cam: { pos: [3.0, 1.3, 1.8], target: [0, 0.65, 0.3], fov: 40 }, face: 'neutral', props: { lowbar: {} }, keys: rep(uirBot, uirTop) },
  facePull: { dur: 2.6, cam: { pos: [-2.4, 1.7, 2.8], target: [0, 1.3, 0.4], fov: 38 }, face: 'neutral', props: { cable: { anchor: fpAnchor } }, keys: rep(fpStart, fpEnd) },

  // arms
  bicepCurl: { dur: 2.4, cam: FRONT_CAM, face: 'neutral', props: { dumbbells: {} }, keys: rep(curlBot, curlTop, 0.1, 0.1, 0.45) },
  hammerCurl: { dur: 2.4, cam: FRONT_CAM, face: 'neutral', props: { dumbbells: { rot: [0, PI / 2, 0] } }, keys: rep(curlBot, curlTop, 0.1, 0.1, 0.45) },
  barbellCurl: { dur: 2.4, cam: Q_CAM, face: 'neutral', props: { barbell: {} }, keys: rep(bcBot, bcTop, 0.1, 0.1, 0.45) },
  skullCrusher: { dur: 2.8, cam: BENCH_CAM, face: 'neutral', props: { barbell: {}, bench: { pos: [0, 0, -0.1] } }, keys: rep(scTop, scBot) },
  overheadExtension: { dur: 2.8, cam: Q_CAM, face: 'neutral', props: { dumbbell: { axis: [0, 1, 0], dy: 0.03 } }, keys: rep(oheBot, oheTop) },
  tricepPushdown: { dur: 2.4, cam: { pos: [2.8, 1.4, 1.6], target: [0, 1.15, 0.2], fov: 36 }, face: 'neutral', props: { cable: { anchor: pdAnchor } }, keys: rep(pdTop, pdBot) },

  ytwRaise: { dur: 4.5, cam: { pos: [0, 2.3, 2.2], target: [0, 0.1, 0.15], fov: 40 }, face: 'neutral', props: { mat: {} }, keys: [[0, ytwRest], [0.08, ytwY], [0.25, ytwY], [0.33, ytwRest], [0.41, ytwT], [0.58, ytwT], [0.66, ytwRest], [0.74, ytwW], [0.91, ytwW]] },

  // core
  plank: { dur: 3, cam: FLOOR_CAM, face: 'neutral', props: { mat: {} }, keys: [[0, plank], [0.5, { ...plank, hipsPos: [0, 0.275, -0.46] }]] },
  sidePlank: { dur: 3, cam: { pos: [0.4, 1.0, 3.2], target: [-0.2, 0.35, 0], fov: 38 }, face: 'neutral', props: { mat: { pos: [-0.3, 0, 0], rotY: PI / 2 } }, keys: [[0, sidePlank], [0.5, { ...sidePlank, hipsPos: [-0.32, 0.41, 0] }]] },
  hangingLegRaise: { dur: 3, cam: HANG_CAM, face: 'neutral', props: { pullbar: {} }, keys: rep(hlrBot, hlrTop) },
  crunch: { dur: 2.2, cam: FLOOR_CAM, face: 'neutral', props: { mat: { pos: [0, 0, 0] } }, keys: rep(crDown, crUp, 0.1, 0.1, 0.45) },
  bicycleCrunch: { dur: 2, cam: FLOOR_CAM, face: 'neutral', props: { mat: {} }, keys: alt(bikeA) },
  russianTwist: { dur: 2, cam: FRONT_CAM, face: 'neutral', props: { medball: {}, mat: {} }, keys: alt(rtL) },
  deadBug: { dur: 3, cam: FLOOR_CAM, face: 'neutral', props: { mat: {} }, keys: alt(dbExt, dbBase) },
  hollowHold: { dur: 3, cam: FLOOR_CAM, face: 'neutral', props: { mat: {} }, keys: [[0, hollow], [0.5, { ...hollow, spine: [0.22, 0, 0] }]] },
  abRollout: { dur: 3.4, cam: SIDE_CAM, face: 'neutral', props: { abwheel: {}, mat: {} }, keys: rep(arStart, arExt, 0.1, 0.08, 0.5) },
  mountainClimbers: { dur: 0.9, cam: FLOOR_CAM, face: 'grin', props: { mat: {} }, keys: alt(mcA) },

  // conditioning
  burpee: { dur: 3.6, cam: JUMP_CAM, face: 'grin', keys: [[0, bpStand], [0.14, bpSquat], [0.27, puTop], [0.4, puBot], [0.52, puTop], [0.65, bpSquat], [0.8, bpJump], [0.92, bpStand]] },
  jumpingJacks: { dur: 1.2, cam: FRONT_CAM, face: 'grin', keys: [[0, jjIn], [0.25, jjMid], [0.5, jjOut], [0.75, jjMid]], linear: false },
  highKnees: { dur: 0.8, cam: JUMP_CAM, face: 'grin', keys: alt(hkA) },
  farmerCarry: { dur: 1.4, cam: Q_CAM, face: 'neutral', props: { dumbbells: { rot: [0, PI / 2, 0] } }, keys: [[0, fcA], [0.25, fcMid], [0.5, fcB], [0.75, fcMid]] },
  medBallSlam: { dur: 1.8, cam: JUMP_CAM, face: 'grin', props: { medball: {} }, keys: [[0, msBot], [0.15, msBot], [0.5, msTop], [0.6, msTop], [0.78, msBot]] },
  skaterJumps: { dur: 1.8, cam: FRONT_CAM, face: 'grin', keys: [[0, skA], [0.25, skAir], [0.5, mirror(skA)], [0.75, skAir]] },
  jumpRope: { dur: 0.5, cam: FRONT_CAM, face: 'neutral', props: { jumprope: {} }, linear: true, keys: [[0, jrDown], [0.5, jrUp]] },
};

for (const [id, c] of Object.entries(CLIPS)) c.id = id;
