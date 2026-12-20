'use strict';
function makePlanner(db){
const {gear:G,chars:C,recipes:R,stages:S,routes,goals}=db;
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
const grants={};
const reward=(k,n)=>grants[k+clean(n)];
for(const g of goals){
 for(let [k,n] of g.gives)grants[k+clean(n)]=g.id;
}
for(const g of goals){
 if(C[g.match]&&!reward('characters',g.match))grants['characters'+clean(g.match)]=g.id;
 if(G[g.match]&&!G[g.match].evo&&!reward('weapons',g.match))grants['weapons'+clean(g.match)]=g.id;
}
function charGate(c){return reward('characters',c)}
function source(n){return reward('weapons',n)||reward('passive-items',n)}
const stageMap={3088:'Polus Replica',4630:'Emerald Diorama',4632:'Emerald Diorama',4636:'Emerald Diorama',4637:'Emerald Diorama',3334:'Red Moon Manor',3600:'Adventure',4882:'Il Molise',4883:'Mad Forest',4884:'Boss Rash',4885:'The Lycaeum',5377:'Moongolow',4878:'The Lycaeum',4879:'Mad Forest',3097:'Mt. Moonspell',3346:'Neo Galuga',3355:'Hectic Highway',3586:'Neo Galuga',3589:'Neo Galuga',3592:'Neo Galuga',3595:'Neo Galuga',3598:'Neo Galuga',3599:'Neo Galuga',3072:'Polus Replica',4127:'Ode to Castlevania'};
const charMap={4636:'Diva No. 5',4637:'Diva No. 5',3845:'Richter Belmont',4127:'Richter Belmont',4882:'Big Troubler',4883:'Para Kooleo',4884:'Megalo Menya Moonspell',3098:'Miang Moonspell',3333:'Sargon',3343:"Baal'Thasar",3335:'Nameless Fool',4895:'Cannone Ladonna',4890:'Amberborne'};
const extraGear={4882:['Game Killer'],3097:['Pearl magatama'],3098:['Pearl magatama','Argent Flow'],3340:['108 Bocce'],3333:['Velvet Dodecahedron','FireStall'],3343:['Velvet Dodecahedron','Damnation'],4881:['Penshin Fatcha']};
const routeStage=i=>['Inlaid Library','Boss Rash','The Lycaeum','Biggus Discus','Mad Forest','Mt. Moonspell','Il Molise','Lake Foscari','Moongolow',null,'Polus Replica','Neo Galuga','Red Moon Manor','Ode to Castlevania'][i]||(i<21?(i===19?'Cappella Magna':'Polus Replica'):i===25?'Hectic Highway':i<33?'Neo Galuga':i<40?(i===36?'Moongolow':'Red Moon Manor'):i<52?'Emerald Diorama':'Ode to Castlevania');
const routeRoster={1:'Megalo Menya Moonspell',41:'Tsunanori Mido',42:'Tsunanori Mido',43:'Bonnie Blair',44:'Bonnie Blair',45:'Formina Franklyn',46:'Formina Franklyn',51:'Ameya Aisling',68:'Vlad Tepes Dracula'};
const alt={40:'Sanguine Star',41:'Fleuret',42:'Splashers',43:'Punch',44:'Kick',45:'Saber Machine Gun',46:'Eagle Gun',47:'Super Missile',48:'Twin Dragon',51:'Spirit Rings'};
routes.forEach((r,i)=>{
 r.i=i;r.char=routeRoster[i]||asName(C,r.title.split('  ·')[0]);r.stage=routeStage(i);
 r.start=G[alt[i]]?[alt[i]]:C[r.char]?.start||[];
 r.inverse=/inverse/i.test(r.title);r.endless=i===49||i===50;
});
const gearNames=keys(G).sort((a,b)=>b.length-a.length);
const stageNames=keys(S).sort((a,b)=>b.length-a.length);
function inText(names,s){return names.find(n=>(' '+s.toLowerCase().replace(/[.!,]$/,'')+' ').includes(' '+n.toLowerCase()+' '))}
for(const g of goals){
 const refs=k=>g.refs.filter(t=>t[0]===k).map(t=>t[1]);
 const stage=asName(S,refs('stages')[0])||inText(stageNames,g.desc);
 const cast=g.group===6&&(/coffin|defeat (?!\d)|find |gate|throne room/i.test(g.desc));
 g.stage=stageMap[g.id]||stage||(cast?'Ode to Castlevania':(g.group===9&&[3099,3338,3339,3340,3341,3344,3345].includes(g.id))?'Red Moon Manor':null);
 g.people=unique([charMap[g.id],...refs('characters').map(n=>asName(C,n))]);
 const advent=/\badventure\b/i.test(g.desc);
 g.adv=advent;
 let req=[...refs('weapons'),...refs('passive-items'),...refs('arcanas'),...(extraGear[g.id]||[])].map(n=>G[n]?n:asName(G,n)).filter(Boolean);
 if(!req.length&&!advent&&/evolve |unite |get |hold |obtain |damage with/i.test(g.desc)){
  const base=inText(gearNames,g.desc);
  if(base)req.push(/^evolve/i.test(g.desc)&&from(base).length?from(base)[0].out:base);
 }
 if(g.id===4632)g.people.push('Formina Franklyn');
 if(/^Get .*? to level \d/i.test(g.desc)&&req.length>1)req=req.slice(0,1);
 g.targets=unique(req);
 g.roots=unique(g.targets.flatMap(n=>roots(n)));
 g.route=routes.find(r=>r.ids.includes(g.id));
 g.prereq=unique([...g.needs,...g.refs.filter(([k])=>k==='relics')].map(([k,n])=>reward(k,n)).filter(id=>id!==g.id));
 if(g.id===3845)g.prereq=[];
 if(g.id===3334){g.targets=['Descent Into Misery'];g.roots=g.targets}
 g.starters=unique(g.roots.flatMap(owners));
}
const routesFor=(c,s)=>routes.filter(r=>r.char===c&&r.stage===s);
function fresh(c='',s='',i=-1){
 const r=routes[i],b={char:c,stage:s,route:i,level:1,items:{},history:[],focus:[],seals:[],settings:{Hyper:true,Hurry:false,Endless:!!r?.endless,Inverse:!!r?.inverse,Arcanas:true,'Limit Break':true,'Random Level Ups':i===1,'Random Events':i===1},slots:6};
 for(const n of (r?.start||C[c]?.start||[]))if(G[n])b.items[n]=1;
 if(c==='Gekkojin'&&G['Pearl magatama'])b.items['Pearl magatama']=1;
 return b
}
function bestRuns(done){
 return routes.filter(r=>r.char&&r.i<69&&r.i!==9&&r.i!==64).map(r=>{
 let ids=r.ids.filter(i=>!done(i));
 if(r.i===67)ids=ids.filter(i=>i!==3847);
 ids=ids.filter(i=>!prereq(goalMap.get(i),done).length);
 // These collection totals may take several attempts. Do not count them as guaranteed.
 const bonus=ids.filter(i=>[3586,3589,3592,3338,3088].includes(i));
 const needs=unique([charGate(r.char),...({3:[4886],2:[4877],25:[3354],68:[4127]}[r.i]||[])]).filter(i=>!done(i));
 return {...r,ids,bonus,needs,score:ids.length-.25*bonus.length}
 }).filter(r=>r.ids.length).sort((a,b)=>!!a.needs.length-!!b.needs.length||b.score-a.score||a.i-b.i)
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
 if(r.out==='Emerald Rapture'&&entries(b,'passive').filter(n=>b.items[n]===G[n].max).length<5)note='Max five passive items.';
 const sealed=b.seals.includes(r.out);
 return {req,lack,note,sealed,ready:!lack.length&&!sealed&&!note&&!!r.w.length};
}
function evolve(b,r){
 if(!check(b,r).ready)return false;
 for(const n of r.w){if(r.out!=='Sole Solution')delete b.items[n];if(!b.history.includes(n))b.history.push(n)}
 for(const n of keys(r.p))if(n==='Weapon Power-Up'||n.startsWith('Mini '))delete b.items[n];
 b.items[r.out]=1;return true
}
function prereq(g,done){return g.prereq.filter(i=>!done(i))}
function matches(g,b,done){
 if(g.adv||done(g.id))return false;
 if(b.focus.includes(g.id))return true;
 const r=routes[b.route];
 if(prereq(g,done).length)return false;
 if(r?.ids.includes(g.id)&&!(r.i===67&&g.id===3847))return true;
 if(g.id>=4630&&g.id<=4635&&!b.settings.Inverse)return false;
 if(g.id===4639&&!b.settings.Inverse||g.id===4638&&b.settings.Inverse)return false;
 if(g.id===4636||g.id===4637)return false;
 if(g.people.length&&!g.people.includes(b.char))return false;
 if(g.stage&&g.stage!==b.stage)return false;
 if(g.people.length||g.stage)return true;
 return g.targets.some(n=>b.items[n]||b.history.includes(n))||g.roots.some(n=>b.items[n]||b.history.includes(n));
}
function nextRun(g,b,done){
 const open=n=>!charGate(n)||done(charGate(n));
 const direct=g.people.find(open)||g.people[0];
 const held=g.roots.some(n=>b.items[n]);
 const suggested=g.route;
 const c=direct||(held?b.char:'')||g.starters.find(open)||(suggested?.char&&open(suggested.char)?suggested.char:null)||g.starters[0]||suggested?.char||b.char||'Antonio Belpaese';
 const stage=g.stage||((suggested?.char===c)&&suggested.stage)||b.stage||'Mad Forest';
 const rt=routesFor(c,stage).find(r=>r.ids.includes(g.id));
 return fresh(c,stage,rt?.i??-1)
}
function available(n,b,done){
 if(b.items[n])return true;
 if(n==='Mart-Hello'&&b.stage==='Biggus Discus'&&!done(4887))return false;
 const guard=source(n);
 if(guard&&!done(guard))return false;
 if(n==='Descent Into Misery'&&b.stage!=='Red Moon Manor')return false;
 return !G[n]?.evo&&!G[n]?.special
}
function chain(n,seen=[]){const r=byResult[n];return r&&!seen.includes(n)?[...r.w.flatMap(a=>chain(a,[...seen,n])),r]:[]}
function advice(b,done){
 const goalsHere=goals.filter(g=>matches(g,b,done)).sort((a,c)=>Number(b.focus.includes(c.id))-Number(b.focus.includes(a.id))||Number(!a.people.length&&!a.roots.length)-Number(!c.people.length&&!c.roots.length));
 const all=entries(b,'weapon'), live=R.filter(r=>r.w.some(n=>b.items[n])&&!b.items[r.out]&&!b.history.includes(r.out)).map(r=>({...r,...check(b,r)})).sort((a,c)=>c.ready-a.ready||a.lack.length-c.lack.length);
 const scores={},reserve=new Set(),benefits={};
 const suggest=(n,points,why,goal)=>{
  if(!G[n]||!fit(b,n))return;
  if(!scores[n]||points>scores[n].score)scores[n]={n,score:points,why};
  if(goal)(benefits[n]??=new Set()).add(goal.id)
 };
 const blocked=new Set();
 for(const g of goalsHere){
  for(const n of g.roots){
   if(b.items[n]||b.history.includes(n))continue;
   if(!available(n,b,done)){if(g.targets.length===1&&G[n].type==='weapon')blocked.add(n);continue}
   if(g.stage&&g.stage!==b.stage||g.people.length&&!g.people.includes(b.char))continue;
   suggest(n,b.focus.includes(g.id)?114:82,'For '+g.match,g);
  }
 }
 for(const r of live){
  const gs=goalsHere.filter(g=>g.targets.some(n=>chain(n).includes(byResult[r.out])));
  const pin=gs.some(g=>b.focus.includes(g.id))||b.recipe===r.out;
  const w=r.w.find(n=>b.items[n]);
  const ok=!r.sealed&&!r.lack.some(([n])=>b.seals.includes(n));
  for(const [n,l] of r.req){
   reserve.add(n);
   if(!ok||b.items[n]>=l||!available(n,b,done))continue;
   const missing=!b.items[n];
   let score=(missing?103:85)+(gs.length?12:0)+(pin?24:0)+(r.lack.length===1?8:0)-(r.w.length>1&&!gs.length&&!pin?14:0);
   const why=(missing?'Take':l===G[n].max?'Max':'Raise')+' for '+r.out+(l>1?' · Lv '+l:'');
   if(!gs.length)suggest(n,score,why);
   for(const g of gs)suggest(n,score,why,g)
  }
 }
 if(b.recipe&&byResult[b.recipe]){
  const r=chain(b.recipe).find(s=>!b.items[s.out]&&!b.history.includes(s.out))||byResult[b.recipe];
  for(const [n,l] of check(b,r).lack){
   reserve.add(n);
   if(available(n,b,done))suggest(n,128,'Target · '+r.out+' (Lv '+l+')');
   else if(!b.items[n])blocked.add(n)
  }
 }
 for(const n of all)suggest(n,64,'Raise your current weapon');
 const candidates=goals.filter(g=>!done(g.id)&&!g.adv&&!prereq(g,done).length&&(!g.stage||g.stage===b.stage)&&(!g.people.length||g.people.includes(b.char)));
 for(const g of candidates){
  for(const n of g.roots){
   if(!G[n]||G[n].type!=='weapon'||b.items[n]||b.history.includes(n)||!available(n,b,done))continue;
   const r=from(n).find(r=>g.targets.includes(r.out));
   if(r&&check(b,r).lack.some(([x])=>!b.items[x]&&(b.seals.includes(x)||G[x]?.type==='passive'&&!fit(b,x))))continue;
   if(!source(n)&&!G[n].base)continue;
   const shared=r&&keys(r.p).some(p=>b.items[p]);
   suggest(n,50+(shared?18:0)+(g.group===6&&b.stage==='Ode to Castlevania'?5:0),(shared?'Shares a passive · ':'If offered · ')+g.match,g);
  }
 }
 for(const [n,reason] of [['Empty Tome','Shorter cooldowns'],['Crown','Faster level-ups'],['Tirajisú','Extra revival'],['Attractorb','Wider pickup range'],['Armor','Take less damage']])if(available(n,b,done))suggest(n,19,reason);
 if(b.stage==='Biggus Discus'&&!done(4888)&&!b.items['Hammer-Dah']&&!b.items['Mart-Hello'])suggest('Parm Aegis',120,'Max for the Mart-Hello pickup · Lv 5');
 if(b.char==='Big Troubler'&&!done(4882)&&b.stage==='Il Molise')suggest('Game Killer',145,'Start with this for Stake to Your Heart');
 const picks=Object.values(scores).map(x=>({...x,score:x.score+Math.min(9,3*(benefits[x.n]?.size||0))})).sort((a,c)=>c.score-a.score);
 return {picks,live,goalsHere,blocked:[...blocked],reserve:[...reserve]}
}
return {clean,from,goalMap,byResult,owners,roots,chain,asName,charGate,source,entries,fit,check,fresh,bestRuns,prereq,advice,evolve,nextRun,routesFor,available};
}
if(typeof module!=='undefined')module.exports=makePlanner;

