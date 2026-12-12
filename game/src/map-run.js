// map-run.js — the branching hive map, rooms, events, shop and rewards.
// Three acts of fifteen floors: fights, elites, events, shops, rest
// apiaries and treasure, capped by a boss. Every path is a real choice —
// elites pay relics, rests heal or upgrade, shops take your pollen.

import { ENCOUNTERS, ELITES, BOSS_TABLE } from './data-foes.js';
import { rewardPool, makeCard } from './data-cards.js';
import { RELIC_SHELF, TONIC_RACK } from './data-relics.js';
import { clamp } from './util.js';

export const ACTS = [
  { name: 'Act I — The Outer Garden', boss: 'bramble-badger' },
  { name: 'Act II — The Hollow Trunk', boss: 'captain-vespa' },
  { name: 'Act III — The Wasp Court', boss: 'wasp-queen' },
];

export const NODE_STYLE = {
  fight: { icon: '⚔', label: 'Fight', color: '#ef7d54' },
  elite: { icon: '☠', label: 'Elite', color: '#d64533' },
  event: { icon: '?', label: 'Event', color: '#c9a8ff' },
  shop: { icon: '◉', label: 'Pollen Market', color: '#ffc53d' },
  rest: { icon: '✿', label: 'Apiary Rest', color: '#a8d68f' },
  treasure: { icon: '⬢', label: 'Honey Cache', color: '#ffe3a3' },
  boss: { icon: '♛', label: 'Boss', color: '#ff5a3d' },
};

// Generate one act's branching map: 15 floors, 2-4 nodes each, every node
// linked to 1-2 nodes on the next floor, boss alone at the top.
export function generateHiveMap(rng, act) {
  const floors = [];
  for (let f = 0; f < 15; f++) {
    const count = f === 14 ? 1 : f === 0 ? 3 : rng.int(2, 4);
    const row = [];
    for (let i = 0; i < count; i++) {
      row.push({
        id: `a${act}f${f}n${i}`, floor: f, col: count === 1 ? 0.5 : i / (count - 1),
        type: 'fight', next: [], visited: false, chosen: false,
      });
    }
    floors.push(row);
  }
  // link floors: each node reaches the nearest 1-2 nodes above
  for (let f = 0; f < 14; f++) {
    for (const node of floors[f]) {
      const above = floors[f + 1]
        .map((n) => ({ n, d: Math.abs(n.col - node.col) }))
        .sort((a, b) => a.d - b.d);
      node.next.push(above[0].n.id);
      if (above[1] && rng.chance(0.55)) node.next.push(above[1].n.id);
    }
    // guarantee every node above is reachable
    for (const up of floors[f + 1]) {
      if (!floors[f].some((n) => n.next.includes(up.id))) {
        const nearest = floors[f].slice()
          .sort((a, b) => Math.abs(a.col - up.col) - Math.abs(b.col - up.col))[0];
        nearest.next.push(up.id);
      }
    }
  }
  // assign room types with run-design rules
  for (let f = 0; f < 15; f++) {
    for (const node of floors[f]) {
      if (f === 14) node.type = 'boss';
      else if (f === 0) node.type = 'fight';
      else if (f === 13) node.type = 'rest';
      else if (f === 7 && rng.chance(0.7)) node.type = 'treasure';
      else {
        const roll = rng.next();
        node.type = roll < 0.44 ? 'fight'
          : roll < 0.58 ? 'event'
          : roll < 0.68 && f >= 3 ? 'elite'
          : roll < 0.78 ? 'shop'
          : roll < 0.9 ? 'rest'
          : 'treasure';
      }
    }
  }
  return { act, floors, byId: Object.fromEntries(floors.flat().map((n) => [n.id, n])) };
}

// Which nodes can the keeper enter next from the current position?
export function availableNodes(G) {
  if (!G.nodeId) return G.map.floors[0];
  const node = G.map.byId[G.nodeId];
  return node.next.map((id) => G.map.byId[id]);
}

// Reward after a fight: pollen, a 1-of-3 card choice, relic for elite/boss.
export function genReward(G, kind) {
  const base = kind === 'boss' ? 90 : kind === 'elite' ? 45 : 16;
  let pollen = Math.round((base + G.rng.int(0, 14) + G.act * 4) *
    (G.relics.includes('pollen-pouch') ? 1.25 : 1));
  const choices = rewardPool(G.rng, G.relics.includes('night-lantern') && kind === 'elite' ? 4 : 3, G.act);
  let relic = null;
  if (kind === 'elite' || kind === 'boss') relic = randomRelic(G);
  return { pollen, choices, relic, kind, takenCard: false, takenRelic: false };
}

export function randomRelic(G) {
  const owned = new Set(G.relics);
  const pool = RELIC_SHELF.filter((r) => !owned.has(r.id));
  return pool.length ? G.rng.pick(pool) : null;
}

export function gainRelic(G, relic) {
  if (!relic || G.relics.includes(relic.id)) return;
  G.relics.push(relic.id);
  if (relic.id === 'old-hive-heart') { G.maxHp += 12; G.hp += 12; }
}

// The Pollen Market: 3 cards, a relic, 2 tonics, card removal.
export function genShop(G) {
  const discount = G.relics.includes('comb-compass') ? 0.85 : 1;
  const price = (base) => Math.max(1, Math.round(base * discount));
  return {
    cards: rewardPool(G.rng, 3, G.act).map((card) => ({
      card, price: price(card.rarity === 'rare' ? 145 : card.rarity === 'uncommon' ? 95 : 55),
      sold: false,
    })),
    relic: (() => { const r = randomRelic(G); return r ? { relic: r, price: price(160), sold: false } : null; })(),
    tonics: G.rng.shuffle(TONIC_RACK).slice(0, 2).map((tonic) => ({
      tonic, price: Math.round(45 * discount * (G.relics.includes('glass-jar') ? 0.7 : 1)), sold: false,
    })),
    removePrice: price(75),
    removed: false,
  };
}

