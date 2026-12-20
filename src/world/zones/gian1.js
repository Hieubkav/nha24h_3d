import { PI } from '../../engine/math.js';

export function buildLockersAndUtility(b) {
  const { B, part, pipe, rod, ball, soft, sign, local, rand, R, pick } = b;
  const { ink, oak, chrome } = b.colors;

  // Tall lockers flush beside the front glass wall (z = 0.15..4.15)
  part(7.911, 2.15, 0.533, 4.00, 2.283, ink, 0);
  B(7.889, 2.339, 2.15, 0.62, 0.118, 4.02, oak, 5);
  for (let j = 0; j < 9; j++) {
    for (let k = 0; k < 6; k++) {
      const z = 0.375 + j * 0.444, y = 0.204 + k * 0.374;
      B(7.63, y, z, 0.076, 0.361, 0.426, 0x313236);
      rod([7.587, y, z + 0.129], [7.568, y, z + 0.129], 0.021, chrome, 4);
      if (rand() > 0.22) {
        rod([7.557, y, z + 0.129], [7.553, y - 0.064, z + 0.103], 0.006, chrome, 4);
        ball(7.551, y - 0.056, z + 0.105, 0.013, 0.031, 0.032, 0xb3a483, 4);
      }
    }
  }

  // Utility shelf: cup noodles, raincoats & ballpoint pens
  local(6.48, 0, 1.42, PI / 2, () => {
    part(0, 0, 2.644, 0.708, 0.73, 0x363636);
    B(0, 1.097, 0.315, 2.69, 0.742, 0.077, 0x262525);
    for (const y of [0.744, 1.042, 1.341]) B(0, y, 0, 2.708, 0.034, 0.728, oak, 5);
    for (let j = 0; j < 11; j++) {
      const x = -1.178 + 0.231 * j;
      for (let i = 0; i < 2; i++) {
        const y = 0.771 + 0.298 * i;
        for (const z of [-0.19, 0.072]) {
          const m = [0, 0, 1, 1, 2, 2, 3, 4, 4, 5, 5][j];
          const pc = [0xe24f78, 0xb83725, 0xbb302c, 0xe79228, 0xc33a42, 0x572727][m];
          const short = m > 3, h = short ? 0.122 : 0.209, r = short ? 0.083 : 0.069;
          pipe(x, y + h * 0.5, z, r, h, pc, 83 + m, short ? 1.202 : 1.281);
          pipe(x, y + h + 0.005, z, short ? 0.102 : 0.09, 0.012, m === 5 ? ink : 0xeadfcd);
          pipe(x, y - 0.006, z, r, 0.012, 0xe4c8a1);
        }
      }
    }
    for (let i = 0; i < 7; i++) {
      const x = -1.146 + i * 0.258;
      soft(x, 1.474, 0.012, 0.239, 0.233, 0.183, pick([0x364578, 0x8b2443, 0x1a6063, 0xfbb221, 0x39598d, 0x396a55]), 4);
      sign(x, 1.483, -0.084, 0.19, 0.106, 44);
    }
    for (const x of [0.713, 0.934, 1.157]) {
      pipe(x, 1.42, 0.023, 0.069, 0.126, 0x222327, 4);
      for (let j = 0; j < 12; j++) {
        const x0 = x + R(-0.047, 0.047), z = R(-0.021, 0.068);
        rod([x0, 1.408, z], [x0 + R(-0.03, 0.03), R(1.554, 1.611), z], 0.006, pick([0x1e4bdd, 0x194079, 0x2a2939, 0xcd5547]));
      }
      sign(x, 1.422, -0.052, 0.132, 0.063, 45);
    }
    for (const x of [-0.867, 0.867]) B(x, 0.541, -0.363, 0.131, 0.016, 0.027, chrome, 4);
  });
}

