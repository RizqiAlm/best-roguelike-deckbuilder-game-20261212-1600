// util.js — seeded RNG, geometry and canvas helpers shared by every screen.
// HONEYVAULT renders on one 1280x800 canvas with no libraries and no assets:
// every figure, card and backdrop is painted from gradients and paths.

export const W = 1280;
export const H = 800;

// The house palette: honey amber over deep teal, cream for text and wax.
export const PAL = {
  ink: '#12262b', deepTeal: '#0b2e35', teal: '#14555c', tealLight: '#2a8a8f',
  amber: '#f2a71b', honey: '#ffc53d', paleHoney: '#ffe3a3', cream: '#fff4dc',
  wax: '#f7e3b0', combDark: '#8a5a12', red: '#d64533', rose: '#ef7d54',
  green: '#7fb069', violet: '#7c5cbf', sky: '#bfe8e2', shadow: 'rgba(4,24,28,0.45)',
};

// mulberry32: tiny deterministic RNG so a seed always replays the same run.
export function makeRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle(arr) {
      const a2 = arr.slice();
      for (let i = a2.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a2[i], a2[j]] = [a2[j], a2[i]];
      }
      return a2;
    },
    chance: (p) => next() < p,
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

// A pointy-top hexagon path centred on (cx, cy) — the comb cell shape.
export function hexPath(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

// Filled rounded panel with a soft drop shadow and a hairline rim.
export function panel(ctx, x, y, w, h, r, fill, rim) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill; ctx.fill();
  ctx.restore();
  if (rim) {
    roundRectPath(ctx, x, y, w, h, r);
    ctx.strokeStyle = rim; ctx.lineWidth = 2; ctx.stroke();
  }
}

// Centred text with an optional dark scrim behind it, for labels over art.
export function label(ctx, text, x, y, font, color, align = 'center', scrim = null) {
  ctx.save();
  ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (scrim) {
    const w = ctx.measureText(text).width;
    const sx = align === 'center' ? x - w / 2 - 10 : align === 'right' ? x - w - 10 : x - 10;
    roundRectPath(ctx, sx, y - 15, w + 20, 30, 15);
    ctx.fillStyle = scrim; ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

// Word-wrap `text` into lines that fit `maxWidth` at the current font.
export function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line); line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

// A soft radial glow, used behind heroes, orbs and the honey rush banner.
export function glow(ctx, x, y, r, color, alpha = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

// Deterministic pseudo-random from an integer, for painted texture speckle
// that must look identical every frame (no flicker, screenshot-safe).
export function speckle(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    return a / 4294967296;
  };
}
