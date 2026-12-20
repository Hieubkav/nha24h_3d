import { PI, sin, cos, min, max, abs, clamp, smoothPart, pulse } from './engine/math.js';
import { playCreak, playBark, playToneClick } from './engine/audio.js';
import { sceneCamera, updatePosition, getPlace } from './engine/collision.js';
import { loadAssets } from './engine/assets.js';
import { createRenderer } from './engine/renderer.js';
import { views } from './world/views.js';
import { planXY, drawPlan, clearPlan } from './ui/minimap.js';
import { initMenus } from './ui/menu.js';

const $ = id => document.getElementById(id);
const screen3d = $('space');
const stick = $('joy');
const knob = $('knob');
const panel = $('chooser');
const help = $('help');
const menu = $('menu');
const gentle = matchMedia('(prefers-reduced-motion: reduce)');
const app = document.documentElement;
const homeIndex = 19;

let pos3 = views[homeIndex].p.slice();
let place = homeIndex;
let zoom = 0;
let world3d = null;
let modal = null;
let appOK = false;
let cleanView = false;

let motionLamp = !gentle.matches;
let projectingOut = true;
let projectingIn = true;
let pourUntil = 0;
let doorTarget = 0;
let doorOpen = 0;
let backDoorTarget = 0;
let backDoorOpen = 0;
let blanketHung = true;
const zoneLight = [1, 1, 1];
const stairLitUntil = new Float64Array(18);
const curtainTarget = [1, 0, 0, 1, 1, 0, 1, 1];
const curtainVal = [1, 0, 0, 1, 1, 0, 1, 1];
let near = '';

let dogTime = 0;
let dogX = 1.05;
let dogZ = -2.05;
let dogYaw = 0;
let dogBarkUntil = 0;

const held = new Set();
const fingers = new Map();
let joystick = null;
let stickX = 0;
let stickY = 0;
let pinch = 0;

let lastTime = 0;
let requested = false;
let movingUntil = 0;
let alarm = 0;
let dim = 0;
let transition = null;
let lastHudKey = '';

const tickNow = () => performance.now();
const pad = x => String(x).padStart(2, '0');

const { groupList, buttons, headings, browse } = initMenus(views, {
  stopsEl: $('stops'),
  sectionsEl: $('sections'),
  drinksEl: $('drinks'),
  panel,
  onSelectView: i => jumpTo(i),
});

$('plan').onclick = e => {
  const r = $('plan').getBoundingClientRect();
  const s = min(r.width / 510, r.height / 1210);
  const px = 255 + (e.clientX - r.left - r.width * 0.5) / s;
  const py = 605 + (e.clientY - r.top - r.height * 0.5) / s;
  let target = views[0], dist = 1e8;
  for (const v of views) {
    const [u, w] = planXY(v.p[0], v.p[1], v.p[4]);
    const d = Math.hypot(px - u, py - w);
    if (d < dist) { target = v; dist = d; }
  }
  panel.close();
  jumpTo(target.i);
};

