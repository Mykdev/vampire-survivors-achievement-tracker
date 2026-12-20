// Only public Vampire Survivors achievements. No Steam credentials or persistent profile storage.
const DASHBOARD = 'https://mykdev.github.io';
const COMMUNITY = 'https://steamcommunity.com';
const APP_ID = 1794680;
const profilePath = /^\/(?:id\/[a-zA-Z0-9_-]{1,64}|profiles\/\d{17})(?:\/achievements\/1794680)?\/?$/;
const steamID = /^\d{17}$/;

function json(status, body, origin, retryAfter) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, private',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Vary': 'Origin'
  });
  if (retryAfter) headers.set('Retry-After',String(retryAfter));
  if (origin === DASHBOARD) {
    headers.set('Access-Control-Allow-Origin', DASHBOARD);
    headers.set('Access-Control-Expose-Headers','Retry-After');
    headers.set('Access-Control-Allow-Methods','POST, OPTIONS');
    headers.set('Access-Control-Allow-Headers','Content-Type');
  }
  return new Response(body === null ? null : JSON.stringify(body), {status,headers});
}

async function textLimit(stream, max) {
  if (!stream) return '';
  const reader=stream.getReader(), decoder=new TextDecoder();
  let text='', bytes=0;
  while (true) {
    const {done,value}=await reader.read();
    if(done) return text+decoder.decode();
    bytes+=value.byteLength;
    if(bytes>max) {
      await reader.cancel();
      throw new Error('Limit');
    }
    text+=decoder.decode(value,{stream:true});
  }
}

function extract(html, requested) {
  for (const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/ig)) {
    if (!match[1].includes('queryData')) continue;
    let rows;
    try {
      const raw=JSON.parse(match[1])?.renderContext?.queryData;
      const data=typeof raw==='string'?JSON.parse(raw):raw;
      rows=data.queries.map(q=>q?.state?.data).filter(Boolean);
    } catch { continue; }
    const stats=rows.find(r=>r.appid===APP_ID && typeof r.steamid==='string' && steamID.test(r.steamid)
      && r.achievements && typeof r.achievements==='object' && !Array.isArray(r.achievements));
    if(!stats || (steamID.test(requested) && requested!==stats.steamid)) continue;
    const schema=rows.find(r=>r.appid===APP_ID && Array.isArray(r.groups) && r.groups.length);
    if(!schema)continue;
    const sid=stats.steamid;
    const name=rows.find(r=>r.public_data?.steamid===sid)?.public_data?.persona_name;
    const done={};
    let total=0;
    for(const group of schema.groups){
      if(group.archived||group.developeronly||!Array.isArray(group.achievements)) continue;
      for (const entry of group.achievements){
        const id=entry.internal_key;
        if(entry.archived||!Number.isSafeInteger(id)||id<0)continue;
        total++;
        const a=stats.achievements[id];
        if(a?.unlocked===true||a?.unlocked===1) done[id]=Number.isSafeInteger(a.unlock_time)&&a.unlock_time>0?a.unlock_time:1;
      }
    }
    if(total>0)return {sid,name:typeof name==='string' && name ? name.slice(0,80) : sid,done,at:Math.floor(Date.now()/1000)};
  }
  return null;
}

async function steamLookup(id) {
  const kind=steamID.test(id)?'profiles':'id';
  let url=new URL(COMMUNITY+'/'+kind+'/'+id+'/achievements/'+APP_ID+'?l=english');
  const signal=AbortSignal.timeout(14500);
  for(let n=0;n<3;n++){
    const upstream=await fetch(url.href,{
      headers:{'Accept':'text/html','Accept-Language':'en-US,en;q=0.9','User-Agent':'Mozilla/5.0 (compatible; NightfallTracker/1.0)'},
      redirect:'manual',signal
    });
    if([301,302,303,307,308].includes(upstream.status) && upstream.headers.has('location')){
      const next=new URL(upstream.headers.get('location'),url);
      if (next.origin!==COMMUNITY || next.username || next.password || !profilePath.test(next.pathname))return null;
      url=new URL(COMMUNITY+next.pathname+'?l=english');
      continue;
    }
    if(upstream.status===429)throw new Error('Rate limit');
    if(upstream.status===403||upstream.status===404)return null;
    if(!upstream.ok)throw new Error('Upstream');
    return extract(await textLimit(upstream.body,4000000),id);
  }
  return null;
}

const WINDOW_MS=60_000, PER_IP=10, GLOBAL=120, CACHE_SECONDS=30;
const encoder=new TextEncoder();
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');

// A single statement checks both budgets and spends one unit or none.
// D1 runs the three statements in one transaction, shared across all locations.
const spendSQL=`INSERT INTO lookup_limits (minute,client_tag,hits)
 SELECT ?1,?2,1
 WHERE (SELECT COALESCE(SUM(hits),0) FROM lookup_limits WHERE minute=?1) < ?3
 ON CONFLICT(minute,client_tag) DO UPDATE SET hits=hits+1 WHERE hits < ?4
 RETURNING hits`;
