// map-run.js — everything between fights in HONEYVAULT: the branching hive
// map, rewards, the Pollen Market, 26 events, wax-press fusions and the 12
// ascension tiers. Combat lives in combat.js; every random choice flows
// through the run's seeded rng so a seed replays the same climb.
import { makeCard, rewardPool } from './data-cards.js';
import { RELIC_SHELF, TONIC_RACK } from './data-relics.js';
import { BOSS_TABLE } from './data-foes.js';
import { clamp } from './util.js';

// ------------------------------------------------------------------- acts
export const ACTS = [
  { name: 'Act I — The Sunlit Apiary', foe: 'Robbers of the orchard lane' },
  { name: 'Act II — The Hollowwood Deep', foe: 'Hunters under the bark' },
  { name: 'Act III — The Wasp Court', foe: 'Queen Vespula holds the crown' },
];

// Node faces: glyph, rim colour, legend wording.
export const NODE_STYLE = {
  fight:    { icon: '⚔', color: '#ef7d54', label: 'Fight — a foe blocks the comb' },
  elite:    { icon: '♞', color: '#d64533', label: 'Elite — hard fight, relic prize' },
  event:    { icon: '?', color: '#7c5cbf', label: 'Event — a strange turning' },
  shop:     { icon: '⬢', color: '#ffc53d', label: 'Pollen Market — spend your pollen' },
  rest:     { icon: '✿', color: '#7fb069', label: 'Apiary — rest, tend or fuse' },
  treasure: { icon: '◆', color: '#ffe3a3', label: 'Honey cache — free riches' },
  boss:     { icon: '♛', color: '#ff8a70', label: 'Boss — the act ends here' },
};

const FLOORS_PER_ACT = 15;

// ------------------------------------------------------------- map layout
// Nodes carry a floor (0 hive mouth, 14 crown) and a column as a fraction
// of map width. Edges point one floor up; only reached nodes may be entered.
function rollNodeType(rng, floor, eliteRateAdd) {
  if (floor === 0) return 'fight';
  if (floor === 8) return 'treasure';
  if (floor === FLOORS_PER_ACT - 2) return 'rest';
  const roll = rng.next();
  const eliteAt = floor >= 4 ? 0.10 + eliteRateAdd : 0;
  if (roll < eliteAt) return 'elite';
  if (roll < eliteAt + 0.16) return 'event';
  if (roll < eliteAt + 0.16 + (floor >= 2 ? 0.11 : 0)) return 'shop';
  if (roll < eliteAt + 0.38) return 'rest';
  return 'fight';
}

export function generateHiveMap(rng, act, eliteRateAdd = 0) {
  const floors = [];
  const byId = {};
  let serial = 0;
  for (let floor = 0; floor < FLOORS_PER_ACT; floor++) {
    const row = [];
    if (floor === FLOORS_PER_ACT - 1) {
      row.push({ id: 'n' + serial++, floor, col: 0.48, type: 'boss', next: [], visited: false, chosen: false });
    } else {
      const width = floor === 0 ? 3 : rng.int(3, 5);
      const lanes = rng.shuffle([0.02, 0.18, 0.34, 0.50, 0.66, 0.82, 0.96]).slice(0, width).sort((a, b) => a - b);
      for (const lane of lanes) {
        row.push({
          id: 'n' + serial++, floor,
          col: clamp(lane + rng.range(-0.035, 0.035), 0, 1),
          type: rollNodeType(rng, floor, eliteRateAdd),
          next: [], visited: false, chosen: false,
        });
      }
    }
    floors.push(row);
    for (const node of row) byId[node.id] = node;
  }
  // Stitch floors: reach 1-2 nearest overhead; adopt any stranded room.
  for (let floor = 0; floor < FLOORS_PER_ACT - 1; floor++) {
    const below = floors[floor];
    const above = floors[floor + 1];
    for (const node of below) {
      const ranked = above.slice().sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.next.push(ranked[0].id);
      if (ranked[1] && rng.chance(0.45)) node.next.push(ranked[1].id);
    }
    for (const target of above) {
      if (!below.some((node) => node.next.includes(target.id))) {
        const adopter = below.slice().sort((a, b) => Math.abs(a.col - target.col) - Math.abs(b.col - target.col))[0];
        adopter.next.push(target.id);
      }
    }
  }
  return { act, floors, byId };
}