function updateHUD() {
  const v = views[place], onStair = pos3[4] === 2, up = pos3[4] === 1;
  const title = onStair ? 'Cầu thang' : v.t;
  if ($('spot').textContent !== title) {
    $('spot').textContent = title;
    $('area').textContent = (onStair ? 'Giữa hai tầng' : v.floor) + '  ·  ' + pad(place + 1) + ' / ' + views.length;
  }
  const down = up || (onStair && pos3[1] > 22.55);
  const [x, z] = pos3;
  near = '';
  if (abs(x + 1.25) < 2.95 && abs(z + 3.09) < 2.56 && !up) near = 'sheet';
  if (!up && Math.hypot(x - dogX, z - dogZ) < 2.25) near = 'paw';
  if (!up && x > 0.95 && x < 5.6 && z > -9.2 && z < -4.8) near = 'door';
  if (!up && [[4.55, 3.22], [-1.38, 22.36], [0, 46.5]].some(([a, b]) => Math.hypot(x - a, z - b) < 2.151)) near = 'drop';
  if (x > 1.586 && z > 49.51 && z < 60.25) near = 'projectOut';
  if (x > 1.586 && z >= 60.25 && z < 66.79) near = 'projectIn';
  if (!up && x > -2.6 && x < 1.2 && z > 64.2 && z < 69.0) near = 'backDoor';
  if (!up && z >= 68.6 && z < 75.2 && x > -4.2 && x < 4.5) near = 'laundry';
  if (!up && x > 5.4) {
    const zi = abs(z - 9.2) < 2.4 ? 0 : abs(z - 27.182) < 2.4 ? 1 : abs(z - 47.253) < 2.4 ? 2 : -1;
    if (zi >= 0) near = 'zone' + zi;
  }
  const actIcon = near ? (near.startsWith('project') ? 'project' : near === 'backDoor' ? 'door' : near.startsWith('zone') ? 'bulb' : near) : '';
  const actTxt = near
    ? (near === 'sheet' ? 'Xem thực đơn'
      : near === 'paw' ? 'Vuốt ve Tony'
      : near === 'door' ? (doorTarget > 0.5 ? 'Đóng cửa kho' : 'Mở cửa kho')
      : near === 'backDoor' ? (backDoorTarget > 0.5 ? 'Đóng cửa sân sau' : 'Mở cửa sân sau')
      : near === 'laundry' ? (blanketHung ? 'Thu mền vào giỏ' : 'Phơi mền lên sào')
      : near.startsWith('zone') ? ((zoneLight[+near[4]] ? 'Tắt đèn Gian ' : 'Bật đèn Gian ') + (+near[4] + 1))
      : near === 'drop' ? (pourUntil > tickNow() ? 'Đang rót…' : 'Rót nước')
      : near === 'projectOut' ? (projectingOut ? 'Tắt máy chiếu ngoài' : 'Bật máy chiếu ngoài')
      : (projectingIn ? 'Tắt máy chiếu phòng' : 'Bật máy chiếu phòng'))
    : '';
  const hKey = down + '|' + near + '|' + actTxt;
  if (hKey === lastHudKey) return;
  lastHudKey = hKey;
  $('stairText').textContent = down ? 'Xuống trệt' : 'Lên lầu';
  $('stairsvg').style.transform = down ? 'scaleX(-1)' : '';
  $('act').hidden = !near;
  if (near) {
    $('actIcon').setAttribute('href', '#' + actIcon);
    $('actText').textContent = actTxt;
  }
}

function openPanel(p) {
  if (!appOK || modal || transition) return;
  stopMotion();
  hideTip();
  modal = p;
  p.showModal();
  if (p === panel) {
    for (let i = 0; i < buttons.length; i++) buttons[i].setAttribute('aria-current', String(place === i));
    drawPlan($('plan'), pos3);
    browse(groupList.indexOf(views[place].floor));
    const b = buttons[place], lst = $('stops');
    if (b.getBoundingClientRect().bottom > lst.getBoundingClientRect().bottom) {
      lst.scrollTop = b.offsetTop - headings[0].offsetTop - lst.clientHeight * 0.4;
    }
  } else {
    p.querySelector('.scroll').scrollTop = 0;
  }
  requestFrame();
}

for (const p of [help, panel, menu]) {
  p.querySelector('[data-close]').onclick = () => p.close();
  p.onclose = () => {
    if (p === panel) clearPlan($('plan'));
    modal = null;
    screen3d.focus({ preventScroll: true });
    requestFrame();
  };
  p.onclick = e => {
    if (e.target !== p) return;
    const r = p.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) p.close();
  };
}

function toggleHud() {
  if (!appOK || modal || transition) return;
  stopMotion();
  hideTip();
  cleanView = !cleanView;
  $('hud').hidden = cleanView;
}
function hideTip() { $('hint').classList.add('gone'); }
function stopMotion() {
  held.clear();
  fingers.clear();
  pinch = 0;
  joystick = null;
  stickX = stickY = 0;
  knob.style.transform = '';
  stick.classList.remove('moving');
}
function jumpTo(i) {
  stopMotion();
  hideTip();
  cleanView = false;
  $('hud').hidden = false;
  transition = null;
  zoom = 0;
  pourUntil = 0;
  place = (i + views.length) % views.length;
  pos3 = views[place].p.slice();
  movingUntil = 0;
  dim = 0;
  updateHUD();
  requestFrame();
}
function useStairs() {
  if (transition) return;
  const down = pos3[4] === 1 || (pos3[4] === 2 && pos3[1] > 22.55);
  if (gentle.matches) { jumpTo(down ? 20 : 21); return; }
  stopMotion();
  hideTip();
  pourUntil = zoom = 0;
  const z = pos3[4] === 2 ? pos3[1] : down ? 26.312 : 18.88;
  pos3 = [-7.132, z, down ? PI : 0, down ? -0.51 : 0.273, z >= 25.25 ? 1 : z < 19.85 ? 0 : 2];
  transition = { down, z, at: tickNow(), to: down ? 18.644 : 26.368 };
  requestFrame();
}

