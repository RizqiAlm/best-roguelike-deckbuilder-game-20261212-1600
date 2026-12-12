// data-cards.js — the 64-card library of HONEYVAULT.
// Every card is data: cost, type, rarity, an art-scene key and an effect
// bundle `fx` that combat.js interprets. `up` overrides fields for the
// upgraded (+) version. Rules text is generated from the numbers, so the
// printed card can never disagree with what it does. Honey cards (honey:1)
// fill two COMB cells instead of one — the heart of the HONEY RUSH engine.

const C = (id, name, cost, type, rarity, art, fx, up, extra = {}) =>
  ({ id, name, cost, type, rarity, art, fx, up, ...extra });

export const CARD_LIBRARY = [
  // ---- starter trio -------------------------------------------------------
  C('sting-strike', 'Sting Strike', 1, 'attack', 'starter', 'sting', { dmg: 6 }, { dmg: 9 }),
  C('wax-guard', 'Wax Guard', 1, 'skill', 'starter', 'waxshield', { block: 5 }, { block: 8 }),
  C('smoker-puff', 'Smoker Puff', 1, 'skill', 'starter', 'smoker', { smoke: 2, block: 4 }, { smoke: 3, block: 6 }),

  // ---- common attacks -----------------------------------------------------
  C('double-sting', 'Double Sting', 1, 'attack', 'common', 'sting2', { dmg: 4, hits: 2 }, { dmg: 5, hits: 2 }),
  C('honey-slap', 'Honey Slap', 1, 'attack', 'common', 'drop', { dmg: 7 }, { dmg: 10 }, { honey: 1 }),
  C('wing-slice', 'Wing Slice', 0, 'attack', 'common', 'wings', { dmg: 4 }, { dmg: 6 }),
  C('comb-cracker', 'Comb Cracker', 2, 'attack', 'common', 'comb', { dmg: 13 }, { dmg: 17 }),
  C('pollen-burst', 'Pollen Burst', 1, 'attack', 'common', 'flower', { dmg: 5, drowsy: 1 }, { dmg: 7, drowsy: 2 }),
  C('guard-bee', 'Guard Bee', 1, 'attack', 'common', 'bee', { dmg: 6, block: 4 }, { dmg: 8, block: 6 }),
  C('sticky-trap', 'Sticky Trap', 1, 'attack', 'common', 'drop', { dmg: 5, sting: 3 }, { dmg: 7, sting: 4 }, { honey: 1 }),
  C('frame-swing', 'Frame Swing', 2, 'attack', 'common', 'frame', { dmg: 11, draw: 1 }, { dmg: 14, draw: 1 }),
  C('drone-rush', 'Drone Rush', 2, 'attack', 'common', 'swarm', { dmg: 3, hits: 3 }, { dmg: 4, hits: 3 }),
  C('venom-dart', 'Venom Dart', 1, 'attack', 'common', 'sting', { sting: 6 }, { sting: 9 }),

  // ---- common skills ------------------------------------------------------
  C('thick-veil', 'Thick Veil', 1, 'skill', 'common', 'veil', { block: 8 }, { block: 11 }),
  C('honey-sip', 'Honey Sip', 1, 'skill', 'common', 'jar', { heal: 4, block: 3 }, { heal: 6, block: 5 }, { honey: 1 }),
  C('deep-breath', 'Deep Breath', 0, 'skill', 'common', 'sun', { draw: 2 }, { draw: 3 }),
  C('wax-wall', 'Wax Wall', 2, 'skill', 'common', 'waxshield', { block: 14 }, { block: 18 }),
  C('calming-smoke', 'Calming Smoke', 1, 'skill', 'common', 'smoker', { drowsy: 2 }, { drowsy: 3 }),
  C('sugar-rush', 'Sugar Rush', 0, 'skill', 'common', 'drop', { energy: 1 }, { energy: 2 }, { honey: 1, exhaust: 1 }),
  C('propolis-seal', 'Propolis Seal', 1, 'skill', 'common', 'comb', { block: 6, comb: 1 }, { block: 9, comb: 1 }),
  C('forage', 'Forage', 1, 'skill', 'common', 'flower', { pollen: 9, draw: 1 }, { pollen: 14, draw: 1 }),
  C('dance-of-directions', 'Waggle Dance', 1, 'skill', 'common', 'bee', { draw: 2, comb: 1 }, { draw: 3, comb: 1 }),
  C('brace-the-hive', 'Brace the Hive', 2, 'skill', 'common', 'hive', { block: 10, guarded: 2 }, { block: 13, guarded: 3 }),

  // ---- uncommon attacks ---------------------------------------------------
  C('royal-sting', 'Royal Sting', 2, 'attack', 'uncommon', 'crown', { dmg: 16, sting: 4 }, { dmg: 21, sting: 5 }),
  C('swarm-cloud', 'Swarm Cloud', 2, 'attack', 'uncommon', 'swarm', { dmg: 8, aoe: 1 }, { dmg: 11, aoe: 1 }),
  C('amber-lance', 'Amber Lance', 2, 'attack', 'uncommon', 'drop', { dmg: 12, smoke: 2 }, { dmg: 16, smoke: 2 }, { honey: 1 }),
  C('frenzy-dive', 'Frenzy Dive', 1, 'attack', 'uncommon', 'wings', { dmg: 8, frenzy: 1 }, { dmg: 10, frenzy: 2 }),
  C('hundred-stings', 'Hundred Stings', 3, 'attack', 'uncommon', 'swarm', { dmg: 2, hits: 6 }, { dmg: 3, hits: 6 }),
  C('wax-breaker', 'Wax Breaker', 1, 'attack', 'uncommon', 'comb', { dmg: 9, comb: 2 }, { dmg: 12, comb: 2 }),
  C('night-sting', 'Night Sting', 1, 'attack', 'uncommon', 'moon', { dmg: 10, drowsy: 1 }, { dmg: 14, drowsy: 1 }),
  C('queen-s-gambit', "Queen's Gambit", 2, 'attack', 'uncommon', 'crown', { dmg: 14, selfDmg: 3 }, { dmg: 19, selfDmg: 3 }),
  C('honey-flood', 'Honey Flood', 2, 'attack', 'uncommon', 'jar', { dmg: 9, aoe: 1, drowsy: 1 }, { dmg: 12, aoe: 1, drowsy: 2 }, { honey: 1 }),
  C('stinger-volley', 'Stinger Volley', 2, 'attack', 'uncommon', 'sting2', { dmg: 5, hits: 3 }, { dmg: 6, hits: 3 }),

  // ---- uncommon skills ----------------------------------------------------
  C('golden-comb', 'Golden Comb', 1, 'skill', 'uncommon', 'comb', { comb: 3, block: 4 }, { comb: 3, block: 8 }, { honey: 1 }),
  C('smoke-screen', 'Smoke Screen', 2, 'skill', 'uncommon', 'smoker', { block: 12, smoke: 2 }, { block: 16, smoke: 3 }),
  C('royal-jelly', 'Royal Jelly', 2, 'skill', 'uncommon', 'jar', { heal: 8, draw: 1 }, { heal: 12, draw: 2 }, { honey: 1, exhaust: 1 }),
  C('hive-mind', 'Hive Mind', 1, 'skill', 'uncommon', 'bee', { draw: 3 }, { draw: 4 }, { exhaust: 1 }),
  C('amber-armor', 'Amber Armor', 2, 'skill', 'uncommon', 'drop', { block: 11, guarded: 3 }, { block: 15, guarded: 4 }, { honey: 1 }),
  C('pheromone-call', 'Pheromone Call', 1, 'skill', 'uncommon', 'flower', { frenzy: 2 }, { frenzy: 3 }),
  C('winter-stores', 'Winter Stores', 2, 'skill', 'uncommon', 'hive', { block: 9, heal: 5, pollen: 6 }, { block: 12, heal: 8, pollen: 10 }),
  C('second-wind', 'Second Wind', 1, 'skill', 'uncommon', 'sun', { energy: 1, draw: 1 }, { energy: 2, draw: 1 }),
  C('wax-sculptor', 'Wax Sculptor', 1, 'skill', 'uncommon', 'waxshield', { block: 7, retain: 1 }, { block: 10, retain: 1 }),
  C('drowsy-draught', 'Drowsy Draught', 1, 'skill', 'uncommon', 'moon', { drowsy: 3, sting: 3 }, { drowsy: 4, sting: 5 }),

  // ---- powers -------------------------------------------------------------
  C('eternal-smoker', 'Eternal Smoker', 2, 'power', 'uncommon', 'smoker', { power: 'eternalSmoker' }, { cost: 1, power: 'eternalSmoker' }),
  C('thick-wax-coat', 'Thick Wax Coat', 1, 'power', 'common', 'waxshield', { power: 'thickWax' }, { power: 'thickWaxPlus' }),
  C('swarm-mind', 'Swarm Mind', 2, 'power', 'uncommon', 'swarm', { power: 'swarmMind' }, { cost: 1, power: 'swarmMind' }),
  C('stinger-oil', 'Stinger Oil', 1, 'power', 'common', 'sting', { power: 'stingerOil' }, { power: 'stingerOilPlus' }),
  C('comb-heart', 'Comb Heart', 2, 'power', 'rare', 'comb', { power: 'combHeart' }, { cost: 1, power: 'combHeart' }, { honey: 1 }),
  C('royal-decree', 'Royal Decree', 3, 'power', 'rare', 'crown', { power: 'royalDecree' }, { cost: 2, power: 'royalDecree' }),

  // ---- rare attacks -------------------------------------------------------
  C('last-comb-fury', 'Last Comb Fury', 3, 'attack', 'rare', 'queen', { dmg: 26 }, { dmg: 34 }),
  C('honey-tsunami', 'Honey Tsunami', 3, 'attack', 'rare', 'jar', { dmg: 18, aoe: 1 }, { dmg: 24, aoe: 1 }, { honey: 1 }),
  C('executioner-sting', 'Executioner Sting', 2, 'attack', 'rare', 'sting', { dmg: 15, sting: 8 }, { dmg: 20, sting: 10 }),
  C('sunset-swarm', 'Sunset Swarm', 2, 'attack', 'rare', 'sun', { dmg: 4, hits: 4, frenzy: 1 }, { dmg: 5, hits: 4, frenzy: 2 }),
  C('amber-prison', 'Amber Prison', 2, 'attack', 'rare', 'drop', { dmg: 10, drowsy: 3, smoke: 2 }, { dmg: 14, drowsy: 3, smoke: 3 }, { honey: 1 }),
  C('badger-bane', 'Badger Bane', 1, 'attack', 'rare', 'badger', { dmg: 12 }, { dmg: 16 }),
  C('storm-of-wings', 'Storm of Wings', 3, 'attack', 'rare', 'storm', { dmg: 7, hits: 4, aoe: 1 }, { dmg: 9, hits: 4, aoe: 1 }),

  // ---- rare skills --------------------------------------------------------
  C('vault-sealed', 'Vault Sealed', 3, 'skill', 'rare', 'hive', { block: 24, guarded: 4 }, { block: 32, guarded: 5 }),
  C('golden-hour', 'Golden Hour', 2, 'skill', 'rare', 'sun', { energy: 2, draw: 2, comb: 2 }, { energy: 3, draw: 2, comb: 2 }, { honey: 1, exhaust: 1 }),
  C('queen-s-blessing', "Queen's Blessing", 2, 'skill', 'rare', 'crown', { heal: 10, frenzy: 2 }, { heal: 14, frenzy: 3 }, { exhaust: 1 }),
  C('perfect-comb', 'Perfect Comb', 1, 'skill', 'rare', 'comb', { comb: 6 }, { comb: 6, draw: 1 }, { honey: 1 }),
  C('midnight-apiary', 'Midnight Apiary', 2, 'skill', 'rare', 'moon', { block: 12, draw: 2, sting: 4 }, { block: 16, draw: 3, sting: 6 }),
  C('sacrifice-of-drones', 'Sacrifice of Drones', 0, 'skill', 'rare', 'bee', { selfDmg: 5, energy: 2, draw: 2 }, { selfDmg: 5, energy: 3, draw: 2 }, { exhaust: 1 }),
  C('nectar-reserve', 'Nectar Reserve', 1, 'skill', 'rare', 'jar', { heal: 6, pollen: 15 }, { heal: 9, pollen: 22 }, { honey: 1 }),
  C('unbreakable-veil', 'Unbreakable Veil', 2, 'skill', 'rare', 'veil', { block: 16, drowsy: 2 }, { block: 22, drowsy: 3 }),
];