// Rooms the keeper may enter now.
export function availableNodes(G) {
  if (!G.map) return [];
  if (!G.nodeId) return G.map.floors[0].slice();
  const here = G.map.byId[G.nodeId];
  return here ? here.next.map((id) => G.map.byId[id]) : [];
}

export function pickBoss(G) {
  const court = BOSS_TABLE.filter((boss) => boss.act === G.act);
  return G.rng.pick(court.length ? court : BOSS_TABLE).id;
}

// ------------------------------------------------------------------ relics
// Relics are unique per run; gainRelic is their single doorway in.
export function randomRelic(G) {
  const shelf = RELIC_SHELF.filter((relic) => !G.relics.includes(relic.id));
  return shelf.length ? G.rng.pick(shelf) : null;
}

export function gainRelic(G, relic) {
  if (!relic || G.relics.includes(relic.id)) return false;
  G.relics.push(relic.id);
  if (relic.id === 'old-hive-heart') { G.maxHp += 12; G.hp += 12; }
  return true;
}

export function tonicSlots(G) {
  return G.relics.includes('nectar-flask') ? 3 : 2;
}

// ----------------------------------------------------------------- rewards
// Won fights pay pollen + a card choice; elites/bosses also a relic.
export function genReward(G, kind) {
  const rng = G.rng;
  let pollen = kind === 'boss' ? rng.int(60, 85) : kind === 'elite' ? rng.int(30, 45) : rng.int(12, 25);
  pollen = Math.round(pollen * ((G.mods && G.mods.pollenMul) || 1));
  if (G.relics.includes('pollen-pouch')) pollen = Math.round(pollen * 1.25);
  if (kind !== 'fight' && G.relics.includes('elite-tax-stamp')) pollen += 40;
  let choices = 3;
  if (G.relics.includes('trophy-frame')) choices += 1;
  if (kind === 'elite' && G.relics.includes('night-lantern')) choices += 1;
  return {
    kind, pollen,
    choices: rewardPool(rng, choices, G.act),
    relic: kind === 'fight' ? null : randomRelic(G),
    takenCard: false, takenRelic: false,
  };
}

// -------------------------------------------------------------------- shop
// Three cards, one relic, two tonics, and a card-removal fee.
const CARD_PRICE = { common: [45, 60], uncommon: [70, 95], rare: [130, 160], starter: [40, 50] };

export function genShop(G) {
  const rng = G.rng;
  const haggle = ((G.mods && G.mods.shopPriceMul) || 1) * (G.relics.includes('comb-compass') ? 0.85 : 1);
  const priceOf = (lo, hi) => Math.max(5, Math.round(rng.int(lo, hi) * haggle));
  const cards = rewardPool(rng, 3, G.act).map((card) => {
    const band = CARD_PRICE[card.rarity] || CARD_PRICE.common;
    return { card, price: priceOf(band[0], band[1]), sold: false };
  });
  const relic = randomRelic(G);
  const tonicPrice = () => Math.max(5, Math.round(45 * haggle * (G.relics.includes('glass-jar') ? 0.7 : 1)));
  return {
    cards,
    relic: relic ? { relic, price: priceOf(140, 180), sold: false } : null,
    tonics: [0, 1].map(() => ({ tonic: rng.pick(TONIC_RACK), price: tonicPrice(), sold: false })),
    removePrice: G.relics.includes('smiling-mask') ? 0 : 75,
    removed: false,
  };
}

