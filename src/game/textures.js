import * as THREE from 'three';

/** All textures are painted at runtime — no image files to manage or load. */

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

function finish(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const texture = new THREE.CanvasTexture(canvas);
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  if (repeatX !== 1 || repeatY !== 1) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
  }
  texture.needsUpdate = true;
  return texture;
}

function mulberry32(seed) {
  let a = seed;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function woodFloorTexture() {
  const { canvas, ctx } = makeCanvas(768, 768);
  const rand = mulberry32(11);
  ctx.fillStyle = '#77462a';
  ctx.fillRect(0, 0, 768, 768);

  const rows = 8;
  const rowH = 768 / rows;
  for (let row = 0; row < rows; row += 1) {
    const y = row * rowH;
    const offset = (row % 2) * 190;
    for (let x = -offset; x < 768; x += 260) {
      const tone = ['#7b4a2c', '#6f4127', '#84502f', '#734328', '#8a5532'][Math.floor(rand() * 5)];
      ctx.fillStyle = tone;
      ctx.fillRect(x + 2, y + 2, 256, rowH - 4);
      // grain
      for (let i = 0; i < 9; i += 1) {
        ctx.strokeStyle = `rgba(255, 214, 160, ${0.025 + rand() * 0.05})`;
        ctx.lineWidth = 1 + rand() * 1.5;
        ctx.beginPath();
        const gy = y + 10 + rand() * (rowH - 20);
        ctx.moveTo(x + 8, gy);
        ctx.bezierCurveTo(x + 80, gy + rand() * 12 - 6, x + 160, gy + rand() * 12 - 6, x + 250, gy + rand() * 8 - 4);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(30, 14, 6, 0.35)';
      ctx.fillRect(x, y, 3, rowH);
    }
    ctx.fillStyle = 'rgba(28, 12, 5, 0.42)';
    ctx.fillRect(0, y, 768, 3);
  }
  // Soft warm sheen
  const grad = ctx.createLinearGradient(0, 0, 768, 768);
  grad.addColorStop(0, 'rgba(255, 190, 120, 0.08)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 768);
  return finish(canvas, { repeatX: 2.6, repeatY: 2.2 });
}

export function balconyTileTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  const rand = mulberry32(4);
  const colors = ['#d7b892', '#b85e43', '#d7b892', '#b85e43'];
  const cell = 128;
  for (let y = 0; y < 4; y += 1) {
    for (let x = 0; x < 4; x += 1) {
      ctx.fillStyle = colors[(x + y) % 2 === 0 ? 0 : 1];
      ctx.fillRect(x * cell, y * cell, cell, cell);
      // speckle
      for (let i = 0; i < 28; i += 1) {
        ctx.fillStyle = `rgba(${rand() > 0.5 ? '255,235,205' : '50,25,15'}, ${0.03 + rand() * 0.04})`;
        ctx.beginPath();
        ctx.arc(x * cell + rand() * cell, y * cell + rand() * cell, 1 + rand() * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(45, 24, 18, 0.35)';
      ctx.lineWidth = 4;
      ctx.strokeRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4);
    }
  }
  return finish(canvas, { repeatX: 2.2, repeatY: 2.8 });
}

export function rugTexture() {
  const { canvas, ctx } = makeCanvas(1024, 720);
  const W = 1024;
  const H = 720;
  ctx.fillStyle = '#761d2c';
  ctx.fillRect(0, 0, W, H);

  // Outer border bands
  const bands = [
    { inset: 18, width: 16, color: '#e9c27a' },
    { inset: 40, width: 30, color: '#173f43' },
    { inset: 78, width: 10, color: '#e9c27a' },
    { inset: 96, width: 22, color: '#b7374a' },
    { inset: 126, width: 7, color: '#e9c27a' },
  ];
  for (const band of bands) {
    ctx.strokeStyle = band.color;
    ctx.lineWidth = band.width;
    ctx.strokeRect(band.inset, band.inset, W - band.inset * 2, H - band.inset * 2);
  }

  // Border motif: diamonds between bands 40 and 78
  for (let x = 78; x < W - 70; x += 44) {
    for (const y of [59, H - 59]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#e9c27a';
      ctx.fillRect(-8, -8, 16, 16);
      ctx.fillStyle = '#761d2c';
      ctx.fillRect(-3.5, -3.5, 7, 7);
      ctx.restore();
    }
  }
  for (let y = 84; y < H - 78; y += 44) {
    for (const x of [59, W - 59]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#e9c27a';
      ctx.fillRect(-8, -8, 16, 16);
      ctx.fillStyle = '#761d2c';
      ctx.fillRect(-3.5, -3.5, 7, 7);
      ctx.restore();
    }
  }

  // Field
  ctx.fillStyle = '#8f2535';
  ctx.fillRect(138, 138, W - 276, H - 276);

  // Central medallion
  const cx = W / 2;
  const cy = H / 2;
  const petalColors = ['#e9c27a', '#173f43', '#d86a4a', '#f3d9a4'];
  // radiating petals
  for (let ring = 0; ring < 3; ring += 1) {
    const count = 16 - ring * 4;
    const radius = 112 - ring * 30;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + ring * 0.2;
      ctx.save();
      ctx.translate(cx + Math.cos(angle) * radius * 0.54, cy + Math.sin(angle) * radius * 0.54);
      ctx.rotate(angle);
      ctx.fillStyle = petalColors[(i + ring) % petalColors.length];
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 0.45, radius * 0.17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  const rings = [
    { r: 138, color: '#e9c27a', width: 8 },
    { r: 122, color: '#173f43', width: 18 },
    { r: 96, color: '#e9c27a', width: 7 },
    { r: 76, color: '#b7374a', width: 24 },
    { r: 50, color: '#e9c27a', width: 8 },
  ];
  for (const ring of rings) {
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = ring.width;
    ctx.beginPath();
    ctx.ellipse(cx, cy, ring.r, ring.r * 0.78, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // central flower
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.cos(angle) * 32, cy + Math.sin(angle) * 25);
    ctx.rotate(angle);
    ctx.fillStyle = i % 2 ? '#e9c27a' : '#173f43';
    ctx.beginPath();
    ctx.ellipse(0, 0, 27, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#f3d9a4';
  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.fill();

  // Corner motifs
  for (const [qx, qy] of [
    [190, 190],
    [W - 190, 190],
    [190, H - 190],
    [W - 190, H - 190],
  ]) {
    ctx.save();
    ctx.translate(qx, qy);
    ctx.strokeStyle = '#e9c27a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#173f43';
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d86a4a';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle woven texture lines
  ctx.globalAlpha = 0.055;
  for (let y = 0; y < H; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? '#fff' : '#000';
    ctx.fillRect(0, y, W, 1.5);
  }
  ctx.globalAlpha = 1;
  return finish(canvas);
}

export function skyTexture() {
  const { canvas, ctx } = makeCanvas(1024, 640);
  const W = 1024;
  const H = 640;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#17163f');
  grad.addColorStop(0.22, '#3b2266');
  grad.addColorStop(0.44, '#8f3a72');
  grad.addColorStop(0.62, '#d8555a');
  grad.addColorStop(0.78, '#ef8847');
  grad.addColorStop(0.92, '#f7bc62');
  grad.addColorStop(1, '#f9d488');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // stars in the upper sky
  const rand = mulberry32(21);
  for (let i = 0; i < 85; i += 1) {
    const x = rand() * W;
    const y = rand() * H * 0.36;
    ctx.fillStyle = `rgba(255, 236, 205, ${0.25 + rand() * 0.55})`;
    ctx.beginPath();
    ctx.arc(x, y, 0.7 + rand() * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sun + glow
  const sunX = W * 0.63;
  const sunY = H * 0.58;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255, 232, 168, 0.95)');
  glow.addColorStop(0.25, 'rgba(255, 179, 97, 0.5)');
  glow.addColorStop(0.6, 'rgba(255, 134, 92, 0.16)');
  glow.addColorStop(1, 'rgba(255, 134, 92, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffe5a8';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 62, 0, Math.PI * 2);
  ctx.fill();

  // Stylised clouds
  const cloud = (cx, cy, scale, color) => {
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 130 * scale, 14 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 45 * scale, cy - 9 * scale, 65 * scale, 15 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 50 * scale, cy - 6 * scale, 75 * scale, 13 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  cloud(260, 300, 1.1, '#ffb38a');
  cloud(740, 245, 0.9, '#ffc09a');
  cloud(140, 205, 0.8, '#e494c0');
  cloud(880, 345, 1.2, '#ffd09c');

  // A few birds
  ctx.strokeStyle = 'rgba(35, 22, 48, 0.75)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const [bx, by, s] of [
    [390, 205, 1],
    [430, 186, 0.75],
    [505, 228, 0.6],
  ]) {
    ctx.beginPath();
    ctx.moveTo(bx - 16 * s, by);
    ctx.quadraticCurveTo(bx - 6 * s, by - 9 * s, bx, by);
    ctx.quadraticCurveTo(bx + 6 * s, by - 9 * s, bx + 16 * s, by);
    ctx.stroke();
  }
  return finish(canvas);
}

export function certificateTexture() {
  const { canvas, ctx } = makeCanvas(640, 460);
  const W = 640;
  const H = 460;
  ctx.fillStyle = '#f8ecd6';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#c58a2e';
  ctx.lineWidth = 12;
  ctx.strokeRect(20, 20, W - 40, H - 40);
  ctx.strokeStyle = '#1c5e5b';
  ctx.lineWidth = 3;
  ctx.strokeRect(38, 38, W - 76, H - 76);

  ctx.fillStyle = '#7a2234';
  ctx.textAlign = 'center';
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText('THE SHARMA JI FAMILY IS PROUD TO ANNOUNCE', W / 2, 92, 510);
  ctx.fillStyle = '#211815';
  ctx.font = '900 46px Georgia, serif';
  ctx.fillText('SHARMA JI KA BETA', W / 2, 166, 510);
  ctx.fillStyle = '#c58a2e';
  ctx.fillRect(110, 188, W - 220, 4);
  ctx.fillStyle = '#211815';
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText('40 LPA  •  IIM  •  FOREIGN TRIP', W / 2, 248, 510);
  ctx.font = 'italic 23px Georgia, serif';
  ctx.fillStyle = '#5c4134';
  ctx.fillText('“Beta, thoda Sharma ji ke bete se seekho.”', W / 2, 306, 510);
  ctx.font = '700 15px Georgia, serif';
  ctx.fillStyle = '#7a2234';
  ctx.fillText('— ACHIEVEMENT UNLOCKED BEFORE YOU WERE BORN', 268, 368, 405);

  // Seal
  ctx.strokeStyle = '#b7374a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(542, 368, 40, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#b7374a';
  ctx.font = '900 14px Georgia, serif';
  ctx.fillText('TOPPER', 542, 364, 70);
  ctx.font = '700 11px Georgia, serif';
  ctx.fillText('CERTIFIED', 542, 382, 70);
  // ribbon
  ctx.fillStyle = '#b7374a';
  ctx.beginPath();
  ctx.moveTo(526, 406);
  ctx.lineTo(542, 426);
  ctx.lineTo(558, 406);
  ctx.closePath();
  ctx.fill();

  return finish(canvas);
}

export function familyPhotoTexture() {
  const { canvas, ctx } = makeCanvas(640, 460);
  const W = 640;
  const H = 460;
  // warm studio backdrop
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#f4c27a');
  grad.addColorStop(0.55, '#e18a56');
  grad.addColorStop(1, '#7b2f45');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // decorative arch
  ctx.fillStyle = 'rgba(255, 240, 210, 0.22)';
  ctx.beginPath();
  ctx.arc(W / 2, 210, 170, Math.PI, 0);
  ctx.lineTo(W / 2 + 170, H);
  ctx.lineTo(W / 2 - 170, H);
  ctx.closePath();
  ctx.fill();

  // marigold garland top
  for (let x = 0; x <= W; x += 22) {
    ctx.fillStyle = x % 44 === 0 ? '#ffb52e' : '#f58a1f';
    ctx.beginPath();
    ctx.arc(x, 26 + Math.sin(x * 0.08) * 12, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  // Three stylised family members
  const person = (x, baseY, s, outfit, skin, hair, text) => {
    // body
    ctx.fillStyle = outfit;
    ctx.beginPath();
    ctx.roundRect(x - 50 * s, baseY - 120 * s, 100 * s, 130 * s, [42 * s, 42 * s, 12 * s, 12 * s]);
    ctx.fill();
    // head
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(x, baseY - 160 * s, 44 * s, 0, Math.PI * 2);
    ctx.fill();
    // hair
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(x, baseY - 176 * s, 44 * s, Math.PI, 0);
    ctx.fill();
    // eyes + smile
    ctx.fillStyle = '#2a1914';
    ctx.beginPath();
    ctx.arc(x - 16 * s, baseY - 162 * s, 4.5 * s, 0, Math.PI * 2);
    ctx.arc(x + 16 * s, baseY - 162 * s, 4.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5a2b25';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.arc(x, baseY - 150 * s, 15 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    // label
    ctx.fillStyle = '#fff3df';
    ctx.font = `700 ${Math.round(20 * s)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(text, x, baseY + 42 * s);
  };
  person(160, 344, 0.98, '#0e7c74', '#c98a5e', '#201613', 'Papa ji');
  person(320, 352, 1.02, '#f2a93b', '#c58257', '#1c1310', 'Mummy ji');
  person(478, 344, 0.94, '#355c9c', '#d49a6e', '#1d1512', 'Sharma ji ka beta');
  // "topper" trophy for the son
  ctx.fillStyle = '#ffd36a';
  ctx.beginPath();
  ctx.moveTo(620, 250);
  ctx.lineTo(592, 286);
  ctx.lineTo(608, 286);
  ctx.lineTo(594, 316);
  ctx.lineTo(628, 272);
  ctx.lineTo(614, 272);
  ctx.closePath();
  ctx.fill();

  // bottom caption strip
  ctx.fillStyle = 'rgba(25, 14, 18, 0.8)';
  ctx.fillRect(0, H - 54, W, 54);
  ctx.fillStyle = '#ffe4b0';
  ctx.font = '700 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SHARMA PARIVAAR  •  DIWALI 2025  •  “WE ARE SO BLESSED”', W / 2, H - 20, 590);
  return finish(canvas);
}

export function awardTexture() {
  const { canvas, ctx } = makeCanvas(640, 460);
  const W = 640;
  const H = 460;
  ctx.fillStyle = '#1d5c5b';
  ctx.fillRect(0, 0, W, H);
  // jaali-ish pattern
  ctx.strokeStyle = 'rgba(255, 219, 155, 0.13)';
  ctx.lineWidth = 2;
  for (let i = -H; i < W + H; i += 34) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + H, H);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, H);
    ctx.lineTo(i + H, 0);
    ctx.stroke();
  }
  ctx.strokeStyle = '#e9c27a';
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.fillStyle = '#ffd98a';
  ctx.textAlign = 'center';
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText('MEERA AUNTY’S OFFICIAL', W / 2, 104);
  ctx.fillStyle = '#fff3df';
  ctx.font = '900 60px Georgia, serif';
  ctx.fillText('FAVOURITE BETA', W / 2, 184);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText('“Package bata do, bas.”', W / 2, 258);
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(150, 286);
  ctx.lineTo(W - 150, 286);
  ctx.stroke();
  ctx.fillStyle = '#fff3df';
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText('Awarded subject to verification of salary slip.', W / 2, 336);
  ctx.fillStyle = '#f2a93b';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText('★ EST. EVERY SINGLE FAMILY FUNCTION ★', W / 2, 395);
  return finish(canvas);
}

export function clockFaceTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  const cx = 256;
  const cy = 256;
  ctx.clearRect(0, 0, 512, 512);
  ctx.fillStyle = '#f8ecd6';
  ctx.beginPath();
  ctx.arc(cx, cy, 248, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2a1a15';
  ctx.lineWidth = 16;
  ctx.stroke();
  ctx.strokeStyle = '#c58a2e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 218, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 60; i += 1) {
    const angle = (i / 60) * Math.PI * 2;
    const inner = i % 5 === 0 ? 188 : 204;
    const outer = 218;
    ctx.strokeStyle = '#2a1a15';
    ctx.lineWidth = i % 5 === 0 ? 8 : 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
    ctx.stroke();
  }
  ctx.fillStyle = '#2a1a15';
  ctx.font = '700 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const numerals = { 12: [0, -150], 3: [150, 0], 6: [0, 150], 9: [-150, 0] };
  for (const [num, [dx, dy]] of Object.entries(numerals)) {
    ctx.fillText(num, cx + dx, cy + dy);
  }
  // Hands at 7:20-ish
  const hand = (angle, length, width, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * length, cy + Math.sin(angle) * length);
    ctx.stroke();
  };
  hand(((7 + 20 / 60) / 12) * Math.PI * 2 - Math.PI / 2, 108, 16, '#2a1a15');
  hand((20 / 60) * Math.PI * 2 - Math.PI / 2, 168, 10, '#2a1a15');
  hand((38 / 60) * Math.PI * 2 - Math.PI / 2, 178, 4, '#b7374a');
  ctx.fillStyle = '#c58a2e';
  ctx.beginPath();
  ctx.arc(cx, cy, 15, 0, Math.PI * 2);
  ctx.fill();
  return finish(canvas);
}

export function doorSignTexture() {
  const { canvas, ctx } = makeCanvas(512, 220);
  ctx.fillStyle = '#2a1a15';
  ctx.fillRect(0, 0, 512, 220);
  ctx.strokeStyle = '#e9c27a';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 484, 192);
  ctx.fillStyle = '#ffd98a';
  ctx.textAlign = 'center';
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText('WELCOME TO THE', 256, 78);
  ctx.fillStyle = '#fff3df';
  ctx.font = '900 58px Georgia, serif';
  ctx.fillText('FAMILY FUNCTION', 256, 142);
  ctx.font = '700 20px Georgia, serif';
  ctx.fillStyle = '#f2a93b';
  ctx.fillText('SHOES OUTSIDE  •  EXCUSES INSIDE', 256, 182);
  return finish(canvas);
}

export function tvScreenTexture() {
  const { canvas, ctx } = makeCanvas(512, 384);
  const grad = ctx.createLinearGradient(0, 0, 0, 384);
  grad.addColorStop(0, '#10395a');
  grad.addColorStop(0.6, '#1f7a8c');
  grad.addColorStop(1, '#3f9b6e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 384);
  // pitch
  ctx.fillStyle = '#72b56c';
  ctx.beginPath();
  ctx.ellipse(256, 360, 360, 130, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(256, 320, 180, 72, 0, 0, Math.PI * 2);
  ctx.stroke();
  // tiny players
  for (const [x, y, c] of [
    [170, 320, '#f5f0e6'],
    [228, 292, '#f5f0e6'],
    [308, 318, '#d7443e'],
    [356, 300, '#d7443e'],
    [60, 210, '#f5f0e6'],
  ]) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 5, y + 10, 10, 26);
  }
  // scoreboard
  ctx.fillStyle = 'rgba(8, 16, 28, 0.82)';
  ctx.fillRect(26, 24, 460, 78);
  ctx.fillStyle = '#ffd36a';
  ctx.font = '900 40px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('IND', 48, 72);
  ctx.fillStyle = '#fff';
  ctx.fillText('247/3', 132, 72);
  ctx.fillStyle = '#9fe3ff';
  ctx.font = '700 26px Arial, sans-serif';
  ctx.fillText('20.4 OV', 315, 70);
  ctx.fillStyle = '#ffb3a7';
  ctx.font = '700 18px Arial, sans-serif';
  ctx.fillText('LIVE • SHARMA JI IS WATCHING', 48, 94);
  // scanlines
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 0; y < 384; y += 5) ctx.fillRect(0, y, 512, 1.5);
  return finish(canvas);
}

export function promptPosterTexture() {
  const { canvas, ctx } = makeCanvas(512, 384);
  ctx.fillStyle = '#f2a93b';
  ctx.fillRect(0, 0, 512, 384);
  ctx.strokeStyle = '#2a1a15';
  ctx.lineWidth = 14;
  ctx.strokeRect(16, 16, 480, 352);
  ctx.fillStyle = '#2a1a15';
  ctx.textAlign = 'center';
  ctx.font = '900 44px Arial, sans-serif';
  ctx.fillText('TONIGHT’S MENU', 256, 98, 420);
  ctx.font = '700 27px Georgia, serif';
  ctx.fillText('1. Beta, kitna package hai?', 256, 170, 420);
  ctx.fillText('2. Beta, shaadi kab karoge?', 256, 224, 420);
  ctx.fillText('3. Sharma ji ka beta dekho!', 256, 278, 420);
  ctx.fillStyle = '#7a2234';
  ctx.font = 'italic 700 20px Georgia, serif';
  ctx.fillText('(Dinner served after the interrogation)', 256, 336, 420);
  return finish(canvas);
}
