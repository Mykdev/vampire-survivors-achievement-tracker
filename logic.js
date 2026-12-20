'use strict';
function makePlanner(db){
const {gear:G,chars:C,recipes:R,stages:S,goals}=db;
const clean=s=>(s||'').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');
const keys=Object.keys,unique=a=>[...new Set(a.filter(Boolean))];
const goalMap=new Map(goals.map(g=>[g.id,g])), byResult=Object.fromEntries(R.map(r=>[r.out,r]));
const from=n=>R.filter(r=>r.w.includes(n));
const asName=(dict,n)=>keys(dict).find(k=>clean(k)===clean(n));
const owners=n=>keys(C).filter(c=>C[c].start.includes(n));
function roots(n,seen=[]){
 if(!byResult[n]||seen.includes(n))return [n];
 return unique(byResult[n].w.flatMap(b=>roots(b,seen.concat(n))));
}

// The catalogue describes rewards and references separately. Only rewards grant access.
// A prerequisite is a clause: acquire at least 'count' of its alternative node IDs.
const grants=new Map();
const reward=(type,name)=>grants.get(type+clean(name));
// The update postdates the linked achievement index. Keep its rewards in
// the same graph, including passive drops and the three Darkasso cards.
if(!G.Amimic)G.Amimic={name:'Amimic',type:'passive',max:1,dlc:'',special:true};
for(const [id,kind,name] of [
 [4890,'arcanas','Jaws of a Golden Sky'],[4891,'relics','Antipyretic'],
 [4892,'passive-items','Amimic'],[4895,'arcanas','Colorful Wall'],
 [5376,'relics','MP Shout'],[5377,'arcanas','Everything to Lose']
])goalMap.get(id).gives=[[kind,name]];
for(const g of goals)for(const [k,n] of g.gives)grants.set(k+clean(n),g.id);
const charGate=c=>reward('characters',c);
const stageGate=s=>reward('stages',s)||(S[s]?.dlc?280:undefined);
const source=n=>reward('weapons',n)||reward('passive-items',n)||reward('arcanas',n);
const first=['Antonio Belpaese','Imelda Belpaese','Pasqualina Belpaese','Gennaro Belpaese'];
const castle='Ode to Castlevania',emerald='Emerald Diorama',moon='Mt. Moonspell',manor='Red Moon Manor';
const stageNames=keys(S).sort((a,b)=>b.length-a.length);
const gearNames=keys(G).sort((a,b)=>b.length-a.length);
function inText(names,s){return names.find(n=>(' '+s.toLowerCase().replace(/[.!,]$/,'')+' ').includes(' '+n.toLowerCase()+' '))}
// Locations implicit in the English descriptions, indexed by achievement, never by suggested run.
const places={};
function at(stage,...ids){for(const id of ids)places[id]=stage}
at('Mad Forest',4879,1540);at('Inlaid Library',282,1048,1565,527);
at('Dairy Plant',532,1049,776,2585);at('Gallo Tower',774,778,783,787,1298);
at('Cappella Magna',1043,1050,1051);at('Green Acres',799,2591);
at('Moongolow',1027,1031,4376,4865,5377);at('The Bone Zone',1280);
at('Boss Rash',1801,4884);at('Eudaimonia M.',1294,1295,1296);
at('Bat Country',1541,1542);at('Astral Stair',1566,1567,1792);at('Tiny Bridge',1795);
at('Laborratory',1813,1814);at('Room 1665',1819,1820);
at('The Lycaeum',4876,4878,4885);at('Biggus Discus',4889,4891,4892,5376);
at(moon,1299,1311,1536,1538,1793,3097);at(manor,3099,3334,3338,3339,3340,3341,3344,3345);
at('Lake Foscari',1544,1553,1561,1563,1794);at('Abyss Foscari',1554,1555,1562,1564);
at('Polus Replica',3072,3088,3090,3091);at('Neo Galuga',3346,3586,3589,3592,3595,3598,3599);
at('Hectic Highway',3355);
at(castle,3601,3602,3603,3604,3606,3607,3611,3612,3613,3615,3845,3846,3852,3853,3854,3855,3856,3857,4126,4127,4352,4353,4373,4374,4375);
at(emerald,4377,4620,4629,4630,4631,4632,4633,4634,4635,4638,4639);
const people={
 1286:['Iguana Gallo Valletto','Divano Thelma'],1553:['Keitha Muort'],1554:['Maruto Cuts'],1555:['Eleanor Uziron'],1564:['Eleanor Uziron'],
 2566:['Iguana Gallo Valletto','Divano Thelma','Ghost Lino','Megalo Menya Moonspell'],
 2590:["Zi'Appunta Belpaese"],2591:['Megalo Menya Moonspell'],3098:['Miang Moonspell'],3333:['Sargon'],3335:['Nameless Fool'],3343:["Baal'Thasar"],
 3843:['Shanoa','Juste Belmont'],4127:['Richter Belmont'],4632:['Bonnie Blair','Formina Franklyn'],
 4636:['Diva No. 5'],4637:['Diva No. 5'],4882:['Big Troubler'],4883:['Para Kooleo'],4890:['Amberborne'],4895:['Cannone Ladonna']
};
const gearOverride={
 282:['Stone Mask'],1037:["Torrona's Box"],1536:['Night Sword'],1553:['Millionaire'],1554:['Legionnaire'],1555:['SpellStrom'],1564:['SpellStrom'],
 2564:['Parm Aegis'],2580:["Karoma's Mana"],3097:['Pearl magatama'],3098:['Pearl magatama','Argent Flow'],
 3333:['Velvet Dodecahedron','FireStall'],3334:['Descent Into Misery'],3340:['108 Bocce'],3343:['Velvet Dodecahedron','Damnation'],
 4636:['Twin Dragon'],4637:['Super Missile'],4881:['Penshin Fatcha'],4882:['Game Killer'],4883:['Penshin Fatcha'],4894:['Carnagon Heart']
};
const gates={
 1032:[1031],1033:[1031],1050:[1031],1051:[1031],1292:[1032,1033],1293:[532,774,778,799,1027,1031,1048,1049,1050,1280],
 1294:[1293],1295:[1293],1296:[1294,1295],1555:[1554],1564:[1554],1820:[1818],2567:[2566],
 772:[540],777:[772],798:[777],1030:[798],1046:[1030],
 1282:[1292],4636:[4615],4890:[1819],4895:[1819],5377:[1294,1819],
 3602:[3852],3607:[3853],3615:[3854],3845:[4127],3846:[4127],3856:[4127],3857:[4127],
 3847:[3601],3848:[280],3850:[280],3851:[280],
 4126:[4127],4127:[3855],4352:[4127],4372:[3847,3848,3849,3850,3851],
 4882:[778,1051,4878],4884:[1567,1806]
};
const normal=[278,279,531,773,1042],hyper={537:1,517:2,788:3,1025:4,1052:5};
const choice={4636:'Twin Dragon',4637:'Super Missile'};
const techs={
 "Fleuret": "Crystalline Carve",
 "Dress Sword": "Shocking Rush",
 "Espada Ropera": "Mega Thrust",
 "Town Sword": "Swallow Slice",
 "Lordstar": "Airwave",
 "Dayblade": "Life Sprinkler",
 "Splashers": "Dual Whirlwind",
 "Pursuant Blades": "Dual Torrent",
 "Flamberge": "Bull Crush",
 "Zweihander": "Absetzen",
 "Galatyn": "Vandalize",
 "Punch": "Raksha",
 "Pressure Point": "Shenlong Firefist",
 "Gilded Hand": "Guanyin",
 "Kick": "Thunder Kick",
 "Triangle Kick": "Triple Dragon",
 "Saber Machine Gun": "Shockwave",
 "Hecaton Machine Gun": "Bombarding Fire",
 "Divergence": "Sunlight Shower",
 "Super Missile": "Ballistic Missiles",
 "Hydra Cannon": "Artificial Hailstorm",
 "Hyperion Bazooka": "Cosmic Rave",
 "Eagle Gun": "Falconfire",
 "Pendragon": "Bounding Shot",
 "Khukuri": "Moonfall Slash",
 "Jetstream": "Kaleidoscope",
 "Twin Dragon": "Gravedigger",
 "Gekkabijin": "Scattered Petals",
 "Bullova": "Hell's Fury",
 "Falconwind": "Reverse Delta",
 "Sanguine Star": "Blood Rage",
 "Blood Chalice": "Scarlet Harbinger",
 "Glaive": "Divine Lancer",
 "Feather Spear": "Stardust",
 "Lohengrin": "Triumvirate"
};
const collection=new Set([540,772,777,798,1030,1046,1282,1292,1293,1818,4372,...keys(hyper).map(Number)]);
const totals=new Set([269,270,275,276,518,520,527,776,787,1043,1311,1561,1562,1796,1802,1807,1809,1814,2563,2578,2588,3088,3335,3338,3586,3589,3592,3602,3607,3615,4877,4886,4893,4895]);
const standalone=new Set([1294,1295,1296,2566,2591,3085,3335,4882,4884,5377]);
const banishes=new Set([1297,1543,1815,2569]);
const survival31=new Set([797,1029,1035,1045]);
const pairedRelic={783:778,1820:1819};
const sanctuary='XX - Silent Old Sanctuary';
const fishForms=['Tonno Subito','Tonnado',"Tonn'omoto","Tonn'oddeeo",'Tonne','Unsurpassed'];
// Floors and gifts are alternate acquisition paths. They never enter the level-up pool.
const floor={
 'Stone Mask':'Inlaid Library','Night Sword':moon,'Pearl magatama':moon,'Descent Into Misery':manor,
 'Glass Fandango':'Whiteout',Phas3r:'Space 54','Santa Javelin':'Laborratory','Parm Aegis':'The Coop',
 "Karoma's Mana":'Westwoods','Magi-Stone':'Westwoods','Lifesign Scan':'Polus Replica',
 'Mart-Hello':'Biggus Discus','Penshin Fatcha':'The Lycaeum','Rock Riot':castle,'Gale Force':castle,
 'Ice Fang':castle,'Raging Fire':castle,Fulgur:castle,Shuriken:castle,Discus:castle,'Curved Knife':castle,
 'Keremet Bubbles':castle,Refectio:castle,Hex:castle,
 'Emerald Rapture':emerald,Glaive:emerald,Flamberge:emerald,Bullova:emerald,Khukuri:emerald
};
const lateCastle=new Set(['Keremet Bubbles','Refectio','Hex']);
const floorGate=n=>lateCastle.has(n)?4127:stageGate(floor[n]);
const gifts={
 'Eleanor Uziron':['SpellStream','SpellStrike'],Spiritoso:['LunarSight','LunarBight'],Gekkojin:['LunarSight','LunarBight'],
 Sargon:['FireBall','FireWall'],Cornell:['Sinestro Custos','Centralis Custos'],Barlowe:['Dominus Hatred','Dominus Agony']
};
const skins={'Tsunanori Mido':['Splashers'],'Bonnie Blair':['Kick'],'Formina Franklyn':['Eagle Gun'],'Diva No. 5':['Twin Dragon'],Siugnas:['Sanguine Star']};
const skinGate={Splashers:4379,Kick:4383,'Eagle Gun':4611,'Twin Dragon':4615,'Sanguine Star':4622};
const startGate=(c,n)=>skins[c]?.includes(n)?skinGate[n]:charGate(c);
const starts=(c,done=()=>true)=>[C[c].start,...(skins[c]||[]).filter(n=>done(skinGate[n])).map(n=>[n])];
const roster=keys(C).filter(c=>first.includes(c)||charGate(c));
const providers={};
for(const c of roster)for(const n of unique([...starts(c).flat(),...(gifts[c]||[])]))(providers[n]??=[]).push(c);
const acquisition=n=>providers[n]||[];
const specialFloor=new Set(['Silver Ring','Gold Ring','Metaglio Left','Metaglio Right']);
function chain(n,seen=[]){const r=byResult[n];return r&&!seen.includes(n)?[...r.w.flatMap(a=>chain(a,[...seen,n])),r]:[]}
function requirements(targets,lv=1,b=null){
 const need={},outputs=new Set(),kept=n=>b&&(b.items[n]||b.history.includes(n));
 function visit(n,level,path=[]){
  if(!G[n]||path.includes(n))return;
  if(b?.history.includes(n)||b?.items[n]>=level)return;
  const r=byResult[n];
  if(!r||kept(n)){need[n]=Math.max(need[n]||0,level);return}
  outputs.add(n);
  for(const w of r.w)visit(w,G[w].max,[...path,n]);
  for(const [p,max] of Object.entries(r.p))visit(p,max?G[p].max:1,[...path,n]);
 }
 for(const n of targets)visit(n,lv);
 return {need,outputs:[...outputs]}
}
function makeNode(g,line){
 const id=g.id,refs=k=>g.refs.filter(t=>t[0]===k).map(t=>t[1]);
 g.adv=/\badventure\b/i.test(g.desc);
 g.stage=g.adv?null:places[id]||asName(S,refs('stages')[0])||inText(stageNames,g.desc)||null;
 const who=g.needs.filter(([k])=>k==='characters'&&(/\bwith\b/i.test(g.desc)||g.adv)).map(t=>t[1]);
 g.people=people[id]||unique([...refs('characters'),...who].map(n=>asName(C,n)));
 let req=[...refs('weapons'),...refs('passive-items'),...refs('arcanas')].map(n=>G[n]?n:asName(G,n)).filter(Boolean);
 const level=/^Get .*? to level (\d+)/i.exec(g.desc);
 if(level)req=req.slice(0,1);
 if(id>=4106&&id<=4113)req=[g.gives[0][1]];
 if(!req.length&&!g.adv&&/evolve |unite |get |hold |obtain |damage with/i.test(g.desc)){
  const base=inText(gearNames,g.desc);
  if(base)req.push(/^evolve/i.test(g.desc)&&from(base).length?from(base)[0].out:base);
 }
 g.targets=line?[line]:db.families[id]?[]:unique(gearOverride[id]||req);g.lv=level?+level[1]:1;
 g.roots=unique(g.targets.flatMap(n=>roots(n)));
 g.starters=unique(g.roots.flatMap(acquisition));
 g.mode={};
 if(/\binverse\b/i.test(g.desc)||id===5377)g.mode.Inverse=true;
 if(id===4638)g.mode.Inverse=false;
 if(id===4884)Object.assign(g.mode,{'Random Level Ups':true,'Random Events':true,Endless:false});
 if(id===4882)g.mode.Arcanas=true;
 if([2591,2566,3843].includes(id))g.mode.Endless=false;
 g.minutes=+(g.desc.match(/(?:survive |minute )(\d+)/i)?.[1]||0);
 g.kind=g.adv?'Adventure':collection.has(id)?'Milestone':totals.has(id)||id===5377||id>=4106&&id<=4113?'Counter':db.families[id]||[3840,3842,3843,4357].includes(id)?'Checklist':'Run';
 g.axis=standalone.has(id)?'Special':g.people.length?'Character':g.stage?'Map':g.targets.length?'Weapons':'Special';
 g.isolated=standalone.has(id);
 g.requires=requirements(g.targets,g.lv);g.clauses=[];g.children=[];
 function add(ids,count=1,label='Unlock'){
  const choices=unique(ids).filter(i=>i!==id);
  if(choices.length&&!g.clauses.some(x=>x.ids.join()===choices.join()&&x.count===count))g.clauses.push({ids:choices,count,label});
 }
 if(hyper[id])add(normal,hyper[id],'Hyper stages');
 if(banishes.has(id))add([772,1282],1,'Banish power-up or Queen Sigma');
 if(survival31.has(id))add([1295,273],1,'Endless or Clock Lancet survival route');
 if(g.stage)add([stageGate(g.stage)],1,g.stage);
 if(g.people.length&&!g.people.some(c=>!charGate(c))){
  if(id===3843)for(const c of g.people)add([charGate(c)],1,c);
  else add(g.people.map(charGate),1,g.people.join(' or '));
 }
 if(g.mode.Inverse)add([1294],1,'Inverse');
 for(const i of gates[id]||[])add([i]);
 for(const [k,n] of [...g.needs,...g.refs.filter(([t])=>t==='relics')]){
  if(k==='characters'||k==='weapons'||k==='passive-items')continue;
  if(k==='stages'&&floor[g.roots[0]]===n&&!g.stage)continue;
  const gate=reward(k,n);
  // A single relic pickup also awards its first card on that same run.
  if(gate!==pairedRelic[id])add([gate],1,n);
 }
 if(id===3840||id===4357)for(const n of g.roots)add([source(n)],1,n);
 // A six-evolution plan needs six distinct recipes. Use their passive unlocks
 // as alternatives and let the inventory solver check the full combinations.
 if(id===1036){
  const passives=unique(R.filter(r=>r.w.length===1&&!byResult[r.w[0]]&&G[r.w[0]].base&&keys(r.p).length===1).map(r=>source(keys(r.p)[0])));
  add(passives,6,'Six basic evolution ingredients');
 }
 if(id===1292)for(const x of goals)if(x.group===0&&x.id<=1291&&/^(Evolve|Unite)/.test(x.desc))add([x.id]);
 g.access=[];
 for(const n of id===3840||id===4357?[]:keys(g.requires.need)){
  const pool=source(n),s=floor[n],cs=acquisition(n);
  if(!pool&&!s&&!specialFloor.has(n))continue;
  const options=[];
  if(pool&&pool!==id)options.push({id:pool,pool:true});
  if(s&&(!g.stage||s===g.stage))options.push({id:floorGate(n),stage:s});
  for(const c of cs)if(!g.people.length||g.people.includes(c))options.push({id:startGate(c,n),char:c});
  if(specialFloor.has(n))options.push({id:1031});
  const valid=options.filter(o=>o.id!==id);
  g.access.push({name:n,options:valid});
  if(!valid.some(o=>!o.id))add(valid.map(o=>o.id),1,n);
 }
 // Two different floor pickups or two owners cannot occupy one run. At least
 // one of those ingredients must instead be in the pool or have a compatible source.
 for(let i=0;i<g.access.length;i++)for(const right of g.access.slice(i+1)){
  const left=g.access[i];
  for(const key of ['stage','char']){
   const choices=left.options.filter(x=>x[key]).map(x=>x[key]);
   if(!choices.length||!right.options.some(x=>x[key])||right.options.some(x=>choices.includes(x[key])))continue;
   const others=[...left.options,...right.options].filter(x=>!x[key]);
   if(!others.some(x=>!x.id))add(others.map(x=>x.id),1,left.name+' + '+right.name);
  }
 }
 // Eliminate redundant acquisition alternatives when a mandatory gate already supplies them.
 g.clauses=g.clauses.filter(x=>x.ids.length===1||!g.clauses.some(y=>x!==y&&x.count===1&&y.ids.length===1&&x.ids.includes(y.ids[0])));
 g.prereq=unique(g.clauses.flatMap(x=>x.ids));
}
for(const g of goals)makeNode(g);
// Missing family lines can be gated by a character, a stage item or a
// separate Steam evolution. Reuse the recipe graph for unlisted lines.
const lineNodes=new Map();
for(const [id,names] of Object.entries(db.families)){
 const family=goalMap.get(+id);
 for(const n of names){
  let node=goals.find(g=>g.targets.length===1&&g.targets[0]===n&&/^evolve |^fully evolve /i.test(g.desc));
  if(!node){
   node={id:-1,desc:'',refs:[],needs:[],gives:[]};
   makeNode(node,n);
  }
  lineNodes.set(n,node);
  family.prereq=unique([...family.prereq,...(node.id>0?[node.id]:node.prereq)]);
 }
}
for(const g of goals)for(const id of g.prereq)goalMap.get(id).children.push(g.id);
function missing(g,done,lines=[]){
 if(g.id===1036&&new Set(simpleEvolutions.filter(({r})=>[r.w[0],...keys(r.p)].every(n=>!source(n)||done(source(n)))).map(({r})=>r.w[0])).size>=6)return [];
 if(g.id===3842){
  const parts=pendingLines(g.id,done,lines).map(n=>missing(lineNodes.get(n),done));
  return parts.some(list=>!list.length)?[]:parts.flat();
 }
 if(g.id===3843){
  const left=g.people.filter(c=>!lines.includes(partKey(c)));
  return left.some(c=>openChar(c,done))?[]:left.map(c=>({ids:[charGate(c)],count:1,label:c}));
 }
 const unmet=g.clauses.flatMap(x=>{
  const ids=x.ids.filter(i=>!done(i)),count=x.count-x.ids.length+ids.length;
  return count>0?[{...x,ids,count}]:[];
 });
 if(unmet.length||!db.families[g.id])return unmet;
 const left=pendingLines(g.id,done,lines);
 if(!left.length||left.some(n=>!missing(lineNodes.get(n),done).length))return [];
 return left.flatMap(n=>{
  const node=lineNodes.get(n);
  return node.id>0?[{ids:[node.id],count:1,label:n}]:missing(node,done);
 });
}
function prereq(g,done,lines){return unique(missing(g,done,lines).flatMap(x=>x.ids))}
function openChar(c,done){return first.includes(c)||!!charGate(c)&&done(charGate(c))}
function fresh(c='',s='',start){
 const initial=Array.isArray(start)?start:C[c]?.start||[];
 const b={char:c,stage:s,start:initial.slice(),level:1,items:{},history:[],focus:[],seals:[],settings:{Hyper:false,Hurry:false,Endless:false,Inverse:false,Arcanas:false,'Limit Break':false,'Random Level Ups':false,'Random Events':false},slots:6};
 for(const n of initial)if(G[n])b.items[n]=1;
 if(c==='Gekkojin'&&G['Pearl magatama'])b.items['Pearl magatama']=1;
 return b
}

function entries(b,type){return keys(b.items).filter(n=>G[n]?.type===type)}
function fit(b,n){
 const o=G[n];
 if(!o)return false;
 if(b.seals.includes(n))return false;
 if(b.items[n])return b.items[n]<o.max;
 return entries(b,o.type).length<({weapon:b.slots,passive:6,arcana:3}[o.type]);
}
function check(b,r){
 const req=[...r.w.map(n=>[n,G[n]?.max||1]),...Object.entries(r.p).map(([n,m])=>[n,m?G[n]?.max||1:1])];
 let lack=req.filter(([n,l])=>(b.items[n]||0)<l);
 let note='';
 if(r.out==='Alucard Shield'&&(entries(b,'weapon').filter(n=>G[n].evo&&n!=='Alucard Swords').length<5||entries(b,'passive').filter(n=>b.items[n]===G[n].max).length<6))note=r.note;
 const sealed=b.seals.includes(r.out);
 return {req,lack,note,sealed,ready:!lack.length&&!sealed&&!note&&!!r.w.length};
}
function evolve(b,r){
 if(!check(b,r).ready)return false;
 for(const n of r.w){if(r.out!=='Sole Solution')delete b.items[n];if(!b.history.includes(n))b.history.push(n)}
 for(const n of keys(r.p))if(n==='Weapon Power-Up'||n.startsWith('Mini '))delete b.items[n];
 b.items[r.out]=1;return true
}

// Propagate shortest acquisition depth through AND, OR and N-of-M gates.
// A cycle through an alternative owner cannot make a locked weapon available.
function progress(done,lines=[]){
 const depth=new Map(),open=[],waiting=new Map(),impact=new Map();
 for(const g of goals){
  if(done(g.id)){depth.set(g.id,0);continue}
  const clauses=missing(g,done,lines);
  if(!clauses.length){depth.set(g.id,1);open.push(g)}
  else waiting.set(g.id,clauses);
  for(const x of clauses)for(const i of x.ids)impact.set(i,(impact.get(i)||0)+1/clauses.length/x.ids.length);
 }
 let changed=true;
 while(changed){
  changed=false;
  for(const [id,clauses] of waiting){
   let cost=0;
   for(const x of clauses){
    const ds=x.ids.map(i=>depth.get(i)??Infinity).sort((a,b)=>a-b);
    cost=Math.max(cost,ds[x.count-1]);
   }
   if(cost+1<(depth.get(id)??Infinity)){depth.set(id,cost+1);changed=true}
  }
 }
 function frontier(id){
  const seen=new Set(),result=new Set();
  function walk(i){
   if(seen.has(i)||!depth.get(i))return;
   seen.add(i);
   if(depth.get(i)===1){result.add(i);return}
   for(const x of waiting.get(i)){
    const ranked=x.ids.filter(k=>depth.get(k)<depth.get(i)).sort((a,b)=>depth.get(a)-depth.get(b));
    for(const k of ranked)if(depth.get(k)<=depth.get(ranked[x.count-1]))walk(k);
   }
  }
  walk(id);return result
 }
 function path(id){
  const out=[];
  while(depth.get(id)>0){
   out.unshift(id);
   const parent=waiting.get(id)?.flatMap(x=>x.ids).find(i=>depth.get(i)===depth.get(id)-1);
   if(!parent)break;
   id=parent;
  }
  return out
 }
 return {depth,open,impact,frontier,waiting,path}
}
function available(n,b,done){
 if(b.items[n])return true;
 if(!G[n]||G[n].evo||G[n].special||specialFloor.has(n)||fishForms.includes(n)||n==='Descent Into Misery')return false;
 const gate=source(n);
 if(gate&&!done(gate))return false;
 if(n==='Weapon Power-Up'&&!entries(b,'weapon').some(w=>G[w].dlc==='Operation Guns'))return false;
 if(n.startsWith('Mini ')&&!fromMini(n,b))return false;
 if(n==='Outer Saboteur'&&!entries(b,'weapon').some(w=>from(w).some(r=>n in r.p)))return false;
 return true
}
function fromMini(n,b){return entries(b,'weapon').some(w=>from(w).some(r=>n in r.p))}
function method(n,b,done){
 if(b.items[n])return 'Equipped';
 if(b.history.includes(n))return 'Used';
 if(gifts[b.char]?.includes(n))return 'Character gift';
 if(specialFloor.has(n))return done(1031)?'Map pickup':'';
 if(n==='Amimic')return b.stage==='Biggus Discus'?'Boss drop':'';
 if(fishForms.includes(n))return b.items['Penshin Fatcha']?'Fish selection':'';
 if(floor[n]&&floor[n]===b.stage&&(!floorGate(n)||done(floorGate(n)))&&(!source(n)||!done(source(n))||n==='Descent Into Misery')){
  if(b.stage===castle&&['Rock Riot','Gale Force','Ice Fang','Raging Fire','Fulgur',...lateCastle].includes(n))return 'Boss drop';
  return 'Map pickup';
 }
 if(n==='Descent Into Misery')return '';
 if(source(n)&&!done(source(n)))return '';
 if(G[n]?.type==='arcana')return 'Arcana selection';
 if(n.startsWith('Mini ')||n==='Weapon Power-Up'||n==='Outer Saboteur')return 'After weapon';
 return 'Level up'
}
const conditional=n=>n.startsWith('Mini ')||n==='Weapon Power-Up'||n==='Outer Saboteur';
const partKey=c=>'Clear · '+c;
// Only a confirmed evolution proves a line. Starting with its base or
// unlocking the owner is not evidence that the evolution was collected.
const evidence=new Map();
for(const g of goals)if(/^(?:Fully )?evolve |^unite /i.test(g.desc)){
 for(const n of g.targets)if(byResult[n]){
  if(!evidence.has(n))evidence.set(n,[]);
  evidence.get(n).push(g.id);
 }
}
function lineSource(n,done){return evidence.get(n)?.find(done)}
function lineDone(n,done,lines=[]){return lines.includes(n)||!!lineSource(n,done)}
function pendingLines(id,done,lines=[]){
 const names=db.families[id]||(id===3842?goalMap.get(id).targets:id===3843?goalMap.get(id).people.map(partKey):[]);
 return names.filter(n=>!lineDone(n,done,lines))
}
function tasks(graph,done,lines=[]){
 const result=[];
 function task(g,targets=g.targets,who=g.people,step='',partial=false){
  const spec=targets===g.targets?g.requires:requirements(targets,g.lv);
  const need=keys(spec.need),slots=need.map(n=>G[n].type);
  const score=(g.kind==='Run'&&!partial)||g.kind==='Checklist'&&!partial;
  result.push({g,who,targets,spec,need,slots,step,score,weight:graph.impact.get(g.id)||0});
  return result.at(-1)
 }
 for(const g of graph.open){
  if(g.adv||g.kind==='Milestone')continue;
  if(g.id===3843){
   const left=g.people.filter(c=>!lines.includes(partKey(c)));
   for(const c of left)task(g,[],[c],partKey(c),left.length>1);
  }else if(db.families[g.id]){
   const left=pendingLines(g.id,done,lines);
   for(const n of left)if(!missing(lineNodes.get(n),done).length)task(g,[n],[],n,left.length>1).remaining=left.length;
  }else if(g.id===3840||g.id===4357){
   // Each constituent evolution has its own Steam node. The aggregate is automatic.
   continue;
  }else if(g.id===3842){
   const left=pendingLines(g.id,done,lines);
   if(left.length)task(g,left);
   if(left.length>1)for(const n of left)task(g,[n],[],n,true);
  }else if(g.id===1821&&done(1045)&&done(268)){
   task(g,['Empty Tome',sanctuary]).spec.need['Empty Tome']=G['Empty Tome'].max;
  }else if(survival31.has(g.id)&&!done(1295)){
   const kit=['Clock Lancet','Laurel',...(done(268)?['Empty Tome']:[])];
   const route=task(g,kit);
   for(const n of kit)route.spec.need[n]=G[n].max;
  }else if(banishes.has(g.id)&&done(1282)){
   task(g,[],['Queen Sigma']);
  }else task(g);
 }
 return result
}
function setDefaults(b,done){
 const boss=normal.find(i=>goalMap.get(i).stage===b.stage);
 b.settings.Hyper=boss?done(boss):false;
 b.settings.Arcanas=done(778);b.settings['Limit Break']=done(1050);
}
function fitsMode(g,b,done){
 if(g.stage&&g.stage!==b.stage)return false;
 if(g.minutes>(S[b.stage]?.minutes||30)&&!b.settings.Endless&&!survival31.has(g.id))return false;
 if(g.id===268&&b.slots<6||g.id===1036&&b.slots<6)return false;
 if(g.id===2591&&entries(b,'weapon').length)return false;
 if(g.id===1031&&!first.includes(b.char)&&(!charGate(b.char)||C[b.char]?.dlc||goalMap.get(charGate(b.char)).group!==0))return false;
 if(g.id===1821&&done(1045)&&done(268)&&!b.settings.Arcanas)return false;
 if(survival31.has(g.id)&&done(1295)&&!b.settings.Endless&&!b.items['Clock Lancet'])return false;
 if(g.id===4882&&b.stage!=='Il Molise'&&b.stage!=='Mad Forest')return false;
 if(g.id===1036&&b.slots!==6)return false;
 if(g.id===1821&&b.slots>1)return false;
 for(const k of keys(g.mode))if(!!b.settings[k]!==g.mode[k])return false;
 return true
}
function eligible(t,b,done){
 if(b.char==='Ghost Lino'&&![2566,3085].includes(t.g.id))return false;
 if(t.who.length&&!t.who.includes(b.char)||!fitsMode(t.g,b,done))return false;
 if(choice[t.g.id]&&b.start?.[0]!==choice[t.g.id])return false;
 if(b.settings['Random Level Ups']&&t.need.length&&!t.g.isolated)return false;
 if(t.g.isolated&&t.g.id!==b.special)return false;
 if(b.special&&!t.g.isolated){
  // The two survival challenges still satisfy ordinary survival on the same map.
  if(![4884,2591].includes(b.special)||t.g.stage!==b.stage||t.need.length||t.who.length)return false;
 }
 if(t.g.id===1036&&b.settings['Random Level Ups'])return false;
 return true
}
// Torrona's Box requires six different evolved weapons, including a path for the
// equipped starter. Fill with available single-weapon recipes, prioritizing open goals.
const simpleEvolutions=R.filter(r=>r.w.length===1&&!byResult[r.w[0]]&&keys(r.p).length===1&&
 (G[r.w[0]].base||source(r.w[0]))&&!conditional(keys(r.p)[0])&&!r.note)
 .map(r=>({r,id:goals.find(g=>g.targets.includes(r.out))?.id}));
function sixEvolutions(t,b,done){
 const held=entries(b,'weapon'),out=held.filter(n=>G[n].evo);
 const options=simpleEvolutions.filter(({r})=>!held.includes(r.out)&&
   [r.out,r.w[0],...keys(r.p)].every(n=>!b.seals.includes(n))&&
   [r.w[0],...keys(r.p)].every(n=>method(n,b,done)));
 const value=({r,id})=>Number(held.includes(r.w[0]))*8+Number(id&&!done(id))*4+Number(keys(r.p).some(n=>b.items[n]))*2+Number(G[r.w[0]].base);
 options.sort((x,y)=>value(y)-value(x));
 for(const {r} of options)if(out.length<6&&!out.some(n=>byResult[n]?.w.includes(r.w[0])))out.push(r.out);
 if(out.length<6)return;
 const spec=requirements(out,1,b);
 return {...t,targets:out,names:keys(spec.need),spec}
}
// Every form can glimmer one distinct technique. Keep the required skin,
// favour held lines and unfinished evolutions, then fill with the longest
// unsealed chains that can be acquired on the current map.
const techLines=keys(techs).filter(n=>!byResult[n]).map(n=>{
 const forms=[n];
 while(true){
  const next=from(forms.at(-1)).find(r=>techs[r.out]&&!forms.includes(r.out));
  if(!next)break;
  forms.push(next.out);
 }
 const goal=goals.find(g=>g.targets.includes(forms.at(-1)));
 return {forms,id:goal?.id}
});
function glimmerRoute(t,b,done){
 const starter=choice[t.g.id],min=t.g.id===4636?11:7,targets=[],learn=[];
 const options=[];
 for(const {forms,id} of techLines){
  const held=forms.some(n=>b.items[n]||b.history.includes(n));
  if(!held&&!method(forms[0],b,done))continue;
  let count=forms.length;
  while(count){
   const spec=requirements([forms[count-1]],1,b);
   if(!spec.outputs.some(n=>b.seals.includes(n))&&keys(spec.need).every(n=>!b.seals.includes(n)&&method(n,b,done)))break;
   count--;
  }
  if(count)options.push({forms:forms.slice(0,count),rank:1000*Number(forms[0]===starter)+100*Number(held)+10*count+Number(id&&!done(id))});
 }
 for(const {forms} of options.sort((x,y)=>y.rank-x.rank)){
  if(learn.length>=min)break;
  const selected=forms.slice(0,min-learn.length);
  targets.push(selected.at(-1));learn.push(...selected);
 }
 if(learn.length<min||!learn.includes(starter))return;
 const spec=requirements(targets,1,b);
 return {...t,targets,spec,names:keys(spec.need),learn}
}
function material(t,b,done,live){
 if(t.g.id===1036)return sixEvolutions(t,b,done);
 if(choice[t.g.id])return glimmerRoute(t,b,done);
 const spec=live?requirements(t.targets,t.g.lv,b):t.spec;
 if(live&&[4881,4883].includes(t.g.id)){
  const form=fishForms.find(n=>b.items[n]);
  if(form){
   delete spec.need['Penshin Fatcha'];
   if(b.items[form]<G[form].max&&!b.fishEvolved)spec.need[form]=G[form].max;
  }
 }
 if(live)for(const n of keys(t.spec.need)){
  if(t.spec.need[n]>1&&t.targets.includes(n)&&!b.history.includes(n)&&(b.items[n]||0)<t.spec.need[n])spec.need[n]=t.spec.need[n];
 }
 const names=live?keys(spec.need):t.need;
 if(spec.outputs.some(n=>b.seals.includes(n)))return;
 for(const n of names)if(b.seals.includes(n)||!method(n,b,done))return;
 if(t.targets.some(n=>b.seals.includes(n)&&!b.items[n]&&!b.history.includes(n)))return;
 return {...t,names,spec}
}
// Pack targets by marginal cost. Shared bases, passives and recipe steps occupy one slot.
// Distinct evolutions which consume the same base (or catalyst) cannot share it.
function pack(options,b,focus,prefer,style=0){
 const owned=keys(b.items),used=new Set(owned),taken=new Map(),included=new Set(),list=[];
 let w=entries(b,'weapon').length,p=entries(b,'passive').length,a=entries(b,'arcana').length;
 if(w>b.slots||p>6||a>3)return list;
 const density=new Map();
 for(const t of options)if(t.score)for(const n of t.names)density.set(n,(density.get(n)||0)+1);
 const rank=t=>{
  let cost=0,share=0;
  for(const n of t.names)if(!used.has(n)){cost++;share+=(density.get(n)||1)-1}
  return (focus.has(t.g.id)?1e6:0)+(prefer.has(t.g.id)?1e5:0)+(t.score?1e4:0)+
   (t.who.length?1000:0)+(cost?0:500)+(style===1?100*share-8*cost:style===2?50*Math.min(t.weight,5)-10*cost:100*(1+share)/Math.max(1,cost)-5*cost)+Math.min(t.weight,10);
 };
 const order=options.map(t=>[t,rank(t)]).sort((x,y)=>y[1]-x[1]||x[0].g.id-y[0].g.id);
 for(const [t] of order){
  if(included.has(t.g.id)&&(!t.step||t.g.id===3842))continue;
  let nw=w,np=p,na=a,ok=true;
  for(const n of t.names)if(!used.has(n)){
   if(G[n].type==='weapon')nw++;else if(G[n].type==='passive')np++;else na++;
  }
  if(nw>b.slots||np>6||na>3)continue;
  const consumes=[];
  for(const out of t.spec.outputs){
   const r=byResult[out];
   for(const n of [...r.w,...keys(r.p).filter(conditional)]){
    if(taken.has(n)&&taken.get(n)!==out){ok=false;break}
    consumes.push([n,out]);
   }
  }
  if(!ok)continue;
  w=nw;p=np;a=na;
  for(const [n,out] of consumes)taken.set(n,out);
  for(const n of t.names)used.add(n);
  list.push(t);included.add(t.g.id);
 }
 return list
}
function summarize(chosen,b,done){
 const ids=unique(chosen.filter(t=>t.score||t.remaining&&chosen.filter(x=>x.g===t.g).length===t.remaining).map(t=>t.g.id));
 const bonus=unique(chosen.filter(t=>!ids.includes(t.g.id)).map(t=>t.g.id));
 const gear={},steps=[],outputs=new Set(),why={};
 let map=false,character=false,impact=0;
 for(const t of chosen){
  const g=t.g;
  if(t.who.length||g.id===2566||g.id===1031)character=true;
  if(g.stage||g.id===4882)map=true;
  if(t.step)steps.push([g.id,t.step]);
  if(t.score||t.who.length||g.stage||t.names.length)impact+=t.weight;
  for(const n of t.spec.outputs)outputs.add(n);
  for(const n of t.names){
   gear[n]=Math.max(gear[n]||0,t.spec.need[n]);
   (why[n]??=[]).push(g.id);
   if(['Map pickup','Boss drop'].includes(method(n,b,done)))map=true;
   if(method(n,b,done)==='Character gift')character=true;
  }
  if(t.targets.some(n=>roots(n).some(w=>b.start?.includes(w))))character=true;
 }
 const projected=i=>done(i)||ids.includes(i);
 // Count only automatic awards whose full criteria are met by this very plan.
 for(const id of [...Object.keys(hyper).map(Number),1292,1293,3840,4357]){
  const g=goalMap.get(id);
  if(!done(id)&&g.prereq.some(i=>ids.includes(i))&&!prereq(g,projected).length)ids.push(id);
 }
 const special=chosen.some(t=>t.g.isolated);
 const side=chosen.filter(t=>!t.score&&(t.who.length||t.g.stage||t.step||t.need.length)).length;
 const score=ids.length*10000+Math.min(500,impact*4)+Math.min(80,side*4)+(character?30:0)+(map?12:0)-
   keys(gear).length*.1-(b.settings.Inverse&&!chosen.some(t=>t.g.mode.Inverse)?3:0)-(special?1:0);
 const learn=unique(chosen.flatMap(t=>t.learn||[]));
 return {ids,bonus,score,gear,outputs:[...outputs],why,steps,character,map,impact,side,learn}
}
function solve(options,b,done,focus,prefer,live=false){
 const usable=[];
 for(const t of options)if(eligible(t,b,done)){
  const x=material(t,b,done,live);
  if(x)usable.push(x);
 }
 if(!usable.length||focus.size&&!usable.some(t=>focus.has(t.g.id)))return;
 let best;
 const passes=usable.length>8&&usable.filter(t=>t.need.length).length>5?3:1;
 for(let i=0;i<passes;i++){
  const chosen=pack(usable,b,focus,prefer,i);
  if(!chosen.length||focus.size&&!chosen.some(t=>focus.has(t.g.id)))continue;
  const result=summarize(chosen,b,done);
  if(!best||best.score<result.score)best=result;
 }
 return best
}
function bestRuns(done,opts={}){
 const graph=progress(done,opts.lines),all=tasks(graph,done,opts.lines),focus=opts.goal?graph.frontier(opts.goal):new Set();
 if(opts.goal&&!focus.size)return [];
 const slots=opts.slots??6,seals=opts.seals||[],prefer=new Set(opts.pinned||[]);
 const ordinary=all.filter(t=>!t.g.isolated),special=all.filter(t=>t.g.isolated);
 const plans=new Map();
 function evaluate(c,start,s,options,settings={},solo=0,limit=slots){
  if(!openChar(c,done)||stageGate(s)&&!done(stageGate(s))||start.some(n=>seals.includes(n))||start.length>limit)return;
  const b=fresh(c,s,start);setDefaults(b,done);Object.assign(b.settings,settings);
  if(b.settings.Inverse&&!done(1294)||b.settings.Endless&&!done(1295))return;
  b.seals=seals;b.slots=limit;b.special=solo;
  const plan=solve(options,b,done,focus,prefer);
  if(!plan)return;
  if(!plan.character&&c!==fallback&&!solo||!plan.map&&s!=='Mad Forest'&&!solo)return;
  const key=[...plan.ids,...plan.bonus,...plan.steps.map(x=>x[1])].sort().join('|');
  const prev=plans.get(key);
  if(!prev||plan.score>prev.score)plans.set(key,{...plan,char:c,start,stage:s,settings:b.settings,slots:limit,seals:seals.slice(),special:solo,focus:[...focus].filter(i=>plan.ids.includes(i)||plan.bonus.includes(i))});
 }
 // Expand only characters, starters and locations that contribute to an open objective.
 const fallback=[...first,...roster].find(c=>openChar(c,done)&&C[c].start.length&&C[c].start.every(n=>!seals.includes(n)));
 const chars=new Set(fallback?[fallback]:[]),maps=new Set(['Mad Forest']);
 for(const t of ordinary){
  for(const c of t.who)chars.add(c);
  if(t.g.stage)maps.add(t.g.stage);
  if(choice[t.g.id])maps.add(emerald);
  for(const n of t.need){
   if(floor[n]&&(!source(n)||!done(source(n))))maps.add(floor[n]);
   for(const c of acquisition(n))chars.add(c);
  }
 }
 const openMaps=[...maps].filter(s=>!stageGate(s)||done(stageGate(s)));
 for(const c of chars){
  if(!openChar(c,done))continue;
  for(const start of starts(c,done)){
   const pool=ordinary.filter(t=>(!t.who.length||t.who.includes(c))&&t.need.every(n=>start.includes(n)||gifts[c]?.includes(n)||!source(n)||done(source(n))||floor[n]));
   if(!pool.length||focus.size&&!pool.some(t=>focus.has(t.g.id)))continue;
   for(const s of openMaps){
    const here=pool.filter(t=>!t.g.stage||t.g.stage===s);
    if(!here.length||focus.size&&!here.some(t=>focus.has(t.g.id)))continue;
    const extra=here.some(t=>t.g.minutes>S[s].minutes)&&done(1295)&&S[s].minutes===30;
    const inverse=here.some(t=>t.g.mode.Inverse);
    const normalMode=!inverse||here.some(t=>t.g.mode.Inverse===false);
    if(normalMode)evaluate(c,start,s,here,{Endless:extra});
    if(inverse)evaluate(c,start,s,here,{Inverse:true,Endless:extra});
    if(c==='Space Dude'&&here.some(t=>t.g.id===1821)&&slots>1)evaluate(c,start,s,here,{},0,1);
   }
  }
 }
 for(const t of special){
  const g=t.g,cs=t.who.length?t.who:(fallback?[fallback]:[]);
  for(const c of cs)if(openChar(c,done)){
   const s=g.stage||(g.id===4882&&done(537)?'Il Molise':g.id===3085&&done(1038)?'Cappella Magna':'Mad Forest');
   evaluate(c,C[c].start,s,[t,...ordinary.filter(x=>x.g.stage===s)],g.mode,g.id);
  }
 }
 const rank=(x,y)=>y.score-x.score||x.char.localeCompare(y.char)||x.stage.localeCompare(y.stage);
 const sorted=[...plans.values()].sort(rank);
 // Avoid rows which add no different target. Keep the best placement for each useful alternative.
 const seen=new Set(),out=[];
 for(const r of sorted){
  const keys=[...r.ids,...r.bonus,...r.steps.map(x=>x[1])];
  if(keys.every(i=>seen.has(i)))continue;
  out.push(r);for(const i of keys)seen.add(i);
 }
 return out
}
function buildPlan(r){
 const b=fresh(r.char,r.stage,r.start);
 b.settings={...r.settings};b.slots=r.slots;b.seals=r.seals.slice();b.focus=r.focus.slice();
 b.plan=[...r.ids,...r.bonus];b.special=r.special;b.planned=true;b.rules=5;
 return b
}
function nextRun(g,b,done,lines=[]){
 if(done(g.id))return null;
 const plan=bestRuns(done,{goal:g.id,slots:b.slots,seals:b.seals,lines})[0];
 return plan?buildPlan(plan):null
}

function advice(b,done,lines=[]){
 const graph=progress(done,lines),options=tasks(graph,done,lines);
 const badChar=b.char&&!openChar(b.char,done),gate=stageGate(b.stage);
 const valid=b.char&&b.stage&&!badChar&&(!gate||done(gate))&&(!b.settings.Inverse||done(1294))&&(!b.settings.Endless||done(1295))&&
  (!b.settings['Random Events']||done(1567))&&(!b.settings['Random Level Ups']||done(1806))&&
  (!skins[b.char]?.includes(b.start?.[0])||done(skinGate[b.start[0]]));
 const goalFocus=new Set(b.focus.filter(i=>!done(i)));
 const prefer=new Set([...(b.plan||[]),...goalFocus]);
 const snapshot={...b,special:b.special&&!done(b.special)?b.special:0};
 if(!snapshot.special){
  const solo=options.find(t=>t.g.isolated&&t.g.stage===b.stage&&fitsMode(t.g,b,done)&&(!t.who.length||t.who.includes(b.char))&&(goalFocus.has(t.g.id)||[1294,1295,1296,4884,2591].includes(t.g.id)));
  if(solo)snapshot.special=solo.g.id;
 }
 const plan=valid&&solve(options,snapshot,done,new Set(),prefer,true)||{ids:[],bonus:[],steps:[],gear:{},why:{},outputs:[]};
 const goalsHere=plan.ids.map(i=>goalMap.get(i)),side=plan.bonus.map(i=>goalMap.get(i));
 const scores={},reserve=new Set([...keys(plan.gear),...plan.outputs]),blocked=new Set(),extras=new Map();
 const targets=new Set(plan.outputs);
 function offer(n,lv,ids,manual=''){
  // Keep levels in the recipe checker. The shopping list is acquisition only.
  if(b.items[n]||b.history.includes(n)||!fit(b,n))return;
  const how=method(n,b,done);
  if(['Map pickup','Character gift','Arcana selection','Boss drop','Fish selection'].includes(how)){
   extras.set(n,{n,how});return
  }
  if(!available(n,b,done)){
   if(conditional(n)){
    const base=R.find(r=>targets.has(r.out)&&n in r.p)?.w[0];
    extras.set(n,{n,how:base?'After '+base:'After weapon',later:true});
   }else blocked.add(n);
   return
  }
  if(b.settings['Random Level Ups'])return;
  const pinned=ids.some(i=>goalFocus.has(i)),primary=ids.some(i=>plan.ids.includes(i));
  const next=R.find(r=>targets.has(r.out)&&[...r.w,...keys(r.p)].includes(n)&&r.w.some(w=>b.items[w]));
  const reason=manual||next?.out||goalMap.get(ids[0])?.match||'Tracked recipe';
  const score=(manual?250:pinned?170:primary?115:60)+Math.min(20,ids.length*5)+(next?15:0)+(G[n].type==='passive'&&next?12:0);
  const why='For '+reason;
  if(!scores[n]||scores[n].score<score)scores[n]={n,score,why,ids}
 }
 for(const n of keys(plan.gear))offer(n,plan.gear[n],plan.why[n]);
 if(b.recipe&&byResult[b.recipe]){
  const r=requirements([b.recipe],1,b);
  for(const out of r.outputs){targets.add(out);reserve.add(out)}
  if(!r.outputs.some(n=>b.seals.includes(n)))for(const n of keys(r.need)){
   reserve.add(n);offer(n,r.need[n],[],b.recipe);
  }
 }
 const live=R.filter(r=>targets.has(r.out)&&r.w.some(n=>b.items[n])&&!b.items[r.out]&&!b.history.includes(r.out))
   .map(r=>({...r,...check(b,r)})).sort((a,c)=>c.ready-a.ready||a.lack.length-c.lack.length);
 const picks=Object.values(scores).sort((a,c)=>c.score-a.score),pickups=[...extras.values()];
 return {picks,live,goalsHere,side,plan,pickups,shopping:[...picks,...pickups],blocked:[...blocked],reserve:[...reserve]}
}
return {clean,from,goalMap,byResult,owners,roots,chain,asName,charGate,stageGate,source,entries,fit,check,fresh,bestRuns,buildPlan,prereq,missing,progress,advice,evolve,nextRun,available,method,partKey,lineSource,lineDone,pendingLines,starts,startGate,fishForms,openChar,techs};
}
if(typeof module!=='undefined')module.exports=makePlanner;

