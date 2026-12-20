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
  assert.ok(a.shopping.every(x=>!b.items[x.n]&&!b.history.includes(x.n)));
  assert.equal(new Set(a.shopping.map(x=>x.n)).size,a.shopping.length);
  const required=Object.keys(a.plan.gear).filter(n=>!b.items[n]);
  assert.deepEqual(a.shopping.map(x=>x.n).sort(),required.sort(),r.char+' missing gear');
  const items=[...new Set([...Object.keys(r.gear),...Object.keys(b.items)])];
  for(const [type,max] of [['weapon',r.slots],['passive',6],['arcana',3]])assert.ok(items.filter(n=>db.gear[n].type===type).length<=max);
 }
}
// Exercise every last-achievement scenario. A fully evidenced checklist or
// an outside-run action has no additional build to manufacture.
let individual=0,external=0;
for(const g of db.goals){
 const done=except(g.id),r=first(done,{goal:g.id});
 if(!r){
  assert.ok(g.kind==='Milestone'||g.adv||[3840,4357].includes(g.id)||
    db.families[g.id]&&!p.pendingLines(g.id,done).length,'Unroutable '+g.id);
  external++;continue
 }
 individual++;
 const b=p.buildPlan(r),a=p.advice(b,done);
 assert.deepEqual([...r.ids,...r.bonus],[g.id],g.name);
 assert.deepEqual([...a.goalsHere,...a.side].map(x=>x.id),[g.id],g.name);
 assert.deepEqual(a.blocked,[],g.name);
 for(const [n,lv] of Object.entries(r.gear))assert.ok(lv>0&&lv<=db.gear[n].max,g.name+' / '+n);
 for(const [k,v] of Object.entries(g.mode))assert.equal(b.settings[k],v,g.name);
 if(g.stage)assert.equal(b.stage,g.stage,g.name);
 if(g.people.length)assert.ok(g.people.includes(b.char),g.name);
}
assert.equal(individual+external,501);
assert.deepEqual(db.goals.filter(g=>g.adv).map(g=>g.id),[1816,1817,2570,3600]);
for(const pair of [[778,783],[1819,1820],[1555,1564],[1032,1292],[1033,1292]]){
 const r=first(except(...pair));
 assert.deepEqual(sorted(r.ids),sorted(pair));
 if(pair.includes(1564)){
  assert.equal(r.char,'Eleanor Uziron');
  assert.ok(r.outputs.includes('SpellStrom'));
 }
}
for(const [c,n,id] of [['Tsunanori Mido','Splashers',4379],['Bonnie Blair','Kick',4383],
 ['Formina Franklyn','Eagle Gun',4611],['Diva No. 5','Twin Dragon',4615],['Siugnas','Sanguine Star',4622]]){
 assert.ok(!p.starts(c,except(id)).flat().includes(n));
 assert.ok(p.starts(c,complete).flat().includes(n));
 const weaponGoal=p.source(n),done=except(id,weaponGoal);
 for(const r of p.bestRuns(done))assert.ok(r.char!==c||!r.start.includes(n));
}
assert.ok(first(except(4636,4615,4614),{goal:4636}).ids.includes(4615));
for(const [id,count] of [[4636,11],[4637,7]]){
 const done=except(id),r=first(done,{goal:id,seals:['Fleuret']});
 assert.equal(new Set(r.learn.map(n=>p.techs[n])).size,count);
 assert.ok(!r.gear.Fleuret);
 assert.ok(r.learn.every(n=>p.techs[n]&&(r.gear[n]||r.outputs.includes(n))));
 assert.deepEqual(p.advice(p.buildPlan(r),done).plan.learn,r.learn);
 assert.ok(!first(done,{goal:id,slots:1}));
}
assert.ok(p.prereq(at(1293),except(1280)).includes(1280));
for(const id of [797,1029,1035,1045]){
 const route=first(except(id,1295),{goal:id});
 assert.equal(route.settings.Endless,false);
 for(const n of ['Clock Lancet','Laurel'])assert.equal(route.gear[n],db.gear[n].max);
 assert.equal(first(except(id)).settings.Endless,true);
}
r=first(except(1821));
assert.equal(r.slots,1);
assert.equal(r.gear['Empty Tome'],5);
assert.equal(r.settings.Arcanas,true);
let guidance=p.advice(p.buildPlan(r),except(1821));
assert.ok(guidance.pickups.some(x=>x.how==='Arcana selection'));
assert.ok(guidance.picks.every(x=>db.gear[x.n].type!=='arcana'));
assert.ok(!first(except(1821),{seals:['Empty Tome']}));
assert.equal(first(except(2569)).char,'Queen Sigma');
for(const id of [4890,4895,5377])assert.ok(p.prereq(at(id),except(1819)).includes(1819));
assert.equal(p.source('Amimic'),4892);
assert.equal(p.source('Everything to Lose'),5377);
assert.deepEqual(first(except(4894)).gear,{Garneton:8,Spinach:5});
assert.equal(first(except(4888)).gear['Parm Aegis'],db.gear['Parm Aegis'].max);
assert.equal(first(except(5377)).settings.Inverse,true);
assert.equal(first(except(4881,4876),{goal:4881}).stage,'The Lycaeum');
b=p.buildPlan(first(except(4881,4883)));
delete b.items['Penshin Fatcha'];b.items['Tonno Subito']=1;
assert.equal(p.advice(b,except(4881,4883)).plan.gear['Tonno Subito'],6);
assert.deepEqual(p.advice(b,except(4881,4883)).shopping,[]);
const six=except(1036);
b=p.buildPlan(first(six));
const allGear=p.advice(b,six).shopping;
assert.ok(allGear.length>3);
assert.ok(allGear.every(x=>!b.items[x.n]));
b.items[allGear[0].n]=1;
assert.ok(!p.advice(b,six).shopping.some(x=>x.n===allGear[0].n));
b=p.fresh('Antonio Belpaese','Mad Forest');
b.recipe='Bloody Tear';
assert.deepEqual(p.advice(b,complete).shopping.map(x=>x.n),['Hollow Heart']);
b.items['Hollow Heart']=1;
assert.equal(p.advice(b,complete).shopping.length,0);
assert.equal(p.check(b,p.byResult['Bloody Tear']).ready,false);
b.items.Whip=8;
assert.equal(p.check(b,p.byResult['Bloody Tear']).ready,true);
assert.equal(p.lineSource('Bloody Tear',have(283)),283);
assert.ok(!p.lineDone('Bloody Tear',have(258)));
assert.ok(p.lineDone('Thunderbolt Spear',have(3842)));
assert.ok(p.lineDone('Wrecking Ball',have(3842)));
const lateSpells=[3850,4103,4104,4105,4357];
r=first(except(...lateSpells,4127),{goal:3850});
assert.ok(r.ids.includes(4127));assert.equal(r.char,'Richter Belmont');
assert.equal(r.stage,'Ode to Castlevania');
assert.ok(!r.ids.includes(3850));
r=first(except(...lateSpells),{goal:3850});
assert.ok(r.ids.includes(3850)&&r.ids.includes(4357));
assert.ok(!r.bonus.includes(3850));
assert.equal(p.method('Hex',p.fresh('','Ode to Castlevania'),except(4105)),'Boss drop');
assert.equal(p.method('Hex',p.fresh('','Ode to Castlevania'),except(4105,4127)),'');
r=first(except(3842),{slots:1});
assert.ok(r.bonus.includes(3842)&&!r.ids.includes(3842));
assert.ok(first(except(3842),{slots:1,lines:[r.steps[0][1]]}).ids.includes(3842));
assert.equal(first(except(3843,3610),{goal:3843}).char,'Shanoa');
assert.ok(first(except(3843,3610),{goal:3843,lines:[p.partKey('Shanoa')]}).ids.includes(3610));
console.log('Passed',db.goals.length,'nodes,',Object.keys(db.chars).length,'characters,',db.recipes.length,'recipes,',samples,'generated runs,',individual,'individual builds and',external,'outside-run or evidenced goals.');