// --------------------------------------------------------------- ascensions
// Twelve tiers of self-imposed hardship, chosen on the title screen.
export const ASCENSIONS = [
  { tier: 0, name: 'First Summer', desc: 'The hive as the bees remember it.' },
  { tier: 1, name: 'Hungry Lane', desc: 'Foes are hardier (+4% HP).' },
  { tier: 2, name: 'Thin Stores', desc: 'Start with 6 less Max HP.' },
  { tier: 3, name: 'Bold Robbers', desc: 'Elites haunt more of the comb.' },
  { tier: 4, name: 'Cold Nights', desc: 'Apiary rests heal less.' },
  { tier: 5, name: 'Greedy Market', desc: 'Shop prices climb.' },
  { tier: 6, name: 'Crowned Threats', desc: 'Bosses are hardier (+10% HP).' },
  { tier: 7, name: 'Lean Harvest', desc: 'Fights pay less pollen.' },
  { tier: 8, name: 'Wasp Patrols', desc: 'Elites haunt more of the comb, again.' },
  { tier: 9, name: 'Frost on the Frames', desc: 'Start with 6 less Max HP, again.' },
  { tier: 10, name: 'The Long Dearth', desc: 'Rests heal less and prices climb.' },
  { tier: 11, name: 'Vespula\u2019s Due', desc: 'Everything, harder. For keepers who insist.' },
];

export function ascensionMods(tier) {
  const t = clamp(tier | 0, 0, ASCENSIONS.length - 1);
  return {
    startHpDelta: (t >= 2 ? -6 : 0) + (t >= 9 ? -6 : 0),
    eliteRateAdd: (t >= 3 ? 0.035 : 0) + (t >= 8 ? 0.035 : 0),
    foeHpMul: 1 + 0.04 * t,
    bossHpMul: 1 + 0.04 * t + (t >= 6 ? 0.06 : 0),
    restHealMul: Math.max(0.5, 1 - (t >= 4 ? 0.2 : 0) - (t >= 10 ? 0.15 : 0)),
    shopPriceMul: 1 + (t >= 5 ? 0.12 : 0) + (t >= 10 ? 0.1 : 0),
    pollenMul: Math.max(0.6, 1 - (t >= 7 ? 0.15 : 0)),
  };
}

// ------------------------------------------------------------------ fusions
// At a rest, press two known cards together into a rarer upgraded one.
const F = (name, a, b, makes) => ({ name, a, b, makes });
export const FUSIONS = [
  F('Sting + Slap = Royal Sting', 'double-sting', 'honey-slap', 'royal-sting'),
  F('Wing + Dart = Night Sting', 'wing-slice', 'venom-dart', 'night-sting'),
  F('Burst + Swarm = Swarm Cloud', 'pollen-burst', 'bee-cloud', 'swarm-cloud'),
  F('Guard + Veil = Amber Armor', 'guard-bee', 'thick-veil', 'amber-armor'),
  F('Frame + Cells = Golden Comb', 'frame-swing', 'wax-cells', 'golden-comb'),
  F('Trap + Smoke = Smoke Screen', 'sticky-trap', 'calming-smoke', 'smoke-screen'),
  F('Drone + Rush = Hive Mind', 'drone-rush', 'sugar-rush', 'hive-mind'),
  F('Veil + Lullaby = Drowsy Draught', 'veil-of-ash', 'lullaby-smoke', 'drowsy-draught'),
  F('Venom + Splash = Twin Toxins', 'venom-coat', 'venom-splash', 'twin-toxins'),
  F('Sentry + Plating = Wax Bastion', 'sentry-post', 'wax-plating', 'wax-bastion'),
  F('Cracker + Slam = Wax Breaker', 'comb-cracker', 'comb-slam', 'wax-breaker'),
  F('Glaze + Dreams = Honey Flood', 'honey-glaze', 'sweet-dreams', 'honey-flood'),
  F('Bandage + Snack = Honey Bath', 'honey-bandage', 'nectar-snack', 'honey-bath'),
  F('Jab + Coat = Acid Sting', 'hornet-jab', 'venom-coat', 'acid-sting'),
  F('Dance + Forage = Pheromone Call', 'dance-of-directions', 'forage', 'pheromone-call'),
  F('Chip + Builder = Comb Surge', 'comb-chip', 'cell-builder', 'comb-surge'),
];

