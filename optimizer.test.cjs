'use strict';
const assert=require('node:assert/strict');
const {bundles,sequence}=require('./optimizer.js');
const db=require('./catalog.json');
const p=require('./logic.js')(db);
// A greedy choice that covers more now can strand an exclusive character
// later. Test the search with a synthetic problem unrelated to this game.
const picks=[[1,2,3],[4,5]];
const follow=seen=>seen.includes(5)?[[1,2,3,6]]:[[4]];
const route=sequence({
 first:picks,generate:follow,initial:[],key:s=>s.join(','),depth:2,
 advance:(s,choice)=>[...new Set([...s,...choice])].sort(),
 utility:(_,before,after)=>after.length-before.length
});
assert.deepEqual(route,[[4,5],[1,2,3,6]]);
// Compare small inventory instances against an independent enumeration of
// every subset, including shared ingredients and competing consumptions.
let seed=9577;
const rand=n=>((seed=Math.imul(seed,1664525)+1013904223>>>0)%n);
const kind=n=>n[0];
for(let trial=0;trial<140;trial++){
 const count=4+rand(5),capacity={w:2+rand(3),p:1+rand(3)};
 const jobs=Array.from({length:count},(_,task)=>{
  const w='w'+rand(5),passive='p'+rand(4);
  return {task,value:1+rand(7),need:[w,passive],consumes:[[w,w+'e'+rand(3)]]}
 });
 const held=['w0'];
 let target=0;
 for(let mask=0;mask<(1<<count);mask++){
  const ws=new Set(held),ps=new Set(),taken={};
  let value=0;
  for(const j of jobs)if(mask&(1<<j.task)){
   const [w,passive]=j.need,out=j.consumes[0][1];
   if(taken[w]&&taken[w]!==out){value=0;break}
   taken[w]=out;ws.add(w);ps.add(passive);value+=j.value;
  }
  if(ws.size<=capacity.w&&ps.size<=capacity.p)target=Math.max(value,target);
 }
 const actual=bundles(jobs,{held,capacity,kind,width:256})[0]||[];
 assert.equal(actual.reduce((sum,i)=>sum+jobs[i].value,0),target,'subset '+trial);
}
// Start from synthetic scattered progress, untouched saves and near-complete
// DLCs. Replay the forecast independently of its internal frontier cache.
function verify(done,opts){
 const before=db.goals.map(g=>done(g.id)),frozen=JSON.stringify(opts);
 const {plans,path}=p.schedule(done,opts);
 const earned=new Set(),lines=new Set(opts.lines||[]);
 if(path.length)assert.equal(path[0],plans[0]);
 for(const r of plans){
  assert.deepEqual(p.audit(r,done,opts.lines),[]);
  if(opts.stage)assert.equal(r.stage,opts.stage);
  if(opts.char)assert.equal(r.char,opts.char);
 }
 for(const r of path){
  const now=i=>done(i)||earned.has(i);
  assert.deepEqual(p.audit(r,now,[...lines]),[]);
  assert.ok(r.ids.every(id=>!now(id)));
  const b=p.buildPlan(r),a=p.advice(b,now,[...lines]);
  assert.deepEqual(a.lost,[],r.char+' lost a target');
  assert.deepEqual(new Set(a.plan.ids),new Set(r.ids),r.char+' targets changed on load');
  const owned=new Set(Object.keys(b.items));
  for(const item of a.shopping){
   assert.ok(!owned.has(item.n)&&!opts.seals?.includes(item.n));
   assert.ok(p.method(item.n,b,now));
   owned.add(item.n);
  }
  const d=p.describe(a.plan,b,now,[...lines]);
  for(const step of d.outputs){
   for(const name of [...step.weapons,...step.passives.map(([n])=>n)])assert.ok(owned.has(name),'missing '+name);
   assert.ok(!opts.seals?.includes(step.name));
   owned.add(step.name);
  }
  for(const id of r.ids)earned.add(id);
  for(const [,part] of r.steps)lines.add(part);
 }
 assert.deepEqual(before,db.goals.map(g=>done(g.id)));
 assert.equal(frozen,JSON.stringify(opts));
 return plans;
}
verify(()=>false,{});
verify(()=>true,{});
verify(i=>i<3000,{slots:3});
let samples=0;
for(const group of Object.keys(db.groups)){
 const ids=db.goals.filter(g=>g.group===+group).map(g=>g.id);
 for(const part of [2,3,6]){
  const locked=new Set(ids.filter(()=>!rand(part)));
  const done=i=>!locked.has(i);
  const plans=verify(done,{group,slots:part,seals:part===3?['Crown','Axe','Spinach']:[]});
  samples+=plans.length;
 }
}
const constrained=p.bestRuns(i=>i<4000,{group:'7',slots:4})[0];
if(constrained)verify(i=>i<4000,{group:'7',slots:4,char:constrained.char,stage:constrained.stage});
// Mutate an otherwise sound plan and verify the independent rejection path.
const locked=new Set(db.goals.filter(g=>g.group===6&&g.id>4090).map(g=>g.id));
const done=id=>!locked.has(id);
const r=p.bestRuns(done,{group:6}).find(r=>r.outputs.length&&r.ids.length);
assert.ok(r);
assert.ok(p.audit({...r,seals:r.outputs},done).length);
assert.ok(p.audit({...r,ids:r.ids.concat(r.ids[0])},done).length);
assert.ok(p.audit(r,id=>done(id)||r.ids.includes(id)).length);
const build=p.buildPlan(r);
build.seals.push(...r.outputs);
const changed=p.advice(build,done);
assert.ok(changed.lost.length);
assert.ok(changed.plan.ids.every(id=>build.plan.includes(id)));
console.log('Passed 140 exhaustive packing comparisons, projected routes and',samples,'DLC plans.');
