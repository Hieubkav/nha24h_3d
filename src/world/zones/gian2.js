import { PI } from '../../engine/math.js';

export function buildGian2AndMezzanine(b) {
  const { B, spot, fan, partition, worktable, lampDesk, sign, local, part, air, rec } = b;
  const { ink, copper, oak } = b.colors;
  const { U, E, T } = b.dims;

  const mid = (T + E) / 2, len = T - E;
  B(-4.817, U - 0.108, mid, 6.774, 0.216, len, 0xcac4bb, 2);
  B(-4.817, U - 0.24, mid, 6.774, 0.05, len, ink);
  for (let z = E + 0.205; z < T; z += 0.82) {
    B(-4.824, U - 0.345, z, 6.76, 0.156, 0.086, ink);
    B(-4.824, 6.684, z, 6.76, 0.199, 0.082, ink);
  }

  rec.zone = 1;
  for (let j = 0; j < 7; j++) {
    const z = E + 0.389 + 3.18 * j;
    for (let x = -7.531; x < -1.56; x += 1.16) {
      spot(x, 2.956, z + 0.083, 0.116, 0.05);
      spot(x, 6.553, z + 0.083, 0.164, 0.053);
    }
  }
  rec.zone = -1;

  for (const z of [28.31, 34.845, 41.32]) {
    fan(-4.82, 2.869, z);
    fan(-4.82, 6.548, z);
  }

  partition(-0.51, 25.45, 44.86);
  const rowB = [-5.18, -2.28, 1.35, 4.23, 7.08];
  for (let j = 0; j < 8; j++) {
    for (const x of rowB) {
      if (!(j === 0 && x === rowB[0])) {
        worktable(x, 26.82 + 2.341 * j, x < 0 ? 1.9 : 2.016, 0.817, 2, 0, false, j === 2 && x === rowB[2] ? 1 : -1);
      }
    }
  }
  lampDesk(-8.134, 25.949, 18, 0, false, false);
  sign(-8.103, 1.886, 35.089, 1.597, 0.386, 57, -PI / 2);

  // Mezzanine upper floor
  local(0, U, 0, 0, () => {
    part(-3.782, E, 4.703, 0.11, 1.099, copper, 12);
    B(-3.782, -0.126, E, 4.703, 0.291, 0.11, copper, 12);
    part(-1.486, mid, 0.114, len, 1.099, copper, 12);
    B(-1.486, -0.126, mid, 0.114, 0.29, len, copper, 12);
    part(-4.82, T, 6.78, 0.12, 1.099, copper, 12);
    B(-4.82, -0.126, T, 6.78, 0.29, 0.12, copper, 12);
    for (const z of [E, T]) B(z === T ? -4.82 : -3.782, 1.115, z, z === T ? 6.78 : 4.703, 0.034, 0.126, oak, 5);
    B(-1.486, 1.115, mid, 0.128, 0.033, len, oak, 5);
    for (const z of [28.639, 35.72, 43.193]) air(-8.064, 2.454, z);
    for (let j = 0; j < 7; j++) worktable(-6.76, 27.979 + j * 2.47, 2.15, 0.855, 2);
    for (let z = 26.58; z < 45; z += 1.03) spot(-7.777, 3.28, z, 0.17, 0.055);
  });
  lampDesk(-3.643, 26.731, 17, U, true, false);
  lampDesk(-3.656, 26.731, 17, U, true, true);
}