function makeRay(cx, cy) {
  const r = screen3d.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  const nx = ((cx - r.left) / r.width) * 2 - 1;
  const ny = 1 - ((cy - r.top) / r.height) * 2;
  const [ex, ey, ez, rx, ry, rz, ux, uy, uz, fx, fy, fz, sx, sy] = sceneCamera(pos3, r.width, r.height, zoom);
  let dx = fx + rx * (nx / sx) + ux * (ny / sy);
  let dy = fy + ry * (nx / sx) + uy * (ny / sy);
  let dz = fz + rz * (nx / sx) + uz * (ny / sy);
  const L = Math.hypot(dx, dy, dz);
  return [ex, ey, ez, dx / L, dy / L, dz / L];
}

function hitBox(ray, box, maxT) {
  const [ex, ey, ez, dx, dy, dz] = ray;
  let tmin = 0, tmax = maxT;
  for (const [o, d, lo, hi] of [[ex, dx, box[0], box[1]], [ey, dy, box[2], box[3]], [ez, dz, box[4], box[5]]]) {
    if (abs(d) < 1e-6) { if (o < lo || o > hi) return -1; }
    else {
      let t1 = (lo - o) / d, t2 = (hi - o) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = max(tmin, t1);
      tmax = min(tmax, t2);
      if (tmin > tmax) return -1;
    }
  }
  return tmax > 0 ? tmin : -1;
}

function petDog() { dogBarkUntil = tickNow() + 2600; playBark(); hideTip(); requestFrame(); }
function toggleDoor() { doorTarget = doorTarget > 0.5 ? 0 : 1; playCreak(doorTarget > 0.5); hideTip(); updateHUD(); requestFrame(); }
function toggleBackDoor() { backDoorTarget = backDoorTarget > 0.5 ? 0 : 1; playToneClick(backDoorTarget > 0.5 ? 520 : 360, 0.09, 0.18); hideTip(); updateHUD(); requestFrame(); }
function toggleBlanket() { blanketHung = !blanketHung; world3d.setBlanket(blanketHung); playToneClick(blanketHung ? 320 : 240, 0.11, 0.14); hideTip(); updateHUD(); requestFrame(); }
function toggleZoneLight(zi) { zoneLight[zi] = zoneLight[zi] ? 0 : 1; world3d.setZoneLight(zi, !!zoneLight[zi]); playToneClick(zoneLight[zi] ? 1280 : 820, 0.032, 0.24); hideTip(); updateHUD(); requestFrame(); }
function toggleCurtain(ci) { curtainTarget[ci] = curtainTarget[ci] > 0.5 ? 0 : 1; playToneClick(curtainTarget[ci] > 0.5 ? 310 : 430, 0.12, 0.14); hideTip(); requestFrame(); }

