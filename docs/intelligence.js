// REALITY V2 • stochastic model predictive control with discrete actions
if(typeof module!=='undefined')Object.assign(globalThis,require('./engine.js'),require('./timeline.js'))
const Intelligence=(()=>{
const styles=['Technologist','Industrialist','Empire Builder','Conservative','Disruptor','Explorer','Adaptive']
const aims=['Build proprietary capability and independence','Grow productive output and margins','Expand across sectors and borders','Protect reserves and reduce debt','Seek upside from new opportunities','Explore unfamiliar paths to growth','Balance wealth, resilience and freedom']
const budgets={sprint:[7,1,5,3,3],mobile:[12,2,8,6,8],deep:[20,4,12,10,32]}
const cash=x=>(x<-.49?'−':'')+'RM '+Math.round(Math.abs(x)).toLocaleString('en-US')
const percent=x=>Math.round(x*100)+'%',round=x=>Math.round(x*10)/10
const sum=(a,fn)=>a.reduce((v,f)=>v+fn(f),0)
const mean=a=>sum(a,x=>x)/a.length
function quant(a,p){
 let v=[...a].sort((x,y)=>x-y),m=Math.floor(v.length*p)
 return p===.5&&a.length%2===0?(v[m-1]+v[m])/2:v[Math.min(v.length-1,m)]
}
function counts(s){
 let firms=s.firms
 return {sectors:new Set(firms.map(f=>f.k)).size,reach:new Set(firms.flatMap(f=>f.countries)).size,tech:sum(firms,f=>f.tech+f.ip),volume:sum(firms,f=>Math.log1p(Math.min(f.n,f.lines))+.35*Math.log1p(f.ops)),freedom:Math.max(0,passive(s)-s.debt*s.p.apr/1200)/Math.max(1,s.p.living)}
}
function snapshot(s){
 return {...counts(s),wealth:worth(s),profit:s.earnings,cash:s.cash,debt:s.debt,autonomy:autonomy(s),health:s.health,draw:s.drawdown||0,day:s.day}
}
function priorities(s,person,seed){
 let style=person
 if(person===6){
  let r=random(seed,Math.floor(s.day/180),82)
  let e=economics(s,s.firms[0],0)
  style=s.cash<32000||s.debt>s.cash?3:s.health<58||free(s)<.68?0:
   e.demand>e.capacity*1.18&&r>.28?1:s.cash>150000&&r<.48?2:[5,0,4,1][Math.floor(r*4)]
 }
 return {style,tail:[.26,.32,.2,.65,.08,.23][style],noise:[.83,.7,.9,.47,1.45,1.8][style],aim:aims[style]}
}
// Utilities are selection preferences in equivalent RM. They are never credited to an account.
function utility(s,p){
 let v=snapshot(s),a=p.style,buffer=Math.min(s.cash,95000)
 let bonus=[28000*Math.log1p(v.tech)+42000*v.autonomy+350*s.skill,
  28000*v.volume+7500*Math.log1p(s.firms[0].products),32000*v.sectors+19000*v.reach+8000*Math.log(s.firms.length),
  .52*buffer-.9*s.debt+27000*Math.min(1,v.freedom),9000*v.sectors+13000*Math.log1p(sum(s.firms,f=>f.ip+f.products)),11000*v.autonomy+120*s.skill][a]
 return (s.life?Life.score(s):0)+v.wealth+bonus+v.health*130+(a===3?2:1)*Math.min(0,s.cash-18000)-.08*s.debt
}
function fork(s,seed=s.seed){
 return {...s,...(s.life?{life:Life.clone(s.life),p:{...s.p}}:{}),seed,fast:true,rivals:cloneMarkets(s),history:[],events:[],jobs:[...s.jobs],firms:s.firms.map(f=>({...f,countries:[...f.countries]}))}
}
const key=o=>o.type==='policy'&&o.label.startsWith('Work')?'hours'+o.effort:o.type==='policy'?'price'+Math.round(100*o.price):o.id
const code=o=>[key(o),o.i,o.arg,o.effort].join('/')
function command(o){
 if(o.type==='life')return {type:'life',id:o.id,steps:o.steps,label:o.label,i:o.i}
 if(o.type==='policy')return {type:o.type,label:o.label,i:o.i,price:o.price,effort:o.effort,goal:o.goal}
 return {id:o.id,arg:o.arg,i:o.i,label:o.label}
}
const apply=(s,o)=>o.id==='wait'||!!s.firms[o.i]&&action(s,command(o))
const idle=()=>({id:'wait',arg:null,i:0,label:'Hold course',cost:0,days:0,load:0,risk:0})
function bias(s,a,p,history){
 if(a.type==='life')return (a.bias||0)-history.slice(-3).filter(x=>x.key===a.id).length*1.5
 let f=s.firms[a.i],e=economics(s,f,a.i),id=a.id,load=e.demand/Math.max(.1,e.capacity),k=key(a)
 let z=0
 if(a.type==='policy'){
  let alt=economics(s,{...f,price:a.price},a.i)
  let flow=e=>Math.min(e.capacity,e.demand)*(e.price*(1-e.channel)-e.cost)
  z=clamp((flow(alt)-flow(e))/70,-2.5,3.8)
 }else{
  let favor=[['auto','ip','learn','web'],['line','ops','hire','new'],['buy','launch','world'],['pay','web','asset','ops'],['ip','new','offer','launch','world'],[]][p.style]
  if(favor.includes(id))z+=2.8
  if(id==='ops'||id==='web')z+=1.1
  if(id==='hire')z+=f.lines>f.n&&load>1?2:-2
  if(id==='line')z+=load>1.14?1.5:-1.8
  if(id==='auto')z+=load>1?1.4:0
  if(id==='mgr')z+=free(s)<.9?2:-1
  if(id==='new'||id==='ads'||id==='world')z+=load<.83?1.6:-1.2
  if(id==='buy'||id==='launch')z-=1.95
  if(id==='offer')z+=.6
  if(id==='sell'||id==='loan'||id==='reduce')z+=s.cash<18000?2.2:-2.6
  if(id==='pay')z+=s.cash>50000?.9:-1
  z-=Math.max(0,a.cost)/Math.max(1,s.cash)*(p.style===3?7:2)
 }
 // Recent matched counterfactual effects, with decay and shrinkage.
 let prior=0,weight=1,repeats=0
 for(let j=history.length-1;j>=Math.max(0,history.length-10);j--){
  let q=history[j]
  if(q.key!==k)continue
  let w=.78**(history.length-1-j)
  prior+=w*clamp(q.effect/6000,-2,2);weight+=w;repeats++
 }
 return z+prior/weight-(p.style===5?.7:.24)*repeats
}
function available(s,p,history){
 let list=[idle()]
 for(let i=0;i<s.firms.length;i++){
  let f=s.firms[i]
  for(let a of choices(s,i)){
   if(a.locked||a.days>0&&a.cost>s.cash)continue
   if(i&&['Capital','Knowledge','Ventures','Acquisitions'].includes(a.group))continue
   if(['rescue'].includes(a.id)||a.id==='loan'&&(s.debt>=30000||s.cash>16000))continue
   if(a.id==='hire'&&f.lines<=f.n&&!s.jobs.some(j=>j.id==='line'&&j.i===i))continue
   if(a.id==='asset'&&s.cash-a.cost<20000||a.id==='sell'&&s.cash>25000)continue
   if(a.id==='learn'&&s.skill>94||a.id==='rest'&&s.health>62)continue
   if(s.jobs.some(j=>['buy','launch'].includes(j.id))&&['buy','launch'].includes(a.id))continue
   if(a.id==='world'&&s.jobs.some(j=>j.i===i&&j.id==='world'))continue
   if(s.jobs.some(j=>j.id==='offer')&&a.id==='offer')continue
   list.push(a)
  }
  if(f.dormant)continue
  for(let price of [.93,1,1.12,1.25,1.4,1.55,1.72]){
   if(Math.abs(price-f.price)<.01)continue
   list.push({type:'policy',price,i,effort:s.effort,goal:f.goal,cost:0,days:0,load:0,risk:0,label:'Set price to '+Math.round(100*price)+'%'})
  }
  if(!i)for(let effort of [5,8,10])if(effort!==s.effort&&effort>=focus(s)&&(!s.life||effort<=Life.room(s)))list.push({type:'policy',price:f.price,i,effort,goal:f.goal,cost:0,days:0,load:0,risk:0,label:'Work '+effort+' hours a day'})
 }
 if(s.life)list.push(...Life.options(s))
 let recent=history.slice(-3)
 return list.filter(o=>o.id==='wait'||!recent.some(e=>e.code===code(o)&&['loan','pay','sell','asset','reduce','hire'].includes(o.id)||e.code===code(o)&&o.type==='policy'))
}
// Gumbel top-k sampling without replacement. The prior is analytical and experience-based.
function propose(s,p,h,rng,k,uniform=false){
 let list=available(s,p,h)
 let ranked=list.map(o=>{
  let b=bias(s,o,p,h)
  return {o,b,g:b-p.noise*Math.log(-Math.log(Math.max(1e-10,rng())))}
 })
 ranked.sort((a,b)=>b.g-a.g)
 if(uniform)return ranked.sort((a,b)=>b.b-a.b).slice(0,k).map(x=>x.o)
 return ranked.slice(0,k).map(x=>x.o)
}
function resample(pop,rng,enabled=true){
 let m=Math.max(...pop.map(q=>q.log)),w=pop.map(q=>Math.exp(q.log-m)),total=sum(w,x=>x)
 let ess=total*total/sum(w,x=>x*x)
 if(!enabled||ess>=.68*pop.length)return pop
 let offset=rng(),j=0,cum=w[0]
 return pop.map((_,i)=>{
  let y=(offset+i)*total/pop.length
  while(cum<y&&j<w.length-1)cum+=w[++j]
  let q=pop[j]
  return {...q,state:fork(q.state),path:q.path.slice(),log:0}
 })
}
function forecast(s,seed){
 let q=fork(s,seed)
 if(s.life)for(let [j,k] of ['demand','cost','elasticity'].entries()){
  q.p[k]=clamp(q.p[k]*(1+(random(seed,17,j+900)-.5)*.16),...limits[k])
 }
 return q
}
function advance(s,o,days){
 if(s.cash>=0)apply(s,o)
 run(s,s.life?Math.min(days,Life.left(s)):days)
}
function generate(s,b,p,setting,rng,flags){
 let [width,rep,depth]=setting,history=b.entries
 let starts=propose(s,p,history,rng,width,flags.greedy)
 // Always include cash conservation and the best local price test.
 let prices=available(s,p,history).filter(x=>x.type==='policy'&&x.effort===s.effort)
 prices.sort((a,c)=>bias(s,c,p,history)-bias(s,a,p,history))
 for(let o of [idle(),prices[0]])if(o&&!starts.some(a=>code(a)===code(o)))starts.push(o)
 let particles=[],best=new Map(),cycles=0,days=0
 for(let o of starts)for(let j=0;j<rep;j++)particles.push({state:forecast(s,Math.floor(rng()*4294967296)),path:[o],log:0})
 let base=utility(s,p),penalty=Math.max(55000,Math.abs(worth(s))*.65)
 for(let d=0;d<depth;d++){
  for(let q of particles){
   let a=q.state
   if(d){
    let next=a.cash<0||rng()<.16?idle():propose(a,p,history,rng,1,flags.greedy)[0]
    q.path.push(next)
   }
   let prev=utility(a,p),old=a.day
   advance(a,q.path[d],90);days+=a.day-old
   let u=utility(a,p)-(a.cash<0?penalty:0)
   q.log+=clamp((u-prev)/28000,-6,3)
   let id=code(q.path[0])
   let value=(u-base)/(d+1)
   if(!best.has(id)||best.get(id).v<value)best.set(id,{path:q.path.slice(),v:value})
  }
  if(d<depth-1){
   let next=resample(particles,rng,!flags.noSMC)
   if(next!==particles)cycles++
   particles=next
  }
 }
 // Preserve one full-length continuation per surviving root.
 let seen=new Set()
 for(let q of particles.sort((x,y)=>utility(y.state,p)-utility(x.state,p))){
  let id=code(q.path[0])
  if(!seen.has(id)&&q.state.cash>=0){seen.add(id);best.set(id,{path:q.path,v:(utility(q.state,p)-base)/depth})}
 }
 return {paths:[...best.values()].map(q=>q.path),cycles,days,roots:starts.length}
}
function evaluate(s,path,p,seeds,depth,book){
 let outcomes=[],u=[],bad=0,liquid=0,actionCount=0
 for(let seed of seeds){
  let q=forecast(s,seed)
  for(let j=0;j<depth&&q.cash>=0;j++){
   let a=path[j]
   if(a&&a.id!=='wait'&&apply(q,a))actionCount++
   let before=q.day;run(q,q.life?Math.min(90,Life.left(q)):90);book.days+=q.day-before
  }
  outcomes.push(worth(q));u.push(utility(q,p));bad+=+(q.cash<0);liquid+=q.cash
 }
 let risk=bad/seeds.length
 let score=mean(u)*(1-p.tail)+quant(u,.15)*p.tail-risk*(.55+p.tail)*Math.max(50000,Math.abs(worth(s)))
 return {score,risk,mid:quant(outcomes,.5),low:quant(outcomes,.1),avg:mean(outcomes),high:quant(outcomes,.9),liquid:liquid/seeds.length,actionCount:actionCount/seeds.length,path}
}
function plan(s,b,mode='mobile',flags={}){
 if(s.cash<0)throw Error('Cash crisis')
 let p=priorities(s,b.person,b.seed),setting=flags.setting||budgets[mode]||budgets.mobile
 if(s.life){
  setting=setting.slice()
  setting[2]=Math.max(1,Math.min(setting[2],Math.ceil(Life.left(s)/90)))
  p.tail=clamp(p.tail+[.2,0,-.1][s.life.risk],.05,.9)
  p.aim=Life.aims[s.life.goal]+' · '+p.aim
 }
 let [, ,depth,keep,n]=setting,idx=0,rng=()=>random(b.seed,s.day+8501,++idx)
 let book=generate(s,b,p,setting,rng,flags)
 let draw=n=>Array.from({length:n},()=>Math.floor(rng()*4294967296))
 let paths=book.paths
 let screen=draw(mode==='sprint'?1:3)
 // A strong future project can disguise a poor opening. Evaluate its first move alone as well.
 let first=new Map(),quick=Math.min(4,depth)
 let shortlist=paths.map(path=>{
  let opening=evaluate(s,path.slice(0,1),p,screen,quick,book)
  first.set(code(path[0]),opening)
  let full=evaluate(s,path,p,screen,depth,book)
  return {path,score:.53*full.score+.47*opening.score*depth/quick}
 }).sort((a,b)=>b.score-a.score).slice(0,keep).map(q=>q.path)
 let leader=[...first.values()].sort((x,y)=>y.score-x.score)[0]
 if(!shortlist.some(path=>code(path[0])===code(leader.path[0])))shortlist.push(leader.path)
 // Never remove the passive control. Include stand-alone versions to separate costly follow-ups.
 let all=[...shortlist,...shortlist.filter(q=>q.length>1&&q[0].id!=='wait').map(q=>q.slice(0,1)),[idle()]]
 let seeds=draw(n)
 let scores=all.map(path=>evaluate(s,path,p,seeds,depth,book)),control=scores.at(-1)
 let checked=new Map()
 for(let v of scores){
  let id=code(v.path[0])
  if(!checked.has(id))checked.set(id,evaluate(s,v.path.slice(0,1),p,seeds,quick,book).score)
  v.score=.58*v.score+.42*checked.get(id)*depth/quick
 }
 scores.sort((a,b)=>b.score-a.score)
 let unique=scores.filter((x,j)=>scores.findIndex(y=>code(y.path[0])===code(x.path[0]))===j)
 let top=unique[0]
 if(!top)throw Error('No legal action')
 let opp=unique.slice(1,4)
 let a=top.path[0],label=o=>o.label+(s.firms.length>1?' · '+s.firms[o.i].name:'')
 return {aim:p.aim,style:p.style,root:book.roots,cycles:book.cycles,work:book.days,depth,n,action:a,name:label(a),
  path:top.path.map(o=>o.label),moves:top.path.filter(o=>o.id!=='wait').length,
  risk:top.risk,mid:top.mid,low:top.low,high:top.high,score:top.score,base:control.mid,mean:top.avg,
  alternatives:opp.map(x=>({name:label(x.path[0]),score:x.score,mid:x.mid,risk:x.risk}))}
}

function explain(s,r){
 let a=r.action,f=s.firms[a.i],v=economics(s,f,a.i)
 let gap=v.demand-v.capacity,margin=v.price*(1-v.channel)-v.cost
 let observed=f.name+' has '+round(v.demand)+' potential orders/day and capacity for '+round(v.capacity)+'. Cash is '+cash(s.cash)+'.'
 let issue=f.dormant?'Your job pays '+cash(s.life.income)+' each month. The workshop is not open yet.':s.cash<20000?(s.life?'Cash is below RM 20,000. Your protected reserve is '+cash(Life.reserve(s))+'.':'Cash is below the RM 20,000 reserve target.'):margin<0?'At current input costs, each sale loses '+cash(-margin)+' before overhead.':
 free(s)<.8?'Founder time covers '+percent(free(s))+' of supervision needs.':gap>0?
 'Demand exceeds capacity by '+percent(gap/Math.max(.01,v.capacity))+'. Extra orders may go unfilled.':percent(-gap/v.capacity)+' of capacity is idle at current demand.'
 let compared=r.alternatives.map(x=>x.name+' · '+cash(x.mid)+' median · '+percent(x.risk)+' crisis').join(' / ')
 let why=r.alternatives.length?'The plan scored '+Math.round(r.score-r.alternatives[0].score).toLocaleString('en-US')+' points above '+r.alternatives[0].name+' for this objective.':'Only one distinct first move reached the final group.'
 let delta=r.mid-r.base
 why+=Math.abs(delta)<.5?' Its median matches holding course.':' Its median ends '+cash(Math.abs(delta))+(delta>0?' above':' below')+' holding course.'
 let impact=''
 if(a.type==='life'){impact=a.desc}
 else if(a.type==='policy'){
  let trial=fork(s);apply(trial,a)
  let next=economics(trial,trial.firms[a.i],a.i),m=next.price*(1-next.channel)-next.cost
  impact='At current conditions this shifts potential orders from '+round(v.demand)+' to '+round(next.demand)+'/day, unit margin from '+cash(margin)+' to '+cash(m)+' and capacity from '+round(v.capacity)+' to '+round(next.capacity)+'/day.'
 }else if(a.days){
  let trial=fork(s);apply(trial,a)
  impact=a.desc+' Founder coverage changes from '+percent(free(s))+' to '+percent(free(trial))+' during implementation.'
 }else if(a.desc)impact=a.desc
 why=impact+' '+why
 let trade=a.days?cash(a.cost)+' upfront, '+a.load+' h/day for '+a.days+' days. Failure chance '+percent(a.risk)+'. ':
 a.id==='wait'?'No commitment. Operating expenses continue. ':a.type==='policy'?'Immediate, no setup cost. Sales respond to price and available hours. ':cash(Math.abs(a.cost))+(a.cost<0?' received. ':' paid. ')
 let forecast=trade+'Over '+(s.life?Math.min(Life.left(s),r.depth*90)+' days':r.depth*3+' months')+', '+r.n+' matched trials gave '+cash(r.mid)+' median net worth, '+cash(r.low)+' at P10 and '+percent(r.risk)+' cash crises.'
 return [observed,issue,compared||'No other finalist.',r.name,why,forecast]
}
function pilot(person,seed,from=0,mode='mobile'){
 return {person,seed,from,entries:[],mode}
}
function terminal(s,b){
 if(s.life&&!Life.left(s))return 'Destination reached. Return to your story to extend it.'
 if(s.cash<0)return 'Cash crisis · trading suspended. Take control to recover.'
 if(b.entries.length>=240)return '240-decision budget reached. Start another chapter from here.'
 let last=b.entries.slice(-8)
 if(last.length===8&&new Set(last.map(x=>x.code)).size===2&&last.every((x,i)=>i<2||x.code===last[i-2].code))return 'Repeated two-action cycle. Review the journal before continuing.'
 if(last.length===8&&last.every(x=>x.key==='wait'))return 'Eight consecutive holds. Take control or try another objective.'
 return ''
}
function executeTurn(s,t,r,span=90,skip=false){
 if(s.life){span=Math.min(span,Life.left(s));if(!span)throw Error('Destination reached')}
 let b=t.pilot,notes=r.playerNotes||explain(s,r),before=snapshot(s),shadow=fork(s),old=s.day,at=t.ops.length
 let o=command(r.action),events=s.events[0],jobs=s.jobs.length
 if(o.id!=='wait'){
  if(!perform(s,o,t.goals))throw Error('Plan expired. Recalculate.')
  t.ops.push(o)
 }
 if(skip){
  let test=fork(s),oldOffer=test.offer
  for(let j=1;j<=span;j++){
   tick(test)
   if(test.cash<0||test.jobs.length!==s.jobs.length||test.offer!==oldOffer||test.weather!==s.weather){span=j;break}
  }
 }
 perform(s,{type:'time',n:span},t.goals)
 let days=s.day-old
 if(!days)throw Error('Trading halted')
 t.ops.push({type:'time',n:days})
 run(shadow,days)
 let outcome=snapshot(s),diff=outcome.wealth-before.wealth
 let logEnd=events?s.events.indexOf(events):s.events.length
 let happened=s.events.slice(0,logEnd<0?80:logEnd).filter(x=>!/started ·|Month closed|Operating policy updated/.test(x[1])).reverse().map(x=>'Day '+(x[0]+1)+' · '+x[1])
 let effect=shadow.day===s.day?outcome.wealth-worth(shadow):0
 let report='After '+days+(days===1?' day':' days')+', wealth '+(diff>=0?'rose by ':'fell by ')+cash(Math.abs(diff))+'. Profit was '+cash(s.earnings-before.profit)+'.'
 if(happened.length)report+=' '+happened.join('. ')+'.'
 if(!happened.length&&s.jobs.length)report+=' '+s.jobs.length+' projects remain underway.'
 let reflect=s.cash<0?'Trading stopped because cash ran out. The journey stays in the record.':
 shadow.day!==s.day?'Holding would have exhausted cash earlier. No equal-date effect was learned.':
 o.id==='wait'?'I kept my options open. '+(s.cash<before.cash?'Reserves shrank.':'Reserves held up.')+' I will rescan at the next review.':
 (Math.abs(effect)<.5?'Wealth is unchanged to the nearest RM compared with waiting. ':'Against waiting under the same shocks, wealth is '+cash(Math.abs(effect))+(effect>0?' higher. ':' lower. '))+(effect>0?'This adds weight to similar moves in future searches.':effect<0?'This reduces the weight of similar moves.':'No change to the effect estimate.')+(s.jobs.length?' Projects still in progress can change the result.':'')
 let e={day:s.day,start:old,at,end:t.ops.length,key:key(o),code:code(o),effect,name:r.name,company:o.i,notes:[...notes,report,reflect],aim:r.aim,wealth:outcome.wealth,profit:outcome.profit,autonomy:outcome.autonomy,cash:s.cash,delta:diff,path:r.path,cycles:r.cycles,roots:r.root,n:r.n,depth:r.depth,failed:happened.some(x=>x.includes('failed')),events:happened,significant:happened.length>0||s.cash<0}
 b.entries.push(e)
 return e
}
function launch(t,person,seed,mode){
 let s=simulate(t)
 if(!s.rivals){let o={type:'economy',label:'Activate rival economy'};action(s,o);t.ops.push(o)}
 t.pilot=pilot(person,seed,t.ops.length,mode)
 return s
}
function journey(source,person,seed,years,mode='sprint',flags={}){
 let t=parallel(source,source.ops.length,styles[person]),s=launch(t,person,seed,mode)
 s.track=true;s.peak=worth(s);s.drawdown=0
 let first=snapshot(s),limit=s.day+years*360,work=0,moves=0
 while(s.day<limit&&!terminal(s,t.pilot)){
  let r=plan(s,t.pilot,mode,flags)
  work+=r.work;moves+=r.moves;executeTurn(s,t,r,Math.min(90,limit-s.day))
 }
 let end=snapshot(s)
 return {t,end:{...end,profit:end.profit-first.profit},work,moves,reason:terminal(s,t.pilot),survival:+(s.cash>=0&&s.day>=limit)}
}
function climate(seed){
 return {type:'params',label:'Initial market conditions',p:{demand:.85+.35*random(seed,1,889),cost:.92+.18*random(seed,2,889),elasticity:1.3+1.1*random(seed,3,889),shock:.6+random(seed,4,889)}}
}
function trial(source,seed,person,years,ordinal){
 let t=parallel(source,source.ops.length,'Trial')
 if(simulate(t).life)t.ops.push({type:'extend',months:years*12,label:'Independent experiment'})
 // Change future shocks only. The same observed history precedes every contestant.
 t.ops.push({type:'scenario',seed,label:'Matched environment '+ordinal})
 let r=journey(t,person,seed^1527853,years)
 r.t.name=styles[person]+' · '+ordinal
 return r
}
function robustness(t,n=16){
 let b=t.pilot,base=simulate(parallel(t,b.from,'test')),values=[],bad=0,skipped=0
 for(let j=0;j<n;j++){
  let seed=Math.floor(random(b.seed,j,700)*4294967296),s=fork(base,seed),wait=fork(base,seed)
  for(let o of t.ops.slice(b.from)){
   if(s.cash<0)break
   if(o.type==='time')run(s,o.n)
   else if(!['scenario','params','economy'].includes(o.type)&&(!s.firms[o.i]||!action(s,o)))skipped++
  }
  run(wait,t.ops.slice(b.from).reduce((v,o)=>v+(o.type==='time'?o.n:0),0))
  values.push(worth(s)-worth(wait));bad+=+(s.cash<0)
 }
 return {n,wins:values.filter(x=>x>0).length,low:quant(values,.1),mid:quant(values,.5),bad,skipped}
}
return {styles,aims,budgets,plan,pilot,launch,journey,trial,snapshot,explain,executeTurn,terminal,climate,robustness,available,priorities,apply,quant,mean,code}
})()
if(typeof module!=='undefined')module.exports=Intelligence