export function availableFusions(G) {
  const held = new Set(G.deck.map((card) => card.id));
  return FUSIONS.filter((fusion) => held.has(fusion.a) && held.has(fusion.b));
}

export function applyFusion(G, fusion) {
  for (const id of [fusion.a, fusion.b]) {
    const at = G.deck.findIndex((card) => card.id === id);
    if (at >= 0) G.deck.splice(at, 1);
  }
  G.deck.push(makeCard(fusion.makes, true));
  return fusion;
}

// ------------------------------------------------------------------- events
// Twenty-six turnings off the comb path; applyEventChoice settles a choice.
const E = (title, art, text, choices) => ({ title, art, text, choices });
const C = (label, fx) => ({ label, fx });
export const EVENTS = [
  E('The Drowned Frame', 'drop', 'A frame slipped into the rain barrel, still heavy with honey. The bees circle, undecided.', [C('Fish it out barehanded', { hp: -6, pollen: 70 }), C('Smoke them calm, then lift', { pollen: 45 }), C('Leave it to the rain', { heal: 6 })]),
  E('A Travelling Smoker', 'smoker', 'An old keeper offers to tune your smoker for the road ahead.', [C('Pay 40 pollen for the tuning', { pollen: -40, upgrade: true }), C('Trade stories instead', { heal: 8 }), C('Walk on', {})]),
  E('The Wax Merchant', 'jar', 'A beetle in a waistcoat sells tonics from a thimble cart.', [C('Buy a tonic (35 pollen)', { pollen: -35, tonic: true }), C('Haggle hard', { pollen: 25 }), C('Admire the waistcoat', { heal: 4 })]),
  E('Queen Cell, Unattended', 'queen', 'A queen cell hums in a side chamber. No guard bees. Suspicious.', [C('Take the cell', { relic: true, hp: -8 }), C('Seal the chamber with wax', { maxHp: 4 }), C('Back away slowly', {})]),
  E('The Pollen Toll', 'frame', 'Ants have built a toll bridge of twigs across the comb road.', [C('Pay the toll (30 pollen)', { pollen: -30 }), C('Charge through', { hp: -9, pollen: 40 }), C('Offer a dance instead', { cardChoices: 3 })]),
  E('Storm Over the Orchard', 'storm', 'Thunderheads stack up. The hive mouth is far, the hollow oak is near.', [C('Shelter in the oak', { heal: 10 }), C('Run for the hive', { hp: -7, upgrade: true }), C('Dance the storm away', { pollen: 35 })]),
  E('The Sleeping Badger', 'badger', 'Bramble snores under the hive, paws sticky with last summer\u2019s theft.', [C('Steal back a frame', { pollen: 85, hp: -10 }), C('Tickle his nose with smoke', { cardChoices: 3 }), C('Let sleeping badgers lie', { heal: 5 })]),
  E('A Comb of Perfect Cells', 'comb', 'One frame is drawn so true it rings when tapped. The bees are proud.', [C('Study the geometry', { upgrade: true }), C('Harvest it gently', { pollen: 60 }), C('Leave it as a monument', { maxHp: 5 })]),
  E('The Wasp Envoy', 'crown', 'A wasp in a paper crown proposes a truce, of sorts, for a price.', [C('Hear the terms', { pollen: -50, relic: true }), C('Refuse, loudly', { hp: -6, pollen: 30 }), C('Offer honey, take notes', { cardChoices: 3 })]),
  E('Moonlight Apiary', 'moon', 'By moonlight the bees dream in formation. You may dream with them.', [C('Dream deep', { healFull: 0.5 }), C('Dream of stings', { upgrade: true, hp: -4 }), C('Keep watch', { pollen: 40 })]),
  E('The Broken Smoker', 'smoker', 'Your smoker coughs sparks. A passing drone offers spare bellows.', [C('Accept the bellows', { relic: true }), C('Patch it with propolis', { remove: true }), C('Cough along with it', { hp: -5, pollen: 45 })]),
  E('Sunflower Cathedral', 'sun', 'A sunflower head bows over the path, heavy with late pollen.', [C('Gather armfuls', { pollen: 65 }), C('Rest in its shade', { heal: 12 }), C('Press a card in its heart', { upgrade: true })]),
  E('The Veil of Ash', 'veil', 'Ash from a distant burn drifts through the comb, soft as snow.', [C('Breathe it in', { hp: -8, cardChoices: 3 }), C('Sweep the frames clean', { pollen: 35, heal: 4 }), C('Wait for clear air', {})]),
  E('Wings in the Rafters', 'wings', 'Something with too many wings nests above the honey stores.', [C('Smoke it out', { pollen: 55, hp: -6 }), C('Bribe it with a tonic', { tonicTrade: true, relic: true }), C('Move the stores', { remove: true, pollen: 30 })]),
  E('The First Frame', 'hive', 'The very first frame you ever drew, kept by the bees like a relic.', [C('Take it up again', { maxHp: 8 }), C('Melt it down for wax', { pollen: 50 }), C('Press your palm to it', { heal: 14 })]),
  E('A Swarm Without a Queen', 'swarm', 'A queenless swarm begs a home. They would work. They would also eat.', [C('Adopt the swarm', { cardChoices: 3, hp: -5 }), C('Point them to the oak', { pollen: 40 }), C('Feed them and wave', { heal: 6 })]),
  E('The Keeper\u2019s Ledger', 'frame', 'A ledger of every keeper before you, each page ending mid-sentence.', [C('Read the last page', { upgrade: true, hp: -5 }), C('Add your name', { maxHp: 6 }), C('Close it gently', { heal: 8 })]),
  E('Honey in the Walls', 'drop', 'The farmhouse wall weeps honey through a crack. Nobody is watching.', [C('Fill every jar', { pollen: 90, hp: -8 }), C('Take a modest share', { pollen: 50 }), C('Seal the crack for them', { heal: 10 })]),
  E('The Thorn Hedge', 'sting', 'A hedge of blackthorn guards a shortcut through the orchard.', [C('Push through the thorns', { hp: -11, upgrade: true }), C('Go the long way', { pollen: 30 }), C('Prune a path for others', { maxHp: 4, heal: 4 })]),
  E('Dance of Directions', 'bee', 'A scout dances a map to flowers no living bee has seen.', [C('Follow the dance', { cardChoices: 3 }), C('Memorise it for later', { pollen: 45 }), C('Dance back, badly', { heal: 9 })]),
  E('The Glass Hive', 'jar', 'Someone kept bees behind glass. They watch you watching them.', [C('Tap the glass', { relic: true, hp: -7 }), C('Study their comb', { upgrade: true }), C('Leave them their privacy', { heal: 6 })]),
  E('Frost on the Crown', 'crown', 'Frost rimes the topmost comb. The queen\u2019s court is quiet, for once.', [C('Climb and listen', { cardChoices: 3, hp: -6 }), C('Warm the frames', { heal: 12 }), C('Harvest the frost honey', { pollen: 70 })]),
  E('The Smoker\u2019s Apprentice', 'smoker', 'A child with a veil too big asks how the smoke calms them.', [C('Teach her the puff', { heal: 10, pollen: 20 }), C('Give her a frame', { remove: true, maxHp: 6 }), C('Show her the sting instead', { upgrade: true })]),
  E('Wax Shield Shrine', 'waxshield', 'Keepers before you left wax shields stacked like prayers.', [C('Take up a shield', { maxHp: 10 }), C('Add yours to the pile', { remove: true, heal: 14 }), C('Pray, briefly', { heal: 7 })]),
  E('The Last Flower', 'flower', 'One flower still blooms past the orchard wall, out of season.', [C('Pick it for the hive', { pollen: 55, hp: -4 }), C('Guard it till dusk', { heal: 13 }), C('Press it in the ledger', { upgrade: true })]),
  E('Vespula\u2019s Shadow', 'queen', 'A shadow with a crown crosses the sun. The whole hive holds still.', [C('Stand your ground', { hp: -12, relic: true }), C('Hide the honey', { pollen: -30, heal: 8 }), C('Hum the old song', { cardChoices: 3 })]),
];

