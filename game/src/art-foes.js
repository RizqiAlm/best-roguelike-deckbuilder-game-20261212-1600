// art-foes.js — every foe painted as a big character, facing the keeper.

import { speckle } from './util.js';

// Draw foe `art` with feet at (x, groundY). `s` scales a ~280px figure,
// `t` animates wings/bob, `flash` (0..1) whitens the foe when hit.
export function drawFoe(ctx, art, x, groundY, s, t, flash = 0, seed = 1) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath(); ctx.ellipse(0, 8, 118, 17, 0, 0, Math.PI * 2); ctx.fill();
  const bob = Math.sin(t * 2 + seed) * 5;
  ctx.translate(0, bob);
  (FOE_PAINTERS[art] || FOE_PAINTERS.wasp)(ctx, t, seed);
  if (flash > 0.03) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = `rgba(255,250,235,${flash * 0.75})`;
    ctx.fillRect(-220, -460, 440, 470);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

// ---- shared anatomy -------------------------------------------------------

function wing(ctx, x, y, len, wid, angle, t, alpha = 0.5) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle + Math.sin(t * 34) * 0.16);
  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, `rgba(210,240,240,${alpha})`);
  g.addColorStop(1, `rgba(160,215,225,${alpha * 0.35})`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.55, -wid, len, -wid * 0.25);
  ctx.quadraticCurveTo(len * 0.6, wid * 0.55, 0, wid * 0.3);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,180,190,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(2, 0); ctx.quadraticCurveTo(len * 0.55, -wid * 0.4, len * 0.96, -wid * 0.22); ctx.stroke();
  ctx.restore();
}

function leg(ctx, x, y, kx, ky, fx, fy, color, w = 9) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
}

function abdomen(ctx, x, y, len, wid, angle, c1, c2, stripe) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  const g = ctx.createLinearGradient(0, -wid, 0, wid);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.bezierCurveTo(-len * 0.3, -wid, len * 0.35, -wid * 0.92, len * 0.58, 0);
  ctx.bezierCurveTo(len * 0.35, wid * 0.92, -len * 0.3, wid, -len * 0.42, 0);
  ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = stripe;
  for (let i = 0; i < 4; i++) {
    const sx = -len * 0.12 + i * len * 0.19;
    ctx.beginPath();
    ctx.ellipse(sx, 0, len * 0.055, wid * 1.02, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath(); ctx.ellipse(-len * 0.05, -wid * 0.55, len * 0.34, wid * 0.26, -0.15, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#241a10';
  ctx.beginPath();
  ctx.moveTo(len * 0.55, -7); ctx.lineTo(len * 0.78, 2); ctx.lineTo(len * 0.55, 9);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function thoraxHead(ctx, x, y, r, c1, c2, eyeColor = '#7a1f14') {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.2, x, y, r * 1.25);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.92, 0, 0, Math.PI * 2); ctx.fill();
  const hx = x - r * 1.05, hy = y - r * 0.28;
  const hg = ctx.createRadialGradient(hx - 10, hy - 12, 6, hx, hy, r * 0.85);
  hg.addColorStop(0, c1); hg.addColorStop(1, c2);
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.ellipse(hx, hy, r * 0.72, r * 0.78, 0, 0, Math.PI * 2); ctx.fill();
  const eg = ctx.createRadialGradient(hx - r * 0.34, hy - r * 0.2, 3, hx - r * 0.22, hy - r * 0.08, r * 0.44);
  eg.addColorStop(0, '#ffb199'); eg.addColorStop(0.45, eyeColor); eg.addColorStop(1, '#3d0d06');
  ctx.fillStyle = eg;
  ctx.beginPath(); ctx.ellipse(hx - r * 0.24, hy - r * 0.1, r * 0.34, r * 0.46, 0.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(hx - r * 0.38, hy - r * 0.34, r * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = c2; ctx.lineWidth = r * 0.14; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx - r * 0.62, hy - r * 0.52); ctx.lineTo(hx - r * 0.05, hy - r * 0.34); ctx.stroke();
  ctx.strokeStyle = '#241a10'; ctx.lineWidth = r * 0.1;
  ctx.beginPath(); ctx.moveTo(hx - r * 0.55, hy + r * 0.42);
  ctx.quadraticCurveTo(hx - r * 0.85, hy + r * 0.55, hx - r * 0.72, hy + r * 0.78); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hx - r * 0.2, hy + r * 0.6);
  ctx.quadraticCurveTo(hx - r * 0.42, hy + r * 0.82, hx - r * 0.2, hy + r * 0.95); ctx.stroke();
  ctx.lineWidth = 5; ctx.strokeStyle = c2;
  for (const d of [-0.5, 0.15]) {
    ctx.beginPath();
    ctx.moveTo(hx - r * 0.2, hy - r * 0.68);
    ctx.quadraticCurveTo(hx - r * (0.7 + d), hy - r * 1.25, hx - r * (1.05 + d), hy - r * 1.05);
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath(); ctx.arc(hx - r * (1.05 + d), hy - r * 1.05, 6, 0, Math.PI * 2); ctx.fill();
  }
  return { hx, hy };
}

function furryBody(ctx, x, y, rx, ry, c1, c2, seed) {
  const g = ctx.createRadialGradient(x - rx * 0.4, y - ry * 0.5, 10, x, y, rx * 1.3);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  const rnd = speckle(seed * 31 + 7);
  ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const a = rnd() * Math.PI * 2, rr = 0.55 + rnd() * 0.42;
    const px = x + Math.cos(a) * rx * rr, py = y + Math.sin(a) * ry * rr;
    ctx.beginPath(); ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(a) * 13, py + Math.sin(a) * 13 + 5); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath(); ctx.ellipse(x - rx * 0.42, y - ry * 0.55, rx * 0.4, ry * 0.3, -0.4, 0, Math.PI * 2); ctx.fill();
}

