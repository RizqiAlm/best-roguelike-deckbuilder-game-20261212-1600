// combat.js — turn-based card combat: energy, hand, COMB meter, intents.
// The COMB is the signature engine: every card fills a hex cell (honey
// cards fill two); a full comb arms HONEY RUSH — the next attack deals
// double damage and you draw. Foe intents are rolled a turn ahead and
// always shown, so every turn is a small planning puzzle.

import { spawnFoe } from './data-foes.js';
import { clamp } from './util.js';

export const COMB_MAX = 6;

const has = (G, relic) => G.relics.includes(relic);

// Begin a fight. `foeIds` spawn scaled by act/floor; returns combat state.
export function startCombat(G, foeIds, { elite = false, boss = false } = {}) {
  const scale = 1 + (G.act - 1) * 0.16 + G.floor * 0.008;
  const C = {
    foes: foeIds.map((id) => spawnFoe(id, G.rng, scale, elite)),
    hand: [], drawPile: G.rng.shuffle(G.deck.map((c) => ({ ...c }))),
    discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, block: 0,
    comb: 0, combMax: has(G, 'last-comb-shard') ? 5 : COMB_MAX, rushArmed: false,
    turn: 0, elite, boss, over: false, won: false,
    status: { frenzy: 0, drowsy: 0, smoke: 0, sting: 0, guarded: 0 },
    powers: {}, firstAttackDone: false,
    log: [], floaters: [], banner: null, events: [],
  };
  G.combat = C;
  if (has(G, 'amber-bead')) C.comb = 1;
  if (has(G, 'wax-seal')) C.block += 8;
  if (has(G, 'golden-frame')) C.status.frenzy += 1;
  if (has(G, 'smoke-veil')) C.status.guarded += 1;
  if (has(G, 'smoker-bellows')) for (const f of C.foes) f.status.smoke += 2;
  for (const f of C.foes) rollIntent(G, f);
  log(C, boss ? 'The boss bars the way to the vault!' : elite ? 'An elite foe guards rich pollen!' : 'The garden stirs — defend the comb!');
  startPlayerTurn(G, true);
  return C;
}

export function log(C, text) {
  C.log.push(text);
  if (C.log.length > 6) C.log.shift();
}

// Floating combat text; x/y are filled in by the renderer via `anchor`.
export function floater(C, anchor, text, color = '#fff4dc', size = 30) {
  C.floaters.push({ anchor, text, color, size, t: 0, ttl: 1.5 });
}

export function showBanner(C, text, sub = '') {
  C.banner = { text, sub, t: 0, ttl: 1.7 };
}

// ---- intents ---------------------------------------------------------------

export function rollIntent(G, foe) {
  const moves = foe.moves;
  let total = 0;
  for (const m of moves) total += m.w * (m === foe.lastMove && m.kind !== 'attack' ? 0.25 : 1);
  let roll = G.rng.next() * total;
  let chosen = moves[0];
  for (const m of moves) {
    roll -= m.w * (m === foe.lastMove && m.kind !== 'attack' ? 0.25 : 1);
    if (roll <= 0) { chosen = m; break; }
  }
  foe.intent = chosen;
  foe.lastMove = chosen;
}

// The intent banner text: kind + the number the player must plan around.
export function intentLabel(foe) {
  const m = foe.intent;
  if (!m) return { kind: 'none', text: '…' };
  const frenzy = foe.status.frenzy;
  switch (m.kind) {
    case 'attack': {
      const per = Math.max(1, Math.round((m.dmg + frenzy) * (foe.status.drowsy > 0 ? 0.75 : 1)));
      return { kind: 'attack', text: m.hits > 1 ? `ATTACK ${per}×${m.hits}` : `ATTACK ${per}`, total: per * m.hits };
    }
    case 'defend': return { kind: 'defend', text: `DEFEND ${m.block}` };
    case 'buff': return { kind: 'buff', text: `FRENZY +${m.frenzy}` };
    case 'debuff': return { kind: 'debuff', text: `${m.what.toUpperCase()} ${m.amount}` };
    case 'summon': return { kind: 'summon', text: 'SUMMON' };
    default: return { kind: 'none', text: '…' };
  }
}

// ---- turn flow --------------------------------------------------------------

