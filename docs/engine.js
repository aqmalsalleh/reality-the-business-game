// REALITY | deterministic transition kernel. Money is RM, time is in days.
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x))
const copy=x=>JSON.parse(JSON.stringify(x))
const sectors=[
 // name, selling price, unit cost, units per employee per day, latent daily orders, daily wage
 ['Fashion',135,61,5,17,135], ['Software',440,50,1.5,2.5,295],
 ['Logistics',75,32,11,17,152], ['Food',29,12,23,40,116],
 ['Renewable energy',2500,1470,.45,.85,287], ['Consulting',870,125,.72,1.2,310],
 ['Electronics',650,360,1.7,3.4,210]]
const markets=['Singapore','Indonesia','UAE','Japan','Australia','United Kingdom','United States','India','South Korea','Saudi Arabia','Canada','Germany']
const params={demand:1,cost:1,fee:16,apr:9,shock:1,living:3300,elasticity:1.65}
const limits={demand:[.3,3],cost:[.4,2],fee:[0,40],apr:[0,30],shock:[0,3],living:[0,50000],elasticity:[.3,4]}
const defaults={cash:80000,plant:40000,assets:15000,debt:15000,seed:271828}
function random(seed,t,c=0){
 let x=seed^Math.imul(t+987,0x9e3779b1)^Math.imul(c+441,0x85ebca6b)
 x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b)
 return ((x^(x>>>16))>>>0)/4294967296
}
function firm(name,k=0,bought=false){
 let n=bought?4:k?2:3
 return {name,k,n,lines:n,rep:bought?61:k?34:55,tech:0,ops:0,ads:0,ip:0,mgr:0,web:k?0:.1,products:1,
 countries:[],fans:bought?2200:k?0:800,rival:.08,price:1,stock:0,value:0,bank:0,goal:1,policy:0,profit:0,sales:0,sold:0,made:0,requests:0}
}
function start(init={}){
 let o={...defaults,...init}
 return {...o,day:0,p:{...params},firms:[firm('Arabista')],skill:22,health:80,effort:8,market:1,
 weather:0,events:[],jobs:[],offer:{k:'show',i:0,end:45},promo:0,boost:-1,base:o.cash+o.assets+o.plant-o.debt,
 earnings:0,draws:0,expenses:0,revenue:0,unitCosts:0,fees:0,fixed:0,interest:0,rent:0,wear:0,spend:0,
 streak:0,survived:0,record:[],history:[],best:[],crises:0}
}
const inventory=s=>s.firms.reduce((a,f)=>a+f.value,0)
const worth=s=>s.cash+s.assets+s.plant+inventory(s)-s.debt+(s.life?Life.book(s.life):0)
const independent=f=>f.dormant?1:1-.9*Math.exp(-.92*f.mgr-.39*f.tech-.17*f.ops-.09*f.ip)
const autonomy=s=>s.firms.reduce((a,f)=>a+independent(f),0)/s.firms.length
const focus=s=>s.jobs.reduce((a,j)=>a+j.load,0)
const burden=s=>s.firms.reduce((a,f)=>a+(1-independent(f))*(5+Math.sqrt(f.n)+f.countries.length*.6),0)
const free=s=>clamp(((s.life?Math.min(s.effort,Life.room(s)):s.effort)-focus(s))/Math.max(.1,burden(s)))
const passive=s=>s.assets*.045/12
const last=s=>s.history[s.history.length-1]
const credit=s=>Math.max(0,Math.floor((s.plant*.65+s.assets*.55+inventory(s)*.4+25000-s.debt)/1000)*1000)
const offerNames={show:'Live showcase',bulk:'Wholesale preview',lab:'Research partnership',export:'Retail pop-up'}
const offerEffect={show:'Double demand for 12 days. Missed orders can damage trust.',bulk:'Boost demand by 55% for 30 days. Check spare capacity first.',lab:'Gain 9 knowledge points and license one automation upgrade. Risk of a failed trial.',export:'Reach 80% more customers for 25 days in a regional pop-up.'}
function choices(s,i=0){
 let f=s.firms[i],w=sectors[f.k][5],a=[]
 function add(id,group,label,desc,cost,days=0,load=0,risk=0,why='',arg=null){
  let locked=why|| (days&&s.jobs.some(j=>j.id===id&&j.i===i&&j.arg===arg)?'Already underway':load+focus(s)>s.effort?'Needs more founder time':cost>s.cash&&cost>0?'Insufficient cash':'')
  a.push({id,i,group,label,desc,cost,days,load,risk,locked,arg})
 }
 add('line','Production',f.k?'Expand infrastructure':'Expand manufacturing','Equip two more workstations. Adds RM 28/day upkeep and equipment wear.',12500,35,2,.07)
 add('ops','Production','Streamline operations','Raise throughput and lower input cost. Benefits taper with each upgrade.',4200+f.ops*2100,21,2,.08)
 add('hire','Team',f.k?'Hire a specialist':'Hire a tailor','Add one employee for RM '+w+'/day. Requires an available workstation to lift output.',1750,14,1,.04)
 if(f.n>1)add('reduce','Team','Reduce staffing','Release one employee. Pay ten days of wages now and lose 4 reputation. Remaining workstations stay available.',10*w)
 if(f.mgr>0)add('unmanage','Team','Remove a management role','Save RM 175/day. You take back supervision and lose 3 reputation.',1750)
 add('mgr','Team','Hire a manager','Delegate daily work. Adds RM 175/day and reduces dependence on your time.',5500,30,2,.08)
 add('auto','Technology','Automate with AI','Increase output per worker and autonomy. Adds RM 39/day in computing costs.',10200+f.tech*4500,42,3,.18)
 add('ip','Technology','Build proprietary tech','Improve margins, demand and resistance to competitors. Adds RM 35/day maintenance.',21000+f.ip*5000,85,3,.28,s.skill<30?'Requires 30 knowledge':'')
 add('learn','Knowledge','Study business systems','Gain up to 14 knowledge points. Improve decisions and lower project risk across firms.',2200,24,2)
 add('rest','Knowledge','Take a sabbatical','Restore 28 wellbeing. Less attention reaches your companies during leave.',1100,14,Math.min(5,s.effort))
 add('ads','Customers','Launch a campaign','Raise awareness for about two months. Demand fades and rivals can respond.',3600,7,1,.13)
 add('web','Customers','Grow direct commerce','Move 35% of remaining platform orders to your store. Each stage adds support costs.',7400,30,2,.11,f.web>.95?'Direct channel mature':'')
 add('new','Reputation','Launch a product','Expand your audience at the cost of RM 24/day in extra complexity.',5900+f.products*750,28,2,.21)
 add('care','Reputation','Upgrade customer care','Win back trust. Recover 32% of the gap to a perfect reputation.',2600,14,1,.06)
 if(s.cash>=100000)add('asset','Capital','Invest surplus cash','Move 50% of cash into fractional property. The rent can fund living costs or future projects.',Math.floor(s.cash/2),0,0,0,'','bulk')
 let country=markets[f.countries.length]||'Region '+(f.countries.length+2)
 add('world','Expansion','Enter '+country,'Grow market reach. Overseas fulfilment adds RM 96/day and extra founder workload.',18000,55,3,.19,f.rep<45?'Requires 45 reputation':'',country)
 sectors.forEach(([name],k)=>{
  add('launch','Ventures','Start in '+name,'Open with two employees, two workstations and a new audience. RM 12k in equipment.',24000+k*1400,45,3,.14,'',k)
  add('buy','Acquisitions','Acquire in '+name,'Take over a team of four and an established brand. RM 30k in equipment. Integration can fail.',54000+k*2600,24,2,.1,'',k)
 })
 add('asset','Capital','Buy a rental unit','Invest RM 20,000 in a fractional property earning 4.5% per year. Sale costs 5%.',20000)
 if(s.assets)add('sell','Capital','Sell property','Liquidate up to RM 20,000 of property at 95% of book value.',-Math.min(20000,s.assets)*.95)
 if(s.assets>40000)add('sell','Capital','Sell half the portfolio','Liquidate 50% of rental property at a 5% discount.',-s.assets*.475,0,0,0,'','bulk')
 if(credit(s))add('loan','Capital','Draw credit','Borrow at '+s.p.apr+'% annual interest. Principal stays due until repaid.',-Math.min(25000,credit(s)))
 if(s.debt)add('pay','Capital','Repay debt','Reduce principal and future interest charges.',Math.min(10000,s.debt,Math.max(1000,Math.floor(s.cash))))
 if(s.cash<0)add('rescue','Capital','Restructure','Raise RM 30,000 as emergency debt. Lose 18 reputation across all firms. Available during a cash crisis.',-30000)
 if(s.offer&&s.offer.i===i){let k=s.offer.k;add('offer','Opportunities',offerNames[k],offerEffect[k],{show:1450,bulk:2100,lab:8000,export:2550}[k],3,2,k==='lab'?.32:.09,'',k)}
 if(s.life){
 let guard=Life.reserve(s)
 for(let x of a){
  if(f.dormant&&!['Capital','Knowledge'].includes(x.group))x.locked='Open a workshop in your story first'
  if(x.load+focus(s)>Life.room(s))x.locked='Not enough free time'
  if(x.cost>0&&s.cash-x.cost<guard+s.life.buffer*Life.pending(s,x))x.locked='Protected reserve'
 }

 }
 for(let x of a) x.risk=x.risk?Math.round(100*clamp(x.risk*(1.1-s.skill/140)+.08*(1-s.health/100),.01,.85))/100:0
 return a
}
function log(s,msg){if(!s.fast){s.events.unshift([s.day,msg]);s.events.length=Math.min(80,s.events.length)}}
function expense(s,n){s.earnings-=n;s.expenses+=n;s.spend+=n}
function enact(s,a){
 let f=s.firms[a.i],c=a.cost
 if(a.locked||!f||a.cost>0&&s.cash<a.cost||a.load+focus(s)>s.effort)return false
 s.cash-=c
 if(s.life&&a.id==='reduce'){for(let k of ['half','morale','nExtra'])f[k]=(f[k]||0)*(f.n-1)/f.n}
 if(s.life&&a.id==='unmanage')f.mgrExtra=(f.mgrExtra||0)*(f.mgr-1)/f.mgr
 switch(a.id){
 case 'reduce':f.n--;f.rep=Math.max(5,f.rep-4);expense(s,c);break
 case 'unmanage':f.mgr--;f.rep=Math.max(5,f.rep-3);expense(s,c);break
 case 'asset':s.assets+=c;break
 case 'sell':{let v=a.arg==='bulk'?s.assets*.5:Math.min(20000,s.assets);s.assets-=v;expense(s,v+c);break}
 case 'loan':case 'rescue':case 'pay':s.debt-=c;if(a.id==='rescue')s.firms.forEach(x=>x.rep=Math.max(5,x.rep-18));break
 default:
  if(a.id==='offer')s.offer=null
  let cap=a.id==='line'?c:a.id==='buy'?30000:a.id==='launch'?12000:0
  s.plant+=cap;expense(s,c-cap)
  s.jobs.push({...a,end:s.day+a.days,cap})
 }
 log(s,a.label+(a.days?' started':'')+' · '+f.name)
 return true
}
function finish(s,j){
 let f=s.firms[j.i],fail=random(s.seed,j.end,700+j.i*71+String(j.id+j.arg).split('').reduce((n,c)=>Math.imul(31,n)+c.charCodeAt(0)|0,0))<j.risk
 if(j.spec)return Life.finish(s,j,fail)
 if(fail&&s.life)s.life.failed++
 // Optional event receipt for a story turn. Forecast copies never write to it.
 if(s.receipts&&!s.fast)s.receipts.push({id:j.id,i:j.i,arg:j.arg,label:j.label,cost:j.cost,cap:j.cap,day:s.day,fail})
 if(fail){
  let salvage=j.cap*.6
  s.cash+=salvage;s.plant-=j.cap;expense(s,j.cap-salvage)
  log(s,j.label+' failed'+(salvage?' · equipment sold at a loss':''));return
 }
 switch(j.id){
 case 'line':f.lines+=2;break
 case 'hire':f.n++;break
 case 'ops':case 'tech':case 'ip':case 'mgr':f[j.id]++;break
 case 'auto':f.tech++;break
 case 'learn':s.skill+=.18*(100-s.skill);break
 case 'rest':s.health=Math.min(100,s.health+28);break
 case 'ads':f.ads+=.85;break
 case 'web':f.web+=.35*(1-f.web);break
 case 'care':f.rep+=.32*(100-f.rep);break
 case 'new':f.products++;break
 case 'world':f.countries.push(j.arg);break
 case 'buy':case 'launch':s.firms.push(firm(j.name||sectors[j.arg][0]+' '+(s.firms.length+1),j.arg,j.id==='buy'));break
 case 'offer':if(j.arg==='lab'){s.skill=Math.min(100,s.skill+9);f.tech++}
 else {s.boost=j.i;s.promo=s.day+({show:12,bulk:30,export:25}[j.arg]);s.lift={show:2,bulk:1.55,export:1.8}[j.arg]}
 }
 log(s,j.label+' completed · '+(j.name||f.name))
}
// Daily steady-state estimates before idiosyncratic order noise
function economics(s,f,i,att=free(s)){
 let [,price,input,rate,orders,wage]=sectors[f.k],u=independent(f)
 if(f.dormant)return {capacity:0,cost:input,channel:0,fixed:0,demand:0,price,execution:0}
 let execution=u+(1-u)*(.48+.52*att)*(.8+.0025*s.health)
 let capacity=Math.min(f.n,f.lines)*rate*(1+.33*Math.log1p(f.tech)+.15*Math.log1p(f.ops))*execution
 if(s.life)capacity*=Math.max(.1,1-((f.half||0)-(f.morale||0))/Math.max(1,f.n))
 let cost=input*s.p.cost*(1-.21*(1-Math.exp(-.32*f.ops-.26*f.ip)))*(s.weather<0?1.18:1)
 let channel=(1-f.web)*s.p.fee/100+f.web*.035
 let fixed=65+wage*f.n+14*f.lines+175*f.mgr+39*f.tech+35*f.ip+24*(f.products-1)+f.countries.length*96+f.web*92
 let paid=f.adUntil>=s.day?(f.adSpend||0):0
 if(s.life)fixed+=(f.nExtra||0)+(f.mgrExtra||0)+paid/30
 let reach=(.56+.008*f.rep)*(1+.27*(1-Math.exp(-f.fans/3400))+.055*Math.log(s.firms.length))*(1+.65*Math.log1p(f.ads))
 let demand=orders*s.p.demand*s.market*reach*Math.pow(f.price,-s.p.elasticity)*(1+.38*Math.log(f.products)+.52*f.countries.length+.2*Math.log1p(f.ip))*(1-f.rival)*(.94+s.skill*.0025)
 if(paid)demand*=1+(.45+.12*[1-f.web,f.rep/100,f.web][f.channel])*(1-Math.exp(-paid/2700))
 if(s.weather)demand*=s.weather>0?1.22:.74
 if(s.boost===i&&s.promo>s.day)demand*=s.lift
 if(s.rivals)demand=Math.min(demand,orders*s.p.demand*s.market*(1.85+.8*f.countries.length))
 return {capacity,cost,channel,fixed,demand,price:price*f.price,execution}
}
function tick(s){
 if(s.cash<0)return false
 let d=++s.day,r=c=>random(s.seed,d,c),shock=s.p.shock
 if(s.life)Life.daily(s)
 if(d%30===1){
  s.market=clamp(1+(s.market-1)*.73+(r(1)-.5)*.53*shock,.42,1.72)
  s.weather=r(2)<.18*shock?(r(3)<.55?-1:1):0
  if(s.weather)log(s,s.weather<0?'Supply squeeze · inputs +18%, demand −26% for 30 days':'Spending wave · demand +22% for 30 days')
 }
 if(s.offer&&d>s.offer.end)s.offer=null
 if(!s.firms[0].dormant&&!s.offer&&d%30===0&&r(5)<.32+s.skill*.003&&d>=s.promo){
  let i=Math.floor(r(6)*s.firms.length),f=s.firms[i],k=s.skill>=30&&r(7)<.33?'lab':f.countries.length?'export':f.stock>5?'bulk':'show'
  s.offer={i,k,end:d+35};log(s,offerNames[k]+' available · '+f.name)
 }
 for(let z=s.jobs.length-1;z>=0;z--)if(s.jobs[z].end===d)finish(s,s.jobs.splice(z,1)[0])
 if(s.rivals){
  competition(s)
  for(let k in s.rivals)for(let v of s.rivals[k])if(v.cash>0){
   v.cash+=v.daily
   if(v.cash<=0)log(s,sectors[k][0]+' · rival in distress')
  }
 }
 let pool=s.rivals&&s.firms.length>1?[]:null
 let att=free(s),idle=Math.max(0,s.effort-focus(s)-burden(s))
 s.health=clamp(s.health+.007*(clamp(110-5*(s.effort-idle)-3*focus(s),10,100)-s.health),0,100)
 let interest=s.debt*s.p.apr/36000,rent=passive(s)/30,wear=Math.max(0,s.plant-s.jobs.reduce((a,j)=>a+j.cap,0))*.10/360
 s.cash+=rent-interest-s.p.living/30;s.draws+=s.p.living/30;s.plant-=wear
 s.earnings+=rent-interest-wear;s.rent+=rent;s.interest+=interest;s.wear+=wear
 for(let i=0;i<s.firms.length;i++){
  let f=s.firms[i],e=economics(s,f,i,att)
  let need=Math.floor(e.demand*clamp(1+(r(12+f.k)-.5)*.81*shock,.1,3)+r(32+f.k))
  if(s.rivals){
   let base=sectors[f.k][4]*s.market*s.p.demand
   let domestic=Math.floor(1.85*base)
   let local=Math.min(need,pool?(pool[f.k]??domestic):domestic)
   if(pool)pool[f.k]=(pool[f.k]??domestic)-local
   need=local+Math.min(need-local,Math.floor(.8*base*f.countries.length))
  }
  f.bank+=e.capacity
  let made=Math.max(0,Math.min(Math.floor(f.bank),Math.ceil(e.demand*(1+f.goal)-f.stock),Math.floor(s.cash/e.cost)))
  f.bank%=1;f.stock+=made;f.value+=made*e.cost
  let sold=Math.min(f.stock,need),cogs=f.stock?f.value*(sold/f.stock):0,rev=sold*e.price,fee=rev*e.channel,over=e.fixed+f.value*.0006
  f.stock-=sold;f.value-=cogs
  let profit=rev-fee-over-cogs
  s.cash+=rev-fee-over-made*e.cost;s.earnings+=profit;s.revenue+=rev;s.unitCosts+=cogs;s.fees+=fee;s.fixed+=over
  f.made+=made;f.sold+=sold;f.requests+=need;f.profit+=profit;f.sales+=rev
  if(f.adUntil===d)f.adSpend=0
  f.ads*=.981;f.fans=f.fans*.997+sold*(.4+.45*f.web)
  f.rep=clamp(f.rep+.004*(60+s.skill*.14+f.ops*1.8-f.rep)-.21*(need-sold)/Math.max(1,need),5,100)
  if(!s.rivals)f.rival=clamp(f.rival+.009*((.055+.11*Math.log1p(f.ads)+.11*f.fans/(f.fans+2000)+.022*f.countries.length)/(1+.25*f.ip)-f.rival),0,.68)
 }
 if(s.track){
  let w=worth(s)
  s.peak=Math.max(s.peak,w);s.drawdown=Math.max(s.drawdown,(s.peak-w)/Math.max(1,s.peak))
 }
 if(s.life)Life.closeDay(s)
 if(s.cash<0){s.crises++;log(s,'Cash exhausted · trading suspended')}
 if(!s.fast&&d%30===0){
  let l=last(s),net=s.earnings-(l?.total||0)
  s.streak=net>0?s.streak+1:0;s.survived=s.cash>=0?s.survived+1:0
  s.history.push({day:d,total:s.earnings,net,worth:worth(s),cash:s.cash,sales:s.revenue})
  if(s.history.length>240)s.history.shift()
  log(s,'Month closed · '+(net<0?'loss ':'profit ')+'RM '+Math.round(Math.abs(net)).toLocaleString('en-US'))
 }
 return true
}
function run(s,n){while(n-->0&&tick(s)){}return s}
function action(s,o){
 if(o.type==='origin')return Life.origin(s,o.config)
 if(o.type==='extend'){
  if(!s.life||!Number.isInteger(o.months)||o.months<1||o.months>1200)return false
  s.life.limit+=30*o.months;return true
 }
 if(o.type==='life')return !!Life.quote(s,o.steps,true).a
 if(o.type==='scenario'){s.seed=o.seed;return true}
 if(o.type==='economy'){if(!s.rivals)evolve(s);return true}
 if(o.type==='time'){run(s,o.n);return true}
 if(o.type==='params'){Object.assign(s.p,o.p);log(s,'World assumptions updated');return true}
 if(o.type==='policy'){
  let f=s.firms[o.i];if(!f||o.effort<focus(s)||f.dormant)return false
  s.effort=o.effort;f.price=o.price;f.goal=o.goal;log(s,'Operating policy updated · '+f.name);return true
 }
 let a=choices(s,o.i).find(x=>x.id===o.id&&x.arg===o.arg)
 return !!a&&enact(s,{...a,name:o.name})
}
if(typeof module!=='undefined')module.exports={clamp,kite,regret,cloneMarkets,evolve,independent,markets,log,start,passive,run,tick,choices,action,enact,worth,inventory,credit,economics,autonomy,defaults,copy,random,params,limits,sectors,free,burden,focus}

