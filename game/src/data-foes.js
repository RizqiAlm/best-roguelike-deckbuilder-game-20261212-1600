// data-foes.js — the bestiary: 18 foes across three acts and 3 bosses.
// Each foe is a painted `art` kind plus a move table; combat.js rolls the
// next intent from the weighted moves, so the banner over a foe always
// shows exactly what it is about to do. Boss of act 3 has two phases.

const F = (id, name, act, hp, art, scale, moves, flavor) =>
  ({ id, name, act, hp, art, scale, moves, flavor });

const atk = (dmg, hits = 1, w = 3) => ({ kind: 'attack', dmg, hits, w });
const def = (block, w = 1) => ({ kind: 'defend', block, w });
const buff = (frenzy, w = 1) => ({ kind: 'buff', frenzy, w });
const debuff = (what, amount, w = 1) => ({ kind: 'debuff', what, amount, w });
const summon = (foe, w = 1) => ({ kind: 'summon', foe, w });

export const FOE_BESTIARY = [
  // ---- Act 1: The Outer Garden -------------------------------------------
  F('wax-moth', 'Wax Moth', 1, 34, 'moth', 0.82,
    [atk(6), debuff('drowsy', 1), def(6)],
    'It eats the comb and dreams in amber.'),
  F('robber-fly', 'Robber Fly', 1, 40, 'fly', 0.85,
    [atk(7), atk(4, 2), buff(1)],
    'It steals honey mid-flight and laughs about it.'),
  F('ant-soldier', 'Ant Soldier', 1, 44, 'ant', 0.88,
    [atk(8), def(9), atk(5, 2)],
    'One of ten thousand, and proud of it.'),
  F('mite-swarm', 'Mite Swarm', 1, 30, 'mite', 0.8,
    [atk(3, 3), debuff('sting', 2), atk(6)],
    'A living dust that itches with teeth.'),
  F('crow-thief', 'Crow Thief', 1, 46, 'crow', 0.95,
    [atk(8), debuff('smoke', 1), atk(5, 2)],
    'It has memorised where you keep the good frames.'),
  F('beetle-brute', 'Beetle Brute', 1, 54, 'beetle', 1.0,
    [atk(10), def(12), buff(1)],
    'Armour first, questions never.'),

  // ---- Act 2: The Hollow Trunk -------------------------------------------
  F('hornet-scout', 'Hornet Scout', 2, 58, 'hornet', 0.95,
    [atk(10), atk(5, 2), debuff('sting', 3)],
    'It reports back. Then they all come.'),
  F('mantis-duelist', 'Mantis Duelist', 2, 66, 'mantis', 1.02,
    [atk(12), atk(7, 2), def(10)],
    'It bows before it cuts.'),
  F('spider-weaver', 'Spider Weaver', 2, 60, 'spider', 0.98,
    [atk(9), debuff('drowsy', 2), summon('mite-swarm')],
    'Every thread is a toll road.'),
  F('termite-sapper', 'Termite Sapper', 2, 70, 'termite', 0.92,
    [atk(8, 2), def(14), buff(2)],
    'It undermines walls for a living.'),
  F('dragonfly-lancer', 'Dragonfly Lancer', 2, 64, 'dragonfly', 1.0,
    [atk(13), atk(6, 2), debuff('smoke', 2)],
    'Faster than the eye, prouder than the sun.'),
  F('skunk-raider', 'Skunk Raider', 2, 78, 'skunk', 1.05,
    [atk(11), debuff('drowsy', 2), atk(8, 2)],
    'The garden empties before it arrives.'),

  // ---- Act 3: The Wasp Court ---------------------------------------------
  F('wasp-drone', 'Wasp Drone', 3, 72, 'wasp', 0.95,
    [atk(12), atk(6, 2), buff(1)],
    'Loyal, loud, and expendable.'),
  F('hornet-guard', 'Hornet Guard', 3, 92, 'hornet', 1.1,
    [atk(14), def(16), atk(8, 2)],
    'The court door has teeth.'),
  F('raccoon-burglar', 'Raccoon Burglar', 3, 88, 'raccoon', 1.08,
    [atk(13), debuff('smoke', 2), atk(7, 3)],
    'Tiny hands, enormous confidence.'),
  F('bear-cub', 'Bear Cub', 3, 110, 'bear', 1.15,
    [atk(16), atk(9, 2), buff(2)],
    'It only wanted a taste. Then another.'),
  F('wasp-herald', 'Wasp Herald', 3, 80, 'wasp', 1.0,
    [debuff('sting', 4), atk(12), summon('wasp-drone')],
    'It announces the queen, then the pain.'),
  F('moth-oracle', 'Moth Oracle', 3, 84, 'moth', 1.05,
    [atk(11, 2), debuff('drowsy', 2), def(14)],
    'It has seen the last comb fall. Or rise.'),
];

export const BOSS_TABLE = [
  F('bramble-badger', 'Bramble, the Honey Badger', 1, 118, 'badger', 1.45,
    [atk(12), atk(6, 3), buff(2), def(14)],
    'It does not fear stings. It collects them.'),
  F('captain-vespa', 'Captain Vespa, Hornet Marshal', 2, 178, 'hornet', 1.55,
    [atk(15), atk(8, 2), summon('hornet-scout'), buff(2), debuff('sting', 3)],
    'She drills her squadron at dawn, over your hive.'),
  F('wasp-queen', 'Queen Vespula, the Wasp Queen', 3, 258, 'queen', 1.85,
    [atk(18), atk(9, 3), summon('wasp-drone'), debuff('drowsy', 2), buff(3), def(20)],
    'She has come to rename your vault hers.'),
];

export const FOE_BY_ID = Object.fromEntries(
  [...FOE_BESTIARY, ...BOSS_TABLE].map((f) => [f.id, f]),
);

// Normal and elite encounter pools per act (ids into FOE_BESTIARY).
export const ENCOUNTERS = {
  1: [['wax-moth'], ['robber-fly'], ['ant-soldier', 'mite-swarm'], ['crow-thief'],
      ['beetle-brute'], ['wax-moth', 'robber-fly'], ['ant-soldier']],
  2: [['hornet-scout'], ['mantis-duelist'], ['spider-weaver'], ['termite-sapper', 'mite-swarm'],
      ['dragonfly-lancer'], ['skunk-raider'], ['hornet-scout', 'hornet-scout']],
  3: [['wasp-drone', 'wasp-drone'], ['hornet-guard'], ['raccoon-burglar'], ['bear-cub'],
      ['wasp-herald'], ['moth-oracle', 'wasp-drone'], ['hornet-guard', 'wasp-drone']],
};

export const ELITES = {
  1: ['beetle-brute', 'crow-thief'],
  2: ['mantis-duelist', 'skunk-raider'],
  3: ['bear-cub', 'hornet-guard'],
};

// Spawn a combat-ready foe instance with act/floor scaling.
export function spawnFoe(id, rng, floorScale = 1, elite = false) {
  const base = FOE_BY_ID[id];
  const hp = Math.round(base.hp * floorScale * (elite ? 1.25 : 1) * rng.range(0.94, 1.06));
  return {
    ...base, hp, maxHp: hp, block: 0, elite,
    status: { sting: 0, smoke: 0, drowsy: 0, frenzy: 0, guarded: 0 },
    intent: null, lastMove: null, phase: 1, shake: 0, flash: 0, dead: false,
    seed: rng.int(1, 99999),
  };
}
