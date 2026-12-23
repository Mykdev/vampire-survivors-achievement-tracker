'use strict';
const assert=require('node:assert/strict');
const db=require('./catalog.json');
const p=require('./logic.js')(db);
const book=require('./evolutions.js')(db,p);
const have=(...ids)=>id=>ids.includes(id);
const snapshot=(items={},seals=[],history=[])=>book.snapshot({...p.fresh(),items,seals,history},have());
const empty=snapshot();
const find=(data,n)=>data.rows.find(e=>e.r.out===n);
const names=rows=>rows.map(e=>e.r.out);
const select=(options,data=empty)=>book.select(data,options);
const recipes=db.recipes;
const results=new Set(recipes.map(r=>r.out));

assert.equal(results.size,recipes.length);
for(const order of ['build','fewest','weapon','result','set','pack','passive']){
 const {rows,sections}=select({order});
 assert.equal(rows.length,recipes.length);
 assert.deepEqual(new Set(names(rows)),results);
 assert.deepEqual(names([...sections.values()].flat()),names(rows));
}
const before=names(empty.rows);
const full=select({order:'passive'});
for(const passive of book.passives){
 const expected=recipes.filter(r=>Object.hasOwn(r.p,passive)).map(r=>r.out);
 const {rows,sections}=select({passive,order:'passive'});
 assert.deepEqual(new Set(names(rows)),new Set(expected));
 assert.equal(full.passCounts.get(passive),expected.length);
 assert.deepEqual([...sections.keys()],[passive]);
}
assert.equal(select({passive:'none'}).rows.length,recipes.filter(r=>!Object.keys(r.p).length).length);
for(const s of book.sets){
 assert.deepEqual(new Set(names(select({set:s.id}).rows)),new Set(s.names));
 for(const pack of book.packs){
  const expected=s.names.filter(n=>(db.gear[n].dlc||'Base Game')===pack);
  assert.deepEqual(new Set(names(select({set:s.id,pack}).rows)),new Set(expected));
  assert.equal(select({set:s.id}).packCounts[pack],expected.length);
 }
}
for(const [type,test] of Object.entries({
 gift:e=>!!e.r.gift,union:e=>e.r.w.length>1&&!e.r.gift,chain:e=>p.chain(e.r.out).length>1,
 max:e=>Object.values(e.r.p).some(Boolean)
})){
 assert.deepEqual(new Set(names(select({type}).rows)),new Set(names(empty.rows.filter(test))));
}
assert.deepEqual(names(empty.rows),before);
assert.ok(find(select({query:'Antonio Whip'}),'Bloody Tear'));
assert.ok(find(select({query:'tirajisu'}),'Phieraggi'));
assert.equal(select({query:'not-a-real-item'}).rows.length,0);

const started=snapshot({Whip:1});
assert.deepEqual(find(started,'Bloody Tear').missing,['Hollow Heart']);
assert.equal(select({order:'build'},started).rows[0].r.out,'Bloody Tear');
assert.ok(find(select({status:'one'},started),'Bloody Tear'));
assert.equal(find(empty,'Alucard Shield').one,false);
const held=snapshot({Whip:1,'Hollow Heart':1});
assert.deepEqual(find(held,'Bloody Tear').missing,[]);
assert.equal(find(held,'Bloody Tear').ready,false);
assert.equal(find(held,'Bloody Tear').one,false);
const ready=snapshot({Whip:8,'Hollow Heart':1});
assert.ok(find(select({status:'ready'},ready),'Bloody Tear'));
assert.equal(select({order:'fewest'},ready).rows[0].r.out,'Bloody Tear');
const sealed=snapshot({Whip:8,'Hollow Heart':1},['Bloody Tear']);
assert.equal(find(sealed,'Bloody Tear').ready,false);
assert.deepEqual(find(select({status:'sealed'},sealed),'Fuwalafuwaloo').blocked,['Bloody Tear']);
const intermediate=snapshot({'Bloody Tear':1},['Whip'],['Whip']);
const next=find(intermediate,'Fuwalafuwaloo');
assert.deepEqual(next.missing,['Vento Sacro']);
assert.deepEqual(next.blocked,[]);
assert.equal(next.pending.length,1);
assert.equal(find(intermediate,'Bloody Tear').obtained,true);
assert.equal(find(intermediate,'Bloody Tear').match,false);

const user=book.snapshot(p.fresh(),have(283,1032),['NO FUTURE','Bloody Tear']);
assert.equal(find(user,'Bloody Tear').proof,283);
assert.equal(find(user,'Infinite Corridor').proof,1032);
assert.equal(find(user,'NO FUTURE').proof,null);
assert.equal(user.progress.find(s=>s.id==='3849').checked,2);
const checked=select({set:'3849',status:'checked'},user);
assert.equal(checked.rows.length,2);
assert.equal(checked.counts.unchecked,14);
const completed=book.snapshot(p.fresh(),have(3849));
assert.equal(select({set:'3849',status:'unchecked'},completed).rows.length,0);
assert.equal(find(completed,'Bloody Tear').openGoals.some(g=>g.id===3849),false);
assert.equal(find(empty,'Bloody Tear').confirmed,false);

const gift={...p.fresh(),items:{'Vol Luminatio':3}};
assert.equal(p.check(gift,p.byResult.Universitas).ready,false);
gift.items['Vol Umbra']=3;
assert.equal(p.evolve(gift,p.byResult.Universitas),true);
assert.deepEqual(gift.items,{'Vol Luminatio':3,'Vol Umbra':3,Universitas:1});
console.log('Passed evolution browsing, '+results.size+' recipes, '+book.passives.length+' passives, '+book.sets.length+' sets, '+book.packs.length+' content groups, build states and collection evidence.');
