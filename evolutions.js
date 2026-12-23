'use strict';
// The book indexes recipes, not suggested runs. A weapon can be in a set
// from another DLC. Keep both associations independently searchable.
function makeEvolutionBook(db,planner){
 const G=db.gear, keys=Object.keys;
 const unique=names=>[...new Set(names)];
 const collator=new Intl.Collator('en',{sensitivity:'base',numeric:true});
 const compare=collator.compare;
 const defaults=()=>({query:'',passive:'',set:'',pack:'',status:'all',order:'build',type:''});
 const sets=Object.entries(db.families).map(([id,names])=>({id,name:planner.goalMap.get(+id).name,names}));
 const sorted=names=>unique(names).sort(compare);
 const entries=db.recipes.map((r,index)=>{
  const passives=keys(r.p);
  const pack=G[r.out]?.dlc||'Base Game';
  const groups=sets.filter(s=>s.names.includes(r.out));
  const chain=planner.chain(r.out);
  const inputs=unique(chain.flatMap(step=>[...step.w,...keys(step.p)]));
  const starters=unique(planner.roots(r.out).flatMap(planner.owners));
  const goals=db.goals.filter(g=>g.targets.includes(r.out)||groups.some(s=>+s.id===g.id));
  const steps=unique(chain.map(step=>step.out));
  const text=[pack,r.out,...inputs,...steps,...groups.map(s=>s.name),...starters,
   ...goals.map(g=>g.name),...inputs.map(n=>planner.techs[n])].filter(Boolean);
  return {r,index,passives,pack,groups,chain,inputs,starters,goals,steps,
   search:planner.clean(text.join(' ')),multi:chain.length>1,union:r.w.length>1&&!r.gift};
 });
 const passives=sorted(entries.flatMap(e=>e.passives));
 const packs=unique(entries.map(e=>e.pack)).sort((a,b)=>Number(b==='Base Game')-Number(a==='Base Game')||compare(a,b));
 const count=(list,f)=>list.reduce((n,x)=>n+Number(f(x)),0);
 // Count distinct missing pickups. A held item below its required
 // level needs no additional slot. An owned intermediate ends recursion.
 function snapshot(b,done,lines=[]){
  const sealed=new Set(b.seals);
  const rows=entries.map(e=>{
   const {r}=e,check=planner.check(b,r);
   const obtained=!!b.items[r.out]||b.history.includes(r.out);
   const proof=planner.lineSource(r.out,done)||Number(e.groups.find(g=>done(+g.id))?.id)||null;
   const local=lines.includes(r.out);
   const confirmed=!!proof||local;
   const needed=new Set(),missing=new Set(),steps=[];
   function walk(n){
    if(needed.has(n))return;
    needed.add(n);
    if(b.items[n])return;
    const step=planner.byResult[n];
    if(!step){missing.add(n);return}
    for(const input of [...step.w,...keys(step.p)])walk(input);
    steps.push(step);
   }
   if(!obtained)walk(r.out);
   const blocked=[...needed].filter(n=>sealed.has(n)&&!b.items[n]);
   const held=[...needed].filter(n=>b.items[n]);
   const weapon=held.some(n=>G[n]?.type==='weapon');
   const techs=unique(r.w.map(n=>planner.techs[n]).filter(Boolean));
   const ready=!obtained&&!blocked.length&&check.ready;
   const one=!obtained&&!blocked.length&&!check.note&&missing.size===1;
   const match=!!held.length&&!obtained;
   const openGoals=e.goals.filter(g=>!done(g.id)&&(!db.families[g.id]||!confirmed));
   const tracked=b.recipe===r.out;
   return {...e,check,obtained,proof,local,confirmed,blocked,missing:[...missing],pending:steps,
    held,techs,weapon,ready,one,match,openGoals,tracked};
  });
  const progress=sets.map(s=>({...s,checked:count(rows,e=>e.groups.includes(s)&&e.confirmed)}));
  return {rows,progress}
 }
 const filters={
  all:()=>true,build:e=>e.match,one:e=>e.one,ready:e=>e.ready,goals:e=>e.openGoals.length>0,
  unchecked:e=>!e.confirmed,checked:e=>e.confirmed,sealed:e=>!!e.blocked.length
 };
 function select(data,opts={}){
  const f={...defaults(),...opts};
  const tokens=f.query.split(/\s+/).map(planner.clean).filter(Boolean);
  const passive=e=>!f.passive||(f.passive==='none'?!e.passives.length:e.passives.includes(f.passive));
  const type=e=>!f.type||(f.type==='gift'?!!e.r.gift:f.type==='union'?e.union:f.type==='chain'?e.multi:f.type==='max'?Object.values(e.r.p).some(Boolean):false);
  const matches=data.rows.filter(e=>type(e)&&tokens.every(t=>e.search.includes(t)));
  const pool=matches.filter(passive);
  const inPack=e=>!f.pack||e.pack===f.pack;
  const inSet=e=>!f.set||e.groups.some(s=>s.id===f.set);
  const test=filters[f.status]||filters.all;
  const counts=Object.fromEntries(Object.entries(filters).map(([k,check])=>[k,count(pool,e=>inSet(e)&&inPack(e)&&check(e))]));
  const packCounts=Object.fromEntries(packs.map(name=>[name,count(pool,e=>e.pack===name&&inSet(e)&&test(e))]));
  const passCounts=new Map();
   for(const e of matches)if(inSet(e)&&inPack(e)&&test(e)){
    for(const n of e.passives)passCounts.set(n,(passCounts.get(n)||0)+1);
   }
   const rows=pool.filter(e=>inSet(e)&&inPack(e)&&test(e));
  const section=e=>{
   if(f.order==='passive')return f.passive&&f.passive!=='none'?f.passive:e.passives[0]||'No passive this step';
   if(f.order==='set')return e.groups[0]?.name||'Outside a set';
   if(f.order==='pack')return e.pack;
   return ''
  };
  const buildRank=e=>e.tracked?0:e.ready?1:e.obtained?7:e.blocked.length?6:e.weapon?2:e.match?3:e.openGoals.length?4:5;
  const rank=(a,b)=>{
   if(f.order==='build')return buildRank(a)-buildRank(b)||b.held.length-a.held.length||a.missing.length-b.missing.length;
   if(f.order==='fewest')return Number(a.obtained)-Number(b.obtained)||Number(!!a.blocked.length)-Number(!!b.blocked.length)||a.missing.length-b.missing.length||buildRank(a)-buildRank(b);
   if(f.order==='weapon')return compare(a.r.w[0],b.r.w[0]);
   if(f.order==='set')return Number(!a.groups.length)-Number(!b.groups.length)||compare(section(a),section(b));
   if(f.order==='passive')return Number(!a.passives.length)-Number(!b.passives.length)||compare(section(a),section(b));
   if(f.order==='pack')return packs.indexOf(a.pack)-packs.indexOf(b.pack);
   return 0
  };
  rows.sort((a,b)=>rank(a,b)||compare(a.r.out,b.r.out));
  const sections=new Map();
  for(const e of rows){
   const label=section(e);
   if(!sections.has(label))sections.set(label,[]);
   sections.get(label).push(e)
  }
  return {rows,sections,counts,packCounts,passCounts}
 }
 return {sets,packs,passives,defaults,snapshot,select}
}
if(typeof module!=='undefined')module.exports=makeEvolutionBook;
