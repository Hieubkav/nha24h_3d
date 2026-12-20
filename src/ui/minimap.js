import { PI, clamp } from '../engine/math.js';

export function planXY(x, z, l) {
  return [l === 1 ? 475 + x * 11 : 190 + x * 11, 720 - z * 8.4];
}

export function clearPlan(canvas) {
  canvas.width = 0;
  canvas.height = 0;
}

export function drawPlan(canvas, pos3) {
  if (canvas.width !== 510 || canvas.height !== 1210) {
    canvas.width = 510;
    canvas.height = 1210;
  }
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, 510, 1210);
  const fill = (x, y, w, h, co) => { c.fillStyle = co; c.fillRect(x, y, w, h); };
  const rect = (x1, z1, x2, z2, col, l = 0) => {
    const [x, y] = planXY(x1, z2, l);
    fill(x, y, (x2 - x1) * 11, (z2 - z1) * 8.4, col);
  };
  const txt = (t, x, y, co = '#eadac4', size = 24) => {
    c.fillStyle = co;
    c.font = '500 ' + size + 'px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText(t, x, y);
  };

  rect(-11.56, -44, 4.02, 0, '#444440');
  rect(4.02, -4.5, 8.2, 0, '#444440');
  rect(-4.52, 0, 8.2, 15.55, '#514d45');
  rect(-8.2, 15.55, 8.2, 66.8, '#514d45');
  rect(-8.2, 66.8, 8.2, 75.5, '#353f4d');
  rect(-13.45, 19.8, -8.19, 28.6, '#70675b');
  rect(-7.97, 2.55, -4.51, 15.65, '#91694e');
  rect(-8.2, 25.25, -1.43, 45.4, '#514d45', 1);

  for (const z of [0, 19.85, 25.25, 45.4, 60.34, 66.8]) rect(-8.2, z, 8.2, z + 0.135, '#ad9372');
  for (const x of [-10.38, -5.4, 0]) {
    for (let i = 0; i < 10; i++) rect(x - 0.96, -20.81 + i * 1.404, x + 0.96, -20.103 + i * 1.404, '#867e74');
  }
  for (let t = 0; t < 9; t++) rect(-8.12, 20.179 + t * 0.546, -6.174, 20.45 + t * 0.546, '#edaf78');

  const tableRows = [
    [2, 6.9, 2.344, 6],
    [6, 9.244, 2.344, 5],
    ...[-5.18, -2.28, 1.35, 4.23, 7.08].map(x => [x, 26.82, 2.34, 8]),
    ...[-6.61, -3.3, 0, 3.31, 6.61].map(x => [x, 49.22, 2.31, 5]),
  ];
  for (const [x, z, d, n] of tableRows) {
    for (let j = 0; j < n; j++) rect(x - 0.97, z + j * d - 0.52, x + 0.97, z + j * d + 0.52, '#afa38e');
  }

  rect(-8.12, 25.95, -7.05, 44.3, '#eed0a2');
  rect(-2.18, 2.44, -1.18, 15.72, '#eed0a2');
  rect(-7.39, -4.46, -0.874, -3.75, '#c0976b');
  rect(-1.59, -3.72, -0.89, -1.59, '#c0976b');
  rect(4.39, -3.785, 7.93, -0.447, '#877358');
  rect(4.1, -11.4, 11.5, -4.55, '#b19778');
  rect(-0.44, 45.17, 0.44, 47.83, '#94b4ac');
  rect(3.22, 2.78, 5.88, 3.66, '#94b4ac');
  rect(-1.82, 21, -0.95, 23.75, '#94b4ac');
  rect(1.585, 60.41, 8.2, 66.8, '#b08363');

  for (let i = 0; i < 7; i++) rect(-7.83, 27.49 + i * 2.47, -5.68, 28.447 + i * 2.47, '#afa38e', 1);
  for (const i of [-4.45, -3.65]) rect(i, 26.744, i + 0.714, 43.961, '#eac697', 1);

  for (const [t, z] of [['Sân sau', 71.2], ['Phòng học', 63.2], ['Gian 3', 52.86], ['Cầu thang', 22.04], ['Gian 1', 11.9], ['Bãi xe', -23.6]]) {
    txt(t, 391, 726 - z * 8.4);
  }
  txt('Gian 2', 192, 435);
  txt('Lầu', 426, 422);
  txt('WC', 72, 510, '#ffe2ad', 19);
  fill(0, 1115, 510, 3, '#7e786d');
  txt('Đường 3 Tháng 2', 255, 1175, '#b5a99a', 24);

  const [px, py] = planXY(pos3[0], pos3[1], pos3[4]);
  c.save();
  c.translate(clamp(px, 16, 492), clamp(py, 16, 1193));
  c.rotate(pos3[2]);
  c.fillStyle = '#ffdba544';
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(-26, -47);
  c.lineTo(26, -47);
  c.fill();
  c.fillStyle = '#ffd493';
  c.strokeStyle = '#3d3025';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, 0, 12, 0, 2 * PI);
  c.fill();
  c.stroke();
  c.restore();
}
