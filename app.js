'use strict';
const $=s=>document.querySelector(s),main=$('#main'),modal=$('#dialog');
const localServer=location.protocol==='http:'&&['localhost','127.0.0.1'].includes(location.hostname)&&location.port==='17946';
let sprites={};
let db,p,G,C,S,view='run',profile=null,cache=JSON.parse(localStorage.getItem('nightfall.v1.profile')||'null'),state,b,loading=false,err='',undo=[],tmp={},filter={group:'all',show:'open',query:'',sort:'relevance'},recipeQ='',advQ='';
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
 b=state.run||{...p.fresh(),planned:true};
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
 '<p>Paste your public Steam link or the custom name after /id/. Your profile and Game details must be public.</p>'+
 '<div class="line">'+btn('sync',ic('refresh')+(loading?'Reading Steam…':label),'','btn primary',label,loading?'disabled':'')+'</div><div id="error" role="alert">'+esc(err)+'</div></form>'+
 '<p>'+(localServer?'This local copy reads Steam Community directly.':'Nightfall reads public progress from Steam. Results may be cached for 30 seconds.')+' No password or API key is needed. Progress is saved in this browser.</p>'+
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
 if(isSame){profile=snapshot;state.ticks=state.ticks.filter(i=>!got(i));refreshPlan(delta>0);save()}else loadUser(snapshot);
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
 $('#header').innerHTML='<div class="wrap head">'+btn('nav','<img src="./mark.svg" alt=""><span>Nightfall<small>Vampire Survivors</small></span>','run','brand')+'<nav>'+tabs.map(([k,i,t])=>btn('nav',ic(i)+t,k,view===k?'tab active':'tab')).join('')+'</nav><div class="account">'+btn('profile','<span class="steam">'+ic('person',18)+'</span><span class="acct"><strong>'+esc(profile?.name||'Connect Steam')+'</strong><small><i class="dot '+(err||!profile?'offline':'')+'"></i>'+(loading?'Syncing Steam':err?'Sync failed':profile?'Steam synced':'Manual mode')+'</small></span>'+ic('down',14),'','user','Steam profile')+btn('refresh',ic('refresh',16),'','mini '+(loading?'spin':''),'Sync Steam now')+'</div></div>'
 syncButtons();
}
function hero(){
 let n=count(),all=db.goals.length,per=(n/all*100).toFixed(1);
 return '<div class="hero"><div><div class="eyebrow"><span class="orn"></span>'+(profile?'Steam achievements':'Manual checklist')+'</div><h1>'+tabs.find(t=>t[0]===view)[2]+(view==='adventure'?' · Castlevania':'')+'</h1><div class="meterline"><strong>'+n+' <em>/ '+all+'</em></strong><div class="bar"><i style="width:'+per+'%"></i></div><b>'+per+'%</b><span>'+missing()+' left'+(state.ticks.length?' · '+state.ticks.length+' local':'')+'</span></div></div>'+
 (view==='run'?btn('plans',ic('list',19)+'Suggested runs'+ic('next'),'','btn gold'):'')+'</div>'
}
function render(){
 header();let body=view==='run'?runView():view==='goals'?goalsView():view==='adventure'?adventureView():recipesView();
 main.innerHTML='<div class="wrap">'+hero()+(err?'<div class="banner">'+esc(err)+' '+(retrySeconds()?'<span id="lookupWait">Retry in '+retrySeconds()+'s. </span>':'')+btn('profile','Check profile','','textbtn')+'</div>':'')+body+
 '<footer><span>Nightfall · Vampire Survivors</span>'+btn('help',ic('info',15)+' How it works & sources','','textbtn')+'</footer></div>'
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
 let missing=p.prereq(g,done),local=state.ticks.includes(g.id),pin=state.pinned.includes(g.id),ok=done(g.id);
 return '<div class="goal '+(ok?'cleared':'')+'">'+btn('detail',medal(g)+'<span class="gcopy">'+(full?'<small>'+esc(setName(g))+'</small>':'')+'<strong>'+esc(g.name.replace(/^EXTRA: /,''))+'</strong><span>'+esc(g.desc)+'</span>'+
 (ok?badge(local?'Local check':'Steam earned','mint'):missing.length?badge('Prerequisites','warn'):badge(g.kind==='Run'?g.axis:g.kind))+'</span>',g.id,'goalbody')+
 (full&&!ok?btn('pin',ic('pin'),g.id,'mini bare '+(pin?'lit':''),pin?'Unpin':'Pin goal'):'')+
 (got(g.id)?'<span class="earned">'+ic('check')+'</span>':btn('tick',ok?ic('check',16):'',g.id,'tick '+(ok?'yes':''),ok?'Undo local check':'Mark '+g.match+' done locally'))+'</div>'
}
function pickRow(x,i){
 const n=x.n,it=G[n],have=b.items[n],ok=p.fit(b,n);
 return '<div class="pick '+(i===0?'best':'')+'">'+art(it)+'<div class="grow"><strong>'+esc(n)+(have?' <em>Lv '+(have+1)+'</em>':'')+'</strong><span>'+esc(x.why)+'</span></div>'+btn('pick',ic('plus',16)+(have?'Level':'Take'),n,i===0?'btn primary sm':'btn sm','Pick '+n,ok?'':'disabled')+'</div>'
}
const axes=['Character','Weapons','Map','Special'];
function planOptions(){return {lines:state.lines,seals:b.seals,slots:b.slots,pinned:state.pinned}}
function pregame(){
 return b.level===1&&!b.history.length&&!b.recipe&&keys(b.items).every(n=>(b.start||C[b.char]?.start||[]).includes(n)&&b.items[n]===1)
}
function refreshPlan(force=false){
 if(!b.planned||!pregame())return;
 if(!force&&b.plan?.length&&b.plan.every(i=>!done(i)))return;
 const plan=p.bestRuns(done,planOptions())[0];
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
function overview(a){
 const g=a.plan,items=keys(g.gear),rows=[];
 if(!g.ids.length&&!g.bonus.length)return '';
 const directions=a.pickups.map(x=>x.how+' · '+x.n+(x.lv>1?' to Lv '+x.lv:''));
 for(const type of ['weapon','passive','arcana']){
  const names=items.filter(n=>G[n].type===type).map(n=>n+(g.gear[n]>1?' Lv '+g.gear[n]:''));
  if(names.length)rows.push('<b>'+slotNames[type]+'</b> · '+esc(names.join(' / ')))
 }
 if(g.outputs.length)rows.push('<b>Evolve</b> · '+esc(g.outputs.slice().reverse().join(' / ')));
 if(g.steps.length)rows.push('<b>Checklist</b> · '+esc(g.steps.map(t=>t[1]).join(' / ')));
 if(g.ids.includes(4881)||g.ids.includes(4883))rows.push('Choose an evolvable fish form, raise it to Lv 6 and open a chest.');
 if(g.ids.includes(4883))rows.push('At level 12 or higher, collect a transformed Vacuum.');
 if(g.ids.includes(4882))rows.push('Take Game Killer at the start and defeat a Bat Dragon.');
 if(g.ids.includes(4636)||g.ids.includes(4637))rows.push('Select the '+(g.ids.includes(4636)?'Virginia':'Retro Pod')+' skin.');
 if(g.ids.includes(1031))rows.push('Finish your shopping before entering Holy Forbidden.');
 if(g.ids.includes(2566))rows.push('Keep your kill count at zero. Avoid damaging items and attacks.');
 if(g.ids.includes(2591))rows.push('Keep all weapon slots empty for the full run.');
 if(g.ids.includes(528))rows.push('Set Curse to at least +10% before starting.');
 if(g.ids.some(i=>[1297,1543,1815,2569].includes(i)))rows.push('Check your available banishes before starting. Seals do not count as banishes.');
 const settings=keys(b.settings).filter(k=>b.settings[k]);
 return '<div class="steps"><p><b>Setup</b> · '+b.slots+' weapon slots · '+esc(settings.length?settings.join(', ')+' on':'All modes off')+'</p>'+
  [...directions.map(esc),...rows].map(s=>'<p>'+s+'</p>').join('')+'</div>'
}
function detail(id){
 const g=goal(id),gates=p.missing(g,done),links=g.children.filter(i=>!done(i));
 const build=done(id)?null:p.nextRun(g,b,done,state.lines);
 const recipes=uniq(g.targets.flatMap(n=>p.chain(n)));
 const requirements=[g.people.join(id===3843?' and ':' or '),g.stage,g.targets.join(' + '),...keys(g.mode).map(k=>k+(g.mode[k]?' on':' off'))].filter(Boolean);
 const relevant=(g.starters||[]).filter(c=>(!p.charGate(c)||done(p.charGate(c)))&&(!g.people.length||g.people.includes(c)));
 const chain=gates.map(x=>'<div class="clause"><small>'+esc(x.label)+(x.ids.length>1?' · '+x.count+' of '+x.ids.length:'')+'</small>'+x.ids.map(i=>btn('detail',esc(goal(i).match),i,'chip')).join('')+'</div>').join('');
 let checklist='';
 if(id===3843||id===3842){
  const steps=id===3843?g.people.map(p.partKey):g.targets;
  checklist='<h3>Progress across runs</h3>'+steps.map(n=>'<div class="family">'+btn('line',state.lines.includes(n)?ic('check',16):'',n,'tick '+(state.lines.includes(n)?'yes':''),'Check '+n)+esc(n)+'</div>').join('')
 }
 tmp={detail:id,build};
 const start=build?.focus.filter(i=>i!==id)||[];
 const path=p.progress(done).path(id);
 openDialog(g.match,'<div class="intro">'+medal(g)+'<div>'+badge(setName(g))+' '+badge(g.kind)+'<p>'+esc(g.desc)+'</p></div></div>'+
  (requirements.length?'<p><b>Requirements</b> · '+esc(requirements.join(' · '))+'</p>':'')+
  (path.length>1?'<h3>Unlock path</h3><div class="chips">'+path.map(i=>btn('detail',esc(goal(i).match),i,'chip')).join(' → ')+'</div>':'')+
  (gates.length&&!done(id)?'<h3>Missing prerequisites</h3>'+chain:'')+
  (start.length?'<h3>Start here</h3>'+start.map(i=>smallGoal(goal(i))).join(''):'')+
  (build?'<p><b>Next run</b> · '+esc(build.char)+' · '+esc(build.stage)+' · '+esc(shortModes(build.settings))+'</p>':'')+
  '<div class="actions">'+(id===3600?btn('nav','Open Adventure checklist','adventure','btn primary'):build?btn('planGoal',start.length?'Load prerequisite run':'Load this run',id,'btn primary'):'')+
  (!done(id)?btn('pin',state.pinned.includes(id)?'Unpin':'Pin goal',id):'')+(!got(id)?btn('tick',done(id)?'Undo check':'Mark done locally',id):badge('Steam earned','mint'))+'</div>'+
  (!done(id)&&!build&&!g.adv?note(g.kind==='Milestone'?'Complete the listed condition and update progress.':'Check your seals, weapon limit and any remaining checklist steps. No compatible run is available for this goal.'):'')+
  (relevant.length?'<h3>Available starters or character gifts</h3><div class="chips">'+relevant.map(n=>btn('chooseChar',art(C[n])+esc(n),n,'chip')).join('')+'</div>':'')+
  checklist+family(id)+(recipes.length?'<h3>Evolution requirements</h3>'+recipes.map(r=>recipeRow(r)).join(''):'')+
  (links.length?'<h3>Helps unlock</h3><div class="chips">'+links.map(i=>btn('detail',esc(goal(i).match),i,'chip')).join('')+'</div>':''),true)
}
function showPlans(){
 const plans=p.bestRuns(done,planOptions());tmp={plans};
 const cards=plans.map((r,i)=>{
  const gear=keys(r.gear),gs=r.ids.map(goal),side=r.bonus.map(goal);
  const title=[r.character?r.char:'Any unlocked character',r.map?r.stage:'Any suitable stage'].join(' · ');
  const key=p.clean([title,r.char,r.stage,...gear,...r.outputs,...gs.concat(side).flatMap(g=>[g.name,g.desc])].join(' '));
  const info=[shortModes(r.settings),r.slots+' slots',r.start.length?'Start with '+r.start.join(' + '):'No starting weapon'];
  if(!r.character||!r.map)info.unshift(r.char+' · '+r.stage);
  return '<div class="plan" data-q="'+esc(key)+'">'+art(C[r.char],'big')+'<div class="grow"><strong>'+esc(title)+'</strong>'+
   '<span>'+badge(gs.length?gs.length+' targets':'Progress only','golden')+' '+esc(info.join(' · '))+'</span>'+
   groups(gs,rows=>esc(rows.map(g=>g.desc).join(' ')))+
   (gear.length?'<p><b>Build</b> · '+esc(gear.map(n=>n+(r.gear[n]>1?' '+r.gear[n]:'')).join(' / '))+'</p>':'')+
   (side.length?'<details><summary>'+side.length+' additional counters or checklist goals</summary><p>'+esc(side.map(g=>g.match).join(' · '))+'</p></details>':'')+
   '</div>'+btn('useplan','Load '+ic('next',15),i,'btn sm')+'</div>'
 }).join('');
 const other=db.goals.filter(g=>!done(g.id)&&!p.prereq(g,done).length&&(g.adv||g.kind==='Milestone'));
 openDialog('Suggested runs','<p>Ranked by compatible unfinished targets, then by what they help unlock. Counters and partial checklists are shown separately. Verify purchases, skins and random drops in game.</p>'+
  '<div class="line">'+badge(b.slots+' weapon slots')+' '+badge(b.seals.length+' seals')+btn('setup','Settings','','textbtn')+btn('seals','Seals','','textbtn')+'</div>'+
  search('planq','Find a character, weapon, stage or achievement')+'<div id="planlist">'+cards+'</div><p id="noPlans" '+(plans.length?'hidden':'')+'>'+(missing()?'No matching runs. Check seals, settings or an achievement’s requirements.':'All achievements complete.')+'</p>'+
  (other.length?'<details><summary>Outside a single run · '+other.length+'</summary>'+other.map(g=>smallGoal(g)).join('')+'</details>':''),true)
}

function runView(){
 const a=p.advice(b,done,state.lines),{live,picks,goalsHere,blocked,side}=a,gate=p.charGate(b.char),starter=b.start||C[b.char]?.start||[],ready=live.filter(r=>r.ready),sealed=live.filter(r=>r.sealed||r.lack.some(([n])=>b.seals.includes(n)));
 const targets=uniq([...b.focus,...state.pinned]).filter(i=>!done(i));
 let warnings='';
 const sg=p.stageGate(b.stage);
 if(sg&&!done(sg))warnings+=note('Unlock this stage first. '+btn('detail',esc(goal(sg).desc),sg,'textbtn'));
 if(b.settings.Inverse&&!done(1294))warnings+=note('Unlock Inverse with Gracia’s Mirror.');
 if(b.settings.Endless&&!done(1295))warnings+=note('Unlock Endless with the Seventh Trumpet.');
 if(b.special&&!done(b.special)&&!goalsHere.concat(side).some(g=>g.id===b.special))warnings+=note('This setup no longer matches '+esc(goal(b.special).desc)+' '+btn('plans','Replan','','textbtn'));
 if(gate&&!done(gate))warnings+=note('Steam still shows '+btn('detail',esc(b.char),gate,'textbtn')+' locked. '+esc(goal(gate)?.desc));
 if(b.settings['Random Level Ups']&&b.special!==4884)warnings+=note('Random Level Ups is on. Turn it off in game to choose your items manually.');
 if(sealed.length)warnings+=note('Check your seals for '+esc(sealed.map(x=>x.out).join(', '))+'.');
 if(blocked.length){const n=blocked[0];warnings+=note(n==='Mart-Hello'&&b.stage==='Biggus Discus'?'Get Mart-Hello south of spawn. Add it as a weapon after the pickup.':esc(n)+' may need a starter or a map pickup. '+esc(reason(n)||'Check the character selector.'))}
 const compare=btn('compare',ic('card',18)+'Compare level-up choices','','btn compare');
 const list=groups(goalsHere,rows=>rows.map(g=>smallGoal(g)).join(''))+(side.length?'<details><summary>Additional progress · '+side.length+'</summary>'+side.map(g=>smallGoal(g)).join('')+'</details>':'')||empty(missing()?'No compatible targets for this setup. '+btn('plans','Find another run','','textbtn'):'All achievements complete.');
 return '<div class="columns"><div class="stack"><section class="panel build">'+cardTitle('run','Current build','<div class="line">'+btn('undo',ic('undo'),'', 'mini bare','Undo last build change',undo.length?'':'disabled')+btn('reset',ic('refresh',15)+'New run','','textbtn')+'</div>')+
 '<div class="selectors">'+selector('char',C[b.char],b.char)+selector('stage',S[b.stage],b.stage)+'</div>'+
 '<div class="levelrow"><label for="level">Level</label><div class="counter">'+btn('level',ic('minus',14),-1,'','Decrease level')+'<input id="level" type="number" min="1" max="999999" value="'+b.level+'">'+btn('level',ic('plus',14),1,'','Increase level')+'</div><span class="flex"></span>'+btn('setup',ic('settings',16)+'Settings','','textbtn')+btn('seals',ic('ban',15)+'Seals'+(b.seals.length?' ('+b.seals.length+')':''),'','textbtn')+'</div>'+
 slots('weapon',b.slots)+slots('passive',6)+slots('arcana',3)+
 (starter.length?'<div class="tip">Starter · '+esc(starter.join(' + '))+' · Edit its level in the weapon slot.</div>':'')+
 '</section><section class="panel evolive">'+cardTitle('book','Evolution paths',btn('nav','All recipes '+ic('next',15),'recipes','textbtn'))+(b.recipe?'<div class="line">Target · '+esc(b.recipe)+btn('unrecipe','Clear','','textbtn')+'</div>':'')+
 (b.recipe&&!live.some(v=>v.out===b.recipe)?p.chain(b.recipe).filter(r=>!b.history.includes(r.out)&&!b.items[r.out]).map(r=>recipeRow(r,true)).join(''):'')+(live.length?live.map(v=>recipeRow(v,true)).join(''):b.recipe?'':empty('Add a base weapon to see its evolution.'))+'</section>'+
 (targets.length?'<section class="panel">'+cardTitle('pin','Pinned goals')+targets.map(id=>smallGoal(goal(id),true)).join('')+'</section>':'')+'</div>'+
 '<div class="stack"><section class="panel picks">'+cardTitle('star','Next picks',badge('Lv '+b.level))+
 warnings+(ready.length?ready.map(r=>btn('evolve',ic('chest')+'Record '+esc(r.out),r.out,'btn ready','Record the evolution after opening a suitable chest')).join(''):'')+
 (picks.length?picks.slice(0,3).map(pickRow).join(''):empty('No regular upgrades left to recommend. Check your chests and stage goals.'))+compare+'</section>'+
 '<section class="panel here">'+cardTitle('trophy','This run',badge(goalsHere.length+' targets','golden'))+overview(a)+list+'</section></div></div>'
}
function recipeRow(r,live=false){
 const {ready,lack,req,note:hint,sealed}=p.check(b,r);
 const rows=req.map(([n,l])=>'<span class="ing '+(b.items[n]>=l?'have':'')+'" title="'+esc(n)+'">'+art(G[n])+'<span>'+esc(n)+'<small>'+(b.items[n]?'Lv '+b.items[n]+' / '+l:l===1?'Hold · Lv 1':'Lv '+l)+(b.seals.includes(n)?' · Sealed':'')+'</small></span></span>').join('<b class="op">+</b>');
 const recorded=b.items[r.out]||b.history.includes(r.out);
 const action=recorded?badge('Recorded','mint'):ready?btn('evolve','Record',r.out,'btn sm ready'):btn('recipe',b.recipe===r.out?'Tracking':'Track',r.out,'btn sm');
 const tech=G[r.out]?.dlc==='Emerald Diorama'?'Learn the required tech as well. Confirm the technique on your selected weapon.':'';
 return '<div class="recipe"><div class="formula">'+rows+'<b class="op">'+ic('next')+'</b><span class="ing result">'+art(G[r.out])+'<span>'+esc(r.out)+'<small>'+(sealed?'Sealed':recorded?'Obtained':ready?'Check evolution chest':lack.length+' needed')+'</small></span></span></div>'+action+
 ((r.note||tech||hint)?'<p class="hint">'+esc(r.note||hint||tech)+'</p>':'')+'</div>'
}
function recipesView(){
 return '<section class="panel"><div class="filters">'+search('recipeq','Search weapon, passive, result or DLC',recipeQ)+btn('nav','Current build '+ic('next'),'run','btn')+'</div><p class="muted">Track a recipe to prioritize its ingredients. Use Record only after the evolution happens in game. Special items and Emerald techs may have extra conditions.</p><div id="booklist">'+recipesList()+'</div></section>'
}
function recipesList(){
 const rs=db.recipes.filter(r=>p.clean([r.out,...r.w,...keys(r.p),G[r.out]?.dlc].join(' ')).includes(p.clean(recipeQ)));
 const score=r=>Number(b.recipe===r.out)*10+Number(p.check(b,r).ready)*5+Number(r.w.some(n=>b.items[n]))*2+Number(keys(r.p).some(n=>b.items[n]));
 return '<div class="sub">'+rs.length+' recipes</div>'+(rs.sort((a,c)=>score(c)-score(a)).map(r=>recipeRow(r)).join('')||empty('No matching recipes.'))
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
 const score=g=>Number(state.pinned.includes(g.id))*4+Number(live.has(g.id))*2+Number(!p.prereq(g,done).length);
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
 return '<h3>Evolution checklist · '+lines.filter(n=>state.lines.includes(n)).length+' / '+lines.length+'</h3><p>Steam only reports the full set. Check individual evolutions here or record them during a run.</p>'+
 lines.map(n=>'<div class="family">'+btn('line',state.lines.includes(n)?ic('check',16):'',n,'tick '+(state.lines.includes(n)?'yes':''),'Check '+n)+'<span>'+esc(p.byResult[n].w.join(' + '))+' → '+esc(n)+'</span>'+btn('recipe','Track',n,'btn sm')+'</div>').join('')
}
function itemLabel(n){
 const it=G[n];if(b.items[n])return b.items[n]>=it.max?'Max level':'Lv '+b.items[n]+' → '+(b.items[n]+1);
 if(b.seals.includes(n))return 'Sealed in planner';
 if(it.evo)return 'Evolution · record after chest';
 if(it.special)return 'Special item';
 if(reason(n))return 'Pool unlock missing';
 return (it.type==='arcana'?(it.dark?'Darkana':'Arcana'):it.dlc||slotNames[it.type])+' · max '+it.max
}
function selectorDialog(type){
 tmp={type,query:'',offered:[],filter:'all'};
 const choice=type==='compare',seal=type==='seal';
 openDialog(({char:'Choose character',stage:'Choose stage',compare:'Compare level-up choices',seal:'Edit seals'})[type]||'Add '+slotNames[type]?.toLowerCase(),
 (choice?'<p>Enter up to five items you actually see. Pick one to record it and advance your level.</p><div id="choices"></div>':seal?'<p>Mark items you sealed in the game. Suggestions will exclude them.</p>':'')+
 '<div class="filters">'+search('pickq',choice?'Search offered weapons or passives…':'Search by name or DLC…')+(['char','weapon','compare','passive','seal'].includes(type)?'<select id="pickfilter" aria-label="Filter items">'+options(type==='char'?[['all','All characters'],['free','Likely available'],['locked','Missing unlock']]:[['all','All items'],['free','Likely available'],['evo','Evolutions'],['seals','Sealed only']],'all')+'</select>':'')+'</div><div id="picklist"></div>',true);pickerList()
}
function pickerList(){
 const {type,query,offered,filter:f}=tmp,q=p.clean(query),map=type==='char'?C:type==='stage'?S:G;
 const rec=p.advice(b,done,state.lines).picks,rank=n=>rec.find(t=>t.n===n)?.score||0;
 const list=keys(map).filter(n=>{
  const obj=map[n],t=obj.type;
  if(map===G&&type!=='seal'&&(type==='compare'?(t==='arcana'||obj.evo&&!b.items[n]||offered.includes(n)||!p.fit(b,n)):t!==type))return false;
  if(f==='free'&&(map===C?p.charGate(n)&&!done(p.charGate(n)):!p.available(n,b,done)||b.seals.includes(n)))return false;
  if(f==='locked'&&(!p.charGate(n)||done(p.charGate(n))))return false;
  if(f==='evo'&&!obj.evo||f==='seals'&&!b.seals.includes(n))return false;
  return !q||p.clean([n,obj.dlc,...(obj.start||[])].join(' ')).includes(q)
 });
 const score=n=>(q&&p.clean(n).startsWith(q)?600:0)+(map===G?(type==='seal'&&b.seals.includes(n)?300:0)+rank(n)-(G[n].evo||G[n].special?20:0):map===C&&p.charGate(n)&&!done(p.charGate(n))?-10:0);
 list.sort((a,c)=>score(c)-score(a)||a.localeCompare(c));
 $('#picklist').innerHTML='<div class="sub">'+list.length+' matches</div><div class="picker">'+list.slice(0,100).map(n=>{
  const obj=map[n],info=map===C?(obj.start.join(' + ')||'Special starter')+(p.charGate(n)&&!done(p.charGate(n))?' · Locked':''):map===S?(obj.minutes?obj.minutes+' min · ':'')+(obj.dlc||'Base game'):itemLabel(n);
  return btn('chosen',art(obj,type)+'<span><strong>'+esc(n)+'</strong><small>'+esc(info)+'</small></span>',n,'choice '+((type==='seal'&&b.seals.includes(n))?'sealed':''))}).join('')+'</div>'+(list.length>100?'<p>Showing the first 100. Type more to narrow the list.</p>':list.length?'':empty('No matching choices. Check your filters or slot limits.'));
 if(type==='compare'){
 const lineup=offered.map(n=>rec.find(x=>x.n===n)||{n,score:0,why:b.items[n]?'No pending target requires this upgrade':'No tracked combo · consider rerolling'}).sort((a,c)=>c.score-a.score);
 $('#choices').innerHTML=lineup.map((x,i)=>'<div class="comparepick">'+pickRow(x,i)+btn('dropOffer',ic('close',15),x.n,'mini bare','Remove '+x.n)+'</div>').join('')
 }
}
function edit(n){
 let it=G[n],starter=(b.start||C[b.char]?.start||[]).includes(n);
 openDialog(n,'<div class="intro">'+art(it,'big')+'<div>'+badge(slotNames[it.type])+' '+(starter?badge('Starter','golden'):'')+'<p>'+esc(it.dlc||'')+'</p></div></div>'+
 (it.max>1?'<h3>Current item level</h3><div class="chips">'+Array.from({length:Math.min(30,it.max)},(_,i)=>btn('itemLevel',i===it.max-1?'Max · '+it.max:i+1,i+1,'btn '+(b.items[n]===i+1?'gold':''))).join('')+'</div>':'')+
 p.from(n).map(r=>recipeRow(r,true)).join('')+'<div class="actions">'+(b.items[n]<it.max?btn('pick',ic('plus')+'Level up',n,'btn primary'):'')+btn('remove','Remove from build',n)+'</div>');tmp={item:n}
}
function showSetup(){
 openDialog('Run settings','<p>Mirror the settings on the stage selection screen. These switches only change the planner.</p><label class="field">Weapon limit<select id="slots">'+options([1,2,3,4,5,6].map(i=>[i,i]),b.slots)+'</select></label><div class="togglelist">'+keys(b.settings).map(n=>'<label><input type="checkbox" data-setting="'+n+'" '+(b.settings[n]?'checked':'')+'>'+esc(n)+'</label>').join('')+'</div>'+note('Use manual level-ups for planned builds. Switch off Endless for stage clears. Use Inverse only if the goal calls for it. Check Collection seals before starting.')+'<div class="actions">'+btn('saveSettings','Save settings','','btn primary')+'</div>')
}
function seals(){
 const a=p.advice(b,done,state.lines),hold=uniq([...keys(b.items),...a.reserve,...a.live.map(r=>r.out),...a.picks.slice(0,3).map(x=>x.n),...a.goalsHere.flatMap(g=>g.targets)]);
 const suggest=keys(G).filter(n=>G[n].type==='weapon'&&G[n].base&&!G[n].special&&!G[n].evo&&!hold.includes(n)&&!b.seals.includes(n)&&!a.goalsHere.some(g=>g.roots.includes(n))).slice(0,10);
 const chip=n=>btn('toggleSeal',art(G[n])+esc(n)+(b.seals.includes(n)?ic('close',13):ic('ban',13)),n,'chip');
 openDialog('Seal planner','<p>Set the same seals in <b>Collection</b> before you start. This list filters future recommendations. Keep the character’s starter, desired evolutions and required passives open.</p><h3>Keep available</h3><div class="chips">'+hold.filter(n=>G[n]).map(n=>b.seals.includes(n)?chip(n):'<span class="chip">'+art(G[n])+esc(n)+'</span>').join('')+'</div><h3>Optional seals for this build</h3><div class="chips">'+suggest.map(chip).join('')+'</div><h3>Recorded seals · '+b.seals.length+'</h3><div class="chips">'+b.seals.map(chip).join('')+'</div><div class="actions">'+btn('select','Edit all seals','seal','btn primary')+btn('clearSeals','Clear list')+'</div>',true)
}
function help(){openDialog('How Nightfall works','<p><b>Steam profile</b> · '+'Paste your public Steam profile URL and choose Look up achievements. Use the refresh button after a run.'+' Confirmed achievements are hidden by default. A checkmark tracks a goal locally until Steam confirms it. Use Achievements → Local checks to undo one.</p><p><b>Load a run</b> to set the character, its default starter, and a stage. The tracker cannot see your save, random choices, secret unlocks or purchases. Edit slots to match alternate skins, stage pickups or gifts. Level changes from picks are automatic. Undo reverses the last build edit.</p><p><b>Compare choices</b> ranks the items you enter. Daily challenges, special conditions, technique unlocks and chests must be verified in game. “Record” means you have actually seen the evolution.</p><p>Suggested runs follow unlock dependencies and count compatible targets. Counters and partial checklists appear separately. Steam can confirm a goal only after a sync. Adventure steps are independent.</p><hr><p>Steam Community provides achievement names, icons and public progress. Reference data and artwork belong to their respective creators.</p><div class="sources">'+[
 ['Steam achievements','https://steamcommunity.com/stats/1794680/achievements/'],['Character index','https://justgameguides.com/game/vampire-survivors/characters'],['Evolution data','https://justgameguides.com/game/vampire-survivors/evolutions'],['Weapon sprites and mechanics','https://vampire.survivors.wiki/w/Weapons'],['Adventure checklist','https://justgameguides.com/game/vampire-survivors/adventures/ode-to-castlevania'],['Castlevania walkthrough','https://en.seinanities.com/2026/12/vampire-survivors-ode-to-castlevania-guide-part-1.html']].map(([k,v])=>'<a href="'+v+'" target="_blank" rel="noopener noreferrer">'+k+' ↗</a>').join('')+'</div>')}
function restart(next){
 stash();next.seals=b.seals.slice();b=next;view='run';save();modal.close();render();window.scrollTo(0,0)
}
function chooseChar(n){
 const newb=p.fresh(n,b.stage);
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
 plans:showPlans,useplan:i=>restart(p.buildPlan(tmp.plans[+i])),
 chooseChar,
 chosen:n=>{
 const t=tmp.type;
 if(t==='compare'){if(tmp.offered.length<5)tmp.offered.push(n);else{notify('Remove a choice to add another.');return}$('#pickq').value=tmp.query='';pickerList();$('#pickq').focus();return}
 if(t==='seal'){stash();tickList(b.seals,n);refreshPlan(true);save();render();pickerList();return}
 if(t==='char'){chooseChar(n);return}
 if(t==='stage'){stash();b.stage=n;b.plan=[];b.special=0;b.planned=false;recorded();return}
 addItem(n)
 },
 dropOffer:n=>{tmp.offered=tmp.offered.filter(v=>v!==n);pickerList()},
 edit,pick:n=>addItem(n,true),remove:n=>{stash();delete b.items[n];recorded()},
 itemLevel:i=>{stash();b.items[tmp.item]=+i;recorded()},
 level:i=>{stash();b.level=clamp(b.level+(+i),1,999999);save();render()},
 evolve:n=>{stash();if(p.evolve(b,p.byResult[n])){if(!state.lines.includes(n))state.lines.push(n);if(n===b.recipe)delete b.recipe;recorded();notify('Recorded '+n+' · Sync after the run')}else{undo.pop();notify('Check the requirements first.')}},
 recipe:n=>{stash();b.recipe=n;view='run';recorded();window.scrollTo(0,0);notify('Tracking '+n)},unrecipe:()=>{stash();delete b.recipe;recorded()},
 group:i=>{filter.group=i;render()},clearFilters:()=>{filter={group:'all',show:'open',query:'',sort:'relevance'};render()},
 tick:i=>{if(got(i))return;tickList(state.ticks,+i);refreshPlan(true);recorded();notify(done(i)?'Checked locally. Steam progress is unchanged.':'Local check removed.')},
 pin:i=>{tickList(state.pinned,+i);recorded();notify(state.pinned.includes(+i)?'Pinned to your run planner.':'Pin removed.')},
 line:n=>{tickList(state.lines,n);save();const top=modal.scrollTop;detail(tmp.detail);modal.scrollTop=top},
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
 if(id==='recipeq'){recipeQ=v;$('#booklist').innerHTML=recipesList()}
 if(id==='advq'){advQ=v;$('#advitems').innerHTML=advs()}
 if(id==='pickq'){tmp.query=v;pickerList()}
 if(id==='planq'){
 let count=0;modal.querySelectorAll('[data-q]').forEach(item=>{item.hidden=!item.dataset.q.includes(p.clean(v));if(!item.hidden)count++});$('#noPlans').hidden=!!count
 }
});
document.addEventListener('change',e=>{
 const {id,value:v}=e.target;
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
 db=await (await fetch('./catalog.json')).json();p=makePlanner(db);G=db.gear;C=db.chars;S=db.stages;
 if(!localServer)sprites=await fetch('./art.json').then(r=>r.json()).catch(()=>({}));
 const manual=localStorage.getItem('nightfall.v1.mode')==='manual';
 loadUser(manual?null:cache);
 render();
 if(location.hash==='#connect')profileDialog();else if(profile)sync(profile.sid,true)
}
init().catch(e=>{main.innerHTML=empty('Unable to load the planner. Reload the app. '+esc(e.message));console.error(e)})
