// Only public Vampire Survivors achievements, with no client credentials or saved profiles.
const DASHBOARD = 'https://mykdev.github.io';
const COMMUNITY = 'https://steamcommunity.com';
const APP_ID = 1794680;
const profilePath = /^\/(?:id\/[a-zA-Z0-9_-]{1,64}|profiles\/\d{17})(?:\/achievements\/1794680)?\/?$/;
const steamID = /^\d{17}$/;

function json(status, body, origin) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, private',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Vary': 'Origin'
  });
  if (origin === DASHBOARD) {
    headers.set('Access-Control-Allow-Origin', DASHBOARD);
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

export default {
  async fetch(request) {
    const url=new URL(request.url), origin=request.headers.get('Origin');
    const reply=(code,data)=>json(code,data,origin);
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
    try {
      const data=await steamLookup(id);
      return data ? reply(200,data) : reply(422,{error:'Steam did not show public achievements. Check your profile link and Game details privacy.'});
    } catch(e) {
      if(e.message==='Rate limit')return reply(429,{error:'Steam is busy. Wait a minute and retry.'});
      return reply(503,{error:'Steam did not respond. Try again shortly. Your saved progress is unchanged.'});
    }
  }
};
