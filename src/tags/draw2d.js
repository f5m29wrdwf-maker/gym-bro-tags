// Flat 2D cartoon renderer for Gym Bro Tags.
// The skeleton is still posed in 3D (so every exercise clip works from any camera angle);
// this file projects the joints to the screen and draws a bold-outline cartoon on a 2D canvas.
import * as THREE from 'three';
import { EYE_COLORS } from './avatar.js';

export const COLORS = {
  skin: '#f1b98f',
  skinShade: '#d9976d',
  skinLine: 'rgba(120,60,30,0.45)',
  outline: '#1a120d',
  tank: '#1b1b1e',
  tankShade: '#111113',
  gold: '#e8b923',
  shorts: '#5d6470',
  shortsShade: '#4a5059',
  shoe: '#f4f1ea',
  shoeShade: '#d8d3c8',
  sole: '#e8b923',
  hair: '#5b3920',
  hairHi: '#86572f',
  brow: '#3d2514',
  stubble: 'rgba(110,72,45,0.30)',
  lips: '#c97f62',
  wall: '#26282e',
  wallHi: '#2e3138',
  sideWall: '#202227',
  floor: '#18191c',
  grid: '#24262b',
};

// ---------- small math helpers ----------
const V = () => new THREE.Vector3();
const tmp = V();

export function hull(pts) {
  if (pts.length < 3) return pts.slice();
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

// Closed path through points with rounded (quadratic) corners.
function smoothPath(pts, path = new Path2D()) {
  const n = pts.length;
  if (n < 3) return path;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  path.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const p = pts[i], m = mid(p, pts[(i + 1) % n]);
    path.quadraticCurveTo(p[0], p[1], m[0], m[1]);
  }
  path.closePath();
  return path;
}

function polyPath(pts, path = new Path2D()) {
  pts.forEach((p, i) => (i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])));
  path.closePath();
  return path;
}

// Profile sampled at t
function profileAt(prof, t) {
  for (let i = 0; i < prof.length - 1; i++) {
    const [t0, w0] = prof[i], [t1, w1] = prof[i + 1];
    if (t >= t0 && t <= t1) return w0 + (w1 - w0) * ((t - t0) / (t1 - t0 || 1));
  }
  return prof[prof.length - 1][1];
}

// A tapered limb segment between two screen points. prof = [[t, halfWidthMeters]...]
function limbPath(A, B, prof, kA, kB, t0 = 0, t1 = 1, scale = 1, path = new Path2D()) {
  const dx = B[0] - A[0], dy = B[1] - A[1];
  const len = Math.hypot(dx, dy) || 1e-6;
  const nx = -dy / len, ny = dx / len;
  const L = [], R = [];
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const t = t0 + (t1 - t0) * (i / steps);
    const k = kA + (kB - kA) * t;
    const w = profileAt(prof, t) * k * scale;
    const px = A[0] + dx * t, py = A[1] + dy * t;
    L.push([px + nx * w, py + ny * w]);
    R.push([px - nx * w, py - ny * w]);
  }
  const pts = L.concat(R.reverse());
  polyPath(pts, path);
  // rounded caps as separate shapes (so winding never punches holes)
  const capA = profileAt(prof, t0) * (kA + (kB - kA) * t0) * scale;
  const capB = profileAt(prof, t1) * (kA + (kB - kA) * t1) * scale;
  const pa = [A[0] + dx * t0, A[1] + dy * t0], pb = [A[0] + dx * t1, A[1] + dy * t1];
  return { path, a: circlePath(pa, capA), b: circlePath(pb, capB), nx, ny, len };
}

function circlePath(c, r, path = new Path2D()) {
  path.moveTo(c[0] + r, c[1]);
  path.arc(c[0], c[1], r, 0, Math.PI * 2);
  return path;
}

// Body-part width profiles (half widths, meters)
const PROF = {
  upperArm: [[0, 0.07], [0.18, 0.072], [0.45, 0.066], [0.62, 0.064], [0.85, 0.05], [1, 0.045]],
  forearm: [[0, 0.047], [0.22, 0.054], [0.6, 0.042], [1, 0.031]],
  thigh: [[0, 0.098], [0.3, 0.094], [0.62, 0.079], [0.86, 0.06], [1, 0.054]],
  shin: [[0, 0.05], [0.28, 0.06], [0.62, 0.043], [1, 0.033]],
  neck: [[0, 0.07], [1, 0.062]],
};