export function startPlayerTurn(G, first = false) {
  const C = G.combat;
  C.turn++;
  C.energy = C.maxEnergy + (C.powers.royalDecree ? 1 : 0);
  C.block = C.status.guarded;
  if (C.powers.thickWax) C.block += 3;
  if (C.powers.thickWaxPlus) C.block += 5;
  if (C.powers.eternalSmoker) for (const f of aliveFoes(C)) f.status.smoke += 1;
  if (C.powers.combHeart) fillComb(G, 1);
  if (has(G, 'wax-candle') && C.comb === 0 && !C.rushArmed) C.comb = 1;
  // player sting ticks at turn start, ignoring wax
  if (C.status.sting > 0) {
    hurtPlayer(G, C.status.sting, true);
    floater(C, 'keeper', `-${C.status.sting} STING`, '#a8d68f', 26);
    C.status.sting = Math.max(0, C.status.sting - 1);
  }
  let draw = 5 + (C.powers.swarmMind ? 1 : 0);
  if (first && has(G, 'drone-whistle')) draw += 1;
  drawCards(G, draw);
  C.events.push('turn');
}

export function drawCards(G, n) {
  const C = G.combat;
  for (let i = 0; i < n; i++) {
    if (C.hand.length >= 10) return;
    if (!C.drawPile.length) {
      if (!C.discard.length) return;
      C.drawPile = G.rng.shuffle(C.discard);
      C.discard = [];
    }
    C.hand.push(C.drawPile.pop());
  }
}

export function aliveFoes(C) { return C.foes.filter((f) => !f.dead); }

// Fill COMB cells; a full comb arms HONEY RUSH and draws.
export function fillComb(G, n) {
  const C = G.combat;
  if (n <= 0) return;
  C.comb += n;
  while (C.comb >= C.combMax) {
    C.comb -= C.combMax;
    C.rushArmed = true;
    G.stats.rushes++;
    showBanner(C, 'HONEY RUSH ×2!', 'next attack deals double damage');
    floater(C, 'comb', 'HONEY RUSH ×2!', '#ffc53d', 40);
    drawCards(G, has(G, 'amber-prism') ? 2 : 1);
    if (has(G, 'queen-cell')) C.energy += 1;
    C.events.push('rush');
    log(C, 'The comb is full — HONEY RUSH armed!');
  }
}

// Damage one foe, honouring smoke (vulnerable), wax block and relics.
export function damageFoe(G, foe, base, { rush = false } = {}) {
  const C = G.combat;
  let dmg = base + C.status.frenzy;
  if (C.powers.stingerOil) dmg += 2;
  if (C.powers.stingerOilPlus) dmg += 3;
  if (C.status.drowsy > 0) dmg = Math.floor(dmg * 0.75);
  if (foe.status.smoke > 0) dmg = Math.floor(dmg * 1.5);
  if (rush) dmg *= 2;
  if (has(G, 'royal-seal') && foe.hp > 140) dmg = Math.floor(dmg * 1.25);
  if (!C.firstAttackDone && has(G, 'iron-hive-tool')) dmg += 6;
  C.firstAttackDone = true;
  const blocked = Math.min(foe.block, dmg);
  foe.block -= blocked;
  const dealt = dmg - blocked;
  foe.hp -= dealt;
  foe.shake = 1; foe.flash = 1;
  floater(C, foe, rush ? `-${dealt} HONEY RUSH ×2!` : `-${dealt}`,
    rush ? '#ffc53d' : dealt > 0 ? '#fff4dc' : '#9fb8b5', rush ? 46 : dealt >= 15 ? 38 : 30);
  if (blocked > 0) floater(C, foe, `wax -${blocked}`, '#bfe8e2', 20);
  C.events.push(rush ? 'rushHit' : 'hit');
  log(C, `${foe.name} takes ${dealt} damage${rush ? ' — HONEY RUSH!' : ''}.`);
  checkFoeDeath(G, foe);
  return dealt;
}

function checkFoeDeath(G, foe) {
  const C = G.combat;
  if (foe.hp > 0 || foe.dead) return;
  // Queen Vespula phase two: she refuses to fall the first time.
  if (foe.id === 'wasp-queen' && foe.phase === 1) {
    foe.phase = 2;
    foe.hp = Math.round(foe.maxHp * 0.45);
    foe.status.frenzy += 3;
    foe.status.smoke = 0; foe.status.drowsy = 0;
    showBanner(C, 'THE QUEEN RISES AGAIN!', 'phase two — she is furious');
    log(C, 'Queen Vespula rises again, wings torn, crown blazing!');
    C.events.push('queenPhase');
    return;
  }
  foe.dead = true;
  G.stats.kills++;
  floater(C, foe, 'DEFEATED', '#ffc53d', 34);
  log(C, `${foe.name} is defeated!`);
  C.events.push('kill');
  if (!aliveFoes(C).length) {
    C.over = true; C.won = true;
  }
}