// ---- the painters ----------------------------------------------------------

function paintWaspLike(ctx, t, seed, c) {
  leg(ctx, -30, -120, -86, -64, -104, -2, c.dark, 10);
  leg(ctx, 6, -112, -34, -52, -44, -2, c.dark, 10);
  leg(ctx, 44, -118, 66, -56, 88, -2, c.dark, 10);
  wing(ctx, 6, -216, 168, 52, -0.5, t, 0.55);
  abdomen(ctx, 78, -168, 190, 74, 0.38, c.ab1, c.ab2, c.stripe);
  thoraxHead(ctx, -16, -196, 56, c.th1, c.th2, c.eye);
  wing(ctx, -6, -224, 150, 46, -0.95, t, 0.4);
  leg(ctx, -52, -168, -112, -150, -138, -104, c.dark, 9);
}

const FOE_PAINTERS = {
  wasp: (ctx, t, seed) => paintWaspLike(ctx, t, seed, {
    ab1: '#ffd23e', ab2: '#c47b06', stripe: '#2c1c10', th1: '#5a4020', th2: '#2c1c10',
    dark: '#2c1c10', eye: '#8a2a10',
  }),
  hornet: (ctx, t, seed) => paintWaspLike(ctx, t, seed, {
    ab1: '#f59a23', ab2: '#9c4a08', stripe: '#33180a', th1: '#7a3c12', th2: '#33180a',
    dark: '#33180a', eye: '#a31f08',
  }),
  fly(ctx, t) {
    leg(ctx, -24, -104, -72, -52, -88, -2, '#26343a', 8);
    leg(ctx, 16, -100, 6, -46, -8, -2, '#26343a', 8);
    leg(ctx, 48, -104, 78, -50, 96, -2, '#26343a', 8);
    wing(ctx, 0, -196, 150, 62, -0.75, t, 0.6);
    abdomen(ctx, 66, -140, 150, 66, 0.3, '#7fb069', '#3d6b35', 'rgba(20,40,20,0.55)');
    thoraxHead(ctx, -14, -172, 50, '#4a7a8c', '#26343a', '#c43d2a');
    wing(ctx, -8, -204, 132, 54, -1.15, t, 0.45);
  },
  moth(ctx, t, seed) {
    for (const [ang, len, wid, alpha] of [[-2.5, 190, 96, 0.95], [-0.65, 196, 100, 0.95], [0.5, 150, 74, 0.8]]) {
      ctx.save(); ctx.translate(6, -168); ctx.rotate(ang + Math.sin(t * 6 + seed) * 0.05);
      const g = ctx.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, '#e8d5ae'); g.addColorStop(0.6, '#c9a86a'); g.addColorStop(1, '#8a6a3d');
      ctx.globalAlpha = alpha; ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.5, -wid, len, -wid * 0.2);
      ctx.quadraticCurveTo(len * 0.55, wid * 0.7, 0, wid * 0.35);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a3d6b';
      ctx.beginPath(); ctx.ellipse(len * 0.68, -wid * 0.08, 17, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2a71b';
      ctx.beginPath(); ctx.ellipse(len * 0.68, -wid * 0.08, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    leg(ctx, -20, -96, -64, -48, -80, -2, '#6b4f2a', 8);
    leg(ctx, 24, -92, 44, -44, 62, -2, '#6b4f2a', 8);
    furryBody(ctx, 0, -150, 52, 78, '#e8d5ae', '#a8845a', seed);
    const { hx, hy } = thoraxHead(ctx, -6, -216, 34, '#d9bf92', '#8a6a3d', '#4a2c5a');
    ctx.strokeStyle = '#8a6a3d'; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(hx - 6, hy - 24);
      ctx.quadraticCurveTo(hx - 40 - i * 6, hy - 58 - i * 4, hx - 66 - i * 7, hy - 44 - i * 6);
      ctx.stroke();
    }
  },
  ant(ctx, t) {
    leg(ctx, -38, -108, -96, -58, -116, -2, '#4a2410', 10);
    leg(ctx, 2, -102, -28, -48, -40, -2, '#4a2410', 10);
    leg(ctx, 40, -106, 72, -52, 96, -2, '#4a2410', 10);
    abdomen(ctx, 84, -142, 150, 62, 0.22, '#a8542a', '#5f2c12', 'rgba(50,20,8,0.6)');
    thoraxHead(ctx, -8, -168, 44, '#8a4520', '#4a2410', '#5a1408');
    ctx.strokeStyle = '#33180a'; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-104, -168); ctx.quadraticCurveTo(-146, -158, -140, -118); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-96, -142); ctx.quadraticCurveTo(-128, -118, -106, -92); ctx.stroke();
  },
  mite(ctx, t, seed) {
    const rnd = speckle(seed * 13 + 3);
    for (let i = 0; i < 9; i++) {
      const x = -78 + rnd() * 156, y = -26 - rnd() * 108, r = 26 + rnd() * 26;
      for (let l = 0; l < 4; l++) {
        leg(ctx, x - r * 0.6, y + r * 0.4, x - r - 14, y + r * 0.7, x - r - 20, y + r + 16, '#5a2c1a', 5);
        leg(ctx, x + r * 0.6, y + r * 0.4, x + r + 14, y + r * 0.7, x + r + 20, y + r + 16, '#5a2c1a', 5);
      }
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, 3, x, y, r * 1.2);
      g.addColorStop(0, '#e8a37c'); g.addColorStop(1, '#9c4a2a');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.88, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#33180a';
      ctx.beginPath(); ctx.arc(x - r * 0.34, y - r * 0.18, r * 0.13, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + r * 0.05, y - r * 0.3, r * 0.11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5a2c1a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - r * 0.5, y + r * 0.32);
      ctx.quadraticCurveTo(x - r * 0.1, y + r * 0.55, x + r * 0.3, y + r * 0.3); ctx.stroke();
    }
  },
  crow(ctx, t) {
    leg(ctx, -16, -84, -30, -40, -38, -2, '#3a3f4a', 8);
    leg(ctx, 30, -84, 40, -40, 52, -2, '#3a3f4a', 8);
    ctx.fillStyle = '#23272f';
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.translate(88, -128); ctx.rotate(0.5 + i * 0.16);
      ctx.beginPath(); ctx.ellipse(52, 0, 58, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    furryBody(ctx, 8, -150, 88, 74, '#4a5160', '#23272f', 5);
    const wg = ctx.createLinearGradient(-40, -210, 90, -100);
    wg.addColorStop(0, '#5d6a80'); wg.addColorStop(1, '#2c313c');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(-34, -196);
    ctx.quadraticCurveTo(60, -216, 96, -128);
    ctx.quadraticCurveTo(30, -104, -30, -128);
    ctx.quadraticCurveTo(-52, -164, -34, -196);
    ctx.closePath(); ctx.fill();
    const hg = ctx.createRadialGradient(-84, -232, 6, -72, -218, 52);
    hg.addColorStop(0, '#5d6a80'); hg.addColorStop(1, '#23272f');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.ellipse(-72, -218, 42, 40, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#15181e';
    ctx.beginPath();
    ctx.moveTo(-106, -228); ctx.lineTo(-168, -206); ctx.lineTo(-104, -196);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb52e';
    ctx.beginPath(); ctx.ellipse(-140, -192, 7, 11, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(-84, -230, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#15181e';
    ctx.beginPath(); ctx.arc(-86, -230, 4, 0, Math.PI * 2); ctx.fill();
  },
  beetle(ctx, t) {
    leg(ctx, -44, -92, -104, -48, -124, -2, '#2c2418', 12);
    leg(ctx, 8, -84, -16, -40, -28, -2, '#2c2418', 12);
    leg(ctx, 58, -90, 96, -46, 118, -2, '#2c2418', 12);
    const g = ctx.createRadialGradient(-30, -196, 14, 10, -140, 150);
    g.addColorStop(0, '#b8542e'); g.addColorStop(0.55, '#7a3418'); g.addColorStop(1, '#47200e');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(12, -138, 112, 92, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(12, -138, 112, 30, 0, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(30,14,6,0.7)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(12, -228); ctx.quadraticCurveTo(16, -160, 12, -112); ctx.stroke();
    ctx.fillStyle = 'rgba(36,20,10,0.75)';
    for (const [sx, sy, sr] of [[-52, -186, 15], [66, -196, 17], [-16, -150, 12], [88, -142, 12], [-84, -140, 11]]) {
      ctx.beginPath(); ctx.ellipse(sx, sy, sr, sr * 0.8, 0.3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,230,200,0.35)';
    ctx.beginPath(); ctx.ellipse(-44, -204, 44, 18, -0.5, 0, Math.PI * 2); ctx.fill();
    thoraxHead(ctx, -96, -150, 38, '#5f3418', '#2c1c10', '#8a2a10');
    ctx.strokeStyle = '#2c1c10'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-128, -176);
    ctx.quadraticCurveTo(-176, -226, -150, -268); ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-162, -238); ctx.lineTo(-196, -248); ctx.stroke();
  },
  mantis(ctx, t) {
    leg(ctx, 10, -120, -30, -56, -48, -2, '#3d6b35', 9);
    leg(ctx, 52, -116, 84, -54, 106, -2, '#3d6b35', 9);
    abdomen(ctx, 74, -176, 170, 44, 0.55, '#8fc97a', '#4a7a3d', 'rgba(40,80,35,0.5)');
    ctx.strokeStyle = '#5d9450'; ctx.lineWidth = 34; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(6, -150); ctx.quadraticCurveTo(-16, -216, -34, -262); ctx.stroke();
    wing(ctx, 16, -226, 150, 44, 0.35, t, 0.4);
    for (const d of [0, 26]) {
      ctx.strokeStyle = d ? '#4a7a3d' : '#6bab58'; ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.moveTo(-30 + d * 0.4, -238 + d);
      ctx.lineTo(-96 + d, -196 + d);
      ctx.lineTo(-118 + d, -262 + d);
      ctx.stroke();
      ctx.strokeStyle = '#d9e8c8'; ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(-104 + d - i * 4, -216 + d - i * 12);
        ctx.lineTo(-122 + d - i * 4, -222 + d - i * 12);
        ctx.stroke();
      }
    }
    const hg = ctx.createRadialGradient(-56, -300, 6, -44, -286, 46);
    hg.addColorStop(0, '#a8d68f'); hg.addColorStop(1, '#4a7a3d');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-84, -268); ctx.quadraticCurveTo(-88, -318, -44, -326);
    ctx.quadraticCurveTo(-2, -318, -8, -272);
    ctx.quadraticCurveTo(-46, -250, -84, -268);
    ctx.closePath(); ctx.fill();
    for (const ex of [-70, -24]) {
      const eg = ctx.createRadialGradient(ex - 5, -300, 2, ex, -294, 20);
      eg.addColorStop(0, '#e8ffb0'); eg.addColorStop(1, '#3d6b1e');
      ctx.fillStyle = eg;
      ctx.beginPath(); ctx.ellipse(ex, -294, 15, 19, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e3312';
      ctx.beginPath(); ctx.arc(ex - 4, -294, 5, 0, Math.PI * 2); ctx.fill();
    }
  },
  spider(ctx, t, seed) {
    ctx.strokeStyle = 'rgba(210,235,235,0.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = -2.6 + i * 0.62;
      ctx.beginPath(); ctx.moveTo(10, -170);
      ctx.lineTo(10 + Math.cos(a) * 190, -170 + Math.sin(a) * 190); ctx.stroke();
    }
    for (let r = 46; r < 190; r += 36) {
      ctx.beginPath(); ctx.arc(10, -170, r, -2.6, 0.5); ctx.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const bend = -150 + i * 34;
      leg(ctx, -30 + i * 22, -150, bend, -216 + i * 26, bend - 26, -6 - i * 4, '#3a2c4a', 10);
      leg(ctx, 30 + i * 16, -146, 120 + i * 22, -200 + i * 30, 150 + i * 18, -8, '#3a2c4a', 10);
    }
    abdomen(ctx, 62, -168, 150, 78, 0.15, '#6b4a8c', '#3a2c4a', 'rgba(240,220,255,0.35)');
    thoraxHead(ctx, -34, -176, 44, '#54386e', '#2c1f3a', '#d64533');
    ctx.fillStyle = '#ff8a70';
    for (const [ex, ey] of [[-92, -206], [-78, -216], [-64, -208]]) {
      ctx.beginPath(); ctx.arc(ex, ey, 5, 0, Math.PI * 2); ctx.fill();
    }
  },
  termite(ctx, t) {
    leg(ctx, -30, -96, -82, -50, -100, -2, '#8a6a4a', 9);
    leg(ctx, 14, -92, 0, -44, -12, -2, '#8a6a4a', 9);
    leg(ctx, 52, -96, 84, -48, 104, -2, '#8a6a4a', 9);
    abdomen(ctx, 72, -138, 160, 70, 0.18, '#e8d0a8', '#b08c5a', 'rgba(140,105,60,0.55)');
    thoraxHead(ctx, -12, -164, 48, '#d9b47c', '#8a6a3d', '#6b3410');
    ctx.fillStyle = '#8a5a2a';
    ctx.beginPath();
    ctx.moveTo(-84, -216); ctx.quadraticCurveTo(-128, -236, -142, -204);
    ctx.quadraticCurveTo(-112, -192, -88, -196);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb52e';
    ctx.beginPath(); ctx.arc(-140, -202, 6, 0, Math.PI * 2); ctx.fill();
  },
  dragonfly(ctx, t) {
    wing(ctx, 0, -230, 210, 34, -0.32, t, 0.55);
    wing(ctx, 6, -218, 196, 30, 0.22, t, 0.45);
    wing(ctx, -6, -238, 180, 30, -0.85, t, 0.4);
    leg(ctx, -24, -150, -70, -92, -88, -30, '#1e4a52', 7);
    leg(ctx, 20, -146, 34, -88, 52, -26, '#1e4a52', 7);
    for (let i = 0; i < 6; i++) {
      const x = 34 + i * 30, y = -186 + i * 17, r = 24 - i * 2.6;
      const g = ctx.createRadialGradient(x - 6, y - 8, 3, x, y, r * 1.3);
      g.addColorStop(0, i % 2 ? '#2a8a8f' : '#35b5b0');
      g.addColorStop(1, '#14555c');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(x, y, r + 8, r, 0.5, 0, Math.PI * 2); ctx.fill();
    }
    thoraxHead(ctx, -22, -206, 46, '#35b5b0', '#14555c', '#0b3a44');
  },
  skunk(ctx, t, seed) {
    const tg = ctx.createLinearGradient(60, -260, 150, -60);
    tg.addColorStop(0, '#3a3f4a'); tg.addColorStop(1, '#15181e');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(52, -120);
    ctx.quadraticCurveTo(150, -190, 138, -292);
    ctx.quadraticCurveTo(96, -330, 66, -282);
    ctx.quadraticCurveTo(44, -210, 52, -120);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4f0e6';
    ctx.beginPath();
    ctx.moveTo(84, -140);
    ctx.quadraticCurveTo(128, -210, 116, -292);
    ctx.quadraticCurveTo(94, -300, 84, -262);
    ctx.quadraticCurveTo(72, -200, 84, -140);
    ctx.closePath(); ctx.fill();
    furryBody(ctx, 0, -118, 96, 72, '#4a5160', '#1c1f26', seed);
    ctx.fillStyle = '#f4f0e6';
    ctx.beginPath(); ctx.ellipse(-6, -168, 78, 26, -0.12, 0, Math.PI * 2); ctx.fill();
    furryBody(ctx, -88, -168, 44, 40, '#4a5160', '#1c1f26', seed + 2);
    ctx.fillStyle = '#f4f0e6';
    ctx.beginPath(); ctx.ellipse(-92, -188, 15, 30, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#15181e';
    ctx.beginPath(); ctx.ellipse(-128, -152, 12, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-98, -176, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-100, -178, 2.2, 0, Math.PI * 2); ctx.fill();
    leg(ctx, -56, -62, -66, -30, -76, -2, '#1c1f26', 16);
    leg(ctx, 48, -60, 58, -28, 70, -2, '#1c1f26', 16);
  },
  raccoon(ctx, t, seed) {
    for (let i = 0; i < 5; i++) {
      const x = 84 + i * 13, y = -96 - i * 38;
      ctx.fillStyle = i % 2 ? '#8a8f99' : '#3a3f4a';
      ctx.beginPath(); ctx.ellipse(x, y, 30 - i * 2, 34 - i * 2, 0.3, 0, Math.PI * 2); ctx.fill();
    }
    furryBody(ctx, 0, -122, 92, 76, '#9aa0ab', '#565d69', seed);
    furryBody(ctx, -82, -186, 50, 46, '#aab0ba', '#565d69', seed + 4);
    ctx.fillStyle = '#23272f';
    ctx.beginPath(); ctx.ellipse(-96, -194, 38, 17, -0.18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4f0e6';
    ctx.beginPath(); ctx.ellipse(-112, -162, 24, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#15181e';
    ctx.beginPath(); ctx.ellipse(-132, -168, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(-102, -196, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#15181e';
    ctx.beginPath(); ctx.arc(-104, -196, 3.6, 0, Math.PI * 2); ctx.fill();
    for (const ex of [-108, -56]) {
      ctx.fillStyle = '#565d69';
      ctx.beginPath();
      ctx.moveTo(ex - 14, -222); ctx.lineTo(ex, -254); ctx.lineTo(ex + 16, -224);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8b8c8';
      ctx.beginPath();
      ctx.moveTo(ex - 7, -226); ctx.lineTo(ex, -244); ctx.lineTo(ex + 8, -227);
      ctx.closePath(); ctx.fill();
    }
    leg(ctx, -52, -128, -104, -104, -128, -66, '#565d69', 17);
    leg(ctx, -40, -84, -72, -44, -88, -4, '#454b56', 18);
    leg(ctx, 52, -80, 66, -40, 80, -4, '#454b56', 18);
  },
  bear(ctx, t, seed) {
    furryBody(ctx, 6, -140, 108, 96, '#8a5f3d', '#54371e', seed);
    furryBody(ctx, -86, -216, 56, 52, '#9c6f47', '#54371e', seed + 6);
    ctx.fillStyle = '#d9b47c';
    ctx.beginPath(); ctx.ellipse(-128, -196, 30, 23, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c1c10';
    ctx.beginPath(); ctx.ellipse(-150, -206, 13, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff8ea';
    for (const tx of [-138, -122]) {
      ctx.beginPath();
      ctx.moveTo(tx, -182); ctx.lineTo(tx + 6, -164); ctx.lineTo(tx + 12, -182);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#2c1c10';
    ctx.beginPath(); ctx.arc(-100, -232, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-102, -234, 2.4, 0, Math.PI * 2); ctx.fill();
    for (const ex of [-116, -58]) {
      ctx.fillStyle = '#54371e';
      ctx.beginPath(); ctx.arc(ex, -262, 19, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d9b47c';
      ctx.beginPath(); ctx.arc(ex, -262, 10, 0, Math.PI * 2); ctx.fill();
    }
    leg(ctx, -62, -168, -128, -150, -152, -104, '#6b4526', 34);
    ctx.strokeStyle = '#e8dcc4'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-158 + i * 13, -100);
      ctx.quadraticCurveTo(-166 + i * 13, -78, -156 + i * 13, -66);
      ctx.stroke();
    }
    leg(ctx, -44, -66, -58, -32, -70, -2, '#54371e', 30);
    leg(ctx, 62, -64, 76, -30, 90, -2, '#54371e', 30);
  },
  badger(ctx, t, seed) {
    furryBody(ctx, 4, -108, 122, 80, '#9aa0ab', '#4a4f59', seed);
    ctx.fillStyle = '#f4f0e6';
    ctx.beginPath(); ctx.ellipse(-92, -146, 56, 46, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#23272f';
    ctx.beginPath(); ctx.ellipse(-104, -156, 44, 15, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-88, -182, 34, 12, -0.9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#15181e';
    ctx.beginPath(); ctx.ellipse(-144, -128, 13, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(-112, -158, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#15181e';
    ctx.beginPath(); ctx.arc(-114, -158, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff8ea';
    for (const tx of [-136, -120]) {
      ctx.beginPath();
      ctx.moveTo(tx, -112); ctx.lineTo(tx + 6, -94); ctx.lineTo(tx + 12, -112);
      ctx.closePath(); ctx.fill();
    }
    leg(ctx, -66, -92, -122, -76, -146, -40, '#3a3f4a', 26);
    ctx.strokeStyle = '#e8dcc4'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-154 + i * 12, -36);
      ctx.quadraticCurveTo(-162 + i * 12, -14, -152 + i * 12, -4);
      ctx.stroke();
    }
    leg(ctx, -30, -52, -42, -26, -54, -2, '#3a3f4a', 24);
    leg(ctx, 66, -50, 80, -24, 94, -2, '#3a3f4a', 24);
    ctx.fillStyle = '#2c1c10';
    for (const [sx, sy] of [[-20, -178], [38, -190], [76, -164]]) {
      ctx.beginPath();
      ctx.moveTo(sx, sy); ctx.lineTo(sx + 5, sy - 16); ctx.lineTo(sx + 10, sy);
      ctx.closePath(); ctx.fill();
    }
  },
  queen(ctx, t, seed) {
    leg(ctx, -26, -110, -78, -56, -96, -2, '#33180a', 11);
    leg(ctx, 22, -104, 8, -50, -4, -2, '#33180a', 11);
    leg(ctx, 52, -108, 80, -52, 100, -2, '#33180a', 11);
    wing(ctx, 16, -262, 242, 76, -0.5, t, 0.62);
    wing(ctx, 4, -278, 212, 64, -0.98, t, 0.48);
    const gown = ctx.createLinearGradient(0, -240, 110, 0);
    gown.addColorStop(0, '#ffb52e'); gown.addColorStop(0.55, '#e08a00'); gown.addColorStop(1, '#8a4d06');
    ctx.fillStyle = gown;
    ctx.beginPath();
    ctx.moveTo(2, -238);
    ctx.bezierCurveTo(74, -244, 116, -150, 110, -42);
    ctx.quadraticCurveTo(108, -4, 72, -2);
    ctx.quadraticCurveTo(18, 2, 2, -62);
    ctx.quadraticCurveTo(-12, -160, 2, -238);
    ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = 'rgba(44,24,8,0.88)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(48, -198 + i * 46, 70, 14, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.30)';
    ctx.beginPath(); ctx.ellipse(22, -196, 20, 72, 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#5a2c3a';
    ctx.beginPath();
    ctx.moveTo(-42, -244);
    ctx.quadraticCurveTo(24, -280, 54, -232);
    ctx.quadraticCurveTo(34, -176, -10, -168);
    ctx.quadraticCurveTo(-48, -196, -42, -244);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4e8d8';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(-38 + i * 14, -234 + Math.sin(i * 1.4) * 7, 9.5, 0, Math.PI * 2);
      ctx.fill();
    }
    const { hx, hy } = thoraxHead(ctx, -22, -252, 58, '#7a3c12', '#33180a', '#c41f08');
    ctx.fillStyle = '#ffc53d';
    ctx.beginPath();
    const cx0 = hx - 40, cy0 = hy - 56;
    ctx.moveTo(cx0, cy0 + 18);
    for (let i = 0; i < 5; i++) {
      ctx.lineTo(cx0 + 9 + i * 18, cy0 - 34 - (i === 2 ? 16 : 0));
      ctx.lineTo(cx0 + 18 + i * 18, cy0 + 18);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a5a12'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#d64533';
    ctx.beginPath(); ctx.arc(cx0 + 45, cy0 + 5, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(cx0 + 42, cy0 + 2, 3, 0, Math.PI * 2); ctx.fill();
    leg(ctx, -56, -222, -116, -208, -140, -172, '#33180a', 10);
    ctx.save(); ctx.translate(-140, -172); ctx.rotate(0.42);
    ctx.fillStyle = '#8a5a12'; ctx.fillRect(-5, -4, 10, 104);
    const lance = ctx.createLinearGradient(0, -92, 0, 0);
    lance.addColorStop(0, '#ffe3a3'); lance.addColorStop(1, '#e08a00');
    ctx.fillStyle = lance;
    ctx.beginPath();
    ctx.moveTo(-14, -2); ctx.quadraticCurveTo(0, -96, 14, -2);
    ctx.quadraticCurveTo(0, 10, -14, -2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d64533';
    ctx.beginPath(); ctx.arc(0, -18, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },
};