// Two vendors choose low/high quotes. Probabilities x and y refer to the low quote.
// Cogentic (2026), Lemma 2.3. Intersect the eight linear constraints at fixed x.
function regret(R,C,x,y){
 const r0=y*R[0]+(1-y)*R[1],r1=y*R[2]+(1-y)*R[3]
 const c0=x*C[0]+(1-x)*C[2],c1=x*C[1]+(1-x)*C[3]
 return {a:Math.max(r0,r1)-x*r0-(1-x)*r1,b:Math.max(c0,c1)-y*c0-(1-y)*c1,row:+(r0>=r1),col:+(c0>=c1)}
}
function kite(R,C,prior=.5,target=.5){
 const e=.2
 for(let x of [prior,.5,1,0,.25,.75]){
  let lo=0,hi=1,c0=x*C[0]+(1-x)*C[2],c1=x*C[1]+(1-x)*C[3]
  for(let i=0;i<2;i++)for(let j=0;j<2;j++)for(let w of [.2,.8]){
   let left=w*(i-x)*(R[1]-R[3])+(1-w)*j*(c0-c1)
   let slope=w*(i-x)*(R[0]-R[2]-R[1]+R[3])-(1-w)*(c0-c1)
   if(slope>0)hi=Math.min(hi,(e-left)/slope)
   else if(slope<0)lo=Math.max(lo,(e-left)/slope)
   else if(left>e)lo=2
  }
  if(lo>hi)continue
  let y=clamp(target,lo,hi),d=regret(R,C,x,y),before=Math.max(d.a,d.b)
  if(d.a>e)x+=(1-e/d.a)*(d.row-x)
  else if(d.b>e)y+=(1-e/d.b)*(d.col-y)
  d=regret(R,C,x,y)
  if(Math.max(d.a,d.b)<=e+1e-9)return {x,y,before,gap:Math.max(d.a,d.b),method:'kite'}
 }
 // No grid certificate. Enumerate pure equilibria, otherwise solve both indifference equations.
 for(let x=0;x<=1;x++)for(let y=0;y<=1;y++){
  let d=regret(R,C,x,y)
  if(Math.max(d.a,d.b)<1e-10)return {x,y,gap:0,method:'pure'}
 }
 let x=(C[3]-C[2])/(C[0]-C[1]-C[2]+C[3]),y=(R[3]-R[1])/(R[0]-R[1]-R[2]+R[3]),d=regret(R,C,x,y)
 return {x,y,gap:Math.max(d.a,d.b),method:'mixed'}
}
function normalize(a){
 let l=Math.min(...a),span=Math.max(...a)-l
 return a.map(v=>span?(v-l)/span:0)
}
function rivalRound(s,k,pair,ours){
 let [,base,unit,,orders]=sectors[k],t=s.day
 const draw=(i,j)=>random(s.seed,t,7000+k*40+i*10+j)
 const quotes=[.9,1.16],volume=orders*s.p.demand*s.market*(s.weather<0?.74:s.weather?1.22:1)
 let attractiveness=ours.reduce((v,f)=>v+(.5+f.rep/105+.15*f.web+.13*Math.log1p(f.ip))/f.price**1.6,0)
 for(let i=0;i<2;i++){
  let b=pair[i]
  if(b.cash<=0){
   b.cap=0;b.move='Distressed'
   if(draw(i,0)<.09){
    Object.assign(b,vendor(k,i));b.move='New entrant';b.generation=t
    log(s,sectors[k][0]+' · new competitor entered')
   }
   continue
  }
  let options=[['Hold',0,.24],['Advertise',1800,attractiveness*.28],['Expand',6200,b.fill>.85?.9:.08],['Automate',8400,.42/(1+b.tech)],['Optimise',3900,.48/(1+b.ops)]]
  let choice=options.filter(a=>a[1]<b.cash*.42).map(([m,c,w],j)=>({m,c,z:w*(.15+draw(i,j+1))})).sort((a,b)=>b.z-a.z)[0]
  b.ads*=.55;b.move=choice.m
  b.cash-=choice.c
  if(choice.m==='Advertise')b.ads+=.65
  if(choice.m==='Expand')b.cap+=orders*.14
  if(choice.m==='Automate')b.tech++
  if(choice.m==='Optimise')b.ops++
 }
 function appeal(b,p){return b.cap>0?(1+.24*b.ads+.12*Math.log1p(b.tech))/p**2.7:0}
 function payoff(b,p,other,q){
  let pull=appeal(b,p),qty=Math.min(b.cap*(1+.19*Math.log1p(b.tech)),volume*2*pull/(.75+pull+appeal(other,q)+attractiveness))
  let profit=qty*(base*p*.88-unit*s.p.cost*(.83+.17/(1+b.ops)))-(b.cap?base*(b.cap*.22+orders*.028)+26*b.tech:0)
  return {profit,qty}
 }
 let [a,b]=pair,R=[],C=[]
 for(let p of quotes)for(let q of quotes){
  R.push(payoff(a,p,b,q).profit);C.push(payoff(b,q,a,p).profit)
 }
 let mix=s.fixedQuote?{x:.5,y:.5,gap:null,method:'coin'}:kite(normalize(R),normalize(C),a.prob,b.prob)
 a.prob=mix.x;b.prob=mix.y
 a.price=quotes[+(draw(0,7)>mix.x)];b.price=quotes[+(draw(1,7)>mix.y)]
 let pressure=0
 for(let i=0;i<2;i++){
  let v=pair[i],z=pair[1-i],out=payoff(v,v.price,z,z.price)
  v.fill=out.qty/Math.max(.01,v.cap*(1+.19*Math.log1p(v.tech)))
  v.gap=mix.gap;v.method=mix.method
  v.daily=out.profit
  pressure+=appeal(v,v.price)*Math.min(1.5,v.cap/orders*2)
 }
 for(let f of ours)f.rival=clamp(.115*(pressure-1.35)+.09*(ours.length-1)+.025*f.countries.length,0,.65)/(1+.22*f.ip)
}
function vendor(k,i){
 return {cash:28000,price:1,cap:sectors[k][4]*(.43+i*.1),tech:0,ops:0,ads:0,fill:.6,prob:i?.35:.65,daily:0,move:'Opening'}
}
function evolve(s){
 s.rivals={}
 competition(s,true)
 return s
}
function competition(s,force=false){
 for(let f of s.firms){
  let k=f.k
  if(!s.rivals[k])s.rivals[k]=[vendor(k,0),vendor(k,1)]
  else if(!force&&s.day%30!==1)continue
  if(s.rivals[k][0].quoted===s.day&&!force)continue
  rivalRound(s,k,s.rivals[k],s.firms.filter(b=>b.k===k))
  s.rivals[k][0].quoted=s.day
 }
}
function cloneMarkets(s){
 if(!s.rivals)return
 let r={}
 for(let k in s.rivals)r[k]=s.rivals[k].map(b=>({...b}))
 return r
}
