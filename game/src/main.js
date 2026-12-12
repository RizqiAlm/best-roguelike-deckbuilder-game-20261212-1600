// main.js — HONEYVAULT boot, screen router, input and shot staging.

import { PAL, W, H, makeRng, hexPath, roundRectPath, panel, label, glow, wrapText, clamp } from './util.js';
import { starterDeck, makeCard, CARD_LIBRARY } from './data-cards.js';
import { FOE_BESTIARY, BOSS_TABLE, ENCOUNTERS, ELITES } from './data-foes.js';
import { RELIC_SHELF, RELIC_BY_ID, TONIC_RACK } from './data-relics.js';
import { drawKeeper, drawBee } from './art-keeper.js';
import { drawFoe } from './art-foes.js';
import { drawCardFace, cardArtScene } from './art-cards.js';
import {
  startCombat, playCard, endTurn, drinkTonic, aliveFoes, floater, showBanner,
} from './combat.js';
import {
  ACTS, NODE_STYLE, generateHiveMap, availableNodes, genReward, genShop,
  randomRelic, gainRelic, EVENTS, applyEventChoice, tonicSlots, runSummary,
} from './map-run.js';
import {
  drawBackdrop, drawTopBar, drawCombMeter, drawIntentBanner, drawStatusChips,
  drawHpPlate, drawFloaters, drawBanner, drawFooter, drawButton,
} from './ui-hud.js';
import * as Snd from './audio-synth.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = parseInt(params.get('seed') || '20261212', 10);

let zones = [];
let mouse = { x: 0, y: 0 };
let hoverCard = -1;
let selectedCard = -1;
let overlay = null; // 'help' | 'deck' | 'map' | 'pick-upgrade' | 'pick-remove'
let pickCallback = null;
let eventResult = null;
let restUsed = false;

const G = {
  screen: 'title', rng: makeRng(SEED), seed: SEED,
  act: 1, floor: 0, hp: 88, maxHp: 88, pollen: 80,
  deck: starterDeck(), relics: [], tonics: [],
  map: null, nodeId: null, combat: null, reward: null, shop: null,
  event: null, muted: false, hurtFlash: 0, shakeT: 0,
  stats: freshStats(),
};
function freshStats() {
  return { kills: 0, cardsPlayed: 0, rushes: 0, floorsCleared: 0, pollenTotal: 0 };
}

function zone(x, y, w, h, fn) { zones.push({ x, y, w, h, fn }); }
function inRect(r, x, y) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

// ---- run flow ---------------------------------------------------------------

function newRun(seed) {
  G.rng = makeRng(seed);
  G.seed = seed;
  G.act = 1; G.floor = 0; G.hp = 88; G.maxHp = 88; G.pollen = 80;
  G.deck = starterDeck(); G.relics = []; G.tonics = [TONIC_RACK[0]];
  G.nodeId = null; G.combat = null; G.reward = null; G.shop = null;
  G.stats = freshStats();
  G.map = generateHiveMap(G.rng, 1);
  G.screen = 'map';
  Snd.stopQueenDrone();
}

function enterNode(node) {
  node.visited = true; node.chosen = true;
  G.nodeId = node.id;
  G.floor = node.floor;
  G.stats.floorsCleared = Math.max(G.stats.floorsCleared, (G.act - 1) * 15 + node.floor + 1);
  Snd.uiClick();
  if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') {
    let foes;
    if (node.type === 'boss') foes = [ACTS[G.act - 1].boss];
    else if (node.type === 'elite') foes = [G.rng.pick(ELITES[G.act])];
    else foes = G.rng.pick(ENCOUNTERS[G.act]);
    startCombat(G, foes, { elite: node.type === 'elite', boss: node.type === 'boss' });
    G.combat.nodeType = node.type;
    G.screen = 'combat';
    if (node.type === 'boss') Snd.startQueenDrone();
  } else if (node.type === 'shop') {
    G.shop = genShop(G); G.screen = 'shop';
  } else if (node.type === 'rest') {
    restUsed = false; G.screen = 'rest';
  } else if (node.type === 'event') {
    G.event = G.rng.pick(EVENTS); eventResult = null; G.screen = 'event';
  } else if (node.type === 'treasure') {
    G.screen = 'treasure';
    G.treasure = G.relics.includes('hive-key')
      ? { relic: randomRelic(G), pollen: 30 }
      : { relic: null, pollen: 55 + G.rng.int(0, 30), tonic: G.rng.pick(TONIC_RACK) };
  }
}

function afterCombat() {
  Snd.stopQueenDrone();
  const kind = G.combat.nodeType;
  if (G.relics.includes('bee-bread')) G.hp = clamp(G.hp + 4, 0, G.maxHp);
  if (kind === 'boss' && G.act === 3) {
    G.screen = 'victory';
    Snd.victoryFanfare();
    return;
  }
  G.reward = genReward(G, kind);
  G.pollen += G.reward.pollen;
  G.stats.pollenTotal += G.reward.pollen;
  G.screen = 'reward';
}

function leaveReward() {
  if (G.combat && G.combat.nodeType === 'boss') {
    G.act++;
    G.floor = 0;
    G.nodeId = null;
    G.map = generateHiveMap(G.rng, G.act);
    G.hp = clamp(G.hp + Math.round(G.maxHp * 0.25), 0, G.maxHp);
  }
  G.combat = null; G.reward = null;
  G.screen = 'map';
}

// ---- combat screen ------------------------------------------------------------

function foeLayout(C) {
  const foes = C.foes;
  const alive = foes.filter((f) => !f.dead);
  const slots = alive.length === 1 ? [[958, 1]]
    : alive.length === 2 ? [[782, 0.88], [1062, 0.88]]
    : [[682, 0.74], [905, 0.74], [1130, 0.74]];
  return alive.map((foe, i) => {
    const scale = Math.min(foe.scale, 1.1) * slots[i][1];
    return { foe, x: slots[i][0], groundY: 512, scale, headY: 512 - 360 * scale };
  });
}

