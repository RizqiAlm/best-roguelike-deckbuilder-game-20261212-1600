// data-relics.js — 24 keeper's charms (relics) and the tonic rack.
// Each relic has a glyph drawn in the HUD row and a real effect wired into
// combat.js / map-run.js by id: combat-start, turn-start, card-played,
// kill, rest and shop hooks all read from this table.

const R = (id, name, glyph, color, text) => ({ id, name, glyph, color, text });

export const RELIC_SHELF = [
  R('amber-bead', 'Amber Bead', '◆', '#f2a71b', 'Start each combat with 1 COMB filled.'),
  R('smoker-bellows', 'Smoker Bellows', '≋', '#bfe8e2', 'Start each combat: apply 2 Smoke to ALL foes.'),
  R('wax-seal', 'Wax Seal', '⬢', '#f7e3b0', 'Start each combat with 8 Wax.'),
  R('pollen-pouch', 'Pollen Pouch', '●', '#ffc53d', 'Gain 25% more Pollen from fights.'),
  R('honey-dipper', 'Honey Dipper', '♆', '#e08a00', 'Honey cards heal 1 HP when played.'),
  R('queen-cell', 'Queen Cell', '♛', '#ef7d54', 'HONEY RUSH also grants 1 Energy.'),
  R('drone-whistle', 'Drone Whistle', '♪', '#2a8a8f', 'Draw 1 extra card on turn 1 of each combat.'),
  R('propolis-boots', 'Propolis Boots', '▲', '#8a5a12', 'Rest sites heal 12 more HP.'),
  R('glass-jar', 'Glass Jar', '▣', '#bfe8e2', 'Tonics are 30% cheaper in the shop.'),
  R('sting-proof-gloves', 'Sting-Proof Gloves', '✋', '#fff4dc', 'Take 1 less damage from every hit.'),
  R('golden-frame', 'Golden Frame', '▦', '#ffc53d', 'Start each combat with 1 Frenzy.'),
  R('night-lantern', 'Night Lantern', '☾', '#7c5cbf', 'Elites drop an extra card choice.'),
  R('bee-bread', 'Bee Bread', '▤', '#d9a441', 'Heal 4 HP after every fight.'),
  R('royal-seal', 'Royal Seal', '♜', '#d64533', 'Bosses take +25% damage from your attacks.'),
  R('comb-compass', 'Comb Compass', '✦', '#2a8a8f', 'Shop prices are 15% cheaper.'),
  R('wax-candle', 'Wax Candle', '†', '#ffe3a3', 'At turn start, if COMB is empty, fill 1.'),
  R('hive-key', 'Hive Key', '⚷', '#f2a71b', 'Open treasure rooms for a free relic.'),
  R('smoke-veil', 'Smoke Veil', '≈', '#9fb8b5', 'Start each combat with 1 Guarded.'),
  R('nectar-flask', 'Nectar Flask', '⚗', '#ef7d54', 'Gain a tonic slot (hold 3 tonics).'),
  R('amber-prism', 'Amber Prism', '◇', '#ffc53d', 'HONEY RUSH draws 2 cards instead of 1.'),
  R('old-hive-heart', 'Old Hive Heart', '♥', '#d64533', 'Gain 12 Max HP.'),
  R('waggle-map', 'Waggle Map', '✜', '#7fb069', 'Events always offer their best outcome too.'),
  R('iron-hive-tool', 'Iron Hive Tool', '⚒', '#c8cfd4', 'Your first attack each combat deals +6.'),
  R('last-comb-shard', 'Last Comb Shard', '⬣', '#ffe3a3', 'COMB needs only 5 cells to trigger HONEY RUSH.'),
];

export const RELIC_BY_ID = Object.fromEntries(RELIC_SHELF.map((r) => [r.id, r]));

// Tonics: single-use potions, drunk from the HUD during combat.
const T = (id, name, color, text, fx) => ({ id, name, color, text, fx });

export const TONIC_RACK = [
  T('nectar-shot', 'Nectar Shot', '#ffc53d', 'Gain 2 Energy.', { energy: 2 }),
  T('wax-tonic', 'Wax Tonic', '#f7e3b0', 'Gain 14 Wax.', { block: 14 }),
  T('sting-vial', 'Sting Vial', '#d64533', 'Deal 16 damage to ALL foes.', { dmg: 16, aoe: 1 }),
  T('smoke-bomb', 'Smoke Bomb', '#9fb8b5', 'Apply 3 Smoke and 2 Drowsy to ALL foes.', { smoke: 3, drowsy: 2, aoe: 1 }),
  T('royal-tonic', 'Royal Tonic', '#ef7d54', 'Heal 14 HP and fill 3 COMB.', { heal: 14, comb: 3 }),
  T('frenzy-draught', 'Frenzy Draught', '#7c5cbf', 'Gain 3 Frenzy. Draw 2.', { frenzy: 3, draw: 2 }),
];

export const TONIC_BY_ID = Object.fromEntries(TONIC_RACK.map((t) => [t.id, t]));