function hitDog(cx, cy) {
  if (!appOK || pos3[4] !== 0) return false;
  const ray = makeRay(cx, cy);
  if (!ray) return false;
  const [ex, ey, ez, dx, dy, dz] = ray;
  const t = (dogX - ex) * dx + (0.22 - ey) * dy + (dogZ - ez) * dz;
  if (t < 0 || t > 14) return false;
  const px = ex + dx * t - dogX, py = ey + dy * t - 0.22, pz = ez + dz * t - dogZ;
  return px * px + py * py + pz * pz < 0.36 * 0.36;
}
function hitCurtain(cx, cy) {
  if (!appOK || !world3d?.curtains) return -1;
  const ray = makeRay(cx, cy);
  if (!ray) return -1;
  let best = -1, bestT = 14;
  for (let i = 0; i < world3d.curtains.length; i++) {
    const cb = world3d.curtains[i];
    if (!cb) continue;
    const w = 0.35 + 1.75 * curtainVal[i];
    const t = hitBox(ray, [cb.x - 0.16, cb.x + 0.16, cb.y - 1.32, cb.y + 1.32, cb.za - 0.08, cb.za + w + 0.10], bestT);
    if (t >= 0 && t < bestT) { best = i; bestT = t; }
  }
  return best;
}
function hitBackDoor(cx, cy) {
  if (!appOK || pos3[4] !== 0) return false;
  const ray = makeRay(cx, cy);
  if (!ray) return false;
  const t = hitBox(ray, [-1.52, -0.10, 0, 2.85, 66.62, 67.00 + backDoorOpen * 1.28], 12);
  return t >= 0 && t < 11;
}
function hitBlanket(cx, cy) {
  if (!appOK || pos3[4] !== 0 || pos3[1] < 65.0) return false;
  const ray = makeRay(cx, cy);
  if (!ray) return false;
  const [ex, ey, ez, dx, dy, dz] = ray;
  const [tx, ty, tz, rad] = blanketHung ? [0.75, 1.42, 70.55, 0.82] : [2.95, 0.36, 69.55, 0.58];
  const t = (tx - ex) * dx + (ty - ey) * dy + (tz - ez) * dz;
  if (t < 0 || t > 10) return false;
  const px = ex + dx * t - tx, py = ey + dy * t - ty, pz = ez + dz * t - tz;
  return px * px + py * py + pz * pz < rad * rad;
}
function hitOutlet(cx, cy) {
  if (!appOK || !world3d?.outlets) return -1;
  const ray = makeRay(cx, cy);
  if (!ray) return -1;
  const [ex, ey, ez, dx, dy, dz] = ray;
  let best = -1, bestT = 4.5;
  for (let i = 0; i < world3d.outlets.length; i++) {
    const sw = world3d.outlets[i];
    const t = (sw.x - ex) * dx + (sw.y - ey) * dy + (sw.z - ez) * dz;
    if (t < 0.1 || t > bestT) continue;
    const px = ex + dx * t - sw.x, py = ey + dy * t - sw.y, pz = ez + dz * t - sw.z;
    if (px * px + py * py + pz * pz < 0.14 * 0.14) { best = i; bestT = t; }
  }
  return best;
}
function hitZoneSwitch(cx, cy) {
  if (!appOK || !world3d?.zoneSwitches) return -1;
  const ray = makeRay(cx, cy);
  if (!ray) return -1;
  const [ex, ey, ez, dx, dy, dz] = ray;
  let best = -1, bestT = 7.5;
  for (let i = 0; i < world3d.zoneSwitches.length; i++) {
    const sw = world3d.zoneSwitches[i];
    if (!sw) continue;
    const t = (sw.x - ex) * dx + (sw.y - ey) * dy + (sw.z - ez) * dz;
    if (t < 0.1 || t > bestT) continue;
    const px = ex + dx * t - sw.x, py = ey + dy * t - sw.y, pz = ez + dz * t - sw.z;
    if (px * px + py * py + pz * pz < 0.24 * 0.24) { best = i; bestT = t; }
  }
  return best;
}
function hitDoor(cx, cy) {
  if (!appOK || pos3[4] !== 0) return false;
  const ray = makeRay(cx, cy);
  if (!ray) return false;
  const t = hitBox(ray, [3.90, 4.28 + doorOpen * 1.12, 0, 2.42, -7.62, -6.38], 15);
  return t >= 0 && t < 14;
}

function interact() {
  if (transition || !near || modal) return;
  if (near === 'sheet') { openPanel(menu); return; }
  if (near === 'paw') { petDog(); return; }
  if (near === 'door') { toggleDoor(); return; }
  if (near === 'backDoor') { toggleBackDoor(); return; }
  if (near === 'laundry') { toggleBlanket(); return; }
  if (near.startsWith('zone')) { toggleZoneLight(+near[4]); return; }
  if (near === 'drop') pourUntil = tickNow() + 2550;
  if (near === 'projectOut') projectingOut = !projectingOut;
  if (near === 'projectIn') projectingIn = !projectingIn;
  updateHUD();
  requestFrame();
}

function requestFrame() {
  if (!requested && appOK && !document.hidden) {
    requested = true;
    requestAnimationFrame(frame);
  }
}
function activeInput() {
  movingUntil = tickNow() + 142;
  requestFrame();
  hideTip();
}

