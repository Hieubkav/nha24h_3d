export const PI = Math.PI;
export const sin = Math.sin;
export const cos = Math.cos;
export const min = Math.min;
export const max = Math.max;
export const abs = Math.abs;

export const clamp = (x, a, b) => min(max(x, a), b);
export const mul = (v, a) => v.map(x => x * a);
export const add = (a, b) => a.map((x, i) => x + b[i]);
export const sub = (a, b) => a.map((x, i) => x - b[i]);
export const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
export const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
export const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));

export function smoothPart(t, a, b) {
  const u = clamp((t - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
}

export function pulse(t, a, b) {
  return smoothPart(t, a - 80, a + 80) * (1 - smoothPart(t, b - 80, b + 80));
}