export function buildHallShellAndGian1(b) {
  const { B, part, sign, obstacle, spot, fan, air, shade, rod, lampDesk, worktable, refill, stoneStrip, tree, bulbs, rec } = b;
  const { charcoal, ink, oak } = b.colors;
  const { X, H, L, E, T } = b.dims;

  // Front-left wall & D.O.M Sleep Box framing shifted inward (+3.68m X -> 1/3 aisle) & forward (-2.45m Z -> 1/2 front gap)
  part(-4.524, 1.25, 0.135, 2.50, 2.95, charcoal, 1);
  B(-4.524, 2.70, 3.08, 0.135, 0.50, 1.16, charcoal, 1);
  for (const z of [2.52, 3.63]) B(-4.51, 1.225, z, 0.17, 2.45, 0.07, ink);
  B(-4.51, 2.44, 3.08, 0.17, 0.07, 1.16, ink);
  sign(-4.43, 2.67, 3.08, 1.06, 0.28, 55, -PI / 2);
  B(-3.554, 2.95, 1.975, 2.122, 0.123, 3.95, 0x313132, 1);
  B(-3.554, 3.064, 3.85, 2.13, 0.257, 0.076, ink);

  // Main café hall floor, ceiling, back wall (split for back glass door) & side walls
  B(0, -0.105, L / 2, 16.52, 0.21, L, 0xd3cec7, 2);
  B(0, H + 0.081, L / 2, 16.65, 0.162, L + 0.12, 0x242425, 7);
  B(-5.45, H / 2, L + 0.055, 5.70, H, 0.11, 0x393739, 1);
  B(4.65, H / 2, L + 0.055, 7.30, H, 0.11, 0x393739, 1);
  B(-0.80, (H + 2.85) / 2, L + 0.055, 3.60, H - 2.85, 0.11, 0x393739, 1);
  B(X + 0.081, H / 2, L / 2, 0.162, H, L, 0x464445, 1);

  // Left hall wall split around the under-stair WC entrance (z ∈ [23.35, 25.05], y < 2.85) + step-out behind D.O.M
  part(-6.36, 15.55, 3.74, 0.16, H, charcoal, 1);
  B(-X - 0.081, H / 2, 19.45, 0.162, H, 7.80, 0x363639, 1);
  B(-X - 0.081, H / 2, 45.925, 0.162, H, 41.75, 0x363639, 1);
  B(-X - 0.081, (H + 2.85) / 2, 24.20, 0.162, H - 2.85, 1.70, 0x363639, 1);
  B(-4.58, (H + 2.89) / 2, 1.975, 0.158, H - 2.89, 3.95, 0x353638, 1);
  B(-4.52, 1.47, 15.56, 0.23, 2.94, 0.67, 0x303035);
  obstacle(-4.68, 15.57, 0.67, 0.69);

  // Ceiling lighting rails (zoned for Gian 1/2/3 switches) & fans
  for (let z = 1; z < L; z += 2.45) {
    const narrow = z < 15.6;
    B(narrow ? 1.78 : 0, H - 0.033, z, narrow ? 12.50 : 16.06, 0.055, 0.05, ink);
    rec.zone = z < 22 ? 0 : z < 46 ? 1 : 2;
    for (let i = -7; i <= 7; i++) {
      if (!(z > E && z < T && i < -1) && !(narrow && i < -4)) spot(i * 1.082, H - 0.06, z, 0.148, 0.056);
    }
    rec.zone = -1;
    if (Math.round(z / 2.45) % 3 === 1) {
      fan(4.482, H, z + 0.95);
      if (z < E - 1 || z > T) fan(narrow ? -0.25 : -3.4, H, z + 0.95);
    }
  }
  for (let z = 4; z < 60; z += 4.45) air(8.062, 3.193, z);
  shade(8.16, 33, 0.12, 66, 0.6, 0, 0.35);
  shade(-8.16, 41.2, 0.12, 51.3, 0.6, 0, 0.35);
  shade(-4.52, 7.8, 0.12, 15.6, 0.6, 0, 0.35);

  // Freestanding BÀN TỰ HỌC divider shifted inward (+3.68m X) & forward (-2.45m Z)
  part(-2.11, 9.10, 0.126, 13.49, 2.08, 0x353436, 3);
  B(-2.11, 2.093, 9.10, 0.151, 0.036, 13.53, oak, 5);
  lampDesk(-2.046, 2.50, 13, 0);
  sign(-2.026, 1.802, 4.11, 1.21, 0.295, 57, -PI / 2);
  sign(-2.026, 1.802, 14.029, 1.21, 0.295, 57, -PI / 2);
  for (const x of [-2.349, -0.59]) rod([x, H, 2.00], [x, 2.58, 2.00], 0.009, ink);
  B(-1.47, 2.535, 2.011, 2.068, 0.479, 0.051, ink);
  sign(-1.47, 2.535, 1.972, 2.043, 0.448, 75);

  // Gian 1 tables (2 columns, with fallen-chair Easter egg #1)
  const rowA = [2.024, 5.971];
  for (let i = 0; i < 6; i++) {
    for (const x of rowA) {
      if (!(i === 0 && x === rowA[1])) {
        worktable(x, 6.918 + 2.344 * i, 2.231, 0.813, 2, 0, false, i === 1 && x === rowA[0] ? 2 : -1);
      }
    }
  }

  // Gian 1 refill station rotated inward + 2 front trees + 1 rear tree + warm bulbs
  refill(4.55, 3.22, PI);
  stoneStrip(4.55, 2.02, 2.72, 0.54);
  tree(3.68, 2.02, 4.55, 0.92);
  tree(5.42, 2.02, 4.45, 0.86);
  stoneStrip(3.719, 4.38, 0.85, 0.58);
  tree(3.719, 4.38, 4.72, 0.98);
  bulbs(3.393, 2.636, 6.524, 3.984, 26);

  // Transition trees & refill between Gian 1 and Gian 2
  for (const z of [20.71, 23.865]) {
    stoneStrip(-0.78, z, 4.33, 0.498);
    tree(-2.465, z, 4.688, 0.94);
    tree(0.877, z, 4.575, 0.76);
  }
  bulbs(-0.824, 22.39, 6.761, 5.33, 31);
  refill(-1.38, 22.36, PI / 2);
  for (const z of [21.696, 24.041]) worktable(5.971, z, 2.23, 0.824, 2);
}
