import { sin, cos, min, max, abs, clamp } from './math.js';
import { vertexShader, fragmentShader } from './shaders.js';
import { sceneCamera, indexWalls } from './collision.js';
import { buildCafe } from '../world/index.js';

export function createRenderer(canvas, assets, { lowRam = false } = {}) {
  const gl = canvas.getContext('webgl2', {
    antialias: !lowRam,
    alpha: false,
    depth: true,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: lowRam ? 'low-power' : 'high-performance',
  });
  if (!gl) throw Error('WebGL 2');

  const prog = gl.createProgram();
  function compileShader(type, str) {
    const u = gl.createShader(type);
    gl.shaderSource(u, str);
    gl.compileShader(u);
    if (!gl.getShaderParameter(u, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(u));
    gl.attachShader(prog, u);
    gl.deleteShader(u);
  }
  compileShader(gl.VERTEX_SHADER, vertexShader);
  compileShader(gl.FRAGMENT_SHADER, fragmentShader);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);

  const world = buildCafe((w, h) => {
    const v = document.createElement('canvas');
    v.width = w;
    v.height = h;
    return v;
  });

  const loc = n => gl.getUniformLocation(prog, n);
  const axis = ['eye', 'rt', 'up', 'fw', 'lens'].map(loc);
  const maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const texUniforms = ['floorMap', 'grit', 'printMap', 'labelsMap', 'baristaMap', 'screenMap'];
  const rgb565Ids = new Set([2, 4, 5]);

  // Draw extracted reference images into the compact 1024x1024 labels atlas; upload scrImg directly with zero temp canvas
  const [poster, bowls, cups, scrImg] = assets;
  const atlas = world.textures[3].getContext('2d');
  if (poster?.naturalWidth) atlas.drawImage(poster, 768, 768, 256, 256);
  [
    [cups, 97, 53, 53, 72],
    [cups, 174, 57, 44, 68],
    [cups, 377, 53, 45, 73],
    [cups, 442, 58, 43, 68],
    [bowls, 122, 61, 62, 55],
    [bowls, 304, 71, 66, 52],
  ].forEach(([img, x, y, w, h], i) => {
    if (img?.naturalWidth) atlas.drawImage(img, x, y, w, h, i * 128, 832, 128, 128);
  });

  if (scrImg?.naturalWidth) {
    world.textures[5] = scrImg;
  } else {
    const fallback = document.createElement('canvas');
    fallback.width = 4;
    fallback.height = 4;
    const fc = fallback.getContext('2d');
    fc.fillStyle = '#2a2c30';
    fc.fillRect(0, 0, 4, 4);
    world.textures[5] = fallback;
  }

  function uploadTexture(texObj, id) {
    const kind = gl.TEXTURE_2D;
    gl.activeTexture(gl.TEXTURE0 + id);
    gl.bindTexture(kind, gl.createTexture());
    if (texObj.r8) {
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(kind, 0, gl.R8, texObj.width, texObj.height, 0, gl.RED, gl.UNSIGNED_BYTE, texObj.data);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      texObj.data = null;
    } else {
      let src = texObj;
      const isCanvas = src instanceof HTMLCanvasElement;
      if (isCanvas && src.height > maxSize) {
        const c = document.createElement('canvas');
        c.width = src.width;
        c.height = maxSize;
        c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
        src.width = 0;
        src.height = 0;
        src = c;
      }
      // Use 16-bit RGB565 for opaque textures (printMap, baristaMap, screenMap) to cut VRAM in half
      if (rgb565Ids.has(id)) {
        gl.texImage2D(kind, 0, gl.RGB565, gl.RGB, gl.UNSIGNED_BYTE, src);
      } else {
        gl.texImage2D(kind, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
      }
      if (src instanceof HTMLCanvasElement) {
        src.width = 0;
        src.height = 0;
      }
    }
    gl.generateMipmap(kind);
    gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.uniform1i(loc(texUniforms[id]), id);
  }

  world.textures.forEach(uploadTexture);
  world.textures.length = 0;

  const buffer = (type, arr) => {
    gl.bindBuffer(type, gl.createBuffer());
    gl.bufferData(type, arr, gl.STATIC_DRAW);
  };
  const attr = (id, len, stride, offset, divisor = 0) => {
    gl.enableVertexAttribArray(id);
    gl.vertexAttribPointer(id, len, gl.FLOAT, false, 4 * stride, 4 * offset);
    gl.vertexAttribDivisor(id, divisor);
  };

  const effects = loc('state');
  const zoneLoc = loc('zones');

  // Lazy-sized GPU instance buffers: allocate only what's actually visible (~60% less GPU instance VRAM)
  const INITIAL_GPU_FLOATS = 2048 * 17;
  const commands = world.batches.map(({ name, v, i, data }) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    buffer(gl.ARRAY_BUFFER, v);
    attr(0, 3, 6, 0);
    attr(1, 3, 6, 3);
    buffer(gl.ELEMENT_ARRAY_BUFFER, i);
    const gpuCap = min(data.length, INITIAL_GPU_FLOATS);
    const instance = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instance);
    gl.bufferData(gl.ARRAY_BUFFER, gpuCap * 4, gl.DYNAMIC_DRAW);
    for (let j = 0; j < 6; j++) attr(j + 2, j === 5 ? 2 : 3, 17, 3 * j, 1);
    const bounds = new Float32Array(data.length / 17);
    for (let j = 0, k = 0; j < data.length; j += 17, k++) {
      let a = 0;
      for (let m = j + 3; m <= j + 11; m++) a += data[m] * data[m];
      bounds[k] = 0.519 * Math.sqrt(a) * max(1, data[j + 16]);
    }
    return { name, vao, instance, gpuCap, kind: name[0], n: i.length, data, bounds };
  });
  world.batches.length = 0;

  // Single lazy-growing shared scratch Float32Array across all batches
  let visible = new Float32Array(4096 * 17);
  const cmdMap = new Map(commands.map(c => [c.name, c]));

  function setDoorList(parts, openAmt, maxAng = 1.78) {
    const angle = clamp(openAmt, 0, 1) * maxAng;
    for (const p of parts) {
      const cmd = cmdMap.get(p.key);
      if (!cmd) continue;
      const th = angle * p.dir, c = cos(th), s = sin(th), b = p.base, d = cmd.data, o = p.off;
      const dx = b[0] - p.hx, dz = b[2] - p.hz;
      d[o] = p.hx + dx * c + dz * s;
      d[o + 1] = b[1];
      d[o + 2] = p.hz - dx * s + dz * c;
      for (let k = 3; k < 12; k += 3) {
        d[o + k] = b[k] * c + b[k + 2] * s;
        d[o + k + 1] = b[k + 1];
        d[o + k + 2] = -b[k] * s + b[k + 2] * c;
      }
    }
  }

  const setDoor = amt => setDoorList(world.doorParts, amt, 1.78);
  const setBackDoor = amt => setDoorList(world.backDoorParts, amt, 1.72);

  function setBlanket(hung) {
    for (const p of world.blanketParts) {
      const cmd = cmdMap.get(p.key);
      if (!cmd) continue;
      const b = p.base, d = cmd.data, o = p.off;
      if (hung) {
        for (let k = 0; k < 12; k++) d[o + k] = b[k];
      } else {
        d[o] = 2.95 + (b[0] - 0.75) * 0.22;
        d[o + 1] = 0.34 + (b[1] - 1.0) * 0.18;
        d[o + 2] = 69.55 + (b[2] - 70.55) * 0.35;
        for (let k = 3; k < 12; k++) d[o + k] = b[k] * 0.26;
      }
    }
  }

  function setOutlet(idx, on) {
    const sw = world.outletSwitches[idx];
    if (!sw) return;
    sw.on = on;
    const cmd = cmdMap.get(sw.key);
    if (!cmd) return;
    const d = cmd.data, o = sw.off;
    if (on) {
      d[o + 12] = 0.91; d[o + 13] = 0.22; d[o + 14] = 0.16; d[o + 15] = 9;
    } else {
      d[o + 12] = 0.24; d[o + 13] = 0.12; d[o + 14] = 0.12; d[o + 15] = 0;
    }
  }

  function setZoneLight(zi, on) {
    const sw = world.zoneSwitches[zi];
    if (sw) {
      const cmd = cmdMap.get(sw.key);
      if (cmd) {
        const d = cmd.data, o = sw.off;
        if (on) {
          d[o + 12] = 0.33; d[o + 13] = 0.91; d[o + 14] = 0.48; d[o + 15] = 9;
        } else {
          d[o + 12] = 0.15; d[o + 13] = 0.17; d[o + 14] = 0.16; d[o + 15] = 0;
        }
      }
    }
    for (const lp of world.zoneLights[zi]) {
      const cmd = cmdMap.get(lp.key);
      if (!cmd) continue;
      const d = cmd.data, o = lp.off;
      if (lp.isHalo) {
        d[o + 16] = on ? lp.baseK : 0;
      } else if (on) {
        d[o + 12] = 1; d[o + 13] = 0.96; d[o + 14] = 0.86; d[o + 15] = 9;
      } else {
        d[o + 12] = 0.12; d[o + 13] = 0.12; d[o + 14] = 0.13; d[o + 15] = 0;
      }
    }
  }

  function setStairStep(j, amt) {
    for (const sp of world.stairSteps[j]) {
      const cmd = cmdMap.get(sp.key);
      if (!cmd) continue;
      const d = cmd.data, o = sp.off;
      if (sp.isHalo) {
        d[o + 16] = amt * 0.55;
      } else if (amt > 0.05) {
        d[o + 12] = 0.17 + 0.83 * amt;
        d[o + 13] = 0.14 + 0.69 * amt;
        d[o + 14] = 0.11 + 0.37 * amt;
        d[o + 15] = 9;
      } else {
        d[o + 12] = 0.17; d[o + 13] = 0.14; d[o + 14] = 0.11; d[o + 15] = 0;
      }
    }
  }

  function setCurtain(ci, closedAmt) {
    const s = 0.16 + 0.84 * clamp(closedAmt, 0, 1);
    for (const p of world.curtainParts[ci]) {
      const cmd = cmdMap.get(p.key);
      if (!cmd) continue;
      const b = p.base, d = cmd.data, o = p.off;
      d[o + 2] = p.za + (b[2] - p.za) * s;
      d[o + 11] = b[11] * s;
    }
  }

  function setDog(wx, wy, wz, yaw, stride, wag, barkAmt) {
    const cy = cos(yaw), sy = sin(yaw);
    for (const p of world.dogParts) {
      const cmd = cmdMap.get(p.key);
      if (!cmd) continue;
      const b = p.base, d = cmd.data, o = p.off;
      let lx = b[0], ly = b[1], lz = b[2];
      let ax = b[3], ay = b[4], az = b[5];
      let bx = b[6], by = b[7], bz = b[8];
      let cx = b[9], cy2 = b[10], cz = b[11];
      if (p.part === 'tail') {
        const cw = cos(wag), sw = sin(wag), dx = lx, dz = lz + 0.14;
        lx = dx * cw + dz * sw;
        lz = -dx * sw + dz * cw - 0.14;
        let t;
        t = ax * cw + az * sw; az = -ax * sw + az * cw; ax = t;
        t = bx * cw + bz * sw; bz = -bx * sw + bz * cw; bx = t;
        t = cx * cw + cz * sw; cz = -cx * sw + cz * cw; cx = t;
      } else if (p.part.startsWith('leg')) {
        const dir = (p.part === 'legFL' || p.part === 'legBR') ? 1 : -1;
        const a = stride * dir * 0.52, ca = cos(a), sa = sin(a);
        const pz = (p.part.endsWith('L') || p.part.endsWith('R')) ? (p.part[3] === 'F' ? 0.092 : -0.095) : 0;
        const dy = ly - 0.128, dz = lz - pz;
        ly = 0.128 + dy * ca - dz * sa;
        lz = pz + dy * sa + dz * ca;
        let t;
        t = ay * ca - az * sa; az = ay * sa + az * ca; ay = t;
        t = by * ca - bz * sa; bz = by * sa + bz * ca; by = t;
        t = cy2 * ca - cz * sa; cz = cy2 * sa + cz * ca; cy2 = t;
      } else if (p.part === 'tongue') {
        ly -= barkAmt * 0.014;
        lz += barkAmt * 0.008;
      }
      d[o] = wx + lx * cy + lz * sy;
      d[o + 1] = wy + ly;
      d[o + 2] = wz - lx * sy + lz * cy;
      d[o + 3] = ax * cy + az * sy;
      d[o + 4] = ay;
      d[o + 5] = -ax * sy + az * cy;
      d[o + 6] = bx * cy + bz * sy;
      d[o + 7] = by;
      d[o + 8] = -bx * sy + bz * cy;
      d[o + 9] = cx * cy + cz * sy;
      d[o + 10] = cy2;
      d[o + 11] = -cx * sy + cz * cy;
    }
  }

  gl.bindVertexArray(null);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0.054, 0.125, 0.282, 1);

  const walls = indexWalls(world.barriers);
  world.barriers.length = 0;

  // Smart steady resolution cap based on lowRam mode & device RAM (saves 15-45 MB MSAA framebuffer VRAM)
  const lowMemDevice = (navigator.deviceMemory && navigator.deviceMemory <= 4) || matchMedia('(pointer: coarse)').matches;
  const maxPixels = lowRam ? 920000 : lowMemDevice ? 1100000 : 1450000;
  const maxDpr = lowRam ? 1.15 : lowMemDevice ? 1.25 : 1.35;

  function paint(p, vZoom = 0, fast = false, state = [0, 0, 0, 0], stamp = 0, zState = [1, 1, 1]) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || gl.isContextLost()) return;
    const res = min(window.devicePixelRatio || 1, maxDpr, Math.sqrt(maxPixels / (w * h)), maxSize / max(w, h));
    const W = max(1, Math.round(w * res)), H = max(1, Math.round(h * res));
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    gl.viewport(0, 0, W, H);
    const v = sceneCamera(p, W, H, vZoom);
    gl.uniform3f(axis[0], v[0], v[1], v[2]);
    gl.uniform3f(axis[1], v[3], v[4], v[5]);
    gl.uniform3f(axis[2], v[6], v[7], v[8]);
    gl.uniform3f(axis[3], v[9], v[10], v[11]);
    gl.uniform2f(axis[4], v[12], v[13]);
    gl.uniform4f(effects, state[0], state[1], state[2], state[3]);
    gl.uniform3f(zoneLoc, zState[0], zState[1], zState[2]);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const ex = v[0], ey = v[1], ez = v[2];
    const rx = v[3], rz = v[5], ux = v[6], uy = v[7], uz = v[8];
    const fx = v[9], fy = v[10], fz = v[11], sx = v[12], sy = v[13];
    const sr = Math.hypot(1, sx), su = Math.hypot(1, sy);
    const threshold = 1.28 / (H * sy);
    const inDeep = ez > 18, inCafe = ez > 5.5 && abs(ex - 0.35) > 5.2, inGar = ez < -10, notBack = ez < 54;

    for (let ci = 0; ci < commands.length; ci++) {
      const cmd = commands[ci], data = cmd.data, bounds = cmd.bounds, kind = cmd.kind, blen = bounds.length;
      const isHalo = kind === 'h';
      let count = 0;
      for (let j = 0, k = 0; k < blen; j += 17, k++) {
        const r = bounds[k], oz = data[j + 2];
        if (r < 3.4) {
          if (inDeep && oz < -4.2) continue;
          if (inCafe && oz < -4.78) continue;
          if (inGar && oz > 18.5) continue;
          if (notBack && oz > 67.2 && !isHalo) continue;
          if (oz < -44.12 && ez > 15) continue;
        }
        const x = data[j] - ex, y = data[j + 1] - ey, z = oz - ez;
        const d = x * fx + y * fy + z * fz;
        if (d < 0.022 - r || d > 235 + r || r < d * threshold) continue;
        if (!isHalo && r < 0.065 && d > 11) continue;
        if (!isHalo && r < 0.135 && d > 26 && data[j + 15] !== 9) continue;
        if (abs(x * rx + z * rz) * sx > d + r * sr || abs(x * ux + y * uy + z * uz) * sy > d + r * su) continue;
        if (
          r < 3.4 && oz > 25.299 && oz < 45.325 && data[j] < -1.48 && ex < -1.44 && ez > 25.31 && ez < 45.3 &&
          ((ey > 3.24 && data[j + 1] + r < 3.013) || (ey < 3.07 && data[j + 1] - r > 3.247))
        ) continue;
        if (count + 17 > visible.length) {
          const grown = new Float32Array(visible.length * 2);
          grown.set(visible);
          visible = grown;
        }
        visible[count] = data[j]; visible[count + 1] = data[j + 1]; visible[count + 2] = oz;
        visible[count + 3] = data[j + 3]; visible[count + 4] = data[j + 4]; visible[count + 5] = data[j + 5];
        visible[count + 6] = data[j + 6]; visible[count + 7] = data[j + 7]; visible[count + 8] = data[j + 8];
        visible[count + 9] = data[j + 9]; visible[count + 10] = data[j + 10]; visible[count + 11] = data[j + 11];
        visible[count + 12] = data[j + 12]; visible[count + 13] = data[j + 13]; visible[count + 14] = data[j + 14];
        visible[count + 15] = data[j + 15]; visible[count + 16] = data[j + 16];
        count += 17;
      }
      if (!count) continue;
      gl.bindVertexArray(cmd.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, cmd.instance);
      if (count > cmd.gpuCap) {
        cmd.gpuCap = min(data.length, max(count, cmd.gpuCap * 2));
        gl.bufferData(gl.ARRAY_BUFFER, cmd.gpuCap * 4, gl.DYNAMIC_DRAW);
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, visible, 0, count);
      if (kind !== 'a') {
        gl.enable(gl.BLEND);
        gl.depthMask(false);
        gl.blendFunc(gl.SRC_ALPHA, isHalo ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      }
      gl.drawElementsInstanced(gl.TRIANGLES, cmd.n, gl.UNSIGNED_SHORT, 0, count / 17);
    }
  }

  return {
    paint,
    walls,
    setDoor,
    setBackDoor,
    setBlanket,
    setOutlet,
    setZoneLight,
    setStairStep,
    setCurtain,
    setDog,
    outlets: world.outletSwitches,
    zoneSwitches: world.zoneSwitches,
    curtains: world.curtainBoxes,
  };
}
