// art-cards.js — card faces and their painted art windows.

import { PAL, hexPath, roundRectPath, wrapText } from './util.js';
import { cardText } from './data-cards.js';
import { drawBee } from './art-keeper.js';

const TYPE_STYLE = {
  attack: { frame: '#a83c1e', frame2: '#6e2410', ribbon: '#d64533', label: 'ATTACK' },
  skill: { frame: '#14555c', frame2: '#0b2e35', ribbon: '#2a8a8f', label: 'SKILL' },
  power: { frame: '#54386e', frame2: '#32204a', ribbon: '#7c5cbf', label: 'POWER' },
};
const RARITY_GEM = { starter: '#9aa0ab', common: '#bfe8e2', uncommon: '#35b5b0', rare: '#ffc53d' };

// Draw a full card face with top-left at (x, y), size w x h (~150x212).
export function drawCardFace(ctx, card, x, y, w, h, opts = {}) {
  const st = TYPE_STYLE[card.type];
  ctx.save();
  ctx.translate(x, y);
  if (opts.angle) { ctx.translate(w / 2, h / 2); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h / 2); }
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = opts.lift ? 22 : 10;
  ctx.shadowOffsetY = opts.lift ? 12 : 5;
  const frame = ctx.createLinearGradient(0, 0, 0, h);
  frame.addColorStop(0, st.frame); frame.addColorStop(1, st.frame2);
  roundRectPath(ctx, 0, 0, w, h, 14);
  ctx.fillStyle = frame; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.glow ? PAL.honey : 'rgba(255,227,163,0.55)';
  ctx.lineWidth = opts.glow ? 3.5 : 2;
  roundRectPath(ctx, 1.5, 1.5, w - 3, h - 3, 13); ctx.stroke();

  // art window
  const ax = 9, ay = 34, aw = w - 18, ah = h * 0.375;
  ctx.save();
  roundRectPath(ctx, ax, ay, aw, ah, 9); ctx.clip();
  cardArtScene(ctx, card.art, ax, ay, aw, ah);
  ctx.restore();
  roundRectPath(ctx, ax, ay, aw, ah, 9);
  ctx.strokeStyle = 'rgba(20,14,6,0.65)'; ctx.lineWidth = 2; ctx.stroke();

  // name banner
  ctx.fillStyle = 'rgba(10,26,30,0.82)';
  roundRectPath(ctx, 30, 7, w - 38, 24, 8); ctx.fill();
  ctx.fillStyle = PAL.cream;
  let nameSize = Math.min(15.5, w * 0.104);
  ctx.font = `700 ${nameSize}px Georgia, serif`;
  while (ctx.measureText(card.name + (card.upgraded ? '+' : '')).width > w - 52 && nameSize > 9) {
    nameSize -= 0.7;
    ctx.font = `700 ${nameSize}px Georgia, serif`;
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(card.name + (card.upgraded ? '+' : ''), w / 2 + 12, 20);

  // cost orb
  const orb = ctx.createRadialGradient(15, 13, 2, 19, 19, 20);
  orb.addColorStop(0, '#ffe3a3'); orb.addColorStop(0.6, PAL.amber); orb.addColorStop(1, '#a86e0e');
  ctx.fillStyle = orb;
  ctx.beginPath(); ctx.arc(19, 19, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6e4a06'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#3a2604';
  ctx.font = '800 19px Georgia, serif';
  ctx.fillText(String(card.cost), 19, 20);

  // type ribbon + rarity gem + honey mark
  const ry = ay + ah + 5;
  ctx.fillStyle = st.ribbon;
  roundRectPath(ctx, w / 2 - 42, ry, 84, 17, 8); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '700 10.5px Verdana, sans-serif';
  ctx.fillText(st.label, w / 2, ry + 9);
  ctx.fillStyle = RARITY_GEM[card.rarity];
  ctx.beginPath();
  ctx.moveTo(16, ry + 1); ctx.lineTo(23, ry + 9); ctx.lineTo(16, ry + 17); ctx.lineTo(9, ry + 9);
  ctx.closePath(); ctx.fill();
  if (card.honey) {
    hexPath(ctx, w - 17, ry + 9, 10);
    ctx.fillStyle = PAL.honey; ctx.fill();
    ctx.strokeStyle = '#8a5a12'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#6e4a06'; ctx.font = '800 10px Verdana, sans-serif';
    ctx.fillText('2', w - 17, ry + 10);
  }

  // rules text on parchment
  const ty = ry + 24;
  ctx.fillStyle = '#f7ecd2';
  roundRectPath(ctx, 9, ty, w - 18, h - ty - 9, 8); ctx.fill();
  ctx.fillStyle = '#33240f';
  ctx.font = `600 ${Math.max(10, w * 0.079)}px Verdana, sans-serif`;
  const lines = wrapText(ctx, cardText(card), w - 30).slice(0, 5);
  lines.forEach((line, i) => ctx.fillText(line, w / 2, ty + 14 + i * (w * 0.099)));
  ctx.restore();
}

// ---- art scenes -------------------------------------------------------------
// Each scene paints inside the clipped window (x, y, w, h).

function sky(ctx, x, y, w, h, top, bottom) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}

