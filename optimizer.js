'use strict';
// Pure search over resource constraints and projected completions. No catalog,
// player data, UI, game-specific IDs, weapon names or hardcoded run templates.
const RunSearch=(()=>{
 const distinct=a=>[...new Set(a)];
 function bundles(jobs,{held,capacity,kind,width=32}){
  const used=new Set(held),room={...capacity};
  for(const n of used)if(--room[kind(n)]<0)return [];
  const empty={used,room,spent:new Map(),locks:new Set(),chosen:[],value:0};
  const free=[],options=[],demand=new Map();
  // Identical actions with different rewards are one decision, e.g. a
  // standalone evolution and the same line of a collection.
  const groups=new Map();
  for(const j of jobs){
   const add=distinct(j.need.filter(n=>!used.has(n))).sort();
   const consumes=new Map(j.consumes);
   if(j.consumes.some(([n,out])=>consumes.get(n)!==out))continue;
   if(!add.length&&!consumes.size&&!j.mutex){free.push(j.task);continue}
   const key=JSON.stringify([add,[...consumes].sort(),j.mutex||null,j.mutex?j.task.step:null]);
   let job=groups.get(key);
   if(!job){
    job={add,consumes,mutex:j.mutex,tasks:[],value:0};
    groups.set(key,job);options.push(job);
    for(const n of add)demand.set(n,(demand.get(n)||0)+1);
   }
   job.tasks.push(j.task);job.value+=j.value;
  }
  empty.chosen=free;
  // Costs include starter slots. A consumed ingredient can have only one
  // destination, while a non-consuming passive may support any number of jobs.
  function take(state,j){
   if(j.mutex&&state.locks.has(j.mutex))return null;
   for(const [n,out] of j.consumes)if(state.spent.has(n)&&state.spent.get(n)!==out)return null;
   const room={...state.room};
   for(const n of j.add)if(!state.used.has(n)&&--room[kind(n)]<0)return null;
   const used=new Set(state.used),spent=new Map(state.spent);
   for(const n of j.add)used.add(n);
   for(const [n,out] of j.consumes)spent.set(n,out);
   return {used,room,spent,locks:j.mutex?new Set([...state.locks,j.mutex]):state.locks,
    chosen:state.chosen.concat(j.tasks),value:state.value+j.value};
  }
  let fit=empty;
  for(const j of options){fit=take(fit,j);if(!fit)break}
  if(fit)return [fit.chosen];
  // Search include/skip branches instead of committing to the first cheap
  // item. Enumerate small packs exactly. Bound work on big catalogs.
  for(const j of options)j.density=j.value/(.35+j.add.reduce((v,n)=>v+1/demand.get(n),0));
  options.sort((a,b)=>b.density-a.density||b.value-a.value);
  let states=[empty];
  for(const job of options){
   const next=[];
   for(const s of states){
    const x=take(s,job);
    if(x)next.push(x);
    // No reason to skip a compatible, zero-cost objective that reserves
    // neither a new ingredient nor an exclusive alternative.
    if(!x||x.used.size!==s.used.size||x.spent.size!==s.spent.size||job.mutex)next.push(s);
   }
   if(next.length>width)next.sort((a,b)=>b.value-a.value||a.used.size-b.used.size).length=width;
   states=next;
  }
  return states.filter(s=>s.chosen.length).sort((a,b)=>b.value-a.value||a.used.size-b.used.size).map(s=>s.chosen)
 }
 // Re-solve against an immutable projected state after each run. A future
 // reward cannot satisfy a gate in the current run. Merge equal frontiers.
 function sequence({first,generate,advance,key,utility,initial,depth=4,width=4}){
  let beam=[{state:initial,path:[],value:0}],best=beam[0];
  const memo=new Map();
  for(let step=0;step<depth&&beam.length;step++){
   const next=new Map();
   for(const node of beam){
    const k=key(node.state);
    if(!memo.has(k))memo.set(k,step?generate(node.state):first);
    const candidates=memo.get(k);
    let accepted=0;
    for(const run of candidates){
     const state=advance(node.state,run);
     if(!state)continue;
     const signature=key(state);
     if(signature===k)continue;
     const value=node.value+utility(run,node.state,state,step);
     const path=[...node.path,run];
     if(!next.has(signature)||value>next.get(signature).value)next.set(signature,{state,path,value});
     if(++accepted>=width*2)break;
    }
   }
   beam=[...next.values()].sort((a,b)=>b.value-a.value||a.path.length-b.path.length).slice(0,width);
   if(beam.length&&beam[0].value>best.value)best=beam[0];
  }
  return best.path
 }
 return {bundles,sequence}
})();
if(typeof module!=='undefined')module.exports=RunSearch;
