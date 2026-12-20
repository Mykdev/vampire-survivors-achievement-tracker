const assert=require('node:assert/strict');
const db=require('./catalog.json');
const steam=require('./steam.js');
assert.equal(steam.profileId('https://steamcommunity.com/id/sample_name/'), 'sample_name');
assert.throws(()=>steam.profileId('https://example.org/id/sample_name/'));
assert.throws(()=>steam.profileId('javascript:alert(1)'));
const sid='1'.repeat(17),id=db.goals[0].id;
assert.equal(steam.pageUrl(sid),'https://steamcommunity.com/profiles/'+sid+'/achievements/1794680?l=english');
assert.equal(steam.profileId('https://steamcommunity.com/id/test_name/achievements/1794680?l=english'),'test_name');
assert.equal(steam.profileId(steam.pageUrl(sid)),sid);
assert.throws(()=>steam.profileId('https://steamcommunity.com.example.com/id/test'));
assert.throws(()=>steam.profileId('https://steamcommunity.com/profiles/invalid'));
assert.throws(()=>steam.validate({sid,done:{}},'2'.repeat(17),db.goals));
assert.throws(()=>steam.validate({sid,done:{unknown:123}},sid,db.goals));
assert.throws(()=>steam.validate({sid,done:[]},sid,db.goals));
assert.deepEqual(steam.validate({sid,done:{[id]:42,unknown:55}},sid,db.goals).done,{[id]:42});
assert.deepEqual(steam.validate({sid,done:{}},'test',db.goals).done,{});
// No route records or player data are needed to construct a dependency graph.
delete db.routes;
const p=require('./logic.js')(db);
const empty=()=>false,complete=()=>true;
const except=(...left)=>i=>!left.includes(i),have=(...ids)=>i=>ids.includes(i);
const at=id=>p.goalMap.get(id);
const sorted=a=>[...a].sort((x,y)=>x-y);
const first=(done,opts)=>p.bestRuns(done,opts)[0];
assert.equal(p.goalMap.size,501);
assert.equal(db.adventure.length,81);
const graph=p.progress(empty);
assert.equal(graph.depth.size,db.goals.length);
for(const g of db.goals){
 assert.ok(!g.stage||db.stages[g.stage],g.id);
 assert.ok(g.people.every(c=>db.chars[c]),g.id);
 assert.ok(g.targets.every(n=>db.gear[n]),g.id);
 assert.ok(!g.prereq.includes(g.id));
 assert.ok(g.prereq.every(i=>at(i).children.includes(g.id)));
 assert.ok(g.access.every(a=>a.options.length));
 const path=graph.path(g.id);
 assert.equal(path.at(-1),g.id);
 assert.equal(graph.depth.get(path[0]),1);
 assert.equal(path.length,graph.depth.get(g.id));
}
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
for(const c of Object.keys(db.chars)){
 const b=p.fresh(c,'Mad Forest');
 for(const n of db.chars[c].start)assert.ok(b.items[n],c);
 const a=p.advice(b,empty);
 for(const s of a.picks)assert.ok(p.fit(b,s.n));
 assert.deepEqual(p.advice(b,complete).picks,[]);
}
assert.deepEqual(p.bestRuns(complete),[]);
assert.equal(first(empty).stage,'Mad Forest');
assert.equal(first(empty,{goal:1555}).stage,'Mad Forest');
assert.ok(first(empty,{goal:1555}).ids.includes(280));
assert.deepEqual(p.prereq(at(530),empty),[280]);
assert.deepEqual(p.prereq(at(775),empty),[530]);
assert.deepEqual(p.prereq(at(1038),empty),[775]);
assert.ok(p.prereq(at(1025),have(278,279,531)).length);
assert.deepEqual(p.prereq(at(1025),have(278,279,531,773)),[]);
assert.deepEqual(p.prereq(at(1286),have(1033)),[]);
assert.deepEqual(p.prereq(at(1286),have(1032)),[]);
assert.deepEqual(p.prereq(at(4632),except(4381)),[]);
assert.ok(p.prereq(at(4632),except(4381,4609)).length);
assert.ok(!p.prereq(at(4880),except(4880)).includes(4880));
assert.ok(p.prereq(at(2567),except(2566)).includes(2566));
const foscari=[1544,1545,1546,1547,1548,1549,1550,1551,1552,1553,1554,1555];
for(const [c,s,ids] of [
 [null,'Lake Foscari',[1544]],['Eleanor Uziron',null,[1545,1546,1547,1548]],
 ['Maruto Cuts',null,[1549,1550]],['Keitha Muort','Lake Foscari',[1551,1552,1553]],
 ['Maruto Cuts','Abyss Foscari',[1554]],['Eleanor Uziron','Abyss Foscari',[1555]]
]){
 const done=except(...foscari),r=first(done);
 assert.deepEqual(sorted(r.ids),ids);
 if(c)assert.equal(r.char,c);
 if(s)assert.equal(r.stage,s);
 if(c==='Eleanor Uziron'){
  const a=p.advice(p.buildPlan(r),done);
  assert.ok(!a.picks.some(x=>x.n==='SpellStream'||x.n==='SpellStrike'));
  assert.ok(a.pickups.some(x=>x.n==='SpellStream'&&x.how==='Character gift'));
 }
 foscari.splice(0,ids.length);
}
const mixed=except(3346,3347,3348,4869,4870,4871,4872,3586);
let r=first(mixed);
assert.equal(r.char,'Canio');
assert.equal(r.stage,'Neo Galuga');
assert.deepEqual(sorted(r.ids),[3346,4869,4870]);
assert.ok(r.bonus.includes(3586)&&!r.ids.includes(3586));
let b=p.buildPlan(r);
assert.equal(p.advice(b,mixed).picks[0].n,'Outer Saboteur');
b.items['Fibonacci Spritz']=9;b.items['Outer Saboteur']=8;
assert.equal(p.evolve(b,p.byResult['Royal Flush']),false);
b.items['Outer Saboteur']=9;
assert.ok(p.evolve(b,p.byResult['Royal Flush']));
assert.equal(b.items['Royal Flush'],1);
assert.equal(b.items['Fibonacci Spritz'],undefined);
assert.ok(!p.advice(b,mixed).picks.some(x=>x.n==='Fibonacci Spritz'));
assert.ok(!first(except(4870),{seals:['Royal Flush']}));
assert.ok(!first(except(4870),{seals:['Outer Saboteur']}));
assert.ok(!first(except(4870),{seals:['Fibonacci Spritz']}));
assert.ok(!first(except(1548),{slots:2}));
assert.equal(first(except(4889),{seals:['Whip']}).stage,'Biggus Discus');
assert.deepEqual(first(except(4869)).gear,{'Fibonacci Spritz':6});
assert.ok(!first(except(4870,4872)).ids.includes(4870)||!first(except(4870,4872)).ids.includes(4872));
r=first(except(4884,1053));
assert.equal(r.stage,'Boss Rash');
assert.equal(r.settings.Inverse,true);
assert.equal(r.settings['Random Events'],true);
assert.equal(r.settings['Random Level Ups'],true);
assert.equal(r.settings.Endless,false);
assert.deepEqual(sorted(r.ids),[1053,4884]);
b=p.buildPlan(r);b.settings.Inverse=false;b.focus=[4884];
assert.ok(!p.advice(b,except(4884)).goalsHere.length);
r=first(except(2591));assert.deepEqual(r.start,[]);assert.equal(r.stage,'Green Acres');
assert.ok(!first(except(4638,4639)).ids.every(i=>![4638,4639].includes(i)));
assert.equal(first(except(4638,4639)).ids.length,1);
assert.equal(first(except(4636)).start[0],'Twin Dragon');
assert.equal(first(except(4637)).start[0],'Super Missile');
assert.equal(first(except(3843)).ids.length,0);
assert.equal(first(except(3843),{lines:[p.partKey('Juste Belmont')]}).char,'Shanoa');
b=p.fresh('Richter Belmont','Ode to Castlevania');b.focus=[4366];
assert.ok(!p.advice(b,except(4127,4366)).goalsHere.some(g=>g.id===4366));
assert.ok(p.advice(b,except(4366)).goalsHere.some(g=>g.id===4366));
b.seals.push('Clover');assert.deepEqual(p.advice(b,except(4366)).picks,[]);
b=p.fresh('Julius Belmont','Ode to Castlevania');
assert.deepEqual(p.advice(b,complete).picks,[]);
b.items['Vanitas Whip']=8;b.items['Hollow Heart']=1;
assert.ok(p.evolve(b,p.byResult['Aurablaster Tip']));
assert.ok(p.advice(b,except(3613)).goalsHere.some(g=>g.id===3613));
b.stage='Mad Forest';b.focus=[3613];
assert.ok(!p.advice(b,except(3613)).goalsHere.length);
b=p.fresh('Antonio Belpaese','Mad Forest');
for(const n of ['Armor','Spinach','Crown','Clover','Duplicator','Bracer'])b.items[n]=1;
assert.deepEqual(p.advice(b,except(283)).picks,[]);
assert.deepEqual(p.advice(b,except(1817,3600)).goalsHere,[]);
assert.equal(first(except(1036)).outputs.length,6);
let samples=0;
for(const done of [empty,have(280,778,1544),i=>i<3000,i=>i%2===0,i=>i%3!==0,mixed,complete]){
 const runs=p.bestRuns(done);
 for(const r of runs){
  samples++;
  const all=[...r.ids,...r.bonus],gate=p.charGate(r.char),map=p.stageGate(r.stage);
  assert.ok(!gate||done(gate));assert.ok(!map||done(map));
  assert.equal(new Set(all).size,all.length);
  assert.ok(all.every(i=>!done(i)));
  const b=p.buildPlan(r),a=p.advice(b,done);
  assert.deepEqual(sorted(r.ids),sorted(a.goalsHere.map(g=>g.id)),r.char+' '+r.stage);
  assert.ok(a.picks.every(x=>x.ids.length&&x.ids.every(i=>all.includes(i)&&!done(i))&&p.fit(b,x.n)));
  const items=[...new Set([...Object.keys(r.gear),...Object.keys(b.items)])];
  for(const [type,max] of [['weapon',r.slots],['passive',6],['arcana',3]])assert.ok(items.filter(n=>db.gear[n].type===type).length<=max);
 }
}
console.log('Passed',db.goals.length,'nodes,',Object.keys(db.chars).length,'characters,',db.recipes.length,'recipes and',samples,'generated run checks.');
