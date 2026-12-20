import { PI, abs } from './math.js';

export function createPlacardTexture(makeCanvas) {
  const placard = makeCanvas(1024, 1024);
  const D = placard.getContext('2d');
  const label = (t, x, y, px, col, fam = 'Arial, "DejaVu Sans", sans-serif') => {
    D.fillStyle = col;
    D.font = px + 'px ' + fam;
    D.fillText(t, x, y);
  };
  const logo = (x, y, w, col) => {
    D.fillStyle = col;
    for (let i = 0; i < 9; i++) {
      const h = w * (0.74 - abs(i - 4) * 0.095);
      D.fillRect(x + i * w / 9, y - h, i === 4 ? w / 10 : w / 12, h);
    }
  };
  D.fillStyle = '#080c14';
  D.fillRect(0, 0, 1024, 240);
  logo(48, 182, 160, '#fffcf0');
  label('nhà.', 250, 182, 157, '#fff9ec');
  label('2 4 h c o f f e e', 596, 162, 53, '#fff9ee');
  D.fillStyle = '#393638';
  D.fillRect(550, 0, 3, 238);
  D.fillStyle = '#f7eddb';
  D.fillRect(0, 256, 1024, 680);
  logo(44, 443, 175, '#47312b');
  label('nhà.', 49, 495, 53, '#36241d');
  label('24hcoffee', 148, 495, 20, '#36241d');
  label('M E N U', 317, 332, 53, '#453227');
  const words = [
    ['MATCHA', 'Matcha latte', 'Matcha đậu đỏ', 'Matcha sữa đào', 'Hoa nhài matcha', 'Xiêm sen matcha', 'LATTE', 'Épresso latte', 'Chocolate latte', 'Khoai môn latte'],
    ['SIGNATURE', 'Cốt dừa đá xay', 'BEST SELLER', 'Rễ tranh hạt sen', 'Rễ tranh thảo mộc', 'LEAF & MILK', 'Nhài sữa sen tím', 'Nhài sữa cookies', 'Nhài sữa kem dừa', 'COFFEE', 'Đen đá', 'Nâu đá', 'Bạc xỉu'],
    ['NHÀ TEA', 'Hồng trà topping', 'Ổi hồng', 'Vải tươi', 'Thơm đác', 'Hạ sen tuyết', 'Thanh nhãn lá nếp', 'TOPPING', 'Trân châu', 'Kem sữa', 'NOODLE', 'Mì hộp', 'Mì ly'],
  ];
  words.forEach((a, i) =>
    a.forEach((t, j) => {
      const cap = t.toUpperCase() === t;
      const b = i ? 405 : 566;
      label(t, 40 + i * 328, b + 39 * j, cap ? 29 : 23, '#48332b');
      if (cap) D.fillRect(40 + i * 328, b + 39 * j + 6, 266, 1.5);
    })
  );
  D.fillStyle = '#222427';
  D.fillRect(0, 944, 1024, 80);
  label('↶     Đ I Ể M    Q U A Y    Đ Ầ U    X E', 54, 1006, 47, '#fcf5e8');
  return placard;
}

