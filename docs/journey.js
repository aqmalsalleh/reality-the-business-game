// Live controller. The UI never commits a forecast or a shadow state.
const Flight=(()=>{
 const I=Intelligence
 const speeds=['Study','Normal','Fast','Rapid'],delays=[21000,9500,1800,120]
 const tags=['Observation','Diagnosis','Other finalists','Decision','Why this path','Simulated outlook','Actual outcome','Reflection']
 let active=false,running=false,copilot=false,timer,job,pending,mode='mobile',rate=1,detail='Brief',pace='Every review',error='',thinking=false
 let recording,frame=0,viewT,focusEntry,match,matchWorker,checking
 const getT=()=>recording||lineNow()
 const freshSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0]
 const lastEntry=()=>recording?recording.pilot.entries[frame-1]:lineNow().pilot?.entries.at(-1)
 const control=(act,txt,c='soft',title='')=>`<button type="button" data-f="${act}" class="${c}" ${title?'aria-label="'+title+'" title="'+title+'"':''}>${txt}</button>`
 const select=(id,label,items,val)=>`<label>${label}<select id="${id}">${items.map(([k,v])=>`<option value="${k}" ${String(k)===String(val)?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`
 const chooseBudget=()=>select('budget','Search depth',[['sprint','Quick · 15 months'],['mobile','Balanced · 2 years'],['deep','Research · 3 years']],mode)
 function pause(){
  running=false;thinking=false;clearTimeout(timer)
  if(job)job.terminate()
  job=null
  if(active)paint()
 }
 function off(){
  pause()
  if(recording){recording=null;current=simulate(lineNow());company=0;results=null}
  active=false;pending=null;copilot=false;error=''
  el('game').classList.remove('watch')
 }
 function leave(){
  off();stop();closePanel();render();resetMap()
 }
 function start(kind,fromMenu=false){
  if(!fromMenu&&kind==='new')mode='mobile'
  let person=fromMenu?num('persona'):6
  let seed=fromMenu&&el('marketSeed').value!==''?num('marketSeed'):freshSeed()
  let brain=fromMenu&&el('brainSeed').value!==''?num('brainSeed'):freshSeed()
  if(![seed,brain].every(x=>Number.isInteger(x)&&x>=0&&x<4294967296)){el('launchError').textContent='Use whole seeds from 0 to 4294967295.';return}
  if(person===-1)person=Math.floor(random(brain,0,88)*7)
  if(fromMenu)mode=el('budget').value
  let fresh=kind==='new',resume=kind==='resume'||kind==='assist'
  let t=fresh?{...newLine('Journey '+(game.lines.length+1),{...defaults,seed}),world:2}:lineNow()
  if(fresh&&(!fromMenu||el('economy').value==='varied'))t.ops.push(I.climate(seed))
  if(!fresh&&!resume)t=parallel(t,t.ops.length,I.styles[person]+' '+(game.lines.length+1))
  if(!resume)game.lines.push(t)
  off();stop();closePanel()
  if(!resume)game.active=game.lines.length-1
  if(!resume||!t.pilot)current=I.launch(t,person,brain,mode)
  else {mode=t.pilot.mode||'mobile';current=simulate(t)}
  company=0;results=null;active=true;copilot=kind==='assist'||kind==='copilot'
  save();render();resetMap();request()
 }
 function request(single=false,skip=false){
  if(recording)return replayStep(single)
  clearTimeout(timer)
  if(!active||document.hidden||thinking)return
  let b=lineNow().pilot
  if(I.terminal(current,b)){pause();return}
  if(pending)return commitTurn(single,skip)
  error='';running=true;thinking=true;paint()
  const w=job=new Worker('pilot-worker.js?v=3')
  w.onerror=()=>job===w&&fail('Search stopped. Retry or choose Quick in Autoplay.')
  w.onmessage=({data})=>{
   if(job!==w)return
   w.terminate();job=null;thinking=false
   if(data.error)return fail(data.error)
   pending=data.r
   if(copilot){running=false;paint();return}
   if(single||skip)return commitTurn(true,skip)
   paint()
   timer=setTimeout(()=>commitTurn(false,false),pace==='Outcomes only'?80:delays[rate])
  }
  w.postMessage({job:'plan',s:current,b,mode})
 }
 function fail(text){error=text;pause()}
 function commitTurn(single,skip){
  clearTimeout(timer)
  if(!pending||!active||document.hidden)return
  let a=pending,t=lineNow()
  pending=null
  try{
   let e=I.executeTurn(current,t,a,90,skip)
   company=e.company;results=null
   save()
   running=!single&&!copilot&&!I.terminal(current,t.pilot)
   render()
   if(running)timer=setTimeout(()=>request(),delays[rate]*(e.significant?1.25:1))
  }catch(e){fail(e.message)}
 }
 function toggle(){
  if(running)return pause()
  if(recording&&frame===recording.pilot.entries.length)frame=0
  request(false)
 }
 function again(){
  let t=getT(),b=t.pilot,r=parallel(t,b.from,'Restart '+(game.lines.length+1))
  leave();mode=b.mode;game.lines.push(r);game.active=game.lines.length-1
  current=I.launch(r,b.person,b.seed,mode);active=true;save();render();request()
 }
 function replay(t,index=0,autoplay=true){
  if(!t.pilot?.entries.length)return
  leave();active=true;recording=t;mode=t.pilot.mode;frame=index;replayStep(!autoplay)
 }
 function replayStep(single){
  clearTimeout(timer)
  let a=recording.pilot.entries
  if(frame>=a.length){pause();return}
  let e=a[frame++]
  viewT=parallel(recording,e.end,'Replay');current=simulate(viewT);company=current.firms[e.company]?e.company:0
  running=!single&&frame<a.length;render()
  if(running)timer=setTimeout(()=>replayStep(false),delays[rate])
 }
 function branch(){
  let src=recording?viewT:lineNow()
  let t=parallel(src,src.ops.length,'Branch '+(game.lines.length+1))
  leave();game.lines.push(t);switchTo(game.lines.length-1)
 }
 function notesHTML(notes,indices){
  return indices.map(j=>notes[j]?`<p><span class="kicker">${tags[j]}</span>${esc(notes[j])}</p>`:'').join('')
 }
 function paint(){
  let root=el('flight'),t=getT(),b=t.pilot,live=active&&b
  el('game').classList.toggle('watch',!!live)
  if(!live){
   let resume=b&&!I.terminal(current,b)
   root.innerHTML=`<div class="launch">${control(resume?'resume':'start',icon('play',19)+(resume?'Resume autonomous journey':'Start autonomous journey'),'launchBtn')}${control('menu',icon('compass',20),'options','Autoplay options')}</div>`
   return
  }
  let e=lastEntry(),n=recording?frame:b.entries.length,halt=recording?'':I.terminal(current,b)
  let end=recording&&frame===b.entries.length
  let info=thinking?null:pending?I.explain(current,pending):e?.notes
  let title=thinking?'Reading the market':pending?.name||e?.name||'Reading the market'
  let state=recording?'Replay '+frame+'/'+b.entries.length:copilot?'Copilot':thinking?'Planning':running?'Live':'Paused'
  let text=thinking?'Evaluating next move…':pending?'Proposed move':e?'Review '+n:'Gathering signals'
  let summary=info?(pending?[1,4,5]:[6,7]):[]
  if(info&&detail==='Full')summary=pending?[0,1,2,4,5]:[6,7,0,1,2,4,5]
  let profit=last(current)?.net
  let move=running?'Pause':end?'Replay':copilot?(pending?'Apply':'Advise'):'Resume'
  let flag=error||halt
  let path=pending?.path||e?.path
  const cashShort=v=>compact(v)
  let flash=pending?(pending.action.days?cashShort(pending.action.cost)+' · '+pending.action.days+' days · '+pct(pending.action.risk)+' failure risk':pending.action.type==='policy'?'Immediate policy change':pending.action.id==='wait'?'Preserve cash this quarter':cashShort(Math.abs(pending.action.cost))+(pending.action.cost<0?' received':' paid'))+' · '+cashShort(pending.mid)+' projected median over '+pending.depth*3+' months':e?'Wealth '+(e.delta<0?'−':'+')+compact(Math.abs(e.delta))+' · '+(e.day-e.start)+' days':''
  let pane=`<div class="brainHead"><div><div class="kicker">${esc(state)} · ${date(current.day)}</div><h3>${I.styles[b.person]}</h3></div>${control('menu',icon('compass',21),'tool','Journey controls')}</div>
  <div class="brainInfo"><div class="mission">${esc(pending?.aim||e?.aim||I.aims[b.person])}</div>
  <div class="briefTitle">${icon('pulse',17)} ${esc(text)}</div>
  ${flag?'<p class="gold">'+esc(flag)+'</p>':''}
  <h3>${esc(title)}</h3>
  ${info?control('detail',esc(flash),'mobileRead','Read full decision'):''}
  ${info?notesHTML(info,summary):'<p>The planner is sampling possible paths from your actual cash, capacity and commitments.</p>'}
  ${pending?'<div class="meta">'+pending.root+' first moves sampled · '+pending.depth*3+' months ahead</div>':''}
  ${path&&detail==='Full'?'<p class="meta">Tested sequence · '+path.map(esc).join(' · ')+'</p>':''}
  ${info?control('detail','Read full reasoning','explain'):''}
  </div>
  <div class="intelFoot"><div class="indicators">Last month <b class="${profit<0?'bad':'mint'}">${profit==null?'—':compact(profit)}</b><span>${current.firms.length} firm${current.firms.length===1?'':'s'} · ${current.jobs.length} project${current.jobs.length===1?'':'s'}</span></div>
  <div class="flightKeys">
  ${flag?control('manual','Take control','primary'):control('toggle',icon(running?'pause':'play',16)+move,'primary')}
  ${copilot?control('manual',icon('compass',20),'tool','Take control'):control('next','<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M4 3v14l10-7zM15 3h2v14h-2z"/></svg>','tool','Advance one decision')}
  ${control('speed',speeds[rate],'soft','Change playback speed')}
  ${control('journal',icon('list',18),'tool','Intelligence journal')}
  </div></div>`
  let old=root.querySelector('.brainInfo'),offset=old?.scrollTop||0
  let same=old?.querySelector('h3')?.textContent===title&&old?.querySelector('.briefTitle')?.textContent.trim()===text
  root.innerHTML=pane
  if(same&&offset)root.querySelector('.brainInfo').scrollTop=offset
  if(pending){let node=names.indexOf(pending.action.group);el('nodes').children[node<0?8:node]?.classList.add('signal')}
  else el('nodes').querySelector('.signal')?.classList.remove('signal')
 }
 function menu(){
  focusEntry=null;pause()
  let t=getT(),b=t.pilot
  let choices=select('persona','Entrepreneur',[[6,'Adaptive entrepreneur'],[-1,'Random personality'],...I.styles.slice(0,6).map((v,i)=>[i,v])],6)
  sheet('Autoplay',`<div class="kicker">Observe intelligence in action</div>
  ${active?`<h3>${esc(t.name)} · ${I.styles[b.person]}</h3>
  <p class="meta">Market ${current.seed} · Search ${b.seed>>>0} · ${esc(mode)}</p>
  <div class="actions">${control('back','Back to journey','primary')+control('manual',recording?'Exit replay':'Take control')}</div>
  <div class="chips">${control('branch','Branch here')+control('restart','Restart')+control('setup','New journey')+control('stop','Stop')+(recording?'':(copilot?'':control('event','Next event'))+control('flip',copilot?'Switch to autonomous':'Switch to copilot'))+control('journal','Journal')+control('star','Save strategy')}</div>
  ${select('rate','Playback',speeds.map((v,i)=>[i,v]),rate)+select('level','Narration detail',[['Brief','Brief'],['Full','Full analysis']],detail)+select('frequency','Narration timing',[['Every review','Before and after moves'],['Outcomes only','Outcomes only']],pace)}
  ${recording?'':chooseBudget()}`:`<p>Start a separate simulation, or fork your current business. Copilot waits for approval before each move.</p>
  ${b?`<div class="card"><h4>${esc(t.name)} · ${I.styles[b.person]}</h4><div class="actions">${control('resume','Resume','primary')+control('assist','Copilot')}</div>${control('journal','Intelligence journal','soft wide')}</div>`:''}
  ${choices+chooseBudget()+select('economy','New journey conditions',[['varied','Random economic conditions'],['standard','Standard economy']],'varied')}
  <details><summary>Optional reproducible seeds</summary><p>Leave empty for random seeds. Branches retain the current market.</p><label>Market seed<input id="marketSeed" type="number" inputmode="numeric"></label><label>Search seed<input id="brainSeed" type="number" inputmode="numeric"></label></details>
  <div id="launchError" class="bad"></div>
  ${control('new','Start autonomous journey','primary wide')}
  <div class="actions">${control('here','Autoplay from here')+control('copilot','Copilot from here')}</div>`}
  <div class="actions">${control('battle','Battle of Strategies')+control('library','Strategy library')}</div>
  ${control('math','Intelligence & Mathematics','soft wide')}
  <p class="meta">Start a new journey for a fresh seed. Restart repeats the saved seeds. Live reviews advance up to 90 days. The next-event control plans a single move and stops early at a project outcome, lead change or shock. For a fresh start with the same settings, use Restart. New journey keeps this one and offers new seeds.</p>`)
 }

 function detailView(e){
  let r=pending
  if(!e&&!r)return
  let info=e?e.notes:I.explain(current,r)
  sheet('Decision record',`<div class="kicker">${e?date(e.start)+' · '+date(e.day):'Proposed · '+date(current.day)}</div><h3>${esc(e?.name||r.name)}</h3>
  <p>${esc(e?.aim||r.aim)}</p>
  ${notesHTML(info,[0,1,2,4,5,6,7])}
  <div class="card"><h4>Evaluated path</h4>
  <p>${(e?.path||r.path).map(esc).join(' · ')}</p>
  <p class="meta">${e?.roots??r.root} distinct openings sampled. Follow-ups are conditional on resources and project outcomes. Only the first move is committed.</p></div>
  ${control('journal','Journal','soft wide')+control('back','Return','soft wide')}`)
 }
 function journal(t=getT()){
  if(!t.pilot)return library()
  let b=t.pilot,list=b.entries
  focusEntry=t
  sheet('Intelligence journal',`<h3>${esc(t.name)} · ${I.styles[b.person]}</h3>
  <p class="meta">Search seed ${b.seed>>>0} · ${list.length} reviews</p>
  ${list.length?`<div class="actions">${control('replay','Replay','primary')+control('star','Save strategy')}</div>`:''}
  ${pending?control('detail','Read proposed move','soft wide'):''}
  ${list.map((e,j)=>`<div class="card"><div class="kicker">${date(e.day)} · ${compact(e.wealth)}</div><h3>${esc(e.name)}</h3>
  <p>${esc(e.notes[6])}</p><div class="chips">${control('entry:'+j,'Reasoning')+control('frame:'+j,'Watch here')}</div></div>`).reverse().join('')||'<p>Completed reviews will appear here.</p>'}`)
 }
 function star(t){
  if(!t?.pilot?.entries.length){sheet('Strategy library','<p>Complete one decision to save a strategy.</p>');return}
  let e=t.pilot.entries.at(-1),snapshot=parallel(t,e.end,'Saved '+(game.lines.length+1)+' · '+I.styles[t.pilot.person])
  snapshot.star=true;delete snapshot.trial
  game.lines.push(snapshot);save();discovery(snapshot)
 }
 function library(){
  let journals=game.lines.map((t,j)=>({t,j})).filter(x=>x.t.pilot?.entries.length).reverse()
  function list(saved){
   return journals.filter(x=>!!x.t.star===saved).map(({t,j})=>{
    let b=t.pilot,last=b.entries.at(-1)
    return control('archive:'+j,`<h4>${esc(t.name)}</h4>${row(I.styles[b.person],compact(last.wealth))}<div class="meta">${date(last.day)} · ${b.entries.length} decisions ${last.cash<0?' · Cash crisis':''}</div>`,'choice')
   }).join('')||'<p>No records yet.</p>'
  }
  sheet('Strategy library','<p>Save an interesting journey to freeze a copy and stress-test its decisions in other markets.</p><h3>Saved strategies</h3>'+list(true)+'<h3>All journeys</h3>'+list(false))
 }
 function discovery(t){
  focusEntry=t
  let b=t.pilot,list=b.entries,first=simulate(parallel(t,b.from,'Start')),last=list.at(-1)
  let peers=game.lines.filter(q=>q!==t&&q.pilot?.entries.length&&!q.star)
  let distinct=[...new Set(list.map(x=>x.key))].map(k=>({k,count:peers.filter(q=>q.pilot.entries.some(x=>x.key===k)).length})).sort((a,b)=>a.count-b.count)[0]
  let rare=list.find(e=>e.key===distinct.k),best=list.reduce((a,e)=>e.effect>a.effect?e:a),worst=list.reduce((a,e)=>e.effect<a.effect?e:a)
  sheet('Strategy profile',`<h3>${esc(t.name)}</h3><p>${I.styles[b.person]} · ${list.length} rolling decisions from ${cashLabel(first)} across ${last.day-first.day} days.</p>
  <div class="card"><h4>What stands out</h4><p>${esc(rare.name)}. ${peers.length?'This action type appears in '+distinct.count+' of '+peers.length+' other recorded journeys.':'Run more journeys to assess how unusual this is.'}</p>
  <p>The planner sampled ${list.reduce((n,e)=>n+(+e.roots||0),0)} first moves across these reviews. Demand started at ×${dec(first.p.demand)}, input costs at ×${dec(first.p.cost)}.</p>
  ${row('Net worth change',money(last.wealth-worth(first)))+row('Strongest vs waiting',money(best.effect))+row('Weakest vs waiting',money(worst.effect))}
  <p>Strongest interval · ${esc(best.name)}. Weakest · ${esc(worst.name)}. Delayed benefits can fall outside a review.</p></div>
  <div id="robust"><p>Replaying this sequence under 16 new shock paths…</p></div>
  ${control('replay','Replay this journey','primary wide')+control('read','Open journal','soft wide')+(!t.star?control('star','Save strategy','soft wide'):'')+control('library','Strategy library','soft wide')}`)
  checking?.terminate()
  let w=checking=new Worker('pilot-worker.js?v=3')
  w.onmessage=({data})=>{
   w.terminate()
   let node=el('robust'),q=data.test
   if(!node||checking!==w)return
   if(!q){node.textContent='Replay unavailable';return}
   node.innerHTML=`<h3>Robustness · fixed sequence</h3><p>Beat holding course in ${q.wins} of ${q.n} trials. Median advantage ${money(q.mid)}, P10 ${money(q.low)}. Cash ran out in ${q.bad}. ${q.skipped} infeasible moves skipped across runs.</p><p class="meta">Same starting settings, new shocks. Earlier changes to world settings are held fixed. This tests recorded actions without replanning.</p>`
  }
  w.postMessage({job:'test',t})
 }
 function cashLabel(s){return compact(s.cash)+' cash'}
 function rivals(){
  let f=firmNow(),pair=current.rivals?.[f.k]
  if(!pair)return '<p>Legacy economy. Autoplay from here creates a branch with active competitors.</p>'
  return `<details class="card"><summary>Market rivals · ${percentText(f.rival)} demand pressure</summary>
   ${pair.map((v,i)=>'<h3>Rival '+(i?'B':'A')+' · '+esc(v.cash<=0?'Distressed':v.move)+'</h3>'+row('Price vs base',pct(v.price))+row('Cash',money(v.cash))+row('Technology / efficiency',v.tech+' / '+v.ops)+row('Daily contribution',money(v.daily))+row('Chance of lower quote',pct(v.prob))).join('')}
   <p class="meta">Monthly quote model · maximum unilateral regret ${Number(pair[0].gap).toFixed(3)} in normalized payoffs.</p></details>`
 }
 const percentText=x=>dec(x*100)+'%'
 function battle(){
  sheet('Battle of Strategies',`<p>Compare independent entrepreneurs from your current position. They face matching shocks in separate economies, each with its own rival firms.</p>
  <div class="card">${row('Starting wealth',compact(worth(current)))+row('Starting cash',compact(current.cash))}</div>
  <div class="contest">${I.styles.map((v,i)=>`<label><input type="checkbox" name="contestant" value="${i}" ${[0,3,6].includes(i)?'checked':''}> ${v}</label>`).join('')}</div>
  <div class="actions">${select('years','Duration',[1,3,5,10,20].map(x=>[x,x+' year'+(x===1?'':'s')]),3)+select('worlds','Matched markets',[1,3,5,10].map(x=>[x,x+' per style']),3)}</div>
  ${field('trialSeed','Experiment seed',freshSeed(),0,4294967295,1)}
  <p class="meta">Quick planner. Long battles can take several minutes. Each finished run is saved as its own timeline, including failures.</p>
  <div id="matchError" class="bad"></div>
  ${current.cash<0?'<p>Resolve the cash crisis first.</p>':control('runMatch','Start battle','primary wide')}
  ${match?control('results','Current results','soft wide'):''}
  ${control('library','All saved journeys','soft wide')}`)
 }
 function startMatch(){
  let people=[...document.querySelectorAll('input[name=contestant]:checked')].map(x=>Number(x.value))
  if(people.length<2||!el('trialSeed').checkValidity()){el('matchError').textContent='Pick at least two entrepreneurs and a valid seed.';return}
  let seed=num('trialSeed'),years=num('years'),count=num('worlds')
  let t=recording?viewT:lineNow(),base={name:'Opening',init:t.init,goals:t.goals,ops:t.ops,world:t.world}
  cancelBattle()
  match={people,years,count,seed,results:[],start:worth(current),done:false}
  sheet('Battle of Strategies','<div id="arena"></div>')
  let w=matchWorker=new Worker('pilot-worker.js?v=3')
  arena()
  w.onerror=()=>{match.error='Worker failed. Completed journeys remain available.';cancelBattle();arena()}
  w.onmessage=({data:d})=>{
   if(w!==matchWorker)return
   if(d.done||d.error){match.done=!!d.done;match.error=d.error;cancelBattle();arena();return}
   let t=d.trial.t
   t.trial={seed,years,person:d.person,k:d.k}
   t.name+=' · '+(game.lines.length+1)
   game.lines.push(t)
   match.results.push({...d.trial,person:d.person,k:d.k});save();arena()
  }
  w.postMessage({job:'battle',t:base,people,seed,years,count})
 }
 function cancelBattle(){if(matchWorker)matchWorker.terminate();matchWorker=null}
 const inks=['#73e5ff','#ffa764','#b897ff','#66edc9','#ff95ab','#ffee89','#a6c5ff']
 function growth(groups){
  let series=groups.map(q=>[match.start,...Array.from({length:match.years*4},(_,i)=>I.mean(q.runs.map(r=>r.t.pilot.entries[i]?.wealth??r.end.wealth)))])
  let low=Math.min(...series.flat()),hi=Math.max(...series.flat())
  return `<div class="card"><h4>Mean net worth</h4>${row(compact(hi),'High')}<svg width="100%" viewBox="0 0 360 130" role="img" aria-label="Quarterly mean wealth by personality"><path stroke="#ffffff18" d="M4 6H356M4 64H356M4 123H356"/>${series.map((a,i)=>'<polyline fill="none" stroke="'+inks[groups[i].p]+'" stroke-width="2.5" points="'+a.map((v,k)=>[4+352*k/(a.length-1),122-114*(v-low)/Math.max(1,hi-low)].join(',')).join(' ')+'"/>').join('')}</svg>${row(compact(low)+' low',match.years+' years')}</div>`
 }
 function arena(){
  if(!el('arena'))return
  let {people,years,count,results:r}=match
  let n=Math.min(...people.map(p=>r.filter(v=>v.person===p).length))
  let groups=people.map(p=>{
   let runs=r.filter(v=>v.person===p).slice(0,n),values=runs.map(x=>x.end.wealth)
   return {p,runs,values,mid:I.quant(values,.5)}
  })
  let base=groups[0]
  groups.sort((a,b)=>b.mid-a.mid)
  el('arena').innerHTML=`<div class="kicker">${match.done?'Complete':matchWorker?'Simulating':'Interrupted'} · ${r.length} / ${people.length*count} runs</div>${bar(r.length/(people.length*count))}
  <p class="meta">${years} years · Seed ${match.seed}. ${esc(match.error||'')} Rankings use ${n} completed sets. Unfinished paths stay at their final wealth. Survival requires reaching the horizon.</p>
  ${matchWorker?control('cancel','Stop battle','soft wide'):control('battle','New experiment','soft wide')}
  ${n?growth(groups)+groups.map((g,i)=>{
   let avg=k=>I.mean(g.runs.map(r=>r.end[k])),diff=g.values.map((x,j)=>x-base.values[j]),delta=I.mean(diff)
   let se=n<2?'—':compact(Math.sqrt(diff.reduce((z,d)=>z+(d-delta)**2,0)/(n*(n-1))))
   return `<div class="card"><div class="row"><strong style="color:${inks[g.p]}">${i+1}. ${I.styles[g.p]}</strong><b>${compact(g.mid)}</b></div>
   ${row('P10 / P90',compact(I.quant(g.values,.1))+' / '+compact(I.quant(g.values,.9)))+row('Survived',pct(I.mean(g.runs.map(x=>x.survival))))}
   <details><summary>Compare results & replay</summary>
   ${row('Mean profit',compact(avg('profit')))+row('Cash',compact(avg('cash')))+row('Debt',compact(avg('debt')))+row('Mean max drawdown',pct(avg('draw')))+row('Autonomy',pct(avg('autonomy')))+row('Wellbeing',dec(avg('health')))+row('Living costs covered',pct(avg('freedom')))+row('Tech + IP levels',dec(avg('tech')))+row('Industries / foreign markets',dec(avg('sectors'))+' / '+dec(avg('reach')))}
   ${g!==base?row('Mean paired gap vs '+I.styles[base.p],compact(delta))+row('Standard error',se):''}
   ${g.runs.map(q=>control('watch:'+r.indexOf(q),'Replay '+(q.k+1)+' · '+compact(q.end.wealth)+(q.survival?'':' · stopped'),'soft wide')).join('')}</details></div>`
  }).join('')+'<p class="meta">Ranked by median final net worth. Other metrics are means. Small samples give uncertain rankings.</p>':''}`
 }

 function guide(){
  return `<p class="mint">V2 · Local strategic planning</p>
  <p>Every review tests feasible first moves and possible follow-ups. The entrepreneur commits one decision, advances up to a quarter, then starts again from the observed world.</p>
  <details><summary>How intelligence works</summary><p>Gumbel sampling draws different openings from a preference-weighted list. Sequential Monte Carlo grows and resamples promising sequences. Fresh, matching shocks test the finalists. The score combines a long plan (58%) with a separate, duration-scaled test of just the first action (42%). Style preferences, downside and crisis penalties affect rankings but never add money.</p>
  <p>Quick tests 3 fresh paths over 15 months. Balanced uses 8 over 2 years. Research uses 32 over 3 years. Percentiles are empirical and very coarse for small samples. The original strategy lab remains available for larger distribution tests.</p>
  <p>After each move, a second path waits under the same shocks. Its wealth difference adjusts the sampling priority of similar future decisions. It cannot establish a real-world causal effect.</p></details>
  <details><summary>Competition and limits</summary><p>Two businesses in each active sector invest and compete. A small two-player pricing game uses the 2026 Cogentic kite inequalities and best-response mixing. This bounds local regret on normalized price payoffs. The whole economy has no equilibrium guarantee.</p>
  <p>Daily domestic orders are capped at 1.85 times sector demand times the market and demand multipliers, shared in founding order. Each foreign market adds capacity for another 0.8 times this base. The network shows potential orders before sibling allocation. Older saves keep their original pressure model until branched into V2. Tap the central enterprise to inspect both rivals.</p></details>
  <details><summary>Controlled comparison</summary><p>After two game years in 12 matched worlds, the standard Balanced planner ended at RM 437,379 median net worth versus RM 413,700 for the original lab. Both had one cash crisis. The larger benchmark budget reached RM 475,995 but had two crises. The original achieved higher average autonomy. These small samples do not establish superiority.</p></details>
  <p><a href="https://github.com/aqmalsalleh/reality-the-business-game/blob/main/INTELLIGENCE.md" target="_blank" rel="noopener">Research, equations and benchmark data</a></p>
  <h3>Original game and Strategy lab</h3>`
 }
 function inspectMenu(){
  if(active&&el('budget')){mode=el('budget').value;if(!recording){lineNow().pilot.mode=mode;save()}}
 }
 document.addEventListener('change',e=>{
  if(e.target.id==='rate')rate=num('rate')
  if(e.target.id==='level')detail=el('level').value
  if(e.target.id==='frequency')pace=el('frequency').value
  if(e.target.id==='budget'&&active){inspectMenu();pending=null}
  if(active)paint()
 })
 document.addEventListener('click',ev=>{
  let button=ev.target.closest('[data-f]'),normal=ev.target.closest('[data-a]')
  if(!current)return
  if(!button){
   if(normal&&active&&!el('panel').open){
    if(recording&&normal.dataset.a!=='flight'&&normal.dataset.a!=='battle'){
     ev.stopImmediatePropagation();pause();menu();return
    }
    pause()
   }
   return
  }
  ev.preventDefault();ev.stopImmediatePropagation()
  let [act,numStr]=button.dataset.f.split(':'),j=Number(numStr)
  const saved=focusEntry?.pilot&&el('panel').open?focusEntry:getT()
  let handlers={
   start:()=>start('new'),resume:()=>start('resume'),assist:()=>start('assist'),
   new:()=>start('new',true),here:()=>start('here',true),copilot:()=>start('copilot',true),
   back:()=>{closePanel();paint()},toggle,menu,
   next:()=>{pause();request(true)},event:()=>{closePanel();pause();request(true,true)},
   speed:()=>{rate=(rate+1)%4;paint();if(running&&!thinking){clearTimeout(timer);timer=setTimeout(()=>request(),delays[rate])}},
   manual:leave,setup:()=>{leave();menu()},branch,restart:again,stop:()=>{leave();toast('Journey stopped and saved')},
   flip:()=>{copilot=!copilot;closePanel();paint();if(!copilot||!pending)request()},
   journal:()=>journal(),read:()=>journal(saved),detail:()=>detailView(pending?null:lastEntry()),
   entry:()=>detailView(saved.pilot.entries[j]),star:()=>star(saved),library,archive:()=>discovery(game.lines[j]),
   replay:()=>replay(saved),frame:()=>replay(saved,j,false),
   math:()=>sheet('Intelligence & Mathematics',guide()+windowGuide()),
   battle,runMatch:startMatch,cancel:()=>{cancelBattle();arena()},watch:()=>{cancelBattle();replay(match.results[j].t)},
   results:()=>{sheet('Battle of Strategies','<div id="arena"></div>');arena()}
  }
  handlers[act]?.()
 },true)
 function windowGuide(){return baseGuide()}
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){pause();cancelBattle();checking?.terminate();arena();if(worker){worker.terminate();worker=null;if(el('result'))el('result').innerHTML='<p>Analysis paused. Reopen the lab to run again.</p>'}}
 })
 el('panel').addEventListener('close',()=>{if(!el('panel').open){checking?.terminate();cancelBattle();if(active)paint()}})
 return {menu,battle,paint,pause,off,rivals,guide,viewName:()=>recording?.name||lineNow().name}
})()
function baseGuide(){return guide}