const denied=new Map();
let fullMinute=-1;
async function admit(request,env){
 const minute=Math.floor(Date.now()/WINDOW_MS);
 const wait=()=>Math.max(1,Math.ceil(((minute+1)*WINDOW_MS-Date.now())/1000));
 if(minute===fullMinute)return wait();
 // Only the edge supplies the client address. Never trust a submitted forwarding chain.
 const ip=request.headers.get('CF-Connecting-IP');
 if(!env?.DB||!env.NIGHTFALL_RATE_KEY||!ip||ip.length>64||!/^[a-f\d:.]+$/i.test(ip))
  throw Error('Missing rate limit configuration or client address');
 const key=await crypto.subtle.importKey('raw',encoder.encode(env.NIGHTFALL_RATE_KEY),
   {name:'HMAC',hash:'SHA-256'},false,['sign']);
 const tag=hex(await crypto.subtle.sign('HMAC',key,encoder.encode(minute+'|'+ip)));
 // Only denials may be decided locally. An allowed request must always reserve a slot.
 for(const [token,until] of denied)if(until<minute)denied.delete(token);
 if(denied.get(tag)===minute)return wait();
 const db=env.DB;
 const [,spend,total]=await db.batch([
   db.prepare('DELETE FROM lookup_limits WHERE minute < ?1').bind(minute),
   db.prepare(spendSQL).bind(minute,tag,GLOBAL,PER_IP),
   db.prepare('SELECT COALESCE(SUM(hits),0) AS used FROM lookup_limits WHERE minute=?1').bind(minute)
 ]);
 const used=total.results[0].used;
 if(!Number.isInteger(used)||!Array.isArray(spend.results))throw Error('No quota result');
 if(used>=GLOBAL)fullMinute=minute;
 const hits=spend.results[0]?.hits;
 if(hits===PER_IP||!hits)denied.set(tag,minute);
 return hits?0:wait();
}

// Store only successful public results. No Steam data or address goes into D1.
const recent=new Map(),pending=new Map();
function fresh(data,id){
 const age=Date.now()/1000-data?.at;
 return age>=0&&age<CACHE_SECONDS&&steamID.test(data.sid)&&(!steamID.test(id)||id===data.sid);
}
function remember(id,data){
 for(const name of new Set([id,data.sid])){
  if(recent.size>=GLOBAL*2)recent.delete(recent.keys().next().value);
  recent.set(name,data);
 }
}
async function edgeKey(origin,id){
 const digest=hex(await crypto.subtle.digest('SHA-256',encoder.encode(id)));
 return new Request(origin+'/.nightfall-cache/v1/'+digest);
}
async function loadProfile(id,origin){
 const edge=globalThis.caches?.default;
 if(edge){
  try{
   const saved=await edge.match(await edgeKey(origin,id));
   const data=saved&&await saved.json();
   if(data&&fresh(data,id)){remember(id,data);return data}
  }catch{/* A cache outage must not disable the quota or block a lookup. */}
 }
 const data=await steamLookup(id);
 if(!data)return null;
 remember(id,data);
 if(edge){
  await Promise.all([...new Set([id,data.sid])].map(async name=>{
   try{
    const internal=new Response(JSON.stringify(data),{headers:{
     'Content-Type':'application/json','Cache-Control':'max-age='+CACHE_SECONDS
    }});
    await edge.put(await edgeKey(origin,name),internal);
   }catch{/* A short-lived memory copy is still available. */}
  }));
 }
 return data;
}
async function cachedLookup(id,origin){
 for(const [name,data] of recent)if(!fresh(data,name))recent.delete(name);
 if(recent.has(id))return recent.get(id);
 if(pending.has(id))return pending.get(id);
 const lookup=loadProfile(id,origin);
 pending.set(id,lookup);
 try{return await lookup}finally{pending.delete(id)}
}


export default {
  async fetch(request,env) {
    const url=new URL(request.url), origin=request.headers.get('Origin');
    const reply=(code,data,wait)=>json(code,data,origin,wait);
    if (url.pathname==='/' && request.method==='GET') {
      return Response.redirect(DASHBOARD+'/vampire-survivors-achievement-tracker/',302);
    }
    if(url.pathname==='/health' && request.method==='GET')return reply(200,{service:'nightfall',app:APP_ID});
    if(url.pathname!=='/api/profile'||url.search)return reply(404,{error:'Not found.'});
    if(origin!==DASHBOARD)return reply(403,{error:'Open Nightfall to sync.'});
    if(request.method==='OPTIONS')return reply(204,null);
    if(request.method!=='POST')return reply(405,{error:'Use POST.'});
    if(request.headers.get('content-type')?.split(';')[0].trim()!=='text/plain')return reply(415,{error:'Send a Steam ID.'});
    let id='';
    try{id=(await textLimit(request.body,80)).trim()}catch{}
    if(!/^[a-zA-Z0-9_-]{1,64}$/.test(id))return reply(400,{error:'Use a Steam custom profile ID or SteamID64.'});
    let wait;
    try{wait=await admit(request,env)}
    catch{return reply(503,{error:'Lookup protection is temporarily unavailable. Please retry shortly.'},15)}
    if(wait)return reply(429,{error:'Too many lookups. Try again in '+wait+' seconds.'},wait);
    try {
      const data=await cachedLookup(id,url.origin);
      return data ? reply(200,data) : reply(422,{error:'Steam did not show public achievements. Check your profile link and Game details privacy.'});
    } catch(e) {
      if(e.message==='Rate limit')return reply(429,{error:'Steam is busy. Wait a minute and retry.'},60);
      return reply(503,{error:'Steam did not respond. Try again shortly. Your saved progress is unchanged.'});
    }
  }
};