// ---------- the renderer ----------
export function createDrawer({ joints: J, props, camera }) {
  const view = { w: 1, h: 1 };
  const projV = V();
  const camDir = V();
  const camPos = V();

  // world -> [x, y, depth, k(px per meter)]
  function proj(v) {
    projV.copy(v).applyMatrix4(camera.matrixWorldInverse);
    const depth = Math.max(0.05, -projV.z);
    projV.applyMatrix4(camera.projectionMatrix);
    const x = (projV.x + 1) / 2 * view.w;
    const y = (1 - projV.y) / 2 * view.h;
    const k = view.h / (2 * Math.tan((camera.fov * Math.PI) / 360) * depth);
    return [x, y, depth, k];
  }
  const jp = (name) => proj(J[name].getWorldPosition(V()));
  const local = (name, x, y, z) => J[name].localToWorld(V().set(x, y, z));
  const P = (name, x, y, z) => proj(local(name, x, y, z));

  // Near-plane clipping for world polygons (background, shadow)
  function clipProject(worldPts) {
    const near = 0.06;
    const vs = worldPts.map((w) => V().copy(w).applyMatrix4(camera.matrixWorldInverse));
    const out = [];
    for (let i = 0; i < vs.length; i++) {
      const a = vs[i], b = vs[(i + 1) % vs.length];
      const ain = a.z < -near, bin = b.z < -near;
      if (ain) out.push(a);
      if (ain !== bin) {
        const f = (-near - a.z) / (b.z - a.z);
        out.push(V().lerpVectors(a, b, f));
      }
    }
    return out.map((v) => {
      const p = v.clone().applyMatrix4(camera.projectionMatrix);
      return [(p.x + 1) / 2 * view.w, (1 - p.y) / 2 * view.h];
    });
  }
  function worldPoly(ctx, pts, fill) {
    const sp = clipProject(pts.map((p) => V().set(...p)));
    if (sp.length < 3) return;
    ctx.fillStyle = fill;
    ctx.fill(polyPath(sp));
  }
  function worldLine(ctx, a, b) {
    const va = V().set(...a).applyMatrix4(camera.matrixWorldInverse);
    const vb = V().set(...b).applyMatrix4(camera.matrixWorldInverse);
    const near = 0.06;
    if (va.z >= -near && vb.z >= -near) return;
    if (va.z >= -near) va.lerpVectors(vb, va, (-near - vb.z) / (va.z - vb.z));
    if (vb.z >= -near) vb.lerpVectors(va, vb, (-near - va.z) / (vb.z - va.z));
    const pa = va.applyMatrix4(camera.projectionMatrix), pb = vb.applyMatrix4(camera.projectionMatrix);
    ctx.moveTo((pa.x + 1) / 2 * view.w, (1 - pa.y) / 2 * view.h);
    ctx.lineTo((pb.x + 1) / 2 * view.w, (1 - pb.y) / 2 * view.h);
  }

  // ---------- background ----------
  function drawGym(ctx) {
    ctx.fillStyle = COLORS.floor;
    ctx.fillRect(0, 0, view.w, view.h);
    // floor grid
    ctx.beginPath();
    for (let x = -6; x <= 6; x += 0.75) worldLine(ctx, [x, 0, -3], [x, 0, 4]);
    for (let z = -3; z <= 4; z += 0.75) worldLine(ctx, [-6, 0, z], [6, 0, z]);
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // walls
    worldPoly(ctx, [[-6, 0, -3], [-6, 0, 5], [-6, 6, 5], [-6, 6, -3]], COLORS.sideWall);
    worldPoly(ctx, [[6, 0, -3], [6, 6, -3], [6, 6, 5], [6, 0, 5]], COLORS.sideWall);
    worldPoly(ctx, [[-6, 0, -3], [6, 0, -3], [6, 6, -3], [-6, 6, -3]], COLORS.wall);
    worldPoly(ctx, [[-6, 0, -2.99], [6, 0, -2.99], [6, 0.12, -2.99], [-6, 0.12, -2.99]], '#121315');
    worldPoly(ctx, [[-6, 1.56, -2.98], [6, 1.56, -2.98], [6, 1.64, -2.98], [-6, 1.64, -2.98]], COLORS.gold);
    worldPoly(ctx, [[-5.99, 1.56, -3], [-5.99, 1.56, 5], [-5.99, 1.64, 5], [-5.99, 1.64, -3]], '#a8861c');
    // racks on back wall
    for (const x of [-2.6, -1.7, 1.7, 2.6]) worldPoly(ctx, [[x - 0.04, 0, -2.6], [x + 0.04, 0, -2.6], [x + 0.04, 2.4, -2.6], [x - 0.04, 2.4, -2.6]], '#34363d');
    for (const x of [-2.15, 2.15]) {
      worldPoly(ctx, [[x - 0.65, 1.43, -2.58], [x + 0.65, 1.43, -2.58], [x + 0.65, 1.47, -2.58], [x - 0.65, 1.47, -2.58]], '#4a4d55');
      for (const s of [-0.5, 0.5]) {
        const c = [x + s, 1.45, -2.56];
        const ring = [];
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          ring.push([c[0] + Math.cos(a) * 0.03, c[1] + Math.sin(a) * 0.22, c[2] + Math.sin(a) * 0.0]);
        }
        worldPoly(ctx, ring.map(([px, py], i) => [px + Math.cos((i / 16) * Math.PI * 2) * 0.0, py, c[2]]), '#2b2d33');
      }
    }
    // soft vignette so Tags pops
    const g = ctx.createRadialGradient(view.w * 0.5, view.h * 0.45, view.h * 0.1, view.w * 0.5, view.h * 0.5, view.h * 0.9);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, view.w, view.h);
  }

  function drawShadow(ctx) {
    const h = J.hips.getWorldPosition(V());
    const pts = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      pts.push([h.x + Math.cos(a) * 0.42, 0.002, h.z + Math.sin(a) * 0.3]);
    }
    worldPoly(ctx, pts, 'rgba(0,0,0,0.38)');
  }

  // ---------- props ----------
  const vertCache = new Map();
  function meshVerts(mesh) {
    let v = vertCache.get(mesh.geometry);
    if (!v) {
      const pos = mesh.geometry.attributes.position;
      v = [];
      const seen = new Set();
      for (let i = 0; i < pos.count; i++) {
        const key = `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        v.push(new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)));
      }
      vertCache.set(mesh.geometry, v);
    }
    return v;
  }
  const FURNITURE = new Set(['bench', 'inclineBench', 'box', 'pullbar', 'dipbars', 'mat', 'cableTower', 'cableTower2', 'pulldown', 'rowStation', 'lowbar', 'wall', 'legPress', 'extSeat']);

  function propItems(ow) {
    const items = [];
    for (const [name, v] of Object.entries(props)) {
      for (const o of Array.isArray(v) ? v : [v]) {
        if (!o.visible) continue;
        o.updateMatrixWorld(true);
        if (name === 'jumprope') {
          const pts = (o.userData.pts || []).map((p) => proj(p));
          if (pts.length < 2) continue;
          items.push({
            depth: pts.reduce((s, p) => s + p[2], 0) / pts.length,
            draw(ctx) {
              ctx.beginPath();
              pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.strokeStyle = COLORS.outline;
              ctx.lineWidth = ow * 2.6;
              ctx.stroke();
              ctx.strokeStyle = COLORS.gold;
              ctx.lineWidth = ow * 1.1;
              ctx.stroke();
            },
          });
          continue;
        }
        if (name === 'cableLine' || name === 'cableLine2') {
          const a = proj(o.userData.a), b = proj(o.userData.b);
          items.push({
            depth: (a[2] + b[2]) / 2 + 0.3,
            draw(ctx) {
              ctx.beginPath();
              ctx.moveTo(a[0], a[1]);
              ctx.lineTo(b[0], b[1]);
              ctx.strokeStyle = COLORS.outline;
              ctx.lineWidth = ow * 2;
              ctx.stroke();
              ctx.strokeStyle = '#c9ccd2';
              ctx.lineWidth = ow * 0.8;
              ctx.stroke();
            },
          });
          continue;
        }
        const furniture = FURNITURE.has(name);
        o.traverse((m) => {
          if (!m.isMesh || !m.visible) return;
          const verts = meshVerts(m);
          const pts = verts.map((vv) => proj(tmp.copy(vv).applyMatrix4(m.matrixWorld)));
          const h = hull(pts.map((p) => [p[0], p[1]]));
          if (h.length < 3) return;
          const depth = pts.reduce((s, p) => s + p[2], 0) / pts.length;
          const color = '#' + m.material.color.getHexString();
          const path = polyPath(h);
          items.push({
            depth: depth + (furniture ? (name === 'mat' || name === 'wall' ? 5 : 0.35) : -0.01),
            draw(ctx) {
              ctx.lineJoin = 'round';
              ctx.strokeStyle = COLORS.outline;
              ctx.lineWidth = ow * 2;
              ctx.stroke(path);
              ctx.fillStyle = color;
              ctx.fill(path);
            },
          });
        });
      }
    }
    return items;
  }

  // ---------- body groups ----------
  // Each group: pieces [{path, fill}] drawn as one outlined silhouette, then optional details.
  function drawGroup(ctx, g, ow) {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.fillStyle = COLORS.outline;
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = ow * 2;
    for (const p of g.pieces) {
      ctx.stroke(p.path);
      ctx.fill(p.path);
    }
    for (const p of g.pieces) {
      ctx.fillStyle = p.fill;
      ctx.fill(p.path);
    }
    if (g.details) g.details(ctx);
  }

  function ring(name, y, hw, hd, z = 0, n = 18) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      out.push(P(name, Math.cos(a) * hw, y, Math.sin(a) * hd + z));
    }
    return out;
  }

  // Which way a joint's local axis faces relative to the camera (+1 = toward camera)
  function facing(name, axis = [0, 0, 1]) {
    const d = V().set(...axis).transformDirection(J[name].matrixWorld);
    const toCam = camPos.clone().sub(J[name].getWorldPosition(V())).normalize();
    return d.dot(toCam);
  }

  function armItems(side, ow, far) {
    const skin = far ? COLORS.skinShade : COLORS.skin;
    const S = jp(side + 'Sho'), E = jp(side + 'Elb'), W = jp(side + 'Wri'), H = jp(side + 'Hand');
    const up = limbPath(S, E, PROF.upperArm, S[3], E[3]);
    const delt = circlePath(S, 0.08 * S[3]);
    const fore = limbPath(E, W, PROF.forearm, E[3], W[3]);
    const fist = circlePath(H, 0.046 * H[3]);
    const arm = {
      depth: (S[2] + E[2] + H[2]) / 3,
      hand: H[2],
      pieces: [delt, up.path, up.b, fore.path, fore.b, fist].map((path) => ({ path, fill: skin })),
      details(ctx) {
        // bicep / tricep split hint
        const len = up.len;
        if (len >= 0.12 * S[3]) {
        // which screen side the bicep (arm's forward face) is on
        const m0 = P(side + 'Elb', 0, 0.14, 0), m1 = P(side + 'Elb', 0, 0.14, 0.07);
        const side2d = ((m1[0] - m0[0]) * up.nx + (m1[1] - m0[1]) * up.ny) / (0.07 * m0[3]);
        ctx.strokeStyle = COLORS.skinLine;
        ctx.lineWidth = ow * 0.9;
        const dx = (E[0] - S[0]), dy = (E[1] - S[1]);
        const off = 0.03 * S[3] * Math.sign(side2d);
        if (Math.abs(side2d) > 0.35) {
          ctx.beginPath();
          ctx.moveTo(S[0] + dx * 0.4 + up.nx * off, S[1] + dy * 0.4 + up.ny * off);
          ctx.quadraticCurveTo(S[0] + dx * 0.6 + up.nx * off * 1.8, S[1] + dy * 0.6 + up.ny * off * 1.8, S[0] + dx * 0.8 + up.nx * off, S[1] + dy * 0.8 + up.ny * off);
          ctx.stroke();
        }
        // delt line
        ctx.beginPath();
        const r = 0.08 * S[3];
        const a = Math.atan2(dy, dx);
        ctx.arc(S[0], S[1], r * 0.98, a - 1.1, a + 1.1);
        ctx.stroke();
        }
        // knuckle line
        ctx.strokeStyle = COLORS.skinLine;
        ctx.lineWidth = ow * 0.9;
        const dx = H[0] - W[0], dy = H[1] - W[1];
        const a = Math.atan2(dy, dx);
        ctx.beginPath();
        ctx.arc(H[0], H[1], 0.03 * H[3], a - 0.9, a + 0.9);
        ctx.stroke();
      },
    };
    return [arm];
  }

  function legItems(side, ow, far) {
    const skin = far ? COLORS.skinShade : COLORS.skin;
    const shorts = far ? COLORS.shortsShade : COLORS.shorts;
    const Hp = jp(side + 'Hip'), K = jp(side + 'Knee'), A = jp(side + 'Ank');
    const thigh = limbPath(Hp, K, PROF.thigh, Hp[3], K[3]);
    const short = limbPath(Hp, K, PROF.thigh, Hp[3], K[3], 0, 0.5, 1.13);
    const shin = limbPath(K, A, PROF.shin, K[3], A[3]);
    // shoe from the ankle joint's orientation
    const heel = P(side + 'Ank', 0, -0.045, -0.055);
    const toe = P(side + 'Ank', 0, -0.06, 0.16);
    const shoeTop = P(side + 'Ank', 0, -0.005, 0.03);
    const shoeProf = [[0, 0.042], [0.5, 0.048], [1, 0.038]];
    const shoe = limbPath(heel, toe, shoeProf, heel[3], toe[3]);
    const shoeBlob = circlePath(shoeTop, 0.045 * shoeTop[3]);
    const leg = {
      depth: (Hp[2] + K[2] + A[2]) / 3,
      pieces: [
        ...[thigh.path, thigh.b, shin.path, shin.b].map((path) => ({ path, fill: skin })),
        { path: short.path, fill: shorts },
        { path: short.a, fill: shorts },
      ],
      details(ctx) {
        // shorts hem + quad teardrop
        const dx = K[0] - Hp[0], dy = K[1] - Hp[1];
        const t = 0.5, w = profileAt(PROF.thigh, t) * Hp[3] * 1.13;
        const cx = Hp[0] + dx * t, cy = Hp[1] + dy * t;
        ctx.strokeStyle = COLORS.outline;
        ctx.lineWidth = ow * 1.6;
        ctx.beginPath();
        ctx.moveTo(cx + thigh.nx * w, cy + thigh.ny * w);
        ctx.lineTo(cx - thigh.nx * w, cy - thigh.ny * w);
        ctx.stroke();
        ctx.strokeStyle = COLORS.gold;
        ctx.lineWidth = ow * 0.9;
        const s = side === 'l' ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(Hp[0] + dx * 0.08 + thigh.nx * w * 0.85 * s, Hp[1] + dy * 0.08 + thigh.ny * w * 0.85 * s);
        ctx.lineTo(Hp[0] + dx * 0.46 + thigh.nx * w * 0.85 * s, Hp[1] + dy * 0.46 + thigh.ny * w * 0.85 * s);
        ctx.stroke();
        if (thigh.len > 0.2 * Hp[3]) {
          ctx.strokeStyle = COLORS.skinLine;
          ctx.lineWidth = ow * 0.9;
          const off = 0.03 * K[3];
          ctx.beginPath();
          ctx.moveTo(Hp[0] + dx * 0.62 + thigh.nx * off, Hp[1] + dy * 0.62 + thigh.ny * off);
          ctx.quadraticCurveTo(Hp[0] + dx * 0.86 + thigh.nx * off * 1.6, Hp[1] + dy * 0.86 + thigh.ny * off * 1.6, Hp[0] + dx * 0.93, Hp[1] + dy * 0.93);
          ctx.stroke();
        }
        if (shin.len > 0.2 * K[3]) {
          ctx.strokeStyle = COLORS.skinLine;
          ctx.lineWidth = ow * 0.9;
          const dx = A[0] - K[0], dy = A[1] - K[1];
          const back = facing(side + 'Knee', [0, 0, 1]) > 0 ? -1 : 1;
          const off = 0.03 * K[3] * back;
          ctx.beginPath();
          ctx.moveTo(K[0] + dx * 0.15 + shin.nx * off, K[1] + dy * 0.15 + shin.ny * off);
          ctx.quadraticCurveTo(K[0] + dx * 0.32 + shin.nx * off * 1.7, K[1] + dy * 0.32 + shin.ny * off * 1.7, K[0] + dx * 0.5 + shin.nx * off * 0.6, K[1] + dy * 0.5 + shin.ny * off * 0.6);
          ctx.stroke();
        }
      },
    };
    const foot = {
      depth: (heel[2] + toe[2]) / 2 - 0.01,
      pieces: [{ path: shoeBlob, fill: far ? COLORS.shoeShade : COLORS.shoe }, { path: shoe.path, fill: far ? COLORS.shoeShade : COLORS.shoe }],
      details(ctx) {
        // sole stripe
        const solA = P(side + 'Ank', 0, -0.09, -0.05), solB = P(side + 'Ank', 0, -0.1, 0.17);
        ctx.strokeStyle = COLORS.sole;
        ctx.lineWidth = Math.max(1, 0.014 * solA[3]);
        ctx.beginPath();
        ctx.moveTo(solA[0], solA[1]);
        ctx.lineTo(solB[0], solB[1]);
        ctx.stroke();
      },
    };
    return [leg, foot];
  }

  function torsoItem(ow) {
    const pts2 = (arr) => arr.map((p) => [p[0], p[1]]);
    const shortsHull = hull(pts2([...ring('hips', 0.02, 0.17, 0.12), ...ring('hips', -0.09, 0.17, 0.12), ...ring('lHip', -0.1, 0.1, 0.1), ...ring('rHip', -0.1, 0.1, 0.1)]));
    const skinHull = hull(pts2([
      ...ring('chest', 0.19, 0.21, 0.1, -0.02),
      ...ring('chest', 0.25, 0.13, 0.08, -0.02),
      ...ring('neck', 0.02, 0.07, 0.06),
      ...ring('chest', 0.08, 0.2, 0.12),
    ]));
    const tankHull = hull(pts2([
      ...ring('hips', 0.04, 0.165, 0.115),
      ...ring('spine', 0.04, 0.16, 0.115),
      ...ring('spine', 0.15, 0.175, 0.12),
      ...ring('chest', 0.04, 0.205, 0.125),
      ...ring('chest', 0.13, 0.235, 0.135),
      ...ring('chest', 0.2, 0.17, 0.11),
    ]));
    const chestC = P('chest', 0, 0.1, 0);
    const front = facing('chest', [0, 0, 1]);
    return {
      depth: chestC[2],
      pieces: [
        { path: smoothPath(shortsHull), fill: COLORS.shorts },
        { path: smoothPath(skinHull), fill: COLORS.skin },
        { path: smoothPath(tankHull), fill: COLORS.tank },
      ],
      details(ctx) {
        // tank outline over skin
        ctx.strokeStyle = COLORS.outline;
        ctx.lineWidth = ow * 1.6;
        ctx.stroke(smoothPath(tankHull));
        // waistband
        const wb = hull(pts2([...ring('hips', 0.035, 0.172, 0.122), ...ring('hips', 0.0, 0.172, 0.122)]));
        ctx.fillStyle = '#2b2e33';
        ctx.fill(smoothPath(wb));
        ctx.stroke(smoothPath(wb));
        if (Math.abs(front) > 0.25) {
          const sgn = front > 0 ? 1 : -1;
          // neckline scoop (front) or back scoop
          const nl = [];
          for (let i = 0; i <= 10; i++) {
            const a = Math.PI * (i / 10);
            nl.push(P('chest', Math.cos(a) * 0.1, 0.215 - Math.sin(a) * 0.07, 0.1 * sgn));
          }
          ctx.fillStyle = COLORS.skin;
          ctx.beginPath();
          nl.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          nl.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
          ctx.strokeStyle = COLORS.gold;
          ctx.lineWidth = ow * 1.3;
          ctx.stroke();
          // TAGS on the chest
          const a = P('chest', -0.1, 0.06, 0.135 * sgn), b = P('chest', 0.1, 0.06, 0.135 * sgn);
          const c = P('chest', 0, 0.06, 0.135 * sgn);
          const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (len > 6) {
            ctx.save();
            ctx.translate(c[0], c[1]);
            ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]) * sgn);
            ctx.scale(sgn * Math.max(0.25, Math.abs(front)), 1);
            ctx.font = `900 ${Math.round(0.07 * c[3])}px system-ui, -apple-system, Arial Black, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = COLORS.gold;
            ctx.fillText('TAGS', 0, 0);
            ctx.restore();
          }
          if (sgn > 0) {
            // pec line under the shirt
            ctx.strokeStyle = 'rgba(255,255,255,0.10)';
            ctx.lineWidth = ow;
            for (const s of [-1, 1]) {
              const p0 = P('chest', 0.01 * s, -0.005, 0.135), p1 = P('chest', 0.11 * s, -0.03, 0.13), p2 = P('chest', 0.19 * s, 0.02, 0.11);
              ctx.beginPath();
              ctx.moveTo(p0[0], p0[1]);
              ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
              ctx.stroke();
            }
          }
        }
      },
    };
  }

  // ---------- head ----------
  function headItem(ow, face) {
    const C = P('head', 0, 0.125, 0.015);
    const top = P('head', 0, 0.25, 0.015);
    const R = 0.128 * C[3];
    const roll = Math.atan2(top[0] - C[0], -(top[1] - C[1]));
    // head forward direction in camera space
    const fw = V().set(0, 0, 1).transformDirection(J.head.matrixWorld);
    const upW = V().set(0, 1, 0).transformDirection(J.head.matrixWorld);
    const toCam = camPos.clone().sub(J.head.getWorldPosition(V())).normalize();
    // build a camera-facing frame rotated by roll
    const camRight = V().setFromMatrixColumn(camera.matrixWorld, 0);
    const camUp = V().setFromMatrixColumn(camera.matrixWorld, 1);
    // screen-aligned head frame: x' = rotated right, y' = rotated up
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const sx = camRight.clone().multiplyScalar(cr).add(camUp.clone().multiplyScalar(-sr));
    const sy = camRight.clone().multiplyScalar(sr).add(camUp.clone().multiplyScalar(cr));
    const fx = fw.dot(sx), fz = fw.dot(toCam), fy = fw.dot(sy);
    const yaw = Math.atan2(fx, fz);
    const pitch = Math.asin(Math.max(-1, Math.min(1, fy))) * (Math.abs(upW.dot(toCam)) > 0.9 ? 0.4 : 1);
    const neckA = jp('neck');
    const neckB = P('head', 0, 0.03, 0);
    const neck = limbPath(neckA, neckB, PROF.neck, neckA[3], neckB[3]);
    return {
      depth: C[2] - 0.05,
      draw(ctx) {
        drawGroup(ctx, { pieces: [neck.path, neck.a].map((path) => ({ path, fill: COLORS.skinShade })) }, ow);
        ctx.save();
        ctx.translate(C[0], C[1]);
        ctx.rotate(roll);
        ctx.scale(R, R);
        drawHead(ctx, { yaw, pitch, ow: ow / R, face });
        ctx.restore();
      },
    };
  }

  // Head drawn in unit space: x right, y down, skull radius ~1
  function drawHead(ctx, o) {
    const { yaw, pitch, ow } = o;
    const py = -pitch * 0.45; // features shift up when looking up
    const at = (th, r, y) => {
      const a = th + yaw;
      return { x: Math.sin(a) * r, y: y + py * Math.cos(th) * (y > -0.9 ? 1 : 0), z: Math.cos(a) };
    };
    const cranium = { cx: 0, cy: -0.18, r: 1.0 };
    // ---- skull silhouette (convex hull of cranium + jaw) ----
    const pts = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      pts.push([Math.cos(a) * cranium.r, cranium.cy + Math.sin(a) * cranium.r * 1.02]);
    }
    for (const th of [-1.3, -0.95, -0.35, 0.35, 0.95, 1.3]) {
      const ry = { 1.3: 0.42, 0.95: 0.82, 0.35: 1.13 }[Math.abs(th)];
      const rr = { 1.3: 0.92, 0.95: 0.86, 0.35: 0.62 }[Math.abs(th)];
      const p = at(th, rr, ry);
      pts.push([p.x, p.y]);
    }
    const chin = at(0, 0.62 + 0.25 * Math.abs(Math.sin(yaw)), 1.17);
    pts.push([chin.x, chin.y]);
    for (const [r, y] of [[0.99, 0.25], [0.97, 0.55], [0.9, 0.85]]) {
      const p = at(0, r, y);
      if (p.z > -0.2) pts.push([p.x, p.y]);
    }
    const skull = smoothPath(hull(pts));
    const away = Math.cos(yaw) < -0.15;

    // ---- ears ----
    const ear = (s) => {
      const p = at(s * Math.PI / 2, 0.97, 0.2);
      const w = 0.17 + 0.1 * Math.abs(Math.sin(yaw));
      const path = new Path2D();
      path.ellipse(p.x, p.y, Math.max(0.1, w * (0.6 + 0.4 * Math.abs(p.z))), 0.26, 0, 0, Math.PI * 2);
      return { p, path };
    };
    const ears = [ear(1), ear(-1)];
    const drawEar = (e) => {
      ctx.lineWidth = ow * 2;
      ctx.strokeStyle = COLORS.outline;
      ctx.stroke(e.path);
      ctx.fillStyle = COLORS.skin;
      ctx.fill(e.path);
      ctx.lineWidth = ow;
      ctx.strokeStyle = COLORS.skinLine;
      ctx.beginPath();
      ctx.arc(e.p.x, e.p.y + 0.02, 0.09, -1.2, 1.9);
      ctx.stroke();
    };
    for (const e of ears) if (e.p.z < 0.25) drawEar(e);

    // ---- skull ----
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = ow * 2;
    ctx.strokeStyle = COLORS.outline;
    ctx.stroke(skull);
    ctx.fillStyle = COLORS.skin;
    ctx.fill(skull);

    // ---- stubble (inside skull) ----
    ctx.save();
    ctx.clip(skull);
    if (!away) {
      const sb = [];
      for (let i = 0; i <= 40; i++) {
        const th = -Math.PI / 2 - 0.3 + (Math.PI + 0.6) * (i / 40);
        const ath = Math.abs(th);
        const y = ath > 1.15 ? 0.12 + (ath - 1.15) * 0.3 : ath > 0.5 ? 0.42 + (1.15 - ath) * 0.02 : 0.5 + (0.5 - ath) * 0.04;
        const p = at(th, 1.0, y);
        if (p.z > -0.1) sb.push([p.x, p.y]);
      }
      if (sb.length > 2) {
        sb.sort((a, b) => a[0] - b[0]);
        const poly = [[sb[0][0] - 0.05, 2], ...sb, [sb[sb.length - 1][0] + 0.05, 2]];
        ctx.fillStyle = COLORS.stubble;
        ctx.fill(polyPath(poly));
        // stubble speckles
        ctx.fillStyle = 'rgba(90,55,30,0.28)';
        for (let i = 0; i < 70; i++) {
          const th = ((i * 37) % 100) / 100 * 2.6 - 1.3;
          const yy = 0.55 + (((i * 53) % 100) / 100) * 0.6;
          const p = at(th, 0.9 - (yy - 0.55) * 0.5, yy);
          if (p.z < 0.15) continue;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 0.012, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // cheek shade on the turned-away side
      const sh = new Path2D();
      const s = Math.sign(Math.sin(yaw)) || 1;
      sh.ellipse(-s * 1.1, 0.25, 0.35 + 0.2 * Math.abs(Math.sin(yaw)), 1.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(200,120,80,0.18)';
      ctx.fill(sh);
    }
    ctx.restore();

    // ---- hair ----
    const hairline = (th) => {
      const sa = (((th + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; // signed, 0 = front, <0 = his right
      const a = Math.abs(sa);
      let y;
      if (a < 0.75) y = -0.6 + a * 0.06;
      else if (a < 1.3) y = -0.555 + (a - 0.75) * 0.6;
      else if (a < 1.75) y = -0.225 + (a - 1.3) * 0.2;
      else y = -0.135 + Math.min(1, (a - 1.75) / 0.45) * 0.55;
      if (a < 1.2) {
        // the swoop: fringe dips over the forehead on his right, scalloped locks
        y += 0.3 * Math.exp(-(((sa + 0.45) / 0.2) ** 2)) + 0.08 * Math.exp(-(((sa - 0.05) / 0.12) ** 2));
        y += 0.06 * Math.abs(Math.sin(sa * 7.5 + 0.6)) * (1 - a / 1.2);
      }
      return y;
    };
    const hl = [];
    for (let i = 0; i < 72; i++) {
      const th = (i / 72) * Math.PI * 2 - Math.PI;
      const y = hairline(th);
      const rr = Math.sqrt(Math.max(0, 1 - ((y - cranium.cy) / 1.02) ** 2)) * 1.0;
      const p = at(th, rr * 1.04, y);
      if (p.z >= 0) hl.push([p.x, p.y]);
    }
    hl.sort((a, b) => a[0] - b[0]);
    const hairPts = [...hl];
    // volume arc over the top (right to left)
    const left = hl[0], right = hl[hl.length - 1];
    const a0 = Math.atan2(right[1] - cranium.cy, right[0]);
    const a1 = Math.atan2(left[1] - cranium.cy, left[0]);
    let start = a0, end = a1;
    while (end > start) end -= Math.PI * 2;
    const N = 26;
    const swoopSide = -Math.sign(Math.cos(yaw) || 1); // pile volume toward his right
    for (let i = 0; i <= N; i++) {
      const a = start + (end - start) * (i / N);
      const topness = Math.max(0, -Math.sin(a)); // 1 at top
      const tilt = 1 + 0.06 * Math.cos(a) * swoopSide * Math.sign(Math.cos(yaw) + 1e-6);
      const r = (1.06 + 0.14 * topness ** 1.5) * tilt;
      hairPts.push([Math.cos(a) * r, cranium.cy + Math.sin(a) * r * 1.02 - 0.06 * topness]);
    }
    const hairPath = new Path2D();
    hairPts.forEach((p, i) => (i ? hairPath.lineTo(p[0], p[1]) : hairPath.moveTo(p[0], p[1])));
    hairPath.closePath();
    ctx.lineWidth = ow * 2;
    ctx.strokeStyle = COLORS.outline;
    ctx.stroke(hairPath);
    ctx.fillStyle = COLORS.hair;
    ctx.fill(hairPath);
    // short faded sides
    ctx.save();
    ctx.clip(skull);
    for (const s of [-1, 1]) {
      const p = at(s * 1.45, 1.0, -0.05);
      if (p.z < -0.2) continue;
      const g = new Path2D();
      g.ellipse(p.x, p.y, 0.22, 0.32, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(91,57,32,0.45)';
      ctx.fill(g);
    }
    ctx.restore();

    // swoop: a lock falling over the forehead to his right
    if (!away) {
      // highlight strokes
      ctx.strokeStyle = COLORS.hairHi;
      ctx.lineWidth = ow * 1.3;
      for (const [a, b, c] of [
        [[0.55, -1.12], [-0.05, -1.08], [-0.42, -0.62]],
        [[0.85, -0.9], [0.3, -0.95], [-0.1, -0.7]],
        [[0.2, -1.22], [-0.35, -1.08], [-0.7, -0.62]],
        [[-0.75, -1.0], [-0.95, -0.85], [-1.05, -0.45]],
      ]) {
        const pa = at(a[0], 0.92, a[1]), pb = at(b[0], 0.95, b[1]), pc = at(c[0], 0.95, c[1]);
        if (pa.z < 0 && pc.z < 0) continue;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.quadraticCurveTo(pb.x, pb.y, pc.x, pc.y);
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = COLORS.hairHi;
      ctx.lineWidth = ow * 1.3;
      ctx.beginPath();
      ctx.moveTo(-0.5, -0.9);
      ctx.quadraticCurveTo(0, -1.15, 0.5, -0.9);
      ctx.stroke();
    }

    for (const e of ears) if (e.p.z >= 0.25) drawEar(e);
    if (away) return;

    // ---- face features ----
    const f = o.face;
    // eyes
    const iris = EYE_COLORS[f.eye] || EYE_COLORS.hazel;
    for (const s of [-1, 1]) {
      const e = at(s * 0.36, 0.97, 0.06);
      if (e.z < 0.12) continue;
      const fz = Math.min(1, e.z * 1.1);
      const w = 0.16 * fz, h = 0.1 * f.blink;
      ctx.save();
      ctx.translate(e.x, e.y);
      // eye white (almond)
      const eye = new Path2D();
      eye.moveTo(-w, 0);
      eye.quadraticCurveTo(0, -h * 1.5, w, 0);
      eye.quadraticCurveTo(0, h * 1.1, -w, 0);
      eye.closePath();
      if (f.blink > 0.2) {
        ctx.fillStyle = '#fbf7f0';
        ctx.fill(eye);
        ctx.save();
        ctx.clip(eye);
        const ix = Math.sin(yaw) * 0.03 * fz;
        ctx.fillStyle = iris.ring;
        ctx.beginPath();
        ctx.ellipse(ix, 0, 0.085 * fz, 0.085, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = iris.iris;
        ctx.beginPath();
        ctx.ellipse(ix, 0, 0.065 * fz, 0.065, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#120c08';
        ctx.beginPath();
        ctx.ellipse(ix, 0, 0.032 * fz, 0.032, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(ix + 0.025, -0.03, 0.017, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // upper lid
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = ow * 1.8;
      ctx.beginPath();
      ctx.moveTo(-w * 1.08, 0.01);
      ctx.quadraticCurveTo(0, -h * 1.55, w * 1.08, 0.0);
      ctx.stroke();
      if (f.blink > 0.2) {
        ctx.lineWidth = ow * 0.8;
        ctx.strokeStyle = 'rgba(80,40,20,0.6)';
        ctx.beginPath();
        ctx.moveTo(-w * 0.8, h * 0.55);
        ctx.quadraticCurveTo(0, h * 1.05, w * 0.8, h * 0.4);
        ctx.stroke();
      }
      ctx.restore();
    }
    // brows: thick, a little furrowed (brows[0] = furrow, brows[1] = raise)
    const furrow = 0.18 + (f.brows?.[0] || 0) * 1.2;
    const raise = (f.brows?.[1] || 0) * 9;
    for (const s of [-1, 1]) {
      const a = at(s * 0.14, 1.0, -0.12 - raise + furrow * 0.12);
      const m = at(s * 0.36, 1.0, -0.2 - raise);
      const b = at(s * 0.58, 0.98, -0.14 - raise - furrow * 0.04);
      if (m.z < 0.1) continue;
      ctx.strokeStyle = COLORS.brow;
      ctx.lineCap = 'round';
      ctx.lineWidth = 0.085;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(m.x, m.y - 0.03, b.x, b.y);
      ctx.stroke();
    }
    // nose
    const n1 = at(0, 1.0, 0.12), n2 = at(0, 1.12, 0.36), n3 = at(-0.1 * Math.sign(Math.sin(yaw) || 1), 1.0, 0.4);
    ctx.strokeStyle = COLORS.skinLine;
    ctx.lineWidth = ow * 1.3;
    ctx.beginPath();
    if (Math.abs(Math.sin(yaw)) > 0.55) {
      // profile nose bump
      const tip = at(0, 1.12, 0.38);
      ctx.fillStyle = COLORS.skin;
      const np = new Path2D();
      np.moveTo(n1.x, n1.y - 0.05);
      np.lineTo(tip.x, tip.y);
      np.quadraticCurveTo(tip.x - 0.02 * Math.sign(Math.sin(yaw)), tip.y + 0.08, n3.x, n3.y + 0.02);
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = ow * 1.6;
      ctx.fill(np);
      ctx.stroke(np);
    } else {
      ctx.moveTo(n1.x + 0.03 * Math.sign(Math.sin(yaw) || 1), n1.y);
      ctx.quadraticCurveTo(n2.x + 0.07 * Math.sin(yaw), n2.y, n2.x, n2.y + 0.03);
      ctx.stroke();
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = ow * 1.4;
      ctx.beginPath();
      ctx.moveTo(n2.x - 0.11, n2.y + 0.02);
      ctx.quadraticCurveTo(n2.x, n2.y + 0.1, n2.x + 0.11, n2.y + 0.02);
      ctx.stroke();
    }
    // mouth
    const mz = Math.cos(yaw);
    const mw = 0.27 * Math.max(0.35, mz);
    const mc = at(0, 0.93, 0.68);
    if (mc.z > 0) {
      ctx.save();
      ctx.translate(mc.x, mc.y);
      ctx.lineCap = 'round';
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = ow * 1.8;
      const m = f.mouth;
      if (m === 'grin' || m === 'open') {
        const mp = new Path2D();
        mp.moveTo(-mw, -0.04);
        mp.quadraticCurveTo(0, 0.02, mw, -0.04);
        mp.quadraticCurveTo(0, m === 'open' ? 0.34 : 0.3, -mw, -0.04);
        mp.closePath();
        ctx.fillStyle = '#5a1f17';
        ctx.fill(mp);
        ctx.save();
        ctx.clip(mp);
        ctx.fillStyle = '#fff';
        ctx.fillRect(-mw, -0.1, mw * 2, 0.11);
        ctx.restore();
        ctx.stroke(mp);
      } else if (m === 'smile') {
        ctx.beginPath();
        ctx.moveTo(-mw, -0.03);
        ctx.quadraticCurveTo(0, 0.13, mw, -0.03);
        ctx.stroke();
      } else if (m === 'frown') {
        ctx.beginPath();
        ctx.moveTo(-mw * 0.85, 0.06);
        ctx.quadraticCurveTo(0, -0.06, mw * 0.85, 0.06);
        ctx.stroke();
      } else if (m === 'neutral') {
        ctx.beginPath();
        ctx.moveTo(-mw * 0.8, 0.01);
        ctx.quadraticCurveTo(0, 0.03, mw * 0.8, -0.01);
        ctx.stroke();
      } else {
        // smirk: one side up
        ctx.beginPath();
        ctx.moveTo(-mw * 0.85, 0.02);
        ctx.quadraticCurveTo(mw * 0.2, 0.08, mw, -0.07);
        ctx.stroke();
        ctx.lineWidth = ow;
        ctx.beginPath();
        ctx.moveTo(mw * 0.92, -0.12);
        ctx.lineTo(mw * 1.05, -0.03);
        ctx.stroke();
      }
      // chin dimple line
      ctx.strokeStyle = COLORS.skinLine;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.moveTo(-0.08, 0.3);
      ctx.quadraticCurveTo(0, 0.25, 0.08, 0.3);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ---------- aura ----------
  function drawAura(ctx, amount, sparks, t) {
    if (amount < 0.01) return;
    const c = proj(J.chest.getWorldPosition(V()));
    const r = 1.1 * c[3];
    const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], r);
    const a = amount * (0.55 + Math.sin(t / 180) * 0.1);
    g.addColorStop(0, `rgba(255,214,90,${0.6 * a})`);
    g.addColorStop(0.4, `rgba(232,185,35,${0.28 * a})`);
    g.addColorStop(1, 'rgba(232,185,35,0)');
    ctx.fillStyle = g;
    ctx.fillRect(c[0] - r, c[1] - r, r * 2, r * 2);
    for (const s of sparks) {
      const p = proj(s.pos);
      ctx.fillStyle = `rgba(255,220,110,${amount * s.alpha})`;
      ctx.beginPath();
      ctx.arc(p[0], p[1], 0.018 * p[3], 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---------- main draw ----------
  function draw(ctx, opts) {
    const { w, h, gym, face, aura, sparks, time } = opts;
    view.w = w;
    view.h = h;
    camera.updateMatrixWorld();
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    camPos.setFromMatrixPosition(camera.matrixWorld);
    camera.getWorldDirection(camDir);
    ctx.clearRect(0, 0, w, h);
    if (gym) drawGym(ctx);
    drawShadow(ctx);
    drawAura(ctx, aura, sparks, time);

    const kc = proj(J.chest.getWorldPosition(V()))[3];
    const ow = Math.max(1.1, Math.min(3.2, 0.0085 * kc));
    const torso = torsoItem(ow);
    const items = [];
    items.push({ depth: torso.depth, draw: (c) => drawGroup(c, torso, ow) });
    const lSho = jp('lSho')[2], rSho = jp('rSho')[2];
    const lHip = jp('lHip')[2], rHip = jp('rHip')[2];
    for (const side of ['l', 'r']) {
      const farArm = side === 'l' ? lSho > rSho + 0.04 : rSho > lSho + 0.04;
      for (const g of armItems(side, ow, farArm)) {
        const behind = g.depth > torso.depth + 0.07;
        items.push({ depth: behind ? g.depth + 0.2 : Math.min(g.depth, torso.depth - 0.001) - (side === 'l' ? 0.0001 : 0), hand: g.hand, draw: (c) => drawGroup(c, g, ow) });
      }
      const farLeg = side === 'l' ? lHip > rHip + 0.04 : rHip > lHip + 0.04;
      for (const g of legItems(side, ow, farLeg)) {
        const front = g.depth < torso.depth - 0.14;
        items.push({ depth: front ? g.depth : torso.depth + 0.15 + (g.depth - torso.depth) * 0.01 + (farLeg ? 0.01 : 0), draw: (c) => drawGroup(c, g, ow) });
      }
    }
    const head = headItem(ow, face);
    items.push({ depth: Math.min(head.depth, torso.depth - 0.0005), draw: head.draw, head: true });
    // arms that are in front of the torso vs. head: compare real depths
    // hands tucked behind the head (crunches) go behind it; everything else in front
    const headC = head.depth + 0.05;
    for (const it of items) if (it.hand !== undefined && it.depth < torso.depth && it.hand > headC + 0.02) it.depth = torso.depth - 0.0002;
    items.push(...propItems(ow));
    items.sort((a, b) => b.depth - a.depth);
    for (const it of items) it.draw(ctx);
  }

  return { draw, proj };
}
