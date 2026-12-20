import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {webcrypto} from 'node:crypto';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import app from './worker.mjs';
import second from './worker.mjs?another-instance';

globalThis.crypto??=webcrypto;
let time=1800000000000;
Date.now=()=>time;
const sql=spawn(process.platform==='win32'?'python':'python3',['-u',fileURLToPath(new URL('./test-db.py',import.meta.url))],
  {stdio:['pipe','pipe','inherit']});
const queue=[];
createInterface({input:sql.stdout}).on('line',l=>{
 const next=queue.shift(),value=JSON.parse(l);
 if(value.error){next.reject(Error(value.error));return}
 next.resolve(value);
});
sql.on('exit',()=>{for(const task of queue)task.reject(Error('SQLite stopped'))});
const DB={
 prepare(sql){return {bind:(...params)=>({sql,params})}},
 batch(items){return new Promise((resolve,reject)=>{
  queue.push({resolve,reject});sql.stdin.write(JSON.stringify(items)+'\n');
 })}
};
const env={DB,NIGHTFALL_RATE_KEY:'only-for-synthetic-test-clients'};
const allowed='https://mykdev.github.io';
const digits='1'.repeat(17);
const endpoint='https://example.net/api/profile';
const client='192.0.2.1';
const query=(body,{ip=client,origin=allowed,path=endpoint,method='POST',worker=app,config=env,headers={}}={})=>{
 const h=new Headers({...headers,origin,'Content-Type':'text/plain'});
 if(ip)h.set('CF-Connecting-IP',ip);
 return worker.fetch(new Request(path,{method,headers:h,body:method==='POST'?body:undefined}),config);
};
const fixture=(appid=1794680)=>'<script>'+JSON.stringify({renderContext:{queryData:JSON.stringify({queries:[
  {appid,groups:[{achievements:[{internal_key:47},{internal_key:48},{internal_key:49,archived:true}]}]},
  {appid,steamid:digits,achievements:{47:{unlocked:true,unlock_time:8},48:{unlocked:false},49:{unlocked:true}}},
  {public_data:{steamid:digits,persona_name:'Gamer',other_field:'private'}}].map(data=>({state:{data}}))})}})+'</script>';
let calls=[];
const upstream=async(url,init)=>{
 calls.push(url);
 assert.ok(!init.headers.cookie);
 assert.equal(init.redirect,'manual');
 return new Response(fixture());
};
const cache=new Map();
globalThis.caches={default:{
 async match(r){return cache.get(r.url)?.clone()},
 async put(r,response){assert.equal(response.headers.get('Cache-Control'),'max-age=30');cache.set(r.url,response)}
}};
globalThis.fetch=upstream;
try {
 for(const id of ['bad/id','http://example.org','bad id','', 'x'.repeat(100)])assert.equal((await query(id)).status,400);
 assert.equal((await query('a',{origin:'https://example.net'})).status,403);
 assert.equal((await query(null,{method:'GET'})).status,405);
 assert.equal((await query('a',{path:endpoint+'?id=a'})).status,404);
 assert.equal((await query(null,{method:'OPTIONS'})).status,204);
 assert.equal((await query('a',{ip:'',headers:{'X-Forwarded-For':client}})).status,503);
 assert.equal((await query('a',{config:{...env,DB:null}})).status,503);
 assert.equal((await query('a',{config:{...env,NIGHTFALL_RATE_KEY:''}})).status,503);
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
 assert.equal((await query(digits,{worker:second})).status,200);
 assert.equal((await query('test-user')).status,200);
 assert.equal(calls.length,1,'SteamID alias should share the vanity lookup');
 assert.ok([...cache.keys()].every(k=>!k.includes('test-user')&&!k.includes(digits)));
 time+=30000;
 assert.equal((await query(digits)).status,200);
 assert.equal(calls.length,2);
 assert.equal(calls[1],'https://steamcommunity.com/profiles/'+digits+'/achievements/1794680?l=english');
 assert.equal((await query('2'.repeat(17))).status,422);
 const rows=async()=> (await DB.batch([DB.prepare('SELECT * FROM lookup_limits').bind()]))[0].results;
 const previous=await rows();
 assert.equal(previous.length,1);
 assert.deepEqual(Object.keys(previous[0]).sort(),['client_tag','hits','minute']);
 assert.equal(previous[0].hits,5);
 assert.match(previous[0].client_tag,/^[a-f0-9]{64}$/);
 time+=30000;
 globalThis.fetch=async()=>new Response(fixture(999));
 assert.equal((await query('test')).status,422);
 assert.equal((await rows()).length,1);
 assert.notEqual((await rows())[0].client_tag,previous[0].client_tag);
 globalThis.fetch=async()=>new Response('private');
 assert.equal((await query('test')).status,422);
 globalThis.fetch=async()=>new Response('',{status:429});
 assert.equal((await query('test')).status,429);
 globalThis.fetch=async()=>Response.redirect('https://example.com/');
 assert.equal((await query('test')).status,422);
 globalThis.fetch=upstream;
 assert.equal((await query('test')).status,200,'Errors must not enter the cache');
 // Simulate independent worker instances sharing one DB, including cached responses.
 time+=60000;
 const parallel=await Promise.all(Array.from({length:16},(_,i)=>query('test',
   {worker:i%2?app:second,headers:{'X-Forwarded-For':'192.0.2.'+(i+5)}})));
 assert.equal(parallel.filter(x=>x.status===200).length,10);
 assert.equal(parallel.filter(x=>x.status===429).length,6);
 assert.equal((await rows())[0].hits,10);
 time+=47000;
 const stop=await query('other');
 assert.equal(stop.status,429);
 assert.equal(stop.headers.get('Retry-After'),'13');
 assert.match(stop.headers.get('Access-Control-Expose-Headers'),/Retry-After/);
 const many=await Promise.all(Array.from({length:115},(_,i)=>query('test',
   {ip:'2001:db8::'+(i+1).toString(16),worker:i%2?app:second})));
 assert.equal(many.filter(x=>x.status===200).length,110);
 assert.equal(many.filter(x=>x.status===429).length,5);
 assert.equal((await rows()).reduce((n,row)=>n+row.hits,0),120);
 const before=calls.length;
 assert.equal((await query('uncached',{ip:'198.51.100.9'})).status,429);
 assert.equal(calls.length,before,'Global limit must stop requests to Steam');
 time+=13000;
 assert.equal((await query('uncached')).status,200);
 assert.equal((await rows()).length,1);
 assert.equal(calls.length,before+1);
 assert.equal((await query('uncached',{config:{...env,DB:{batch:async()=>{throw Error()}}}})).status,503);
 console.log('Passed SQLite quotas, concurrency, expiry, cache, errors, profile matching, CORS and redirects.');
}finally{sql.stdin.end()}