export const CARD_BY_ID = Object.fromEntries(CARD_LIBRARY.map((c) => [c.id, c]));

// A fresh copy of a card for a deck, optionally upgraded.
export function makeCard(id, upgraded = false) {
  const base = CARD_BY_ID[id];
  const fx = { ...base.fx, ...(upgraded ? base.up : {}) };
  const cost = upgraded && base.up.cost !== undefined ? base.up.cost : base.cost;
  return { ...base, fx, cost, upgraded, uid: Math.random().toString(36).slice(2, 9) };
}

// The keeper's starting deck: 5 strikes, 4 guards, 1 smoker puff.
export function starterDeck() {
  return [
    ...Array(5).fill('sting-strike'),
    ...Array(4).fill('wax-guard'),
    'smoker-puff',
  ].map((id) => makeCard(id));
}

// Cards that can appear as rewards and in the shop, by rarity weight.
export function rewardPool(rng, count, act) {
  const pool = CARD_LIBRARY.filter((c) => c.rarity !== 'starter');
  const out = [];
  const seen = new Set();
  while (out.length < count) {
    const roll = rng.next();
    const rarity = roll < 0.55 ? 'common' : roll < 0.55 + 0.32 + act * 0.02 ? 'uncommon' : 'rare';
    const candidates = pool.filter((c) => c.rarity === rarity && !seen.has(c.id));
    if (!candidates.length) continue;
    const card = rng.pick(candidates);
    seen.add(card.id);
    out.push(makeCard(card.id));
  }
  return out;
}

