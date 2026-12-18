// One shared 2D canvas for the whole app. The canvas is moved between containers
// (home hero, corner dock, demo player). Poses are solved on a 3D skeleton (three.js math only,
// no WebGL) and drawn as a flat cartoon by draw2d.js.
import * as THREE from 'three';
import { buildTags } from './avatar.js';
import { buildProps } from './props.js';
import { createDrawer } from './draw2d.js';
import { CLIPS, REACTIONS, IDLE } from './clips.js';
import { expand, BASE } from './pose.js';
export { expand, BASE };

const ORDER = { lSho: 'XZY', rSho: 'XZY', lHip: 'XZY', rHip: 'XZY' };
const FK_JOINTS = ['spine', 'chest', 'neck', 'head', 'lSho', 'lElb', 'lWri', 'rSho', 'rElb', 'rWri', 'lHip', 'lKnee', 'lAnk', 'rHip', 'rKnee', 'rAnk'];
const IK_LIMBS = {
  lHand: { a: 'lSho', b: 'lElb', c: 'lWri', end: 'lHand', bend: 1 },
  rHand: { a: 'rSho', b: 'rElb', c: 'rWri', end: 'rHand', bend: 1 },
  lFoot: { a: 'lHip', b: 'lKnee', c: 'lAnk', end: 'lAnk', bend: -1 },
  rFoot: { a: 'rHip', b: 'rKnee', c: 'rAnk', end: 'rAnk', bend: -1 },
};

const lerp = (a, b, f) => a + (b - a) * f;
const lerpArr = (a, b, f) => a.map((v, i) => lerp(v, b[i], f));
const smooth = (f) => f * f * (3 - 2 * f);

function lerpPose(A, B, f) {
  const out = {};
  const keys = new Set([...Object.keys(A), ...Object.keys(B)]);
  for (const k of keys) {
    const a = A[k], b = B[k];
    if (a === undefined || b === undefined) {
      out[k] = f < 0.5 ? a : b;
      if (out[k] === undefined) out[k] = a ?? b;
      continue;
    }
    if (Array.isArray(a)) out[k] = lerpArr(a, b, f);
    else if (a && typeof a === 'object' && a.t) {
      out[k] = {
        t: lerpArr(a.t, b.t, f),
        pole: lerpArr(a.pole || [0, 0, 1], b.pole || [0, 0, 1], f),
        space: f < 0.5 ? a.space : b.space,
        rot: a.rot && b.rot ? lerpArr(a.rot, b.rot, f) : (f < 0.5 ? a.rot : b.rot),
      };
    } else out[k] = f < 0.5 ? a : b;
  }
  return out;
}

// Pre-expand clip keyframes
const prepared = new Map();
function prep(clip) {
  if (prepared.has(clip)) return prepared.get(clip);
  const zero = Object.fromEntries(FK_JOINTS.map((j) => [j, [0, 0, 0]]));
  const keys = clip.keys.map(([t, p]) => [t, { ...zero, ...expand(BASE), ...expand(p) }]);
  const out = { ...clip, keys };
  prepared.set(clip, out);
  return out;
}

export function sampleClip(clip, time) {
  const c = prep(clip);
  const T = c.dur;
  let u = c.loop === false ? Math.min(time / T, 1) : ((time % T) + T) % T / T;
  const ks = c.keys;
  if (ks.length === 1) return ks[0][1];
  for (let i = 0; i < ks.length; i++) {
    const [t0, p0] = ks[i];
    const next = ks[i + 1] || (c.loop === false ? null : [1, ks[0][1]]);
    if (!next) return p0;
    const [t1, p1] = next;
    if (u >= t0 && u <= t1) {
      const f = t1 === t0 ? 1 : (u - t0) / (t1 - t0);
      return lerpPose(p0, p1, c.linear ? f : smooth(f));
    }
  }
  return ks[ks.length - 1][1];
}

// ---------------- Engine ----------------
let E = null;

export function getEngine() {
  if (E) return E;
  E = createEngine();
  return E;
}

