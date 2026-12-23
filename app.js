'use strict';
const $=s=>document.querySelector(s),main=$('#main'),modal=$('#dialog');
const localServer=location.protocol==='http:'&&['localhost','127.0.0.1'].includes(location.hostname)&&location.port==='17946';
let sprites={};
let db,p,G,C,S,view='run',profile=null,cache=JSON.parse(localStorage.getItem('nightfall.v1.profile')||'null'),state,b,loading=false,err='',undo=[],tmp={},filter={group:'all',show:'open',query:'',sort:'relevance'},advQ='';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const keys=Object.keys,uniq=a=>[...new Set(a.filter(Boolean))],clamp=(x,l,u)=>Math.max(l,Math.min(u,Math.round(+x||l)));
const icons={run:'M3 3l5 1 12 12-4 4L4 8z M13 19l6-6M18 18l4 4M9 15l-6 6m2-9 7 7M14 8l5-5 2 1-1 4-4 3',trophy:'M6 3h12v6a6 6 0 0 1-12 0V3M6 5H2v2q0 5 5 5M18 5h4v2q0 5-5 5M12 15v5m-5 1h10',book:'M3 4q5-2 9 1 4-3 9-1v16q-5-2-9 1-4-3-9-1zM12 5v16',castle:'M3 21V4h3v3h3V4h2v6h2V4h2v3h3V4h3v17H3zM10 21v-5q2-4 4 0v5',refresh:'M21 10A9 9 0 1 0 19 18M21 4v6h-6',down:'M6 9l6 6 6-6',next:'M5 12h14m-5-5 5 5-5 5',plus:'M12 5v14M5 12h14',minus:'M5 12h14',close:'M5 5l14 14M19 5 5 19',check:'m4 12 5 5 11-11',star:'M12 2 9 9 2 12l7 3 3 7 3-7 7-3-7-3Z',list:'M3 6h2m4 0h12M3 12h2m4 0h12M3 18h2m4 0h12',search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6',settings:'M3 6h5m4 0h9M3 12h10m4 0h4M3 18h5m4 0h9M8 4v4m9 2v4m-9 2v4',ban:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M6 6l12 12',target:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',undo:'M9 5l-6 6 6 6M4 11h10q7 0 7 9',pin:'M9 3h10m-1 0v6l3 5H4l4-5 1-6M12 14v8',card:'M6 2h13v18H6zM3 6v16h12m-3-15-2 4 2 4 3-4Z',info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.5',lock:'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',chest:'M3 10v-2a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v12H3zM3 11h7m4 0h7M10 10h4v4h-4z',person:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a8 6 0 0 1 16 0v2'};
const ic=(id,size=17)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>';
const btn=(ac,label,val='',cls='btn',tip='',more='')=>'<button type="button" class="'+cls+'" data-ac="'+ac+'" data-v="'+esc(val)+'" '+(tip?'title="'+esc(tip)+'" aria-label="'+esc(tip)+'"':'')+' '+more+'>'+label+'</button>';
const image=(src,title,cls='')=>'<span class="pic '+cls+'" aria-hidden="true"><span>'+esc((title||'?').split(' ').map(x=>x[0]).join('').slice(0,2))+'</span>'+(src?'<img loading="lazy" alt="" src="'+esc(src)+'">':'')+'</span>';
const art=(obj,cls='')=>image(obj?.art?(localServer?'./art/'+obj.art:sprites[obj.art]?'https://vampire.survivors.wiki'+sprites[obj.art]:''):'',obj?.name||obj?.match,cls);
const medal=g=>{const m=C[g.match]||G[g.match]||S[g.match]||G[g.targets[0]]||C[g.people[0]]||S[g.stage];return m?.art?art(m,'medal'):image(/^[\da-f]+[.]jpg$/i.test(g.icon)?'https://shared.fastly.steamstatic.com/community_assets/images/apps/1794680/'+g.icon:'',g.match,'medal')};
document.addEventListener('error',ev=>{if(ev.target.tagName==='IMG')ev.target.remove()},true);
const options=(values,picked)=>values.map(([v,name])=>'<option value="'+esc(v)+'" '+(v==picked?'selected':'')+'>'+esc(name)+'</option>').join('');
const note=text=>'<div class="note">'+ic('info',15)+'<span>'+text+'</span></div>';
const empty=text=>'<div class="empty">'+text+'</div>';
const badge=(t,c='')=>'<span class="badge '+c+'">'+esc(t)+'</span>';
const search=(id,ph,val='')=>'<label class="search">'+ic('search')+'<input autocomplete="off" type="search" id="'+id+'" placeholder="'+esc(ph)+'" value="'+esc(val)+'" aria-label="'+esc(ph)+'"></label>';
const slotNames={weapon:'Weapons',passive:'Passives',arcana:'Arcanas'};
const stamp=()=>profile?'nightfall.v1.'+profile.sid:'nightfall.v1.manual';
const got=id=>!!profile?.done[id],done=id=>got(id)||state.ticks.includes(id);
const goal=id=>p.goalMap.get(+id);
const count=()=>db.goals.filter(g=>done(g.id)).length;
const missing=()=>db.goals.length-count();

const reason=n=>{let id=p.source(n);return id&&!done(id)&&!b.items[n]?goal(id)?.desc:''};
function save(){state.run=b;localStorage.setItem(stamp(),JSON.stringify(state))}
function stash(){undo.push(JSON.stringify([b,state.lines]));if(undo.length>50)undo.shift()}
function notify(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(notify.t);notify.t=setTimeout(()=>$('#toast').classList.remove('show'),3500)}
function openDialog(title,body,wide=false){
 modal.innerHTML='<div class="modalhead"><h2 id="modal-title">'+esc(title)+'</h2>'+btn('close',ic('close'),'','mini','Close')+'</div><div class="modalbody">'+body+'</div>';modal.className=wide?'wide':'';
 if(!modal.open)modal.showModal();modal.scrollTop=0;
 const first=modal.querySelector('input[type=search]');if(first)first.focus()
}
function loadUser(data){
 profile=data;
 state=JSON.parse(localStorage.getItem(stamp())||'null')||{ticks:[],adv:[],run:null,pinned:[]};
 state.ticks=state.ticks.filter(i=>!got(i));state.lines??=[];
 bookFilter=book.defaults();expandedRecipe='';
 if(bookOrder.some(([v])=>v===state.bookOrder))bookFilter.order=state.bookOrder;
 b=state.run||{...p.fresh(),planned:true};
 if(b.planned&&b.rules!==6&&!pregame())b.resync=true;
 if('route' in b){
  if(pregame()&&!b.focus.length)b.planned=true;
  b.start??=C[b.char]?.start||[];delete b.route;
 }
 refreshPlan();
 undo=[];save()
}
function profileDialog(){
 const last=profile?new Date(profile.at*1000).toLocaleString():'';
 const intro=profile?'<div class="syncSummary"><strong>'+esc(profile.name)+'</strong><p>'+keys(profile.done).length+' earned on Steam · '+esc(last)+'</p></div>':'';
 const label=profile?'Sync achievements':'Look up achievements';
 openDialog('Connect Steam',intro+
 '<form id="connect"><label class="field">Steam profile URL or SteamID64<input type="text" id="steamuser" spellcheck="false" autocomplete="off" inputmode="url" maxlength="400" placeholder="https://steamcommunity.com/id/…" value="'+esc(profile?.user?SteamImport.pageUrl(profile.sid).split('/achievements/')[0]:'')+'"></label>'+
 '<p>Paste your own public Steam URL or custom name. Set Game details to Public. Never enter a password or Steam Guard code.</p>'+
 '<div class="line">'+btn('sync',ic('refresh')+(loading?'Reading Steam…':label),'','btn primary',label,loading?'disabled':'')+'</div><div id="error" role="alert">'+esc(err)+'</div></form>'+
 '<p>'+(localServer?'This local copy reads Steam Community directly.':'Lookup sends the profile ID or custom name to Nightfall’s service to read public Steam progress. Results may be cached for 30 seconds.')+' No password or API key is needed. Your public name, ID, achievements and runs are saved in this browser. Refresh to check for new achievements.</p>'+
 '<details><summary>Disclaimer &amp; privacy</summary><div class="noticeText">'+$('#disclaimer .noticeText').innerHTML+'</div></details>'+
 '<hr><div class="line">'+btn('manual',profile?'Switch to manual':'Continue manually','','btn')+btn('clearData','Clear saved data','','textbtn')+'</div>');
 syncButtons();
 if(!loading){$('#steamuser').focus();$('#steamuser').select()}
}

function clearData(){
 openDialog('Clear saved data?', '<p>Remove every Nightfall profile, run and checklist saved in this browser for this site? This cannot be undone. Steam achievements stay intact.</p><div class="actions">'+btn('profile','Cancel')+btn('confirmClear','Clear Nightfall data','','btn primary')+'</div>')
}
function confirmClear(){
 cancelLookup();
 for(const key of Object.keys(localStorage))if(key.startsWith('nightfall.v1.'))localStorage.removeItem(key);
 location.reload()
}
function applyProfile(data,quiet=false){
 const cached=!localServer&&profile?.sid===data.sid&&profile.at===data.at;
 const isSame=profile?.sid===data.sid,delta=keys(data.done).filter(i=>!got(i)).length;
 const snapshot={done:data.done,name:data.name,sid:data.sid,at:data.at,user:data.sid};
 localStorage.setItem('nightfall.v1.profile',JSON.stringify(snapshot));localStorage.setItem('nightfall.v1.mode','steam');
 if(isSame){
  profile=snapshot;state.ticks=state.ticks.filter(i=>!got(i));
  if(delta>0&&b.planned&&!pregame())b.resync=true;
  refreshPlan(delta>0);save()
 }else loadUser(snapshot);
 if(!quiet&&$('#connect')){modal.close();if(location.hash==='#connect')history.replaceState(null,'',location.pathname+location.search)}
 if(!quiet&&cached&&!delta)notify('Showing the last Steam result. Refresh again after 30 seconds.');
 else if(!quiet||isSame&&delta)notify(isSame?delta+' new unlocks · '+keys(data.done).length+' on Steam':data.name+' · '+keys(data.done).length+' earned on Steam');
}
function profileError(e){
 err=e.name==='TimeoutError'?'Steam timed out. Try again in a moment.':e.message;
 if($('#error'))$('#error').textContent=err;else notify(err)
}
let pendingLookup=null,retryUntil=0,retryTimer=0;
function retrySeconds(){return Math.max(0,Math.ceil((retryUntil-Date.now())/1000))}
function syncButtons(){
 clearTimeout(retryTimer);
 const wait=retrySeconds();
 const btn=$('#connect [data-ac=sync]'),refresh=$('[data-ac=refresh]');
 if(refresh){
  refresh.disabled=loading||wait>0;
  refresh.title=wait?'Try again in '+wait+'s':'Sync Steam now';
  refresh.setAttribute('aria-label',refresh.title);
 }
 if(btn){
  btn.disabled=loading||wait>0;
  const label=wait?'Try again in '+wait+'s':loading?'Reading Steam…':err?'Try again':profile?'Sync achievements':'Look up achievements';
  btn.innerHTML=ic('refresh')+label;btn.setAttribute('aria-label',label);
 }
 if(wait){
  const banner=$('#lookupWait');
  if(banner)banner.textContent='Retry in '+wait+'s. ';
  retryTimer=setTimeout(syncButtons,1000);
 }
 else if(retryUntil){
  retryUntil=0;
  if(err){
   err='';
   if($('#error'))$('#error').textContent='';
   $('#lookupWait')?.parentElement.remove();
   header();
  }
 }
}
function cancelLookup(){
 pendingLookup?.abort();pendingLookup=null;loading=false
}
async function sync(user,quiet=false){
 if(loading||retrySeconds())return;
 let id;
 try{id=SteamImport.profileId(user)}catch(e){profileError(e);return}
 const control=new AbortController();
 pendingLookup=control;
 const timer=setTimeout(()=>control.abort(),24000);
 loading=true;err='';header();
 const sub=$('#connect [data-ac=sync]'),input=$('#steamuser');
 if($('#error'))$('#error').textContent='';
 if(sub){sub.textContent='Reading Steam…';sub.disabled=true}
 if(input)input.disabled=true;
 try{
  const data=await SteamImport.lookup(id,db.goals,localServer,control.signal);
  if(pendingLookup!==control)return;
  if(profile?.sid===data.sid&&keys(profile.done).some(i=>!data.done[i])){
   throw Error('Steam returned fewer unlocks than your previous sync. Your saved progress is unchanged. Try again shortly.');
  }
  applyProfile(data,quiet)
 }catch(e){
  if(pendingLookup!==control)return;
  if(e.retryAfter)retryUntil=Date.now()+e.retryAfter*1000;
  const message=e.retryAfter?'Steam lookup is temporarily busy.':control.signal.aborted?'Steam timed out. Please retry.':e instanceof TypeError?'Cannot reach Steam lookup. Check your connection and retry.':e.message;
  profileError(Error(message))
 }finally{
  clearTimeout(timer);
  if(pendingLookup===control){
   pendingLookup=null;loading=false;
   if($('#steamuser'))$('#steamuser').disabled=false;
   render()
  }
 }
}

const tabs=[['run','run','Run planner'],['goals','trophy','Achievements'],['recipes','book','Evolutions'],['adventure','castle','Adventure']];
function header(){
 $('#header').innerHTML='<div class="wrap head">'+btn('nav','<img src="./mark.svg" alt=""><span>Nightfall<small>Vampire Survivors</small></span>','run','brand')+'<nav>'+tabs.map(([k,i,t])=>btn('nav',ic(i)+t,k,view===k?'tab active':'tab')).join('')+'</nav><div class="account">'+btn('profile','<span class="steam">'+ic('person',18)+'</span><span class="acct"><strong>'+esc(profile?.name||'Connect Steam')+'</strong><small><i class="dot '+(err||!profile?'offline':'')+'"></i>'+(loading?'Syncing Steam':err?'Sync failed':profile?'Steam progress':'Manual mode')+'</small></span>'+ic('down',14),'','user','Steam profile')+btn('refresh',ic('refresh',16),'','mini '+(loading?'spin':''),'Sync Steam now')+'</div></div>'
 syncButtons();
}
function hero(){
 const collection=view==='recipes',n=collection?bookData.rows.filter(e=>e.confirmed).length:count();
 const all=collection?db.recipes.length:db.goals.length,per=(n/all*100).toFixed(1);
 return '<div class="hero"><div><div class="eyebrow"><span class="orn"></span>'+(collection?'Evolution collection':profile?'Steam achievements':'Manual checklist')+'</div><h1>'+tabs.find(t=>t[0]===view)[2]+(view==='adventure'?' · Castlevania':'')+'</h1><div class="meterline"><strong>'+n+' <em>/ '+all+'</em></strong><div class="bar"><i style="width:'+per+'%"></i></div><b>'+per+'%</b><span>'+(all-n)+(collection?' unchecked':' left')+(!collection&&state.ticks.length?' · '+state.ticks.length+' local':'')+'</span></div></div>'+
 (view==='run'?btn('plans',ic('list',19)+'Suggested runs'+ic('next'),'','btn gold'):view==='recipes'?btn('nav',ic('run',18)+'Current build','run','btn gold'):'')+'</div>'
}
function render(){
  if(view==='recipes'&&!location.hash)history.replaceState(null,'','#evolutions');
 if(view!=='recipes'&&location.hash==='#evolutions')history.replaceState(null,'',location.pathname+location.search);
 header();let body=view==='run'?runView():view==='goals'?goalsView():view==='adventure'?adventureView():recipesView();
 main.innerHTML='<div class="wrap">'+hero()+(err?'<div class="banner">'+esc(err)+' '+(retrySeconds()?'<span id="lookupWait">Retry in '+retrySeconds()+'s. </span>':'')+btn('profile','Check profile','','textbtn')+'</div>':'')+body+
 '</div>'
}
function selector(type,obj,n){
 return btn('select',(obj?art(obj,type):ic(type==='char'?'person':'castle',28))+'<span><small>'+(type==='char'?'Character':'Stage')+'</small><strong>'+esc(n||'Choose one')+'</strong></span>'+ic('down'),type,'selector','Change '+(type==='char'?'character':'stage'))
}
function slots(type,max){
 const items=p.entries(b,type),filled=items.map(n=>btn('edit',art(G[n])+(G[n].max>1?'<span class="lvl '+(b.items[n]===G[n].max?'max':'')+'">'+(b.items[n]===G[n].max?'MAX':'Lv '+b.items[n])+'</span>':'')+(b.seals.includes(n)?ic('ban'):'')+'<span class="slotname">'+esc(n)+'</span>',n,'slot filled',n+' · Level '+b.items[n]+' of '+G[n].max+' · Edit'));
 const title='Add '+(type==='arcana'?'Arcana':type);
 return '<section class="slotblock '+type+'"><div class="slothead"><span>'+slotNames[type]+'</span><small>'+items.length+' / '+max+'</small>'+btn('select',ic('plus',14)+(items.length>=max?'Extra':'Add'),type,'textbtn',title)+'</div><div class="slotgrid">'+filled.join('')+Array.from({length:Math.max(0,max-items.length)},(_,i)=>btn('select',ic('plus',21),type,'slot',title+' '+(items.length+i+1))).join('')+'</div></section>'
}
function cardTitle(i,t,right=''){return '<div class="cardtitle"><h2>'+ic(i,21)+t+'</h2>'+right+'</div>'}
function setName(g){return db.groups[g.group]||'Extra Content'}
function smallGoal(g,full=false){
 let missing=p.prereq(g,done,state.lines),local=state.ticks.includes(g.id),pin=state.pinned.includes(g.id),ok=done(g.id);
 return '<div class="goal '+(ok?'cleared':'')+'">'+btn('detail',medal(g)+'<span class="gcopy">'+(full?'<small>'+esc(setName(g))+'</small>':'')+'<strong>'+esc(g.name.replace(/^EXTRA: /,''))+'</strong><span>'+esc(g.desc)+'</span>'+
 (ok?badge(local?'Local check':'Steam earned','mint'):missing.length?badge('Prerequisites','warn'):badge(g.kind==='Run'?g.axis:g.kind))+'</span>',g.id,'goalbody')+
 (full&&!ok?btn('pin',ic('pin'),g.id,'mini bare '+(pin?'lit':''),pin?'Unpin':'Pin goal'):'')+
 (got(g.id)?'<span class="earned">'+ic('check')+'</span>':btn('tick',ok?ic('check',16):'',g.id,'tick '+(ok?'yes':''),ok?'Undo local check':'Mark '+g.match+' done locally'))+'</div>'
}
function pickRow(x,i){
 const n=x.n,it=G[n];
 return '<div class="pick '+(i===0?'best':'')+'">'+art(it)+'<div class="grow"><strong>'+esc(n)+'</strong><span>'+esc(x.why)+'</span></div>'+btn('take',ic('plus',16)+'Take',n,i===0?'btn primary sm':'btn sm','Pick '+n)+'</div>'
}
function shoppingList(items){
 if(!items.length)return empty('No missing items for this setup. Click an equipped item to edit its level.');
 return ['weapon','passive','arcana'].map(type=>{
  const list=items.filter(x=>G[x.n].type===type);
  if(!list.length)return '';
  const cards=list.map(x=>{
   const info=x.how||x.why;
   return btn('take',art(G[x.n])+'<span><strong>'+esc(x.n)+'</strong><small>'+esc(info)+'</small></span>'+ic('plus',15),x.n,
    'needItem'+(x.how?' pickupItem':''),'Add '+x.n+' · '+info,x.later?'disabled':'')
  });
  return '<div class="needGroup"><h3>'+slotNames[type]+'</h3><div class="needGrid">'+cards.join('')+'</div></div>'
 }).join('')
}
const axes=['Character','Weapons','Map','Special'];
function planOptions(){return {lines:state.lines,seals:b.seals,slots:b.slots,pinned:state.pinned,group:state.scope??'all',includeSets:!!b.includeSets}}
function pregame(){
 return b.level===1&&!b.history.length&&!b.recipe&&!b.glimmers?.length&&keys(b.items).every(n=>(b.start||C[b.char]?.start||[]).includes(n)&&b.items[n]===1)
}
function refreshPlan(force=false){
 if(!b.planned||!pregame())return;
 if(state.scope!=null&&state.scope!=='all'&&!db.goals.some(g=>g.group===+state.scope&&!done(g.id)))state.scope='all';
 if(!force&&b.rules===6&&b.plan?.length&&b.plan.every(i=>!done(i)))return;
 const plan=routes(planOptions()).plans[0];
 if(plan)b=p.buildPlan(plan);
 else b={...p.fresh(),seals:b.seals,slots:b.slots,planned:true}
}
function shortModes(settings){
 return ['Inverse','Endless','Random Events','Random Level Ups'].filter(k=>settings[k]).join(' · ')||'Normal'
}
function groups(gs,render){
 return axes.map(k=>{
  const rows=gs.filter(g=>g.axis===k);
  return rows.length?'<div class="axis"><span>'+k+'</span> '+render(rows)+'</div>':''
 }).join('')
}
// Advice belongs to the trigger, so both a loaded build and a goal detail
// describe the same method. These tips do not mark progress.
function directionsFor(id){
 const tips={
  528:'Start with at least +10% Curse and survive 20 minutes.',
  540:'Collect 50 distinct entries, then check the weapon limit on character select.',
  778:'Pick up the Randomazzo in Gallo Tower. The same pickup awards Sarabande of Healing.',
  783:'Pick up the Randomazzo in Gallo Tower. The same pickup awards Sarabande of Healing.',
  1031:'Use a regular base-game character. Finish shopping before the Moongolow event, then follow the path through Holy Forbidden to the Yellow Sign.',
  1036:'Keep six different evolved weapons equipped together. Save the chests until their ingredients are ready.',
  1050:'Defeat the Ender and collect the Great Gospel it drops.',
  1051:'Survive to the Ender fight and defeat it. Pick up the Great Gospel before leaving.',
  1280:'Follow the moving question mark in The Bone Zone and defeat the bone ball for the scrolls.',
  1282:'Check Collection 1.0 for empty entries. Pick up missing items, including Candybox. Steam cannot show individual collection slots.',
  1292:'Actually obtain each standard evolution and union. Include both Bracelet stages, Infinite Corridor and Crimson Shroud.',
  1293:'Look for uncrossed relic icons on stage select. Check The Bone Zone for the Forbidden Scrolls and Collection for Mindbender if the stage is still hidden.',
  1294:'Answer “Too Easy” for the Mirror. Start an Inverse stage, then return to Eudaimonia M.',
  1295:'Answer “Too Hard” for the Trumpet. Start an Endless stage, then return to Eudaimonia M.',
  1296:'Try each newly unlocked mode at least once. Return to Eudaimonia M. and defeat the Directer.',
  1553:'Max Flash Arrow and Bracer, evolve Millionaire and break the green seal on the lake. Finish other Lake objectives before entering the next stage.',
  1554:'Evolve Eskizzibur into Legionnaire, then strike the red seal in Abyss Foscari.',
  1555:'Collect Eleanor’s gifts at levels 10 and 20. Max all three spells, unite them into SpellStrom and break the blue seal.',
  1564:'Use Eleanor to break the blue seal with SpellStrom. Stay for the Je-Ne-Viv fight and collect the weapons that appear.',
  1801:'Return to the center of Boss Rash at 7:00 and pick up the Atlas Gate.',
  1818:'Open Secrets from the main menu and enter forbiddenbox. Then select Room 1665.',
  1819:'Keep moving down through Room 1665. Picking up Darkasso also unlocks Moonlight Bolero.',
  1820:'Keep moving down through Room 1665. Picking up Darkasso also unlocks Moonlight Bolero.',
  1821:'For a reliable route, max the Cooldown PowerUp, use one weapon slot, choose XX – Silent Old Sanctuary and max Empty Tome. Check for −85% Cooldown before leaving.',
  1822:'Let Santa Ladonna reach critical health to trigger her Rosary effect. Keep a revival available.',
  1823:'Let She-Moon Eeta reach critical health to trigger her freeze effect. Keep a revival available.',
  2560:'Raise Max Health to 665. Check the pause screen for the stat total.',
  2566:'Keep kills at zero through the first minute. Avoid damaging cards, Rosaries and attacks. Wait for the special event.',
  2567:'Kill a chicken in the first minute to stay on the normal route, then survive 20 minutes.',
  2568:'Keep Gazebo at full health and pick up Floor Chickens to trigger overhealing. The Coop is a good source.',
  2584:'Collect Rerollos to change Chula-Reh’s Luck. Watch for +999% in the pause screen.',
  2590:'Break the extra explosive props that Zi’Appunta reveals. Collect ten of their chest drops in one run.',
  2591:'Use Megalo Menya with no visible weapons. Leave weapon pickups and Candyboxes alone. Keep Endless off.',
  3085:'Pick up a Rosary near enemies for a kill with Ghost Lino. His ordinary attacks cannot deal damage.',
  3335:'This is a cumulative death counter. Keep playing Nameless Fool until seven deaths register.',
  3600:'Open Adventures and choose Ode to Castlevania. Complete its separate Progress list once. Main-game kills and evolutions do not check those boxes.',
  3840:'The four spell evolutions can be split across runs. Recheck Steam after the last one.',
  3842:'These two evolutions can be split across runs. Record each one below after opening its chest.',
  3843:'Clear a stage separately with each character. Turn Endless off and record each clear below.',
  4126:'Go south through the forest and turn east toward the lower castle entrance. Summon Treant at the red skull and take its relic.',
  4864:'On normal Emerald Diorama, cross the south edge of the Junction with the recommended character. Follow the distant skull to the second platform. Defeat the boss there and take its weapon.',
  4127:'Finish other targets first. Go north from King’s Gate, cross the bridge into the Throne Room and survive the showdown.',
  4357:'The two spell evolutions can be split across runs. Recheck Steam after the last one.',
  4372:'On character select, switch the starting weapon using the alternate skin, then use each selector in a run. Check each one here after using it.',
  4636:'Select Virginia with Twin Dragon. Glimmer at least 11 techs. Take several Emerald weapons and learn techs before evolving them.',
  4637:'Select Retro Pod with Super Missile. Glimmer at least 7 techs. Take several Emerald weapons and learn techs before evolving them.',
  4638:'Defeat every boss on normal Emerald Diorama in one run. Keep Inverse off.',
  4639:'Defeat every boss on Inverse Emerald Diorama in one run.',
  4879:'Buy the Green Eyes Vizard first, then look for the Bat Dragon on Mad Forest.',
  4881:'Choose a tuna form, raise it to level 6 and open an evolution chest. No passive is required.',
  4882:'Take Game Killer as your opening Arcana, then defeat a Bat Dragon on Mad Forest or Il Molise.',
  4883:'Evolve a level 6 tuna at least once. At player level 12 or higher, collect a transformed Vacuum.',
  4884:'Enable Inverse, Random Events and Random Level Ups. Keep Endless off and survive 15 minutes. You cannot choose upgrades manually.',
  4887:'Collect Mart-Hello on Biggus Discus or start as Amberborne. Raise it to level 7.',
  4890:'Chain invulnerability for 30 seconds as Amberborne. Use Gold Fingers and Floor Chickens to help refresh the protection.',
  4891:'Keep attacking the Wall of Greed until it drops Antipyretic, then pick it up.',
  4892:'Defeat a special boss in Biggus Discus and pick up its Amimic gift.',
  4895:'While invulnerable, Cannone stores explosions that fire on the minute. Stay near groups at each minute mark. Damage carries across runs.',
  5376:'Buy MP Shout at the striped tent near the start of Biggus Discus.',
  5377:'Choose Moongolow with Inverse on to enter Moongoright. Earn the million coins inside the Haunted Treasury. The total carries across runs.'
 };
 if([797,1029,1035,1045].includes(id))return done(1295)?'Enable Endless and stay until 31:00.':'Without Endless, max Clock Lancet and Laurel. Keep freezing Death and avoid contact until 31:00. Save revivals for the final minute.';
 if([1297,1543,1815,2569].includes(id))return 'Use Queen Sigma if available for extra banishes. Leave slots open and banish weapons during level-ups. Check the banish count before leaving.';
 if([1816,1817,2570].includes(id))return 'Use Adventures and complete the named adventure’s own Progress list once.';
 if(db.families[id])return 'Record each missing evolution across runs. Steam confirms some lines separately. Check the in-game Collection if a line is unclear.';
 return tips[id]||'';
}

function runBrief(a){
 const r=a.plan,ids=[...r.ids,...r.bonus];
 if(!ids.length)return '';
 const d=p.describe(r,b,done,state.lines);
 const start=(b.start||[]).join(' + ')||'No weapon';
 const on=keys(b.settings).filter(k=>b.settings[k]),off=keys(b.settings).filter(k=>!b.settings[k]);
 const headline=d.skin?d.skin+' · '+start:start;
 const goals=r.ids.length?r.ids:r.bonus;
 const rewards=goals.slice(0,5).map(id=>btn('detail',medal(goal(id))+esc(goalLabel(id)),id,'runReward')).join('');
 const selected=b.group!=null&&b.group!=='all'?db.groups[b.group]:'All achievements';
 return '<section class="brief"><div class="briefStart">'+art(C[b.char],'big')+'<div><small>'+esc(selected)+'</small><strong>'+esc(b.char)+'</strong><span>'+esc(headline)+'</span></div></div>'+
  '<div class="briefGoals"><small>'+(r.ids.length?r.ids.length+' target'+(r.ids.length===1?'':'s'):'Partial progress')+' · '+esc(b.stage)+(b.settings.Inverse?' · Inverse':'')+'</small><div>'+rewards+(goals.length>5?badge('+'+(goals.length-5)):'')+'</div></div>'+
  '<div class="briefSettings"><small>'+b.slots+' weapons · '+b.seals.length+' seals</small><strong>'+esc(on.length?on.join(' · '):'All modes off')+'</strong>'+
  (off.length?'<span>Off · '+esc(off.join(', '))+'</span>':'')+'</div></section>'
}
function overview(a){
 const g=a.plan,rows=[];
 if(!g.ids.length&&!g.bonus.length)return '';
 const d=p.describe(g,b,done,state.lines);
 const tips=uniq([...g.ids,...g.bonus].map(directionsFor).filter(Boolean));
 if(g.ids.includes(1555)&&g.ids.includes(1564))tips.splice(tips.indexOf(directionsFor(1555)),1);
 if(g.ids.includes(1050)&&g.ids.includes(1051))tips.splice(tips.indexOf(directionsFor(1050)),1);
 if(b.char==='Eleanor Uziron'&&a.pickups.some(x=>x.how==='Character gift'))rows.push('Collect SpellStream at level 10 and SpellStrike at level 20.');
 if(g.ids.some(id=>[4881,4883].includes(id))&&b.items['Penshin Fatcha'])rows.push('Open the Penshin Fatcha slot to select your tuna form.');
 if(b.fishEvolved&&g.ids.includes(4883))rows.push('First evolution recorded. Pick up a Vacuum at level 12 or higher.');
 if(d.portals.length)rows.push('<b>Portal</b> · '+esc(d.portals.join(' / ')));
 for(const goal of d.damage)rows.push('<b>Before evolving</b> · '+esc(goal.desc));
 for(const x of d.outputs){
  const ingredients=[...x.weapons,...x.passives.map(([name,max])=>name+(max?' (max)':''))];
  rows.push(esc(ingredients.join(' + '))+' → <b>'+esc(x.name)+'</b>'+
   (x.glimmers.length?'<small>Glimmer '+esc(x.glimmers.join(', '))+' before the chest.</small>':''));
 }
 if(d.finish.length)rows.push('<b>Finish the evolution</b> · Max '+esc(d.finish.join(' and '))+' before leaving.');
 for(const s of tips)rows.push(esc(s));
 const learned=n=>b.glimmers?.includes(n);
 const techList=g.learn?.length?'<details><summary>Distinct techs · '+g.learn.filter(learned).length+' / '+g.learn.length+'</summary>'+
  g.learn.map(n=>'<div class="family">'+btn('glimmer',learned(n)?ic('check',16):'',n,'tick '+(learned(n)?'yes':''),'Learned '+p.techs[n])+'<span>'+esc(n)+' → '+esc(p.techs[n])+'</span></div>').join('')+'</details>':'';
 const next=d.opens.length?'<p class="afterRun">Opens next · '+esc(d.opens.slice(0,4).map(goalLabel).join(' / '))+(d.opens.length>4?' +'+(d.opens.length-4):'')+'</p>':'';
 return rows.length||techList||next?'<div class="steps">'+rows.map(s=>'<p>'+s+'</p>').join('')+techList+next+'</div>':''
}
function detail(id){
 const g=goal(id),gates=p.missing(g,done,state.lines),links=g.children.filter(i=>!done(i));
 const build=done(id)?null:p.nextRun(g,b,done,state.lines);
 const recipes=uniq(g.targets.flatMap(n=>p.chain(n)));
 const requirements=[g.people.join(id===3843?' and ':' or '),g.stage,g.targets.join(' + '),...keys(g.mode).map(k=>k+(g.mode[k]?' on':' off'))].filter(Boolean);
 const relevant=(g.starters||[]).filter(c=>p.openChar(c,done)&&(!g.people.length||g.people.includes(c))&&
  (p.starts(c,done).some(start=>start.some(n=>g.roots.includes(n)))||g.roots.some(n=>p.method(n,p.fresh(c),done)==='Character gift')));
 const chain=gates.map(x=>'<div class="clause"><small>'+esc(x.label)+(x.ids.length>1?' · '+x.count+' of '+x.ids.length:'')+'</small>'+x.ids.map(i=>btn('detail',esc(goal(i).match),i,'chip')).join('')+'</div>').join('');
 let checklist='';
 if(id===3843||id===3842){
  const steps=id===3843?g.people.map(p.partKey):g.targets;
  checklist='<h3>Progress across runs</h3>'+steps.map(n=>'<div class="family">'+btn('line',state.lines.includes(n)?ic('check',16):'',n,'tick '+(state.lines.includes(n)?'yes':''),'Check '+n)+esc(n)+'</div>').join('')
 }
 if(id===4372){
  const uses=['Morning Star · Leon Belmont','Spectral Sword · Eric Lecarde','Coat of Arms · Jonathan Morris',"Belnades’ Spellbook · Charlotte Aulin",'Ebony Diabologue · Shaft'];
  checklist='<h3>Selectors used</h3>'+uses.map(n=>'<div class="family">'+btn('line',state.lines.includes(n)?ic('check',16):'',n,'tick '+(state.lines.includes(n)?'yes':''),'Check '+n)+esc(n)+'</div>').join('')
 }
 tmp={detail:id,build};
 const start=build?.focus.filter(i=>i!==id)||[];
 const path=p.progress(done,state.lines).path(id);
 openDialog(g.match,'<div class="intro">'+medal(g)+'<div>'+badge(setName(g))+' '+badge(g.kind)+'<p>'+esc(g.desc)+'</p></div></div>'+
  (directionsFor(id)?'<p>'+esc(directionsFor(id))+'</p>':'')+
  (requirements.length?'<p><b>Requirements</b> · '+esc(requirements.join(' · '))+'</p>':'')+
  (path.length>1?'<h3>Unlock path</h3><div class="chips">'+path.map(i=>btn('detail',esc(goal(i).match),i,'chip')).join(' → ')+'</div>':'')+
  (gates.length&&!done(id)?'<h3>Missing prerequisites</h3>'+chain:'')+
  (start.length?'<h3>Start here</h3>'+start.map(i=>smallGoal(goal(i))).join(''):'')+
  (build?.start?.length?'<p><b>Start with</b> · '+esc(build.start.join(' + '))+(C[build.char].start[0]!==build.start[0]?' · Select the alternate starter':'')+'</p>':'')+
  (build?'<p><b>Next run</b> · '+esc(build.char)+' · '+esc(build.stage)+' · '+esc(shortModes(build.settings))+'</p>':'')+
  '<div class="actions">'+(id===3600?btn('nav','Open Adventure checklist','adventure','btn primary'):build?btn('planGoal',start.length?'Load prerequisite run':'Load this run',id,'btn primary'):'')+
  (!done(id)?btn('pin',state.pinned.includes(id)?'Unpin':'Pin goal',id):'')+(!got(id)?btn('tick',done(id)?'Undo check':'Mark done locally',id):badge('Steam earned','mint'))+'</div>'+
  (!done(id)&&!build&&!g.adv?note(g.kind==='Milestone'?'Complete the listed condition and update progress.':'Check your seals, weapon limit and any remaining checklist steps. No compatible run is available for this goal.'):'')+
  (relevant.length?'<h3>Available starters or character gifts</h3><div class="chips">'+relevant.map(n=>btn('chooseChar',art(C[n])+esc(n),n,'chip')).join('')+'</div>':'')+
  checklist+family(id)+(recipes.length?'<h3>Evolution requirements</h3>'+recipes.map(r=>recipeRow(r)).join(''):'')+
  (links.length?'<h3>Helps unlock</h3><div class="chips">'+links.map(i=>btn('detail',esc(goal(i).match),i,'chip')).join('')+'</div>':''),true)
}
// Only a snapshot of the inputs determines the route. Editing equipment does
// not mutate the search cache, and switching profiles never shares progress.
let routeCache;
function routes(opts){
 const key=JSON.stringify([stamp(),db.goals.filter(g=>done(g.id)).map(g=>g.id),opts]);
 if(key!==routeCache?.key)routeCache={key,result:p.schedule(done,opts)};
 return routeCache.result
}
const modeLine=settings=>keys(settings).filter(k=>settings[k]).join(' · ')||'All modes off';
const goalLabel=id=>goal(id).name.replace(/^EXTRA: /,'');
function preview(path){
 if(path.length<2)return '';
 return '<details class="forecast"><summary>Projected route · '+path.length+' runs</summary>'+
  '<p>Assumes each target is earned. Only the first run is ready to load. Sync after playing to recalculate.</p>'+
  path.map((r,i)=>'<div class="segment"><b>'+(i+1)+'</b>'+art(C[r.char])+'<div><strong>'+esc(r.char)+' · '+esc(r.start.join(' + ')||'No weapon')+'</strong><span>'+
   esc(r.stage+(r.settings.Inverse?' · Inverse':''))+'</span><small>'+esc(r.ids.map(goalLabel).join(' · ')||r.steps.map(t=>t[1]).join(' / '))+'</small></div></div>').join('')+'</details>'
}
function planCard(r,i,recommended){
 const build=p.buildPlan(r),d=p.describe(r,build,done,state.lines);
 const need=d.acquisition.filter(x=>x.method==='Level up'||x.method==='After weapon');
 const collect=d.acquisition.filter(x=>!need.includes(x));
 const gs=r.ids.map(goal),side=r.bonus.map(goal);
 const key=p.clean([r.char,r.stage,d.skin,...r.start,...keys(r.gear),...r.outputs,...gs.concat(side).flatMap(g=>[g.name,g.desc])].join(' '));
 const info=[r.start.join(' + ')||'No weapon',d.skin,shortModes(r.settings)].filter(Boolean);
 return '<article class="plan'+(recommended?' topRun':'')+'" data-q="'+esc(key)+'">'+art(C[r.char],'big')+'<div class="grow">'+
  '<div class="planLine">'+(recommended?badge('Recommended','mint'):'')+badge(r.ids.length?r.ids.length+' target'+(r.ids.length===1?'':'s'):'Partial progress','golden')+
  (r.pins.length?badge('Pinned'):'')+'</div>'+
  '<strong>'+esc(r.char)+' · '+esc(r.stage)+'</strong><span>'+esc(info.join(' · '))+'</span>'+
  (gs.length?'<p class="mainRewards">'+esc(gs.map(g=>goalLabel(g.id)).join(' · '))+'</p>':'')+
  (need.length?'<p><b>Pick</b> '+esc(need.map(x=>x.n).join(' / '))+'</p>':'')+
  (collect.length?'<p><b>Other sources</b> '+esc(collect.map(x=>x.n+' ('+x.method+')').join(' / '))+'</p>':'')+
  (d.damage.length?'<p><b>Before evolving</b> '+esc(d.damage.map(g=>g.desc).join(' '))+'</p>':'')+
  (side.length?'<p><b>Also progresses</b> '+esc(side.map(g=>goalLabel(g.id)).join(' · '))+'</p>':'')+
  '<details><summary>Requirements and settings</summary><p>'+esc(modeLine(r.settings))+' · '+r.slots+' slots</p>'+
  groups(gs.concat(side),rows=>esc(rows.map(g=>g.desc).join(' ')))+
  (d.opens.length?'<p><b>Opens next</b> '+esc(d.opens.map(goalLabel).join(' · '))+'</p>':'')+'</details></div>'+
  btn('useplan','Load '+ic('next',15),i,recommended?'btn primary sm':'btn sm')+'</article>'
}
function showPlans(filters={}){
 if(typeof filters!=='object')filters={};
 const opts={...planOptions(),...filters};
 const {plans,path}=routes(opts);
 tmp={plans,opts};
 const choices=[['all','All achievements']];
 for(const [id,title] of Object.entries(db.groups)){
  const count=db.goals.filter(g=>g.group===+id&&!done(g.id)).length;
  if(count||id==opts.group)choices.push([id,title+' ('+count+')']);
 }
 const controls='<div class="routeControls">'+
  '<label>Focus<select id="planGroup">'+options(choices,opts.group)+'</select></label>'+
  '<label>Character<select id="planChar">'+options([['','Best available'],...keys(C).filter(c=>p.openChar(c,done)).sort().map(c=>[c,c])],opts.char||'')+'</select></label>'+
  '<label>Stage<select id="planStage">'+options([['','Best available'],...keys(S).filter(s=>!p.stageGate(s)||done(p.stageGate(s))).sort().map(s=>[s,s])],opts.stage||'')+'</select></label></div>';
 const other=db.goals.filter(g=>!done(g.id)&&(opts.group==='all'||g.group===+opts.group)&&!p.prereq(g,done,state.lines).length&&(g.adv||g.kind==='Milestone'||g.kind==='Checklist'&&([3840,4357].includes(g.id)||!p.pendingLines(g.id,done,state.lines).length)));
 const alternative=plans.length>1?'<h3 class="altHeading">Other runs you can start now</h3>':'';
 let noMatch=missing()?'No matching run. Try another stage, clear a seal or change your weapon limit.':'All achievements complete.';
 if(!plans.length&&(opts.seals.length||opts.slots<6)){
  const retry=p.bestRuns(done,{...opts,seals:[],slots:6})[0];
  if(retry){
   const blocked=uniq([...retry.start,...keys(retry.gear),...retry.outputs]).filter(n=>opts.seals.includes(n));
   const needed=uniq([...retry.start,...keys(retry.gear)]).filter(n=>G[n].type==='weapon').length;
   noMatch='For a '+retry.char+' run on '+retry.stage+', '+[
    blocked.length?'unseal '+blocked.join(', '):'',needed>opts.slots?'allow '+needed+' weapon slots':''
   ].filter(Boolean).join(' and ')+'.';
   if(!blocked.length&&needed<=opts.slots)noMatch='Try the default six weapon slots with no seals.';
  }
 }
 const pins=state.pinned.filter(i=>!done(i));
 const pinNote=pins.length&&!plans.some(r=>r.pins.length)?note('No pinned goal or prerequisite fits these filters.'):'';
 openDialog('Suggested runs',controls+
  '<div class="line">'+badge(b.slots+' weapon slots')+' '+badge(b.seals.length+' seals')+btn('setup','Settings','','textbtn')+btn('seals','Seals','','textbtn')+
   '<label class="setToggle"><input id="planSets" type="checkbox" '+(opts.includeSets?'checked':'')+'> Include unchecked set pieces</label></div>'+pinNote+
  (opts.includeSets?'<p class="muted">Steam may have no record of individual evolutions. Check them off in the achievement details to avoid repeats.</p>':'')+
  (plans.length?search('planq','Search available runs'):'')+
  '<div id="planlist">'+(plans.length?planCard(plans[0],0,true)+preview(path)+alternative+plans.slice(1).map((r,i)=>planCard(r,i+1,false)).join(''):'')+'</div>'+
  '<p id="noPlans" '+(plans.length?'hidden':'')+'>'+esc(noMatch)+'</p>'+
  (other.length?'<details'+(plans.length?'':' open')+'><summary>Outside a single run · '+other.length+'</summary>'+other.map(g=>smallGoal(g)).join('')+'</details>':'')+
  '<p class="muted">The planner compares short sequences. Drops, character purchases and collection progress depend on your save. Loading a run remembers its focus.</p>',true)
}
function runView(){
 const a=p.advice(b,done,state.lines),{live,picks,goalsHere,blocked,side}=a,gate=p.charGate(b.char),starter=b.start||C[b.char]?.start||[],ready=live.filter(r=>r.ready),sealed=live.filter(r=>r.sealed||r.lack.some(([n])=>b.seals.includes(n)));
 const targets=uniq([...b.focus,...state.pinned]).filter(i=>!done(i));
 let warnings='';
 const sg=p.stageGate(b.stage);
 if(sg&&!done(sg))warnings+=note('Unlock this stage first. '+btn('detail',esc(goal(sg).desc),sg,'textbtn'));
 if(b.settings.Inverse&&!done(1294))warnings+=note('Unlock Inverse with Gracia’s Mirror.');
 if(b.settings.Endless&&!done(1295))warnings+=note('Unlock Endless with the Seventh Trumpet.');
 if(b.start?.[0]&&b.char&&p.startGate(b.char,b.start[0])!==gate&&!done(p.startGate(b.char,b.start[0])))warnings+=note('Unlock this starting weapon first. '+btn('detail',esc(goal(p.startGate(b.char,b.start[0])).desc),p.startGate(b.char,b.start[0]),'textbtn'));
 if(b.special&&!done(b.special)&&!goalsHere.concat(side).some(g=>g.id===b.special))warnings+=note('This setup no longer matches '+esc(goal(b.special).desc)+' '+btn('plans','Replan','','textbtn'));
 if(gate&&!done(gate))warnings+=note('Steam still shows '+btn('detail',esc(b.char),gate,'textbtn')+' locked. '+esc(goal(gate)?.desc));
 for(const [mode,id] of [['Random Events',1567],['Random Level Ups',1806],['Arcanas',778],['Limit Break',1050],['Hurry',774]]){
  if(b.settings[mode]&&!done(id))warnings+=note(esc(mode)+' needs '+btn('detail',esc(goal(id).match),id,'textbtn')+'.');
 }
 if(b.slots<6&&!done(540))warnings+=note('To limit weapon slots, unlock '+btn('detail','Mindbender',540,'textbtn')+'.');
 if(b.char&&!gate&&!p.openChar(b.char,done))warnings+=note('Steam does not confirm this character. Use a verified character for run suggestions.');
 if(b.settings['Random Level Ups']&&b.special!==4884)warnings+=note('Random Level Ups is on. Turn it off in game to choose your items manually.');
 if(b.resync)warnings+=note('Your saved build is still here. '+btn('plans','Choose a new plan','','textbtn'));
 if(a.lost.length)warnings+=note('This build no longer fits '+esc(a.lost.map(goalLabel).join(', '))+'. Undo your last change or '+btn('plans','replan','','textbtn'));
 if(sealed.length)warnings+=note('Check your seals for '+esc(sealed.map(x=>x.out).join(', '))+'.');
 if(blocked.length){const n=blocked[0];warnings+=note(n==='Mart-Hello'&&b.stage==='Biggus Discus'?'Get Mart-Hello south of spawn. Add it as a weapon after the pickup.':esc(n)+' may need a starter or a map pickup. '+esc(reason(n)||'Check the character selector.'))}
 const compare=picks.length?btn('compare',ic('card',18)+'Compare new items','','btn compare'):'';
 const list=groups(goalsHere,rows=>rows.map(g=>smallGoal(g)).join(''))+(side.length?'<details><summary>Additional progress · '+side.length+'</summary>'+side.map(g=>smallGoal(g)).join('')+'</details>':'')||empty(missing()?'No compatible targets for this setup. '+btn('plans','Find another run','','textbtn'):'All achievements complete.');
 return runBrief(a)+'<div class="columns"><div class="stack"><section class="panel build">'+cardTitle('run','Current build','<div class="line">'+btn('undo',ic('undo'),'', 'mini bare','Undo last build change',undo.length?'':'disabled')+btn('reset',ic('refresh',15)+'New run','','textbtn')+'</div>')+
 '<div class="selectors">'+selector('char',C[b.char],b.char)+selector('stage',S[b.stage],b.stage)+'</div>'+
 '<div class="levelrow"><label for="level">Level</label><div class="counter">'+btn('level',ic('minus',14),-1,'','Decrease level')+'<input id="level" type="number" min="1" max="999999" value="'+b.level+'">'+btn('level',ic('plus',14),1,'','Increase level')+'</div><span class="flex"></span>'+btn('setup',ic('settings',16)+'Settings','','textbtn')+btn('seals',ic('ban',15)+'Seals'+(b.seals.length?' ('+b.seals.length+')':''),'','textbtn')+'</div>'+
 slots('weapon',b.slots)+slots('passive',6)+slots('arcana',3)+
 (starter.length?'<div class="tip">Starter · '+esc(starter.join(' + '))+' · Edit its level in the weapon slot.</div>':'')+
 '</section><section class="panel evolive">'+cardTitle('book','Evolution paths',btn('nav','All recipes '+ic('next',15),'recipes','textbtn'))+(b.recipe?'<div class="line">Target · '+esc(b.recipe)+btn('unrecipe','Clear','','textbtn')+'</div>':'')+
 (b.recipe&&!live.some(v=>v.out===b.recipe)?p.chain(b.recipe).filter(r=>!b.history.includes(r.out)&&!b.items[r.out]).map(r=>recipeRow(r,true)).join(''):'')+(live.length?live.map(v=>recipeRow(v,true)).join(''):b.recipe?'':empty('Add a base weapon to see its evolution.'))+'</section>'+
 (targets.length?'<section class="panel">'+cardTitle('pin','Pinned goals')+targets.map(id=>smallGoal(goal(id),true)).join('')+'</section>':'')+'</div>'+
 '<div class="stack"><section class="panel picks">'+cardTitle('star','Still to pick',badge(a.shopping.length+' missing'))+
 warnings+(ready.length?ready.map(r=>btn('evolve',ic('chest')+'Record '+esc(r.out),r.out,'btn ready','Record the evolution after opening a suitable chest')).join(''):'')+
 shoppingList(a.shopping)+compare+'</section>'+
 '<section class="panel here">'+cardTitle('trophy','This run',badge(goalsHere.length+' targets','golden'))+overview(a)+list+'</section></div></div>'
}
function recipeRow(r,live=false){
 const {ready,lack,req,note:hint,sealed}=p.check(b,r);
 const rows=req.map(([n,l])=>'<span class="ing '+(b.items[n]>=l?'have':'')+'" title="'+esc(n)+'">'+art(G[n])+'<span>'+esc(n)+'<small>'+(b.items[n]?'Lv '+b.items[n]+' / '+l:l===1?'Hold · Lv 1':'Lv '+l)+(b.seals.includes(n)?' · Sealed':'')+'</small></span></span>').join('<b class="op">+</b>');
 const recorded=b.items[r.out]||b.history.includes(r.out);
 const action=recorded?badge('Recorded','mint'):ready?btn('evolve','Record',r.out,'btn sm ready'):btn('recipe',b.recipe===r.out?'Tracking':'Track',r.out,'btn sm');
 const tech=p.techs[r.w[0]]?'Glimmer '+p.techs[r.w[0]]+' with '+r.w[0]+' before opening the chest.':'';
 return '<div class="recipe"><div class="formula">'+rows+'<b class="op">'+ic('next')+'</b><span class="ing result">'+art(G[r.out])+'<span>'+esc(r.out)+'<small>'+(sealed?'Sealed':recorded?'Obtained':ready?'Check evolution chest':lack.length+' needed')+'</small></span></span></div>'+action+
 ((r.note||tech||hint)?'<p class="hint">'+esc(r.note||hint||tech)+'</p>':'')+'</div>'
}
let book,bookFilter,bookData,expandedRecipe='';
const bookOrder=[['build','Build first'],['fewest','Fewest missing'],['passive','By passive'],['set','By set'],['pack','By DLC'],['weapon','Weapon A–Z'],['result','Result A–Z']];
const bookStatus=[['all','All'],['build','In build'],['one','1 missing'],['ready','Items ready'],['goals','Open goals'],['unchecked','Unchecked'],['checked','Checked'],['sealed','Sealed']];
function bookSelect(key,label,choices,extra=''){
 return '<label class="bookSelect '+extra+'"><span>'+label+'</span><select aria-label="'+label+'" id="book-'+key+'" data-book="'+key+'">'+options(choices,bookFilter[key])+'</select></label>'
}
function passiveIndex(result){
 if(bookFilter.order!=='passive')return '';
 const buttons=book.passives.filter(n=>result.passCounts.has(n)).map(n=>{
  const held=b.items[n],selected=bookFilter.passive===n;
  const title=n+' ('+result.passCounts.get(n)+')'+(held?' in build':'');
  return btn('bookPassive',art(G[n])+'<span>'+result.passCounts.get(n)+'</span>',n,
   'passIcon'+(held?' held':'')+(selected?' selected':''),title,'aria-pressed="'+selected+'"')
 }).join('');
 return buttons?'<div class="passIndex" role="group" aria-label="Find all recipes for a passive">'+buttons+'</div>':''
}
function recipesView(){
 bookData=book.snapshot(b,done,state.lines);
 const {progress}=bookData;
 const result=book.select(bookData,bookFilter);
 const passives=[['','All passives'],['none','No passive this step'],...book.passives.map(n=>[n,(b.items[n]?'✓ ':'')+n])];
 const mobileSets=[['','All sets'],...progress.map(s=>[s.id,s.name+'  '+s.checked+'/'+s.names.length])];
 const mobilePacks=[['','All content'],...book.packs.map(n=>[n,n])];
 const controls='<div class="bookTools"><div class="bookSearch"><span>Search</span>'+search('recipeq','Weapon, result, character or tech',bookFilter.query)+'</div>'+
  bookSelect('passive','Passive',passives)+bookSelect('type','Recipe type',[['','All types'],['union','Weapon unions'],['gift','Gifts'],['chain','Multi-step'],['max','Maxed passive']])+
  bookSelect('order','Sort by',bookOrder)+bookSelect('set','Evolution set',mobileSets,'mobileOnly')+bookSelect('pack','DLC',mobilePacks,'mobileOnly')+'</div>';
 return '<div class="bookPage"><aside class="panel bookShelf" id="bookShelf">'+bookShelf(result)+'</aside>'+
  '<section class="bookMain"><div class="panel bookBar">'+controls+'<div id="bookStatus">'+statusBar(result)+'</div></div>'+
  '<section class="panel bookResults" id="booklist">'+recipesList(result)+'</section></section></div>'
}
function bookShelf(result){
 const pick=(key,id,label,cls='')=>{
  const active=bookFilter[key]===id;
  return btn(key==='set'?'bookSet':'bookPack',label,id,'shelfRow '+cls+(active?' selected':''),'','aria-pressed="'+active+'"')
 };
 const sets=bookData.progress.map(s=>{
  const size=s.names.length;
  return pick('set',s.id,art(G[s.name])+'<span class="shelfName"><strong>'+esc(s.name)+'</strong><span class="bookMeter"><i style="width:'+(100*s.checked/size)+'%"></i></span></span><small>'+s.checked+'/'+size+'</small>','setRow')
 }).join('');
 const packs=book.packs.map(name=>{
  const id=keys(db.groups).find(k=>db.groups[k]===name);
  const sprite=db.badges[id]?art({name,art:db.badges[id]}):ic('castle',18);
  return pick('pack',name,sprite+'<span>'+esc(name)+'</span><small>'+result.packCounts[name]+'</small>')
 }).join('');
 return '<div class="shelfTitle">'+ic('book',16)+'Evolution sets'+btn('bookSet','All','','shelfAll'+(!bookFilter.set?' on':''))+'</div>'+sets+
  '<div class="shelfTitle shelfBreak">'+ic('castle',16)+'Game &amp; DLC'+btn('bookPack','All','','shelfAll'+(!bookFilter.pack?' on':''))+'</div>'+packs
}
function statusBar(result){
 return passiveIndex(result)+'<div class="bookTabs">'+bookStatus.map(([key,title])=>{
  const active=bookFilter.status===key;
  return btn('bookStatus',esc(title)+' <span>'+result.counts[key]+'</span>',key,'bookTab'+(active?' chosen':''),'','aria-pressed="'+active+'"')
 }).join('')+'</div>'
}
function bookIngredient(n,lv,isPassive){
 const have=!!b.items[n],max=G[n].max;
 const text=b.seals.includes(n)&&!have?'Sealed':have?'Lv '+b.items[n]+' / '+lv:lv===1?'Hold':lv===max?'Max · Lv '+lv:'Lv '+lv;
 const inner=art(G[n])+'<span>'+esc(n)+'<small>'+esc(text)+'</small></span>';
 const cls='bookIng'+(have?' held':'')+(b.items[n]>=lv?' have':'');
 if(isPassive)return btn('bookPassive',inner,n,cls+' passive','Filter by '+n);
 return '<span class="'+cls+'">'+inner+'</span>'
}
function recipeSteps(e){
 const r=e.r;
 const chain=e.chain.map((step,i)=>{
  const {req}=p.check(b,step);
  const ingredients=req.map(([n,l])=>esc(n)+(l>1?' <em>Lv '+l+'</em>':'')).join(' + ');
  const tech=step.w.map(n=>p.techs[n]).filter(Boolean);
  const hints=[step.note,tech.length?'Glimmer '+tech.join(', ')+' before the chest.':''].filter(Boolean);
  return '<div class="bookStep"><b>'+(i+1)+'</b><div>'+ingredients+' → <strong>'+esc(step.out)+'</strong>'+
   (hints.length?'<small>'+esc(hints.join(' '))+'</small>':'')+'</div></div>'
 }).join('');
 const goals=e.goals.map(g=>btn('detail',(done(g.id)?ic('check',14):ic('trophy',14))+esc(g.name),g.id,'chip')).join('');
 const needs=e.missing.map(n=>{
  const how=p.method(n,b,done);
  const hint=how==='Level up'?'':how||reason(n)||'Check unlock';
  return esc(n)+(hint?' ('+esc(hint)+')':'')
 });
 const info=(label,body)=>body?'<p><b>'+label+'</b> '+body+'</p>':'';
 return '<div class="bookMore">'+chain+
  info('Missing items',needs.join(' · '))+info('Sealed',esc(e.blocked.join(' · ')))+
  info('Starting characters',esc(e.starters.join(' · ')))+
  (goals?'<div class="chips">'+goals+'</div>':'')+'</div>'
}
function bookRow(e){
 const {r,check}=e,expanded=expandedRecipe===r.out;
 const proof=e.proof?(got(e.proof)?'Confirmed by Steam · ':'Confirmed by local goal · ')+goalLabel(e.proof):'';
 const tick=btn('bookCheck',e.confirmed?ic('check',15):'',r.out,'tick bookTick'+(e.confirmed?' yes':''),
  proof||((e.local?'Uncheck ':'Mark collected · ')+r.out),'aria-pressed="'+e.confirmed+'"'+(proof?' disabled':''));
 const direct=check.req.map(([n,l])=>bookIngredient(n,l,Object.hasOwn(r.p,n))).join('<span class="bookPlus">+</span>');
 const status=e.obtained?'In this run':e.blocked.length?'Sealed':e.ready?(e.techs.length?'Check tech':'Chest ready'):
  check.note?'Special condition':e.missing.length?e.missing.length+' missing':e.pending.length>1?'Earlier step':'Items held';
 const action=e.obtained?badge('Recorded','mint'):e.ready?btn('evolve','Record',r.out,'btn sm ready','Record '+r.out+' after obtaining it in game'):
  e.tracked?btn('unrecipe',ic('check',13)+'Tracked','','btn sm mint','Stop tracking '+r.out):
  btn('recipe','Track',r.out,'btn sm','Track '+r.out);
 const meta=[e.pack,...e.groups.map(s=>s.name)].join(' · ');
 const hint=[r.note,...e.techs.map(t=>'Glimmer '+t)].filter(Boolean);
 return '<article class="bookRow'+(expanded?' expanded':'')+'" data-recipe="'+esc(r.out)+'">'+tick+
  '<div class="bookInputs">'+direct+'</div><span class="bookArrow">'+ic('next',17)+'</span>'+
  btn('bookExpand',art(G[r.out])+'<span><strong>'+esc(r.out)+'</strong><small>'+esc(meta)+'</small></span>',r.out,'bookOutput','Recipe details for '+r.out,'aria-expanded="'+expanded+'"')+
  '<div class="bookActions"><span class="bookState '+(e.ready||e.obtained?'mint':e.blocked.length?'blocked':'')+'">'+esc(status)+'</span>'+action+
  btn('bookExpand',ic('down',16),r.out,'bookExpand','Show steps for '+r.out,'aria-expanded="'+expanded+'"')+'</div>'+
  (hint.length&&!expanded?'<small class="bookHint">'+esc(hint.join(' · '))+'</small>':'')+(expanded?recipeSteps(e):'')+'</article>'
}
function recipesList(result){
 const {rows,sections}=result,f=bookFilter;
 const current=bookData.progress.find(s=>s.id===f.set);
 const filters=[current?.name,f.pack,f.passive==='none'?'No passive':f.passive].filter(Boolean);
 const progress=current?btn('detail',ic('trophy',14)+current.checked+'/'+current.names.length+' checked',current.id,'textbtn','Open '+current.name+' checklist'):'';
 const heading='<div class="bookCount"><strong aria-live="polite">'+rows.length+' / '+db.recipes.length+' recipes</strong>'+
  (filters.length?'<span>'+esc(filters.join(' · '))+'</span>':'')+progress+'<div class="bookLinks">'+btn('bookJump',ic('settings',14)+'Filters','','textbtn')+btn('bookReset',ic('refresh',14)+'Reset','','textbtn')+'</div>'+'</div>';
 const intro=f.status==='one'?'One new item is missing across the entire recipe. You may still need levels, a tech or a chest.':
   f.status==='ready'?'All required items are at the right levels. Check any listed tech, then record the result after you collect it.':
   f.order==='passive'?'Choose an icon to see every recipe using that passive. Each recipe is listed once under its first passive.':
   f.status==='checked'||f.status==='unchecked'||current?'Checks include Steam evidence and your local collection. Unchecked entries may already be in your save.':
  'Click a passive to filter. Expand a result for the full recipe. Checkboxes save collection progress locally.';
 const list=[...sections].map(([name,es])=>{
  const header=name?'<h3 class="bookSection">'+(G[name]?art(G[name]):'')+esc(name)+'<span>'+es.length+'</span></h3>':'';
  return header+es.map(bookRow).join('')
 }).join('');
 return heading+'<p class="bookHelp">'+intro+'</p>'+(list||empty('No recipes match. '+btn('bookReset','Clear filters','','textbtn')))
}
function keepBookFocus(){
 const active=document.activeElement;
 if(!active?.matches('.bookPage button[data-ac]'))return ()=>{};
 const row=active.closest('.bookRow')?.dataset.recipe;
 const {ac,v}=active.dataset;
 return ()=>{
  const next=[...main.querySelectorAll('.bookPage button[data-ac]')].find(el=>
   el.dataset.ac===ac&&el.dataset.v===v&&el.className.split(' ')[0]===active.className.split(' ')[0]&&
   el.closest('.bookRow')?.dataset.recipe===row);
  next?.focus({preventScroll:true})
 }
}
function refreshBook(){
 const refocus=keepBookFocus();
 const result=book.select(bookData,bookFilter);
 $('#bookShelf').innerHTML=bookShelf(result);
 $('#bookStatus').innerHTML=statusBar(result);
 $('#booklist').innerHTML=recipesList(result);
 for(const field of main.querySelectorAll('[data-book]'))field.value=bookFilter[field.dataset.book];
 refocus();
}
function bookPick(key,v){
 bookFilter[key]=key==='status'||bookFilter[key]!==v?v:'';
 expandedRecipe='';
 refreshBook();
 const bar=main.querySelector('.bookBar');
 if(bar.getBoundingClientRect().top<0)bar.scrollIntoView({block:'start'})
}
function bookExpand(n){
 const i=bookData.rows.findIndex(e=>e.r.out===n);
 if(i===-1)return;
 const old=expandedRecipe,refocus=keepBookFocus();
 expandedRecipe=old===n?'':n;
 for(const el of main.querySelectorAll('.bookRow')){
  const id=el.dataset.recipe;
  if(id===old||id===n)el.outerHTML=bookRow(bookData.rows.find(e=>e.r.out===id))
 }
 refocus();
}
function bookCheck(n){
 const e=bookData.rows.find(e=>e.r.out===n);
 if(!e||e.proof)return;
 stash();tickList(state.lines,n);save();
 bookData=book.snapshot(b,done,state.lines);
 main.querySelector('.hero').outerHTML=hero();
 const select=$('#book-set');
 for(const set of bookData.progress)select.querySelector('option[value="'+set.id+'"]').textContent=set.name+'  '+set.checked+'/'+set.names.length;
 refreshBook();
 notify((e.local?'Unchecked · ':'Collected locally · ')+n)
}
function goalsView(){
 let sets=[['all','All sets'],...Object.entries(db.groups).filter(([i])=>db.goals.some(g=>g.group==i))];
 return '<div class="goalpage"><aside class="panel groups">'+cardTitle('list','Collections')+sets.map(([id,n])=>{
 const gg=db.goals.filter(g=>id==='all'||g.group==id),left=gg.filter(g=>!done(g.id)).length;
 return btn('group',(db.badges[id]?art({art:db.badges[id],name:n}):ic(id==='all'?'trophy':id==0?'castle':'star'))+'<span>'+esc(n)+'</span><small>'+(left||'✓')+'</small>',id,'group '+(filter.group==id?'chosen':''))}).join('')+'</aside><section class="panel goalpanel"><div class="filters">'+search('goalq','Search achievement, weapon, character or stage',filter.query)+'<select id="axis" aria-label="Requirement type">'+options([['any','All requirements'],...axes.map(k=>[k,k])],filter.axis||'any')+'</select><select id="show" aria-label="Achievement status">'+options([['open','Remaining'],['all','All achievements'],['pins','Pinned'],['done','Completed'],['local','Local checks']],filter.show)+'</select><select id="order" aria-label="Sort achievements">'+options([['relevance','Build first'],['name','Name'],['set','By set']],filter.sort)+'</select></div><div id="goalitems">'+goalList()+'</div></section></div>'
}
function goalList(){
 const live=new Set(p.advice(b,done,state.lines).goalsHere.map(g=>g.id)),q=p.clean(filter.query);
 let gg=db.goals.filter(g=>(!filter.axis||filter.axis==='any'||filter.axis==='Character'&&g.people.length||filter.axis==='Weapons'&&g.roots.length||filter.axis==='Map'&&g.stage||filter.axis==='Special'&&(g.axis==='Special'||keys(g.mode).length||g.kind!=='Run'))&&(filter.group==='all'||filter.group==g.group)&&({open:!done(g.id),done:done(g.id),all:true,local:state.ticks.includes(g.id),pins:state.pinned.includes(g.id)&&!done(g.id)})[filter.show]);
 gg=gg.filter(g=>!q||p.clean([g.name,g.desc,g.stage,setName(g),...g.people,...g.targets,...g.roots,...keys(g.requires.need),...g.starters,...g.targets.flatMap(n=>p.chain(n).flatMap(r=>keys(r.p)))].join(' ')).includes(q));
 const score=g=>Number(state.pinned.includes(g.id))*4+Number(live.has(g.id))*2+Number(!p.prereq(g,done,state.lines).length);
 if(filter.sort==='name')gg.sort((a,c)=>a.name.localeCompare(c.name));
 if(filter.sort==='relevance')gg.sort((a,c)=>score(c)-score(a));
 return '<div class="sub">'+gg.length+' '+(gg.length===1?'achievement':'achievements')+' · '+esc(db.groups[filter.group]||'All sets')+'</div>'+(gg.map(g=>smallGoal(g,true)).join('')||empty('No goals match these filters. '+btn('clearFilters','Reset filters','','textbtn')))
}
function adventureView(){
 return '<section class="panel">'+cardTitle('castle','Ode to Castlevania',badge(state.adv.length+' / 81','golden'))+
 '<p>Track the separate Adventure Progress menu here. Steam reports only the final achievement. These checks are saved locally.</p>'+
 (done(3600)?note('Adventure completion is already checked.'):note('Aim for level 100 to open the Planar Bazaar. On the final run, carry Vampire Killer as Richter in the Throne Room at 25:00. Complete every Progress entry once.'))+
 '<div class="filters">'+search('advq','Search Adventure objectives',advQ)+btn('advshow',state.showAdv?'Hide completed':'Show completed')+'</div><div id="advitems">'+advs()+'</div></section>'
}
function advs(){
 const map={};db.adventure.forEach((t,i)=>{
 if(!state.showAdv&&state.adv.includes(i)||!p.clean(t).includes(p.clean(advQ)))return;
 let k=/coffin/i.test(t)?'Coffins':/^(Evolve|Obtain|Fully)/.test(t)?'Evolutions':/^Survive/.test(t)?'Survival':/^(Defeat|Wield)/.test(t)?'Battles':/Find/.test(t)?'Pickups':'Levels';
 (map[k]??=[]).push(btn('adv',(state.adv.includes(i)?ic('check'):'<i></i>')+esc(t),i,'adv '+(state.adv.includes(i)?'checked':'')))
 });return keys(map).map(k=>'<h3>'+k+'</h3>'+map[k].join('')).join('')||empty(state.adv.length===81?'All 81 checked. Sync Steam to verify the achievement.':'No matching goals.')
}
function family(id){
 const lines=db.families[id];if(!lines)return '';
 const remaining=p.pendingLines(id,done,state.lines);
 return '<h3>Evolution checklist · '+(lines.length-remaining.length)+' / '+lines.length+'</h3><p>Individual achievements confirm some evolutions. Record the others after opening their chests.</p>'+
 lines.map(n=>{
  const source=p.lineSource(n,done),checked=!remaining.includes(n);
  const control=source?btn('detail',ic('check',16),source,'tick yes','Confirmed by '+goal(source).match):btn('line',checked?ic('check',16):'',n,'tick '+(checked?'yes':''),'Check '+n);
  const action=source?badge(got(source)?'Steam':'Local check','mint'):checked?'':btn('recipe','Track',n,'btn sm');
  return '<div class="family">'+control+'<span>'+esc(p.byResult[n].w.join(' + '))+' → '+esc(n)+'</span>'+action+'</div>'
 }).join('')+(!remaining.length&&!done(id)?'<p>All lines are accounted for. Sync after ending your run to confirm the set.</p>':'')
}
function itemLabel(n){
 const it=G[n];if(b.items[n])return b.items[n]>=it.max?'Max level':'Lv '+b.items[n]+' → '+(b.items[n]+1);
 if(b.seals.includes(n))return 'Sealed in planner';
 if(p.fishForms.includes(n))return 'Choose from Penshin Fatcha';
 if(n==='Amimic')return 'Biggus Discus boss drop';
 if(it.evo)return 'Evolution · record after chest';
 if(it.special)return 'Special item';
 if(reason(n))return 'Pool unlock missing';
 return (it.type==='arcana'?(it.dark?'Darkana':'Arcana'):it.dlc||slotNames[it.type])+' · max '+it.max
}
function selectorDialog(type){
 tmp={type,query:'',offered:[],filter:'all'};
 const choice=type==='compare',seal=type==='seal';
 openDialog(({char:'Choose character',stage:'Choose stage',compare:'Compare new items',seal:'Edit seals'})[type]||'Add '+slotNames[type]?.toLowerCase(),
 (choice?'<p>Compare up to five new items. Edit equipped items in Current build.</p><div id="choices"></div>':seal?'<p>Mark items you sealed in the game. Suggestions will exclude them.</p>':'')+
 '<div class="filters">'+search('pickq',choice?'Search offered weapons or passives…':'Search by name or DLC…')+(['char','weapon','compare','passive','seal'].includes(type)?'<select id="pickfilter" aria-label="Filter items">'+options(type==='char'?[['all','All characters'],['free','Likely available'],['locked','Missing unlock']]:[['all','All items'],['free','Likely available'],['evo','Evolutions'],['seals','Sealed only']],'all')+'</select>':'')+'</div><div id="picklist"></div>',true);pickerList()
}
function pickerList(){
 const {type,query,offered,filter:f}=tmp,q=p.clean(query),map=type==='char'?C:type==='stage'?S:G;
 const rec=p.advice(b,done,state.lines).picks,rank=n=>rec.find(t=>t.n===n)?.score||0;
 const list=keys(map).filter(n=>{
  const obj=map[n],t=obj.type;
  if(type==='compare'&&(b.items[n]||b.history.includes(n)||!p.available(n,b,done)||['Map pickup','Character gift','Boss drop'].includes(p.method(n,b,done))))return false;
  if(map===G&&type!=='seal'&&(type==='compare'?(t==='arcana'||obj.evo&&!b.items[n]||offered.includes(n)||!p.fit(b,n)):t!==type))return false;
  if(f==='free'&&(map===C?!p.openChar(n,done):!p.available(n,b,done)||b.seals.includes(n)))return false;
  if(f==='locked'&&(!p.charGate(n)||done(p.charGate(n))))return false;
  if(f==='evo'&&!obj.evo||f==='seals'&&!b.seals.includes(n))return false;
  return !q||p.clean([n,obj.dlc,...(obj.start||[])].join(' ')).includes(q)
 });
 const score=n=>(q&&p.clean(n).startsWith(q)?600:0)+(map===G?(type==='seal'&&b.seals.includes(n)?300:0)+rank(n)-(G[n].evo||G[n].special?20:0):map===C&&p.charGate(n)&&!done(p.charGate(n))?-10:0);
 list.sort((a,c)=>score(c)-score(a)||a.localeCompare(c));
 $('#picklist').innerHTML='<div class="sub">'+list.length+' matches</div><div class="picker">'+list.slice(0,100).map(n=>{
  const obj=map[n],info=map===C?(obj.start.join(' + ')||'Special starter')+(p.openChar(n,done)?'':p.charGate(n)?' · Locked':' · Verify in game'):map===S?(obj.minutes?obj.minutes+' min · ':'')+(obj.dlc||'Base game'):itemLabel(n);
  return btn('chosen',art(obj,type)+'<span><strong>'+esc(n)+'</strong><small>'+esc(info)+'</small></span>',n,'choice '+((type==='seal'&&b.seals.includes(n))?'sealed':''))}).join('')+'</div>'+(list.length>100?'<p>Showing the first 100. Type more to narrow the list.</p>':list.length?'':empty('No matching choices. Check your filters or slot limits.'));
 if(type==='compare'){
 const lineup=offered.map(n=>rec.find(x=>x.n===n)||{n,score:0,why:'No tracked combo · consider rerolling'}).sort((a,c)=>c.score-a.score);
 $('#choices').innerHTML=lineup.map((x,i)=>'<div class="comparepick">'+pickRow(x,i)+btn('dropOffer',ic('close',15),x.n,'mini bare','Remove '+x.n)+'</div>').join('')
 }
}
function edit(n){
 let it=G[n],starter=(b.start||C[b.char]?.start||[]).includes(n);
 openDialog(n,'<div class="intro">'+art(it,'big')+'<div>'+badge(slotNames[it.type])+' '+(starter?badge('Starter','golden'):'')+'<p>'+esc(it.dlc||'')+'</p></div></div>'+
 (it.max>1?'<h3>Current item level</h3><div class="chips">'+Array.from({length:Math.min(30,it.max)},(_,i)=>btn('itemLevel',i===it.max-1?'Max · '+it.max:i+1,i+1,'btn '+(b.items[n]===i+1?'gold':''))).join('')+'</div>':'')+
 (n==='Penshin Fatcha'||p.fishForms.includes(n)?'<h3>'+((b.items[n]===6)?'After opening the evolution chest':'Choose the form shown in game')+'</h3><div class="chips">'+p.fishForms.map(f=>btn('fish',esc(f),f,'btn sm')).join('')+'</div>':'')+
 p.from(n).map(r=>recipeRow(r,true)).join('')+'<div class="actions">'+(b.items[n]<it.max?btn('pick',ic('plus')+'Level up',n,'btn primary'):'')+btn('remove','Remove from build',n)+'</div>');tmp={item:n}
}
function showSetup(){
 openDialog('Run settings','<p>Mirror the settings on the stage selection screen. These switches only change the planner.</p><label class="field">Weapon limit<select id="slots">'+options([1,2,3,4,5,6].map(i=>[i,i]),b.slots)+'</select></label><div class="togglelist">'+keys(b.settings).map(n=>'<label><input type="checkbox" data-setting="'+n+'" '+(b.settings[n]?'checked':'')+'>'+esc(n)+'</label>').join('')+'</div>'+note('Use manual level-ups for planned builds. Switch off Endless for stage clears. Use Inverse only if the goal calls for it. Check Collection seals before starting.')+'<div class="actions">'+btn('saveSettings','Save settings','','btn primary')+'</div>')
}
function seals(){
 const a=p.advice(b,done,state.lines),hold=uniq([...keys(b.items),...a.reserve,...a.live.map(r=>r.out),...a.shopping.map(x=>x.n),...a.goalsHere.flatMap(g=>g.targets)]);
 const suggest=keys(G).filter(n=>G[n].type==='weapon'&&G[n].base&&!G[n].special&&!G[n].evo&&!hold.includes(n)&&!b.seals.includes(n)&&!a.goalsHere.some(g=>g.roots.includes(n))).slice(0,10);
 const chip=n=>btn('toggleSeal',art(G[n])+esc(n)+(b.seals.includes(n)?ic('close',13):ic('ban',13)),n,'chip');
 openDialog('Seal planner','<p>Set the same seals in <b>Collection</b> before you start. This list filters future recommendations. Keep the character’s starter, desired evolutions and required passives open.</p><h3>Keep available</h3><div class="chips">'+hold.filter(n=>G[n]).map(n=>b.seals.includes(n)?chip(n):'<span class="chip">'+art(G[n])+esc(n)+'</span>').join('')+'</div><h3>Optional seals for this build</h3><div class="chips">'+suggest.map(chip).join('')+'</div><h3>Recorded seals · '+b.seals.length+'</h3><div class="chips">'+b.seals.map(chip).join('')+'</div><div class="actions">'+btn('select','Edit all seals','seal','btn primary')+btn('clearSeals','Clear list')+'</div>',true)
}
function help(){openDialog('How Nightfall works','<p><b>Steam profile</b> · '+'Paste your public Steam profile URL and choose Look up achievements. Use the refresh button after a run.'+' Confirmed achievements are hidden by default. A checkmark tracks a goal locally until Steam confirms it. Use Achievements → Local checks to undo one.</p><p><b>Load a run</b> to set the character, its default starter, and a stage. The tracker cannot see your save, random choices, secret unlocks or purchases. Edit slots to match alternate skins, stage pickups or gifts. Still to pick lists missing items. Click a slot to edit its level. Undo reverses the last build edit.</p><p><b>Compare new items</b> ranks unequipped items you enter. Daily challenges, special conditions, technique unlocks and chests must be verified in game. “Record” means you have actually seen the evolution.</p><p>Suggested runs compare short routes through your unlocks. Each step assumes success on the previous run. Counters and partial checklists stay separate. Filter by DLC or lock in a character and stage before loading a plan. Steam can confirm a goal only after a sync. Adventure steps are independent.</p><hr><p>Steam Community provides achievement names, icons and public progress. Game sprites and stage images come from the Vampire Survivors Wiki. Reference data and artwork belong to their respective creators.</p><div class="sources">'+[
 ['Steam achievements','https://steamcommunity.com/stats/1794680/achievements/'],['Character index','https://justgameguides.com/game/vampire-survivors/characters'],['Evolution data','https://justgameguides.com/game/vampire-survivors/evolutions'],['Weapon sprites and mechanics','https://vampire.survivors.wiki/w/Weapons'],['Adventure checklist','https://justgameguides.com/game/vampire-survivors/adventures/ode-to-castlevania'],['Castlevania walkthrough','https://en.seinanities.com/2026/12/vampire-survivors-ode-to-castlevania-guide-part-1.html']].map(([k,v])=>'<a href="'+v+'" target="_blank" rel="noopener noreferrer">'+k+' ↗</a>').join('')+'</div>')}
function restart(next){
 stash();next.seals=b.seals.slice();b=next;view='run';save();modal.close();render();window.scrollTo(0,0)
}
function chooseChar(n,initial){
 const options=p.starts(n,done);
 if(!initial&&options.length>1){
  tmp={character:n,options};
  openDialog('Starting weapon','<p>Match the selected skin for '+esc(n)+'.</p><div class="chips">'+options.map((start,i)=>btn('starterChoice',esc(start.join(' + '))+(n==='Diva No. 5'?(i?' · Virginia':' · Retro Pod'):i?' · Alternate':' · Default'),i,'btn')).join('')+'</div>');
  return
 }
 const newb=p.fresh(n,b.stage,initial);
 newb.settings={...b.settings};newb.slots=b.slots;
 restart(newb);notify('Loaded '+n+'. Undo restores your previous build.')
}
function recorded(){save();modal.close();render()}
function tickList(list,i){const j=list.indexOf(i);if(j===-1)list.push(i);else list.splice(j,1)}
function addItem(n,advance=false){
 if(!G[n])return;
 if(advance&&!p.fit(b,n)){notify('Check your weapon slots, level or seals.');return}
 if(!advance&&b.items[n]){edit(n);return}
 stash();b.items[n]=Math.min(G[n].max,(b.items[n]||0)+1);
 if(advance)b.level++;b.seals=b.seals.filter(x=>x!==n);
 recorded();notify(n+' · Lv '+b.items[n]+(advance?' · Run level '+b.level:''))
}
const actions={
 bookExpand,bookCheck,
 bookSet:v=>bookPick('set',v),bookPack:v=>bookPick('pack',v),
 bookPassive:v=>bookPick('passive',v),bookStatus:v=>bookPick('status',v),
 bookJump:()=>{main.querySelector('.bookBar').scrollIntoView({block:'start'});$('#recipeq').focus({preventScroll:true})},
  bookReset:()=>{bookFilter=book.defaults();expandedRecipe='';delete state.bookOrder;save();$('#recipeq').value='';refreshBook();actions.bookJump()},
 nav:n=>{view=n;modal.close();render();window.scrollTo(0,0)},
 close:()=>modal.close(),profile:profileDialog,help,clearData,confirmClear,refresh:()=>profile?sync(profile.sid):profileDialog(),sync:()=>sync($('#steamuser').value),
 manual:()=>{cancelLookup();localStorage.setItem('nightfall.v1.mode','manual');err='';loadUser(null);modal.close();render()},
 reset:()=>openDialog('New run','<p>Replace this build. Your achievement progress, pinned goals and seals stay saved. Undo restores your last build.</p><div class="actions">'+btn('fresh','Empty build','','btn primary')+btn('repeat','Same setup')+btn('plans','Suggested runs')+'</div>'),
 fresh:()=>restart(p.fresh()),repeat:()=>{const r=p.fresh(b.char,b.stage,b.start);r.settings=b.settings;r.slots=b.slots;restart(r)},
 undo:()=>{if(undo.length){[b,state.lines]=JSON.parse(undo.pop());recorded()}},
 select:selectorDialog,compare:()=>selectorDialog('compare'),setup:showSetup,seals,
 saveSettings:()=>{stash();b.planned=false;b.slots=+$('#slots').value;modal.querySelectorAll('[data-setting]').forEach(el=>b.settings[el.dataset.setting]=el.checked);recorded()},
 toggleSeal:n=>{stash();tickList(b.seals,n);refreshPlan(true);save();render();seals()},
 clearSeals:()=>{stash();b.seals=[];refreshPlan(true);save();render();seals()},
 plans:showPlans,useplan:i=>{
  const run=tmp.plans[+i];
  if(!run||p.audit(run,done,state.lines).length){showPlans();return}
  state.scope=run.group;
  restart(p.buildPlan(run))
 },
 chooseChar:n=>chooseChar(n),starterChoice:i=>chooseChar(tmp.character,tmp.options[+i]),
 chosen:n=>{
 const t=tmp.type;
 if(t==='compare'){if(tmp.offered.length<5)tmp.offered.push(n);else{notify('Remove a choice to add another.');return}$('#pickq').value=tmp.query='';pickerList();$('#pickq').focus();return}
 if(t==='seal'){stash();tickList(b.seals,n);refreshPlan(true);save();render();pickerList();return}
 if(t==='char'){chooseChar(n);return}
 if(t==='stage'){stash();b.stage=n;b.plan=[];b.special=0;b.planned=false;recorded();return}
 addItem(n)
 },
 dropOffer:n=>{tmp.offered=tmp.offered.filter(v=>v!==n);pickerList()},
 edit,take:n=>{if(!b.items[n]&&!b.history.includes(n)&&p.fit(b,n))addItem(n)},pick:n=>addItem(n,true),remove:n=>{stash();delete b.items[n];recorded()},
 glimmer:n=>{
  if(!p.techs[n])return;
  stash();b.glimmers??=[];tickList(b.glimmers,n);save();render();
  const list=main.querySelector('.steps details');if(list)list.open=true
 },
 fish:n=>{
  if(!p.fishForms.includes(n)||!b.items[tmp.item]||!(tmp.item==='Penshin Fatcha'||p.fishForms.includes(tmp.item)))return;
  stash();
  if(b.items[tmp.item]===6)b.fishEvolved=true;
  delete b.items[tmp.item];b.items[n]=1;recorded()
 },
 itemLevel:i=>{stash();b.items[tmp.item]=+i;recorded()},
 level:i=>{stash();b.level=clamp(b.level+(+i),1,999999);save();render()},
 evolve:n=>{stash();if(p.evolve(b,p.byResult[n])){if(!state.lines.includes(n))state.lines.push(n);if(n===b.recipe)delete b.recipe;recorded();notify('Recorded '+n+' · Sync after the run')}else{undo.pop();notify('Check the requirements first.')}},
 recipe:n=>{stash();b.recipe=n;view='run';recorded();window.scrollTo(0,0);notify('Tracking '+n)},unrecipe:()=>{stash();delete b.recipe;recorded()},
 group:i=>{filter.group=i;render()},clearFilters:()=>{filter={group:'all',show:'open',query:'',sort:'relevance'};render()},
 tick:i=>{if(got(i))return;tickList(state.ticks,+i);refreshPlan(true);recorded();notify(done(i)?'Checked locally. Steam progress is unchanged.':'Local check removed.')},
 pin:i=>{tickList(state.pinned,+i);refreshPlan(true);recorded();notify(state.pinned.includes(+i)?'Pinned to your run planner.':'Pin removed.')},
 line:n=>{tickList(state.lines,n);refreshPlan(true);save();render();const top=modal.scrollTop;detail(tmp.detail);modal.scrollTop=top},
 detail:i=>detail(+i),planGoal:()=>{if(tmp.build)restart(tmp.build)},
 adv:i=>{tickList(state.adv,+i);save();render()},advshow:()=>{state.showAdv=!state.showAdv;save();render()}
};
document.addEventListener('click',e=>{
 const button=e.target.closest('button[data-ac]');
 if(button)actions[button.dataset.ac]?.(button.dataset.v);
 if(e.target===modal&&e.offsetX>=0){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}
});
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='connect')actions.sync()});
document.addEventListener('input',e=>{
 const {id,value:v}=e.target;
 if(id==='goalq'){filter.query=v;$('#goalitems').innerHTML=goalList()}
 if(id==='recipeq'){bookFilter.query=v;expandedRecipe='';refreshBook()}
 if(id==='advq'){advQ=v;$('#advitems').innerHTML=advs()}
 if(id==='pickq'){tmp.query=v;pickerList()}
 if(id==='planq'){
 for(const el of modal.querySelectorAll('.forecast,.altHeading'))el.hidden=!!v;
 let count=0;modal.querySelectorAll('[data-q]').forEach(item=>{item.hidden=!item.dataset.q.includes(p.clean(v));if(!item.hidden)count++});$('#noPlans').hidden=!!count
 }
});
document.addEventListener('change',e=>{
 const {id,value:v}=e.target;
 if(e.target.dataset.book){
  const key=e.target.dataset.book;
  if(key==='order'){state.bookOrder=v;save()}
  bookPick(key,v);return
 }
 if(['planGroup','planChar','planStage','planSets'].includes(id)){
  const filters={group:$('#planGroup').value,char:$('#planChar').value,stage:$('#planStage').value,includeSets:$('#planSets').checked};
  showPlans(filters);$('#'+id).focus();return
 }
 if(id==='axis'){filter.axis=v;$('#goalitems').innerHTML=goalList()}
 if(id==='show'||id==='order'){filter[id==='order'?'sort':'show']=v;$('#goalitems').innerHTML=goalList()}
 if(id==='pickfilter'){tmp.filter=v;pickerList()}
 if(id==='level'){stash();b.level=clamp(v,1,999999);save();render()}
});
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.id==='pickq'&&$('#picklist .choice'))$('#picklist .choice').click();
 if(e.key==='Enter'&&e.target.id==='level')e.target.blur();
 if(e.key==='Escape'&&!modal.open&&document.activeElement.tagName==='INPUT')document.activeElement.blur()
});
async function init(){
 db=await (await fetch('./catalog.json?v=book7')).json();p=makePlanner(db);book=makeEvolutionBook(db,p);G=db.gear;C=db.chars;S=db.stages;
 if(!localServer)sprites=await fetch('./art.json').then(r=>r.json()).catch(()=>({}));
 const manual=localStorage.getItem('nightfall.v1.mode')==='manual';
 if(location.hash==='#evolutions')view='recipes';
 loadUser(manual?null:cache);
 render();
 if(location.hash==='#connect')profileDialog();
 if(location.hash==='#disclaimer')$('#disclaimer').open=true
}
init().catch(e=>{main.innerHTML=empty('Unable to load the planner. Reload the app. '+esc(e.message));console.error(e)})