// ---- events -----------------------------------------------------------------
// Each event: a painted scene key, a story beat, 2-3 choices with real
// costs and payoffs applied by applyEventChoice.

export const EVENTS = [
  {
    id: 'wandering-drone', art: 'bee', title: 'The Wandering Drone',
    text: 'A drone with one torn wing circles your veil, humming an old route-song. Feed him, and he may remember where the court stores its pollen.',
    choices: [
      { label: 'Share honey (lose 5 HP)', fx: { hp: -5, pollen: 55 } },
      { label: 'Follow his song', fx: { card: 1 } },
      { label: 'Wave him off', fx: {} },
    ],
  },
  {
    id: 'amber-fossil', art: 'drop', title: 'The Amber Fossil',
    text: 'A bee from a thousand summers ago stares out of golden amber. The resin hums faintly against your glove, warm as a held breath.',
    choices: [
      { label: 'Crack it open (lose 7 HP)', fx: { hp: -7, relic: 1 } },
      { label: 'Sell it to a collector', fx: { pollen: 70 } },
      { label: 'Leave the old one sleeping', fx: { heal: 6 } },
    ],
  },
  {
    id: 'smoke-shrine', art: 'smoker', title: 'Shrine of Slow Smoke',
    text: 'Keepers before you carved this hollow and left their smokers burning low. The smoke knows your name. It offers to teach your hands patience.',
    choices: [
      { label: 'Breathe deep (upgrade a card)', fx: { upgrade: 1 } },
      { label: 'Rest in the smoke', fx: { heal: 14 } },
      { label: 'Take the shrine pollen', fx: { pollen: 40, hp: -4 } },
    ],
  },
  {
    id: 'wasp-parley', art: 'queen', title: 'A Wasp Parley',
    text: 'A herald lands on the frame, unarmed, bowing too low. "The Queen offers terms, Keeper. Your vault, her crown — or a gift, for now."',
    choices: [
      { label: 'Accept the gift (gain a tonic)', fx: { tonic: 1, pollen: 25 } },
      { label: 'Refuse, loudly', fx: { frenzyCard: 1 } },
      { label: 'Sting first (lose 6 HP, gain relic)', fx: { hp: -6, relic: 1 } },
    ],
  },
  {
    id: 'flooded-comb', art: 'jar', title: 'The Flooded Comb',
    text: 'A wild comb has burst its banks, honey pooling in the hollow. Bees paddle in it like tiny sailors. There is more here than you can carry.',
    choices: [
      { label: 'Drink deep', fx: { heal: 12 } },
      { label: 'Fill every jar', fx: { pollen: 65 } },
      { label: 'Rescue the sailors', fx: { card: 1, heal: 5 } },
    ],
  },
  {
    id: 'moon-apiary', art: 'moon', title: 'The Moon Apiary',
    text: 'By moonlight the white hives glow like lanterns. Someone has left a frame outside, its comb arranged in a perfect, impossible spiral.',
    choices: [
      { label: 'Study the spiral (upgrade a card)', fx: { upgrade: 1 } },
      { label: 'Harvest moon honey', fx: { heal: 9, pollen: 30 } },
      { label: 'Sleep among the hives', fx: { heal: 18 } },
    ],
  },
];

// Apply an event choice; returns a result line for the event screen.
export function applyEventChoice(G, event, index) {
  const fx = event.choices[index].fx;
  const gains = [];
  if (fx.hp) { G.hp = clamp(G.hp + fx.hp, 1, G.maxHp); gains.push(`${fx.hp} HP`); }
  if (fx.heal) { G.hp = clamp(G.hp + fx.heal, 0, G.maxHp); gains.push(`+${fx.heal} HP`); }
  if (fx.pollen) { G.pollen += fx.pollen; gains.push(`+${fx.pollen} Pollen`); }
  if (fx.card) { const c = rewardPool(G.rng, 1, G.act)[0]; G.deck.push(c); gains.push(`card: ${c.name}`); }
  if (fx.frenzyCard) { G.deck.push(makeCard('frenzy-dive', true)); gains.push('card: Frenzy Dive+'); }
  if (fx.relic) { const r = randomRelic(G); if (r) { gainRelic(G, r); gains.push(`relic: ${r.name}`); } }
  if (fx.tonic) {
    const t = G.rng.pick(TONIC_RACK);
    if (G.tonics.length < tonicSlots(G)) G.tonics.push(t);
    gains.push(`tonic: ${t.name}`);
  }
  if (fx.upgrade) gains.push('choose a card to upgrade');
  return { text: gains.length ? `You gain ${gains.join(', ')}.` : 'You walk on, comb intact.', needsUpgrade: !!fx.upgrade };
}

export function tonicSlots(G) {
  return G.relics.includes('nectar-flask') ? 3 : 2;
}

// End-of-run summary lines for victory/defeat screens.
export function runSummary(G) {
  const s = G.stats;
  return [
    ['Acts cleared', `${G.act - (G.screen === 'victory' ? 0 : 1)} / 3`],
    ['Floors climbed', String(s.floorsCleared)],
    ['Foes defeated', String(s.kills)],
    ['Cards played', String(s.cardsPlayed)],
    ['HONEY RUSHes', String(s.rushes)],
    ['Deck size', String(G.deck.length)],
    ['Relics held', String(G.relics.length)],
    ['Pollen gathered', String(s.pollenTotal)],
  ];
}

export { BOSS_TABLE };