// Play hand card `index` at foe `target` (index into alive foes list order
// of C.foes). Returns false if the card cannot be played.
export function playCard(G, index, target = null) {
  const C = G.combat;
  const card = C.hand[index];
  if (!card || C.over || card.cost > C.energy) return false;
  const fx = card.fx;
  const needsTarget = card.type === 'attack' && !fx.aoe && (fx.dmg || fx.sting || fx.smoke || fx.drowsy);
  const foes = aliveFoes(C);
  const foe = needsTarget ? (target && !target.dead ? target : foes[0]) : null;
  if (needsTarget && !foe) return false;

  C.energy -= card.cost;
  C.hand.splice(index, 1);
  G.stats.cardsPlayed++;
  C.events.push(card.honey ? 'honeyCard' : 'card');

  const rush = card.type === 'attack' && C.rushArmed && !!fx.dmg;
  if (rush) C.rushArmed = false;

  if (fx.dmg) {
    const hits = fx.hits || 1;
    const targets = fx.aoe ? aliveFoes(C) : [foe];
    for (const t of targets) {
      for (let h = 0; h < hits && !t.dead; h++) damageFoe(G, t, fx.dmg, { rush });
    }
  }
  const statusTargets = fx.aoe ? aliveFoes(C) : foe ? [foe] : [];
  for (const t of statusTargets) {
    if (fx.sting) { t.status.sting += fx.sting; floater(C, t, `STING ${fx.sting}`, '#a8d68f', 24); }
    if (fx.smoke) { t.status.smoke += fx.smoke; floater(C, t, `SMOKE ${fx.smoke}`, '#cfd8d5', 24); }
    if (fx.drowsy) { t.status.drowsy += fx.drowsy; floater(C, t, `DROWSY ${fx.drowsy}`, '#c9a8ff', 24); }
  }
  if (fx.block) { C.block += fx.block; floater(C, 'keeper', `+${fx.block} WAX`, '#bfe8e2', 26); C.events.push('block'); }
  if (fx.guarded) { C.status.guarded += fx.guarded; floater(C, 'keeper', `GUARDED ${fx.guarded}`, '#bfe8e2', 24); }
  if (fx.frenzy) { C.status.frenzy += fx.frenzy; floater(C, 'keeper', `FRENZY +${fx.frenzy}`, '#ef7d54', 26); }
  if (fx.heal) healPlayer(G, fx.heal);
  if (fx.pollen) { G.pollen += fx.pollen; floater(C, 'keeper', `+${fx.pollen} POLLEN`, '#ffc53d', 24); }
  if (fx.selfDmg) hurtPlayer(G, fx.selfDmg, true);
  if (fx.energy) C.energy += fx.energy;
  if (fx.power) { C.powers[fx.power] = true; showBanner(C, card.name.toUpperCase(), 'power in play'); }
  if (card.honey && has(G, 'honey-dipper')) healPlayer(G, 1, true);
  if (fx.draw) drawCards(G, fx.draw);

  // COMB fill: 1 per card, honey cards +1, explicit fx.comb on top.
  let fill = 1 + (card.honey ? 1 : 0) + (fx.comb || 0);
  if (card.honey && C.powers.royalDecree) fill += 1;
  fillComb(G, fill);

  if (card.type === 'power' || card.exhaust) C.exhaust.push(card);
  else C.discard.push(card);
  return true;
}

export function healPlayer(G, amount, quiet = false) {
  const before = G.hp;
  G.hp = clamp(G.hp + amount, 0, G.maxHp);
  if (!quiet && G.combat) floater(G.combat, 'keeper', `+${G.hp - before} HP`, '#a8d68f', 28);
}

export function hurtPlayer(G, amount, ignoreBlock = false) {
  const C = G.combat;
  let dmg = amount;
  if (!ignoreBlock && C) {
    const blocked = Math.min(C.block, dmg);
    C.block -= blocked;
    dmg -= blocked;
    if (blocked > 0) floater(C, 'keeper', `wax -${blocked}`, '#bfe8e2', 20);
  }
  G.hp -= dmg;
  G.hurtFlash = 1;
  if (C && dmg > 0) {
    floater(C, 'keeper', `-${dmg}`, '#ff8a70', dmg >= 15 ? 40 : 32);
    C.events.push('hurt');
  }
  if (G.hp <= 0) {
    G.hp = 0;
    if (C) { C.over = true; C.won = false; }
  }
  return dmg;
}

