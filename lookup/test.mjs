import assert from 'node:assert/strict';
import app from './worker.mjs';
const allowed='https://mykdev.github.io';
const digits='1'.repeat(17);
const endpoint='https://example.net/api/profile';
const query=(body,origin=allowed,path=endpoint,method='POST')=>app.fetch(new Request(path,
  {method,headers:{origin,'Content-Type':'text/plain'},body:method==='POST'?body:undefined}));
const fixture=(appid=1794680)=>'<script>'+JSON.stringify({renderContext:{queryData:JSON.stringify({queries:[
  {appid,groups:[{achievements:[{internal_key:47},{internal_key:48},{internal_key:49,archived:true}]}]},
  {appid,steamid:digits,achievements:{47:{unlocked:true,unlock_time:8},48:{unlocked:false},49:{unlocked:true}}},
  {public_data:{steamid:digits,persona_name:'Gamer',other_field:'private'}}].map(data=>({state:{data}}))})}})+'</script>';
let calls=[];
globalThis.fetch=async(url,init)=>{calls.push(url);assert.ok(!init.headers.cookie);return new Response(fixture())};
for(const id of ['bad/id','http://example.org','bad id','', 'x'.repeat(100)])assert.equal((await query(id)).status,400);
assert.equal((await query('a','https://example.net')).status,403);
assert.equal((await query(null,allowed,endpoint,'GET')).status,405);
assert.equal((await query('a',allowed,endpoint+'?id=a')).status,404);
assert.equal((await query(null,allowed,endpoint,'OPTIONS')).status,204);
assert.equal(calls.length,0);
const response=await query('test-user');
assert.equal(response.status,200);
assert.equal(response.headers.get('access-control-allow-origin'),allowed);
assert.match(response.headers.get('cache-control'),/no-store/);
const obj=await response.json();
assert.deepEqual(obj.done,{'47':8});
assert.deepEqual(Object.keys(obj).sort(),['at','done','name','sid']);
assert.equal(obj.name,'Gamer');
assert.equal(calls[0],'https://steamcommunity.com/id/test-user/achievements/1794680?l=english');
assert.equal((await query(digits)).status,200);
assert.equal(calls[1],'https://steamcommunity.com/profiles/'+digits+'/achievements/1794680?l=english');
assert.equal((await query('2'.repeat(17))).status,422);
globalThis.fetch=async()=>new Response(fixture(999));
assert.equal((await query('test')).status,422);
globalThis.fetch=async()=>new Response('private');
assert.equal((await query('test')).status,422);
globalThis.fetch=async()=>new Response('',{status:429});
assert.equal((await query('test')).status,429);
globalThis.fetch=async()=>Response.redirect('https://example.com/');
assert.equal((await query('test')).status,422);
console.log('Public profile filtering, CORS, redirects, identity matching and failure states passed.');
