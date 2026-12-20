import { PI } from '../../engine/math.js';

export function buildGian3AndBackyard(b) {
  const { B, part, obstacle, spot, sign, worktable, refill, stoneStrip, tree, bulbs, air, rod, soft, emit, span, pipe, rec } = b;
  const { ink, chrome, oak } = b.colors;
  const { H, L } = b.dims;

  refill(0, 46.5, PI / 2);
  for (const x of [-1.928, 1.928]) {
    stoneStrip(x, 46.5, 0.707, 0.718);
    tree(x, 46.5, 3.548, 0.8);
  }
  bulbs(0, 46.5, 4.354, 2.417, 15);

  const rowC = [-6.616, -3.31, 0, 3.31, 6.616];
  for (let i = 0; i < 5; i++) {
    for (const x of rowC) {
      const z = 49.224 + i * 2.312;
      worktable(x, z, 2.039, 0.795, 2, 0, false, i === 1 && x === rowC[3] ? 0 : -1);
    }
  }
  for (const z of [50.23, 56.854]) air(-8.081, 3.08, z);

  // Hall zone signage (GIAN 01/02/03) + interactive wall light switches
  for (const [x, y, z, id, r] of [[8.141, 2.065, 9.2, 59, PI / 2], [8.141, 2.084, 27.182, 60, PI / 2], [8.141, 2.164, 47.253, 61, PI / 2]]) {
    sign(x, y, z, 1.248, 0.32, id, r);
    const zi = id - 59;
    B(8.145, 1.38, z, 0.022, 0.165, 0.165, 0x3c4047, 4);
    B(8.132, 1.38, z, 0.016, 0.145, 0.145, 0x191a1e, 4);
    B(8.120, 1.38, z, 0.014, 0.095, 0.072, 0x27292f, 4);
    rec.zoneSw = zi;
    B(8.110, 1.41, z, 0.008, 0.014, 0.044, 0x55e87a, 9);
    rec.zoneSw = -1;
  }

  // Meeting room + 2 independent World Cup projectors
  const cx = 4.891, threshold = 60.343;
  part(1.582, 63.561, 0.133, 6.495, 3.022, 0xddd6ce);
  B(8.137, 1.496, 63.556, 0.12, 2.992, 6.484, 0xe7dfd2, 1);
  B(cx, 3.02, 63.579, 6.633, 0.167, 6.559, 0xcfc7bd, 1);
  B(cx, 4.907, threshold, 6.72, 3.818, 0.191, 0x3d3c3c, 1);
  B(1.582, 4.862, 63.563, 0.138, 3.868, 6.574, 0x393736, 1);
  for (const x of [2.805, 6.979]) {
    B(x, 1.496, threshold, 2.461, 2.992, 0.02, 0xb4d9d9, 10);
    obstacle(x, threshold, 2.477, 0.082);
    for (const t of [-1, 0, 1]) B(x + t * 1.219, 1.499, threshold, 0.054, 2.997, 0.063, ink);
    for (let z = 61.136; z < 66.6; z += 1.776) spot(x, 2.922, z, 0.147, 0.052);
  }
  sign(6.835, 2.103, 60.312, 1.091, 0.333, 53);
  B(cx, 2.79, 60.303, 1.761, 0.386, 0.073, ink);
  sign(cx, 2.807, 60.255, 1.524, 0.333, 81);
  for (const z of [62.61, 64.403]) worktable(cx, z, 1.761, 1.156, 2, PI / 2, true);
  B(2.423, 1.366, 66.713, 1.355, 0.715, 0.053, oak, 5);

  function projector(z, y, ceiling, sz, sy, w, h, room = false) {
    const mScr = room ? 93 : 26, mBeam = room ? 94 : 27, mLens = room ? 95 : 29;
    rod([cx, y, z], [cx, ceiling, z], 0.023, chrome, 4);
    soft(cx, y, z, 0.544, 0.172, 0.407, 0xf0ede4, 3);
    for (let j = 0; j < 6; j++) B(cx - 0.201 + j * 0.029, y, z + 0.208, 0.014, 0.113, 0.011, ink);
    rod([cx + 0.105, y, z + 0.206], [cx + 0.105, y, z + 0.248], 0.073, ink);
    rod([cx + 0.105, y, z + 0.248], [cx + 0.105, y, z + 0.255], 0.05, 0xd3efff, mLens);
    B(cx, sy, sz, w + 0.114, h + 0.143, 0.102, ink);
    B(cx, sy, sz - 0.055, w, h, 0.014, 0xe5ded5, mScr);
    B(cx, sy + h * 0.5 + 0.11, sz, w + 0.287, 0.137, 0.162, 0xc7beb0, 4);
    emit('box', [cx, (y + sy) * 0.5, (sz + z) / 2], [w, 0, 0], [0, h, 0], [0, sy - y, sz - z - 0.363], 0xa4cdeb, mBeam);
  }
  projector(54.559, 5.43, H, 60.181, 4.841, 5.17, 2.907, false);
  projector(62.023, 2.63, 2.936, 66.682, 1.78, 2.853, 1.607, true);

  // Regular 4-chair worktables in rear Gian 3 leaving clear path to back glass door
  for (const z of [61.4, 63.85]) {
    for (const x of [-6.577, -3.302, -0.021]) {
      if (!(z > 63 && x > -1)) worktable(x, z, 2.039, 0.795, 2);
    }
  }

  // Openable back glass wall & door (z = L = 66.8)
  B(-2.025, 1.425, L, 1.15, 2.85, 0.022, 0xcce6ef, 10);
  obstacle(-2.025, L, 1.15, 0.10);
  B(0.425, 1.425, L, 1.15, 2.85, 0.022, 0xcce6ef, 10);
  obstacle(0.425, L, 1.15, 0.10);
  for (const x of [-2.60, -1.45, -0.15, 1.00]) B(x, 1.425, L, 0.065, 2.86, 0.10, ink);
  B(-0.80, 2.85, L, 3.68, 0.08, 0.12, ink);
  B(-0.80, 0.015, L, 3.62, 0.03, 0.12, 0x494b4f, 4);

  rec.backDoor = { hx: -1.45, hz: L, dir: -1 };
  B(-0.80, 1.40, L, 1.22, 2.74, 0.022, 0xcce8ef, 10);
  for (const x of [-1.42, -0.18]) B(x, 1.40, L, 0.055, 2.78, 0.055, ink);
  for (const y of [0.045, 2.77]) B(-0.80, y, L, 1.26, 0.06, 0.055, ink);
  for (const fz of [L - 0.075, L + 0.075]) {
    rod([-0.29, 0.95, fz], [-0.29, 1.48, fz], 0.013, chrome, 4);
    rod([-0.29, 0.99, L], [-0.29, 0.99, fz], 0.009, chrome, 4);
    rod([-0.29, 1.44, L], [-0.29, 1.44, fz], 0.009, chrome, 4);
  }
  rec.backDoor = null;

  // Open-air backyard laundry drying area (Sân phơi đồ & Cái mền)
  B(0, -0.08, 71.2, 16.8, 0.16, 9.0, 0x9b9790, 3);
  part(-8.2, 71.2, 0.18, 8.8, 2.45, 0x3a3a3c, 1);
  part(8.2, 71.2, 0.18, 8.8, 2.45, 0x3a3a3c, 1);
  part(0, 75.5, 16.6, 0.18, 2.45, 0x3a3a3c, 1);
  for (const x of [-3.6, -0.8, 2.2]) spot(x, 2.72, 67.02, 0.08, 0.065);

  for (const x of [-3.3, 2.5]) {
    rod([x, 0.02, 70.20], [x, 1.94, 70.85], 0.022, chrome, 4);
    rod([x, 0.02, 71.50], [x, 1.94, 70.85], 0.022, chrome, 4);
    rod([x, 0.62, 70.35], [x, 0.62, 71.35], 0.018, chrome, 4);
    rod([x, 1.92, 70.52], [x, 1.92, 71.18], 0.020, chrome, 4);
  }
  rod([-3.35, 1.92, 70.55], [2.55, 1.92, 70.55], 0.016, chrome, 4);
  rod([-3.35, 1.92, 71.15], [2.55, 1.92, 71.15], 0.016, chrome, 4);
  rod([-3.30, 0.62, 70.85], [2.50, 0.62, 70.85], 0.014, chrome, 4);
  obstacle(-0.4, 70.85, 6.0, 0.95);

  for (const [hx, w, h, col] of [
    [-2.55, 0.48, 0.76, 0x88796b], [-1.85, 0.54, 0.68, 0x27394f], [-1.12, 0.52, 0.66, 0xf0e9dc],
    [-0.38, 0.44, 0.82, 0xd4a373], [0.45, 0.50, 0.72, 0x2e3f54], [1.25, 0.48, 0.68, 0xb86f52],
  ]) {
    rod([hx, 1.92, 71.15], [hx, 1.81, 71.15], 0.007, chrome, 4);
    rod([hx - w * 0.42, 1.76, 71.15], [hx, 1.82, 71.15], 0.007, chrome, 4);
    rod([hx + w * 0.42, 1.76, 71.15], [hx, 1.82, 71.15], 0.007, chrome, 4);
    soft(hx, 1.76 - h * 0.5, 71.15, w, h, 0.042, col, 16);
  }

  // Quilted blanket #1
  {
    const bx = -1.65, bz = 70.55;
    span([bx - 0.78, 1.93, bz], [bx + 0.78, 1.93, bz], 0.095, 0.095, 0xf0e1c6, 16, 'drum');
    soft(bx, 1.38, bz - 0.032, 1.56, 1.10, 0.028, 0xf0e1c6, 16);
    soft(bx, 1.42, bz + 0.032, 1.56, 1.02, 0.028, 0xe8d6b8, 16);
    for (const dy of [0.96, 1.22, 1.58]) {
      B(bx, dy, bz - 0.048, 1.56, 0.06, 0.006, 0xc97b52, 0);
      B(bx, dy, bz + 0.048, 1.56, 0.06, 0.006, 0xc97b52, 0);
    }
  }

  // Laundry basket + interactive blanket #2
  pipe(2.95, 0.22, 69.55, 0.32, 0.44, 0xc29e70, 3, 1.18);
  pipe(2.95, 0.44, 69.55, 0.37, 0.04, 0xae895c, 3);
  obstacle(2.95, 69.55, 0.72, 0.72);

  rec.blanket = true;
  {
    const bx = 0.75, bz = 70.55;
    span([bx - 0.72, 1.93, bz], [bx + 0.72, 1.93, bz], 0.09, 0.09, 0xb9d0dc, 16, 'drum');
    soft(bx, 1.40, bz - 0.032, 1.44, 1.06, 0.028, 0xb9d0dc, 16);
    soft(bx, 1.44, bz + 0.032, 1.44, 0.98, 0.028, 0xa8c2d0, 16);
    for (const dy of [1.02, 1.34, 1.64]) {
      B(bx, dy, bz - 0.048, 1.44, 0.055, 0.006, 0xf4ecdc, 0);
      B(bx, dy, bz + 0.048, 1.44, 0.055, 0.006, 0xf4ecdc, 0);
    }
  }
  rec.blanket = false;
}
