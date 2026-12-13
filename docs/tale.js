// Compact story records reference command offsets. Only the game commits transactions.
if(typeof module!=='undefined')Object.assign(globalThis,{Intelligence:require('./intelligence')})
const Tale=(()=>{
const I=Intelligence
const rm=x=>'RM'+Math.round(Math.abs(x)).toLocaleString('en-US')
const n=x=>Math.round(x*10)/10,per=x=>Math.round(x*100)+'%'
const period=d=>d===90?'Three months later':d===1?'The next day':d===30?'One month later':d%30===0?d/30+' months later':d+' days later'
const month=d=>'January February March April May June July August September October November December'.split(' ')[Math.floor(d/30)%12]+' '+(2027+Math.floor(d/360))
const sample=(s,x,list)=>list[Math.floor(random(s.seed,s.day,25000+x)*list.length)]
const crisis=s=>s.cash<0
const units=(f,q)=>f.k?(q===1?'unit':'units'):q===1?'abaya':'abayas'
const head=f=>f.n+f.mgr
const idle=()=>({i:0,id:'wait',label:'Hold course',arg:null,cost:0,load:0,days:0,risk:0})
const kind=a=>a.type==='policy'?(a.label.startsWith('Work')?'hours':'price'):a.id
const net=f=>f.price*(1-f.channel)-f.cost
const prof=p=>Math.abs(p)<.5?'broke even':p>0?'earned '+rm(p)+' in profit':'lost '+rm(p)
const delta=(a,b)=>Math.abs(a-b)<.5?'held steady at '+rm(b):(b>a?'rose':'fell')+' from '+rm(a)+' to '+rm(b)
function chapter(s){
 let v=I.snapshot(s)
 if(crisis(s))return 'A second chance'
 if(s.cash<18000||s.history.at(-1)?.net<0)return 'Weathering the storm'
 if(s.day>=7200&&v.wealth>0&&v.autonomy>=.7)return 'A lasting legacy'
 if(v.freedom>=1&&v.autonomy>=.75)return 'Time of your own'
 if(s.firms.length>1||v.reach)return 'Beyond the workshop'
 if(v.autonomy>=.55||v.tech>=2)return 'Letting go'
 if(s.streak>=3||v.wealth>=s.base+50000)return 'Building momentum'
 return s.day<360?'The beginning':'Finding your way'
}
function home(s){
 let f=s.firms[0]
 return {when:month(s.day),body:`You own Arabista, a small abaya workshop. You have ${head(f)===3?'three':head(f)} employees and ${rm(s.cash)} in cash. Almost everything still depends on you.`}
}
function frame(t,s,type,at,title,body,art,extra={}){
 let v=t.story
 let f={type,day:s.day,...(s.life?{age:Math.floor(s.life.age/12),limit:s.life.limit,gen:s.life.gen}:{}),at,end:t.ops.length,chapter:chapter(s),title,body,art,cash:s.cash,wealth:worth(s),...extra}
 v.frames.push(f);v.through=f.end;v.pos=v.frames.length-1
 return f
}
function init(t,s,auto=false){
 t.story={frames:[],pos:0,through:t.ops.length,auto,rate:1}
 return situation(t,s)
}
const offerBenefit=a=>({show:'A live showcase could double demand for twelve days.',bulk:'A wholesale preview could lift demand for a month.',lab:'A successful trial would bring new skills and automation.',export:'A pop-up could reach new buyers for 25 days.'}[a.arg])
function situation(t,s){
 let at=t.ops.length
 if(crisis(s))return frame(t,s,'crisis',at,'The doors stay shut',`You’re short of ${rm(s.cash)}. Trading has stopped. You can try to free up cash or take on more debt. How will you cover the gap?`,'rain')
 if(s.life){
  let scene=Life.context(s)
  if(scene)return frame(t,s,'situation',at,...scene)
 }
 let f=s.firms[0],v=economics(s,f,0),d=n(v.demand),cap=n(v.capacity),a=s.history.at(-1),p=s.history.at(-2)
 let frames=t.story.frames,notes=frames.slice().reverse().find(x=>x.results&&x.day===s.day&&x.end===at)?.results,pool=[]
 let add=(title,body,art)=>pool.push([title,body,art])
 if(s.cash<20000)add('The next bills',`You have ${rm(s.cash)} left in cash. Wages alone at ${f.name} come to ${rm((sectors[f.k][5]*f.n+175*f.mgr+(f.nExtra||0)+(f.mgrExtra||0))*30)} a month. How much can you afford to tie up now?`,'rain')
 else if(net(v)<0)add('Losing on every sale',`At today’s price, each sale at ${f.name} leaves you about ${rm(net(v))} short after materials and fees, even before wages. More orders would deepen the loss.`,'rain')
 else if(free(s)<.78)add('One person, too many jobs',`You’ve set aside ${s.life?Math.min(s.effort,Life.room(s)):s.effort} hours a day. Between ongoing projects and supervising your team, you need about ${n(focus(s)+burden(s))}. Something has to give.`,'rain')
 // A persistent problem need not be the whole story every quarter.
 if(!pool.length||frames.slice(-6).some(x=>x.title===pool[0][0])){
  if(s.firms.length>1){
   let other=s.firms.slice(1).sort((x,y)=>x.profit-y.profit)[0]
   let z=economics(s,other,s.firms.indexOf(other))
   add('A look beyond Arabista',`Since it joined your group, ${other.name} has ${prof(other.profit)} from operations. It has ${head(other)} people on the payroll and can handle about ${n(z.capacity)} units a day.`,'city')
  }
  if(notes?.cheaper&&notes.atFirm===0)add('A rival cuts its price',`One of your competitors now charges ${rm(notes.cheaper)}. Your own price is ${rm(v.price)}. Cutting yours could attract buyers, but you’d keep less on each sale.`,'shop')
  if(s.weather<0)add('A squeeze on both sides',`There’s less demand and input costs are up. Making one abaya now costs about ${rm(v.cost)}. You still have ${head(f)} people on the payroll.`,'rain')
  if(notes?.missed>Math.max(4,notes?.requests*.05)&&notes.atFirm===0)add('Orders you had to turn away',`${f.name} missed ${notes.missed.toLocaleString('en-US')} out of ${notes.requests.toLocaleString('en-US')} orders over the last ${notes.span} days. ${d<cap?'The rush has eased. How much would you spend to be ready if it returns?':'A bigger team might help, but every new hire adds to payroll.'}`,'parcels')
  if(d>cap)add('More orders than hands',`Your team can make about ${cap} abayas a day. At today’s price, you could sell around ${d}. Do you make room for more work or earn more from each piece?`,'work')
  if(cap>d)add('Room for more orders',`Your workshop can make about ${cap} abayas a day. At ${rm(v.price)} each, you expect buyers for about ${d}. You still pay the whole team on quiet days.`,'shop')
  if(s.offer&&s.offer.i===0&&s.day>0){
   let q=choices(s).find(x=>x.id==='offer')
   if(q&&!q.locked)add('A window opens',`${q.label} is available at ${f.name} for ${rm(q.cost)}. ${offerBenefit(q)} You have until ${1+s.offer.end%30} ${month(s.offer.end)} to say yes.`,'shop')
  }
  if(p&&a&&Math.abs(a.net-p.net)>=500)add(a.net>p.net?'A better month':'A change in the books',`Two months ago you ${prof(p.net)}. Last month you ${prof(a.net)}. You have ${rm(s.cash)} in cash as you weigh your next move.`,a.net<0?'rain':'parcels')
  if(f.lines>f.n)add('An empty workstation',`You’ve equipped ${f.lines} workstations at ${f.name}, but only ${f.n} people can use them at once. A new tailor costs ${rm(sectors[f.k][5])} a day in wages.`,'work')
  if(s.firms.length>1)add('One pair of hands',`You now own ${s.firms.length} businesses. They share the same ${rm(s.cash)} in cash and the same ${s.effort} hours of your day. Which one needs you most?`,'city')
  if(f.web<.5&&s.day>0)add('Who owns the relationship?',`About ${per(1-f.web)} of your sales at ${f.name} go through other platforms. ${s.p.fee>3.5?'You pay less in fees when buyers come to you directly.':'Running a store of your own comes with support costs.'}`,'shop')
  if(f.tech>0)add('A quieter workshop',`You’ve added automation at Arabista. It costs ${rm(39*f.tech*30)} a month to run. Your team now has the capacity to make about ${cap} abayas a day.`,'tech')
  if(f.countries.length)add('Beyond Malaysia',`Arabista now serves ${f.countries.length===1?f.countries[0]:f.countries.length+' overseas markets'}. Reaching those buyers costs ${rm(f.countries.length*96*30)} a month, even when orders slow down.`,'port')
  if(s.debt>0)add('A balance still due',`You owe ${rm(s.debt)}. At today’s rate that costs about ${rm(s.debt*s.p.apr/1200)} a month in interest. Money spent repaying it can’t fund another project.`,'begin')
  add('The next move',`${f.name} can make about ${cap} pieces a day. You have ${rm(s.cash)} in cash. Where could that money make the most difference?`,f.tech?'tech':'work')
 }
 let used=new Set(frames.slice(-12).map(z=>z.title)),[title,body,art]=pool.find(x=>!used.has(x[0]))||pool.find(x=>x[0]!==frames.findLast(z=>z.type==='situation')?.title)||pool[0]
 return frame(t,s,'situation',at,title,body,art)
}
function moves(s,t){
 if(crisis(s))return choices(s).filter(a=>!a.locked&&a.cost<0)
 let f=s.firms[0],v=economics(s,f,0),b=t.pilot
 let all=s.firms.flatMap((z,i)=>choices(s,i).filter(a=>!a.locked&&(!i||!['Capital','Knowledge','Ventures','Acquisitions'].includes(a.group))))
 let policies=I.available(s,I.priorities(s,b.person,b.seed),[]).filter(o=>o.type==='policy')
 let prices=policies.filter(a=>!a.i&&kind(a)==='price')
 let up=prices.filter(a=>a.price>f.price).sort((a,b)=>a.price-b.price)[0]
 let down=prices.filter(a=>a.price<f.price).sort((a,b)=>b.price-a.price)[0]
 let last=t.story.frames.at(-1),hot=v.demand>v.capacity||last.title==='Orders you had to turn away'
 let poor=s.cash<20000,busy=free(s)<.78||s.health<56
 let price=(hot||net(v)<0?up:down)||up||down
 let keys=poor?['sell','reduce','loan','price','ops']:busy?['mgr','rest','auto','hours','ops']:
  last.title==='One pair of hands'?['mgr','hours','auto','ops']:
  last.title==='A balance still due'?['pay','asset','web','price']:
  last.title==='Who owns the relationship?'?['web','ads','new','price']:
  hot?[f.n<f.lines?'hire':'ops','price','auto','line','learn']:['ads','price','new','web','care']
 if(last.title==='A window opens')keys.unshift('offer')
 if(last.title==='An empty workstation')keys.unshift('hire')
 if(net(v)<0)keys=['price','ops','web','reduce']
 if(!poor&&!busy&&!hot&&s.day&&s.cash>95000&&s.day%270===0)keys.splice(2,0,s.firms.length<2?'launch':'world')
 if(!poor&&!busy&&!hot&&s.day&&s.day%270===180)keys.splice(2,0,'mgr')
 let list=all.concat(policies),seen=new Set(t.pilot.entries.slice(-2).map(e=>e.key)),featured=[]
 for(let key of [...keys,'learn','line','ads','web','auto','new','pay','care','hire']){
  let opts=list.filter(x=>kind(x)===key&&!x.i)
  let a=key==='price'?price:opts[Math.floor(random(s.seed,s.day,key.charCodeAt(0))*opts.length)]
  if(a&&!featured.includes(a)&&!(seen.has(a.id)&&['mgr','ads','loan','reduce','line','new'].includes(a.id)))featured.push(a)
  if(featured.length===3)break
 }
 if(s.life){
  let f=s.firms[0],l=s.life
  let extras=Life.options(s)
  let preferred=f.dormant?['studio','time','rent']:l.building?['marketing','time']:l.goal===4?['election','serve']:l.goal===3?['travel','rent']:l.goal===5?['mentor','school']:l.goal===2?['school','time']:s.day%180===0?['school','travel','time']:['serve','rent']
  let pick=preferred.map(k=>extras.find(x=>x.steps[0].k===k)).filter(Boolean)
  if(f.dormant)featured=[...pick,...featured].slice(0,3)
  else if(pick.length)featured.splice(2,1,pick[0])
  return [...featured,idle(),...list.filter(x=>!featured.includes(x))]
 }
 return [...featured,idle(),...list.filter(x=>!featured.includes(x))]
}
function describe(s,a){
 if(a.type==='life')return Life.describe(s,a)
 let f=s.firms[a.i],k=kind(a),v=economics(s,f,a.i),higher=a.price>f.price,name=f.name
 let cut=k==='price'?rm(sectors[f.k][1]*a.price):''
 let sector=sectors[a.arg]?.[0]||'a new industry'
 let map={
 price:[(higher?'Raise':'Lower')+' the price to '+cut,higher?'More per sale, fewer potential buyers':'Reach more buyers, keep less per sale','shop',`You change the price at ${name} from ${rm(v.price)} to ${cut}. ${higher?'You could earn more on each sale, but some buyers may walk away.':'You hope to reach more buyers, even if it means keeping less on each sale.'}`],
 hours:[`Work ${a.effort} hours a day`,a.effort>s.effort?'More time for the business':'Less time to supervise the team','begin',`You set aside ${a.effort} hours a day for your businesses. ${a.effort>s.effort?'That gives you more time to supervise work, at a possible cost to your wellbeing.':'That leaves more time for yourself, but the team may have to cope with less help.'}`],
 wait:[s.life&&Life.left(s)<90?'Wait until the review':'Give it three months','No new spending commitments','begin','You leave things as they are for another three months. Existing bills still come due, but you keep your options open.'],
 ops:['Improve the workflow','Make more with less waste','work','You reorganise the work at '+name+'. If it works, each person could produce more and each piece would cost less to make.'],
 line:[f.k?'Add two workstations':'Expand the workshop','Two extra stations still need people','work','You order two more workstations for '+name+'. The extra space will only help once there are enough people to use it.'],
 hire:[f.k?'Hire a specialist':'Hire a tailor',rm(sectors[f.k][5])+' more in daily wages','work','You set out to hire another person for '+name+'. Extra hands could lift output if there’s a station available.'],
 mgr:['Bring in a manager','Delegate work for RM175 a day','work','You look for a manager at '+name+'. An extra salary could free you to work on something beyond the daily routine.'],
 unmanage:['Cut a management role','Save wages, take back supervision','rain','You remove a management position at '+name+'. You’ll pay less in wages and have to do more of the supervising yourself.'],
 reduce:['Reduce the team','Lower wages, less room to grow','rain','You let one employee go at '+name+'. Payroll falls, but the smaller team has less room to handle a rush.'],
 auto:['Automate part of the work','More output, extra running costs','tech','You invest in automation at '+name+'. The aim is to get more work through the same team with less help from you.'],
 ip:['Build your own technology','Lower costs if the research works','tech','You fund new technology at '+name+'. It could cut costs and help the business hold its ground against competitors.'],
 learn:['Study business systems','Time away from your daily work','begin','You make time to study how businesses run. New skills could lower the odds of future projects going wrong across your companies.'],
 rest:['Take a short break','Two weeks with less supervision','rest','You make room for two weeks away from some of your duties. It’s a chance to recover, though your team will have less of your time.'],
 ads:['Run a campaign','Bring in buyers while attention lasts','shop','You book a campaign for '+name+'. You hope to bring in more customers while the attention lasts.'],
 web:['Grow your own store','Sell directly and pay for support','shop','You invest in selling directly to customers at '+name+'. Your store will need more support, but you’ll depend less on other platforms.'],
 new:['Launch a new product','Attract buyers, add overhead','parcels','You back a new product at '+name+'. It could give buyers a reason to come back. A bigger range will cost more to run.'],
 care:['Improve customer care','Work to rebuild trust','shop','You decide to improve service at '+name+'. Winning back customers’ trust could bring in more orders over time.'],
 world:['Enter '+a.arg,'Reach buyers abroad at a cost','port','You set your sights on '+a.arg+' for '+name+'. A new market could mean more orders, along with extra work and delivery costs.'],
 buy:['Acquire in '+sector,'Take over an established business','city','You make a bid for a business in '+sector.toLowerCase()+'. It comes with a team, but bringing the businesses together could go wrong.'],
 launch:['Start in '+sector,'Build a company from scratch','city','You put money into a new '+sector.toLowerCase()+' company. If it opens, it will need its own people and share your cash.'],
 pay:['Pay down debt','Reduce what you owe, keep less cash','begin','You put '+rm(a.cost)+' toward your debt. That leaves less cash to invest today'+(s.p.apr?' but cuts the interest bill.':'.')],
 loan:['Draw on your credit','Add to your outstanding debt','rain','You borrow '+rm(a.cost)+' to give yourself more room to pay the bills. You’ll still owe the bank until you repay it.'],
 rescue:['Restructure the business','Emergency debt hurts your reputation','rain','You borrow emergency funds. Your companies take a hit to their reputations.'],
 sell:[a.arg==='bulk'?'Sell half your property':'Sell some property','Take a 5% loss to free up cash','rain','You sell property for '+rm(a.cost)+'. You give up some rental income and accept less than its book value.'],
 asset:[a.arg==='bulk'?'Invest half your cash':'Buy rental property','Earn rent, tie up cash','city','You move '+rm(a.cost)+' into rental property. Rent could help cover your living costs even in a quiet month.'],
 offer:[a.label,'A short-lived opportunity',a.arg==='lab'?'tech':'shop','You take up the invitation at '+name+'. '+offerBenefit(a)]
 }
 let [title,hint,art,reason]=map[k]
 if(f.k&&['work','parcels','shop','tech'].includes(art))art='city'
 let cost=a.cost?(a.cost<0?'+':'')+rm(a.cost):''
 return {title,hint,art,reason,cost,k}
}

// Optional context comes from the evaluated paths. Estimates are never recorded as results.
function proposal(t,s,r,player=false){
 let a=r.action,z=describe(s,a),k=z.k
 let title={price:a.price>s.firms[a.i].price?'A higher price tag':'A smaller price tag',ops:'A new way to work',line:'Room to grow',mgr:'Sharing the load',hire:'Another pair of hands',rest:'A moment to breathe',auto:'A different kind of help',wait:'Time to wait',web:'A shop of your own',world:'A step into '+a.arg,asset:'Income beyond the business',pay:'A lighter debt',learn:'Back to learning',new:'A wider range',ads:'Getting the word out',care:'Winning back trust',ip:'An idea of your own',buy:'A seat at another table',launch:'A second line of work'}[k]||z.title
 let body=z.reason
 if(a.days)body+=sample(s,67,[' You commit '+rm(a.cost)+' for a '+a.days+'-day project.',' It costs '+rm(a.cost)+' up front. You’ll know in '+a.days+' days if it worked.',' You set aside '+rm(a.cost)+' and '+a.days+' days to try it.'])
 if(!player){
  let f=s.firms[a.i],v=economics(s,f,a.i)
  if(k==='price'){
   let test=economics(s,{...f,price:a.price},a.i)
   if(n(test.demand)!==n(v.demand))body=`You choose a price of ${rm(test.price)} at ${f.name}. At that price you’d expect about ${n(test.demand)} orders a day instead of ${n(v.demand)}. `+(a.price>f.price?'You’re betting the extra income per sale will be worth losing some buyers.':'You hope the extra sales will make up for keeping less on each one.')
  }
  let scene=t.story.frames.at(-1)?.title
  if(k!=='offer'&&scene==='A window opens'&&s.offer&&s.offer.end<s.day+90)body='You let the offer pass. '+body
  else if(k!=='web'&&scene==='Who owns the relationship?')body='The store can wait. '+body
  else if(scene==='One person, too many jobs'&&!['mgr','auto','hours','reduce','ops','rest'].includes(k))body='Despite the pressure on your time, you make another call. '+body
  if(k==='wait'&&r.alternatives?.length)body+=' For now, the other plans looked less promising.'
  else if(r.risk>=.25)body+=' In some of the futures you tested, you ran out of cash.'
  else if(k==='ads'&&v.demand<v.capacity)body='There’s room for another '+n(v.capacity-v.demand)+' orders a day at '+f.name+'. You spend '+rm(a.cost)+' on a campaign to bring in new customers while you have the capacity.'
  else if(k==='mgr'&&burden(s)>=5)body='Supervising your businesses takes about '+n(burden(s))+' hours a day. You spend '+rm(a.cost)+' to find a manager at '+f.name+'. It could free up some of your day, at the cost of another salary.'
  else if(k==='web'&&s.p.fee>3.5)body='You’re paying '+n(s.p.fee)+'% in platform fees. You put '+rm(a.cost)+' into selling directly to customers at '+f.name+'. If it works, more orders will cost just 3.5% in fees.'

 }
 if(a.days&&a.risk>=.15&&!(r.risk>=.25)&&body.split(' ').length<47)body+=' It might not pay off.'
 if(s.life&&a.type==='life'){
  title=z.title
  body=z.reason
  if(a.days)body+=' Allow '+a.days+' days.'
  if(a.risk)body+=' The chance of a setback is '+per(a.risk)+'.'
 }
 if(s.life&&k==='wait'&&Life.left(s)<90){title='Hold steady';body='You leave existing commitments in place until this chapter ends. Regular bills still fall due.'}
 let at=t.ops.length,rec=frame(t,s,'decision',at,title,body,z.art,{player,key:I.code(a)})
 if(s.life){
  rec.action=copy(a)
  if(a.cost)rec.changes=[[a.steps?.length>1?'Net cash upfront':a.cost<0?(k==='loan'?'Borrowing':'Cash in'):'Cash upfront',Math.round(-a.cost),'RM']]
  if(a.days)rec.changes=[...(rec.changes||[]),['Time needed',a.days,'days']]
 }
 if(!player)rec.why=I.explain(s,r)
 return rec
}
function choice(t,s,a,alternatives){
 let z=describe(s,a),r={action:a,name:z.title,aim:'Your choice',root:0,cycles:0,n:0,depth:0,path:[z.title]}
 r.playerNotes=[t.story.frames.at(-1).body,'',alternatives.filter(o=>I.code(o)!==I.code(a)).map(o=>describe(s,o).title).join(' · '),z.title,z.reason,a.days?z.cost+' upfront · '+a.days+' days · '+per(a.risk)+' chance of failure':z.hint]
 return r
}
function settlement(s,x,art){
 let f=s.firms[x.i],name=f.name
 if(x.fail){
  let loss=x.cost-x.cap*.6
  return ['It didn’t work out',`The project at ${name} failed. ${x.cap?'Selling the equipment brought back '+rm(x.cap*.6)+'. ':''}You lost ${rm(loss)} on the attempt.`,'rain']
 }
 let outcome={
  ops:['A smoother working day','The new workflow is in place at '+name+'. Your people can now do more per shift, with less spent on inputs.'],
  line:['Two more workstations',`${name} has ${f.lines} stations for ${f.n} people on production. ${f.lines>f.n?'Some stations still need people to run them.':'Your team can put them to work.'}`],
  mgr:['Someone to share the load','A manager has joined '+name+'. There’s now less for you to supervise personally and another RM175 a day in wages.'],
  hire:['A new face at work',`The new hire has started at ${name}. You now have ${f.n} people for ${f.lines} workstations.`],
  auto:['The machines are running',`Automation is up and running at ${name}. Your workers can do more per shift, and running the new system costs RM39 a day.`],
  ip:['An idea made real',`Your team at ${name} has developed its own technology. It lowers production costs and helps protect your share of the market.`],
  learn:['A little wiser','You finished studying business systems. Your knowledge now stands at '+Math.round(s.skill)+' out of 100.'],
  rest:['Back at the helm','Your break is over. Your wellbeing is now '+Math.round(s.health)+' out of 100.'],
  ads:['The campaign went live','Your campaign at '+name+' ran. The boost in attention fades with time.'],
  web:['Closer to your customers',`At ${name}, about ${per(f.web)} of sales now come through your own store. You pay RM3.50 in fees for every RM100 of those sales.`],
  new:['Ready for customers',`${name} now offers ${f.products} products. The wider range costs an extra RM24 per day to manage.`],
  care:['A chance to rebuild trust','The customer service work is complete at '+name+'. Your reputation now stands at '+Math.round(f.rep)+' out of 100.'],
  buy:['The deal went through','You’ve acquired a business in '+(sectors[x.arg]?.[0]||'another sector').toLowerCase()+'. Your group now has '+s.firms.length+' companies.'],
  launch:['Open for business','Your new '+(sectors[x.arg]?.[0]||'').toLowerCase()+' company has opened. You now own '+s.firms.length+' businesses.'],
  world:['Hello, '+x.arg,'You’ve taken '+name+' into '+x.arg+'. Reaching buyers there adds RM96 a day to your costs.'],
  offer:['A chance taken',x.arg==='lab'?'The research partnership came through. You gained an automation upgrade and a chance to build your skills.':x.label+' went ahead at '+name+'. The lift in demand was temporary.']
 }[x.id]
 return [outcome[0],outcome[1],!f.k&&['hire','ops','ads'].includes(x.id)?'parcels':art]
}
function receipt(s,t,r,old,e,j,player){
 let a=r.action,z=describe(old,a),f=old.firms[a.i],g=s.firms[a.i],span=s.day-old.day
 let before=economics(old,f,a.i),after=economics(s,g,a.i),sold=g.sold-f.sold,requests=g.requests-f.requests
 let m=s.earnings-old.earnings,missed=requests-sold
 let price=s.rivals?.[f.k]?.find((v,i)=>v.cash>0&&old.rivals?.[f.k]?.[i]?.cash>0&&v.price<old.rivals[f.k][i].price)
 let q={atFirm:a.i,sold,requests,missed,span,profit:m,draws:s.draws-old.draws,cheaper:price?price.price*sectors[f.k][1]:0,oldCash:old.cash,oldWorth:worth(old),oldLoad:burden(old),load:burden(s)}
 let extra={results:q,review:j,player,elapsed:period(span),move:a.steps?.length>1?a.label:z.title}
 let job=s.receipts.find(x=>x.id===a.id&&x.i===a.i&&a.arg===x.arg)
 let title,body,art=z.art
 if(s.life&&a.type==='life'){
  ;[title,body,art]=Life.outcome(s,old,a)
 }else if(job){
  ;[title,body,art]=settlement(s,job,art)
 }else if(a.days){
  title='Work unfinished';body='The project at '+f.name+' is still underway. The money has been committed, and the result is still uncertain.'
 }else if(z.k==='price'){
  title=missed>0?'Some orders slipped away':sold===0?'A quiet counter':sample(s,41,['What customers paid','The orders came in','At the new price'])
  body=`At ${rm(after.price)} each, ${f.name} sold ${sold.toLocaleString('en-US')} ${units(f,sold)} in ${span} days.`
  if(missed>0)body+=' You couldn’t fill '+missed.toLocaleString('en-US')+' more orders.'
  else if(requests>0)body+=' You filled every order.'
  art=f.k?'city':sold?'parcels':'shop'
 }else if(z.k==='hours'){
  title=s.effort<old.effort?'A shorter working day':'Time on the job'
  body=`You set aside ${s.effort} hours a day, up against ${n(burden(s)+focus(s))} hours of work. Your wellbeing ${Math.round(s.health)===Math.round(old.health)?'held at '+Math.round(s.health):'moved from '+Math.round(old.health)+' to '+Math.round(s.health)} out of 100.`
  art=s.effort<old.effort&&!crisis(s)?'rest':'begin'
 }else if(z.k==='wait'){
  title=m<0?'The cost of waiting':sample(s,30,['Time did the talking','Business as usual','Another season'])
  body=`You made no new commitments. Over ${span} days, ${g.name} filled ${sold.toLocaleString('en-US')} of ${requests.toLocaleString('en-US')} orders.`
  art=g.k?'city':m<0?'rain':'parcels'
 }else if(['loan','pay'].includes(z.k)){
  title=s.debt===0?'The debt is gone':'The balance you owe'
  body=`Your debt ${delta(old.debt,s.debt)}. You paid ${rm(s.interest-old.interest)} in interest over the next ${span} days.`
 }else if(['asset','sell'].includes(z.k)){
  title='What the property brought in'
  body=`You now hold ${rm(s.assets)} in property. It brought in ${rm(s.rent-old.rent)} in rent over ${span} days, before interest.`
 }else{
  title='A smaller team';body=`${f.name} now has ${head(g)} employees, down from ${head(f)}. The business needs about ${n(burden(s))} hours of your supervision a day across all companies.`
 }
 let financial=sample(s,10,['Across the business, you '+prof(m)+' over this period.','You '+prof(m)+' overall during these '+span+' days.','In all, you '+prof(m)+' over these '+span+' days.'])
 let change=''
 if(job&&!job.fail&&z.k==='ops'&&n(before.capacity)<n(after.capacity))change=`Daily capacity rose from about ${n(before.capacity)} to ${n(after.capacity)} pieces.`
 if(job&&!job.fail&&['mgr','auto'].includes(z.k)&&n(q.load)<n(q.oldLoad))change=`Your daily supervision fell from about ${n(q.oldLoad)} hours to ${n(q.load)}.`
 if(crisis(s)){title='Out of cash';art='rain';financial='Trading stopped after '+span+(span===1?' day':' days')+' with a cash shortfall of '+rm(s.cash)+'.'}
 else if(m>=.5&&q.draws-m>=1)financial=(change?change+' ':'')+`You earned ${rm(m)} in profit, but living costs came to ${rm(q.draws)}. Your net worth fell by ${rm(q.oldWorth-worth(s))}.`
 else if(change)financial=change+(m<-.5?' Even so, you lost '+rm(m)+' overall.':'')
 else if(job?.fail&&m>.5)financial='Even after that loss, you made '+rm(m)+' in total profit over these '+span+' days.'
 else if(m<-.5)financial='You lost '+rm(m)+' overall during these '+span+' days.'
 else if(s.cash<old.cash&&m>0)financial='You made '+rm(m)+' in profit, yet cash fell by '+rm(old.cash-s.cash)+'.'
 if(s.life){
  let pay=s.life.earned-old.life.earned
  if(pay>0&&!crisis(s))financial='You earned '+rm(pay)+' from employment. Household spending came to '+rm(q.draws)+'. Your net worth '+delta(q.oldWorth,worth(s))+'.'
  extra.changes=Life.deltas(s,old,a)
  extra.salary=pay
  if(z.k==='wait'&&f.dormant&&!crisis(s)){title=pay?'Another payday':'Holding off';body='You let this period pass without opening a workshop.'}
  if(crisis(s)&&a.type==='life')body='The commitment was made, but you ran out of money before the next review.'
  if(a.type==='life'&&a.steps.length>1&&a.label.length>112)extra.move=a.steps.length+' actions · Details for your full plan'
  if(z.k==='wait'&&span<90)extra.move='Hold steady'
 }
 if(!crisis(s)&&m<0&&['begin','city'].includes(art))art='rain'
 let result=frame(t,s,'outcome',e.at,title,(body+' '+financial).replace(/\b1 days\b/g,'1 day'),art,extra)
 for(let x of s.receipts)if(x!==job){
  let [h,b,p]=settlement(s,x,x.i?'city':({auto:'tech',ip:'tech',world:'port',buy:'city',launch:'city',web:'shop',rest:'rest'}[x.id]||'work'))
  frame(t,s,'outcome',e.at,h,'An earlier commitment came due. '+x.label+' at '+s.firms[x.i].name+'. '+b,p,{review:j,player})
 }
 if(s.life&&!crisis(s)){
  for(let event of s.life.news.filter(n=>n.day>old.day&&n.title!==title))
   frame(t,s,'moment',e.at,event.title,event.body,event.art,{review:j,player})
 }
 if(!crisis(s)&&!s.firms[0].dormant)moment(t,s,e,old,q,j,player)
 t.story.pos=t.story.frames.indexOf(result)
 return result
}
function moment(t,s,e,old,q,j,player){
 let A=autonomy(s),v=I.snapshot(s),f=s.firms[0],past=t.story.frames
 let has=k=>past.some(x=>x.badge===k)
 let awards=[
 ['legacy',s.day>=7200&&A>=.7&&worth(s)>0,'Built to last','Twenty years or more have passed. You still have positive net worth and most day-to-day work can run without you.','city'],
 ['freedom',v.freedom>=1&&s.p.living>0&&(!s.life||passive(s)-s.debt*s.p.apr/1200>=s.p.living+Life.household(s)),'Your time is yours',`After interest, rent alone now covers your monthly living costs of ${rm(s.p.living)}. You have more choice about how to spend your days.`,'rest'],
 ['million',worth(s)>=1e6,'Seven figures','Your net worth has reached RM1 million or more. That includes equipment, inventory and property after debt. Of that wealth, '+rm(s.cash)+' is cash.','city'],
 ['team',A>=.75,'Leaving work behind','Across your companies, at least three quarters of everyday operations can now run without your direct help. You can finally step back from much of the routine.','rest'],
 ['year',s.streak>=12,'A full year in profit','For twelve months in a row you ended each month with a profit. A bad month could still come, but you’ve kept this going for a full year.','begin'],
 ['direct',f.web>.5,'A shop of your own','More than half of your first company’s sales now come directly to you. You still pay to run your store, but most orders no longer depend on another platform.','shop'],
 ['reserve',indicators(s)[2]>=6&&(!s.life||s.cash>=6*Life.fixed(s)),'Breathing room','You now have enough cash for six months of current fixed costs, interest and living expenses. New stock and projects would cost extra.','begin'],
 ['heal',old.crises&&s.streak>=3&&s.survived>=3&&s.cash>20000,'Back on your feet','After running out of cash earlier in your journey, you now have more than RM20,000 available and a run of profitable months.','work']]
 let found=awards.find(([k,test])=>test&&!has(k))
 if(found){
  let [badge,,title,body,art]=found
  frame(t,s,'moment',e.at,title,body,art,{review:j,player,badge})
 }else if(s.receipts.some(x=>x.fail)&&q.profit>.5&&s.cash>=20000){
  frame(t,s,'moment',e.at,'A setback you could afford','The project fell through. You still have '+rm(s.cash)+' available. '+(s.cash<old.cash?'Profit alone doesn’t tell the whole story. You ended the period with less cash than you started with.':'Would you risk another attempt, or put that money to work somewhere else?'),'begin',{review:j,player})
 }else if(!player&&Math.abs(e.effect)>1500&&j%3===2&&!s.jobs.length){
  frame(t,s,'moment',e.at,'What if you’d waited?',`In a second version of these ${q.span} days, you waited instead. With the same market shocks, your decision left your net worth ${rm(e.effect)} ${e.effect>0?'higher':'lower'} than waiting would have.`,e.effect>0?'begin':'rain',{review:j,player})
 }
}
function resolve(t,s,r,player=false){
 let v=t.story,f=v.frames.at(-1)
 if(f.type!=='decision'||f.key!==I.code(r.action)||f.at!==t.ops.length)throw Error('Stale proposal')
 let old=copy(s),j=t.pilot.entries.length
 s.receipts=[]
 try{
  let e=I.executeTurn(s,t,r)
  f.end=e.end;f.review=j
  if(player)e.player=true
  return receipt(s,t,r,old,e,j,player)
 }finally{delete s.receipts}
}
function choose(t,s,a){
 if(crisis(s))return recover(t,s,a)
 let r=choice(t,s,a,moves(s,t).slice(0,4))
 proposal(t,s,r,true)
 return resolve(t,s,r,true)
}
function recover(t,s,a){
 let at=t.ops.length
 if(!crisis(s)||!['rescue','loan','sell'].includes(a.id)||a.cost>=0)throw Error('Invalid funding')
 let o={i:0,id:a.id,label:a.label,arg:a.arg}
 if(!perform(s,o,t.goals))throw Error('Funding unavailable')
 t.ops.push(o)
 let desc=a.id==='sell'?'You sold property at a loss.':a.id==='rescue'?'Emergency financing cost you some of your reputation.':'You drew on your available credit.'
 return frame(t,s,'outcome',at,crisis(s)?'Still short':'The doors can open again',desc+' You raised '+rm(a.cost)+'. '+(crisis(s)?'You still need '+rm(s.cash)+' before trading can restart.':'You have '+rm(s.cash)+' in cash and owe '+rm(s.debt)+'.'),'begin',{player:true,move:a.label})
}
function fork(t,at,name){
 let r=parallel(t,at,name)
 if(r.story){
  let b=r.story
  b.frames=b.frames.filter(x=>x.at<at)
  if(!b.frames.length)delete r.story
  else{b.through=b.frames.at(-1).end;b.pos=b.frames.length-1;b.auto=false}
 }
 return r
}
const duration=(f,rate=1)=>Math.round((Math.max(9300,3400+((f.title+' '+f.body).trim().split(/\s+/).length*355)))*[1.5,1,.51,.12][rate])
return {home,init,situation,proposal,resolve,choose,fork,moves,describe,month,period,rm,duration,chapter,crisis}
})()
if(typeof module!=='undefined')module.exports=Tale
