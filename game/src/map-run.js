// map-run.js — the branching hive map, rooms, events, shop and rewards.
// Three acts of fifteen floors: fights, elites, events, shops, rest
// apiaries and treasure, capped by a boss. Every path is a real choice —
import{ENCOUNTERS,ELITES,BOSS_TABLE}
from './data-foes.js';
import{rewardPool,makeCard}
from './data-cards.js';
import{RELIC_SHELF,TONIC_RACK}
from './data-relics.js';
import{clamp}
from './util.js';
export const ACTS=[{name:'Act I — The Outer Garden',bosses:['bramble-badger','thistle-crow','general-huskwall']}
,{name:'Act II — The Hollow Trunk',bosses:['captain-vespa','mother-mycelia','sister-vesper']}
,{name:'Act III — The Wasp Court',bosses:['wasp-queen','gilded-usurper','king-bramblemaw']}
,];
export function pickBoss(G){return G.rng.pick(ACTS[G.act-1].bosses);
}
export const NODE_STYLE={fight:{icon:'⚔',label:'Fight',color:'#ef7d54'}
,elite:{icon:'☠',label:'Elite',color:'#d64533'}
,event:{icon:'?',label:'Event',color:'#c9a8ff'}
,shop:{icon:'◉',label:'Pollen Market',color:'#ffc53d'}
,rest:{icon:'✿',label:'Apiary Rest',color:'#a8d68f'}
,treasure:{icon:'⬢',label:'Honey Cache',color:'#ffe3a3'}
,boss:{icon:'♛',label:'Boss',color:'#ff5a3d'}
,}
;
export function generateHiveMap(rng,act,eliteAdd=0){const floors=[];
for(let f=0;
f<15;
f++){const count=f===14?1:f===0?3:rng.int(2,4);
const row=[];
for(let i=0;
i<count;
i++){row.push({id:`a${act}f${f}n${i}`,floor:f,col:count===1?0.5:i/(count-1),type:'fight',next:[],visited:false,chosen:false,}
);
}
floors.push(row);
}
for(let f=0;
f<14;
f++){for(const node of floors[f]){const above=floors[f+1].map((n)=>({n,d:Math.abs(n.col-node.col)}
)).sort((a,b)=>a.d-b.d);
node.next.push(above[0].n.id);
if(above[1]&&rng.chance(0.55))node.next.push(above[1].n.id);
}
for(const up of floors[f+1]){if(!floors[f].some((n)=>n.next.includes(up.id))){const nearest=floors[f].slice().sort((a,b)=>Math.abs(a.col-up.col)-Math.abs(b.col-up.col))[0];
nearest.next.push(up.id);
}
}
}
for(let f=0;
f<15;
f++){for(const node of floors[f]){if(f===14)node.type='boss';
else if(f===0)node.type='fight';
else if(f===13)node.type='rest';
else if(f===7&&rng.chance(0.7))node.type='treasure';
else {const roll=rng.next();
node.type=roll<0.44?'fight':roll<0.58?'event':roll<0.68+eliteAdd&&f>=3?'elite':roll<0.78?'shop':roll<0.9?'rest':'treasure';
}
}
}
return {act,floors,byId:Object.fromEntries(floors.flat().map((n)=>[n.id,n]))}
;
}
export function availableNodes(G){if(!G.nodeId)return G.map.floors[0];
const node=G.map.byId[G.nodeId];
return node.next.map((id)=>G.map.byId[id]);
}
export function genReward(G,kind){const base=kind==='boss'?90:kind==='elite'?45:16;
let pollen=Math.round((base+G.rng.int(0,14)+G.act*4)*(G.relics.includes('pollen-pouch')?1.25:1)*((G.mods||{}
).pollenMul||1));
if((kind==='elite'||kind==='boss')&&G.relics.includes('elite-tax-stamp'))pollen+=40;
const nChoices=3+(G.relics.includes('trophy-frame')?1:0)+(G.relics.includes('night-lantern')&&kind==='elite'?1:0);
const choices=rewardPool(G.rng,nChoices,G.act);
let relic=null;
if(kind==='elite'||kind==='boss')relic=randomRelic(G);
return {pollen,choices,relic,kind,takenCard:false,takenRelic:false}
;
}
export function randomRelic(G){const owned=new Set(G.relics);
const pool=RELIC_SHELF.filter((r)=>!owned.has(r.id));
return pool.length?G.rng.pick(pool):null;
}
export function gainRelic(G,relic){if(!relic||G.relics.includes(relic.id))return;
G.relics.push(relic.id);
if(relic.id==='old-hive-heart'){G.maxHp+=12;
G.hp+=12;
}
}
export function genShop(G){const discount=(G.relics.includes('comb-compass')?0.85:1)*((G.mods||{}
).shopPriceMul||1);
const price=(base)=>Math.max(1,Math.round(base*discount));
return {cards:rewardPool(G.rng,3,G.act).map((card)=>({card,price:price(card.rarity==='rare'?145:card.rarity==='uncommon'?95:55),sold:false,}
)),relic:(()=>{const r=randomRelic(G);
return r?{relic:r,price:price(160),sold:false}
:null;
}
)(),tonics:G.rng.shuffle(TONIC_RACK).slice(0,2).map((tonic)=>({tonic,price:Math.round(45*discount*(G.relics.includes('glass-jar')?0.7:1)),sold:false,}
)),removePrice:G.relics.includes('smiling-mask')?0:price(75),removed:false,}
;
}
export const EVENTS=[{id:'wandering-drone',art:'bee',title:'The Wandering Drone',text:'A drone with one torn wing circles your veil, humming an old route-song.',choices:[{label:'Share honey (lose 5 HP)',fx:{hp:-5,pollen:55}
}
,{label:'Follow his song',fx:{card:1}
}
,{label:'Wave him off',fx:{}
}
,],}
,{id:'amber-fossil',art:'drop',title:'The Amber Fossil',text:'A bee from a thousand summers ago stares out of golden amber.',choices:[{label:'Crack it open (lose 7 HP)',fx:{hp:-7,relic:1}
}
,{label:'Sell it to a collector',fx:{pollen:70}
}
,{label:'Leave the old one sleeping',fx:{heal:6}
}
,],}
,{id:'smoke-shrine',art:'smoker',title:'Shrine of Slow Smoke',text:'Keepers before you carved this hollow and left their smokers burning low. The smoke knows your name.',choices:[{label:'Breathe deep (upgrade a card)',fx:{upgrade:1}
}
,{label:'Rest in the smoke',fx:{heal:14}
}
,{label:'Take the shrine pollen',fx:{pollen:40,hp:-4}
}
,],}
,{id:'wasp-parley',art:'queen',title:'A Wasp Parley',text:'A herald lands on the frame, unarmed, bowing too low. "The Queen offers terms, Keeper.',choices:[{label:'Accept the gift (gain a tonic)',fx:{tonic:1,pollen:25}
}
,{label:'Refuse, loudly',fx:{frenzyCard:1}
}
,{label:'Sting first (lose 6 HP, gain relic)',fx:{hp:-6,relic:1}
}
,],}
,{id:'flooded-comb',art:'jar',title:'The Flooded Comb',text:'A wild comb has burst its banks, honey pooling in the hollow. Bees paddle in it like tiny sailors.',choices:[{label:'Drink deep',fx:{heal:12}
}
,{label:'Fill every jar',fx:{pollen:65}
}
,{label:'Rescue the sailors',fx:{card:1,heal:5}
}
,],}
,{id:'moon-apiary',art:'moon',title:'The Moon Apiary',text:'By moonlight the white hives glow like lanterns. Someone has left a frame outside, its comb arranged in a perfect.',choices:[{label:'Study the spiral (upgrade a card)',fx:{upgrade:1}
}
,{label:'Harvest moon honey',fx:{heal:9,pollen:30}
}
,{label:'Sleep among the hives',fx:{heal:18}
}
,],}
,{id:'queenless-swarm',art:'bee',title:'The Queenless Swarm',text:'A homeless swarm pours over the hedge, loud with grief. They have no queen, no comb.',choices:[{label:'Lead them home (lose 4 HP, gain a card)',fx:{hp:-4,card:1}
}
,{label:'Crown a new queen (lose 6 HP, +6 max HP)',fx:{hp:-6,maxHp:6}
}
,{label:'Shake them off and run',fx:{}
}
,],}
,{id:'royal-jelly-vat',art:'jar',title:'The Royal Jelly Vat',text:'Behind a wax-sealed door: a vat of royal jelly, still warm, meant for a queen who never hatched.',choices:[{label:'Drink deep (+7 max HP)',fx:{maxHp:7}
}
,{label:'Bottle it for market',fx:{pollen:60}
}
,{label:'Anoint your frames (lose 5 HP, upgrade a card)',fx:{hp:-5,upgrade:1}
}
,],}
,{id:'hornet-toll',art:'queen',title:'The Hornet Toll',text:'Hornets have strung a toll-line of silk across the hollow path. Their captain taps a ledger.',choices:[{label:'Fight through (lose 8 HP, gain a relic)',fx:{hp:-8,relic:1}
}
,{label:'Parley in their tongue (lose 4 HP, gain a card)',fx:{hp:-4,card:1}
}
,{label:'Backtrack through the brambles',fx:{heal:5}
}
,],}
,{id:'propolis-witch',art:'smoker',title:'The Propolis Witch',text:'An old keeper stirs a black pot that smells of resin and rain.',choices:[{label:'Unmake a habit (lose 3 HP, remove a card)',fx:{hp:-3,removeCard:1}
}
,{label:'Learn her patience (upgrade a card)',fx:{upgrade:1}
}
,{label:'Buy a tonic from the pot (lose 5 HP)',fx:{hp:-5,tonic:1}
}
,],}
,{id:'the-drought',art:'drop',title:'The Drought',text:'The flowerbeds have cracked open like dry comb. A line of foragers waits at one last dewdrop.',choices:[{label:'Share your water (lose 6 HP, +5 max HP)',fx:{hp:-6,maxHp:5}
}
,{label:'Take the last drops (lose 3 HP)',fx:{hp:-3,pollen:55}
}
,{label:'Rest in the thin shade',fx:{heal:8}
}
,],}
,{id:'badger-pantry',art:'jar',title:"The Badger's Pantry",text:'You find where the Bramble Badger hoards his plunder: jars stacked to the roots.',choices:[{label:'Raid the whole pantry (lose 9 HP)',fx:{hp:-9,pollen:80}
}
,{label:'Sneak one jar',fx:{pollen:35}
}
,{label:'Leave bait and slip away',fx:{heal:6}
}
,],}
,{id:'wax-moths',art:'moon',title:'The Wax Moths',text:'By lantern-light you see them: wax moths in the stored frames, eating the comb from inside.',choices:[{label:'Burn the infested frame (lose 4 HP, remove a card)',fx:{hp:-4,removeCard:1}
}
,{label:'Salvage what wax remains (gain a card)',fx:{pollen:50,card:1}
}
,{label:'Smoke them out (lose 6 HP, upgrade a card)',fx:{hp:-6,upgrade:1}
}
,],}
,{id:'waggle-oracle',art:'bee',title:'The Waggle Oracle',text:'A scout dances on the landing board — figure-eights that point somewhere no flower grows.',choices:[{label:'Follow the dance (choose 1 of 3 cards)',fx:{cardChoice:1}
}
,{label:'Dance back, badly',fx:{heal:10,pollen:20}
}
,{label:'Pretend you saw nothing',fx:{}
}
,],}
,{id:'fermented-barrel',art:'jar',title:'The Fermented Barrel',text:'A forgotten barrel has turned to mead in the sun. The bees orbiting it fly in joyful.',choices:[{label:'Drink with them (gain a card)',fx:{heal:16,card:1}
}
,{label:'Sell it to the market',fx:{pollen:65}
}
,{label:'Distil a tonic (lose 4 HP)',fx:{hp:-4,tonic:1}
}
,],}
,{id:'wasp-duelist',art:'queen',title:'The Wasp Duelist',text:'A wasp in a duelling sash lands before you and bows with theatrical precision. "One pass, Keeper.',choices:[{label:'Duel her (lose 7 HP, gain Frenzy Dive+)',fx:{hp:-7,frenzyCard:1}
}
,{label:'Trade court secrets (lose 5 HP, choose 1 of 3 cards)',fx:{hp:-5,cardChoice:1}
}
,{label:'Yield the comb and bow out',fx:{heal:8}
}
,],}
,{id:'first-frost',art:'moon',title:'The First Frost',text:'Frost feathers the hive roofs overnight. Inside, the cluster hums low and tight.',choices:[{label:'Cluster with them for warmth',fx:{heal:14}
}
,{label:'Break the cluster for honey (lose 6 HP)',fx:{hp:-6,pollen:70}
}
,{label:'Insulate the hive (lose 4 HP, +6 max HP)',fx:{hp:-4,maxHp:6}
}
,],}
,{id:'drowned-queen',art:'drop',title:'The Drowned Queen',text:'At the bottom of the garden pond stands a stone queen, crowned in algae, one hand raised.',choices:[{label:'Dive for the glint (lose 10 HP, gain a relic)',fx:{hp:-10,relic:1}
}
,{label:'Offer honey at the shore (lose 5 HP, upgrade a card)',fx:{hp:-5,upgrade:1}
}
,{label:'Pray and move on',fx:{heal:12}
}
,],}
,{id:'queens-funeral',art:'queen',title:"The Old Queen's Funeral",text:'The court buries its old queen in wax and petals, and every wasp present is watching you.',choices:[{label:'Mourn with them',fx:{heal:10}
}
,{label:'Steal the crown jewel (lose 6 HP, gain a relic)',fx:{hp:-6,relic:1}
}
,{label:'Sing the dirge (lose 3 HP, choose 1 of 3 cards)',fx:{hp:-3,cardChoice:1}
}
]}
,{id:'sunflower-field',art:'bee',title:'The Sunflower Field',text:'A thousand sunflowers turn their faces to you, heavy with pollen and bees.',choices:[{label:'Forage hard (gain a card)',fx:{pollen:45,card:1}
}
,{label:'Nap in the shade',fx:{heal:12}
}
,{label:'Gather seed (lose 5 HP, +5 max HP)',fx:{hp:-5,maxHp:5}
}
]}
,{id:'pine-resin',art:'smoker',title:'Pine Resin',text:'A split pine weeps resin that burns slow, sweet, and strangely calming.',choices:[{label:'Burn it in your smoker (lose 4 HP, upgrade a card)',fx:{hp:-4,upgrade:1}
}
,{label:'Sell the resin',fx:{pollen:50}
}
,{label:'Breathe the sweet smoke',fx:{heal:12}
}
]}
,{id:'wasp-paper-nest',art:'queen',title:'The Paper Nest',text:'A wasp nest hangs like a grey lantern, humming with wings and stored spite.',choices:[{label:'Raid it (lose 9 HP)',fx:{hp:-9,pollen:75}
}
,{label:'Trade for nest-paper',fx:{card:1}
}
,{label:'Burn it (lose 5 HP, gain Frenzy Dive+)',fx:{hp:-5,frenzyCard:1}
}
]}
,{id:'honey-thief-mouse',art:'jar',title:'The Honey-Thief Mouse',text:'A mouse with honey on its whiskers freezes beside your open jar, guilty and adorable.',choices:[{label:'Chase it (lose 4 HP)',fx:{hp:-4,pollen:60}
}
,{label:'Befriend it (gain a card)',fx:{heal:8,card:1}
}
,{label:'Set a humane trap (lose 3 HP, gain a tonic)',fx:{hp:-3,tonic:1}
}
]}
,{id:'eclipse-apiary',art:'moon',title:'The Eclipse Apiary',text:'The sun goes dark at noon and every bee in the garden flies home at once, confused and gentle.',choices:[{label:'Study the dark (upgrade a card)',fx:{upgrade:1}
}
,{label:'Harvest dark honey (lose 5 HP)',fx:{hp:-5,pollen:55}
}
,{label:'Sleep through it',fx:{heal:15}
}
]}
,{id:'propolis-bridge',art:'drop',title:'The Propolis Bridge',text:'Bees have glued a bridge of propolis across the stream, and it sings under your weight.',choices:[{label:'Cross carefully (choose 1 of 3 cards)',fx:{cardChoice:1}
}
,{label:'Harvest propolis (lose 4 HP)',fx:{hp:-4,pollen:48}
}
,{label:'Mend the bridge (lose 4 HP, +5 max HP)',fx:{hp:-4,maxHp:5}
}
]}
,{id:'drone-races',art:'bee',title:'The Drone Races',text:'Drones race loops around the hive for glory, and the crowd is taking bets in pollen.',choices:[{label:'Race them yourself (lose 5 HP)',fx:{hp:-5,pollen:70}
}
,{label:'Cheer from the fence',fx:{heal:7,pollen:15}
}
,{label:'Learn their route (lose 3 HP, remove a card)',fx:{hp:-3,removeCard:1}
}
]}
,];
export function applyEventChoice(G,event,index){const fx=event.choices[index].fx;
const gains=[];
if(fx.hp){G.hp=clamp(G.hp+fx.hp,1,G.maxHp);
gains.push(`${fx.hp} HP`);
}
if(fx.heal){G.hp=clamp(G.hp+fx.heal,0,G.maxHp);
gains.push(`+${fx.heal} HP`);
}
if(fx.pollen){const amt=fx.pollen+(fx.pollen>0&&G.relics.includes('pilgrim-satchel')?20:0);
G.pollen+=amt;
gains.push(`+${amt} Pollen`);
}
if(fx.maxHp){G.maxHp+=fx.maxHp;
G.hp+=fx.maxHp;
gains.push(`+${fx.maxHp} max HP`);
}
if(fx.card){const c=rewardPool(G.rng,1,G.act)[0];
G.deck.push(c);
gains.push(`card: ${c.name}`);
}
if(fx.frenzyCard){G.deck.push(makeCard('frenzy-dive',true));
gains.push('card: Frenzy Dive+');
}
if(fx.relic){const r=randomRelic(G);
if(r){gainRelic(G,r);
gains.push(`relic: ${r.name}`);
}
}
if(fx.tonic){const t=G.rng.pick(TONIC_RACK);
if(G.tonics.length<tonicSlots(G))G.tonics.push(t);
gains.push(`tonic: ${t.name}`);
}
if(fx.upgrade)gains.push('choose a card to upgrade');
if(fx.removeCard)gains.push('choose a card to remove');
const cardChoices=fx.cardChoice?rewardPool(G.rng,3,G.act):null;
if(cardChoices)gains.push('choose a card');
return {text:gains.length?`You gain ${gains.join(', ')}.`:'You walk on, comb intact.',needsUpgrade:!!fx.upgrade,needsRemove:!!fx.removeCard,cardChoices}
;
}
export function tonicSlots(G){return G.relics.includes('nectar-flask')?3:2;
}
export const ASCENSIONS=[{tier:0,name:'The Garden Path',desc:'The vault as the first keeper found it.',mods:{}
}
,{tier:1,name:'Sharper Stings',desc:'Every foe hits 8% harder.',mods:{foeDmgMul:1.08}
}
,{tier:2,name:'Thicker Hides',desc:'Foes have 10% more health.',mods:{foeHpMul:1.10}
}
,{tier:3,name:'Hungry Markets',desc:'The Pollen Market charges 12% more.',mods:{shopPriceMul:1.12}
}
,{tier:4,name:'Restless Elites',desc:'Elites stalk the map more often.',mods:{eliteRateAdd:0.04}
}
,{tier:5,name:'Thin Smoke',desc:'Apiary rests heal 20% less.',mods:{restHealMul:0.80}
}
,{tier:6,name:'The Lean Keeper',desc:'Begin each run with 6 less max HP.',mods:{startHpDelta:-6}
}
,{tier:7,name:'The Royal Guard',desc:'Bosses have 15% more health; foes 5% more.',mods:{bossHpMul:1.15,foeHpMul:1.05}
}
,{tier:8,name:'Pollen Drought',desc:'Pollen rewards shrink 15%; prices rise again.',mods:{pollenMul:0.85,shopPriceMul:1.08}
}
,{tier:9,name:"The Queen's Court",desc:'Her whole court, armed: harder, tougher, everywhere.',mods:{foeDmgMul:1.10,foeHpMul:1.08,eliteRateAdd:0.03,bossHpMul:1.10}
}
,{tier:10,name:'The Sealed Vault',desc:'Less keeper, dearer market: 4 less max HP, prices +10%.',mods:{startHpDelta:-4,shopPriceMul:1.10}
}
,{tier:11,name:'Court of a Thousand Stings',desc:'Everything, harder: foes, bosses, elites, drought.',mods:{foeHpMul:1.07,foeDmgMul:1.07,bossHpMul:1.12,eliteRateAdd:0.02,pollenMul:0.90}
}
,];
export function ascensionMods(tier){const out={foeHpMul:1,foeDmgMul:1,eliteRateAdd:0,shopPriceMul:1,restHealMul:1,startHpDelta:0,bossHpMul:1,pollenMul:1,}
;
const top=clamp(Math.floor(tier)||0,0,ASCENSIONS.length-1);
for(let t=0;
t<=top;
t++){for(const[key,value]of Object.entries(ASCENSIONS[t].mods)){out[key]=key.endsWith('Mul')?out[key]*value:out[key]+value;
}
}
for(const key of Object.keys(out))out[key]=Math.round(out[key]*1000)/1000;
return out;
}
export const FUSIONS=[{id:'amber-slam',a:'honey-slap',b:'sticky-trap',name:'Amber Slam',cost:1,type:'attack',art:'drop',honey:1,fx:{dmg:9,sting:4}
}
,{id:'venom-strike',a:'sting-strike',b:'venom-dart',name:'Venom Strike',cost:1,type:'attack',art:'sting',fx:{dmg:8,sting:5}
}
,{id:'amber-bastion',a:'wax-guard',b:'amber-armor',name:'Amber Bastion',cost:2,type:'skill',art:'drop',honey:1,fx:{block:16,guarded:3}
}
,{id:'deep-smoke',a:'smoker-puff',b:'calming-smoke',name:'Deep Smoke',cost:1,type:'skill',art:'smoker',fx:{smoke:3,drowsy:3,block:4}
}
,{id:'perfect-golden-comb',a:'golden-comb',b:'perfect-comb',name:'Perfect Golden Comb',cost:2,type:'skill',art:'comb',honey:1,fx:{comb:6,block:6}
}
,{id:'thousand-stings',a:'drone-rush',b:'hundred-stings',name:'Thousand Stings',cost:3,type:'attack',art:'swarm',fx:{dmg:2,hits:8}
}
,{id:'royal-draught',a:'honey-sip',b:'royal-jelly',name:'Royal Draught',cost:2,type:'skill',art:'jar',honey:1,fx:{heal:12,draw:1,exhaust:1}
}
,{id:'golden-rush',a:'sugar-rush',b:'second-wind',name:'Golden Rush',cost:0,type:'skill',art:'drop',honey:1,fx:{energy:2,draw:1,exhaust:1}
}
,{id:'sleep-pollen',a:'pollen-burst',b:'drowsy-draught',name:'Sleep Pollen',cost:2,type:'attack',art:'flower',fx:{dmg:6,drowsy:4,sting:3}
}
,{id:'hive-phalanx',a:'guard-bee',b:'brace-the-hive',name:'Hive Phalanx',cost:2,type:'attack',art:'bee',fx:{dmg:6,block:12,guarded:2}
}
,{id:'amber-tomb',a:'amber-lance',b:'amber-prison',name:'Amber Tomb',cost:2,type:'attack',art:'drop',honey:1,fx:{dmg:14,drowsy:2,smoke:2}
}
,{id:'queens-frenzy',a:'frenzy-dive',b:'pheromone-call',name:"Queen's Frenzy",cost:2,type:'attack',art:'queen',fx:{dmg:10,frenzy:3}
}
,{id:'vault-wall',a:'wax-wall',b:'vault-sealed',name:'Vault Wall',cost:3,type:'skill',art:'hive',fx:{block:30,guarded:4}
}
,{id:'royal-gambit',a:'royal-sting',b:'queen-s-gambit',name:'Royal Gambit',cost:2,type:'attack',art:'crown',fx:{dmg:22,sting:4,selfDmg:3}
}
,{id:'great-honey-flood',a:'honey-flood',b:'honey-tsunami',name:'Great Honey Flood',cost:3,type:'attack',art:'jar',honey:1,fx:{dmg:22,aoe:1,drowsy:2}
}
,{id:'swarm-insight',a:'deep-breath',b:'hive-mind',name:'Swarm Insight',cost:1,type:'skill',art:'bee',fx:{draw:5,exhaust:1}
}
,];
export function availableFusions(G){const ids=G.deck.map((c)=>c.id);
return FUSIONS.filter((f)=>ids.includes(f.a)&&ids.includes(f.b));
}
export function applyFusion(G,fusion){for(const parent of [fusion.a,fusion.b]){const i=G.deck.findIndex((c)=>c.id===parent);
if(i>=0)G.deck.splice(i,1);
}
const card={id:fusion.id,name:fusion.name,cost:fusion.cost,type:fusion.type,rarity:'rare',art:fusion.art,honey:fusion.honey||0,exhaust:fusion.fx.exhaust?1:0,fx:{...fusion.fx}
,upgraded:false,uid:Math.random().toString(36).slice(2,9)}
;
G.deck.push(card);
return card;
}
export function runSummary(G){const s=G.stats;
return [['Acts cleared',`${G.act - (G.screen === 'victory' ? 0 : 1)} / 3`],['Floors climbed',String(s.floorsCleared)],['Foes defeated',String(s.kills)],['Cards played',String(s.cardsPlayed)],['HONEY RUSHes',String(s.rushes)],['Deck size',String(G.deck.length)],['Relics held',String(G.relics.length)],['Pollen gathered',String(s.pollenTotal)],];
}
export{BOSS_TABLE}
;
