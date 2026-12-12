// ui-hud.js — backdrop, top bar, COMB meter, intent banners, plates.
// The HUD carries the proof of depth: relic row, deck/discard counts,
// floor indicator, and the footer statistics strip on every screen.

import { PAL, W, H, hexPath, roundRectPath, panel, label, glow, speckle, clamp } from './util.js';
import { RELIC_BY_ID } from './data-relics.js';
import { intentLabel } from './combat.js';

export const FOOTER_TEXT =
  '64 Cards (+Upgrades)  ·  24 Relics  ·  18 Foes + 3 Bosses  ·  3 Acts × 15 Floors  ·  COMB → HONEY RUSH ×2';

export function drawBackdrop(ctx, t, act = 1) {
  const hues = [null,
    ['#0e3a40', '#07222a', '#14555c'],
    ['#123a34', '#081f1c', '#1a5c4a'],
    ['#2e1a33', '#160a1e', '#4a2450']][act] || ['#0e3a40', '#07222a', '#14555c'];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, hues[2]); g.addColorStop(0.45, hues[0]); g.addColorStop(1, hues[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(255,197,61,0.07)'; ctx.lineWidth = 3;
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 12; col++) {
      hexPath(ctx, 60 + col * 112 + (row % 2) * 56, 40 + row * 97, 62);
      ctx.stroke();
    }
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const x0 = 120 + i * 210;
    const ray = ctx.createLinearGradient(x0, 0, x0 + 260, H * 0.75);
    ray.addColorStop(0, 'rgba(255,214,120,0.13)');
    ray.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(x0, 0); ctx.lineTo(x0 + 90, 0);
    ctx.lineTo(x0 + 380, H * 0.78); ctx.lineTo(x0 + 190, H * 0.78);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  const rnd = speckle(4242 + act);
  for (let i = 0; i < 9; i++) {
    const x = 40 + i * 150 + rnd() * 50;
    const len = 44 + rnd() * 90;
    const wid = 34 + rnd() * 30;
    const cg = ctx.createLinearGradient(x, 0, x, len + 60);
    cg.addColorStop(0, 'rgba(20,40,44,0.95)');
    cg.addColorStop(1, 'rgba(90,58,8,0.9)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(x - wid, -6);
    ctx.quadraticCurveTo(x - wid, len, x, len + 34);
    ctx.quadraticCurveTo(x + wid, len, x + wid, -6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,197,61,0.16)';
    for (let c = 0; c < 7; c++) {
      hexPath(ctx, x + (rnd() - 0.5) * wid * 1.3, 12 + rnd() * len, 8 + rnd() * 5);
      ctx.fill();
    }
    if (rnd() > 0.45) {
      const drip = (t * 0.22 + rnd()) % 1;
      ctx.fillStyle = 'rgba(255,181,46,0.85)';
      ctx.beginPath();
      ctx.ellipse(x, len + 38 + drip * 60, 3.5 - drip * 1.6, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const floor = ctx.createLinearGradient(0, H * 0.66, 0, H);
  floor.addColorStop(0, 'rgba(0,0,0,0)');
  floor.addColorStop(0.35, 'rgba(64,44,16,0.55)');
  floor.addColorStop(1, 'rgba(30,20,8,0.9)');
  ctx.fillStyle = floor;
  ctx.fillRect(0, H * 0.66, W, H * 0.34);
  glow(ctx, W * 0.5, H * 0.8, 560, 'rgba(255,170,50,0.55)', 0.16);

  const motes = speckle(99);
  ctx.fillStyle = 'rgba(255,227,163,0.5)';
  for (let i = 0; i < 42; i++) {
    const mx = (motes() * W + t * (6 + motes() * 12)) % W;
    const my = motes() * H * 0.85 + Math.sin(t * 0.8 + i) * 9;
    ctx.globalAlpha = 0.16 + motes() * 0.4;
    ctx.beginPath(); ctx.arc(mx, my, 1.4 + motes() * 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}

export function drawTopBar(ctx, G) {
  panel(ctx, 14, 12, W - 28, 52, 14, 'rgba(8,30,36,0.86)', 'rgba(255,197,61,0.35)');
  ctx.fillStyle = '#d64533';
  ctx.beginPath();
  ctx.moveTo(44, 46);
  ctx.bezierCurveTo(24, 30, 30, 16, 44, 24);
  ctx.bezierCurveTo(58, 16, 64, 30, 44, 46);
  ctx.fill();
  label(ctx, `${G.hp}/${G.maxHp}`, 74, 38, '800 21px Georgia, serif', PAL.cream, 'left');
  const hpFrac = clamp(G.hp / G.maxHp, 0, 1);
  roundRectPath(ctx, 140, 29, 150, 17, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  roundRectPath(ctx, 140, 29, Math.max(10, 150 * hpFrac), 17, 8);
  ctx.fillStyle = hpFrac > 0.35 ? '#7fb069' : '#d64533'; ctx.fill();

  hexPath(ctx, 330, 38, 14);
  ctx.fillStyle = PAL.honey; ctx.fill();
  ctx.strokeStyle = '#8a5a12'; ctx.lineWidth = 2; ctx.stroke();
  label(ctx, `${G.pollen} Pollen`, 352, 38, '700 19px Georgia, serif', PAL.paleHoney, 'left');

  label(ctx, `Act ${['I', 'II', 'III'][G.act - 1]} · Floor ${Math.min(15, G.floor + 1)}/15`,
    W / 2, 38, '700 20px Georgia, serif', PAL.cream);

  let rx = W - 196;
  for (const id of G.relics.slice(-9)) {
    const relic = RELIC_BY_ID[id];
    hexPath(ctx, rx, 38, 17);
    ctx.fillStyle = 'rgba(20,50,56,0.95)'; ctx.fill();
    ctx.strokeStyle = relic.color; ctx.lineWidth = 2; ctx.stroke();
    label(ctx, relic.glyph, rx, 39, '700 16px Georgia, serif', relic.color);
    rx -= 40;
  }
  label(ctx, `Deck ${G.deck.length}`, W - 92, 38, '700 18px Georgia, serif', PAL.sky);
  label(ctx, G.muted ? '♪̸' : '♪', W - 36, 38, '700 20px Georgia, serif', PAL.sky);
}

export function drawCombMeter(ctx, G, cx, cy) {
  const C = G.combat;
  const cellR = 21, gap = cellR * 1.78;
  const totalW = gap * (C.combMax - 1);
  panel(ctx, cx - totalW / 2 - 124, cy - 34, totalW + 248, 68, 16,
    'rgba(8,30,36,0.88)', C.rushArmed ? PAL.honey : 'rgba(255,197,61,0.4)');
  label(ctx, 'COMB', cx - totalW / 2 - 62, cy - 8, '800 17px Georgia, serif', PAL.paleHoney);
  label(ctx, `${C.comb}/${C.combMax}`, cx - totalW / 2 - 62, cy + 15, '800 17px Georgia, serif', PAL.honey);
  for (let i = 0; i < C.combMax; i++) {
    const x = cx - totalW / 2 + i * gap;
    const filled = C.rushArmed || i < C.comb;
    hexPath(ctx, x, cy, cellR);
    if (filled) {
      const g = ctx.createLinearGradient(x, cy - cellR, x, cy + cellR);
      g.addColorStop(0, '#ffe3a3'); g.addColorStop(1, '#e08a00');
      ctx.fillStyle = g; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.ellipse(x - 5, cy - 7, 6, 4, -0.5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255,227,163,0.10)'; ctx.fill();
    }
    ctx.strokeStyle = filled ? '#8a5a12' : 'rgba(255,197,61,0.55)';
    ctx.lineWidth = 2.4; ctx.stroke();
  }
  const rushText = C.rushArmed ? 'HONEY RUSH ×2 ARMED!' : `HONEY RUSH ×2 AT ${C.combMax}`;
  label(ctx, rushText, cx + totalW / 2 + 66, cy, '800 13.5px Georgia, serif',
    C.rushArmed ? PAL.honey : PAL.paleHoney);
}

export function drawIntentBanner(ctx, foe, cx, cy) {
  const { kind, text } = intentLabel(foe);
  const colors = {
    attack: ['#a83c1e', '#ffd9c9'], defend: ['#14555c', '#bfe8e2'],
    buff: ['#8a4d06', '#ffe3a3'], debuff: ['#54386e', '#e4d5ff'],
    summon: ['#6e2410', '#ffc9a3'], none: ['#333', '#ccc'],
  }[kind];
  const icons = { attack: '⚔', defend: '🛡', buff: '↑', debuff: '☁', summon: '✚', none: '…' };
  ctx.font = '800 21px Georgia, serif';
  const w = ctx.measureText(text).width + 64;
  panel(ctx, cx - w / 2, cy - 21, w, 42, 12, colors[0], 'rgba(255,244,220,0.75)');
  label(ctx, icons[kind], cx - w / 2 + 24, cy + 1, '800 20px Georgia, serif', colors[1]);
  label(ctx, text, cx + 14, cy + 1, '800 21px Georgia, serif', colors[1]);
  ctx.fillStyle = colors[0];
  ctx.beginPath();
  ctx.moveTo(cx - 9, cy + 20); ctx.lineTo(cx + 9, cy + 20); ctx.lineTo(cx, cy + 33);
  ctx.closePath(); ctx.fill();
}

export function drawStatusChips(ctx, status, block, cx, cy) {
  const chips = [];
  if (block > 0) chips.push([`🛡 ${block}`, '#14555c', '#bfe8e2']);
  if (status.sting > 0) chips.push([`STING ${status.sting}`, '#3d6b35', '#d8f0c8']);
  if (status.smoke > 0) chips.push([`SMOKE ${status.smoke}`, '#4a5a60', '#e8f0ee']);
  if (status.drowsy > 0) chips.push([`DROWSY ${status.drowsy}`, '#54386e', '#e4d5ff']);
  if (status.frenzy > 0) chips.push([`FRENZY +${status.frenzy}`, '#a83c1e', '#ffd9c9']);
  if (status.guarded > 0) chips.push([`GUARDED ${status.guarded}`, '#14555c', '#bfe8e2']);
  if (!chips.length) return;
  ctx.font = '700 13px Verdana, sans-serif';
  const widths = chips.map(([t]) => ctx.measureText(t).width + 20);
  let x = cx - widths.reduce((a, b) => a + b + 6, -6) / 2;
  chips.forEach(([text, bg, fg], i) => {
    panel(ctx, x, cy - 13, widths[i], 26, 13, bg, 'rgba(255,244,220,0.4)');
    label(ctx, text, x + widths[i] / 2, cy + 1, '700 13px Verdana, sans-serif', fg);
    x += widths[i] + 6;
  });
}

export function drawHpPlate(ctx, name, hp, maxHp, cx, cy, width = 240, boss = false) {
  label(ctx, name, cx, cy - 16, `800 ${boss ? 21 : 18}px Georgia, serif`, PAL.cream, 'center',
    'rgba(8,30,36,0.72)');
  roundRectPath(ctx, cx - width / 2, cy, width, 20, 10);
  ctx.fillStyle = 'rgba(8,30,36,0.85)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,244,220,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  const frac = clamp(hp / maxHp, 0, 1);
  if (frac > 0) {
    const g = ctx.createLinearGradient(cx - width / 2, 0, cx + width / 2, 0);
    g.addColorStop(0, '#d64533'); g.addColorStop(1, '#ef7d54');
    roundRectPath(ctx, cx - width / 2 + 2, cy + 2, Math.max(8, (width - 4) * frac), 16, 8);
    ctx.fillStyle = g; ctx.fill();
  }
  label(ctx, `${Math.max(0, hp)} / ${maxHp}`, cx, cy + 11, '800 14px Verdana, sans-serif', '#fff');
}

export function drawFloaters(ctx, C, anchors, dt) {
  for (const f of C.floaters) {
    f.t += dt;
    const a = anchors[f.anchor === 'keeper' || f.anchor === 'comb' ? f.anchor : 'foe:' + f.anchor.id] ||
      anchors.keeper;
    const p = f.t / f.ttl;
    if (p >= 1) continue;
    const y = a.y + (f.dy || 0) - p * 74;
    const scale = p < 0.16 ? 0.6 + (p / 0.16) * 0.55 : 1.15 - Math.max(0, p - 0.16) * 0.18;
    ctx.save();
    ctx.globalAlpha = p > 0.72 ? 1 - (p - 0.72) / 0.28 : 1;
    ctx.font = `900 ${Math.round(f.size * scale)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(20,10,2,0.85)';
    ctx.strokeText(f.text, a.x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, a.x, y);
    ctx.restore();
  }
  C.floaters = C.floaters.filter((f) => f.t < f.ttl);
}

export function drawBanner(ctx, C, dt) {
  if (!C.banner) return;
  C.banner.t += dt;
  const p = C.banner.t / C.banner.ttl;
  if (p >= 1) { C.banner = null; return; }
  const pop = p < 0.18 ? 0.7 + (p / 0.18) * 0.4 : 1.1 - Math.max(0, p - 0.18) * 0.12;
  ctx.save();
  ctx.globalAlpha = p > 0.78 ? 1 - (p - 0.78) / 0.22 : 1;
  ctx.translate(560, 212);
  ctx.scale(pop, pop);
  glow(ctx, 0, 0, 340, 'rgba(255,170,50,0.8)', 0.5);
  ctx.font = '900 58px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(58,32,2,0.9)';
  ctx.strokeText(C.banner.text, 0, 0);
  const g = ctx.createLinearGradient(0, -34, 0, 34);
  g.addColorStop(0, '#fff4dc'); g.addColorStop(0.55, '#ffc53d'); g.addColorStop(1, '#e08a00');
  ctx.fillStyle = g;
  ctx.fillText(C.banner.text, 0, 0);
  if (C.banner.sub) {
    ctx.font = '700 21px Georgia, serif';
    ctx.lineWidth = 5;
    ctx.strokeText(C.banner.sub, 0, 48);
    ctx.fillStyle = PAL.cream;
    ctx.fillText(C.banner.sub, 0, 48);
  }
  ctx.restore();
}

export function drawFooter(ctx) {
  ctx.fillStyle = 'rgba(6,22,26,0.88)';
  ctx.fillRect(0, H - 34, W, 34);
  ctx.fillStyle = 'rgba(255,197,61,0.5)';
  ctx.fillRect(0, H - 34, W, 2);
  label(ctx, FOOTER_TEXT, W / 2, H - 16, '700 16.5px Georgia, serif', PAL.paleHoney);
}

export function drawButton(ctx, x, y, w, h, text, { primary = false, disabled = false, font = 20 } = {}) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (disabled) { g.addColorStop(0, '#4a5a60'); g.addColorStop(1, '#2c3a3e'); }
  else if (primary) { g.addColorStop(0, '#ffc53d'); g.addColorStop(1, '#e08a00'); }
  else { g.addColorStop(0, '#1a6a72'); g.addColorStop(1, '#0f3d44'); }
  panel(ctx, x, y, w, h, 14, g, disabled ? 'rgba(255,255,255,0.2)' : 'rgba(255,244,220,0.65)');
  label(ctx, text, x + w / 2, y + h / 2 + 1, `800 ${font}px Georgia, serif`,
    disabled ? '#9fb8b5' : primary ? '#3a2604' : PAL.cream);
  return { x, y, w, h };
}