function frame(now) {
  requested = false;
  if (!appOK || document.hidden) return;
  const dt = clamp((now - lastTime) / 1000, 0.001, 0.065);
  lastTime = now;
  let moving = false;

  if (transition) {
    const { down, z, at, to } = transition;
    const a = clamp((now - at) / 1820, 0, 1), u = a * a * (3 - 2 * a);
    const dest = z + (to - z) * u;
    pos3 = updatePosition(pos3, world3d.walls, 0, dest - pos3[1]);
    pos3[3] = (down ? -0.512 : 0.279) * (1 - smoothPart(u, 0.53, 1)) - 0.07 * u;
    if (!down) pos3[2] = 0.784 * smoothPart(u, 0.76, 1);
    if (a >= 1) { transition = null; if (!down) pos3[3] = -0.106; }
    moving = true;
  } else if (!modal) {
    const k = code => held.has(code) ? 1 : 0;
    const z = clamp(k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown') + stickY, -1, 1);
    const x = clamp(k('KeyD') - k('KeyA') + stickX, -1, 1);
    const a = k('ArrowRight') - k('ArrowLeft');
    const b = k('PageUp') - k('PageDown');
    moving = !!(x || z || a || b);
    if (moving) {
      pos3[2] += a * dt * 1.77;
      pos3[3] = clamp(pos3[3] + b * dt * 1.19, -1.345, 1.345);
      const d = dt * (held.has('ShiftLeft') || held.has('ShiftRight') ? 5.98 : 3.12) / max(1, Math.hypot(x, z));
      const c = cos(pos3[2]), s = sin(pos3[2]);
      pos3 = updatePosition(pos3, world3d.walls, d * (c * x + s * z), d * (c * z - s * x), doorOpen, backDoorOpen);
    }
  }

  let doorAnim = abs(doorOpen - doorTarget) > 0.001;
  if (doorAnim) {
    const step = dt * 1.08;
    doorOpen = doorOpen < doorTarget ? min(doorTarget, doorOpen + step) : max(doorTarget, doorOpen - step);
    world3d.setDoor(doorOpen * doorOpen * (3 - 2 * doorOpen));
    doorAnim = abs(doorOpen - doorTarget) > 0.001;
  }

  let backDoorAnim = abs(backDoorOpen - backDoorTarget) > 0.001;
  if (backDoorAnim) {
    const step = dt * 1.35;
    backDoorOpen = backDoorOpen < backDoorTarget ? min(backDoorTarget, backDoorOpen + step) : max(backDoorTarget, backDoorOpen - step);
    world3d.setBackDoor(backDoorOpen * backDoorOpen * (3 - 2 * backDoorOpen));
    backDoorAnim = abs(backDoorOpen - backDoorTarget) > 0.001;
  }

  if (pos3[4] === 2 || (pos3[0] < -5.7 && pos3[1] > 18.6 && pos3[1] < 26.4)) {
    const cur = Math.round((pos3[1] - 19.85) / 0.3);
    for (let j = max(0, cur - 1); j <= min(17, cur + 3); j++) stairLitUntil[j] = now + 3000;
  }
  let stairAnim = false;
  for (let j = 0; j < 18; j++) {
    const rem = stairLitUntil[j] - now;
    if (rem > 0) { world3d.setStairStep(j, clamp(rem / 550, 0, 1)); stairAnim = true; }
    else if (stairLitUntil[j] > 0) { world3d.setStairStep(j, 0); stairLitUntil[j] = 0; }
  }

  let curtainAnim = false;
  for (let ci = 0; ci < 8; ci++) {
    if (abs(curtainVal[ci] - curtainTarget[ci]) > 0.001) {
      const step = dt * 1.65;
      curtainVal[ci] = curtainVal[ci] < curtainTarget[ci] ? min(curtainTarget[ci], curtainVal[ci] + step) : max(curtainTarget[ci], curtainVal[ci] - step);
      world3d.setCurtain(ci, curtainVal[ci] * curtainVal[ci] * (3 - 2 * curtainVal[ci]));
      if (abs(curtainVal[ci] - curtainTarget[ci]) > 0.001) curtainAnim = true;
    }
  }

  const dogNear = pos3[4] === 0 && pos3[1] > -12 && pos3[1] < 8 && Math.hypot(pos3[0] - dogX, pos3[1] - dogZ) < 12;
  const barking = now < dogBarkUntil;
  if (dogNear || barking) {
    let wag, stride, hopY, barkAmt = 0;
    if (barking) {
      const bt = (dogBarkUntil - now) / 1000, el = 2.6 - bt;
      const targetYaw = Math.atan2(pos3[0] - dogX, pos3[1] - dogZ);
      const diff = Math.atan2(sin(targetYaw - dogYaw), cos(targetYaw - dogYaw));
      dogYaw += diff * min(1, dt * 10);
      wag = sin(el * 42) * 0.74;
      stride = 0;
      hopY = el < 0.85 ? max(0, sin(el * 12.5)) * 0.085 : abs(sin(el * 9)) * 0.02;
      barkAmt = el < 0.75 ? max(0, sin(el * 24)) : 0.25;
    } else {
      dogTime += dt;
      const a = dogTime * 0.55;
      const nx = 1.05 + 1.05 * sin(a), nz = -2.05 + 0.62 * sin(a * 2);
      const vx = nx - dogX, vz = nz - dogZ;
      if (Math.hypot(vx, vz) > 1e-5) {
        const targetYaw = Math.atan2(vx, vz);
        const diff = Math.atan2(sin(targetYaw - dogYaw), cos(targetYaw - dogYaw));
        dogYaw += diff * min(1, dt * 8);
      }
      dogX = nx;
      dogZ = nz;
      stride = sin(dogTime * 11.5);
      wag = sin(dogTime * 11) * 0.30;
      hopY = abs(sin(dogTime * 11.5)) * 0.026;
    }
    world3d.setDog(dogX, hopY, dogZ, dogYaw, stride, wag, barkAmt);
  }

  if (moving) { place = getPlace(pos3); movingUntil = now + 142; }
  if (pourUntil && now >= pourUntil) pourUntil = 0;
  const lamp = motionLamp && pos3[0] < -4.5 && pos3[1] > 20.5 && pos3[1] < 28.5 && pos3[4] === 0;
  if (lamp && !modal) {
    const phase = now % 2590;
    dim = 0.59 * max(pulse(phase, 245, 517), pulse(phase, 940, 1149), pulse(phase, 1760, 2190));
  } else dim = 0;

  const fast = moving || doorAnim || backDoorAnim || curtainAnim || now < movingUntil;
  world3d.paint(pos3, zoom, fast, [dim, projectingOut ? 0 : 1, pourUntil ? 1 : 0, projectingIn ? 0 : 1], now, zoneLight);
  updateHUD();
  clearTimeout(alarm);
  if ((fast || dogNear || barking || stairAnim || curtainAnim) && !modal) requestFrame();
  else if ((lamp || pourUntil) && !modal) alarm = setTimeout(requestFrame, lamp ? 77 : max(1, pourUntil - now + 2));
}

function refreshMotion() { $('flicker').setAttribute('aria-checked', String(motionLamp)); requestFrame(); }
$('flicker').onclick = () => { motionLamp = !motionLamp; refreshMotion(); };
const lowRamMode = (() => { try { return localStorage.getItem('nha_low_ram') === '1'; } catch { return false; } })();
$('lowram').setAttribute('aria-checked', String(lowRamMode));
$('lowram').onclick = () => {
  try { localStorage.setItem('nha_low_ram', lowRamMode ? '0' : '1'); } catch {}
  location.reload();
};
gentle.addEventListener?.('change', () => { if (gentle.matches) { motionLamp = false; refreshMotion(); } });
$('act').onclick = interact;
$('home').onclick = () => jumpTo(homeIndex);
$('stairs').onclick = useStairs;
$('next').onclick = () => jumpTo(place + 1);
$('prev').onclick = () => jumpTo(place - 1);
$('jump').onclick = $('where').onclick = () => openPanel(panel);
$('guide').onclick = () => openPanel(help);

function fullChange() {
  const active = document.fullscreenElement || document.webkitFullscreenElement;
  $('fulluse').setAttribute('href', active ? '#exit-icon' : '#full-icon');
  $('full').title = active ? 'Thoát toàn màn hình' : 'Toàn màn hình';
  $('full').setAttribute('aria-label', $('full').title);
  requestFrame();
}
if (!app.requestFullscreen && !app.webkitRequestFullscreen) $('full').hidden = true;
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else await (app.requestFullscreen || app.webkitRequestFullscreen).call(app);
  } catch (e) { $('full').hidden = true; }
  fullChange();
};
for (const name of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(name, fullChange);

function pointDistance() {
  if (fingers.size !== 2) return 0;
  const [a, b] = fingers.values();
  return Math.hypot(a.x - b.x, a.y - b.y);
}
screen3d.onpointerdown = e => {
  if (!appOK || modal || e.button !== 0 || fingers.size >= 2) return;
  if (transition) transition = null;
  e.preventDefault();
  screen3d.focus({ preventScroll: true });
  screen3d.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, at: tickNow(), path: joystick === null ? 0 : 10 });
  if (fingers.size > 1) for (const f of fingers.values()) f.path = 20;
  pinch = pointDistance();
};
screen3d.onpointermove = e => {
  const f = fingers.get(e.pointerId);
  if (!f) {
    if (!modal && e.pointerType === 'mouse') {
      screen3d.style.cursor = (
        hitDog(e.clientX, e.clientY) || hitDoor(e.clientX, e.clientY) || hitBackDoor(e.clientX, e.clientY) ||
        hitBlanket(e.clientX, e.clientY) || hitOutlet(e.clientX, e.clientY) >= 0 ||
        hitZoneSwitch(e.clientX, e.clientY) >= 0 || hitCurtain(e.clientX, e.clientY) >= 0
      ) ? 'pointer' : '';
    }
    return;
  }
  if (modal) return;
  const dx = e.clientX - f.x, dy = e.clientY - f.y;
  f.x = e.clientX;
  f.y = e.clientY;
  f.path += Math.hypot(dx, dy);
  if (fingers.size === 2) {
    const d = pointDistance();
    if (d > 8 && pinch > 8) zoom = clamp(zoom + Math.log(d / pinch) / Math.log(1.13), -2, 6);
    pinch = d;
  } else {
    const divisor = Math.pow(1.13, zoom) * clamp(min(screen3d.clientWidth, screen3d.clientHeight), 361, 936);
    pos3[2] -= dx * (e.pointerType === 'mouse' ? 2.61 : 2.16) / divisor;
    pos3[3] = clamp(pos3[3] + dy * 1.987 / divisor, -1.35, 1.35);
  }
  activeInput();
};

