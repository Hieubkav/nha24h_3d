import { PI, sin, cos, abs, clamp, mul, add, sub, dot, cross, unit } from './math.js';

export function geometry(shape) {
  const vertices = [];
  const indices = [];

  function grid(w, h, vertex) {
    const start = vertices.length / 6;
    for (let y = 0; y <= h; y++) {
      for (let x = 0; x <= w; x++) {
        vertices.push(...vertex(x / w, y / h));
        if (x < w && y < h) {
          const i = start + y * (w + 1) + x;
          indices.push(i, i + 1, i + w + 2, i, i + w + 2, i + w + 1);
        }
      }
    }
  }

  if (shape === 'wheel') {
    grid(20, 7, (a, b) => {
      a *= 2 * PI;
      b *= 2 * PI;
      const r = 0.4 + 0.1 * cos(b);
      return [0.5 * sin(b), cos(a) * r, sin(a) * r, sin(b), cos(a) * cos(b), sin(a) * cos(b)];
    });
  } else if (shape === 'ball' || shape === 'leaf' || shape === 'orb') {
    const q = shape === 'leaf' ? 5 : shape === 'orb' ? 22 : 10;
    grid(q, Math.ceil(q * 0.6), (a, b) => {
      a *= PI * 2;
      b = (b - 0.5) * PI;
      const v = [cos(a) * cos(b), sin(b), sin(a) * cos(b)];
      return [...mul(v, 0.5), ...v];
    });
  } else if (shape === 'pipe' || shape === 'drum') {
    const count = shape === 'pipe' ? 7 : 20;
    grid(count, 1, (a, b) => {
      a *= PI * 2;
      return [0.5 * cos(a), b - 0.5, 0.5 * sin(a), cos(a), 0, sin(a)];
    });
    for (const s of [-1, 1]) {
      grid(count, 1, (a, b) => {
        a *= PI * 2;
        return [0.5 * b * cos(a), s * 0.5, 0.5 * b * sin(a), 0, s, 0];
      });
    }
  } else if (shape === 'head') {
    const pt = (a, b) => {
      const az = (a - 0.5) * PI * 2;
      const el = (b - 0.5) * PI;
      const ca = cos(az), sa = sin(az), ce = cos(el), se = sin(el);
      const x = sa * ce, y = se, z = ca * ce;
      const jaw = y < 0 ? 1 - 0.36 * Math.pow(-y, 1.35) : 1;
      const rx = 0.445 * jaw + (y > 0.1 ? 0.03 * sin((y - 0.1) * 2.5) : 0);
      const rz = (z > 0 ? 0.465 : 0.495) * (y < -0.35 ? 1 - 0.22 * ((-y - 0.35) / 0.65) : 1);
      const px = x * rx, py = y * 0.5;
      let pz = z * rz;
      if (z > 0) {
        const nose = Math.exp(-az * az / 0.024) * Math.exp(-Math.pow((y + 0.06) / 0.15, 2)) * 0.055
          + Math.exp(-az * az / 0.015) * Math.exp(-Math.pow((y - 0.04) / 0.14, 2)) * 0.024;
        const eye = -Math.exp(-Math.pow((abs(az) - 0.33) / 0.16, 2)) * Math.exp(-Math.pow((y - 0.09) / 0.1, 2)) * 0.022;
        const cheek = Math.exp(-Math.pow((abs(az) - 0.46) / 0.26, 2)) * Math.exp(-Math.pow((y + 0.07) / 0.18, 2)) * 0.022;
        const lip = Math.exp(-az * az / 0.042) * Math.exp(-Math.pow((y + 0.305) / 0.065, 2)) * 0.022;
        const chin = Math.exp(-az * az / 0.05) * Math.exp(-Math.pow((y + 0.56) / 0.14, 2)) * 0.02;
        pz += (nose + eye + cheek + lip + chin) * ce;
      }
      return [px, py, pz];
    };
    const e = 0.004;
    grid(28, 20, (a, b) => {
      const p = pt(a, b);
      const pa = sub(pt(a + e, b), pt(a - e, b));
      const pb = sub(pt(a, clamp(b + e, 0, 1)), pt(a, clamp(b - e, 0, 1)));
      let n = cross(pb, pa);
      if (Math.hypot(...n) < 1e-6) n = [0, b < 0.5 ? -1 : 1, 0];
      else {
        n = unit(n);
        if (dot(n, p) < 0) n = mul(n, -1);
      }
      return [...p, ...n];
    });
  } else if (shape === 'torso') {
    const pt = (a, b) => {
      const az = a * PI * 2, ca = cos(az), sa = sin(az), y = b - 0.5;
      const waist = Math.exp(-Math.pow((b - 0.46) / 0.22, 2));
      const bust = Math.exp(-Math.pow((b - 0.70) / 0.15, 2));
      const sh = Math.exp(-Math.pow((b - 0.89) / 0.11, 2));
      let rx = (0.46 - 0.11 * waist + 0.05 * sh) * (b > 0.92 ? clamp((1 - b) / 0.08, 0, 1) * 0.6 + 0.4 : 1);
      let rz = 0.34 - 0.06 * waist + (ca > 0 ? 0.085 * bust * ca : 0);
      if (b < 0.05) { const k = 0.88 + b * 2.4; rx *= k; rz *= k; }
      if (b > 0.96) { const k = (1 - b) / 0.04; rx *= k * 0.85 + 0.15; rz *= k * 0.85 + 0.15; }
      return [sa * rx, y, ca * rz];
    };
    const e = 0.004;
    grid(24, 18, (a, b) => {
      const p = pt(a, b);
      const pa = sub(pt(a + e, b), pt(a - e, b));
      const pb = sub(pt(a, clamp(b + e, 0, 1)), pt(a, clamp(b - e, 0, 1)));
      let n = cross(pb, pa);
      if (Math.hypot(...n) < 1e-6) n = [0, b < 0.5 ? -1 : 1, 0];
      else {
        n = unit(n);
        if (dot(n, [p[0], 0, p[2]]) < 0) n = mul(n, -1);
      }
      return [...p, ...n];
    });
  } else if (shape === 'apron') {
    const pt = (a, b) => {
      const u = a * 2 - 1, y = b - 0.5;
      const bib = 1 / (1 + Math.exp(-(b - 0.54) * 22));
      const spanAng = 1.52 * (1 - bib) + 0.62 * bib, az = u * spanAng;
      const waist = Math.exp(-Math.pow((b - 0.53) / 0.18, 2));
      const bust = Math.exp(-Math.pow((b - 0.77) / 0.16, 2));
      const flare = (1 - bib) * (1 - b / 0.55) * 0.11;
      const fold = sin(u * 9.5) * 0.01 * (1 - bib) * (1 - b / 0.55);
      const rx = 0.46 - 0.07 * waist + flare;
      const rz = 0.36 - 0.04 * waist + 0.085 * bust + flare + fold;
      return [sin(az) * rx, y, cos(az) * rz];
    };
    const e = 0.004;
    grid(26, 18, (a, b) => {
      const p = pt(a, b);
      const pa = sub(pt(clamp(a + e, 0, 1), b), pt(clamp(a - e, 0, 1), b));
      const pb = sub(pt(a, clamp(b + e, 0, 1)), pt(a, clamp(b - e, 0, 1)));
      let n = cross(pb, pa);
      n = Math.hypot(...n) < 1e-6 ? [0, 0, 1] : unit(n);
      if (dot(n, [p[0], 0, p[2]]) < 0) n = mul(n, -1);
      return [...p, ...n];
    });
  } else if (shape === 'limb') {
    grid(18, 12, (a, b) => {
      const az = a * PI * 2, ca = cos(az), sa = sin(az);
      let r, y;
      if (b < 0.06) { const t = b / 0.06 * PI * 0.5; r = 0.5 * sin(t); y = -0.5 + 0.04 * (1 - cos(t)); }
      else if (b > 0.94) { const t = (1 - b) / 0.06 * PI * 0.5; r = 0.5 * sin(t); y = 0.5 - 0.04 * (1 - cos(t)); }
      else { const t = (b - 0.06) / 0.88; r = 0.5 * (0.96 + 0.06 * sin(t * PI)); y = -0.46 + t * 0.92; }
      return [ca * r, y, sa * r, ca, b < 0.06 ? -0.5 : b > 0.94 ? 0.5 : 0, sa];
    });
  } else if (shape === 'strand') {
    const pt = (a, b) => {
      const u = a * 2 - 1, v = b;
      const part = Math.exp(-Math.pow((v - 0.64) / 0.26, 2)) * 0.42;
      const open = v > 0.78 ? 0 : (0.76 - 0.32 * v + part) * (1 - Math.pow(Math.max(0, (v - 0.64) / 0.14), 2));
      const az = u * (PI - open) + PI;
      const el = -0.56 + v * (PI * 0.5 + 0.56);
      const ca = cos(az), sa = sin(az), ce = cos(el), se = sin(el);
      const wave = sin(u * 8 + v * 4) * 0.012 * (1 - v);
      const rSide = 0.495 + 0.035 * (1 - v) + wave;
      const rBack = ca < 0 ? 0.545 + 0.04 * sin(v * PI) : 0.475;
      const bangDrop = Math.pow(abs(u), 4) * (1 - v) * 0.16;
      return [sa * ce * rSide, se * 0.515 - bangDrop + (v < 0.2 ? (v - 0.2) * 0.25 : 0), ca * ce * rBack];
    };
    const e = 0.004;
    grid(32, 20, (a, b) => {
      const p = pt(a, b);
      const pa = sub(pt(clamp(a + e, 0, 1), b), pt(clamp(a - e, 0, 1), b));
      const pb = sub(pt(a, clamp(b + e, 0, 1)), pt(a, clamp(b - e, 0, 1)));
      let n = cross(pb, pa);
      n = Math.hypot(...n) < 1e-6 ? [0, 1, 0] : unit(n);
      if (dot(n, p) < 0) n = mul(n, -1);
      return [...p, ...n];
    });
  } else if (shape === 'halo') {
    grid(1, 1, (a, b) => [a - 0.5, b - 0.5, 0, 0, 0, 1]);
  } else {
    const round = shape === 'soft';
    for (let i = 0; i < 3; i++) {
      for (const s of [-1, 1]) {
        grid(round ? 3 : 1, round ? 3 : 1, (a, b) => {
          let v = [0, 0, 0], n = [0, 0, 0];
          n[i] = s;
          const r = x => round ? [-0.5, -0.39, 0.39, 0.5][Math.round(x * 3)] : x - 0.5;
          v[i] = s * 0.5;
          v[(i + 1) % 3] = r(a);
          v[(i + 2) % 3] = r(b);
          if (round) {
            const c = v.map(t => clamp(t, -0.39, 0.39));
            n = unit(sub(v, c));
            v = add(c, mul(n, 0.11));
          }
          return [...v, ...n];
        });
      }
    }
  }
  return { v: new Float32Array(vertices), i: new Uint16Array(indices) };
}
