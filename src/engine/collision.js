import { sin, cos, abs, clamp } from './math.js';

const camOut = new Float32Array(14);

export function sceneCamera([x, z, a, b, floor], width, height, extra = 0) {
  const y = 1.516 + (floor === 1 ? 3.24 : floor === 2 ? clamp((z - 19.85) / 5.4, 0, 1) * 3.24 : 0);
  const aspect = width / height;
  const ly = 1 / (0.617 * clamp(Math.pow(1.5 / aspect, 0.45), 0.815, 1.87)) * Math.pow(1.13, extra);
  const ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
  camOut[0] = x; camOut[1] = y; camOut[2] = z;
  camOut[3] = ca; camOut[4] = 0; camOut[5] = -sa;
  camOut[6] = -sa * sb; camOut[7] = cb; camOut[8] = -ca * sb;
  camOut[9] = sa * cb; camOut[10] = sb; camOut[11] = ca * cb;
  camOut[12] = ly / aspect; camOut[13] = ly;
  return camOut;
}

// Flat typed-array spatial hash (avoids allocating thousands of small JS arrays)
export function indexWalls(walls) {
  const count = walls.length;
  const boxes = new Float32Array(count * 4);
  const tmpCells = new Map();
  const r = 0.162;

  for (let idx = 0; idx < count; idx++) {
    const [a, b, c, d, l] = walls[idx];
    const x0 = a - r, x1 = b + r, z0 = c - r, z1 = d + r;
    const off = idx * 4;
    boxes[off] = x0;
    boxes[off + 1] = x1;
    boxes[off + 2] = z0;
    boxes[off + 3] = z1;
    for (let ix = Math.floor(x0); ix <= x1; ix++) {
      for (let iz = Math.floor(z0); iz <= z1; iz++) {
        const id = l * 100000 + iz * 100 + ix;
        let list = tmpCells.get(id);
        if (!list) {
          list = [];
          tmpCells.set(id, list);
        }
        list.push(off);
      }
    }
  }

  const cells = new Map();
  for (const [id, list] of tmpCells) cells.set(id, new Int32Array(list));
  tmpCells.clear();
  return { boxes, cells };
}

export function updatePosition(p, wallIdx, dx, dz, doorOpenAmt = 0, backDoorOpenAmt = 0) {
  const q = p.slice();
  const { boxes, cells } = wallIdx;

  function step(sx, sz) {
    const x = q[0] + sx;
    const z = q[1] + sz;
    let l = q[4];
    if (z < -57.552 || z > 75.15 || abs(x) > 20.1) return;
    if (l === 1) {
      if (x < -8.015 || x > -1.7 || z > 45.143) return;
      if (z < 25.25) {
        if (x > -6.364) return;
        l = 2;
      }
    } else if (l === 0) {
      if (z > -44.182 && z < 0.21 && abs(x) > 11.413) return;
      if (doorOpenAmt < 0.65 && x > 3.86 && x < 4.32 && z > -7.65 && z < -6.35) return;
      if (z > 66.55 && z < 67.08 && !(backDoorOpenAmt >= 0.65 && x > -1.42 && x < -0.18)) return;
      if (z >= 67.08 && (x < -7.95 || x > 7.95)) return;
      const inWC = (z > 23.36 && z < 25.04 && x <= -5.88 && x > -9.45)
        || (z > 19.95 && z < 23.45 && x < -8.28 && x > -13.25)
        || (z > 24.95 && z < 28.45 && x < -8.28 && x > -13.25);
      const inBox = (z > 2.57 && z < 15.43 && x < -4.32 && x > -5.74)
        || (z > 7.30 && z < 9.30 && x < -5.67 && x > -7.37);
      if (z > 0 && z <= 15.55 && (x > 8.005 || (!inBox && x < -4.34))) return;
      if (z > 15.55 && z < 66.8 && (x > 8.005 || (!inWC && x < -8.012))) return;
      if (!inWC && x < -5.916 && z >= 19.85 && z < 25.469) {
        if (q[1] < 19.85 && x < -6.364) l = 2;
        else return;
      }
    }
    if (l === 2) {
      if (x > -6.364 || x < -8.012) return;
      if (z >= 25.25) l = 1;
      if (z < 19.85) l = 0;
    }
    const list = cells.get(l * 100000 + Math.floor(z) * 100 + Math.floor(x));
    if (list) {
      for (let i = 0; i < list.length; i++) {
        const off = list[i];
        if (x > boxes[off] && x < boxes[off + 1] && z > boxes[off + 2] && z < boxes[off + 3]) return;
      }
    }
    q[0] = x;
    q[1] = z;
    q[4] = l;
  }

  const n = Math.ceil(Math.hypot(dx, dz) / 0.048);
  for (let i = 0; i < n; i++) {
    if (dx) step(dx / n, 0);
    if (dz) step(0, dz / n);
  }
  return q;
}

export function getPlace(p) {
  const [x, z, a, , l] = p;
  if (l === 1) return x > -2.55 && z < 26.64 ? 23 : x >= -5.1 ? 22 : 21;
  if (l === 2) return 20;
  if (z < -43.986) return cos(a) < -0.669 ? 1 : x > 5.76 ? 2 : 0;
  if ((x > 4.02 && z < -4.5 && z > -11.5) || (x > 0.8 && z < -5.3 && z > -8.7 && sin(a) > 0.35)) return 8;
  if (z < -6.47 && (x > -0.1 || z < -7.891)) return cos(a) < -0.592 && z < -35 ? 1 : z < -35 && x < 0 ? 4 : 3;
  if (z < -0.025) {
    if (x > 3.44) return 7;
    if (x < -1.423 || z < -5.83) return 5;
    return x < 1.485 || z < -2.294 ? 6 : 9;
  }
  if (z > 19.7 && z < 28.7 && x < -8.14) return z > 24.2 ? 15 : 16;
  if (z > 2.35 && z < 15.65 && x < -4.46) return 17;
  if ((z < 3.92 && x < -2.09) || (z < 2.20 && x < 0)) return 14;
  if (x < -2.08 && z < 15.18) return 17;
  if (z < 5.023 && x >= 3.5) return z < 2.34 && x > 5.23 ? 11 : 12;
  if (z < 4.179) return 10;
  if (z < 19.85 && x < -5.83) return 20;
  if (z < 19.85) return x < 0.95 ? 13 : 18;
  if (z < 25.26 && (z < 24.726 || x > -3.75)) return 19;
  if (z < 44.839) return x < -6.1 ? 25 : 24;
  if (z < 48.332) return abs(x) < 1.658 ? 27 : 26;
  if (z < 54.23) return x > 2.59 ? 29 : 26;
  if (z > 66.5) return 28;
  return x > 1.56 ? (z > 60.24 ? 30 : 29) : 28;
}