export function applyEventChoice(G, event, choiceIndex) {
  const choice = event.choices[choiceIndex] || event.choices[0];
  const fx = choice.fx || {};
  const notes = [];
  const result = { text: '', needsUpgrade: false, needsRemove: false, cardChoices: null };
  if (fx.hp) { G.hp = clamp(G.hp + fx.hp, 1, G.maxHp); notes.push((fx.hp > 0 ? '+' : '') + fx.hp + ' HP'); }
  if (fx.heal) { G.hp = clamp(G.hp + fx.heal, 0, G.maxHp); notes.push('Healed ' + fx.heal + ' HP'); }
  if (fx.healFull) { const amt = Math.round(G.maxHp * fx.healFull); G.hp = clamp(G.hp + amt, 0, G.maxHp); notes.push('Healed ' + amt + ' HP'); }
  if (fx.maxHp) { G.maxHp += fx.maxHp; G.hp += fx.maxHp; notes.push('+' + fx.maxHp + ' Max HP'); }
  if (fx.pollen) {
    let gain = fx.pollen;
    if (gain > 0 && G.relics.includes('pilgrim-satchel')) gain += 20;
    G.pollen = Math.max(0, G.pollen + gain);
    if (gain > 0) G.stats.pollenTotal += gain;
    notes.push((gain > 0 ? '+' : '') + gain + ' Pollen');
  }
  if (fx.tonicTrade && G.tonics.length) { G.tonics.pop(); notes.push('Gave up a tonic'); }
  if (fx.tonic) {
    if (G.tonics.length < tonicSlots(G)) { const tonic = G.rng.pick(TONIC_RACK); G.tonics.push(tonic); notes.push('Gained ' + tonic.name); }
    else notes.push('No tonic slot free');
  }
  if (fx.relic) {
    const relic = randomRelic(G);
    if (relic && gainRelic(G, relic)) notes.push('Relic: ' + relic.name);
    else { G.pollen += 50; notes.push('+50 Pollen instead'); }
  }
  if (fx.upgrade) { result.needsUpgrade = true; notes.push('Upgrade a card'); }
  if (fx.remove) { result.needsRemove = true; notes.push('Remove a card'); }
  if (fx.cardChoices) { result.cardChoices = rewardPool(G.rng, fx.cardChoices, G.act); notes.push('Choose a card'); }
  if (G.relics.includes('waggle-map') && !fx.relic) {
    G.pollen += 25; G.stats.pollenTotal += 25;
    notes.push('Waggle Map: +25 Pollen');
  }
  result.text = notes.length ? notes.join(' · ') : 'The comb keeps its counsel.';
  return result;
}

// ------------------------------------------------------------------ summary
export function runSummary(G) {
  return [
    ['Ascension', String(G.ascension || 0)],
    ['Reached', 'Act ' + G.act + ' · Floor ' + (G.floor + 1)],
    ['Health', G.hp + ' / ' + G.maxHp],
    ['Pollen gathered', String(G.stats.pollenTotal)],
    ['Deck', G.deck.length + ' cards'],
    ['Relics', String(G.relics.length)],
    ['Foes felled', String(G.stats.kills)],
    ['Honey Rushes', String(G.stats.rushes)],
  ];
}
