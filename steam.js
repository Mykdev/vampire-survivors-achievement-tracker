'use strict';
// The online service accepts a single public ID. Steam credentials never enter this page.
const SteamImport = (() => {
  const endpoint = 'https://nightfall-steam-lookup.willedsmile9.chatgpt.site/api/profile';
  const numeric = /^\d{17}$/;
  function profileId(value) {
    const input = String(value??'').trim().replace(/\/+$/, '');
    const link = input.match(/^(?:https?:\/\/)?(?:www\.)?steamcommunity\.com\/(id|profiles)\/([a-z0-9_-]{1,64})(?:[/?#].*)?$/i);
    if (link && (link[1].toLowerCase() !== 'profiles' || numeric.test(link[2]))) return link[2];
    if (/^[a-z0-9_-]{1,64}$/i.test(input)) return input;
    throw Error('Paste your steamcommunity.com profile link, custom URL name or SteamID64.');
  }
  function pageUrl(value) {
    const id = profileId(value);
    return 'https://steamcommunity.com/' + (numeric.test(id) ? 'profiles/' : 'id/') +
      id + '/achievements/1794680?l=english';
  }
  function validate(data, id, goals) {
    if (typeof data?.sid!=='string'||!numeric.test(data.sid)||(numeric.test(id)&&id!==data.sid)||
        !data.done||typeof data.done!=='object'||Array.isArray(data.done)) {
      throw Error('Steam did not return a matching public profile. Your saved progress is unchanged.');
    }
    const done={};
    for(const goal of goals){
      const when=data.done[goal.id];
      if(Number.isSafeInteger(when)&&when>0)done[goal.id]=when;
    }
    if(Object.keys(data.done).length&&!Object.keys(done).length)
      throw Error('The returned achievements do not match this catalog. Refresh the dashboard and retry.');
    const name=typeof data.name==='string'&&data.name.trim()?data.name.slice(0,80):data.sid;
    const at=Number.isSafeInteger(data.at)&&data.at>0?data.at:Math.floor(Date.now()/1000);
    return {sid:data.sid,name,done,at};
  }
  async function lookup(user, goals, local=false, signal) {
    const id=profileId(user);
    const options={signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store'};
    if(!local)Object.assign(options,{method:'POST',headers:{'Content-Type':'text/plain'},body:id});
    const response=await fetch(local?'./api/profile?user='+encodeURIComponent(id):endpoint,options);
    if(!response.headers.get('Content-Type')?.includes('application/json'))
      throw Error('The lookup service is unavailable. Try again in a moment.');
    const result=await response.json();
    if(!response.ok){
      const error=Error(result?.error||'Steam lookup failed. Please try again.');
      const wait=Number(response.headers.get('Retry-After'));
      if(Number.isSafeInteger(wait)&&wait>0&&wait<=120)error.retryAfter=wait;
      throw error;
    }
    return validate(result,id,goals);
  }
  return {profileId, pageUrl, lookup, validate};
})();
if(typeof module!=='undefined')module.exports=SteamImport;