export function createBaristaTexture(makeCanvas) {
  const baristaTex = makeCanvas(512, 512);
  const bc = baristaTex.getContext('2d');
  // Left half (0..256): soft painted Vietnamese portrait face
  {
    const g = bc.createRadialGradient(128, 242, 22, 128, 256, 168);
    g.addColorStop(0, '#e5bca5');
    g.addColorStop(0.58, '#d6a58c');
    g.addColorStop(1, '#c28e76');
    bc.fillStyle = g;
    bc.fillRect(0, 0, 256, 512);
    for (const cx of [66, 190]) {
      const bg = bc.createRadialGradient(cx, 286, 4, cx, 286, 38);
      bg.addColorStop(0, 'rgba(218,120,114,.30)');
      bg.addColorStop(1, 'rgba(218,120,114,0)');
      bc.fillStyle = bg;
      bc.beginPath();
      bc.arc(cx, 286, 38, 0, PI * 2);
      bc.fill();
    }
    const ng = bc.createLinearGradient(120, 218, 136, 288);
    ng.addColorStop(0, 'rgba(255,236,222,.34)');
    ng.addColorStop(1, 'rgba(255,236,222,.08)');
    bc.fillStyle = ng;
    bc.beginPath();
    bc.ellipse(128, 258, 7, 32, 0, 0, PI * 2);
    bc.fill();
    bc.fillStyle = 'rgba(155,96,78,.20)';
    bc.beginPath();
    bc.ellipse(128, 295, 12, 5.5, 0, 0, PI * 2);
    bc.fill();
    for (const s of [-1, 1]) {
      bc.fillStyle = 'rgba(110,64,52,.22)';
      bc.beginPath();
      bc.ellipse(128 + s * 6.2, 295.5, 3, 1.6, s * 0.2, 0, PI * 2);
      bc.fill();
    }
    for (const s of [-1, 1]) {
      const ex = 128 + s * 48, ey = 232;
      bc.strokeStyle = 'rgba(42,28,23,.82)';
      bc.lineWidth = 4.6;
      bc.lineCap = 'round';
      bc.beginPath();
      bc.moveTo(ex - s * 26, ey - 28);
      bc.quadraticCurveTo(ex + s * 2, ey - 36, ex + s * 28, ey - 24);
      bc.stroke();
      bc.strokeStyle = 'rgba(135,86,70,.42)';
      bc.lineWidth = 1.8;
      bc.beginPath();
      bc.moveTo(ex - s * 22, ey - 11);
      bc.quadraticCurveTo(ex, ey - 20, ex + s * 24, ey - 10);
      bc.stroke();
      bc.fillStyle = '#f7f0ec';
      bc.beginPath();
      bc.moveTo(ex - s * 23, ey + 1);
      bc.quadraticCurveTo(ex, ey - 14, ex + s * 24, ey);
      bc.quadraticCurveTo(ex, ey + 11, ex - s * 23, ey + 1);
      bc.fill();
      bc.save();
      bc.clip();
      const ig = bc.createRadialGradient(ex, ey + 1, 2, ex, ey, 13.5);
      ig.addColorStop(0, '#160d0b');
      ig.addColorStop(0.58, '#35201a');
      ig.addColorStop(1, '#140b09');
      bc.fillStyle = ig;
      bc.beginPath();
      bc.arc(ex, ey, 13.2, 0, PI * 2);
      bc.fill();
      bc.fillStyle = 'rgba(255,252,248,.92)';
      bc.beginPath();
      bc.arc(ex - 4, ey - 4, 3.1, 0, PI * 2);
      bc.fill();
      bc.fillStyle = 'rgba(255,244,235,.45)';
      bc.beginPath();
      bc.arc(ex + 4.2, ey + 3.2, 1.5, 0, PI * 2);
      bc.fill();
      bc.restore();
      bc.strokeStyle = '#1a110f';
      bc.lineWidth = 3.6;
      bc.lineCap = 'round';
      bc.beginPath();
      bc.moveTo(ex - s * 23, ey + 1);
      bc.quadraticCurveTo(ex, ey - 14.5, ex + s * 27, ey - 2);
      bc.stroke();
      bc.strokeStyle = 'rgba(80,52,42,.32)';
      bc.lineWidth = 1.4;
      bc.beginPath();
      bc.moveTo(ex - s * 18, ey + 4);
      bc.quadraticCurveTo(ex, ey + 10.5, ex + s * 20, ey + 3);
      bc.stroke();
    }
    bc.fillStyle = '#c96a67';
    bc.beginPath();
    bc.moveTo(96, 336);
    bc.quadraticCurveTo(114, 323, 128, 329);
    bc.quadraticCurveTo(142, 323, 160, 336);
    bc.quadraticCurveTo(128, 342, 96, 336);
    bc.fill();
    bc.fillStyle = '#db827d';
    bc.beginPath();
    bc.moveTo(98, 336);
    bc.quadraticCurveTo(128, 356, 158, 336);
    bc.quadraticCurveTo(128, 341, 98, 336);
    bc.fill();
    bc.strokeStyle = 'rgba(128,58,54,.48)';
    bc.lineWidth = 1.5;
    bc.beginPath();
    bc.moveTo(95, 335.5);
    bc.quadraticCurveTo(128, 342.5, 161, 335.5);
    bc.stroke();
    bc.fillStyle = 'rgba(255,230,224,.48)';
    bc.beginPath();
    bc.ellipse(128, 344.5, 12, 2.8, 0, 0, PI * 2);
    bc.fill();
  }
  // Right half (256..512): nhà. coffee canvas apron
  {
    const ag = bc.createLinearGradient(256, 0, 512, 512);
    ag.addColorStop(0, '#928374');
    ag.addColorStop(0.5, '#87786a');
    ag.addColorStop(1, '#7a6b5e');
    bc.fillStyle = ag;
    bc.fillRect(256, 0, 256, 512);
    for (let x = 260; x < 512; x += 4) {
      bc.fillStyle = x % 8 ? 'rgba(255,250,240,.025)' : 'rgba(20,16,12,.03)';
      bc.fillRect(x, 0, 2, 512);
    }
    bc.strokeStyle = 'rgba(235,225,212,.28)';
    bc.lineWidth = 1.5;
    bc.setLineDash([4, 3]);
    bc.strokeRect(266, 14, 236, 484);
    bc.setLineDash([]);
    for (const gx of [292, 476]) {
      bc.fillStyle = '#bfc2c6';
      bc.beginPath();
      bc.arc(gx, 32, 10, 0, PI * 2);
      bc.fill();
      bc.fillStyle = '#1c1c1e';
      bc.beginPath();
      bc.arc(gx, 32, 5.5, 0, PI * 2);
      bc.fill();
    }
    bc.fillStyle = '#f7f3eb';
    bc.textAlign = 'left';
    bc.textBaseline = 'middle';
    bc.font = '500 34px Arial, "DejaVu Sans", sans-serif';
    bc.fillText('nhà.', 306, 88);
    bc.font = '400 22px Arial, "DejaVu Sans", sans-serif';
    bc.fillText('coffee', 376, 91);
    bc.fillStyle = 'rgba(40,32,26,.16)';
    bc.fillRect(284, 126, 96, 112);
    bc.fillStyle = '#857668';
    bc.fillRect(280, 122, 96, 112);
    bc.strokeStyle = 'rgba(235,225,212,.35)';
    bc.lineWidth = 1.4;
    bc.setLineDash([4, 3]);
    bc.strokeRect(285, 127, 86, 102);
    bc.setLineDash([]);
    bc.fillStyle = '#faf6ee';
    for (let i = 0; i < 9; i++) {
      const h = 66 - abs(i - 4) * 9;
      bc.fillRect(294 + i * 7.8, 214 - h, 5.2, h);
    }
    for (const ty of [154, 192]) {
      bc.fillStyle = 'rgba(35,22,12,.28)';
      bc.fillRect(388, ty + 3, 52, 22);
      bc.fillStyle = '#be6c36';
      bc.fillRect(386, ty, 52, 21);
      bc.strokeStyle = '#8e4b20';
      bc.lineWidth = 1.5;
      bc.strokeRect(386.5, ty + 0.5, 51, 20);
      for (const rx of [394, 430]) {
        bc.fillStyle = '#d2d4d6';
        bc.beginPath();
        bc.arc(rx, ty + 10.5, 2.6, 0, PI * 2);
        bc.fill();
      }
    }
    bc.fillStyle = 'rgba(35,28,22,.18)';
    bc.fillRect(288, 314, 194, 132);
    bc.fillStyle = '#837466';
    bc.fillRect(286, 318, 194, 128);
    bc.strokeStyle = 'rgba(235,225,212,.3)';
    bc.lineWidth = 1.4;
    bc.setLineDash([4, 3]);
    bc.strokeRect(292, 324, 182, 116);
    bc.setLineDash([]);
  }
  return baristaTex;
}