function endPan(e) {
  const tap = fingers.get(e.pointerId);
  if (fingers.delete(e.pointerId)) {
    if (e.type === 'pointerup' && tap.path < 5 && tickNow() - tap.at < 300 && joystick === null && !held.size) {
      const zSw = hitZoneSwitch(e.clientX, e.clientY);
      const oSw = zSw < 0 ? hitOutlet(e.clientX, e.clientY) : -1;
      const cIdx = zSw < 0 && oSw < 0 ? hitCurtain(e.clientX, e.clientY) : -1;
      if (zSw >= 0) toggleZoneLight(zSw);
      else if (oSw >= 0) {
        const sw = world3d.outlets[oSw];
        world3d.setOutlet(oSw, !sw.on);
        playToneClick(sw.on ? 1450 : 920, 0.028, 0.24);
        requestFrame();
      } else if (cIdx >= 0) toggleCurtain(cIdx);
      else if (hitDog(e.clientX, e.clientY)) petDog();
      else if (hitDoor(e.clientX, e.clientY)) toggleDoor();
      else if (hitBackDoor(e.clientX, e.clientY)) toggleBackDoor();
      else if (hitBlanket(e.clientX, e.clientY)) toggleBlanket();
      else toggleHud();
    }
    pinch = pointDistance();
    requestFrame();
  }
}
screen3d.onpointerup = screen3d.onpointercancel = screen3d.onlostpointercapture = endPan;