// End the player turn: discard, foes act on their intents, new turn begins.
export function endTurn(G) {
  const C = G.combat;
  if (C.over) return;
  const keep = C.hand.filter((c) => c.fx.retain);
  C.discard.push(...C.hand.filter((c) => !c.fx.retain));
  C.hand = keep;
  C.events.push('endTurn');

  for (const foe of aliveFoes(C)) {
    if (C.over) break;
    // sting ticks before the foe acts
    if (foe.status.sting > 0) {
      foe.hp -= foe.status.sting;
      floater(C, foe, `-${foe.status.sting} STING`, '#a8d68f', 26);
      foe.status.sting = Math.max(0, foe.status.sting - 1);
      checkFoeDeath(G, foe);
      if (foe.dead) continue;
    }
    foe.block = foe.status.guarded;
    const m = foe.intent;
    foe.lunge = 1;
    if (m) {
      if (m.kind === 'attack') {
        for (let h = 0; h < m.hits && !C.over; h++) {
          let dmg = m.dmg + foe.status.frenzy;
          if (foe.status.drowsy > 0) dmg = Math.floor(dmg * 0.75);
          if (C.status.smoke > 0) dmg = Math.floor(dmg * 1.5);
          if (has(G, 'sting-proof-gloves')) dmg = Math.max(0, dmg - 1);
          hurtPlayer(G, Math.max(0, dmg));
        }
        log(C, `${foe.name} attacks for ${m.dmg}${m.hits > 1 ? `×${m.hits}` : ''}.`);
        C.events.push('foeAttack');
      } else if (m.kind === 'defend') {
        foe.block += m.block;
        floater(C, foe, `+${m.block} WAX`, '#bfe8e2', 24);
        log(C, `${foe.name} hardens its guard.`);
      } else if (m.kind === 'buff') {
        foe.status.frenzy += m.frenzy;
        floater(C, foe, `FRENZY +${m.frenzy}`, '#ef7d54', 26);
        log(C, `${foe.name} works itself into a frenzy!`);
      } else if (m.kind === 'debuff') {
        C.status[m.what] = (C.status[m.what] || 0) + m.amount;
        floater(C, 'keeper', `${m.what.toUpperCase()} ${m.amount}`, '#c9a8ff', 26);
        log(C, `${foe.name} afflicts you with ${m.what}.`);
      } else if (m.kind === 'summon') {
        if (aliveFoes(C).length < 3) {
          const scale = 1 + (G.act - 1) * 0.16 + G.floor * 0.008;
          const minion = spawnFoe(m.foe, G.rng, scale);
          rollIntent(G, minion);
          C.foes.push(minion);
          floater(C, minion, 'SUMMONED!', '#ef7d54', 26);
          log(C, `${foe.name} calls for aid!`);
        }
      }
    }
    if (foe.status.smoke > 0) foe.status.smoke--;
    if (foe.status.drowsy > 0) foe.status.drowsy--;
    rollIntent(G, foe);
  }
  if (C.status.drowsy > 0) C.status.drowsy--;
  if (C.status.smoke > 0) C.status.smoke--;
  if (!C.over) startPlayerTurn(G);
}

// Drink a tonic from the belt (index into G.tonics).
export function drinkTonic(G, index) {
  const C = G.combat;
  const tonic = G.tonics[index];
  if (!tonic || C.over) return false;
  G.tonics.splice(index, 1);
  const fx = tonic.fx;
  if (fx.energy) C.energy += fx.energy;
  if (fx.block) C.block += fx.block;
  if (fx.heal) healPlayer(G, fx.heal);
  if (fx.frenzy) C.status.frenzy += fx.frenzy;
  if (fx.draw) drawCards(G, fx.draw);
  if (fx.dmg) for (const f of aliveFoes(C)) damageFoe(G, f, fx.dmg);
  for (const f of aliveFoes(C)) {
    if (fx.smoke) f.status.smoke += fx.smoke;
    if (fx.drowsy) f.status.drowsy += fx.drowsy;
  }
  if (fx.comb) fillComb(G, fx.comb);
  floater(C, 'keeper', tonic.name.toUpperCase(), '#ffc53d', 26);
  log(C, `You drink the ${tonic.name}.`);
  C.events.push('tonic');
  return true;
}