function createEngine() {
  const canvas = document.createElement('canvas');
  canvas.className = 'tags-canvas';
  const ctx = canvas.getContext('2d');
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 50);
  const tags = buildTags();
  const J = tags.joints;
  const props = buildProps();
  const drawer = createDrawer({ joints: J, props, camera });
  const size = { w: 1, h: 1, dpr: 1 };
  let eyeColor = 'hazel';
  const sparks = [];
  for (let i = 0; i < 28; i++) {
    sparks.push({ a: Math.random() * Math.PI * 2, r: 0.35 + Math.random() * 0.35, y: Math.random() * 1.9, sp: 0.4 + Math.random() * 0.8, pos: new THREE.Vector3(), alpha: 0 });
  }

  // ---------- state ----------
  const st = {
    mode: 'hero',
    host: null,
    clip: IDLE,
    clipTime: 0,
    reaction: null, // {clip, time}
    lastPose: null,
    fadeFrom: null,
    fadeT: 1,
    running: false,
    paused: false,
    frozen: null, // lab: {clip, t}
    aura: 0,
    blinkT: 2,
    mouth: 'smirk',
    talkT: 0,
    lookAt: 0,
    tapHandlers: new Set(),
  };

  const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpM = new THREE.Matrix4();

  function setFK(name, v) {
    const j = J[name];
    if (!j) return;
    j.rotation.set(v?.[0] || 0, v?.[1] || 0, v?.[2] || 0, ORDER[name] || 'XYZ');
  }

  // Convert a point/direction from a joint's local space (or root) to world.
  function toWorld(arr, space, isDir) {
    tmpV.set(arr[0], arr[1], arr[2]);
    const obj = space ? J[space] : tags.root;
    if (isDir) return tmpV.transformDirection(obj.matrixWorld).clone();
    return obj.localToWorld(tmpV.clone());
  }

  function solveIK(limb, spec) {
    const L = IK_LIMBS[limb];
    const A = J[L.a], B = J[L.b], C = J[L.c], END = J[L.end];
    const target = toWorld(spec.t, spec.space, false);
    const poleDir = toWorld(spec.pole || [0, 0, 1], spec.space, true).normalize();
    const S = new THREE.Vector3().setFromMatrixPosition(A.matrixWorld);
    const a = B.position.length();
    const endLocal = L.end === L.c ? new THREE.Vector3() : END.position.clone();
    const b = C.position.length() + endLocal.length();
    const d0 = target.clone().sub(S);
    let d = d0.length();
    const dir = d0.clone().normalize();
    d = Math.min(Math.max(d, Math.abs(a - b) + 1e-3), a + b - 1e-4);
    const cosA = (a * a + d * d - b * b) / (2 * a * d);
    const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    const p = poleDir.clone().sub(dir.clone().multiplyScalar(poleDir.dot(dir)));
    if (p.lengthSq() < 1e-6) p.set(0, 0, 1);
    p.normalize();
    const E = S.clone().add(dir.clone().multiplyScalar(a * cosA)).add(p.clone().multiplyScalar(a * sinA));
    const upperDir = E.clone().sub(S).normalize();
    const T2 = S.clone().add(dir.clone().multiplyScalar(d));
    const fore = T2.clone().sub(E).normalize();
    // local basis for the upper bone: -Y along bone; +Z = direction the lower bone bends toward (arms), -Z for legs
    const yAxis = upperDir.clone().negate();
    let zAxis = fore.clone().sub(upperDir.clone().multiplyScalar(fore.dot(upperDir)));
    if (zAxis.lengthSq() < 1e-6) zAxis = p.clone().negate();
    zAxis.normalize();
    if (L.bend < 0) zAxis.negate();
    const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis).normalize();
    zAxis.crossVectors(xAxis, yAxis).normalize();
    tmpM.makeBasis(xAxis, yAxis, zAxis);
    const worldQ = new THREE.Quaternion().setFromRotationMatrix(tmpM);
    const parentQ = A.parent.getWorldQuaternion(new THREE.Quaternion());
    A.quaternion.copy(parentQ.invert().multiply(worldQ));
    // compensate for the joint offset of the end effector (hand grip is slightly forward)
    const cosC = (a * a + b * b - d * d) / (2 * a * b);
    const bendAngle = Math.PI - Math.acos(Math.min(1, Math.max(-1, cosC)));
    B.rotation.set(-bendAngle * L.bend, 0, 0);
    A.updateMatrixWorld(true);
    if (spec.rot) {
      // world-space orientation for the end joint (e.g. feet flat on the floor)
      const want = new THREE.Quaternion().setFromEuler(new THREE.Euler(spec.rot[0], spec.rot[1], spec.rot[2]));
      const pq = C.parent.getWorldQuaternion(new THREE.Quaternion());
      C.quaternion.copy(pq.invert().multiply(want));
    } else if (L.bend < 0) {
      const want = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, J.hips.rotation.y, 0));
      const pq = C.parent.getWorldQuaternion(new THREE.Quaternion());
      C.quaternion.copy(pq.invert().multiply(want));
    }
    C.updateMatrixWorld(true);
  }

  function applyPose(p) {
    const hp = p.hipsPos || BASE.hipsPos;
    J.hips.position.set(hp[0], hp[1], hp[2]);
    const hr = p.hipsRot || [0, 0, 0];
    J.hips.rotation.set(hr[0], hr[1], hr[2], 'YXZ');
    for (const n of FK_JOINTS) setFK(n, p[n]);
    tags.root.updateMatrixWorld(true);
    for (const limb of ['lFoot', 'rFoot', 'lHand', 'rHand']) {
      const spec = p[limb + 'IK'];
      if (spec && !p[limb + 'FK']) solveIK(limb, spec);
    }
    tags.root.updateMatrixWorld(true);
  }

  // ---------- props ----------
  const hidden = () => {
    for (const v of Object.values(props)) (Array.isArray(v) ? v : [v]).forEach((o) => (o.visible = false));
  };

  function handPos(side) {
    return new THREE.Vector3().setFromMatrixPosition(J[side + 'Hand'].matrixWorld);
  }

  function updateProps(clip, phase) {
    hidden();
    const P = clip.props || {};
    const lh = handPos('l'), rh = handPos('r');
    const mid = lh.clone().add(rh).multiplyScalar(0.5);
    if (P.barbell) {
      const b = props.barbell;
      b.visible = true;
      b.position.copy(mid);
      if (P.barbell.offset) b.position.add(new THREE.Vector3(...P.barbell.offset));
      const ax = lh.clone().sub(rh).normalize();
      if (ax.lengthSq() > 0.1) b.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), ax);
    }
    if (P.dumbbells) {
      const [dl, dr] = props.dumbbells;
      const rot = P.dumbbells.rot || [0, 0, 0];
      for (const [d, side] of [[dl, 'l'], [dr, 'r']]) {
        d.visible = true;
        const w = J[side + 'Hand'];
        w.getWorldPosition(d.position);
        w.getWorldQuaternion(d.quaternion);
        d.quaternion.multiply(tmpQ.setFromEuler(new THREE.Euler(rot[0], side === 'l' ? rot[1] : -rot[1], side === 'l' ? rot[2] : -rot[2])));
      }
    }
    if (P.dumbbell) {
      // single dumbbell held in both hands, vertical
      const d = props.dumbbells[0];
      d.visible = true;
      d.position.copy(mid);
      d.position.y += P.dumbbell.dy || 0;
      const ax = P.dumbbell.axis ? new THREE.Vector3(...P.dumbbell.axis) : new THREE.Vector3(0, 1, 0);
      d.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), ax.normalize());
    }
    if (P.kettlebell) {
      const k = props.kettlebell;
      k.visible = true;
      k.position.copy(mid);
      const ax = lh.clone().sub(rh);
      ax.y = 0;
      // hang the bell away from the shoulders
      const sh = new THREE.Vector3().setFromMatrixPosition(J.chest.matrixWorld);
      const away = mid.clone().sub(sh).normalize();
      k.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), away);
    }
    if (P.medball) {
      props.medball.visible = true;
      props.medball.position.copy(mid);
      if (P.medball.ground && phase !== undefined) props.medball.position.y = Math.max(0.13, props.medball.position.y);
      const sh = new THREE.Vector3().setFromMatrixPosition(J.chest.matrixWorld);
      const out = mid.clone().sub(sh).setY(0).normalize().multiplyScalar(0.06);
      props.medball.position.add(out);
    }
    if (P.abwheel) {
      props.abwheel.visible = true;
      props.abwheel.position.copy(mid);
      props.abwheel.position.y = 0.09;
    }
    for (const k of ['bench', 'box', 'pullbar', 'dipbars', 'mat', 'inclineBench', 'pulldown', 'rowStation', 'lowbar', 'wall', 'legPress', 'extSeat']) {
      if (P[k] && props[k]) {
        const o = props[k];
        o.visible = true;
        const s = P[k];
        o.position.set(...(s.pos || [0, 0, 0]));
        o.rotation.set(0, s.rotY || 0, 0);
      }
    }
    if (P.cable) {
      const anchor = new THREE.Vector3(...P.cable.anchor);
      props.cableTower.visible = true;
      props.cableTower.position.set(anchor.x, 0, anchor.z + 0.08);
      props.cableTower.children[1].position.y = anchor.y;
      const line = props.cableLine;
      line.visible = true;
      line.userData.a = anchor.clone();
      line.userData.b = mid.clone();
      props.cableHandle.visible = true;
      props.cableHandle.position.copy(mid);
    }
    if (P.latbar) {
      const b = props.latbar;
      b.visible = true;
      b.position.copy(mid);
      const ax = lh.clone().sub(rh).normalize();
      if (ax.lengthSq() > 0.1) b.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), ax);
    }
    // Two-cable setups (cable fly): each hand gets its own line from P.cables.l / P.cables.r
    if (P.cables) {
      const sets = [
        [P.cables.l, lh, props.cableTower, props.cableLine, props.cableHandle],
        [P.cables.r, rh, props.cableTower2, props.cableLine2, props.cableHandle2],
      ];
      for (const [anc, hand, tower, line, h] of sets) {
        const a = new THREE.Vector3(...anc);
        tower.visible = true;
        tower.position.set(a.x + Math.sign(a.x) * 0.08, 0, a.z);
        tower.children[1].position.y = a.y;
        line.visible = true;
        line.userData.a = a;
        line.userData.b = hand.clone();
        h.visible = true;
        h.position.copy(hand);
      }
    }
    // A cable line to a fixed pulley, without the stand-alone tower (stations draw their own frame)
    if (P.pulley) {
      const line = props.cableLine;
      line.visible = true;
      line.userData.a = new THREE.Vector3(...P.pulley);
      line.userData.b = mid.clone();
      if (!P.latbar) {
        props.cableHandle.visible = true;
        props.cableHandle.position.copy(mid);
      }
    }
    if (P.footPlate || P.legRoller) {
      const la = new THREE.Vector3().setFromMatrixPosition(J.lAnk.matrixWorld);
      const ra = new THREE.Vector3().setFromMatrixPosition(J.rAnk.matrixWorld);
      const am = la.add(ra).multiplyScalar(0.5);
      if (P.footPlate) {
        const fpl = props.footPlate;
        fpl.visible = true;
        fpl.position.copy(am).add(new THREE.Vector3(...(P.footPlate.offset || [0, 0, 0])));
        fpl.rotation.set(P.footPlate.rotX || 0, 0, 0);
      }
      if (P.legRoller) {
        const r = props.legRoller;
        r.visible = true;
        r.position.copy(am).add(new THREE.Vector3(...(P.legRoller.offset || [0, 0, 0])));
        r.rotation.set(0, 0, Math.PI / 2);
      }
    }
    if (P.jumprope) {
      const ang = phase * Math.PI * 2;
      const r = 1.0;
      const top = new THREE.Vector3(0, 0.95 + Math.cos(ang) * r, Math.sin(ang) * 0.55);
      top.y = Math.max(0.01, top.y);
      const curve = new THREE.CatmullRomCurve3([lh, lh.clone().lerp(top, 0.6).setX(0.35), top, rh.clone().lerp(top, 0.6).setX(-0.35), rh]);
      props.jumprope.userData.pts = curve.getPoints(30);
      props.jumprope.visible = true;
    }
  }

  // ---------- camera framing ----------
  const CAMS = {
    hero: { pos: [0.15, 1.25, 4.0], target: [-0.55, 1.0, 0], fov: 31 },
    dock: { pos: [0.35, 1.5, 2.1], target: [0, 1.38, 0], fov: 28 },
    demo: { pos: [1.9, 1.35, 3.6], target: [0, 0.85, 0], fov: 34 },
  };
  let camT = { pos: new THREE.Vector3(...CAMS.hero.pos), target: new THREE.Vector3(...CAMS.hero.target), fov: 30 };
  let camGoal = { pos: camT.pos.clone(), target: camT.target.clone(), fov: 30 };

  function setCamGoal(c, snap) {
    camGoal = { pos: new THREE.Vector3(...c.pos), target: new THREE.Vector3(...c.target), fov: c.fov || 34 };
    if (snap) camT = { pos: camGoal.pos.clone(), target: camGoal.target.clone(), fov: camGoal.fov };
  }

  // ---------- face ----------
  const face = { blink: 1, mouth: 'smirk', brows: [0, 0], eye: 'hazel' };
  function updateFace(dt, clip) {
    st.blinkT -= dt;
    let eyeScale = 1;
    if (st.blinkT < 0.12) eyeScale = Math.abs(st.blinkT - 0.06) / 0.06;
    if (st.blinkT <= 0) st.blinkT = 2 + Math.random() * 3.5;
    face.blink = Math.max(0.08, eyeScale);
    let mouth = clip.face || st.mouth;
    if (st.talkT > 0) {
      st.talkT -= dt;
      mouth = Math.floor(st.talkT * 9) % 2 ? 'grin' : 'smile';
    }
    face.mouth = mouth;
    face.brows = clip.brows || [0, 0];
    face.eye = eyeColor;
  }

  function updateSparks(dt) {
    for (const u of sparks) {
      u.y += u.sp * dt;
      if (u.y > 2.1) u.y = 0;
      u.a += dt * 0.8;
      u.pos.set(Math.cos(u.a) * u.r + J.hips.position.x, u.y, Math.sin(u.a) * u.r * 0.6 - 0.1);
      u.alpha = (1 - u.y / 2.1) * 0.9;
    }
  }

  function paint() {
    const { w, h, dpr } = size;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawer.draw(ctx, { w, h, gym: st.mode !== 'dock', face, aura: st.aura, sparks, time: performance.now() });
  }

  // ---------- main loop ----------
  const clock = new THREE.Clock();
  function currentClip() {
    return st.reaction ? st.reaction.clip : st.clip;
  }

  function frame() {
    if (!st.running) return;
    requestAnimationFrame(frame);
    if (document.hidden || st.paused) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    let clip, t;
    if (st.frozen) {
      clip = st.frozen.clip;
      t = st.frozen.t * clip.dur;
    } else {
      st.clipTime += dt;
      if (st.reaction) {
        st.reaction.time += dt;
        if (st.reaction.time >= st.reaction.clip.dur * (st.reaction.clip.repeat || 1)) {
          st.reaction = null;
          beginFade();
        }
      }
      clip = currentClip();
      t = st.reaction ? st.reaction.time : st.clipTime;
    }
    let pose = sampleClip(clip, t);
    if (clip.breathe) {
      const b = Math.sin(performance.now() / 1000 * 1.6);
      pose = { ...pose, chest: addArr(pose.chest, [b * -0.015, 0, 0]), head: addArr(pose.head, [b * 0.01, Math.sin(performance.now() / 2300) * 0.12, 0]) };
    }
    if (st.fadeT < 1 && st.fadeFrom) {
      st.fadeT = Math.min(1, st.fadeT + dt / 0.3);
      pose = lerpPose(st.fadeFrom, pose, smooth(st.fadeT));
    }
    st.lastPose = pose;
    applyPose(pose);
    const phase = ((t % clip.dur) + clip.dur) % clip.dur / clip.dur;
    updateProps(clip, phase);
    updateFace(dt, clip);

    // aura
    const wantAura = clip.aura ? 1 : 0;
    st.aura += (wantAura - st.aura) * Math.min(1, dt * 4);
    updateSparks(dt);

    // camera
    const k = Math.min(1, dt * 3);
    camT.pos.lerp(camGoal.pos, k);
    camT.target.lerp(camGoal.target, k);
    camT.fov += (camGoal.fov - camT.fov) * k;
    camera.position.copy(camT.pos);
    camera.fov = camT.fov;
    camera.updateProjectionMatrix();
    camera.lookAt(camT.target);
    paint();
  }

  function addArr(a = [0, 0, 0], b) {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  }

  function beginFade() {
    if (st.lastPose) {
      st.fadeFrom = st.lastPose;
      st.fadeT = 0;
    }
  }

  function resize() {
    if (!st.host) return;
    const r = st.host.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    size.w = w; size.h = h; size.dpr = dpr;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (st.running && (st.paused || document.hidden)) paint();
  }
  const ro = new ResizeObserver(resize);

  canvas.addEventListener('click', () => st.tapHandlers.forEach((f) => f()));

  const api = {
    canvas,
    tags,
    mount(host, mode = 'hero') {
      if (st.host) ro.unobserve(st.host);
      st.host = host;
      host.appendChild(canvas);
      ro.observe(host);
      api.setMode(mode, true);
      resize();
      if (!st.running) {
        st.running = true;
        clock.getDelta();
        requestAnimationFrame(frame);
      }
    },
    unmount(host) {
      if (st.host === host) {
        ro.unobserve(host);
        if (canvas.parentNode === host) host.removeChild(canvas);
        st.host = null;
      }
    },
    setMode(mode, snap) {
      st.mode = mode;
      const c = mode === 'demo' && st.clip.cam ? st.clip.cam : CAMS[mode] || CAMS.hero;
      setCamGoal(c, snap);
    },
    playDemo(id) {
      const clip = CLIPS[id];
      if (!clip) return false;
      beginFade();
      st.fadeT = 1; // demos snap into position
      st.reaction = null;
      st.clip = clip;
      st.clipTime = 0;
      setCamGoal(clip.cam || CAMS.demo, true);
      return true;
    },
    stopDemo() {
      st.clip = IDLE;
      st.clipTime = 0;
      st.fadeT = 1;
    },
    react(kind) {
      const r = REACTIONS[kind] || REACTIONS.flex;
      if (st.clip !== IDLE) return;
      beginFade();
      st.reaction = { clip: r, time: 0 };
    },
    talk(seconds = 1.6) {
      st.talkT = seconds;
    },
    setEyeColor(c) {
      eyeColor = c === 'blue' ? 'blue' : 'hazel';
      face.eye = eyeColor;
    },
    onTap(fn) {
      st.tapHandlers.add(fn);
      return () => st.tapHandlers.delete(fn);
    },
    setPaused(p) {
      st.paused = p;
    },
    // test hook: freeze a clip at a normalized time
    freeze(id, t, camOverride) {
      const clip = CLIPS[id] || REACTIONS[id] || (id === 'idle' ? IDLE : null);
      if (!clip) return false;
      st.frozen = { clip, t };
      st.fadeT = 1;
      if (camOverride) setCamGoal(camOverride, true);
      else if (st.mode === 'demo' || clip.cam) setCamGoal(clip.cam || CAMS.demo, true);
      return true;
    },
    renderNow() {
      st.paused = false;
      const clip = st.frozen ? st.frozen.clip : currentClip();
      const pose = sampleClip(clip, st.frozen ? st.frozen.t * clip.dur : st.clipTime);
      applyPose(pose);
      updateProps(clip, st.frozen ? st.frozen.t : 0);
      updateFace(0, clip);
      st.aura = clip.aura ? 1 : 0;
      updateSparks(0);
      camera.position.copy(camGoal.pos);
      camera.fov = camGoal.fov;
      camera.updateProjectionMatrix();
      camera.lookAt(camGoal.target);
      camT = { pos: camGoal.pos.clone(), target: camGoal.target.clone(), fov: camGoal.fov };
      paint();
    },
  };
  return api;
}