function drawCombat(t, dt) {
  const C = G.combat;
  drawBackdrop(ctx, t, G.act);
  panel(ctx, 330, 76, 340, 92, 12, 'rgba(8,30,36,0.78)', 'rgba(255,197,61,0.3)');
  label(ctx, 'COMBAT LOG', 346, 92, '800 13px Verdana, sans-serif', PAL.honey, 'left');
  C.log.slice(-3).forEach((line, i) => {
    label(ctx, line, 346, 116 + i * 18, '600 13.5px Verdana, sans-serif', PAL.cream, 'left');
  });
  label(ctx, `TURN ${C.turn}`, 654, 92, '800 14px Georgia, serif', PAL.sky, 'right');

  const hurt = G.hurtFlash;
  glow(ctx, 255, 360, 240, 'rgba(255,190,80,0.7)', 0.22);
  drawKeeper(ctx, 255, 512, 0.86, t, hurt);
  drawHpPlate(ctx, 'The Keeper', G.hp, G.maxHp, 255, 524, 200);
  drawStatusChips(ctx, C.status, C.block, 255, 568);
  const powerNames = Object.keys(C.powers);
  if (powerNames.length) {
    label(ctx, `POWERS: ${powerNames.length}`, 255, 600, '700 13px Verdana, sans-serif', '#c9a8ff',
      'center', 'rgba(8,30,36,0.7)');
  }

  drawCombMeter(ctx, G, 610, 478);
  const layout = foeLayout(C);
  const anchors = { keeper: { x: 255, y: 268 }, comb: { x: 640, y: 400 } };
  for (const slot of layout) {
    const { foe } = slot;
    foe.shake = Math.max(0, foe.shake - dt * 2.4);
    foe.flash = Math.max(0, foe.flash - dt * 2.8);
    foe.lunge = Math.max(0, (foe.lunge || 0) - dt * 2.2);
    const shakeX = foe.shake > 0 ? Math.sin(t * 70) * 7 * foe.shake : 0;
    const lungeX = foe.lunge > 0 ? -Math.sin(foe.lunge * Math.PI) * 42 : 0;
    const isBoss = foe.hp > 140 || C.boss;
    glow(ctx, slot.x, 420, isBoss ? 330 : 220, 'rgba(214,69,51,0.55)', 0.18);
    drawFoe(ctx, foe.art, slot.x + shakeX + lungeX, slot.groundY, slot.scale, t, foe.flash, foe.seed);
    drawIntentBanner(ctx, foe, slot.x, Math.max(96, slot.headY - 34));
    drawHpPlate(ctx, foe.name + (foe.elite ? ' ★' : ''), foe.hp, foe.maxHp, slot.x, 524,
      isBoss ? 330 : 240, isBoss);
    drawStatusChips(ctx, foe.status, foe.block, slot.x, 568);
    anchors['foe:' + foe.id] = { x: slot.x, y: slot.headY + 190 };
    if (selectedCard >= 0) {
      ctx.strokeStyle = 'rgba(255,197,61,0.85)'; ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.ellipse(slot.x, 380, 130, 165, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      zone(slot.x - 130, 215, 260, 330, () => {
        if (playCard(G, selectedCard, foe)) { selectedCard = -1; hoverCard = -1; }
      });
    }
  }


  const orb = ctx.createRadialGradient(66, 624, 6, 78, 640, 52);
  orb.addColorStop(0, '#ffe3a3'); orb.addColorStop(0.55, PAL.amber); orb.addColorStop(1, '#a86e0e');
  ctx.fillStyle = orb;
  ctx.beginPath(); ctx.arc(78, 640, 46, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6e4a06'; ctx.lineWidth = 3; ctx.stroke();
  label(ctx, `${C.energy}/${C.maxEnergy + (C.powers.royalDecree ? 1 : 0)}`, 78, 634,
    '900 30px Georgia, serif', '#3a2604');
  label(ctx, 'ENERGY', 78, 662, '800 12px Verdana, sans-serif', '#6e4a06');

  drawPile(72, 512, C.drawPile.length, 'DECK', '#14555c');
  drawPile(1208, 512, C.discard.length, 'DISCARD', '#54386e');

  G.tonics.forEach((tonic, i) => {
    const x = 152 + i * 58, y = 640;
    ctx.fillStyle = 'rgba(8,30,36,0.88)';
    ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = tonic.color; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = tonic.color;
    ctx.beginPath();
    ctx.moveTo(x, y - 15);
    ctx.bezierCurveTo(x + 11, y - 2, x + 9, y + 11, x, y + 14);
    ctx.bezierCurveTo(x - 9, y + 11, x - 11, y - 2, x, y - 15);
    ctx.fill();
    zone(x - 26, y - 26, 52, 52, () => drinkTonic(G, i));
  });
  if (G.tonics.length) {
    label(ctx, 'TONICS', 152 + (G.tonics.length - 1) * 29, 682, '700 11px Verdana, sans-serif', PAL.sky);
  }

  const hand = C.hand;
  const cardW = 132, cardH = 186;
  const spacing = hand.length <= 5 ? 142 : Math.min(142, 700 / hand.length);
  const startX = 640 - (spacing * (hand.length - 1)) / 2 - cardW / 2;
  hand.forEach((card, i) => {
    const x = startX + i * spacing;
    const mid = (hand.length - 1) / 2;
    const angle = (i - mid) * 0.028;
    const lift = i === hoverCard || i === selectedCard ? 30 : 0;
    const y = 578 - lift + Math.abs(i - mid) * 5;
    const playable = card.cost <= C.energy && !C.over;
    ctx.save();
    if (!playable) ctx.globalAlpha = 0.62;
    drawCardFace(ctx, card, x, y, cardW, cardH, { angle, lift: lift > 0, glow: i === selectedCard });
    ctx.restore();
    label(ctx, String(i + 1), x + cardW - 14, y + cardH - 15, '800 13px Verdana, sans-serif', PAL.cream,
      'center', 'rgba(8,30,36,0.75)');
    zone(x, y, cardW, cardH, () => tryPlayCard(i));
    if (inRect({ x, y, w: cardW, h: cardH }, mouse.x, mouse.y)) hoverCard = i;
  });

  const btn = drawButton(ctx, 1096, 622, 158, 56, 'END TURN ▸', { primary: true, font: 19 });
  zone(btn.x, btn.y, btn.w, btn.h, () => { selectedCard = -1; endTurn(G); });
  label(ctx, 'keys 1–9 play · E end turn · M map', 610, 428, '600 13px Verdana, sans-serif',
    'rgba(255,244,220,0.75)');

  drawFloaters(ctx, C, anchors, dt);
  drawBanner(ctx, C, dt);
  drawTopBar(ctx, G);
  drawFooter(ctx);

  if (C.over && !SHOT) {
    G.endTimer = (G.endTimer || 0) + dt;
    if (G.endTimer > 1.6) {
      G.endTimer = 0;
      if (C.won) afterCombat();
      else { G.screen = 'defeat'; Snd.stopQueenDrone(); Snd.defeatDrone(); }
    }
  }
}

function drawPile(x, y, count, name, color) {
  for (let i = 2; i >= 0; i--) {
    roundRectPath(ctx, x - 34 + i * 3, y - 48 - i * 3, 68, 96, 9);
    ctx.fillStyle = i === 0 ? color : 'rgba(8,30,36,0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,227,163,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  }
  hexPath(ctx, x, y - 12, 19);
  ctx.fillStyle = PAL.honey; ctx.fill();
  ctx.strokeStyle = '#8a5a12'; ctx.lineWidth = 2; ctx.stroke();
  label(ctx, String(count), x, y + 22, '900 24px Georgia, serif', PAL.cream);
  label(ctx, name, x, y + 44, '800 11.5px Verdana, sans-serif', PAL.sky);
}

function tryPlayCard(i, viaKeyboard = false) {
  const C = G.combat;
  const card = C.hand[i];
  if (!card || C.over) return;
  const foes = aliveFoes(C);
  const needsTarget = !viaKeyboard && card.type === 'attack' && !card.fx.aoe && foes.length > 1;
  if (needsTarget && selectedCard !== i) {
    selectedCard = i;
    Snd.uiClick();
    return;
  }
  if (playCard(G, i, foes[0])) { selectedCard = -1; hoverCard = -1; }
  else Snd.uiClick();
}

// ---- title --------------------------------------------------------------------

function drawTitle(t) {
  drawBackdrop(ctx, t, 3);
  glow(ctx, 300, 430, 320, 'rgba(255,190,80,0.75)', 0.3);
  drawKeeper(ctx, 292, 706, 1.22, t);
  glow(ctx, 1020, 420, 340, 'rgba(214,69,51,0.6)', 0.26);
  drawFoe(ctx, 'queen', 1040, 712, 1.15, t, 0, 7);
  label(ctx, 'KEEPER OF THE LAST COMB', W / 2, 92, '700 21px Georgia, serif', PAL.sky);
  ctx.save();
  ctx.font = '900 104px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(58,32,2,0.92)';
  ctx.strokeText('HONEYVAULT', W / 2, 168);
  const g = ctx.createLinearGradient(0, 112, 0, 224);
  g.addColorStop(0, '#fff4dc'); g.addColorStop(0.5, '#ffc53d'); g.addColorStop(1, '#e08a00');
  ctx.fillStyle = g;
  ctx.fillText('HONEYVAULT', W / 2, 168);
  ctx.restore();
  for (let i = 0; i < 6; i++) {
    const x = W / 2 - 88 + i * 35;
    hexPath(ctx, x, 244, 16);
    ctx.fillStyle = i < 5 ? PAL.honey : 'rgba(255,227,163,0.14)';
    ctx.fill();
    ctx.strokeStyle = '#8a5a12'; ctx.lineWidth = 2; ctx.stroke();
  }
  label(ctx, 'Fill the COMB. Unleash HONEY RUSH ×2. Save the last hive from the Wasp Queen.',
    W / 2, 288, 'italic 700 20px Georgia, serif', PAL.cream, 'center', 'rgba(8,30,36,0.66)');
  const b1 = drawButton(ctx, W / 2 - 170, 330, 340, 62, '🐝  BEGIN THE KEEPING', { primary: true, font: 22 });
  zone(b1.x, b1.y, b1.w, b1.h, () => newRun((Math.random() * 1e9) | 0));
  const b2 = drawButton(ctx, W / 2 - 170, 408, 340, 52, 'HOW TO PLAY', { font: 19 });
  zone(b2.x, b2.y, b2.w, b2.h, () => { overlay = 'help'; });
  label(ctx, 'A roguelike deckbuilder in three acts — every run seeded, every intent shown.',
    W / 2, 506, '600 16px Verdana, sans-serif', 'rgba(255,244,220,0.85)');
  drawFooter(ctx);
}

// ---- map ------------------------------------------------------------------------

function nodePos(node) {
  return {
    x: 130 + node.col * 700,
    y: 700 - node.floor * 38,
  };
}

function drawMap(t) {
  drawBackdrop(ctx, t, G.act);
  label(ctx, ACTS[G.act - 1].name.toUpperCase(), 480, 96, '900 32px Georgia, serif', PAL.cream,
    'center', 'rgba(8,30,36,0.7)');
  label(ctx, 'Choose your path through the hive — the boss waits at the crown.',
    480, 126, 'italic 600 16px Georgia, serif', PAL.paleHoney);
  const available = new Set(availableNodes(G).map((n) => n.id));
  for (const row of G.map.floors) {
    for (const node of row) {
      const a = nodePos(node);
      for (const nextId of node.next) {
        const b = nodePos(G.map.byId[nextId]);
        const onPath = node.chosen && G.map.byId[nextId].chosen;
        const open = node.id === G.nodeId && available.has(nextId);
        ctx.strokeStyle = onPath ? 'rgba(255,197,61,0.95)'
          : open ? 'rgba(255,227,163,0.8)' : 'rgba(191,232,226,0.17)';
        ctx.lineWidth = onPath || open ? 4 : 2.4;
        ctx.setLineDash(open ? [8, 7] : []);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
  for (const row of G.map.floors) {
    for (const node of row) {
      const { x, y } = nodePos(node);
      const style = NODE_STYLE[node.type];
      const isAvailable = available.has(node.id) && G.screen === 'map';
      const pulse = isAvailable ? 1 + Math.sin(t * 4) * 0.09 : 1;
      const r = (node.type === 'boss' ? 30 : 21) * pulse;
      if (isAvailable) glow(ctx, x, y, 66, 'rgba(255,197,61,0.9)', 0.75);
      hexPath(ctx, x, y, r);
      ctx.fillStyle = node.chosen ? '#8a5a12' : node.visited ? '#3a4a4e' : 'rgba(10,38,44,0.94)';
      ctx.fill();
      ctx.strokeStyle = isAvailable ? PAL.honey : style.color;
      ctx.lineWidth = isAvailable ? 3.5 : 2.4;
      ctx.stroke();
      label(ctx, style.icon, x, y + 1, `800 ${node.type === 'boss' ? 27 : 18}px Georgia, serif`,
        node.visited && !node.chosen ? '#8fa3ab' : style.color);
      if (node.id === G.nodeId) {
        drawBee(ctx, x + 40, y - 8, 1.05, -1, t * 40);
        label(ctx, 'YOU ▸', x - 48, y, '800 14px Verdana, sans-serif', PAL.honey, 'center',
          'rgba(8,30,36,0.8)');
      }
      if (isAvailable) {
        zone(x - 32, y - 32, 64, 64, () => enterNode(node));
        if (Math.hypot(mouse.x - x, mouse.y - y) < 34) {
          label(ctx, style.label, x, y - r - 16, '800 16px Georgia, serif', PAL.cream, 'center',
            'rgba(8,30,36,0.85)');
        }
      }
    }
  }
  panel(ctx, 908, 96, 348, 560, 18, 'rgba(8,30,36,0.9)', 'rgba(255,197,61,0.4)');
  label(ctx, 'THE HIVE MAP', 1082, 130, '900 24px Georgia, serif', PAL.honey);
  let ly = 172;
  for (const type of ['fight', 'elite', 'event', 'shop', 'rest', 'treasure', 'boss']) {
    const style = NODE_STYLE[type];
    hexPath(ctx, 950, ly, 17);
    ctx.fillStyle = 'rgba(10,38,44,0.94)'; ctx.fill();
    ctx.strokeStyle = style.color; ctx.lineWidth = 2.2; ctx.stroke();
    label(ctx, style.icon, 950, ly + 1, '800 16px Georgia, serif', style.color);
    label(ctx, style.label, 982, ly + 1, '700 17px Georgia, serif', PAL.cream, 'left');
    ly += 44;
  }
  label(ctx, `HP ${G.hp}/${G.maxHp}   ·   ${G.pollen} Pollen`, 1082, ly + 16,
    '800 19px Georgia, serif', PAL.paleHoney);
  label(ctx, `Deck ${G.deck.length} cards   ·   Relics ${G.relics.length}`, 1082, ly + 48,
    '700 17px Georgia, serif', PAL.sky);
  label(ctx, `Tonics ${G.tonics.length}/${tonicSlots(G)}   ·   Kills ${G.stats.kills}`, 1082, ly + 78,
    '700 17px Georgia, serif', PAL.sky);
  const db = drawButton(ctx, 968, 588, 228, 48, 'VIEW DECK', { font: 18 });
  zone(db.x, db.y, db.w, db.h, () => { overlay = 'deck'; });
  drawTopBar(ctx, G);
  drawFooter(ctx);
}

// ---- reward / shop / rest / event / treasure -------------------------------------

function drawReward(t) {
  drawBackdrop(ctx, t, G.act);
  const R = G.reward;
  label(ctx, R.kind === 'boss' ? 'BOSS DEFEATED!' : R.kind === 'elite' ? 'ELITE DEFEATED!' : 'VICTORY!',
    W / 2, 108, '900 52px Georgia, serif', PAL.honey, 'center', 'rgba(8,30,36,0.7)');
  label(ctx, `+${R.pollen} Pollen gathered · choose a card for your deck`,
    W / 2, 152, '700 20px Georgia, serif', PAL.cream);
  const cardW = 176, cardH = 248;
  const totalW = R.choices.length * (cardW + 26) - 26;
  R.choices.forEach((card, i) => {
    const x = W / 2 - totalW / 2 + i * (cardW + 26);
    const y = 196;
    const hover = inRect({ x, y, w: cardW, h: cardH }, mouse.x, mouse.y);
    drawCardFace(ctx, card, x, y - (hover && !R.takenCard ? 12 : 0), cardW, cardH,
      { lift: hover, glow: hover && !R.takenCard });
    if (!R.takenCard) {
      zone(x, y, cardW, cardH, () => {
        G.deck.push(card); R.takenCard = true; Snd.honeyChime();
      });
    }
  });
  let by = 492;
  if (R.relic && !R.takenRelic) {
    panel(ctx, W / 2 - 320, by, 640, 74, 16, 'rgba(8,30,36,0.92)', PAL.honey);
    hexPath(ctx, W / 2 - 268, by + 37, 27);
    ctx.fillStyle = 'rgba(20,50,56,0.95)'; ctx.fill();
    ctx.strokeStyle = R.relic.color; ctx.lineWidth = 2.6; ctx.stroke();
    label(ctx, R.relic.glyph, W / 2 - 268, by + 38, '800 26px Georgia, serif', R.relic.color);
    label(ctx, `RELIC: ${R.relic.name}`, W / 2 - 222, by + 24, '800 20px Georgia, serif', PAL.honey, 'left');
    label(ctx, R.relic.text, W / 2 - 222, by + 50, '600 15.5px Verdana, sans-serif', PAL.cream, 'left');
    zone(W / 2 - 320, by, 640, 74, () => { gainRelic(G, R.relic); R.takenRelic = true; Snd.coinClink(); });
    by += 94;
  }
  const cont = drawButton(ctx, W / 2 - 150, by + 8, 300, 58,
    R.takenCard ? 'CONTINUE ▸' : 'SKIP CARD ▸', { primary: true, font: 21 });
  zone(cont.x, cont.y, cont.w, cont.h, leaveReward);
  drawTopBar(ctx, G);
  drawFooter(ctx);
}

function drawShop(t) {
  drawBackdrop(ctx, t, G.act);
  const S = G.shop;
  label(ctx, 'THE POLLEN MARKET', W / 2, 104, '900 48px Georgia, serif', PAL.honey, 'center',
    'rgba(8,30,36,0.7)');
  label(ctx, '“Fresh frames, fair prices, no refunds from the Queen.”', W / 2, 142,
    'italic 600 17px Georgia, serif', PAL.paleHoney);
  const cardW = 168, cardH = 236;
  S.cards.forEach((item, i) => {
    const x = 120 + i * (cardW + 34), y = 176;
    ctx.save();
    if (item.sold) ctx.globalAlpha = 0.35;
    drawCardFace(ctx, item.card, x, y, cardW, cardH, {});
    ctx.restore();
    priceTag(x + cardW / 2, y + cardH + 26, item.sold ? 'SOLD' : `${item.price} Pollen`,
      !item.sold && G.pollen >= item.price);
    if (!item.sold) {
      zone(x, y, cardW, cardH + 44, () => {
        if (G.pollen >= item.price) {
          G.pollen -= item.price; G.deck.push(item.card); item.sold = true; Snd.coinClink();
        }
      });
    }
  });
  const rx = 800;
  panel(ctx, rx, 176, 360, 150, 16, 'rgba(8,30,36,0.92)', 'rgba(255,197,61,0.45)');
  label(ctx, 'RELIC SHELF', rx + 180, 204, '800 18px Georgia, serif', PAL.honey);
  if (S.relic) {
    const { relic, price, sold } = S.relic;
    hexPath(ctx, rx + 56, 268, 34);
    ctx.fillStyle = 'rgba(20,50,56,0.95)'; ctx.fill();
    ctx.strokeStyle = relic.color; ctx.lineWidth = 3; ctx.stroke();
    label(ctx, relic.glyph, rx + 56, 269, '800 32px Georgia, serif', relic.color);
    label(ctx, relic.name, rx + 108, 240, '800 21px Georgia, serif', PAL.cream, 'left');
    ctx.font = '600 15px Verdana, sans-serif';
    wrapText(ctx, relic.text, 232).slice(0, 3).forEach((line, i) =>
      label(ctx, line, rx + 108, 268 + i * 20, '600 15px Verdana, sans-serif', PAL.sky, 'left'));
    priceTag(rx + 180, 352, sold ? 'SOLD' : `${price} Pollen`, !sold && G.pollen >= price);
    if (!sold) {
      zone(rx, 176, 360, 196, () => {
        if (G.pollen >= price) {
          G.pollen -= price; gainRelic(G, relic); S.relic.sold = true; Snd.coinClink();
        }
      });
    }
  }
  S.tonics.forEach((item, i) => {
    const x = 856 + i * 150, y = 448;
    panel(ctx, x - 66, y - 58, 132, 128, 14, 'rgba(8,30,36,0.92)', item.tonic.color);
    ctx.fillStyle = item.tonic.color;
    ctx.beginPath();
    ctx.moveTo(x, y - 42);
    ctx.bezierCurveTo(x + 17, y - 18, x + 14, y + 4, x, y + 10);
    ctx.bezierCurveTo(x - 14, y + 4, x - 17, y - 18, x, y - 42);
    ctx.fill();
    label(ctx, item.tonic.name, x, y + 30, '800 15.5px Georgia, serif', PAL.cream);
    priceTag(x, y + 96, item.sold ? 'SOLD' : `${item.price} Pollen`,
      !item.sold && G.pollen >= item.price && G.tonics.length < tonicSlots(G));
    if (!item.sold) {
      zone(x - 66, y - 58, 132, 168, () => {
        if (G.pollen >= item.price && G.tonics.length < tonicSlots(G)) {
          G.pollen -= item.price; G.tonics.push(item.tonic); item.sold = true; Snd.coinClink();
        }
      });
    }
  });
  const rm = drawButton(ctx, 120, 560, 330, 56,
    S.removed ? 'CARD REMOVED ✓' : `REMOVE A CARD — ${S.removePrice} Pollen`,
    { disabled: S.removed || G.pollen < S.removePrice, font: 18 });
  if (!S.removed && G.pollen >= S.removePrice) {
    zone(rm.x, rm.y, rm.w, rm.h, () => {
      overlay = 'pick-remove';
      pickCallback = (idx) => {
        G.deck.splice(idx, 1); G.pollen -= S.removePrice; S.removed = true;
        overlay = null; Snd.coinClink();
      };
    });
  }
  label(ctx, `Your pollen: ${G.pollen} · Tonics ${G.tonics.length}/${tonicSlots(G)}`,
    285, 648, '800 19px Georgia, serif', PAL.paleHoney);
  const leave = drawButton(ctx, 920, 620, 240, 58, 'LEAVE ▸', { primary: true, font: 21 });
  zone(leave.x, leave.y, leave.w, leave.h, () => { G.screen = 'map'; });
  drawTopBar(ctx, G);
  drawFooter(ctx);
}

function priceTag(cx, cy, text, affordable) {
  ctx.font = '800 17px Georgia, serif';
  const w = ctx.measureText(text).width + 34;
  panel(ctx, cx - w / 2, cy - 17, w, 34, 17,
    affordable ? 'rgba(138,90,18,0.95)' : 'rgba(60,60,60,0.9)',
    affordable ? PAL.honey : 'rgba(255,255,255,0.25)');
  hexPath(ctx, cx - w / 2 + 18, cy, 8);
  ctx.fillStyle = PAL.honey; ctx.fill();
  label(ctx, text, cx + 9, cy + 1, '800 17px Georgia, serif', affordable ? PAL.cream : '#9fb8b5');
}

function drawRest(t) {
  drawBackdrop(ctx, t, G.act);
  glow(ctx, 330, 430, 300, 'rgba(255,190,80,0.7)', 0.28);
  drawKeeper(ctx, 330, 680, 1.05, t);
  for (let i = 0; i < 4; i++) {
    const bw = 210 - i * 22, by = 640 - i * 62;
    ctx.fillStyle = i % 2 ? '#e8b13c' : '#f2c14e';
    roundRectPath(ctx, 560 - bw / 2, by - 56, bw, 60, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(138,90,18,0.7)'; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.fillStyle = '#5a3a08';
  ctx.beginPath(); ctx.ellipse(560, 612, 20, 13, 0, 0, Math.PI * 2); ctx.fill();
  label(ctx, 'THE APIARY', 880, 150, '900 46px Georgia, serif', PAL.honey, 'center',
    'rgba(8,30,36,0.7)');
  label(ctx, 'Smoke low, bees calm. The comb is safe — for tonight.', 880, 192,
    'italic 600 17px Georgia, serif', PAL.paleHoney);
  const healAmt = Math.round(G.maxHp * 0.3) + (G.relics.includes('propolis-boots') ? 12 : 0);
  const b1 = drawButton(ctx, 700, 250, 360, 84, `✿  REST — heal ${healAmt} HP`,
    { primary: !restUsed, disabled: restUsed, font: 21 });
  if (!restUsed) {
    zone(b1.x, b1.y, b1.w, b1.h, () => {
      G.hp = clamp(G.hp + healAmt, 0, G.maxHp); restUsed = true; Snd.honeyChime();
    });
  }
  const b2 = drawButton(ctx, 700, 356, 360, 84, '⬢  TEND — upgrade a card',
    { disabled: restUsed, font: 21 });
  if (!restUsed) {
    zone(b2.x, b2.y, b2.w, b2.h, () => {
      overlay = 'pick-upgrade';
      pickCallback = (idx) => {
        const old = G.deck[idx];
        G.deck[idx] = makeCard(old.id, true);
        restUsed = true; overlay = null; Snd.honeyChime();
      };
    });
  }
  label(ctx, `HP ${G.hp}/${G.maxHp}`, 880, 492, '800 22px Georgia, serif', PAL.cream);
  const leave = drawButton(ctx, 760, 540, 240, 58, 'MOVE ON ▸', { primary: restUsed, font: 20 });
  zone(leave.x, leave.y, leave.w, leave.h, () => { G.screen = 'map'; });
  drawTopBar(ctx, G);
  drawFooter(ctx);
}

function drawEvent(t) {
  drawBackdrop(ctx, t, G.act);
  const ev = G.event;
  if (!ev) { G.screen = 'map'; return; }
  panel(ctx, 90, 120, 470, 470, 20, 'rgba(8,30,36,0.92)', 'rgba(255,197,61,0.45)');
  ctx.save();
  roundRectPath(ctx, 116, 146, 418, 300, 14); ctx.clip();
  cardArtScene(ctx, ev.art, 116, 146, 418, 300);
  ctx.restore();
  label(ctx, ev.title, 325, 492, '900 32px Georgia, serif', PAL.honey);
  ctx.font = '600 17px Verdana, sans-serif';
  wrapText(ctx, ev.text, 420).slice(0, 4).forEach((line, i) =>
    label(ctx, line, 325, 532 + i * 24, '600 17px Verdana, sans-serif', PAL.cream));
  if (!eventResult) {
    ev.choices.forEach((choice, i) => {
      const b = drawButton(ctx, 640, 190 + i * 104, 520, 84, choice.label, { font: 20 });
      zone(b.x, b.y, b.w, b.h, () => {
        eventResult = applyEventChoice(G, ev, i);
        Snd.honeyChime();
        if (eventResult.needsUpgrade) {
          overlay = 'pick-upgrade';
          pickCallback = (idx) => {
            const old = G.deck[idx];
            G.deck[idx] = makeCard(old.id, true);
            overlay = null;
          };
        }
      });
    });
  } else {
    panel(ctx, 640, 220, 520, 120, 16, 'rgba(8,30,36,0.92)', PAL.honey);
    ctx.font = '700 19px Georgia, serif';
    wrapText(ctx, eventResult.text, 460).slice(0, 3).forEach((line, i) =>
      label(ctx, line, 900, 262 + i * 28, '700 19px Georgia, serif', PAL.cream));
    const b = drawButton(ctx, 760, 400, 280, 60, 'CONTINUE ▸', { primary: true, font: 21 });
    zone(b.x, b.y, b.w, b.h, () => { G.screen = 'map'; });
  }
  drawTopBar(ctx, G);
  drawFooter(ctx);
}

function drawTreasure(t) {
  drawBackdrop(ctx, t, G.act);
  glow(ctx, W / 2, 380, 340, 'rgba(255,197,61,0.8)', 0.4);
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 7; col++) {
      const x = W / 2 - 150 + col * 50 + (row % 2) * 25;
      const y = 250 + row * 44;
      hexPath(ctx, x, y, 27);
      const g = ctx.createLinearGradient(x, y - 27, x, y + 27);
      g.addColorStop(0, '#ffe3a3'); g.addColorStop(1, '#e08a00');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#8a5a12'; ctx.lineWidth = 2.4; ctx.stroke();
    }
  }
  label(ctx, 'HONEY CACHE', W / 2, 140, '900 48px Georgia, serif', PAL.honey, 'center',
    'rgba(8,30,36,0.7)');
  const tr = G.treasure;
  const lines = [`+${tr.pollen} Pollen`];
  if (tr.relic) lines.push(`Relic: ${tr.relic.name} — ${tr.relic.text}`);
  if (tr.tonic) lines.push(`Tonic: ${tr.tonic.name}`);
  lines.forEach((line, i) =>
    label(ctx, line, W / 2, 520 + i * 32, '800 21px Georgia, serif', PAL.cream));
  const b = drawButton(ctx, W / 2 - 150, 620, 300, 60, 'TAKE & GO ▸', { primary: true, font: 21 });
  zone(b.x, b.y, b.w, b.h, () => {
    G.pollen += tr.pollen; G.stats.pollenTotal += tr.pollen;
    if (tr.relic) gainRelic(G, tr.relic);
    if (tr.tonic && G.tonics.length < tonicSlots(G)) G.tonics.push(tr.tonic);
    G.screen = 'map';
    Snd.coinClink();
  });
  drawTopBar(ctx, G);
  drawFooter(ctx);
}

function drawEndScreen(t, victory) {
  drawBackdrop(ctx, t, victory ? 1 : 3);
  if (victory) {
    glow(ctx, 320, 430, 320, 'rgba(255,197,61,0.85)', 0.4);
    drawKeeper(ctx, 320, 700, 1.18, t);
    for (let i = 0; i < 6; i++) {
      hexPath(ctx, 196 + i * 50, 118, 24);
      ctx.fillStyle = PAL.honey; ctx.fill();
      ctx.strokeStyle = '#8a5a12'; ctx.lineWidth = 2.4; ctx.stroke();
    }
  } else {
    drawFoe(ctx, 'queen', 320, 700, 1.35, t, 0, 7);
  }
  label(ctx, victory ? 'THE VAULT IS SAFE' : 'THE COMB HAS FALLEN', 830, 150,
    '900 52px Georgia, serif', victory ? PAL.honey : '#ff8a70', 'center', 'rgba(8,30,36,0.72)');
  label(ctx, victory
    ? 'Queen Vespula retreats. The last comb glows another summer.'
    : 'The wasps rename your vault theirs. The bees remember you.',
    830, 200, 'italic 600 18px Georgia, serif', PAL.paleHoney);
  panel(ctx, 600, 240, 460, 330, 18, 'rgba(8,30,36,0.92)', 'rgba(255,197,61,0.45)');
  runSummary(G).forEach(([k, v], i) => {
    label(ctx, k, 640, 282 + i * 38, '700 18px Georgia, serif', PAL.sky, 'left');
    label(ctx, v, 1020, 282 + i * 38, '800 19px Georgia, serif', PAL.cream, 'right');
  });
  const b = drawButton(ctx, 680, 612, 300, 60, '🐝  KEEP AGAIN', { primary: true, font: 21 });
  zone(b.x, b.y, b.w, b.h, () => newRun((Math.random() * 1e9) | 0));
  drawFooter(ctx);
}

// ---- overlays ---------------------------------------------------------------------

function drawOverlay(t) {
  ctx.fillStyle = 'rgba(4,18,22,0.82)';
  ctx.fillRect(0, 0, W, H);
  if (overlay === 'help') {
    panel(ctx, 240, 90, 800, 620, 22, 'rgba(8,30,36,0.97)', PAL.honey);
    label(ctx, 'HOW TO KEEP THE COMB', W / 2, 140, '900 36px Georgia, serif', PAL.honey);
    const lines = [
      'Climb the branching hive map through 3 acts × 15 floors.',
      'In combat you have 3 Energy and draw 5 cards each turn.',
      'Foe INTENTS are always shown — plan your Wax around them.',
      '',
      '⬢ THE COMB: every card fills a hex cell. Honey cards fill 2.',
      'A full comb (6/6) arms HONEY RUSH ×2: your next attack',
      'deals DOUBLE damage and you draw a card.',
      '',
      'Statuses: Sting ticks damage · Smoke = vulnerable (+50%)',
      'Drowsy = weak (−25%) · Frenzy = +damage · Guarded = Wax/turn.',
      '',
      'Elites and bosses pay relics. Rests heal or upgrade a card.',
      'Spend pollen at the market. Beat Queen Vespula to win.',
      'Keys: 1–9 play card · E end turn · M map · Esc close · click ♪ to mute',
    ];
    lines.forEach((line, i) =>
      label(ctx, line, W / 2, 196 + i * 32, '600 19px Verdana, sans-serif', PAL.cream));
  } else if (overlay === 'deck' || overlay === 'pick-upgrade' || overlay === 'pick-remove') {
    const title = overlay === 'deck' ? `YOUR DECK (${G.deck.length})`
      : overlay === 'pick-upgrade' ? 'CHOOSE A CARD TO UPGRADE' : 'CHOOSE A CARD TO REMOVE';
    label(ctx, title, W / 2, 56, '900 34px Georgia, serif', PAL.honey, 'center',
      'rgba(8,30,36,0.8)');
    const cardW = 112, cardH = 158, perRow = 9;
    G.deck.forEach((card, i) => {
      const x = 66 + (i % perRow) * (cardW + 14);
      const y = 92 + Math.floor(i / perRow) * (cardH + 14);
      if (y + cardH > 740) return;
      const hover = inRect({ x, y, w: cardW, h: cardH }, mouse.x, mouse.y);
      drawCardFace(ctx, card, x, y - (hover && overlay !== 'deck' ? 8 : 0), cardW, cardH,
        { glow: hover && overlay !== 'deck' });
      if (overlay !== 'deck') {
        zone(x, y, cardW, cardH, () => { if (pickCallback) pickCallback(i); });
      }
    });
  } else if (overlay === 'map') {
    drawMap(t);
    label(ctx, 'MAP — press M or Esc to return', W / 2, 736, '800 17px Georgia, serif',
      PAL.cream, 'center', 'rgba(8,30,36,0.85)');
    return;
  }
  const b = drawButton(ctx, W / 2 - 110, 726, 220, 48, 'CLOSE (Esc)', { font: 18 });
  zone(b.x, b.y, b.w, b.h, () => { overlay = null; });
}

// ---- shot staging -------------------------------------------------------------------

function stageShot(kind) {
  G.rng = makeRng(SEED);
  if (kind === 'title') { G.screen = 'title'; return; }
  if (kind === 'map') {
    G.act = 2; G.hp = 58; G.maxHp = 82; G.pollen = 164;
    G.relics = ['amber-bead', 'wax-seal', 'honey-dipper', 'drone-whistle'];
    G.deck = [...starterDeck(), makeCard('royal-sting'), makeCard('golden-comb'),
      makeCard('swarm-cloud'), makeCard('amber-armor'), makeCard('hive-mind')];
    G.stats.kills = 11;
    G.map = generateHiveMap(makeRng(SEED), 2);
    let node = G.map.floors[0][1];
    node.visited = true; node.chosen = true;
    while (node.floor < 7) {
      node = G.map.byId[node.next[0]];
      node.visited = true; node.chosen = true;
    }
    G.nodeId = node.id; G.floor = 7;
    G.screen = 'map';
    return;
  }
  if (kind === 'reward') {
    G.act = 2; G.floor = 9; G.hp = 64; G.pollen = 214;
    G.relics = ['amber-bead', 'smoker-bellows', 'pollen-pouch'];
    G.tonics = [TONIC_RACK[2]];
    G.shop = {
      cards: [
        { card: makeCard('royal-sting'), price: 95, sold: false },
        { card: makeCard('golden-comb'), price: 95, sold: false },
        { card: makeCard('honey-tsunami'), price: 145, sold: false },
      ],
      relic: { relic: RELIC_BY_ID['amber-prism'], price: 160, sold: false },
      tonics: [
        { tonic: TONIC_RACK[4], price: 45, sold: false },
        { tonic: TONIC_RACK[0], price: 45, sold: false },
      ],
      removePrice: 75, removed: false,
    };
    G.screen = 'shop';
    return;
  }
  G.act = 3; G.floor = 14; G.hp = 64; G.maxHp = 82; G.pollen = 187;
  G.relics = ['amber-bead', 'smoker-bellows', 'wax-seal', 'honey-dipper',
    'queen-cell', 'golden-frame', 'amber-prism'];
  G.tonics = [TONIC_RACK[4], TONIC_RACK[2]];
  G.deck = [...starterDeck(), makeCard('royal-sting'), makeCard('golden-comb'),
    makeCard('swarm-cloud'), makeCard('amber-armor'), makeCard('hive-mind'),
    makeCard('comb-heart'), makeCard('last-comb-fury'), makeCard('perfect-comb')];
  G.map = generateHiveMap(makeRng(SEED), 3);
  startCombat(G, ['wasp-queen'], { boss: true });
  const C = G.combat;
  const queen = C.foes[0];
  queen.hp = 161; queen.maxHp = 258;
  queen.status.smoke = 2; queen.status.sting = 6; queen.status.frenzy = 4;
  queen.intent = { kind: 'attack', dmg: 20, hits: 1, w: 3 };
  C.turn = 6; C.energy = 3; C.block = 12;
  C.status.frenzy = 2;
  C.comb = 5; C.rushArmed = false;
  C.hand = [makeCard('royal-sting'), makeCard('golden-comb', true), makeCard('honey-slap'),
    makeCard('wax-wall'), makeCard('last-comb-fury')];
  C.drawPile = G.deck.slice(0, 18).map((c) => ({ ...c }));
  C.discard = G.deck.slice(0, 7).map((c) => ({ ...c }));
  C.log = ['The comb is full — HONEY RUSH armed!',
    'Royal Sting hits Queen Vespula for 38 — HONEY RUSH!',
    'Queen Vespula gathers her court…'];
  C.floaters = [
    { anchor: queen, text: '-38 HONEY RUSH ×2!', color: '#ffc53d', size: 48, t: 0.34, ttl: 1.5 },
    { anchor: queen, text: 'STING 6', color: '#a8d68f', size: 26, t: 0.04, ttl: 1.5, dy: 46 },
  ];
  C.banner = { text: 'HONEY RUSH ×2!', sub: 'next attack deals double damage', t: 0.42, ttl: 1.7 };
  G.screen = 'combat';
}

// ---- audio event drain ---------------------------------------------------------------

function drainEvents() {
  if (!G.combat) return;
  for (const ev of G.combat.events) {
    if (ev === 'card') Snd.cardSnap(false);
    else if (ev === 'honeyCard') Snd.cardSnap(true);
    else if (ev === 'rush') Snd.honeyRush();
    else if (ev === 'hit') Snd.buzzSting(false);
    else if (ev === 'rushHit') Snd.buzzSting(true);
    else if (ev === 'block') Snd.blockThud();
    else if (ev === 'hurt' || ev === 'foeAttack') Snd.hurtThud();
    else if (ev === 'kill') Snd.honeyChime();
    else if (ev === 'queenPhase') Snd.buzzSting(true);
    else if (ev === 'tonic') Snd.honeyChime();
  }
  G.combat.events = [];
}

// ---- input + main loop -----------------------------------------------------------------

canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * (W / r.width);
  mouse.y = (e.clientY - r.top) * (H / r.height);
});
canvas.addEventListener('click', () => {
  if (SHOT) return;
  for (let i = zones.length - 1; i >= 0; i--) {
    if (inRect(zones[i], mouse.x, mouse.y)) { zones[i].fn(); return; }
  }
  if (selectedCard >= 0) selectedCard = -1;
});
window.addEventListener('keydown', (e) => {
  if (SHOT) return;
  const k = e.key.toLowerCase();
  if (k === 'm' && !e.metaKey && !e.ctrlKey) {
    if (overlay === 'map') overlay = null;
    else if (G.screen === 'combat') overlay = 'map';
    return;
  }
  if (k === 'escape') { overlay = null; selectedCard = -1; return; }
  if (overlay) return;
  if (G.screen === 'combat' && G.combat && !G.combat.over) {
    if (k >= '1' && k <= '9') tryPlayCard(parseInt(k, 10) - 1, true);
    else if (k === 'e') { selectedCard = -1; endTurn(G); }
    else if (k === 'v') overlay = 'map';
  }
});

let last = performance.now();
function frame(now) {
  const dt = SHOT ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = SHOT ? 2.35 : now / 1000;
  zones = [];
  hoverCard = -1;
  G.hurtFlash = Math.max(0, G.hurtFlash - dt * 2.2);
  drainEvents();

  if (overlay === 'map') drawOverlay(t);
  else {
    switch (G.screen) {
      case 'title': drawTitle(t); break;
      case 'map': drawMap(t); break;
      case 'combat': drawCombat(t, dt); break;
      case 'reward': drawReward(t); break;
      case 'shop': drawShop(t); break;
      case 'rest': drawRest(t); break;
      case 'event': drawEvent(t); break;
      case 'treasure': drawTreasure(t); break;
      case 'victory': drawEndScreen(t, true); break;
      case 'defeat': drawEndScreen(t, false); break;
      default: drawTitle(t);
    }
    if (overlay) drawOverlay(t);
  }
  if (G.screen !== 'title') {
    zone(W - 66, 10, 56, 56, () => { G.muted = !G.muted; Snd.setMuted(G.muted); });
  }
  requestAnimationFrame(frame);
}

if (SHOT) stageShot(SHOT);
requestAnimationFrame(frame);

window.HONEYVAULT = { G, newRun, enterNode, CARD_LIBRARY, FOE_BESTIARY, BOSS_TABLE, RELIC_SHELF };
