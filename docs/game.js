'use strict'
let game,current,company=0,tab='All',worker,results,playing,speed=0,toastTimer,storage='Saving',db,selected,which=0
const lineNow=()=>game.lines[game.active],firmNow=()=>current.firms[company]
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const fmt=n=>Math.round(n).toLocaleString('en-US'),money=n=>(n<-.49?'−':'')+'RM '+fmt(Math.abs(n))
const compact=n=>Math.abs(n)<1e6?money(n):'RM '+Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:2}).format(n)
const pct=n=>Math.round(n*100)+'%',dec=n=>Math.round(n*10)/10
const date=d=>String(1+d%30).padStart(2,'0')+' '+('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[Math.floor(d/30)%12])+' '+(2027+Math.floor(d/360))
const btn=(a,label,cls='soft',extra='')=>`<button class="${cls}" data-a="${a}" ${extra}>${label}</button>`
const tool=(a,k,name)=>btn(a,icon(k,19),'tool','aria-label="'+name+'" title="'+name+'"')
const row=(l,v,c='')=>`<div class="row"><span>${l}</span><b class="${c}">${v}</b></div>`
const bar=n=>`<div class="bar"><div style="width:${100*clamp(n)}%"></div></div>`
const field=(id,label,value,l=0,h=1e12,step='any')=>`<label>${label}<input required inputmode="decimal" type="number" min="${l}" max="${h}" step="${step}" id="${id}" value="${value}"></label>`
const named=(id,label,value)=>`<label>${label}<input id="${id}" required maxlength="30" value="${esc(value)}"></label>`
const num=id=>Number(el(id).value)
function toast(t){el('toast').textContent=t;el('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el('toast').classList.remove('show'),3100)}
// Async save adapter. One versioned journal contains the entire multiverse.
const adapter={
 open(){return new Promise((yes,no)=>{
  let r=indexedDB.open('reality-v1',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('world')
  r.onerror=no;r.onsuccess=()=>{db=r.result;yes()}
 })},
 async read(){await this.open();return new Promise((yes,no)=>{let r=db.transaction('world').objectStore('world').get('save');r.onsuccess=()=>yes(r.result);r.onerror=no})},
 async write(value){return new Promise((yes,no)=>{let t=db.transaction('world','readwrite');t.oncomplete=yes;t.onabort=no;t.objectStore('world').put(value,'save')})}
}
function displaySave(){
 if(el('save'))el('save').innerHTML=icon('save',21)+'<span>'+storage+'</span>'
}
let sequence=0
async function save(){
 let check=++sequence;game.updated=Date.now()
 try{await adapter.write(game);if(check===sequence)storage='Saved'}
 catch{try{localStorage.setItem('reality-v1',JSON.stringify(game));storage='Saved'}catch{storage='Unsaved';stop();Flight.pause();Story.pause();toast('Storage unavailable. Export your game.')}}
 displaySave()
}
function commit(o){
 if(current.life){
  if(!Life.left(current)){toast('Return to the story to extend this chapter.');return false}
  if(o.type==='time')o.n=Math.min(o.n,Life.left(current))
 }
 Flight.off()
 if(o.type==='time'&&current.cash<0)return false
 let before=current.day
 if(!perform(current,o,lineNow().goals))return false
 if(o.type==='time')o.n=current.day-before
 lineNow().ops.push(o);results=null;save();render();return true
}
function stop(){clearInterval(playing);playing=null;if(el('run'))el('run').innerHTML=icon('play')}
function step(n,auto=false){
 if(current.cash<0){stop();decisions('Capital');return}
 let before=current.offer,j=current.jobs.length,m=current.best.filter(x=>x!=null).length
 commit({type:'time',n})
 if(current.cash<0){stop();sheet('Cash crisis',`<p>Trading has stopped with a shortfall of ${money(-current.cash)}. Sell property, draw available credit or restructure. Interest resumes once you restart.</p>${btn('cat:Capital','Review funding','primary wide')+btn('timelines','Rewind on a new branch','soft wide')}`);return}
 let msg=current.best.filter(x=>x!=null).length>m?'Milestone reached · View milestones':j>current.jobs.length?current.events.find(v=>/completed|failed/.test(v[1]))?.[1]:!before&&current.offer?'New opportunity · '+offerNames[current.offer.k]:null
 if(msg){if(auto){stop();render()}toast(msg)}
}
function play(){
 if(playing){stop();render();return}
 if(current.cash<0)return decisions('Capital')
 playing=setInterval(()=>step([1,7,30][speed],true),[550,460,380][speed]);render()
}
const navs=[['flight','Opportunities','Autoplay'],['battle','cup','Battle'],['lab','lab','Strategy lab'],['timelines','branch','Timelines'],['goals','cup','Milestones']]
function render(){
 if(Story.visible())return
 let s=current,f=firmNow(),ec=economics(s,f,company),a=autonomy(s)
 el('nav').innerHTML=navs.map(([k,i,l])=>btn(k,icon(i)+(small()&&k==='lab'?'Strategy':l),k==='flight'?'on':'')).join('')
 let chip=btn('timelines',icon('branch',17)+'<span>'+esc(Flight.viewName())+'</span>'+icon('down',15),'chip')
 el('tools').innerHTML=(small()?chip:'')+btn('settings','','','id="save" aria-label="Save and export"')+btn('settings',icon('settings',21),'','aria-label="Settings"')
 displaySave()
 let stat=(k,l,v,a='ledger')=>btn(a,'<span>'+icon(k,17)+l+'</span><b>'+v+'</b>','stat')
 el('status').innerHTML='<div id="stats">'+stat('chart','Net worth',compact(worth(s)))+stat('wallet','Cash',compact(s.cash))+stat('clock','Autonomy',pct(a),'policy')+'</div>'+(!small()?chip:'')
 let values=[compact(s.cash),f.n+f.mgr+' people',dec(ec.capacity)+'/day',s.offer?'1 available':'Scanning',dec(ec.demand)+'/day',Math.round(f.rep)+'/100','Level '+f.tech,Math.round(s.skill)+'/100']
 el('nodes').innerHTML=names.map((k,i)=>{
  let j=s.jobs.filter(x=>x.i===company&&x.group===k).length
  return btn('cat:'+k,icon(k,32)+'<span>'+k+'<small>'+values[i]+'</small></span>'+(j?'<em>'+j+'</em>':''),'node')
 }).join('')+btn('company',`<svg viewBox="0 0 52 52"><path fill="#f0fffb" d="M26 1 2 47h10l14-28 14 28h10z"/><path fill="#9affeb" d="m26 27-10 20h20z"/></svg><span>${esc(f.name.length>14?f.name.slice(0,12)+'…':f.name)}<small>${sectors[f.k][0]} · Malaysia</small></span>`,'node center')
 let line=s.cash<0?'Trading paused · Resolve your cash crisis':s.events[0]?.[1]||'Select a node to explore your business'
 el('feed').innerHTML=btn(s.cash<0?'cat:Capital':s.events.length?'journal':'help',icon('pulse')+'<span>'+esc(line)+'</span>','news')+'<div class="group">'+(!small()?tool('less','minus','Zoom out')+tool('more','plus','Zoom in'):'')+tool('map','target','Recenter network')+tool('journal','list','Activity log')+'</div>'
 el('dock').innerHTML=`<div class="date">${icon('calendar',23)}<div>${date(s.day)}<small>${s.cash<0?'Suspended':playing?'Running':'Paused'} · Day ${fmt(s.day+1)}</small></div></div><div class="controls"><div class="steps">${btn('step:1','+1 day','')+btn('step:30','+1 month','')+btn('step:360','+1 year','')}</div>${btn('play',icon(playing?'pause':'play'),'run','id="run" aria-label="'+(playing?'Pause':'Play')+'"')+btn('speed',[1,7,30][speed]+'×','','id="speed" aria-label="Change speed"')}</div>${btn('decisions',icon('plus')+'Make decision','primary')}`
 Flight.paint();layout()
}
function sheet(title,html){
 Flight.pause()
 if(playing){stop();render()}
 if(worker){worker.terminate();worker=null}
 let p=el('panel')
 el('sheet').innerHTML=`<div class="head"><h2 id="heading">${title}</h2>${tool('close','close','Close')}</div>${html}`
 p.setAttribute('aria-labelledby','heading')
 if(!p.open)p.showModal()
 p.scrollTop=0
}
function closePanel(){el('panel').close();if(worker){worker.terminate();worker=null}}
const companySelect=()=>`<label>Active enterprise<select id="enterprise">${current.firms.map((f,j)=>`<option value="${j}" ${j===company?'selected':''}>${esc(f.name)} · ${sectors[f.k][0]}</option>`).join('')}</select></label>`
function companyView(){
 let s=current,f=firmNow(),v=economics(s,f,company)
 sheet('Enterprises',companySelect()+Flight.rivals()+`<div class="card"><h4>${esc(f.name)}</h4>
 <p>Malaysia${f.countries.length?' · '+f.countries.join(' · '):''}</p>
 ${row('Daily demand / capacity',dec(v.demand)+' / '+dec(v.capacity))+
 row('Sales price / input cost',money(v.price)+' / '+money(v.cost))+
 row('Sales after fees per unit',money(v.price*(1-v.channel)))+
 row('Fixed costs per day',money(v.fixed))+row('Direct orders',pct(f.web))+
 row('Inventory',f.stock+' units · '+money(f.value))+row('Produced / sold',fmt(f.made)+' / '+fmt(f.sold))+
 row('Lost orders',fmt(f.requests-f.sold))+row('Total sales',money(f.sales))+
 row('Operating contribution',money(f.profit))+row('Brand following',fmt(f.fans))+row('Competition drag',pct(f.rival))+
 row('Autonomy',pct(independent(f)))}</div>
 ${btn('policy','Adjust price, stock and hours','primary wide')+btn('cat:Ventures','Launch an enterprise','soft wide')+btn('cat:Acquisitions','Acquire a company','soft wide')+btn('ledger','View consolidated accounts','soft wide')}`)
}
function policy(o={}){
 let s=current,f=firmNow()
 sheet('Operating policy',`<h4>${esc(f.name)}</h4><p>Higher prices reduce demand. Extra inventory absorbs order spikes but ties up cash. Your available hours are shared by all companies.</p>
 ${row('Base price',money(sectors[f.k][1]))+row('Founder hours needed',dec(burden(s)+focus(s))+' h/day')+row('Project commitments',focus(s)+' h/day')+row('Wellbeing',Math.round(s.health)+'/100')}
 <form id="policyForm">${field('price','Price as % of base · 60–200',Math.round(100*(o.price??f.price)),60,200)+field('stock','Buffer stock in days · 0–8',f.goal,0,8)+field('hours','Founder hours per day',s.effort,Math.max(3,focus(s)),12)}
 <div id="estimate" class="card"></div><button class="wide primary">Apply policy</button></form>`)
 estimate()
}
function estimate(){
 let f={...firmNow(),price:clamp(num('price')/100,.6,2)},s={...current,effort:num('hours')},v=economics(s,f,company)
 let n=Math.min(v.capacity,v.demand)
 el('estimate').innerHTML=row('Expected orders / day',dec(v.demand))+row('Capacity / day',dec(v.capacity))+row('Indicative daily contribution',money((v.price*(1-v.channel)-v.cost)*n-v.fixed))+'<p>Before stock shortages, random shocks and group costs.</p>'
}
function graph(s,r){
 let data=[s,r].filter(Boolean).map(q=>[...q.history.map(x=>[x.day,x.worth]),[q.day,worth(q)]])
 if(data[0].length<2)return ''
 let pairs=data.flat(),low=Math.min(...pairs.map(x=>x[1])),high=Math.max(...pairs.map(x=>x[1]))
 let first=Math.min(...pairs.map(x=>x[0])),end=Math.max(...pairs.map(x=>x[0]))
 let lines=data.map((a,i)=>'<polyline fill="none" stroke="'+(i?'#b395ff':'#65f4d6')+'" stroke-linejoin="round" stroke-width="2.5" points="'+a.map(([x,y])=>[4+352*(x-first)/Math.max(1,end-first),93-84*(y-low)/Math.max(1,high-low)].join(',')).join(' ')+'"/>').join('')
 return '<div class="card"><h4>Net worth over time</h4>'+row(compact(low)+' low',compact(high)+' high')+'<svg viewBox="0 0 360 105" width="100%" role="img" aria-label="Monthly net worth"><path stroke="#ffffff20" d="M4 10H356M4 52H356M4 94H356"/>'+lines+'</svg>'+row(date(first),date(end))+(r?'<div class="meta"><span class="mint">Active</span> · <span style="color:#b395ff">Comparison</span></div>':'')+'</div>'
}
function ledger(){
 let s=current,l=last(s)
 sheet('Accounts',graph(s)+(worth(s)<0?'<p class="bad">Negative equity. Liabilities exceed book assets. Trading continues while cash remains available.</p>':'')+`<div class="card">${row('Consolidated net worth',money(worth(s)),'mint')+row('Cash',money(s.cash))+row('Rental property',money(s.assets))+(s.life?row('Land, buildings, car and construction',money(Life.book(s.life))):'')+row('Equipment incl. work in progress',money(s.plant))+row('Inventory at cost',money(inventory(s)))+row('Debt outstanding',money(s.debt))+row('Credit available',money(credit(s)))}</div>
 <h3>Since inception</h3>${row('Revenue',money(s.revenue))+row('Cost of sales',money(-s.unitCosts))+row('Channel fees',money(-s.fees))+row('Operations & storage',money(-s.fixed))+row('Projects & realised losses',money(-s.spend))+row('Rent earned',money(s.rent))+row('Interest',money(-s.interest))+row('Depreciation',money(-s.wear))+row('Net profit',money(s.earnings),'mint')+(s.life?row('Employment income',money(s.life.earned)):'')+row('Owner withdrawals',money(-s.draws))+row('Change in cash',money(s.cash-lineNow().init.cash))}
 ${btn('cat:Capital','Manage capital','primary wide')}
 <h3>Monthly results</h3>${l?s.history.slice(-12).reverse().map((x,i)=>row(date(x.day-1),money(x.net),x.net<0?'bad':'mint')).join(''):'<p>Advance 30 days to close your first month.</p>'}
 ${btn('company','Enterprise details','soft wide')}`)
}
function context(k){
 let s=current,f=firmNow(),e=economics(s,f,company)
 switch(k){
 case 'Capital':return row('Cash / debt',compact(s.cash)+' / '+compact(s.debt))+row('Property income per month',money(passive(s)))+btn('ledger','Open accounts','soft wide')
 case 'Team':return row('Employees / managers',f.n+' / '+f.mgr)+row('Workstations',f.lines)+row('Independence',pct(independent(f)))
 case 'Production':return row('Daily capacity',dec(e.capacity))+row('Expected orders',dec(e.demand))+row('Inventory',f.stock+' units')+row('Process level',f.ops)
 case 'Reputation':return row('Trust',Math.round(f.rep)+'/100')+row('Product lines',f.products)+row('Lost orders',fmt(f.requests-f.sold))
 case 'Customers':return row('Direct channel',pct(f.web))+row('Average fee',dec(100*e.channel)+'%')+row('Potential orders per day',dec(e.demand))
 case 'Knowledge':return row('Knowledge',dec(s.skill)+'/100')+row('Wellbeing',dec(s.health)+'/100')
 case 'Technology':return row('Automation level',f.tech)+row('Proprietary advances',f.ip)+row('Unit cost',money(e.cost))
 case 'Opportunities':return s.offer?row('Expires',date(s.offer.end)):'<p>New leads may appear every month. Knowledge improves your discovery rate.</p>'
 case 'Expansion':return row('Foreign markets',f.countries.length)
 }
 return ''
}
function decisions(k='All'){
 tab=k
 if(k==='Opportunities'&&current.offer){company=current.offer.i;render()}
 let s=current,all=choices(s,company),groups=['All',...names,'Expansion','Ventures','Acquisitions']
 let pick=all.map((a,j)=>a.group===k||k==='All'?btn('review:'+j,`<div class="row"><h4>${a.label}</h4><b class="${a.cost<=0?'mint':''}">${a.cost<0?'+':''}${money(Math.abs(a.cost))}</b></div><p>${a.desc}</p><div class="meta ${a.locked?'gold':''}">${a.locked|| (a.days?a.days+' days · '+a.load+' h/day · '+pct(a.risk)+' failure risk':'Immediate')}</div>`,'choice'):'').join('')
 sheet(k==='All'?'Make a decision':k,`<div class="row"><strong>${esc(firmNow().name)}</strong>${btn('company','Enterprises','soft')}</div>
 ${row('Cash · Available time',compact(s.cash)+' · '+dec(s.effort-focus(s))+' h/day')}
 <div class="chips">${groups.map(g=>btn('cat:'+g,g,g===k?'active':'')).join('')}</div>
 ${context(k)}
 ${k==='All'?btn('policy','Set prices, inventory and work hours','soft wide'):''}
 ${pick}${btn('decisions','All decisions','soft wide')}`)
}
function review(a){
 if(a.type==='policy')return policy(a)
 selected=a
 let f=current.firms[a.i],s=current,launch=['buy','launch'].includes(a.id)
 sheet(a.label,`<p>${esc(f.name)} · ${a.group}</p><h3>${a.desc}</h3>
 <div class="card">${row(a.cost<0?'Cash received':'Upfront cost',money(Math.abs(a.cost)))+row('Cash remaining',money(s.cash-a.cost),'mint')+
 row('Completion',a.days?date(s.day+a.days):'Immediate')+row('Founder time',a.load+' h/day')+row('Project failure risk',pct(a.risk))}</div>
 ${a.days?'<p>Committed hours reduce day-to-day supervision. If the project fails, expenses are lost and new equipment recovers 60% of its cost.</p>':''}
 ${launch?named('newCompany','Enterprise name',sectors[a.arg][0]+' '+(s.firms.length+1))+row('Daily wage per employee',money(sectors[a.arg][5]))+row('Base unit price',money(sectors[a.arg][1])):''}
 ${a.locked?'<p class="gold">'+a.locked+'</p>':btn('confirm',a.days?'Start project':'Confirm decision','primary wide')}
 ${btn('cat:'+a.group,'Back to '+a.group.toLowerCase(),'soft wide')}`)
}
function confirmChoice(){
 let a=selected,o={id:a.id,i:a.i,arg:a.arg,label:a.label}
 if(el('newCompany'))o.name=el('newCompany').value.trim()||sectors[a.arg][0]+' '+(current.firms.length+1)
 if(commit(o)){closePanel();toast(a.label+(a.days?' · '+a.days+' days':' · Confirmed'))}
}
function journal(){
 let s=current
 sheet('Activity log',`<h3>Projects in progress</h3>${s.jobs.map(j=>`<div class="card"><h4>${j.label}</h4>${row(esc(s.firms[j.i].name),j.end-s.day+' days left')+bar(1-(j.end-s.day)/j.days)+row('Commitment',j.load+' h/day')}</div>`).join('')||'<p>No active projects.</p>'}
 ${btn('decisions','Make a decision','primary wide')}
 <h3>Latest events</h3>${s.events.map(([d,msg])=>row(date(d),esc(msg))).join('')||'<p>Your story begins in Malaysia.</p>'}${btn('timelines','View decisions and rewind','soft wide')}`)
}
const cacheViews=new WeakMap()
function timelineView(v){
 let r=cacheViews.get(v)
 if(!r||r.n!==v.ops.length){let s=simulate(v);r={n:v.ops.length,s};cacheViews.set(v,r)}
 return r.s
}
function timelines(){
 let t=lineNow(),s=current,d=0,marks=[{j:0,d:0,name:'Starting point'}]
 t.ops.forEach((o,j)=>{if(o.type==='time')d+=o.n;else marks.push({j,d,name:'Before '+(o.label||'decision')})})
 let list=game.lines.map((v,j)=>{
  let r=j===game.active?s:timelineView(v)
  return `<div class="card ${v===t?'selected':''}"><h4>${esc(v.name)}${v===t?' · Active':''}</h4>${row(date(r.day),compact(worth(r)))+row('Cash / autonomy',compact(r.cash)+' / '+pct(autonomy(r)))}
  ${v===t?'':`<div class="actions">${btn('switch:'+j,v.star||v.trial?'Play copy':'Switch')+btn('compare:'+j,'Compare')}</div>`}</div>`
 }).join('')
 sheet('Parallel realities',`<p>Branch from today or rewind to just before a decision. The original timeline stays intact. Identical seeds share daily market shocks.</p>
 <form id="branchForm">${named('branchName','New timeline name','Reality '+(game.lines.length+1))}
 <label>Branch point<select id="point"><option value="${t.ops.length}">Now · ${date(s.day)}</option>${marks.reverse().map(m=>`<option value="${m.j}">${date(m.d)} · ${esc(m.name)}</option>`).join('')}</select></label>
 <button class="primary wide">${icon('branch')}Create branch</button></form><h3>Saved realities</h3>${list}
 ${btn('impact','Measure decision impact','soft wide')+btn('new','Start a different world','soft wide')}`)
}
function switchTo(j){
 Flight.off()
 let ref=game.lines[j]
 if(ref.star||ref.trial){
  let tmp=parallel(ref,ref.ops.length,'Branch '+(game.lines.length+1))
  delete tmp.trial;game.lines.push(tmp);j=game.lines.length-1
 }
 game.active=j;current=simulate(lineNow());company=0;results=null;save();closePanel();render();resetMap();toast('Active timeline · '+lineNow().name)
}
function compare(j){
 let b=game.lines[j],s=current,r=simulate(b),t=lineNow(),same=s.seed===r.seed
 let diff=worth(s)-worth(r)
 let v=(text,fn)=>row(text,fn(s)+' / '+fn(r))
 let day=Math.max(s.day,r.day)
 let aa=run(copy(s),day-s.day),bb=run(copy(r),day-r.day)
 let common=0
 while(common<Math.min(t.ops.length,b.ops.length)&&JSON.stringify(t.ops[common])===JSON.stringify(b.ops[common]))common++
 function path(v){return v.ops.slice(common).filter(o=>o.type!=='time').map(o=>esc(o.label)).join(' · ')||'No further decisions'}
 sheet('Compare realities',graph(s,r)+`<h3>${esc(t.name)} / ${esc(b.name)}</h3><p>${same?'Matching current shock seed':'Different market seeds'} · ${date(s.day)} / ${date(r.day)}</p>
 ${v('Net worth',q=>compact(worth(q)))+v('Cash',q=>compact(q.cash))+v('Earnings',q=>compact(q.earnings))+v('Companies',q=>q.firms.length)+v('Autonomy',q=>pct(autonomy(q)))+v('Wellbeing',q=>dec(q.health))+v('Knowledge',q=>dec(q.skill))}
 <div class="card"><h4>Same-day gap</h4><p>${aa.day===bb.day?esc(t.name)+' at '+date(day)+' is '+money(Math.abs(worth(aa)-worth(bb)))+(worth(aa)>=worth(bb)?' ahead':' behind')+'. The shorter path runs forward without new decisions.':'A cash crisis prevented an equal-date comparison.'}</p></div>
 <h3>After the paths split</h3><p><strong>${esc(t.name)}</strong> · ${path(t)}</p><p><strong>${esc(b.name)}</strong> · ${path(b)}</p>
 ${btn('impact','Measure active decisions','primary wide')+btn('timelines','All timelines','soft wide')}`)
}
function impact(){
 let t=lineNow(),all=t.ops.map((o,j)=>({...o,j})).filter(o=>!['time','origin','extend'].includes(o.type)).slice(-24)
 let data=all.map(o=>{let s=simulate(t,o.j);return {name:o.label,delta:worth(current)-worth(s),bad:s.day!==current.day}}).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta))
 sheet('Decision impact',`<p>Each replay omits one of your last 24 decisions. Values show how much more net worth you have with it. Later actions that become infeasible are skipped. Effects overlap and cannot be added.</p>
 ${data.map(x=>row(esc(x.name),x.bad?'Different end date':(x.delta>=0?'+':'')+money(x.delta),x.bad?'gold':x.delta>=0?'mint':'bad')).join('')||'<p>Make a decision and advance time to see its impact.</p>'}${btn('timelines','All timelines','soft wide')}`)
}
function goals(edit=false){
 let t=lineNow(),v=indicators(current)
 sheet(edit?'Edit milestones':'Milestones',edit?`<form id="goalForm">${objectives.map(([l,n,u],i)=>field('g'+i,l+' · '+u,t.goals[i],1,1e15)).join('')}<button class="primary wide">Save milestones</button></form>`:`${row('Unlocked',current.best.filter(x=>x!=null).length+' / '+v.length)+btn('editGoals','Edit targets','soft wide')}
 ${objectives.map(([l,n,u],i)=>`<div class="card"><div class="row"><h4>${l}</h4><b class="mint">${current.best[i]!=null?icon('check',18)+' '+date(current.best[i]):pct(clamp(v[i]/t.goals[i]))}</b></div>${bar(v[i]/t.goals[i])}<div class="meta">${fmt(v[i])} / ${fmt(t.goals[i])} ${u}</div></div>`).join('')}`)
}
const fields={demand:'Demand multiplier',cost:'Input cost multiplier',fee:'Platform fee (%)',apr:'Annual debt interest (%)',shock:'Shock intensity',living:'Monthly living costs (RM)',elasticity:'Price elasticity'}
function lab(){
 let s=current,f=firmNow(),e=economics(s,f,company),gap=e.demand-e.capacity,margin=e.price*(1-e.channel)-e.cost
 let msg=f.dormant?'Open a workshop in your story before comparing production strategies.':margin<=0?'Each sale loses '+money(-margin)+' before overhead. Test a higher price or lower input cost.':gap>0?'Demand exceeds capacity by '+dec(gap)+' units/day. At today’s margin that leaves up to '+money(gap*margin)+' per day unrealised.':'Roughly '+pct(1-e.demand/e.capacity)+' of capacity is idle. More equipment alone won’t fill it.'
 sheet('Strategy lab',`<div class="card"><h4>${esc(f.name)} · ${margin<=0?'Unit economics':gap>0?'Capacity constraint':'Demand constraint'}</h4><p>${msg}</p>
 <p>${free(s)<.95?'Founder time covers '+pct(free(s))+' of supervision. Projects may cut output further.':'Repeat customers lift demand by '+dec(27*(1-Math.exp(-f.fans/3400)))+'% of base reach. Rival pressure removes '+pct(f.rival)+' of potential orders.'}</p></div>
 <div class="actions"><label>Horizon<select id="horizon"><option value="180">6 months</option><option value="360" selected>1 year</option><option value="1080">3 years</option></select></label><label>Paths per finalist<select id="samples"><option>128</option><option selected>256</option><option>1024</option></select></label></div>
 ${s.cash<0?btn('cat:Capital','Resolve cash crisis first','primary wide'):btn('search',icon('lab')+'Explore futures','primary wide')}
 <p class="meta">Monte Carlo scenarios using fictional assumptions. No action is taken automatically.</p><div id="result"></div>`)
 if(results){el('samples').value=results.n;el('horizon').value=results.h;showResult()}
}
function search(){
 let h=num('horizon'),n=num('samples'),r=el('result')
 el('sheet').querySelector('[data-a="search"]').disabled=true
 r.innerHTML='<p>Testing feasible strategies…</p>'
 worker=new Worker('lab.js?v=4')
 worker.onerror=()=>{r.innerHTML='<p>Analysis interrupted. Reopen the lab to retry.</p>'}
 worker.onmessage=e=>{
  if(e.data.remaining){r.innerHTML='<p>Comparing '+e.data.remaining+' remaining plans…</p>';return}
  worker.terminate();worker=null
  el('sheet').querySelector('[data-a="search"]').disabled=false
  if(e.data.error){r.textContent=e.data.error;return}
  results=e.data;which=0;showResult();r.scrollIntoView({block:'start'})
 }
 worker.postMessage({s:current,i:company,h,n})
}
function showResult(){
 let {order,count,n,h,sens}=results,win=order[which],base=order.find(x=>!x.plan.length),hist=Array(24).fill(0)
 for(let x of win.runs)hist[Math.min(23,Math.floor((x-win.runs[0])/Math.max(1,win.runs[n-1]-win.runs[0])*24))]++
 let label=x=>x.plan.map(a=>a.label).join(' + ')||'Hold course'
 let delta=(a,b)=>(a>b?'+':'')+money(a-b)
 el('result').style.scrollMarginTop='85px';el('result').innerHTML=`<h3>${count} plans tested · ${n} paths per finalist</h3>
 <p class="meta">Ranked by downside-adjusted score over ${h/30} months. Select a plan to see its distribution.</p>
 ${order.map((x,j)=>btn('rank:'+j,row((j+1)+'. '+label(x),compact(x.score)),'choice '+(which===j?'selected':''))).join('')}
 <h3>${label(win)}</h3><div class="card"><h4>Final net worth</h4><div class="hist" role="img" aria-label="Distribution from worst to best net worth">${hist.map(x=>'<i style="height:'+100*x/Math.max(...hist)+'%"></i>').join('')}</div>
 ${row('Adverse · P10',compact(win.low))+row('Moderate · P50',compact(win.mid),'mint')+row('Optimistic · P90',compact(win.high))+row('Cash crisis rate',dec(100*win.risk)+'%')}
 <p>Compared with holding course, mean sales change by ${delta(win.rev,base.rev)}, cost of sales by ${delta(win.cost,base.cost)}, operating costs by ${delta(win.fix,base.fix)} and channel fees by ${delta(win.fee,base.fee)}. Average net worth changes by ${delta(win.avg,base.avg)}.</p></div>
 ${win.plan.length===2?'<p>Second step on day 90 if feasible. Review it manually at that point.</p>':''}
 ${win.plan.length?btn('applyPlan','Review first decision','primary wide'):''}
 <h3>Most influential assumptions</h3><p class="meta">For the top ranked plan, change one assumption by 10% and replay 32 matching paths. Impact measures mean net worth.</p>
 ${sens.map(x=>row(fields[x.k]+' → '+Number(x.change.toFixed(3)),money(x.delta),x.delta<0?'bad':'mint')).join('')}
 ${btn('parameters','Edit assumptions','soft wide')+btn('math','How scoring works','soft wide')}`
}
function settings(){
 sheet('Game settings',`<p class="mint">${storage} · ${esc(lineNow().name)} · Seed ${current.seed}</p>
 <p>Progress stays in this browser. Export all realities to Files before changing browser, device or clearing website data.</p>
 ${btn('export','Export complete save','primary wide')+btn('import','Import save','soft wide')}
 <div id="importStatus" role="status"></div><h3>World settings</h3>
 ${btn('new','New world · edit starting values','soft wide')+btn('parameters','Adjust simulation parameters','soft wide')+btn('editGoals','Customise milestones','soft wide')+btn('help','How to play','soft wide')+btn('math','Intelligence & Mathematics','soft wide')}`)
}
function help(){
 sheet('REALITY',`<h4 class="mint">Your Life, Your Decisions</h4><p>Explore the possibilities. Understand the consequences. Build your own future.</p>
 <h3>Observe an entrepreneur</h3><p>Start autonomous journey creates a separate world. Autoplay lets you use an existing business or ask a copilot. In Battle you can compare strategies under shared conditions. Pause to inspect the journal or take control.</p><h3>Start with Arabista</h3><p>Run a Malaysian abaya business. Tap the centre to view companies. The surrounding nodes control your resources. Drag the map to move it and use the target to recenter.</p>
 <h3>Your first month</h3><p>Compare customer demand with production. Adjust prices, choose a project or keep cash in reserve. Advance a day, 30 days or 360 days. Play runs continuously at 1, 7 or 30 days per tick. It pauses for project outcomes and new leads. A manual jump can pass over short offers.</p>
 <h3>Try a different path</h3><p>Use Timelines to branch before a decision. Advance both branches by the same number of days to compare. The lab tests many possible market conditions without touching your timeline.</p>
 <p>All figures are fictional. Your progress saves locally. Tap the gear to export or start with your own values.</p>
 ${btn('decisions','Make a decision','primary wide')+btn('math','Explore the model','soft wide')}`)
}
function newWorld(){
 sheet('New world',`<p>Start a separate reality with fictional balances in RM. Existing timelines are preserved.</p>
 <form id="newForm">${named('worldName','Name','World '+(game.lines.length+1))+Object.entries(defaults).map(([k,v],j)=>field(k,['Cash','Equipment','Rental property','Debt','Market seed'][j],v,0,k==='seed'?4294967295:1e12,1)).join('')}<button class="primary wide">Create world</button></form>`)
}
function parameters(){
 sheet('World assumptions',`<p>These are invented gameplay settings. Changes start today on this timeline. A multiplier of 1 means the default level.</p><form id="paramForm">
 ${Object.keys(fields).map(k=>field(k,fields[k]+' · '+limits[k].join('–'),current.p[k],...limits[k])).join('')}
 <button class="primary wide">Update assumptions</button></form>${btn('math','Read the equations','soft wide')}`)
}
function exportAll(){
 let blob=new Blob([JSON.stringify(game)],{type:'application/json'}),a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download='Reality-Day-'+(current.day+1)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
let imported
el('upload').onchange=async e=>{
 let file=e.target.files[0];if(!file)return
 e.target.value=''
 try{
  imported=validate(JSON.parse(await file.text()))
  sheet('Import realities',`<p>Add ${imported.lines.length} saved timelines and continue on ${esc(imported.lines[imported.active].name)}. Your current timelines will remain available.</p>${btn('merge','Import and continue','primary wide')+btn('settings','Cancel','soft wide')}`)
 }catch{if(el('importStatus'))el('importStatus').textContent='This file is not a valid Reality save. Your current game is unchanged.'}
}
document.addEventListener('submit',e=>{
 e.preventDefault()
 let t=lineNow()
 switch(e.target.id){
 case 'policyForm':commit({type:'policy',price:num('price')/100,goal:num('stock'),effort:num('hours'),i:company,label:'Set price '+num('price')+'% · '+num('hours')+' h/day'});break
 case 'branchForm':game.lines.push(parallel(t,num('point'),el('branchName').value.trim()||'Branch'));switchTo(game.lines.length-1);return
 case 'newForm':game.lines.push({...newLine(el('worldName').value.trim()||'World',Object.fromEntries(Object.keys(defaults).map(k=>[k,num(k)]))),world:2});switchTo(game.lines.length-1);return
 case 'goalForm':t.goals=objectives.map((_,j)=>num('g'+j));current=simulate(t);save();render();goals();return
 case 'paramForm':commit({type:'params',p:Object.fromEntries(Object.keys(fields).map(k=>[k,num(k)])),label:'Change assumptions'});break
 }
 closePanel();toast('Changes applied')
})
document.addEventListener('input',e=>{if(e.target.form?.id==='policyForm')estimate()})
document.addEventListener('change',e=>{if(e.target.id==='enterprise'){company=num('enterprise');results=null;render();companyView()}})
document.addEventListener('click',e=>{
 if(e.target===el('panel')&&e.clientX<el('panel').getBoundingClientRect().left){closePanel();return}
 let a=e.target.closest('[data-a]')?.dataset.a;if(!a)return
 let [id,v]=a.split(':'),j=Number(v)
 let actions={flight:Flight.menu,battle:Flight.battle,close:closePanel,map:resetMap,lab,timelines,goals,settings,help,ledger,policy,company:companyView,decisions,journal,play,step:()=>step(j),speed:()=>{let was=playing;stop();speed=(speed+1)%3;was?play():render()},more:()=>zoom(.2),less:()=>zoom(-.2),
 cat:()=>decisions(v),review:()=>review(choices(current,company)[j]),confirm:confirmChoice,editGoals:()=>goals(true),impact,compare:()=>compare(j),switch:()=>switchTo(j),search,rank:()=>{which=j;showResult()},applyPlan:()=>review(results.order[which].plan[0]),new:newWorld,parameters,export:exportAll,import:()=>el('upload').click(),merge:()=>{let pos=game.lines.length+imported.active;game.lines=game.lines.concat(imported.lines);imported=null;switchTo(pos)},math:()=>sheet('Intelligence & Mathematics',Flight.guide()+guide)}
 actions[id]?.()
})
el('panel').addEventListener('cancel',closePanel)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){stop();render()}})
async function boot(){
 let saved,backup
 try{saved=await adapter.read()}catch{}
 try{backup=JSON.parse(localStorage.getItem('reality-v1'))}catch{}
 game=(backup?.updated||0)>(saved?.updated||0)?backup:saved
 if(!game)game={version:1,active:0,lines:[{...newLine(),world:2}]}
 current=simulate(lineNow());Story.open()
 if(!game.updated)save();else{storage='Saved';displaySave()}
 window.addEventListener('resize',()=>{if(!Story.visible()){background();render()}})
}
boot()