function sunDisc(ctx, cx, cy, r, color = '#ffd968') {
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 2.1);
  g.addColorStop(0, color); g.addColorStop(0.45, color + 'cc'); g.addColorStop(1, 'rgba(255,200,80,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, r * 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
}

function hills(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.quadraticCurveTo(x + w * 0.3, y + h * 0.62, x + w * 0.58, y + h * 0.8);
  ctx.quadraticCurveTo(x + w * 0.82, y + h * 0.66, x + w, y + h * 0.84);
  ctx.lineTo(x + w, y + h);
  ctx.closePath(); ctx.fill();
}

function bigSting(ctx, cx, cy, len, angle) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(angle);
  const g = ctx.createLinearGradient(0, -len / 2, 0, len / 2);
  g.addColorStop(0, '#ffe3a3'); g.addColorStop(1, '#a86e0e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-len * 0.14, -len / 2);
  ctx.quadraticCurveTo(0, len * 0.28, 0, len / 2);
  ctx.quadraticCurveTo(0, len * 0.28, len * 0.14, -len / 2);
  ctx.quadraticCurveTo(0, -len * 0.4, -len * 0.14, -len / 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d64533';
  ctx.beginPath(); ctx.arc(0, -len * 0.42, len * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function honeyDrop(ctx, cx, cy, r) {
  const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.2, 2, cx, cy, r * 1.5);
  g.addColorStop(0, '#ffe3a3'); g.addColorStop(0.6, '#ffb52e'); g.addColorStop(1, '#c97e10');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 1.5);
  ctx.bezierCurveTo(cx + r * 0.95, cy - r * 0.2, cx + r * 0.8, cy + r * 0.75, cx, cy + r * 0.95);
  ctx.bezierCurveTo(cx - r * 0.8, cy + r * 0.75, cx - r * 0.95, cy - r * 0.2, cx, cy - r * 1.5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(cx - r * 0.34, cy + r * 0.1, r * 0.16, r * 0.3, 0.4, 0, Math.PI * 2); ctx.fill();
}

function combCells(ctx, x, y, w, h, cell = 17) {
  for (let row = 0; row * cell * 0.87 < h + cell; row++) {
    for (let col = 0; col * cell * 1.5 < w + cell; col++) {
      const cx = x + col * cell * 1.5 + (row % 2) * cell * 0.75;
      const cy = y + row * cell * 0.87;
      const filled = ((row * 7 + col * 13) % 5) !== 0;
      hexPath(ctx, cx, cy, cell * 0.58);
      ctx.fillStyle = filled ? 'rgba(255,197,61,0.92)' : 'rgba(160,105,25,0.85)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(110,74,6,0.8)'; ctx.lineWidth = 1.6; ctx.stroke();
      if (filled) {
        ctx.fillStyle = 'rgba(255,244,220,0.5)';
        ctx.beginPath(); ctx.ellipse(cx - 3, cy - 4, 4, 2.6, -0.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

function flower(ctx, cx, cy, r, petal = '#ef7d54') {
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.fillStyle = petal;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72, r * 0.52, r * 0.34, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffc53d';
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c97e10';
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r * 0.24, cy + Math.sin(a) * r * 0.24, r * 0.07, 0, Math.PI * 2); ctx.fill();
  }
}

export function cardArtScene(ctx, art, x, y, w, h) {
  const cx = x + w / 2, cy = y + h / 2;
  switch (art) {
    case 'sting':
      sky(ctx, x, y, w, h, '#7a2410', '#2c0f06'); sunDisc(ctx, cx, cy, 26, '#ff9a3d');
      bigSting(ctx, cx, cy + 4, h * 0.92, 0.5); break;
    case 'sting2':
      sky(ctx, x, y, w, h, '#5a1c0c', '#240c04');
      bigSting(ctx, cx - w * 0.2, cy, h * 0.8, 0.65);
      bigSting(ctx, cx + w * 0.2, cy, h * 0.8, -0.65); break;
    case 'drop':
      sky(ctx, x, y, w, h, '#14555c', '#0b2e35'); combCells(ctx, x, y + h * 0.55, w, h * 0.45, 15);
      honeyDrop(ctx, cx, cy - 4, h * 0.3); break;
    case 'wings':
      sky(ctx, x, y, w, h, '#2a8a8f', '#0f3d44'); sunDisc(ctx, x + w * 0.78, y + h * 0.3, 15);
      ctx.fillStyle = 'rgba(225,248,248,0.75)';
      for (const d of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(cx + d * w * 0.22, cy - 6, w * 0.26, h * 0.2, d * -0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      drawBee(ctx, cx, cy + 8, 1.5, 1, 2); break;
    case 'comb':
      sky(ctx, x, y, w, h, '#8a5a12', '#5a3a08'); combCells(ctx, x - 6, y - 4, w + 12, h + 8, 19);
      honeyDrop(ctx, cx + w * 0.26, cy + h * 0.18, 13); break;
    case 'flower':
      sky(ctx, x, y, w, h, '#bfe8e2', '#5d9450'); hills(ctx, x, y, w, h, '#4a7a3d');
      flower(ctx, cx - w * 0.2, cy + 2, h * 0.3);
      flower(ctx, cx + w * 0.26, cy + h * 0.16, h * 0.22, '#f2a7c3');
      drawBee(ctx, cx + w * 0.08, y + h * 0.26, 1.1, -1, 4); break;
    case 'bee':
      sky(ctx, x, y, w, h, '#f7c65c', '#c97e10'); sunDisc(ctx, cx, cy, 30, '#ffe3a3');
      drawBee(ctx, cx, cy + 2, 2.6, 1, 1);
      drawBee(ctx, cx - w * 0.3, cy - h * 0.24, 1.2, 1, 5);
      drawBee(ctx, cx + w * 0.32, cy + h * 0.26, 1.0, -1, 3); break;
    case 'frame':
      sky(ctx, x, y, w, h, '#14555c', '#0b2e35');
      ctx.fillStyle = '#8a5a2a';
      roundRectPath(ctx, cx - w * 0.3, y + 8, w * 0.6, h - 16, 6); ctx.fill();
      ctx.save(); roundRectPath(ctx, cx - w * 0.25, y + 14, w * 0.5, h - 28, 4); ctx.clip();
      combCells(ctx, cx - w * 0.27, y + 10, w * 0.54, h - 20, 14); ctx.restore(); break;
    case 'swarm':
      sky(ctx, x, y, w, h, '#3a2c4a', '#170f24'); sunDisc(ctx, x + w * 0.8, y + h * 0.28, 16, '#e8d5ff');
      for (let i = 0; i < 9; i++) {
        const bx = x + w * (0.14 + (i % 3) * 0.3) + Math.sin(i * 7) * 9;
        const by = y + h * (0.26 + Math.floor(i / 3) * 0.28) + Math.cos(i * 5) * 7;
        drawBee(ctx, bx, by, 0.95, i % 2 ? -1 : 1, i * 3);
      } break;
    case 'waxshield':
      sky(ctx, x, y, w, h, '#0f3d44', '#07222a');
      ctx.fillStyle = '#f7e3b0';
      ctx.beginPath();
      ctx.moveTo(cx, y + 8);
      ctx.quadraticCurveTo(cx + w * 0.34, y + h * 0.16, cx + w * 0.32, cy);
      ctx.quadraticCurveTo(cx + w * 0.3, y + h * 0.84, cx, y + h - 6);
      ctx.quadraticCurveTo(cx - w * 0.3, y + h * 0.84, cx - w * 0.32, cy);
      ctx.quadraticCurveTo(cx - w * 0.34, y + h * 0.16, cx, y + 8);
      ctx.closePath(); ctx.fill();
      hexPath(ctx, cx, cy, h * 0.26);
      ctx.fillStyle = PAL.amber; ctx.fill();
      ctx.strokeStyle = '#8a5a12'; ctx.lineWidth = 3; ctx.stroke();
      honeyDrop(ctx, cx, cy, h * 0.13); break;
    case 'jar':
      sky(ctx, x, y, w, h, '#5a3a08', '#2c1c04'); sunDisc(ctx, cx, cy, 34, '#ffb52e');
      ctx.fillStyle = 'rgba(220,240,240,0.35)';
      roundRectPath(ctx, cx - w * 0.2, y + h * 0.22, w * 0.4, h * 0.68, 12); ctx.fill();
      ctx.fillStyle = '#f2a71b';
      roundRectPath(ctx, cx - w * 0.17, y + h * 0.42, w * 0.34, h * 0.45, 9); ctx.fill();
      ctx.fillStyle = '#8a5a12';
      roundRectPath(ctx, cx - w * 0.22, y + h * 0.14, w * 0.44, h * 0.13, 6); ctx.fill();
      honeyDrop(ctx, cx + w * 0.3, y + h * 0.3, 11); break;
    case 'smoker':
      sky(ctx, x, y, w, h, '#4a5a60', '#1c2a2e');
      for (let i = 0; i < 5; i++) {
        const px = cx + Math.sin(i * 2.1) * 16 - i * 7, py = y + h * 0.42 - i * h * 0.11;
        ctx.fillStyle = `rgba(230,240,238,${0.5 - i * 0.08})`;
        ctx.beginPath(); ctx.arc(px, py, 13 + i * 6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#8fa3ab';
      roundRectPath(ctx, cx - 19, y + h * 0.52, 38, h * 0.4, 6); ctx.fill();
      ctx.fillStyle = '#e8b13c';
      ctx.beginPath();
      ctx.moveTo(cx - 19, y + h * 0.52); ctx.lineTo(cx, y + h * 0.3); ctx.lineTo(cx + 19, y + h * 0.52);
      ctx.closePath(); ctx.fill(); break;
    case 'sun':
      sky(ctx, x, y, w, h, '#f59a23', '#a83c1e'); hills(ctx, x, y, w, h, '#5a2c14');
      sunDisc(ctx, cx, y + h * 0.52, h * 0.3, '#ffe3a3');
      drawBee(ctx, cx - w * 0.28, y + h * 0.3, 1.1, 1, 2); break;
    case 'veil':
      sky(ctx, x, y, w, h, '#2a8a8f', '#0f3d44');
      ctx.fillStyle = '#f6ecd4';
      ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.34, w * 0.42, h * 0.16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,244,220,0.85)';
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.3, cy + h * 0.32);
      ctx.quadraticCurveTo(cx - w * 0.34, y + 6, cx, y + 4);
      ctx.quadraticCurveTo(cx + w * 0.34, y + 6, cx + w * 0.3, cy + h * 0.32);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(90,70,40,0.35)'; ctx.lineWidth = 1.4;
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath(); ctx.moveTo(cx + i * 13, y + 6); ctx.lineTo(cx + i * 16, cy + h * 0.34); ctx.stroke();
      }
      drawBee(ctx, cx + w * 0.3, cy - h * 0.1, 1.0, -1, 6); break;
    case 'hive':
      sky(ctx, x, y, w, h, '#bfe8e2', '#7fb069'); hills(ctx, x, y, w, h, '#4a7a3d');
      for (let i = 0; i < 4; i++) {
        const bw = w * (0.52 - i * 0.07), by = y + h * 0.82 - i * h * 0.19;
        ctx.fillStyle = i % 2 ? '#e8b13c' : '#f2c14e';
        roundRectPath(ctx, cx - bw / 2, by - h * 0.17, bw, h * 0.19, 9); ctx.fill();
        ctx.strokeStyle = 'rgba(138,90,18,0.6)'; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.fillStyle = '#5a3a08';
      ctx.beginPath(); ctx.ellipse(cx, y + h * 0.74, 11, 8, 0, 0, Math.PI * 2); ctx.fill();
      drawBee(ctx, cx - w * 0.32, y + h * 0.4, 1.0, 1, 3);
      drawBee(ctx, cx + w * 0.34, y + h * 0.3, 0.9, -1, 7); break;
    case 'crown':
      sky(ctx, x, y, w, h, '#54386e', '#241433'); sunDisc(ctx, cx, cy, 30, '#c9a8ff');
      ctx.fillStyle = '#ffc53d';
      ctx.beginPath();
      const cw = w * 0.56, chx = cx - cw / 2, chy = cy + h * 0.2;
      ctx.moveTo(chx, chy);
      for (let i = 0; i < 5; i++) {
        ctx.lineTo(chx + cw * (i + 0.5) / 5, chy - h * 0.42 - (i === 2 ? h * 0.12 : 0));
        ctx.lineTo(chx + cw * (i + 1) / 5, chy);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d64533';
      ctx.beginPath(); ctx.arc(cx, chy - h * 0.1, 8, 0, Math.PI * 2); ctx.fill(); break;
    case 'moon':
      sky(ctx, x, y, w, h, '#1c2a4a', '#0a1226'); hills(ctx, x, y, w, h, '#12262b');
      ctx.fillStyle = '#f7ecd2';
      ctx.beginPath(); ctx.arc(cx + w * 0.14, y + h * 0.36, h * 0.26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1c2a4a';
      ctx.beginPath(); ctx.arc(cx + w * 0.26, y + h * 0.28, h * 0.22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff4dc';
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.arc(x + ((i * 47) % w), y + ((i * 29) % (h * 0.6)), 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      drawBee(ctx, cx - w * 0.24, cy + h * 0.14, 1.1, 1, 4); break;
    case 'queen':
      sky(ctx, x, y, w, h, '#5a1c2e', '#240a14'); sunDisc(ctx, cx, cy, 32, '#ef7d54');
      ctx.fillStyle = '#2c1c10';
      ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.16, w * 0.2, h * 0.34, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffc53d';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.ellipse(cx - 4 + i * 9, cy + h * 0.02 + i * h * 0.15, w * 0.17, 6, 0.3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(225,248,248,0.7)';
      ctx.beginPath(); ctx.ellipse(cx + w * 0.24, cy - h * 0.24, w * 0.24, h * 0.13, -0.6, 0, Math.PI * 2); ctx.fill();
      bigSting(ctx, cx - w * 0.26, cy - h * 0.1, h * 0.55, 0.9); break;
    case 'badger':
      sky(ctx, x, y, w, h, '#8a8f99', '#3a3f4a'); hills(ctx, x, y, w, h, '#2c313c');
      ctx.fillStyle = '#f4f0e6';
      ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.3, h * 0.34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#23272f';
      ctx.beginPath(); ctx.ellipse(cx - w * 0.13, cy - h * 0.06, w * 0.2, h * 0.1, -0.55, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + w * 0.13, cy - h * 0.06, w * 0.2, h * 0.1, 0.55, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.2, 11, 8, 0, 0, Math.PI * 2); ctx.fill(); break;
    case 'storm':
      sky(ctx, x, y, w, h, '#3a4a6b', '#141f33');
      ctx.fillStyle = '#232f47';
      for (const [ox, oy, r] of [[-0.24, 0.22, 0.3], [0.05, 0.16, 0.36], [0.32, 0.24, 0.28]]) {
        ctx.beginPath(); ctx.ellipse(cx + w * ox, y + h * oy, w * r, h * 0.2, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.moveTo(cx + 6, y + h * 0.3); ctx.lineTo(cx - 16, y + h * 0.62); ctx.lineTo(cx + 2, y + h * 0.62);
      ctx.lineTo(cx - 12, y + h * 0.94); ctx.lineTo(cx + 24, y + h * 0.54); ctx.lineTo(cx + 6, y + h * 0.54);
      ctx.closePath(); ctx.fill();
      drawBee(ctx, cx - w * 0.3, cy + h * 0.22, 1.0, 1, 8);
      drawBee(ctx, cx + w * 0.32, cy + h * 0.3, 0.9, -1, 2); break;
    default:
      sky(ctx, x, y, w, h, '#14555c', '#0b2e35'); honeyDrop(ctx, cx, cy, h * 0.3);
  }
}