screen3d.addEventListener('wheel', e => {
  if (modal || transition) return;
  e.preventDefault();
  zoom = clamp(zoom - clamp(e.deltaY * (e.deltaMode ? 0.172 : 0.0076), -1, 1), -2, 6);
  activeInput();
}, { passive: false });

function steer(e) {
  if (e.pointerId !== joystick) return;
  const r = stick.getBoundingClientRect();
  const x = e.clientX - r.left - r.width * 0.5;
  const y = e.clientY - r.top - r.height * 0.5;
  const radius = r.width * 0.29;
  const l = Math.hypot(x, y), k = max(radius, l);
  stickX = l < 5 ? 0 : x / k;
  stickY = l < 5 ? 0 : -y / k;
  knob.style.transform = 'translate(' + (stickX * radius) + 'px,' + (-stickY * radius) + 'px)';
  activeInput();
}
stick.onpointerdown = e => {
  if (!appOK || joystick !== null || e.button !== 0 || modal) return;
  transition = null;
  e.preventDefault();
  joystick = e.pointerId;
  stick.setPointerCapture(joystick);
  stick.classList.add('moving');
  steer(e);
};
stick.onpointermove = steer;
function release(e) {
  if (e.pointerId !== joystick) return;
  joystick = null;
  stickX = stickY = 0;
  stick.classList.remove('moving');
  knob.style.transform = '';
  requestFrame();
}
stick.onpointerup = stick.onpointercancel = stick.onlostpointercapture = release;

