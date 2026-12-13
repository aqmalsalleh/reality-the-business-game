// Browser director. Reading position belongs to a timeline. A worker may propose,
// but only advancing the decision scene is allowed to commit it.
const Story=(()=>{
 const T=Tale,I=Intelligence,deck=el('story'),page=el('page'),stage=el('stage')
 const visible=()=>document.body.classList.contains('reading')
 let home=true,running=false,timer=null,search=null,ready=null,busy=false,choicesNow=[],error='',replaying=false,shownArt='begin'
 const fresh=()=>crypto.getRandomValues(new Uint32Array(1))[0]
 const story=()=>lineNow().story
 const pic={family:'family',civic:'civic',house:'house',legacy:'legacy',begin:'begin',work:'work',shop:'shop',rain:'rain',parcels:'parcels',tech:'tech',city:'city',rest:'rest',port:'port'}
 const symbol=(k,w=21)=>icon(k,w)
 Object.assign(paths,{pen:'M4 20l2-6L17 3c2-2 6 2 4 4L10 18l-6 2zm11-15 4 4M6 14l4 4',next:'M9 5l7 7-7 7',prev:'m15 5-7 7 7 7',go:'M4 12h16m-7-7 7 7-7 7',menu:'M3 6h18M3 12h18M3 18h18',book:'M12 6v15M2 4q6-2 10 2 4-4 10-2v15q-5-2-10 2-5-4-10-2z',swap:'M4 8h16l-4-4m4 12H4l4 4',back:'M4 5v6h6M4 11a8 8 0 1 1 2 7'})
 const mark=`<svg viewBox="0 0 54 48" width="49" height="44" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.65" aria-hidden="true"><path d="M4 30h46M8 35h38M16 40h22M15 30a12 12 0 1 1 24 0"/>${Array.from({length:13},(_,i)=>'<path transform="rotate('+(i-6)*13+' 27 30)" d="M27 14V'+(i%2?10:6)+'"/>').join('')}</svg>`
 const button=(action,txt,c='lit',label='',off=false)=>`<button type="button" class="${c}" data-story="${action}" ${label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':''} ${off?'disabled':''}>${txt}</button>`
 const link=(id,ico,label,note='')=>button(id,symbol(ico)+`<span>${esc(label)}${note?'<small>'+esc(note)+'</small>':''}</span>`+symbol('next',17),'line')
 const action=(id,k,label,style='outline',sub='')=>button(id,symbol(k,21)+'<span>'+label+(sub?'<small>'+esc(sub)+'</small>':'')+'</span>'+symbol('go',20),'big '+style)
 const setHeader=()=>{
  el('bar').innerHTML=button('home',mark+'<span>REALITY<small>The Art of Living</small></span>','brand','Reality · Opening screen')+`<div class="utility">${home?'':button('history',symbol('book'),'glass','Story so far')}${button('menu',symbol('menu'),'glass','Menu')}</div>`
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
  <h1>One life.<br><em>Infinite possibilities.</em></h1>
  <p>Build a business. Raise a family. Decide what’s worth your time. Every choice shapes the life that follows.</p>
  <div class="launchers">
  ${resume?action('continue','back','Continue journey','resume',sub):''}
  ${action('play','pen','Shape my life','golden')}
  ${action('watch','play','Watch a journey','outline','Quick start · A random life')}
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
  running=watchAgain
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
  let pick=!old&&!replaying&&L.left(current)>0&&(f.type==='crisis'||f.type==='situation'&&!b.auto)
  return {t,b,f,old,pick}
 }
 function show(){
  cancel()
  let {t,b,f,old,pick}=promptState()
  if(!old&&!L.left(current)||pick||replaying&&!old||!old&&T.crisis(current)||!b.auto&&!replaying)running=false
  deck.className=(pick?'picking':'view')+(running?' playing':'')
  sceneArt(f.art);setHeader()
  let dt=(f.day%30+1)+' '+T.month(f.day)
  let tag={situation:f.limit?(b.auto?'Your situation':'Your choice'):f.chapter,decision:f.player?'Your choice':'AI decision',outcome:f.elapsed||'What followed',moment:f.badge?'A milestone':'Looking back',crisis:'A turning point'}[f.type]
  let why=f.why||f.review!=null
  let caption=f.type==='outcome'&&f.move?esc(f.move):''
  page.innerHTML=`<article class="fadeIn">
   <div class="where"><i></i>${esc(dt)} <b>·</b> ${esc(tag)}</div>
   ${position4(f)}
   <div id="passage" aria-live="polite"><h1>${esc(f.title)}</h1>
   <p>${esc(f.body)}</p></div>
   ${effects4(f)}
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
  }else if(!old&&!L.left(current)){
   html+=action('review4','book','Review my journey','golden')+'<div class="beneath">'+back+redo+'</div>'
  }else if(pick){
   choicesNow=T.moves(current,t)
   if(current.life&&!T.crisis(current))html+=button('write4',symbol('pen',17)+'Write my own decision','write4')
   html+='<div class="choices">'+choicesNow.slice(0,4).map((a,i)=>option(a,i)).join('')+'</div>'
   html+='<div class="beneath">'+(b.pos?back:'')+(current.life&&!T.crisis(current)?button('catalog4','All choices','smallLink'):choicesNow.length>4?button('more','More options','smallLink'):'')+(T.crisis(current)?(f.at?redo:''):watch)+'</div>'
  }else if(busy){
   html+='<div class="beneath"><span class="thinking">Considering the options…</span>'+button('pause','Pause','take')+'</div>'
  }else if(!old&&T.crisis(current)){
   html+=action('next','go','Explore recovery','golden')+redo
  }else if(b.auto&&!running&&!replaying){
   let decide=f.type==='decision'
   let prompt='Continue'
   html+=`<div class="manualNext">${back}${button('next',prompt+' '+symbol('go'),'major')}${button('pause',symbol('play',17),'take','Play continuously')}</div>`
   html+='<div class="beneath">'+(old?redo:button('take',symbol('pen',16)+'Take control','smallLink'))+(old?button('live','Latest scene','smallLink'):current.life&&decide?button('alter4','Change decision','smallLink'):current.life?button('write4','My own decision','smallLink'):speed)+'</div>'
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
  if(!L.left(current)){review4();return}
  if(pick||replaying){pause();return}
  if(f.type!=='situation'&&f.type!=='decision'){
   ready=null;T.situation(t,current);show();return
  }
  if(f.type==='decision'&&ready){resolve(ready);return}
  if(I.terminal(current,t.pilot)){
   b.auto=false;pause();save();controls();toast('Your entrepreneur has paused. Choose the next move.');return
  }
  busy=true;error='';controls()
  let w=search=new Worker('pilot-worker.js?v=4')
  function fail(){if(w!==search)return;error='Planning stopped. Resume to try again or take control.';pause()}
  w.onerror=fail
  w.onmessage=({data})=>{
   if(w!==search||document.hidden)return
   if(data.error||!data.r)return fail()
   w.terminate();search=null;busy=false
   ready=data.r
   if(f.type==='decision'){
    if(f.key===I.code(ready.action)&&(!f.action||JSON.stringify(f.action.steps)===JSON.stringify(ready.action.steps))){resolve(ready);return}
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
  if(!L.left(current))return review4()
  if(I.terminal(current,t.pilot)&&!T.crisis(current)){
   let next=parallel(t,t.ops.length,'New chapter '+(game.lines.length+1))
   next.pilot=I.pilot(t.pilot.person,fresh(),t.ops.length,t.pilot.mode)
   for(let f of next.story.frames)delete f.review
   game.active=game.lines.push(next)-1;b=next.story
  }
  b.auto=true;running=false;show()
 }
 function choose(j){
  let {t,pick}=promptState()
  if(!pick||!choicesNow[j])return
  if(current.life&&!T.crisis(current)){
   let parts=editFor(choicesNow[j])
   if(parts)return edit4(parts,choicesNow[j].id==='ads'?['Here you can set a recurring budget in place of a one-off campaign.']:[])
  }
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
   (current.life?link('review4','wallet','Your life today','Family, assets and progress'):'')+
   (!replaying&&!story().auto&&!T.crisis(current)&&L.left(current)?link('auto','play','Watch from here'):''))
   +link('library','book','My journeys')+link('play','compass','Shape a new life','Your situation, ambitions and time horizon')
   +link('tools','settings','Advanced','Business map, experiments and saves')
   +'<p>Each decision moves your story forward by up to three months. Tap the book to revisit an earlier scene.</p><p>Your progress stays in this browser. All amounts are fictional.</p>')
 }
 function tools(){
  popup('Advanced',link('custom','compass','Classic V3 journey','Original business-only rules')+link('advanced','network','Business map','Enter the full V2 game. Tap the logo to return.')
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
  if(f.salary)info+=row('Employment income',money(f.salary))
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
 // V4 keeps the V3 story reader and command journal underneath these sheets.
 const L=Life
 const ls=(id,label,values,sel=0)=>`<label>${esc(label)}<select id="${id}">${values.map((x,i)=>'<option value="'+i+'" '+(sel===i?'selected':'')+'>'+esc(x)+'</option>').join('')}</select></label>`
 const input=(id,label,x,min=0,max=1e9,step=1)=>`<label>${esc(label)}<input type="number" required id="${id}" inputmode="${step===1?'numeric':'decimal'}" min="${min}" max="${max}" step="${step}" value="${esc(x)}"></label>`
 const twin=(a,b)=>'<div class="twins">'+a+b+'</div>'
 const profiles=[[6500,0,0,0,5200,2800],[10000,6000,0,0,0,1700],[80000,40000,15000,15000,0,3300],[280000,108000,90000,38000,0,6000]]
 const fields4=['cash','plant','assets','debt','income','living']
 const presets=[6,12,60,120,240,0,-1]
 const lengthFields=(extend=false)=>ls('horizon4',extend?'Add time':'How far ahead?',['6 months','1 year','5 years','10 years','20 years','A lifetime · to age 90','Choose years and months'],extend?2:3)+
 '<div id="extra4" hidden>'+twin(input('years4','Years',2,0,100),input('months4','Months',6,0,11))+'</div>'
 const duration4=age=>{
  let p=presets[num('horizon4')]
  let result=p===0?Math.round((90-age)*12):p<0?num('years4')*12+num('months4'):p
  if(!Number.isInteger(result)||result<1||result>1200)throw Error('Choose between one month and 100 years. The lifetime preset ends at age 90.')
  return result
 }
 function setup(){
  let html='<p>Begin with a suggested life or change just the details that matter to you. All figures are fictional.</p>'
  html+=ls('role4','Your starting point',L.routes,2)+twin(input('age4','Age',32,18,89),input('cash4','Cash · RM',80000))
  html+=ls('goal4','What matters most?',L.aims)+lengthFields()
  html+='<details><summary>Household & money</summary>'+ls('partner4','Relationship',['Single','Married'],1)+'<label>Children’s ages · leave empty for none<input id="kids4" maxlength="40" value="5" placeholder="4, 8"></label>'
  html+=twin(input('income4','Job pay / mo',0,0,1000000),input('living4','Living / mo',3300,0,50000))
  html+=twin(input('assets4','Rentals · RM',15000),input('debt4','Debt · RM',15000))+input('plant4','Equipment · RM',40000)+'</details>'
  html+='<details><summary>Preferences & repeatable seeds</summary>'+ls('risk4','Risk tolerance',['Cautious','Moderate','High'],1)+ls('persona4','Entrepreneur',['Surprise me',...I.styles])+ls('depth4','Planning',['Quick','Balanced','Research'],1)+twin(input('market4','Market seed',fresh(),0,4294967295),input('brain4','Search seed',fresh(),0,4294967295))+'</details>'
  html+='<p id="warning4" role="alert"></p>'+action('start4','pen','Make my choices','golden')+action('observe4','play','Watch this life')
  popup('Shape your life','<div class="lifeform">'+html+'</div>')
 }
 function begin4(auto,quick=false){
  let market=fresh(),seed=fresh(),c={...L.defaults4},mode='mobile',person=-1,init={}
  try{
   if(quick){
    let draw=k=>random(market,77,k)
    c.role=Math.floor(draw(1)*4);c.age=26+Math.floor(draw(2)*17)
    c.kids=draw(3)<.35?[]:[Math.floor(draw(4)*10)]
    c.partner=draw(5)>.45;c.aim=Math.floor(draw(6)*6)
    fields4.forEach((k,i)=>init[k]=profiles[c.role][i])
    init.cash=Math.round(init.cash*(.72+.6*draw(7)))
   }else{
    for(let el4 of document.querySelectorAll('.lifeform input[type=number]'))if(!el4.checkValidity()){
     if(el4.closest('details'))el4.closest('details').open=true
     el4.reportValidity();return
    }
    market=num('market4');seed=num('brain4');person=num('persona4')-1
    mode=['sprint','mobile','deep'][num('depth4')]
    fields4.forEach(k=>init[k]=num(k+'4'))
    let ages=el('kids4').value.trim()
    Object.assign(c,{age:num('age4'),role:num('role4'),months:duration4(num('age4')),aim:num('goal4'),risk:num('risk4'),partner:!!num('partner4'),kids:ages?ages.split(/[,\s]+/).map(Number):[]})
    if(c.kids.length>10||c.kids.some(a=>!Number.isInteger(a)||a<0||a>c.age-16))throw Error('Enter up to ten ages, each at least 16 years younger than you.')
   }
   c.income=init.income;c.living=init.living;delete init.income;delete init.living
   if(person<0)person=Math.floor(random(seed,0,88)*7)
   let t={...newLine('Life '+(game.lines.filter(t=>t.ops.some(o=>o.type==='origin')).length+1),{...init,seed:market}),world:2}
   t.ops.push({type:'origin',config:c,label:'Begin a life'},I.climate(market))
   let state=I.launch(t,person,seed,mode)
   T.init(t,state,auto)
   reset();current=state;game.active=game.lines.push(t)-1;company=0;results=null;home=false;running=false
   show()
  }catch(e){if(el('warning4'))el('warning4').textContent=e.message;else toast(e.message)}
 }
 function elapsed4(day){
  let n=Math.floor(day/30),m=n%12,y=Math.floor(n/12)
  return [y?y+'y':'',m?m+'mo':'',day%30?day%30+'d':''].filter(Boolean).join(' ')||'Start'
 }
 function position4(f){
  if(!f.limit)return ''
  return button('review4','<span>Age '+esc(f.age)+' · '+elapsed4(f.day)+' / '+elapsed4(f.limit)+'</span><i><b style="width:'+clamp(f.day/f.limit)*100+'%"></b></i>','progress4','Life & progress')
 }
 function effects4(f){
  if(!f.changes?.length)return ''
  return '<div class="effects4">'+f.changes.map(([label,v,u])=>'<div><small>'+esc(label)+'</small><b>'+(u==='days'?v+' days':(v>0?'+':'')+(u==='RM'?compact(v):fmt(v)))+'</b></div>').join('')+'</div>'
 }
 let written='',bundle=[],annotations=[]
 function write4(value=written,msg=''){
  written=value
  popup('Your decision',`<div class="lifeform"><label>What would you like to do?<textarea id="intent4" rows="4" maxlength="600" placeholder="Raise my price to RM159 and hire two tailors at RM2,500 per month.">${esc(value)}</textarea></label>
   <p role="alert" class="bad">${esc(msg)}</p>${action('parse4','pen','Review my plan','golden')}
   <p>Use one or more actions in English. You’ll see the costs before anything happens.</p>
   ${link('catalog4','book','Browse the choices')}<h3>Try an idea</h3>${samples4.map((x,i)=>link('sample4:'+i,'pen',x)).join('')}</div>`)
 }
 const samples4=['Set my price to RM159 and hire three tailors at RM2,500 per month','Buy land for RM30,000 and build a factory on half of it for RM25,000','Send my children to private school and keep six months in reserve','Take a 7 day trip for RM2,500','Volunteer two hours a day']
 function parse4(){
  let text=el('intent4').value,x=Intent.parse(current,text)
  if(x.errors.length)return write4(text,x.errors.join(' '))
  written=text;edit4(x.steps,x.notes)
 }
 function catalog4(){
  let groups={}
  for(let [k,[g,title]] of Object.entries(L.defs)){
   if(!L.allowed(current,k))continue
   ;(groups[g]??=[]).push(link('act4:'+k,'next',title))
  }
  popup('Your choices',link('write4','pen','Write your own plan')+Object.entries(groups).map(([name,items])=>'<details><summary>'+esc(name)+'</summary>'+items.join('')+'</details>').join('')+link('more4','network','All business moves','Markets, products, management and new companies'))
 }
 function edit4(steps,notes=[]){
  annotations=notes;bundle=copy(steps)
  let html=notes.map(x=>'<p>'+esc(x)+'</p>').join('')
  for(let [n,a] of bundle.entries()){
   let [group,title,art,hint]=L.defs[a.k]
   html+='<h3>'+esc(title)+'</h3><p>'+esc(hint)+'</p>'
   if(current.firms.length>1&&['Business','Property'].includes(group)&&['price','hire','marketing','tech','inventory','stations','factory'].includes(a.k))html+=ls('firm4'+n,'Business',current.firms.map(f=>f.name),a.i)
   html+=L.form(current,a.k,a.i).map((m,j)=>{
    let id='plan4_'+n+'_'+j
    return m.options?ls(id,m.label,m.options,a.v[j]):input(id,m.label,a.v[j],m.min,m.max,m.step)
   }).join('')
  }
  html+='<div id="quote4" aria-live="polite"></div>'+action('commit4','go','Confirm & continue','golden')
  html+=(written?link('rewrite4','pen','Edit wording'):link('catalog4','book','Choose another action'))
  popup('Review your plan','<div class="lifeform" id="planner4">'+html+'</div>')
  preview4()
 }
 function preview4(){
  for(let [n,a] of bundle.entries()){
   if(el('firm4'+n))a.i=num('firm4'+n)
   a.v=a.v.map((_,j)=>el('plan4_'+n+'_'+j).value===''?NaN:num('plan4_'+n+'_'+j))
  }
  let q=L.quote(current,bundle),c=el('quote4'),submit=el('planner4').querySelector('[data-story=commit4]')
  submit.disabled=!q.a
  c.innerHTML=q.error?'<p class="bad">'+esc(q.error)+'</p>':q.items.map(z=>'<p>'+esc(z.text)+(z.delay?' · '+z.delay+' days'+(z.risk?' · '+pct(z.risk)+' failure risk':''):'')+'</p>').join('')+
   row('Cash now → after',compact(current.cash)+' → '+compact(q.after))+row('Immediate wealth change',money(q.change))+
   (Math.abs(q.due)>=.5?row('Monthly change if completed',money(q.due)):'')+(q.guard?row('Protected cash',money(q.guard)):'')+
   '<p>Advance '+Math.min(90,L.left(current))+' days unless cash runs out. Hires and construction change costs after completion.</p>'
  return q.a
 }
 function editFor(a){
  written=''
  if(a.type==='life')return L.quote(current,a.steps).a?a.steps:null
  let key=a.type==='policy'?(String(a.label).startsWith('Work')?'hours':'price'):({auto:'tech',line:'stations',loan:'borrow',pay:'repay',asset:'rent',hire:'hire',mgr:'hire',ads:'marketing'})[a.id]
  if(!key||!Number.isInteger(a.i)||!current.firms[a.i])return null
  let vals=({hours:[a.effort],price:[Math.round(sectors[current.firms[a.i].k][1]*a.price*100)/100],hire:[1,a.id==='mgr'?5250:sectors[current.firms[a.i].k][5]*30,+(a.id==='mgr'),0],repay:[a.cost],borrow:[-a.cost],rent:[a.cost]})[key]
  return [L.step(current,key,vals,a.i)]
 }
 function alter4(){
  let {f}=promptState(),v=f.action&&editFor(f.action)
  if(v)edit4(v,['You can change the terms before committing. This replaces the proposed move.'])
  else catalog4()
 }
 function commit4(){
  let a=preview4()
  if(!a)return
  let {b,t,f,old}=promptState()
  if(replaying||old||!L.left(current)||T.crisis(current))return
  reset();written=''
  if(f.type==='decision'){b.frames.pop();b.pos--}
  if(b.frames.at(-1).type!=='situation')T.situation(t,current)
  b.auto=false
  T.choose(t,current,a);show()
 }
 function review4(){
  let s=current,l=s.life,t=lineNow(),end=!L.left(s)
  if(!l)return
  let f=s.firms.filter(f=>!f.dormant),entries=t.pilot.entries,most=[...entries].sort((a,b)=>Math.abs(b.effect)-Math.abs(a.effect))[0]
  let html='<div class="lifeform"><div class="lifeLead">'+esc(L.aims[l.goal])+'</div><p>Age '+Math.floor(l.age/12)+' · Generation '+l.gen+' · '+elapsed4(s.day)+' elapsed</p>'
  if(end){
   let change=worth(s)-s.base
   html+='<p>Over '+elapsed4(s.day)+', your net worth '+(Math.abs(change)<.5?'held steady':(change>0?'rose by ':'fell by ')+money(Math.abs(change)))+'. '+(s.cash<0?'You ended with a cash shortfall.':s.debt?'You still owe '+money(s.debt)+'.':'You finished without outstanding debt.')+'</p>'
   let gap=[l.bond<70?'Spend more time together':'Consider how you want to use your free time',s.earnings<0?'Restore profitability':'Look for another way to grow',l.kids.some(k=>k.age<216)?'Plan the next stage of schooling':'Decide how much time to share',!l.trips?'Plan your first trip':'Protect time away from work',l.office?'Finish your council term':'Build trust through service',l.gen===1?'Consider who could succeed you':'Prepare the next generation'][l.goal]
   html+='<p>'+gap+'. '+(s.jobs.length?s.jobs.length+' project'+(s.jobs.length===1?' is':'s are')+' still underway.':'')+'</p>'
  }
  if(end)html+='<h3>Where next?</h3>'+lengthFields(true)+'<p id="warning4"></p>'+action('extend4','go','Extend this life','golden')+link('history','book','Explore a different path','Open an earlier scene and choose What if?')
  html+=graph(s)+row('Starting net worth',money(s.base))+row('Net worth today',money(worth(s)))+row('Profit to date',money(s.earnings))+row('Job income',money(l.earned))+row('Personal spending',money(s.draws))+row('Available cash',money(s.cash))+row('Debt',money(s.debt))+row('Monthly principal target',money(l.payment))+row('Bills incl. pending projects',money(L.fixed(s)))+row('Reserve target',money(L.reserve(s)))+row('Lowest closing cash',money(l.low))+row('Largest wealth decline',money(l.maxFall))+row('Cash crises',s.crises)
  html+='<h3>What you’ve built</h3>'+row('Businesses',f.length)+f.map((x,i)=>row(esc(x.name),x.n+x.mgr+' people · '+x.countries.length+' abroad')).join('')+row('Equipment',money(s.plant))+row('Stock',money(inventory(s)))+row('Rental property',money(s.assets))+row('Home / vehicle',compact(l.home)+' / '+compact(l.car))+row('Land / factory',compact(l.land)+' / '+compact(l.factory))+(l.land?row('Unused land',100-l.used+'%'):'')+row('Under construction',money(l.building))
  html+=s.jobs.map(j=>'<p>'+esc(j.label)+' · '+(j.end-s.day)+' days left</p>'+bar(1-(j.end-s.day)/(j.days||j.end-j.started||180))).join('')
  html+='<h3>Life outside work</h3>'+row('Wellbeing',pct(s.health/100))+row('Free time / day',dec(L.freedom(s))+' hours')+row('Family time / day',l.family+' hours')+row('Family bond',pct(l.bond/100))+row('Household',l.partner?'Married':'Single')+row('Trips',l.trips)+row('Public trust',pct(l.trust/100))+row('Public work',l.office?'Council member':l.campaign?'Candidate':l.service+' h/day')+row('Gifts to charity',money(l.charity))+row('Retired generations',l.retired)
  html+=l.kids.map((c,i)=>'<h3>Child '+(i+1)+' · age '+Math.floor(c.age/12)+'</h3><p>Drawn to '+c.interest+'. '+(c.age>=216&&!c.school?'Adult':L.schools[c.school])+' · '+money(c.fee)+'/month. '+(c.grad?'Qualified. ':'')+c.practice+' months of mentoring.</p>'+row('Skills / bond',Math.round(c.skill)+' / '+Math.round(c.bond))).join('')
  html+='<h3>Turning points</h3>'+row('Projects that failed',l.failed)+row('Qualifications earned',l.graduates)
  if(most&&most.effect)html+='<p>'+esc(most.name)+' had the largest measured difference from waiting over one turn. Net worth ended '+money(Math.abs(most.effect))+(most.effect>0?' higher.':' lower.')+'</p>'
  html+=t.story.frames.filter(x=>x.badge||x.title.includes('failed')||x.title.includes('didn’t work')).slice(-6).map(x=>'<p>'+T.month(x.day)+' · '+esc(x.title)+'</p>').join('')
  html+=link('history','book','Story so far')+link('advanced:ledger','wallet','Detailed accounts')+'</div>'
  popup(end?'Your journey in review':'Your life today',html)
 }
 function extend4(){
  let l=current.life
  if(L.left(current))return
  try{
   let months=duration4(l.age/12),t=lineNow(),o={type:'extend',months,label:'Add '+months+' months'}
   if(!perform(current,o,t.goals))throw Error('Check the extension length.')
   t.ops.push(o);reset();T.situation(t,current);show()
  }catch(e){el('warning4').textContent=e.message}
 }
 document.addEventListener('input',ev=>{
  if(!visible())return
  let id=ev.target.id
  if(id==='role4')fields4.forEach((k,i)=>el(k+'4').value=profiles[num(id)][i])
  if(id==='horizon4')el('extra4').hidden=presets[num(id)]!==-1
  if(ev.target.closest('#planner4')){
   let [,a,k]=id.split('_')
   if(bundle[a]?.k==='school'&&k==='0')el('plan4_'+a+'_1').value=L.fees[num(id)]
   preview4()
  }
 })


 document.addEventListener('click',ev=>{
  let target=ev.target.closest('[data-story]')
  if(!target||!current)return
  let [act,arg]=target.dataset.story.split(':'),j=Number(arg)
  ev.stopPropagation()
  let handlers={
   home:open,play:setup,watch:()=>begin4(true,true),start4:()=>begin4(false),observe4:()=>begin4(true),
   write4:()=>write4(''),parse4,rewrite4:()=>write4(),sample4:()=>write4(samples4[j]),catalog4,act4:()=>{written='';edit4([L.step(current,arg)])},
   commit4,alter4,review4,extend4,more4:()=>{if(!promptState().pick)take();choicesNow=T.moves(current,lineNow());more()},continue:()=>enter(),return:()=>enter(),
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