// Human rules text generated from the effect bundle — always truthful.
export function cardText(card) {
  const fx = card.fx;
  const parts = [];
  if (fx.dmg) parts.push(`Deal ${fx.dmg}${fx.hits ? ` × ${fx.hits}` : ''} damage${fx.aoe ? ' to ALL foes' : ''}.`);
  if (fx.sting) parts.push(`Apply ${fx.sting} Sting.`);
  if (fx.smoke) parts.push(`Apply ${fx.smoke} Smoke.`);
  if (fx.drowsy) parts.push(`Apply ${fx.drowsy} Drowsy.`);
  if (fx.block) parts.push(`Gain ${fx.block} Wax.`);
  if (fx.guarded) parts.push(`Gain ${fx.guarded} Guarded.`);
  if (fx.frenzy) parts.push(`Gain ${fx.frenzy} Frenzy.`);
  if (fx.draw) parts.push(`Draw ${fx.draw}.`);
  if (fx.energy) parts.push(`Gain ${fx.energy} Energy.`);
  if (fx.comb) parts.push(`Fill ${fx.comb} COMB.`);
  if (fx.heal) parts.push(`Heal ${fx.heal} HP.`);
  if (fx.pollen) parts.push(`Gain ${fx.pollen} Pollen.`);
  if (fx.selfDmg) parts.push(`Lose ${fx.selfDmg} HP.`);
  if (fx.power) parts.push(POWER_TEXT[fx.power]);
  if (card.honey) parts.push('Honey: +2 COMB.');
  if (fx.retain) parts.push('Retain.');
  if (card.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

export const POWER_TEXT = {
  eternalSmoker: 'At turn start, apply 1 Smoke to ALL foes.',
  thickWax: 'At turn start, gain 3 Wax.',
  thickWaxPlus: 'At turn start, gain 5 Wax.',
  swarmMind: 'Draw 1 extra card each turn.',
  stingerOil: 'Your attacks deal +2 damage.',
  stingerOilPlus: 'Your attacks deal +3 damage.',
  combHeart: 'At turn start, fill 1 COMB.',
  royalDecree: 'Gain 1 Energy each turn. Honey cards fill +1 COMB.',
};
