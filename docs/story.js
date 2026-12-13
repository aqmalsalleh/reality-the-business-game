// Browser director. Reading position belongs to a timeline. A worker may propose,
// but only advancing the decision scene is allowed to commit it.
const Story=(()=>{
 const T=Tale,I=Intelligence,deck=el('story'),page=el('page'),stage=el('stage')
 const visible=()=>document.body.classList.contains('reading')
 let home=true,running=false,timer=null,search=null,ready=null,busy=false,choicesNow=[],error='',replaying=false,shownArt='begin'
 const fresh=()=>crypto.getRandomValues(new Uint32Array(1))[0]
 const story=()=>lineNow().story
 const pic={begin:'begin',work:'work',shop:'shop',rain:'rain',parcels:'parcels',tech:'tech',city:'city',rest:'rest',port:'port'}
 const symbol=(k,w=21)=>icon(k,w)
 Object.assign(paths,{pen:'M4 20l2-6L17 3c2-2 6 2 4 4L10 18l-6 2zm11-15 4 4M6 14l4 4',next:'M9 5l7 7-7 7',prev:'m15 5-7 7 7 7',go:'M4 12h16m-7-7 7 7-7 7',menu:'M3 6h18M3 12h18M3 18h18',book:'M12 6v15M2 4q6-2 10 2 4-4 10-2v15q-5-2-10 2-5-4-10-2z',swap:'M4 8h16l-4-4m4 12H4l4 4',back:'M4 5v6h6M4 11a8 8 0 1 1 2 7'})
 const mark=`<svg viewBox="0 0 54 48" width="49" height="44" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.65" aria-hidden="true"><path d="M4 30h46M8 35h38M16 40h22M15 30a12 12 0 1 1 24 0"/>${Array.from({length:13},(_,i)=>'<path transform="rotate('+(i-6)*13+' 27 30)" d="M27 14V'+(i%2?10:6)+'"/>').join('')}</svg>`
 const button=(action,txt,c='lit',label='',off=false)=>`<button type="button" class="${c}" data-story="${action}" ${label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':''} ${off?'disabled':''}>${txt}</button>`
 const link=(id,ico,label,note='')=>button(id,symbol(ico)+`<span>${esc(label)}${note?'<small>'+esc(note)+'</small>':''}</span>`+symbol('next',17),'line')
 const action=(id,k,label,style='outline',sub='')=>button(id,symbol(k,21)+'<span>'+label+(sub?'<small>'+esc(sub)+'</small>':'')+'</span>'+symbol('go',20),'big '+style)
 const setHeader=()=>{
  el('bar').innerHTML=button('home',mark+'<span>REALITY<small>Your Life, Your Decisions</small></span>','brand','Reality · Opening screen')+`<div class="utility">${home?'':button('history',symbol('book'),'glass','Story so far')}${button('menu',symbol('menu'),'glass','Menu')}</div>`
 }
 function sceneArt(art){
  if(!Object.hasOwn(pic,art))art='begin'
  if(art===shownArt)return
  shownArt=art
  let layer=document.createElement('div')
  layer.className='still '+art
  if(art!=='begin')layer.innerHTML='<div></div>'
  stage.append(layer)
  for(let other of [...stage.children].slice(0,-1))setTimeout(()=>other.remove(),1000)
 }
 function stopClock(){
  clearTimeout(timer);timer=null
  page.querySelector('.timebar i')?.getAnimations?.().forEach(x=>x.pause())
 }
 function cancel(){
  stopClock()
  search?.terminate();search=null;busy=false
 }
 function pause(){
  running=false;cancel()
  if(visible()&&!home){
   let b=story()
   if(!b.paused){b.paused=true;if(storage!=='Unsaved')save()}
   controls()
  }
 }
 function reset(){
  cancel();ready=null;error='';replaying=false;running=false
  if(el('panel').open)closePanel()
 }
 function open(){
  reset();home=true
  if(!visible()){
   stop();Flight.off()
   document.body.classList.add('reading')
  }
  deck.className='cover'
  sceneArt('begin');setHeader()
  let first=T.home(start()),saved=lineNow()
  let resume=saved.story||saved.pilot||saved.ops.length||game.lines.length>1||Object.keys(defaults).some(k=>saved.init[k]!==defaults[k])
  let resumeDate=saved.story?.through===saved.ops.length?saved.story.frames[saved.story.pos].day:current.day
  let sub=saved.name+' · '+T.month(resumeDate)
  page.innerHTML=`<div class="intro fadeIn">
  <div class="where"><i></i>Kuala Lumpur <b>·</b> ${first.when}</div>
  <h1>Every empire<br><em>starts somewhere.</em></h1>
  <p>${esc(first.body)}</p>
  <div class="launchers">
  ${resume?action('continue','back','Continue journey','resume',sub):''}
  ${action('play','pen','Play my story','golden')}
  ${action('watch','play','Watch a journey')}
  </div></div>`
  deck.scrollTop=0
 }
 function make(auto,custom=false){
  let seed=fresh(),brain=fresh(),style=-1,mode='mobile',varied=true
  if(custom){
   let x=el('newSeed'),y=el('searchSeed')
   if(!x.reportValidity()||!y.reportValidity())return
   if(x.value!=='')seed=+x.value
   if(y.value!=='')brain=+y.value
   style=num('newStyle');mode=el('power').value;varied=el('economies').value==='varied'
  }
  reset()
  if(style===-1)style=Math.floor(random(brain,0,88)*7)
  let t={...newLine('Journey '+(1+game.lines.filter(q=>q.story).length),{...defaults,seed}),world:2}
  if(varied)t.ops.push(I.climate(seed))
  current=I.launch(t,style,brain,mode)
  game.lines.push(t);game.active=game.lines.length-1;company=0;results=null
  T.init(t,current,auto)
  home=false;running=auto;show()
 }
 function enter(j=game.active,watchAgain=false){
  reset()
  if(!visible()){stop();Flight.off();document.body.classList.add('reading')}
  let t=game.lines[j]
  if(!t.story||t.star||t.trial){
   let original=t
   t=parallel(t,t.ops.length,'Journey '+(1+game.lines.filter(q=>q.story).length))
   game.lines.push(t);j=game.lines.length-1
   if(!t.pilot)current=I.launch(t,6,fresh(),'mobile')
   else current=simulate(t)
   if(!t.story)T.init(t,current,!!original.pilot)
  }else current=simulate(t)
  game.active=j;home=false;company=0;results=null
  let b=t.story
  if(b.through!==t.ops.length){
   b.replay=false
   // Advanced play may have committed a separate action while a proposal was open.
   if(b.frames.at(-1)?.type==='decision'&&b.frames.at(-1).review==null)b.frames.pop()
   T.situation(t,current)
  }
  if(!t.pilot)t.pilot=I.pilot(6,fresh(),t.ops.length)
  if(watchAgain){b.pos=0;replaying=true}
  else replaying=!!b.replay
  running=watchAgain||b.auto&&!b.paused&&!T.crisis(current)
  show()
 }
 function advanced(where=''){
  reset();home=true;stop()
  let was=visible()
  document.body.classList.remove('reading')
  if(was){current=simulate(lineNow());company=0;results=null;background();render();resetMap();requestAnimationFrame(draw)}
  if(where)({settings,lab,goals,ledger,timelines,battle:Flight.battle,pilots:Flight.menu,math:()=>sheet('Intelligence & Mathematics',Flight.guide()+guide)})[where]?.()
 }
 function promptState(){
  let t=lineNow(),b=t.story,f=b.frames[b.pos],old=b.pos<b.frames.length-1
  let pick=!old&&!replaying&&(f.type==='crisis'||f.type==='situation'&&!b.auto)
  return {t,b,f,old,pick}
 }
 function show(){
  cancel()
  let {t,b,f,old,pick}=promptState()
  if(pick||replaying&&!old||!old&&T.crisis(current)||!b.auto&&!replaying)running=false
  deck.className=(pick?'picking':'view')+(running?' playing':'')
  sceneArt(f.art);setHeader()
  let dt=(f.day%30+1)+' '+T.month(f.day)
  let tag={situation:f.chapter,decision:f.player?'Your choice':'The decision',outcome:f.elapsed||'What followed',moment:f.badge?'A milestone':'Looking back',crisis:'A turning point'}[f.type]
  let why=f.why||f.review!=null
  let caption=f.type==='outcome'&&f.move?esc(f.move):''
  page.innerHTML=`<article class="fadeIn">
   <div class="where"><i></i>${esc(dt)} <b>·</b> ${esc(tag)}</div>
   <div id="passage" aria-live="polite"><h1>${esc(f.title)}</h1>
   <p>${esc(f.body)}</p></div>
   ${caption?'<div class="recalled">'+symbol('pen',15)+caption+'</div>':''}
   <div class="facts">${pick?'Available cash <strong>'+money(f.cash)+'</strong>':'Net worth <strong>'+compact(f.wealth)+'</strong>'}
   ${why?button('why',f.type==='decision'?'Why?':'Details','smallLink'):''}</div>
   <div id="readingControls"></div>
   </article>`
  deck.scrollTop=0
  b.paused=!running;b.replay=replaying;save();controls()
  if(running)schedule()
 }
 function schedule(){
  stopClock()
  if(!running||home||document.hidden||el('panel').open)return
  let {b,f}=promptState(),ms=T.duration(f,b.rate)
  let rail=page.querySelector('.timebar i')
  if(rail){rail.style.animation='none';void rail.offsetWidth;rail.style.animation='readingTime '+ms+'ms linear forwards'}
  timer=setTimeout(()=>advance(),ms)
 }
 const labels=['Slow','1×','2×','Rapid']
 function option(a,j,long=false){
  let z=T.describe(current,a),extra=long&&a.days?' · '+a.days+' days · '+pct(a.risk)+' risk':''
  let firm=long&&current.firms.length>1&&!['Capital','Knowledge','Acquisitions','Ventures'].includes(a.group)&&a.id!=='wait'?current.firms[a.i].name+' · ':''
  return button('do:'+j,`<span>${esc(firm+z.title)}<small>${esc(z.hint+extra)}</small></span><b>${esc(z.cost)}</b>${symbol('next',17)}`,'option')
 }
 function controls(){
  let root=el('readingControls')
  if(!root||home)return
  let {b,t,f,old,pick}=promptState(),html=''
  let back=button('prev',symbol('prev'),'skip','Previous scene',!b.pos)
  let next=button('next',symbol('next'),'skip','Next scene')
  let paused=button('pause',symbol(running?'pause':'play',19),'togglePlay',running?'Pause':'Resume')
  let speed=button('speed',labels[b.rate],'tempo','Change speed')
  let redo=button('fork',symbol('branch',17)+'What if?','smallLink','What if you chose differently?')
  let takeover=button('take',symbol('pen',16)+'Take control','take')
  let watch=button('auto',symbol('play',14)+'Watch from here','smallLink')
  if(error)html='<p class="bad">'+esc(error)+'</p>'
  if(replaying&&!old){
   html+=action('live','go','Return to journey','golden')+button('replay','Replay again','smallLink')
  }else if(pick){
   choicesNow=T.moves(current,t)
   html+='<div class="choices">'+choicesNow.slice(0,4).map((a,i)=>option(a,i)).join('')+'</div>'
   html+='<div class="beneath">'+(b.pos?back:'')+(choicesNow.length>4?button('more','More options','smallLink'):'')+(T.crisis(current)?(f.at?redo:''):watch)+'</div>'
  }else if(busy){
   html+='<div class="beneath"><span class="thinking">Considering the options…</span>'+button('pause','Pause','take')+'</div>'
  }else if(!old&&T.crisis(current)){
   html+=action('next','go','Explore recovery','golden')+redo
  }else if(b.auto||replaying){
   html+=`<div class="timebar"><i></i></div><div class="cinema">${back}${paused}${next}${speed}${old||replaying?redo:takeover}</div>`
  }else{
   html+=`<div class="manualNext">${back}${button('next','Continue '+symbol('go'),'major')}</div><div class="beneath">${redo}${watch}</div>`
  }
  if(storage==='Unsaved')html+='<p class="bad">Storage is full. Export your story from Advanced.</p>'
  root.innerHTML=html;deck.classList.toggle('playing',running)
 }
 function advance(){
  if(home||busy||document.hidden||el('panel').open)return
  stopClock()
  let {b,f,t,pick,old}=promptState()
  if(old){b.pos++;show();return}
  if(pick||replaying){pause();return}
  if(f.type!=='situation'&&f.type!=='decision'){
   ready=null;T.situation(t,current);show();return
  }
  if(f.type==='decision'&&ready){resolve(ready);return}
  if(I.terminal(current,t.pilot)){
   b.auto=false;pause();save();controls();toast('Your entrepreneur has paused. Choose the next move.');return
  }
  busy=true;error='';controls()
  let w=search=new Worker('pilot-worker.js?v=3')
  function fail(){if(w!==search)return;error='Planning stopped. Resume to try again or take control.';pause()}
  w.onerror=fail
  w.onmessage=({data})=>{
   if(w!==search||document.hidden)return
   if(data.error||!data.r)return fail()
   w.terminate();search=null;busy=false
   ready=data.r
   if(f.type==='decision'){
    if(f.key===I.code(ready.action)){resolve(ready);return}
    b.frames.pop()
   }
   T.proposal(t,current,ready);show()
  }
  w.postMessage({job:'plan',s:current,b:t.pilot,mode:t.pilot.mode})
 }
 function resolve(r){
  let t=lineNow()
  try{T.resolve(t,current,r);ready=null;show()}
  catch(e){current=simulate(t);ready=null;error='That decision is unavailable. Take control to choose again.';pause()}
 }
 function take(){
  let {b,f,t,old}=promptState()
  if(old||replaying)return fork()
  pause();b.auto=false;ready=null;error=''
  if(f.type==='decision'){b.frames.pop();b.pos--}
  if(b.frames.at(-1)?.type!=='situation'&&b.frames.at(-1)?.type!=='crisis')T.situation(t,current)
  show()
 }
 function autoplay(){
  let {b,t}=promptState()
  if(I.terminal(current,t.pilot)&&!T.crisis(current)){
   let next=parallel(t,t.ops.length,'New chapter '+(game.lines.length+1))
   next.pilot=I.pilot(t.pilot.person,fresh(),t.ops.length,t.pilot.mode)
   for(let f of next.story.frames)delete f.review
   game.active=game.lines.push(next)-1;b=next.story
  }
  b.auto=true;running=true;show()
 }
 function choose(j){
  let {t,pick}=promptState()
  if(!pick||!choicesNow[j])return
  reset()
  if(T.crisis(current)){
   // A funded restart keeps the suspended path available to inspect.
   t=parallel(t,t.ops.length,'Recovery '+(game.lines.length+1))
   game.active=game.lines.push(t)-1
  }
  t.story.auto=false
  T.choose(t,current,choicesNow[j])
  show()
 }
 function fork(){
  let {t,f}=promptState(),r=T.fork(t,f.at,'What if '+(game.lines.length+1))
  reset()
  game.active=game.lines.push(r)-1
  current=simulate(r);results=null;company=0
  if(!r.pilot)r.pilot=I.pilot(6,fresh(),r.ops.length,'mobile')
  if(r.story)T.situation(r,current)
  else T.init(r,current,false)
  show();toast('A new path. Your original journey is saved.')
 }
 function popup(title,html){
  pause()
  sheet(title,'<div class="storymenu">'+html+'</div>')
 }
 function menu(){
  let t=lineNow()
  popup('Menu',(home?'':link('home','back','Opening screen')+link('history','book','Story so far')+
   (story().pos?link('fork','branch','What if you chose differently?','Try another path and keep this one.'):'')+
   (!replaying&&!story().auto&&!T.crisis(current)?link('auto','play','Watch from here'):''))
   +link('library','book','My journeys')+link('custom','compass','Create a journey','Choose a personality or repeat a seed.')
   +link('tools','settings','Advanced','Business map, experiments and saves')
   +'<p>Each decision moves your story forward by up to three months. Tap the book to revisit an earlier scene.</p><p>Your progress stays in this browser. All amounts are fictional.</p>')
 }
 function tools(){
  popup('Advanced',link('advanced','network','Business map','Enter the full V2 game. Tap the logo to return.')
  +link('advanced:ledger','wallet','Accounts')+link('advanced:pilots','compass','Autoplay, Copilot & strategy library')
  +link('advanced:lab','lab','Strategy lab')+link('advanced:battle','cup','Battle of Strategies')
  +link('advanced:timelines','branch','Parallel realities')+link('advanced:goals','cup','Milestones')
  +link('advanced:settings','settings','Settings, import & export')+link('advanced:math','help','Intelligence & Mathematics'))
 }
 function custom(){
  popup('Create a journey',`<label>Entrepreneur<select id="newStyle"><option value="-1">Surprise me</option>${I.styles.map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')}</select></label>
   <label>Economy<select id="economies"><option value="varied">Varied</option><option value="standard">Standard</option></select></label>
   <details><summary>Repeatable settings</summary><label>Planning<select id="power"><option value="mobile">Balanced</option><option value="sprint">Quick</option><option value="deep">Research</option></select></label>
   <label>Market seed<input type="number" inputmode="numeric" id="newSeed" min="0" max="4294967295" placeholder="Random"></label>
   <label>Search seed<input type="number" inputmode="numeric" id="searchSeed" min="0" max="4294967295" placeholder="Random"></label></details>
   ${action('customWatch','play','Watch a journey','golden')+action('customPlay','pen','Play my story')}`)
 }
 function more(){
  let groups=new Map()
  choicesNow.forEach((a,j)=>{
   let key=a.group||'Prices & time'
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(option(a,j,true))
  })
  popup('More options','<p>Available cash · '+money(current.cash)+'</p>'+Array.from(groups,([key,v])=>'<details><summary>'+esc(key)+'</summary>'+v.join('')+'</details>').join(''))
 }
 function why(){
  let {t,f}=promptState(),e=t.pilot.entries[f.review],q=f.results
  if(e&&e.at!==f.at)e=null
  let notes=f.why||e?.notes||[]
  let labels=['Observation','Pressure','Alternatives','Move','Reasoning','At the time','What happened','Reflection']
  let info=q?row('Cash before / after',compact(q.oldCash)+' / '+compact(f.cash))+row('Net worth before / after',compact(q.oldWorth)+' / '+compact(f.wealth))+row('Total profit · '+q.span+' days',money(q.profit)):row('Cash',money(f.cash))+row('Net worth',money(f.wealth))
  if(Number.isFinite(q?.draws))info+=row('Personal living costs',money(q.draws))
  let path=e&&!f.player&&f.type!=='decision'?'<h3>Path considered</h3><p>'+e.path.map(esc).join(' · ')+'</p>':''
  popup(f.type==='decision'?'Why this choice?':'Behind the story','<h3>'+esc(f.title)+'</h3>'+info+notes.map((v,i)=>v?'<h3>'+labels[i]+'</h3><p>'+esc(v)+'</p>':'').join('')+path+'<p>Estimates describe simulated paths. The decision can still turn out differently.</p>')
 }
 function history(){
  let {b,t}=promptState()
  let items=b.frames.map((f,i)=>link('read:'+i,i===b.pos?'pin':f.type==='decision'?'pen':f.type==='moment'?'cup':'book',f.title,(f.day%30+1)+' '+T.month(f.day)+(f.player?' · Your choice':''))).reverse()
  popup('Story so far',link('replay','play','Replay from the start')+link('live','go','Latest scene')+items.join('')+`<p>${I.styles[t.pilot.person]} · Market ${current.seed} · Search ${t.pilot.seed>>>0}</p>`)
 }
 function library(){
  let rows=game.lines.map((t,j)=>{
   let f=t.story?.frames.at(-1),name=t.name+(j===game.active?' · Current':'')
   return link('select:'+j,t.story?'book':'branch',name,f?T.month(f.day)+' · '+f.title:'Open a story copy')+(f?button('again:'+j,'Replay','smallLink'):'')
  }).reverse()
  popup('My journeys',rows.join(''))
 }
 function read(j,play=false){
  reset()
  let b=story()
  b.pos=Math.max(0,Math.min(b.frames.length-1,j))
  replaying=play;running=play;show()
 }
 document.addEventListener('click',ev=>{
  let target=ev.target.closest('[data-story]')
  if(!target||!current)return
  let [act,arg]=target.dataset.story.split(':'),j=Number(arg)
  ev.stopPropagation()
  let handlers={
   home:open,play:()=>make(false),watch:()=>make(true),continue:()=>enter(),return:()=>enter(),
   menu,tools,advanced:()=>advanced(arg),custom,customWatch:()=>make(true,true),customPlay:()=>make(false,true),
   library,select:()=>enter(j),again:()=>enter(j,true),history,why,more,do:()=>choose(j),take,
   auto:()=>{if(el('panel').open)closePanel();autoplay()},fork,read:()=>read(j),live:()=>read(story().frames.length-1),replay:()=>read(0,true),
   next:()=>advance(),prev:()=>read(story().pos-1),pause:()=>{if(running||busy)pause();else{running=true;show()}},
   speed:()=>{let b=story();b.rate=(b.rate+1)%4;save();controls();if(running)schedule()}
  }
  handlers[act]?.()
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&visible())pause()})
 window.addEventListener('pagehide',()=>{if(visible())pause()})
 return {open,visible,pause}
})()
