import { PI, sin, cos, max, abs, mul, add, sub, cross, unit } from '../engine/math.js';
import {
  createPlacardTexture,
  createBaristaTexture,
  createLabelsTexture,
  createNoiseData,
  compressShadowToR8,
} from '../engine/textures.js';
import { geometry } from '../engine/geometry.js';

export function createBuilder(makeCanvas) {
  let seed = 19515;
  const rand = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const R = (a, b) => a + (b - a) * rand();
  const pick = a => a[Math.floor(rand() * a.length)];

  const groups = {};
  const barriers = [];
  const doorParts = [];
  const backDoorParts = [];
  const blanketParts = [];
  const outletSwitches = [];
  const zoneLights = [[], [], []];
  const zoneSwitches = [];
  const stairSteps = Array.from({ length: 18 }, () => []);
  const curtainParts = Array.from({ length: 8 }, () => []);
  const curtainBoxes = [];
  const dogParts = [];

  // Compact growable Float32Array (avoids huge boxed JS number arrays during scene build)
  function ensureBuf(key) {
    let b = groups[key];
    if (!b) {
      b = { buf: new Float32Array(2048 * 17), len: 0 };
      groups[key] = b;
    } else if (b.len + 17 > b.buf.length) {
      const next = new Float32Array(b.buf.length * 2);
      next.set(b.buf);
      b.buf = next;
    }
    return b;
  }

  const rec = {
    door: null,
    backDoor: null,
    blanket: false,
    outlet: false,
    zone: -1,
    zoneSw: -1,
    stair: -1,
    curtain: null,
    dog: null,
  };

  let origin = [0, 0, 0];
  let c = 1;
  let s = 0;

  const mapV = ([x, y, z]) => [x * c + z * s, y, z * c - x * s];
  const mapP = p => add(origin, mapV(p));

  function local(x, y, z, r, fn) {
    const saved = [origin, c, s];
    origin = mapP([x, y, z]);
    const C = c * cos(r) - s * sin(r);
    s = s * cos(r) + c * sin(r);
    c = C;
    fn();
    [origin, c, s] = saved;
  }

  // Ultra-compact 512x1024 shadow canvas (compressed to single-channel R8 after baking: ~0.67 MB vs ~25 MB original!)
  const shadow = makeCanvas(512, 1024);
  const ctx = shadow.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, 512, 1024);

  function shade(x, z, w, d, a, Y = 0, blur = 0.16) {
    const P = mapP([x, Y, z]);
    ctx.save();
    ctx.translate((P[0] + 13 + (P[1] > 2.85 ? 26 : 0)) * (512 / 52), (P[2] + 32) * 10.24);
    ctx.scale(512 / 52, 10.24);
    ctx.rotate(-Math.atan2(s, c));
    for (let j = 0; j < 6; j++) {
      const h = (j / 5 - 0.3) * blur;
      ctx.fillStyle = 'rgba(0,0,0,' + (a * (1 - j / 8) / 3.8) + ')';
      ctx.fillRect(-w / 2 - h, -d / 2 - h, max(0.005, w + 2 * h), max(0.005, d + 2 * h));
    }
    ctx.restore();
  }

  function obstacle(x, z, w, d, l = 0) {
    const p = mapP([x, 0, z]);
    const a = (w * abs(c) + d * abs(s)) / 2;
    const b = (d * abs(c) + w * abs(s)) / 2;
    barriers.push([p[0] - a, p[0] + a, p[2] - b, p[2] + b, p[1] > 2.8 ? 1 : l]);
  }

  const colors = {
    charcoal: 0x373739,
    ink: 0x18191a,
    black: 0x111112,
    chrome: 0xb5b6b6,
    brass: 0xd5a155,
    oak: 0xc08b58,
    stone: 0xbdb3a4,
    copper: 0xbc663b,
    cream: 0xffedce,
  };
  const { charcoal, ink, black, chrome, brass, oak, stone, cream } = colors;

  const dims = { X: 8.2, H: 6.8, L: 66.8, U: 3.24, A: 19.85, E: 25.25, T: 45.4, domDX: 3.68, domDZ: -2.45 };

  function emit(type, p, u, v, w, col, mat = 0, k = 1) {
    const key = (mat === 10 || mat === 11 || mat === 27 || mat === 28 || mat === 94 ? 'g' : mat === 13 ? 'h' : 'a') + type;
    const gb = ensureBuf(key);
    const off = gb.len;
    const g = gb.buf;
    const mp = mapP(p), mu = mapV(u), mv = mapV(v), mw = mapV(w);
    g[off] = mp[0]; g[off + 1] = mp[1]; g[off + 2] = mp[2];
    g[off + 3] = mu[0]; g[off + 4] = mu[1]; g[off + 5] = mu[2];
    g[off + 6] = mv[0]; g[off + 7] = mv[1]; g[off + 8] = mv[2];
    g[off + 9] = mw[0]; g[off + 10] = mw[1]; g[off + 11] = mw[2];
    g[off + 12] = ((col >> 16) & 255) / 255;
    g[off + 13] = ((col >> 8) & 255) / 255;
    g[off + 14] = (col & 255) / 255;
    g[off + 15] = mat;
    g[off + 16] = k;
    gb.len = off + 17;

    if (rec.door) doorParts.push({ key, off, hx: rec.door.hx, hz: rec.door.hz, dir: rec.door.dir, base: g.slice(off, off + 12) });
    if (rec.backDoor) backDoorParts.push({ key, off, hx: rec.backDoor.hx, hz: rec.backDoor.hz, dir: rec.backDoor.dir, base: g.slice(off, off + 12) });
    if (rec.blanket) blanketParts.push({ key, off, base: g.slice(off, off + 12) });
    if (rec.outlet) outletSwitches.push({ key, off, x: g[off], y: g[off + 1], z: g[off + 2], on: true });
    if (rec.zone >= 0 && (mat === 9 || mat === 13)) zoneLights[rec.zone].push({ key, off, isHalo: mat === 13, baseK: k });
    if (rec.zoneSw >= 0) zoneSwitches[rec.zoneSw] = { key, off, x: g[off], y: g[off + 1], z: g[off + 2], zone: rec.zoneSw };
    if (rec.stair >= 0) stairSteps[rec.stair].push({ key, off, isHalo: mat === 13, baseK: k });
    if (rec.curtain) curtainParts[rec.curtain.idx].push({ key, off, za: rec.curtain.za, base: g.slice(off, off + 12) });
    if (rec.dog) dogParts.push({ key, off, part: rec.dog, base: g.slice(off, off + 12) });
  }

  function B(x, y, z, w, h, d, col, mat = 0, r = 0, shape = 'box', k = 1) {
    emit(shape, [x, y, z], [w * cos(r), 0, -w * sin(r)], [0, h, 0], [d * sin(r), 0, d * cos(r)], col, mat, k);
  }
  const soft = (x, y, z, w, h, d, col, mat = 0, r = 0) => B(x, y, z, w, h, d, col, mat, r, 'soft');
  const ball = (x, y, z, w, h, d, col, mat = 0, kind = 'ball', r = 0) => B(x, y, z, w, h, d, col, mat, r, kind);
  const pipe = (x, y, z, r, h, col, mat = 0, k = 1, kind = 'drum') => B(x, y, z, 2 * r, h, 2 * r, col, mat, 0, kind, k);

  function span(a, b, w, d, col, mat = 0, shape = 'pipe', k = 1) {
    const v = sub(b, a);
    const q = unit(v);
    const u = unit(cross(q, abs(q[2]) < 0.98 ? [0, 0, 1] : [1, 0, 0]));
    const n = unit(cross(u, q));
    emit(shape, mul(add(a, b), 0.5), mul(u, w), v, mul(n, d), col, mat, k);
  }
  const rod = (a, b, r, C, m = 0, t = 1) => span(a, b, r * 2, r * 2, C, m, 'pipe', t);
  const beam = (a, b, w, d, C, m = 0) => span(a, b, w, d, C, m, 'box');
  const halo = (x, y, z, size, C, k = 1) => B(x, y, z, size, size, 1, C, 13, 0, 'halo', k);

  function spot(x, y, z, reach = 0.18, scale = 0.06) {
    pipe(x, y - reach / 2, z, scale, reach, black, 0, 1, 'pipe');
    pipe(x, y - reach - 0.004, z, scale * 0.83, 0.012, 0xfff5db, 9, 1, 'pipe');
    halo(x, y - reach - 0.03, z, scale * 9, 0xffe8c1, 0.33);
  }

  const placard = createPlacardTexture(makeCanvas);
  const baristaTex = createBaristaTexture(makeCanvas);
  const noise = createNoiseData(rand);
  const labels = createLabelsTexture(makeCanvas);

  const sign = (x, y, z, w, h, m, r = 0) => B(x, y, z, w, h, 0.006, 0xffffff, m, r);
  const part = (x, z, w, d, h = 3, col = charcoal, m = 1, base = 0) => {
    B(x, base + h / 2, z, w, h, d, col, m);
    obstacle(x, z, w, d);
    shade(x, z, w + 0.08, d + 0.08, 0.62, 0, 0.275);
  };

  function partition(x, z0, z1, h = 1.086, th = 0.14) {
    part(x, (z0 + z1) / 2, th, z1 - z0, h, 0x29292a);
    B(x, h + 0.015, (z0 + z1) / 2, th + 0.046, 0.033, z1 - z0 + 0.037, oak, 5);
    for (const z of [z0, z1]) B(x, h / 2, z, th + 0.015, h, 0.027, oak, 5);
    for (let z = z0 + 0.44; z < z1; z += 1.65) B(x - 0.075, 0.566, z, 0.018, 0.083, 0.096, 0xe7dac6);
  }

  function chair(x, z, r = 0, lounge = false) {
    local(x, 0, z, r, () => {
      const w = lounge ? 0.595 : 0.425, y = lounge ? 0.365 : 0.445, dy = lounge ? 0.125 : 0.068, w2 = w * 0.48;
      shade(0, 0, w + 0.08, 0.55, 0.51, 0, 0.34);
      shade(0.07, -0.01, w * 0.77, 0.48, 0.2, 0, 0.061);
      shade(0.03, 0.065, w, 0.52, 0.22, 0, 0.09);
      soft(0, y - dy * 0.5, 0, w, dy, w + 0.01, ink, 6);
      soft(0, y + 0.213, -w2, w, 0.317, 0.065, ink, 6);
      for (const i of [-1, 1]) {
        const q = w2 * i;
        rod([q, 0.018, -w2 + 0.011], [q, 0.018, w2 - 0.02], 0.011, chrome, 4);
        rod([q, 0.017, w2 - 0.02], [q, y - dy, w2 - 0.026], 0.011, chrome, 4);
        rod([q, 0.02, -w2 + 0.016], [q * 0.97, y + 0.29, -w2 - 0.044], 0.011, chrome, 4);
        rod([q, y - dy, w2 - 0.03], [q, y - dy, -w2 - 0.01], 0.011, chrome, 4);
        if (lounge) {
          rod([q, y + 0.15, -w2 - 0.03], [q, y + 0.15, w2 - 0.04], 0.011, chrome, 4);
          rod([q, y + 0.15, w2 - 0.04], [q, y - 0.1, w2 - 0.02], 0.011, chrome, 4);
        }
      }
      B(0, y + 0.285, -w2 - 0.045, w * 0.94, 0.019, 0.012, chrome, 4);
      obstacle(0, 0, w * 0.82, w * 0.75);
    });
  }

  function fallenChair(x, z, r = 0, side = false) {
    local(x, 0, z, r, () => {
      const w = 0.425, y = 0.445, dy = 0.068, w2 = w * 0.48, a = 1.501, ca = cos(a), sa = sin(a);
      const tv = side ? ([u, v, t]) => [-v, u, t] : ([u, v, t]) => [u, v * ca + t * sa, -v * sa + t * ca];
      const tp = side ? ([u, v, t]) => [-v + 0.35, u + 0.215, t] : ([u, v, t]) => [u, v * ca + t * sa + 0.208, -v * sa + t * ca + 0.28];
      const bx = (px, py, pz, sw, sh, sd, col, m = 0, sh2 = 'box') =>
        emit(sh2, tp([px, py, pz]), tv([sw, 0, 0]), tv([0, sh, 0]), tv([0, 0, sd]), col, m);
      shade(0, 0, side ? 0.85 : 0.56, side ? 0.55 : 0.82, 0.45, 0, 0.32);
      bx(0, y - dy * 0.5, 0, w, dy, w + 0.01, ink, 6, 'soft');
      bx(0, y + 0.213, -w2, w, 0.317, 0.065, ink, 6, 'soft');
      for (const i of [-1, 1]) {
        const q = w2 * i;
        rod(tp([q, 0.018, -w2 + 0.011]), tp([q, 0.018, w2 - 0.02]), 0.011, chrome, 4);
        rod(tp([q, 0.017, w2 - 0.02]), tp([q, y - dy, w2 - 0.026]), 0.011, chrome, 4);
        rod(tp([q, 0.02, -w2 + 0.016]), tp([q * 0.97, y + 0.29, -w2 - 0.044]), 0.011, chrome, 4);
        rod(tp([q, y - dy, w2 - 0.03]), tp([q, y - dy, -w2 - 0.01]), 0.011, chrome, 4);
      }
      bx(0, y + 0.285, -w2 - 0.045, w * 0.94, 0.019, 0.012, chrome, 4);
      obstacle(0, 0, side ? 0.75 : 0.48, side ? 0.48 : 0.75);
    });
  }

  function outlet(x, y, z, r, n = 1) {
    local(x, y, z, r, () => {
      const w = n > 1 ? 0.24 : 0.145;
      B(0, 0, 0.010, w, 0.060, 0.018, 0x151619, 4);
      for (let i = 0; i < n; i++) {
        const u = n > 1 ? (i - 0.5) * 0.088 - 0.022 : -0.022;
        B(u, 0, 0.020, 0.040, 0.036, 0.003, 0x26282d, 4);
        for (const q of [-1, 1]) B(u + q * 0.009, 0.007, 0.0225, 0.0045, 0.0095, 0.002, 0x040405);
        B(u, -0.008, 0.0225, 0.0045, 0.0095, 0.002, 0x040405);
      }
      const sx = n > 1 ? 0.088 : 0.044;
      B(sx, 0, 0.020, 0.024, 0.032, 0.004, 0x0e0f11, 4);
      rec.outlet = true;
      B(sx, 0, 0.0235, 0.016, 0.024, 0.006, 0xe83828, 9);
      rec.outlet = false;
    });
  }

  function cup(x, y, z) {
    const C = pick([0x512710, 0x291a16, 0xb87e1a, 0x727633]);
    ball(x + 0.018, y + 0.001, z + 0.007, 0.146, 0.005, 0.096, 0x807363);
    pipe(x, y + 0.078, z, 0.035, 0.155, C, 4, 1.25);
    pipe(x, y + 0.08, z, 0.0398, 0.085, 0xb39a37, 15, 1.14);
    pipe(x, y + 0.16, z, 0.045, 0.01, 0xcbb79a, 4);
    rod([x, y + 0.145, z], [x + 0.026, y + 0.244, z], 0.004, black);
  }

  function laptop(x, y, z, r) {
    local(x, y, z, r, () => {
      soft(0, 0.009, 0, 0.34, 0.016, 0.23, 0x777677, 4);
      B(0, 0.019, -0.015, 0.295, 0.004, 0.133, ink);
      B(0, 0.02, 0.077, 0.115, 0.002, 0.05, 0xb1afac);
      const a = 0.22;
      emit('soft', [0, 0.116, -0.125], [0.34, 0, 0], [0, 0.22 * cos(a), -0.22 * sin(a)], [0, 0.01 * sin(a), 0.01 * cos(a)], 0x47464c, 4);
      emit('box', [0, 0.115, -0.118], [0.32, 0, 0], [0, 0.198 * cos(a), -0.198 * sin(a)], [0, 0.002 * sin(a), 0.002 * cos(a)], pick([0x88b6cd, 0xabbac7, 0x2e5775]), 14);
    });
  }

  function worktable(x, z, w = 1.84, d = 0.81, n = 2, r = 0, meeting = false, tipped = -1) {
    local(x, 0, z, r, () => {
      shade(0, 0, w + 0.19, d + 0.39, 0.43, 0, 0.52);
      shade(0.15, 0.2, w, d, 0.13, 0, 0.17);
      obstacle(0, 0, w, d);
      B(0, 0.744, 0, w, 0.041, d, meeting ? 0xd0ad82 : stone, meeting ? 5 : 3);
      B(0, 0.69, 0, w - 0.055, 0.075, d - 0.052, charcoal);
      for (const s of [-1, 1]) {
        outlet(0, 0.69, s * (d * 0.5 - 0.026), s > 0 ? 0 : PI, 2);
        outlet(s * (w * 0.5 - 0.0275), 0.69, 0, s > 0 ? PI / 2 : -PI / 2, 1);
      }
      for (const i of [-1, 1]) {
        for (const j of [-1, 1]) {
          const a = i * (w * 0.5 - 0.06), b = j * (d * 0.5 - 0.055);
          B(a, 0.345, b, 0.054, 0.69, 0.054, 0x343233, 4);
          shade(a, b, 0.076, 0.076, 0.69, 0, 0.096);
        }
      }
      for (let i = 0; i < n; i++) {
        for (const t of [-1, 1]) {
          const a = w * ((i + 0.5) / n - 0.5), idx = i * 2 + (t > 0 ? 1 : 0);
          if (tipped === idx) fallenChair(a + t * 0.09, t * (d * 0.5 + (idx === 1 ? 0.34 : 0.36)), (t < 0 ? 0 : PI) + (t < 0 ? 0.45 : -0.48), idx === 1);
          else chair(a + R(-0.035, 0.035), t * (d * 0.5 + R(0.128, 0.26)), (t < 0 ? 0 : PI) + R(-0.1, 0.1));
          const p = rand();
          if (p < 0.29 && !meeting) laptop(a, 0.767, t * d * 0.237, (t > 0 ? 0 : PI) + R(-0.16, 0.16));
          if (!meeting && (p < 0.13 || p > 0.82)) cup(a + 0.23, 0.766, t * d * 0.17);
          if (p > 0.68 && p < 0.81) {
            B(a, 0.777, t * d * 0.22, 0.226, 0.024, 0.16, pick([0x7e5541, 0x304537, ink]), 0, 0.15);
            B(a, 0.789, t * d * 0.22, 0.215, 0.008, 0.15, 0xece4cd, 0, 0.15);
          }
        }
      }
    });
  }

  function lampDesk(x0, z0, n, Y, up = false, flip = false) {
    local(x0, Y, z0 + (flip ? n * 1.02 : 0), flip ? PI : 0, () => {
      const len = n * 1.02;
      B(0.377, 0.746, len / 2, 0.74, 0.045, len, up ? stone : oak, up ? 3 : 5);
      B(0.33, 0.684, len / 2, 0.67, 0.08, len, ink);
      B(0.04, 0.68, len / 2, 0.075, 1.36, len, charcoal, 1);
      B(0.05, 1.365, len / 2, 0.113, 0.029, len, oak, 5);
      obstacle(0.395, len * 0.5, 0.8, len);
      shade(0.4, len / 2, 1, len, 0.58);
      for (let j = 0; j < n; j++) {
        const z = j * 1.02 + 0.5, lx = 0.5;
        B(0.68, 0.354, z - 0.48, 0.048, 0.70, 0.053, ink);
        B(0.083, 0.923, z + 0.25, 0.025, 0.094, 0.086, 0xeadaba);
        for (const q of [-1, 1]) B(0.098, 0.93, z + 0.25 + q * 0.015, 0.006, 0.017, 0.006, black);
        B(0.4, 0.971, z - 0.49, 0.62, 0.401, 0.008, 0xbad5d0, 10);
        rod([0.1, 1.168, z - 0.49], [0.70, 1.168, z - 0.49], 0.004, 0x9ab5af, 4);
        rod([0.7, 0.78, z - 0.49], [0.7, 1.168, z - 0.49], 0.004, 0x9ab5af, 4);
        if (up && j % 3 !== 1) {
          rod([0.08, 1.19, z + 0.18], [0.123, 1.19, z + 0.18], 0.063, ink);
          const p = [0.14, 1.19, z + 0.18], t = [0.17, 1.539, z + 0.12], b = [lx, 1.476, z - 0.044];
          rod(p, t, 0.008, brass, 4);
          rod(t, b, 0.007, brass, 4);
          for (const a of [p, t, b]) ball(...a, 0.042, 0.042, 0.042, brass, 4);
          pipe(lx, 1.407, z - 0.044, 0.139, 0.122, 0x6d6964, 4, 0.18);
          pipe(lx, 1.343, z - 0.044, 0.126, 0.007, 0xffe1a3, 9);
          halo(lx, 1.327, z - 0.044, 0.43, 0xffbf72, 0.27);
        } else {
          let prev = [0.175, 0.76, z + 0.124];
          for (let i = 1; i <= 9; i++) {
            const a = i / 9;
            const t = [0.175 + a * a * 0.32, 0.76 + 0.28 * a + 0.185 * sin(PI * a), z + 0.124 - 0.12 * a];
            rod(prev, t, 0.009, ink);
            prev = t;
          }
          pipe(0.495, 1.021, z, 0.031, 0.083, ink);
          pipe(0.495, 0.977, z, 0.024, 0.006, cream, 9);
        }
        chair(R(0.9, 1.02), z, -PI / 2 + R(-0.1, 0.1));
        if (j % 4 === 2) laptop(0.44, 0.77, z, PI / 2);
        if (j % 3 === 0) cup(0.5, 0.77, z - 0.32);
      }
    });
  }

  function tree(x, z, h, full = 1) {
    local(x, 0, z, 0, () => {
      shade(0, 0, 0.46, 0.45, 0.5, 0, 0.3);
      obstacle(0, 0, 0.12, 0.12);
      let end = [0, 0, 0], a = R(0, 6.28);
      for (let i = 0; i < 10; i++) {
        const p = [end[0] + R(-0.047, 0.047), (i + 1) * h / 10, end[2] + R(-0.069, 0.069)];
        rod(end, p, h * (0.0067 - 0.00054 * i), 0x74523a, 0, 0.86);
        end = p;
        if (i < 2) continue;
        a += 2.42;
        for (let t = 0; t < (i > 5 ? 2 : 1); t++) {
          const u = a + t * 2.37, l = h * R(0.10, 0.216);
          const tip = add(p, [l * cos(u), l * R(0.32, 0.66), l * sin(u)]);
          const mid = add(p, [l * 0.33 * cos(u), l * 0.36, l * 0.33 * sin(u)]);
          rod(p, mid, 0.012, 0x76503b, 0, 0.62);
          rod(mid, tip, 0.0075, 0x936746, 0, 0.48);
          for (let j = 0; j < 4; j++) {
            const q = add(mid, mul(sub(tip, mid), 0.25 * j));
            const r = add(q, [R(-0.19, 0.19), R(0.09, 0.28), R(-0.23, 0.23)]);
            rod(q, r, 0.004, 0x776333, 0, 0.27);
            for (let k = 0; k < full * 6; k++) {
              const v = u + k * 2.38, b = R(0.022, 0.132);
              const leaf = add(r, [b * cos(v), R(-0.096, 0.123), b * sin(v)]);
              const scale = R(0.065, 0.153);
              ball(...leaf, scale, 0.025, scale * 0.49, pick([0x729533, 0x5a7823, 0x9aa930, 0x8da52c, 0x557421]), 8, 'leaf', -v);
            }
          }
        }
      }
    });
  }

  function bulbs(x, z, w, d, n) {
    for (let i = 0; i < n; i++) {
      const a = x + w * ((i % 5 + 0.45 + R(-0.31, 0.31)) / 5 - 0.5);
      const b = z + d * ((Math.floor(i / 5) + R(0.1, 0.9)) / Math.ceil(n / 5) - 0.5);
      const h = R(2.46, 4.78), r = R(0.092, 0.146);
      pipe(a, dims.H - 0.013, b, 0.056, 0.026, brass, 4, 1, 'pipe');
      rod([a, dims.H, b], [a, h + r * 0.85, b], 0.004, ink);
      pipe(a, h + r, b, 0.022, 0.062, brass, 4, 1, 'pipe');
      ball(a, h, b, 2 * r, 2 * r, 2 * r, 0xf5952b, 11, 'orb');
      ball(a, h, b, 0.046, 0.09, 0.046, 0xfff4c5, 9);
      halo(a, h, b, 1.05, 0xff9d24, 0.655);
    }
  }

  function fan(x, y, z) {
    pipe(x, y - 0.139, z, 0.019, 0.278, black);
    pipe(x, y - 0.30, z, 0.109, 0.109, ink);
    for (let i = 0; i < 3; i++) {
      const a = i * PI * 2 / 3 + z;
      soft(x + cos(a) * 0.414, y - 0.29, z - sin(a) * 0.414, 0.74, 0.025, 0.115, 0x4d4843, 0, a);
    }
  }

  function air(x, y, z) {
    soft(x, y, z, 0.22, 0.327, 1.05, 0x39393a);
    B(x - Math.sign(x) * 0.103, y - 0.128, z, 0.062, 0.045, 0.944, black);
  }

  function pot(x, z, planted = true) {
    pipe(x, 0.136, z, 0.203, 0.266, 0xc6beb2, 3, 1.41);
    pipe(x, 0.403, z, 0.286, 0.272, 0xcfc8bb, 3, 0.827);
    pipe(x, 0.535, z, 0.218, 0.012, 0x3c2a20, 17);
    obstacle(x, z, 0.49, 0.49);
    shade(x, z, 0.55, 0.54, 0.66, 0, 0.19);
    if (planted) local(x, 0.55, z, 0, () => tree(0, 0, 1.43, 0.82));
  }

  function tumbler(x, y, z, h = 0.102) {
    pipe(x, y + h * 0.49, z, 0.032, h, 0x1c1d20, 4, 1.29);
    pipe(x, y + h, z, 0.041, 0.004, 0x2d2f33, 4);
    pipe(x, y + h + 0.002, z, 0.037, 0.004, 0x09090b, 0);
  }

  function jar(x, y, z, col, r = 0.046, h = 0.25) {
    pipe(x, y + h * 0.325, z, r, h * 0.65, col, 4);
    pipe(x, y + h * 0.73, z, r, h * 0.16, col, 4, 0.39);
    pipe(x, y + h * 0.89, z, r * 0.39, h * 0.21, 0xf0d6af, 4);
    pipe(x, y + h, z, r * 0.46, h * 0.08, pick([0x9b2525, brass, ink]), 4);
    pipe(x, y + h * 0.39, z, r * 1.018, h * 0.295, pick([0xd9bd8a, 0x304a81, 0x598658, 0xe5d6c2]));
  }

  function stoneStrip(x, z, width, depth) {
    B(x, 0.004, z, width, 0.011, depth, 0x674536, 17);
    for (let j = 0; j < 72; j++) {
      ball(
        x + R(-0.485, 0.485) * width, 0.019, z + R(-0.46, 0.46) * depth,
        R(0.03, 0.084), R(0.012, 0.056), R(0.034, 0.078),
        pick([0x714e3a, 0x926147, 0x673d28, 0xad754c]), 0, 'leaf'
      );
    }
  }

  function refill(x, z, r) {
    local(x, 0, z, r, () => {
      B(0.38375, 0.4525, 0, 1.8075, 0.905, 0.841, 0x282828, 1);
      B(-1.17375, 0.4525, 0, 0.2275, 0.905, 0.841, 0x282828, 1);
      B(-0.79, 0.3225, 0, 0.54, 0.645, 0.841, 0x282828, 1);
      B(-0.79, 0.87, 0, 0.54, 0.07, 0.841, 0x282828, 1);
      obstacle(0, 0, 2.575, 0.841);
      shade(0, 0, 2.655, 0.921, 0.62, 0, 0.275);
      B(-0.79, 0.74, 0, 0.524, 0.174, 0.04, 0x070709, 0);
      for (const y of [0.649, 0.831]) B(-0.79, y, 0, 0.54, 0.008, 0.834, 0x131416, 0);
      for (const lx of [-1.056, -0.524]) B(lx, 0.74, 0, 0.008, 0.174, 0.834, 0x131416, 0);
      for (const s of [-1, 1]) {
        for (const y of [0.638, 0.842]) B(-0.79, y, s * 0.421, 0.572, 0.016, 0.014, 0x34363a, 4);
        for (const lx of [-1.068, -0.512]) B(lx, 0.74, s * 0.421, 0.016, 0.188, 0.014, 0x34363a, 4);
      }
      B(0, 0.936, 0, 2.666, 0.055, 0.883, 0x55524f, 3);
      for (const i of [-1, 1]) B(i * 1.268, 0.775, 0, 0.019, 0.096, 0.083, cream);
      for (const u of [-0.099, 0.598]) {
        soft(u, 0.967, 0, 0.696, 0.024, 0.581, chrome, 4);
        soft(u, 0.98, 0, 0.648, 0.012, 0.534, 0x333436, 4);
        B(u, 0.989, 0, 0.592, 0.01, 0.477, u < 0 ? 0x252525 : 0x849ca0);
        for (const j of [-1, 1]) {
          B(u + j * 0.315, 1.003, 0, 0.021, 0.056, 0.519, chrome, 4);
          B(u, 1.003, j * 0.257, 0.633, 0.055, 0.023, chrome, 4);
        }
      }
      for (let k = 0; k < 11; k++) {
        const a = k * PI * 2 / 11;
        pipe(-0.109 + 0.088 * cos(a), 0.996, 0.088 * sin(a), 0.009, 0.008, chrome, 4, 1, 'pipe');
      }
      let p = [-0.165, 0.973, 0.321];
      for (let j = 0; j <= 14; j++) {
        const a = j * PI / 14, b = [-0.165, 1.258 + sin(a) * 0.159, 0.164 + 0.157 * cos(a)];
        rod(p, b, 0.014, black);
        p = b;
      }
      pipe(-0.165, 1.066, 0.322, 0.035, 0.18, ink);
      rod([-0.165, 1.129, 0.322], [-0.048, 1.167, 0.322], 0.011, chrome, 4);
      pipe(-0.165, 1.089, 0.006, 0.034, 0.177, 0xd5e8e4, 10, 1.17);
      pipe(-0.165, 1.175, 0.006, 0.041, 0.005, chrome, 4);
      pipe(-0.165, 1.128, 0.006, 0.006, 0.257, 0x9ccbe9, 28);
      for (let j = 0; j < 45; j++) {
        soft(
          0.59 + R(-0.232, 0.232), 1.022 + R(-0.009, 0.033), R(-0.182, 0.182),
          0.084, 0.064, 0.079,
          pick([0xc4e3e9, 0xcadfe1, 0x92b8c6, 0xdaeaf2, 0xa2d2e1]), 4, R(0, 2.3)
        );
      }
      ball(0.58, 1.114, -0.079, 0.167, 0.088, 0.115, 0xe8edef, 4, 'orb', -0.44);
      ball(0.578, 1.133, -0.077, 0.134, 0.063, 0.095, 0x65818b, 4, 'ball', -0.48);
      rod([0.646, 1.126, -0.049], [0.835, 1.209, 0.05], 0.019, chrome, 4);
      rod([0.826, 1.206, 0.05], [1.045, 1.253, 0.131], 0.028, 0x242428, 4);
      rod([0.72, 1.182, -0.018], [0.827, 1.167, -0.033], 0.015, chrome, 4);
      for (let j = 0; j < 4; j++) {
        const u = -1.1 + 0.157 * (j % 2), d = -0.104 + 0.207 * Math.floor(j / 2);
        tumbler(u, 0.975, d);
        if (j % 2 === 0) tumbler(u, 1.026, d);
        pipe(u, 0.973, d, 0.061, 0.01, 0x151618, 4);
      }
      for (let j = 0; j < 12; j++) pipe(-0.674, 0.97 + 0.0088 * j, -0.11, 0.069, 0.009, j % 2 ? 0x151618 : 0x232428, 4);
      for (let j = 0; j < 2; j++) {
        pipe(-0.756 + 0.185 * j, 1.048, 0.095, 0.052, 0.159, 0xc9e8ec, 10, 1.08);
        pipe(-0.756 + 0.185 * j, 1.128, 0.095, 0.056, 0.004, chrome, 4);
      }
      for (const [v, id] of [[-0.099, 51], [0.63, 52]]) {
        B(v, 0.778, -0.426, 0.495, 0.162, 0.024, brass, 4);
        sign(v, 0.778, -0.443, 0.466, 0.136, id);
        B(v, 0.778, 0.426, 0.495, 0.162, 0.024, brass, 4);
        sign(v, 0.778, 0.443, 0.466, 0.136, id, PI);
      }
    });
  }

  function finish() {
    const shadowR8 = compressShadowToR8(shadow);
    const batches = Object.keys(groups)
      .sort()
      .map(key => {
        const gb = groups[key];
        delete groups[key];
        const data = gb.buf.slice(0, gb.len);
        gb.buf = null;
        return { name: key, ...geometry(key.slice(1)), data };
      });
    return {
      batches,
      barriers,
      doorParts,
      backDoorParts,
      blanketParts,
      outletSwitches,
      zoneLights,
      zoneSwitches,
      stairSteps,
      curtainParts,
      curtainBoxes,
      dogParts,
      textures: [shadowR8, noise, placard, labels, baristaTex, null],
    };
  }

  return {
    makeCanvas,
    rand, R, pick,
    local, shade, obstacle,
    colors, dims, rec, curtainBoxes,
    emit, B, soft, ball, pipe, span, rod, beam, halo, spot,
    sign, part, partition, chair, fallenChair, outlet, cup, laptop, worktable, lampDesk,
    tree, bulbs, fan, air, pot, tumbler, jar, stoneStrip, refill,
    finish,
  };
}
