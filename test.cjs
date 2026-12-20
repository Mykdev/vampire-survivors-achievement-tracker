const assert=require('node:assert/strict');
const db=require('./catalog.json');
const steam=require('./steam.js');
assert.equal(steam.profileId('https://steamcommunity.com/id/sample_name/'), 'sample_name');
assert.throws(()=>steam.profileId('https://example.org/id/sample_name/'));
assert.throws(()=>steam.profileId('javascript:alert(1)'));
assert.throws(()=>steam.readPage('<script>throw Error()</script>',db.goals));
const sid='1'.repeat(17),id=db.goals[0].id;
assert.equal(steam.pageUrl(sid),'https://steamcommunity.com/profiles/'+sid+'/achievements/1794680?l=english');
const fixture=appid=>'<script type="application/json">'+JSON.stringify({renderContext:{
 queryData:JSON.stringify({queries:[{state:{data:{appid,steamid:sid,
  achievements:{[id]:{unlocked:true,unlock_time:42},unknown:{unlocked:true}}}}}]})
}})+'</script>';
assert.throws(()=>steam.readPage(fixture(1),db.goals));
assert.deepEqual(steam.readPage(fixture(1794680),db.goals).done,{[id]:42});
const p=require('./logic.js')(db);
const done=i=>false;
assert.equal(p.goalMap.size,501);
assert.equal(db.adventure.length,81);
for(const r of db.recipes){
 const b=p.fresh();
 for(const [n,lv] of p.check(b,r).req){
   assert.ok(db.gear[n],n);
   assert.ok(lv>=1&&lv<=db.gear[n].max);
   b.items[n]=lv;
 }
 assert.ok(db.gear[r.out],r.out);
 if(!p.check(b,r).note)assert.ok(p.check(b,r).ready,r.out);
}
for(const g of db.goals){
 const b=p.nextRun(g,p.fresh(),done);
 assert.ok(db.chars[b.char]);
 assert.ok(db.stages[b.stage]||g.adv);
 for(const id of g.prereq)assert.ok(p.goalMap.has(id));
}
for(const c of Object.keys(db.chars)){
 const b=p.fresh(c,'Mad Forest');
 for(const n of db.chars[c].start)assert.ok(b.items[n],c);
 const a=p.advice(b,done);
 for(const s of a.picks)assert.ok(p.fit(b,s.n));
 assert.equal(p.advice(b,()=>true).goalsHere.length,0);
}
let b=p.fresh('Canio','Neo Galuga',11);
assert.equal(b.items['Fibonacci Spritz'],1);
assert.equal(p.advice(b,i=>i===4865).picks[0].n,'Outer Saboteur');
b.items['Fibonacci Spritz']=9;b.items['Outer Saboteur']=8;
assert.equal(p.evolve(b,p.byResult['Royal Flush']),false);
b.items['Outer Saboteur']=9;
assert.ok(p.evolve(b,p.byResult['Royal Flush']));
assert.equal(b.items['Royal Flush'],1);
assert.equal(b.items['Fibonacci Spritz'],undefined);
b=p.fresh('Richter Belmont','Ode to Castlevania',67);
assert.ok(!p.advice(b,done).goalsHere.some(g=>g.id===4366));
assert.ok(p.advice(b,i=>i===4127).goalsHere.some(g=>g.id===4366));
b.seals.push('Clover');assert.ok(!p.advice(b,done).picks.some(x=>x.n==='Clover'));
b=p.fresh('Julius Belmont','Ode to Castlevania',60);
assert.equal(p.advice(b,()=>true).picks[0].n,'Hollow Heart');
b.items['Vanitas Whip']=8;b.items['Hollow Heart']=1;
assert.ok(p.evolve(b,p.byResult['Aurablaster Tip']));
assert.ok(p.advice(b,done).goalsHere.some(g=>g.id===3613));
assert.ok(!p.advice(b,i=>i===3613).goalsHere.some(g=>g.id===3613));
console.log('Pass • '+db.goals.length+' goals, '+Object.keys(db.chars).length+' characters, '+db.recipes.length+' recipes, 81 Adventure checks.');