// RAM-optimized 1024x1024 sign atlas (4x less VRAM than 2048x2048, identical normalized UVs)
export function createLabelsTexture(makeCanvas) {
  const labels = makeCanvas(1024, 1024);
  const pen = labels.getContext('2d');
  pen.save();
  pen.scale(0.5, 0.5);

  function tag(id, top, bottom = '', bg = '#202224', fg = '#fff7e9', accent = '#edc598') {
    const i = id - 32;
    pen.save();
    pen.translate((i % 4) * 512, Math.floor(i / 4) * 128);
    pen.fillStyle = bg;
    pen.fillRect(0, 0, 512, 128);
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillStyle = fg;
    pen.font = 'bold ' + (bottom ? 60 : 77) + 'px Arial, "DejaVu Sans", sans-serif';
    pen.fillText(top, 256, bottom ? 48 : 68, 460);
    if (bottom) {
      pen.font = 'bold 29px Arial, "DejaVu Sans", sans-serif';
      pen.fillStyle = accent;
      pen.fillText(bottom, 256, 100, 464);
    }
    pen.restore();
  }

  const signs = [
    ['WC    ←   NAM     •     NỮ', 'LỐI VÀO   /   KHOANG NGHỈ'],
    ...['01', '02', '03', '04'].map(i => ['D.O.M   /   ' + i, 'S L E E P   B O X']),
    ['NAM', 'MEN', '#182735', '#e5f4ff', '#9fc3dc'], ['NỮ', 'WOMEN', '#412d2e', '#ffebe4', '#f2c599'],
    ['KHO', 'NGUYÊN LIỆU'], ['Ông Thọ', 'SỮA ĐẶC CÓ ĐƯỜNG', '#f9efd8', '#b62120', '#22629e'],
    ['VINAMILK', 'SỮA TƯƠI  100%', '#1852b2', '#fff', '#ecfaff'],
    ['CÀ PHÊ HẠT', 'ROBUSTA  •  ARABICA', '#56311e'], ['TRÀ NHÀ', 'TRÀ NHÀI     /     Ô LONG', '#285939'],
    ['ÁO MƯA', 'GẤP GỌN', '#234a5d'], ['BÚT BI', 'MỰC XANH', '#143256'],
    ['Hảo Hảo', 'TÔM CHUA CAY', '#d64072', '#fffce4', '#fff3bf'],
    ['Modern', 'LẨU THÁI', '#af2416', '#ffebad', '#fff'],
    ['Kool', 'SPAGHETTI', '#e0901e', '#40200c', '#5a2a17'],
    ['Omachi', 'MÌ KHOAI TÂY', '#462b30', '#f6d479', '#ffedd1'],
    ['MÌ LY', 'HẢO HẢO  •  MODERN  •  KOOL'],
    ['NƯỚC UỐNG', 'TỰ PHỤC VỤ'], ['ĐÁ VIÊN', 'DÙNG MUỖNG LẤY ĐÁ'],
    ['PHÒNG HỌP', 'MEETING ROOM'], ['GỌI MÓN', 'ORDER HERE'], ['D.O.M', 'SLEEP BOX', '#c68e45', '#241f1c', '#fff5cf'],
    ['NHẬN NƯỚC', 'PICK UP'], ['BÀN TỰ HỌC', 'GIỮ YÊN LẶNG'], ['WC   ←', 'NAM    /    NỮ'],
    ['GIAN 01', 'LỐI VÀO'], ['GIAN 02', 'BÀN NHÓM'], ['GIAN 03', 'BÀN THẤP   /   NƯỚC UỐNG'],
    ['NHA KHOA', 'FAMI   DENT', '#233983', '#ffffff', '#d4e2ff'],
    ['FAMI', 'Dent', '#213177', '#ffffff', '#c4d7ff'],
    ['RIBI STORE', 'R I B I     S T O R E', '#ffc52d', '#af3d22', '#ad4610'],
    ['SIÊU SALE CỰC SỐC', 'ƯU ĐÃI HẾT NẤC', '#d74224', '#ffeb54', '#fff4cf'],
    ['QUẢNG CÁO', 'IN ẤN    •    THI CÔNG', '#ae2828', '#fff5d9', '#ffd099'],
    ['HÙNG HẢI', '', '#fff0ba', '#c53722'], ['PHONGVU.VN', '', '#10397b', '#e2f1fd'],
    ['NHÔM  •  INOX', 'PHÁT ĐẠT', '#d6dcdd', '#154087', '#14458a'],
    ['NHÀ ĐẸP', 'TRANG TRÍ NỘI NGOẠI THẤT', '#143575', '#ffc048', '#fff'],
    ['MOCHARA', '', '#181919', '#eaddc0'], ['VẠN PHÚC', 'GẠCH  •  ĐÁ', '#dadad7', '#ad3e29', '#573530'],
    ['NGOẠI NGỮ', 'ENGLISH  •  FLYERS', '#bb362c', '#fffbe7', '#ffdf80'],
    ['CHỖ NGỒI ĐỢI', 'VUI LÒNG GIỮ LỐI ĐI'],
    ['D.O.M   •   SLEEP BOX   ←', 'LỐI VÀO   /   KHOANG NGHỈ'],
    ['NƯỚC   +   ĐÁ', 'TỰ PHỤC VỤ'], ['nhà.', '2 4 h c o f f e e', '#151514', '#eedbc0'],
    ['ĐƯỜNG 3 THÁNG 2', '', '#1254a1', '#fff'], ['↶   ĐIỂM QUAY ĐẦU XE', 'ĐỂ XE ĐÚNG VẠCH'],
    ['PHIN', 'CÀ PHÊ RANG XAY', '#512e24', '#fee8bd'],
    ['KHÔNG GIAN TỰ HỌC', 'VUI LÒNG GIỮ YÊN LẶNG'],
    ['MÌ LY    •    BÚT BI    •    ÁO MƯA', 'GỌI MÓN TẠI QUẦY'],
  ];
  signs.forEach((t, i) => tag(32 + i, ...t));

  // Custom cell 32: backlit matte-black WC cube lightbox (aspect-compensated for square 1:1 cube face)
  {
    pen.save();
    pen.translate(0, 0);
    pen.fillStyle = '#0a0b0e';
    pen.fillRect(0, 0, 512, 128);
    pen.translate(256, 64);
    pen.scale(2.85, 1);
    pen.translate(-256, -64);
    pen.shadowColor = 'rgba(175,220,255,.92)';
    pen.shadowBlur = 12;
    pen.fillStyle = '#f4f9ff';
    pen.beginPath();
    pen.arc(231, 26, 9, 0, PI * 2);
    pen.fill();
    pen.beginPath();
    pen.moveTo(224, 40);
    pen.lineTo(238, 40);
    pen.lineTo(247, 74);
    pen.lineTo(215, 74);
    pen.closePath();
    pen.fill();
    pen.fillRect(225, 74, 4.5, 17);
    pen.fillRect(233, 74, 4.5, 17);
    pen.fillRect(255, 18, 3, 74);
    pen.beginPath();
    pen.arc(280, 26, 9, 0, PI * 2);
    pen.fill();
    pen.fillRect(269, 40, 22, 31);
    pen.fillRect(271, 71, 7, 20);
    pen.fillRect(282, 71, 7, 20);
    pen.font = 'bold 24px Arial, sans-serif';
    pen.textAlign = 'center';
    pen.fillText('←', 256, 113);
    pen.restore();
  }

  // Custom cell 82: light natural oak header with dark modern "Connecting..." typography
  {
    const i = 82 - 32;
    pen.save();
    pen.translate((i % 4) * 512, Math.floor(i / 4) * 128);
    const g = pen.createLinearGradient(0, 0, 512, 128);
    g.addColorStop(0, '#d7b483');
    g.addColorStop(0.5, '#e0c294');
    g.addColorStop(1, '#cca674');
    pen.fillStyle = g;
    pen.fillRect(0, 0, 512, 128);
    pen.strokeStyle = 'rgba(120,86,48,.16)';
    pen.lineWidth = 1.5;
    for (let y = 8; y < 128; y += 7) {
      pen.beginPath();
      pen.moveTo(0, y);
      pen.bezierCurveTo(160, y + 3, 340, y - 3, 512, y + 1);
      pen.stroke();
    }
    pen.fillStyle = '#1d1916';
    pen.font = '300 66px "Segoe UI", Inter, Arial, sans-serif';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText('Connecting...', 256, 67);
    pen.restore();
  }

  pen.restore();
  return labels;
}

// Single-channel 256x256 raw byte noise texture (zero 2D canvas allocation, 4x less VRAM)
export function createNoiseData(rand) {
  const data = new Uint8Array(256 * 256);
  for (let i = 0; i < data.length; i++) data[i] = (rand() * 256) | 0;
  return { r8: true, width: 256, height: 256, data };
}

// Convert a grayscale 2D shadow canvas into a compact single-channel R8 buffer (~9x less VRAM)
export function compressShadowToR8(shadowCanvas) {
  const w = shadowCanvas.width;
  const h = shadowCanvas.height;
  const rgba = shadowCanvas.getContext('2d').getImageData(0, 0, w, h).data;
  const data = new Uint8Array(w * h);
  for (let i = 0, j = 0; i < data.length; i++, j += 4) data[i] = rgba[j];
  shadowCanvas.width = 0;
  shadowCanvas.height = 0;
  return { r8: true, width: w, height: h, data };
}