const keys = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'ShiftLeft', 'ShiftRight'];
window.addEventListener('keydown', e => {
  if (!appOK || e.ctrlKey || e.metaKey || e.altKey || modal) return;
  if (keys.includes(e.code)) {
    if (!e.code.startsWith('Shift')) { e.preventDefault(); transition = null; activeInput(); }
    held.add(e.code);
    return;
  }
  if (!e.repeat) {
    if (e.code === 'KeyM') openPanel(panel);
    if (e.code === 'KeyE') interact();
    if (e.code === 'KeyH' || (e.code === 'Escape' && cleanView)) toggleHud();
    if (e.code === 'KeyR') jumpTo(place);
    if (e.code === 'F1') { e.preventDefault(); openPanel(help); }
    if (e.code === 'Home') { e.preventDefault(); jumpTo(homeIndex); }
    if (e.code === 'Digit0') { zoom = 0; requestFrame(); }
    if (e.code === 'BracketRight') jumpTo(place + 1);
    if (e.code === 'BracketLeft') jumpTo(place - 1);
  }
});
window.addEventListener('keyup', e => held.delete(e.code));
window.addEventListener('blur', stopMotion);
document.addEventListener('visibilitychange', () => { if (document.hidden) stopMotion(); else requestFrame(); });
for (const ev of ['resize', 'orientationchange', 'pageshow']) window.addEventListener(ev, requestFrame);
if (window.visualViewport) window.visualViewport.addEventListener('resize', requestFrame);
if (window.ResizeObserver) new ResizeObserver(requestFrame).observe(screen3d);
screen3d.oncontextmenu = stick.oncontextmenu = e => e.preventDefault();

function failCamera(message) {
  appOK = false;
  stopMotion();
  $('splash').hidden = false;
  $('line').hidden = true;
  $('boot').textContent = message;
  $('hud').hidden = true;
  $('retry').hidden = false;
}
$('retry').onclick = () => location.reload();
screen3d.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  failCamera('Kết nối đồ họa bị gián đoạn. Đang mở lại không gian 3D…');
});
screen3d.addEventListener('webglcontextrestored', () => {
  requested = false;
  boot();
});

async function boot() {
  try {
    const assets = await loadAssets();
    cleanView = false;
    world3d = createRenderer(screen3d, assets, { lowRam: lowRamMode });
    // Free decoded reference Image objects immediately after GPU texture upload
    for (let i = 0; i < assets.length; i++) {
      if (assets[i]) assets[i].src = '';
      assets[i] = null;
    }
    world3d.setDog(dogX, 0, dogZ, dogYaw, 0, 0, 0);
    for (let ci = 0; ci < 8; ci++) world3d.setCurtain(ci, curtainVal[ci]);
    world3d.paint(pos3, zoom, false, [0, projectingOut ? 0 : 1, 0, projectingIn ? 0 : 1], 0, zoneLight);
    appOK = true;
    updateHUD();
    $('splash').hidden = true;
    $('hud').hidden = false;
    refreshMotion();
    setTimeout(hideTip, 6900);
  } catch (error) {
    console.error(error);
    failCamera('Cần WebGL 2 để xem quán. Hãy mở tệp trong Chrome, Safari hoặc Edge có bật tăng tốc đồ họa.');
  }
}

boot();
