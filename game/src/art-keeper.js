// art-keeper.js — the beekeeper hero, painted in canvas paths.
// Cream veil suit, amber gloves, a lit smoker in one hand and a dripping
// honey frame in the other. Warm light from the left, teal rim from the
// right, so the figure pops against the deep-teal hive backdrop.

import { PAL, speckle } from './util.js';

export function drawKeeper(ctx, x, groundY, s, t, hurt = 0) {
  const bob = Math.sin(t * 1.6) * 4 * s;
  ctx.save();
  ctx.translate(x, groundY + bob);
  ctx.scale(s, s);

  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 6, 105, 16, 0, 0, Math.PI * 2); ctx.fill();

  const suit = hurt > 0.05 ? '#f3c1a8' : '#f6ecd4';
  const suitShade = hurt > 0.05 ? '#d98d6d' : '#d9c69c';
  const suitDeep = '#b39b6d';

  for (const side of [-1, 1]) {
    const hipX = side * 34, kneeX = side * 44, bootX = side * 52;
    const leg = ctx.createLinearGradient(hipX - 26, -170, hipX + 26, 0);
    leg.addColorStop(0, suit); leg.addColorStop(1, suitShade);
    ctx.fillStyle = leg;
    ctx.beginPath();
    ctx.moveTo(hipX - 27, -176);
    ctx.quadraticCurveTo(kneeX - 30, -95, bootX - 24, -34);
    ctx.lineTo(bootX + 26, -34);
    ctx.quadraticCurveTo(kneeX + 28, -95, hipX + 27, -176);
    ctx.closePath(); ctx.fill();
    const boot = ctx.createLinearGradient(bootX - 26, -40, bootX + 30, 0);
    boot.addColorStop(0, '#c97e10'); boot.addColorStop(1, '#8a5a12');
    ctx.fillStyle = boot;
    ctx.beginPath();
    ctx.moveTo(bootX - 25, -38); ctx.lineTo(bootX + 25, -38);
    ctx.lineTo(bootX + 30, -6);
    ctx.quadraticCurveTo(bootX + 34, 2, bootX + 22, 2);
    ctx.lineTo(bootX - 26, 2);
    ctx.quadraticCurveTo(bootX - 30, -12, bootX - 25, -38);
    ctx.closePath(); ctx.fill();
  }

  const torso = ctx.createLinearGradient(-78, -320, 82, -160);
  torso.addColorStop(0, '#fffaf0'); torso.addColorStop(0.55, suit); torso.addColorStop(1, suitShade);
  ctx.fillStyle = torso;
  ctx.beginPath();
  ctx.moveTo(-58, -168);
  ctx.quadraticCurveTo(-84, -240, -66, -300);
  ctx.quadraticCurveTo(-40, -330, 0, -332);
  ctx.quadraticCurveTo(44, -330, 68, -298);
  ctx.quadraticCurveTo(86, -238, 58, -168);
  ctx.quadraticCurveTo(0, -150, -58, -168);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(150,120,70,0.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const fx of [-40, -16, 22, 46]) {
    ctx.beginPath();
    ctx.moveTo(fx, -310);
    ctx.quadraticCurveTo(fx + 6, -240, fx - 2, -180);
    ctx.stroke();
  }
  ctx.strokeStyle = suitDeep; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(2, -326); ctx.lineTo(2, -196); ctx.stroke();
  ctx.fillStyle = '#8a5a12';
  ctx.fillRect(-60, -196, 120, 20);
  ctx.fillStyle = PAL.honey;
  ctx.fillRect(-13, -194, 26, 16);
  ctx.fillStyle = '#a86e0e';
  ctx.beginPath(); ctx.roundRect(30, -192, 34, 40, 7); ctx.fill();
  ctx.fillStyle = PAL.amber;
  ctx.beginPath(); ctx.roundRect(30, -192, 34, 14, 7); ctx.fill();

  drawArm(ctx, -62, -296, -118, -216, -132, -150, suit, suitShade);
  drawSmoker(ctx, -140, -128, t);
  drawArm(ctx, 62, -296, 122, -252, 138, -196, suit, suitShade);
  drawHoneyFrame(ctx, 168, -238, t);

  const face = ctx.createRadialGradient(-8, -368, 6, 0, -360, 52);
  face.addColorStop(0, '#e8b98d'); face.addColorStop(1, '#9c6b42');
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.ellipse(0, -358, 37, 44, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c1c10';
  ctx.beginPath(); ctx.ellipse(-13, -362, 4.5, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(14, -362, 4.5, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-22, -376); ctx.lineTo(-5, -372); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(23, -376); ctx.lineTo(6, -372); ctx.stroke();
  ctx.strokeStyle = '#7a4a28'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(-9, -332); ctx.quadraticCurveTo(1, -328, 11, -333); ctx.stroke();
  const mesh = ctx.createLinearGradient(-70, -430, 70, -300);
  mesh.addColorStop(0, 'rgba(255,244,220,0.46)');
  mesh.addColorStop(0.5, 'rgba(255,244,220,0.22)');
  mesh.addColorStop(1, 'rgba(120,90,40,0.28)');
  ctx.fillStyle = mesh;
  ctx.beginPath();
  ctx.moveTo(-64, -312);
  ctx.quadraticCurveTo(-72, -408, 0, -424);
  ctx.quadraticCurveTo(72, -408, 64, -312);
  ctx.quadraticCurveTo(0, -296, -64, -312);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,90,40,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(90,70,40,0.20)'; ctx.lineWidth = 1.4;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath(); ctx.moveTo(i * 11, -428); ctx.lineTo(i * 11 + 14, -300); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i * 11, -428); ctx.lineTo(i * 11 - 14, -300); ctx.stroke();
  }
  ctx.restore();
  const brim = ctx.createLinearGradient(-96, -420, 96, -396);
  brim.addColorStop(0, '#fff6e0'); brim.addColorStop(1, suitShade);
  ctx.fillStyle = brim;
  ctx.beginPath(); ctx.ellipse(0, -406, 98, 21, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PAL.amber;
  ctx.beginPath(); ctx.ellipse(0, -412, 56, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath(); ctx.ellipse(0, -424, 48, 17, 0, Math.PI, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = 'rgba(64,200,205,0.55)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(66, -300);
  ctx.quadraticCurveTo(86, -238, 58, -172);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(64, -398);
  ctx.quadraticCurveTo(70, -348, 60, -316);
  ctx.stroke();

  ctx.restore();

  drawCompanionBees(ctx, x, groundY - 410 * s, s, t);
}

function drawArm(ctx, sx, sy, ex, ey, hx, hy, suit, shade) {
  const g = ctx.createLinearGradient(sx, sy, hx, hy);
  g.addColorStop(0, suit); g.addColorStop(1, shade);
  ctx.strokeStyle = g; ctx.lineCap = 'round';
  ctx.lineWidth = 40;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(ex, ey, hx, hy); ctx.stroke();
  const glove = ctx.createRadialGradient(hx - 8, hy - 10, 4, hx, hy, 30);
  glove.addColorStop(0, '#ffb52e'); glove.addColorStop(1, '#b96f08');
  ctx.fillStyle = glove;
  ctx.beginPath(); ctx.ellipse(hx, hy, 25, 29, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(120,70,5,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(hx - 14 + i * 13, hy + 12);
    ctx.quadraticCurveTo(hx - 12 + i * 13, hy + 26, hx - 8 + i * 13, hy + 28);
    ctx.stroke();
  }
}

export function drawSmoker(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y);
  const steel = ctx.createLinearGradient(-26, 0, 26, 0);
  steel.addColorStop(0, '#d7dee2'); steel.addColorStop(0.5, '#8fa3ab'); steel.addColorStop(1, '#5d7078');
  ctx.fillStyle = steel;
  ctx.beginPath(); ctx.roundRect(-25, -6, 50, 62, 8); ctx.fill();
  ctx.fillStyle = '#e8b13c';
  ctx.beginPath();
  ctx.moveTo(-25, -6); ctx.lineTo(0, -52); ctx.lineTo(25, -6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5a12';
  ctx.beginPath(); ctx.ellipse(0, -50, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a86e0e';
  ctx.beginPath(); ctx.roundRect(-52, 2, 24, 48, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(90,55,5,0.6)'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(-52, 12 + i * 11); ctx.lineTo(-28, 12 + i * 11); ctx.stroke();
  }
  const ember = ctx.createRadialGradient(0, -50, 1, 0, -50, 16);
  ember.addColorStop(0, 'rgba(255,170,40,0.9)'); ember.addColorStop(1, 'rgba(255,120,20,0)');
  ctx.fillStyle = ember;
  ctx.beginPath(); ctx.arc(0, -50, 16, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  drawSmokerSmoke(ctx, x, y - 54, t, 1);
}

export function drawSmokerSmoke(ctx, x, y, t, scale = 1) {
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const phase = (t * 0.24 + i / 7) % 1;
    const px = x + Math.sin(phase * 9 + i) * 16 * scale - phase * 34 * scale;
    const py = y - phase * 120 * scale;
    const r = (9 + phase * 30) * scale;
    const a = 0.34 * (1 - phase) * Math.min(1, phase * 6);
    const g = ctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(230,240,238,${a})`);
    g.addColorStop(1, 'rgba(230,240,238,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawHoneyFrame(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(0.06);
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#8a5a2a';
  ctx.beginPath(); ctx.roundRect(-58, -76, 116, 152, 8); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  const comb = ctx.createLinearGradient(-48, -66, 48, 66);
  comb.addColorStop(0, '#ffd968'); comb.addColorStop(0.6, '#f2a71b'); comb.addColorStop(1, '#c97e10');
  ctx.fillStyle = comb;
  ctx.beginPath(); ctx.roundRect(-47, -65, 94, 130, 5); ctx.fill();
  const rnd = speckle(77);
  ctx.strokeStyle = 'rgba(138,90,18,0.55)'; ctx.lineWidth = 2;
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 6; col++) {
      const cx = -38 + col * 15.5 + (row % 2) * 7.7;
      const cy = -56 + row * 14;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 2;
        const px = cx + 8.4 * Math.cos(a), py = cy + 8.4 * Math.sin(a);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      if (rnd() > 0.45) { ctx.fillStyle = 'rgba(255,227,163,0.5)'; ctx.fill(); }
      ctx.stroke();
    }
  }
  const drip = (t * 0.5) % 1;
  ctx.fillStyle = '#ffb52e';
  ctx.beginPath();
  ctx.ellipse(38, 74 + drip * 26, 5 - drip * 2, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCompanionBees(ctx, cx, cy, s, t) {
  for (let i = 0; i < 3; i++) {
    const a = t * (1.1 + i * 0.23) + i * 2.1;
    const x = cx + Math.cos(a) * (152 + i * 30) * s;
    const y = cy + Math.sin(a * 1.7) * 30 * s - i * 16 * s;
    drawBee(ctx, x, y, s * 0.9, Math.cos(a) > 0 ? 1 : -1, t * 40 + i);
  }
}

export function drawBee(ctx, x, y, s, dir = 1, flap = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s);
  ctx.fillStyle = 'rgba(220,245,245,0.65)';
  const wing = Math.sin(flap) * 0.5;
  ctx.beginPath(); ctx.ellipse(-2, -13, 13, 6, -0.6 + wing, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(6, -13, 11, 5, 0.5 - wing, 0, Math.PI * 2); ctx.fill();
  const body = ctx.createRadialGradient(-4, -5, 2, 0, 0, 17);
  body.addColorStop(0, '#ffd968'); body.addColorStop(1, '#e08a00');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 0, 16, 12.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c1c10';
  ctx.beginPath(); ctx.ellipse(-4, 0, 3.4, 11.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(5, 0, 3, 10.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(14, -3, 2.2, 0, Math.PI * 2); ctx.fill(); // eye
  ctx.restore();
}
