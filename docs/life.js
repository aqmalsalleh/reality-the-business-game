// V4. All player, language and planner actions use the same priced command.
const Life=(()=>{
const R=x=>'RM'+Math.round(Math.abs(x)).toLocaleString('en-US')
const num=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const aims=['A balanced life','Build wealth','Family & education','Freedom & travel','Public service','A lasting legacy']
const routes=['Employed','Small start','Workshop owner','Established owner']
const schools=['Public','Private','Tuition','University','Overseas','Skills training']
const interests=['design','science','community work','enterprise','technology']
const fees=[0,800,250,1250,3200,450]
const defaults4={age:32,role:2,months:120,aim:0,partner:true,kids:[5],income:0,living:3300,risk:1}
function origin(s,c){
 if(s.life||s.day||!c||!['age','role','months','aim','income','living','risk'].every(k=>Number.isInteger(c[k]))||
 !num(c.age,18,95)||!num(c.months,1,1200)||!num(c.role,0,3)||!num(c.aim,0,5)||!num(c.income,0,1000000)||!num(c.living,0,50000)||!num(c.risk,0,2)||typeof c.partner!=='boolean'||!Array.isArray(c.kids)||c.kids.length>10||c.kids.some(x=>!Number.isInteger(x)||!num(x,0,c.age-16)))return false
 let f=s.firms[0],l=s.life={initial:c.age,age:c.age*12,limit:c.months*30,goal:c.aim,risk:c.risk,role:c.role,partner:c.partner,kids:[],income:c.income,earned:0,personal:0,family:2,joy:0,bond:60,trust:12,service:0,office:0,charity:0,campaign:0,trips:0,land:0,home:0,car:0,factory:0,used:0,building:0,buffer:0,floor:0,payment:0,gen:1,retired:0,news:[],low:s.cash,peak:worth(s),maxFall:0,failed:0,graduates:0,mentor:false,ambition:0}
 s.p.living=c.living
 for(let a of c.kids)addChild(s,a)
 if(c.role===0){f.name='Your future studio';f.dormant=true;f.n=f.lines=0;f.fans=0;s.offer=null}
 if(c.role===1){f.name='First Stitch';f.n=f.lines=1;f.fans=25;f.rep=27;f.web=0;s.offer=null}
 if(c.role===3){f.n=f.lines=6;f.mgr=1;f.web=.45;f.tech=1;f.rep=68;f.countries.push('Singapore')}
 return true
}
function addChild(s,years){
 let l=s.life,j=l.kids.length
 l.kids.push({age:12*years,interest:interests[Math.floor(random(s.seed,j+l.gen*20,10200)*interests.length)],skill:Math.min(75,8+2*years),bond:60,school:0,fee:0,study:0,grad:false,practice:0})
 l.kids.sort((a,b)=>b.age-a.age)
}
const book=l=>l.home+l.land+l.factory+l.car+l.building
const room=s=>s.life?Math.max(0,14-s.life.family-s.life.service-(s.life.income?6:0)-(s.life.mentor?1:0)):14
const freedom=s=>Math.max(0,room(s)-Math.min(s.effort,burden(s)+focus(s)))
const household=s=>{
 let l=s.life
 return l?l.kids.reduce((a,k)=>a+(k.age<216?360:0)+k.fee,0)+l.retired*500+l.joy+(l.home*.009+l.land*.004+l.car*.04+l.factory*.015)/12:0
}
// Reserve as if open projects succeeded. Include recurring commitments only once.
function pending(s,j){
 let f=s.firms[j.i],a=j.spec
 if(a){
  let [x,y]=a.v
  switch(a.k){
   case 'hire':return x*y
   case 'stations':return 420*x
   case 'tech':return 1170
   case 'factory':return 420*stations(s.life,x,y)+y*.015/12
   case 'build':return y*.009/12
   case 'renovate':return .8*x*.009/12
   default:return 0
  }
 }
 if(j.id==='buy'||j.id==='launch'){
  let n=j.id==='buy'?4:j.arg?2:3
  return 30*(65+n*(sectors[j.arg][5]+14)+(j.arg?0:9.2))
 }
 return 30*({hire:sectors[f.k][5],mgr:175,line:28,auto:39,ip:35,new:24,world:96,web:92*.35*(1-f.web),offer:j.arg==='lab'?39:0}[j.id]||0)
}
const fixed=s=>s.jobs.reduce((a,j)=>a+pending(s,j),0)+s.p.living+household(s)+s.firms.reduce((x,f,i)=>x+economics(s,f,i).fixed*30,0)+s.debt*s.p.apr/1200+Math.min(s.debt,s.life.payment)
const reserve=s=>Math.max(s.life.floor,s.life.buffer*fixed(s))
function news(s,title,body,art){
 if(s.fast)return
 log(s,title)
 s.life.news.push({title,body,art,day:s.day})
 if(s.life.news.length>24)s.life.news.shift()
}
function daily(s){
 let l=s.life,pay=l.income/30,out=household(s)/30
 s.cash+=pay-out;l.earned+=pay;s.draws+=out;l.personal+=out
 if(s.day%30)return
 l.age++
 let principal=Math.min(s.debt,l.payment)
 s.debt-=principal;s.cash-=principal
 let wear=l.car*.009
 l.car-=wear;s.earnings-=wear;s.wear+=wear
 let stress=Math.max(0,burden(s)+focus(s)-room(s)),care=l.family
 let happy=clamp(51-24*Math.max(0,1-s.p.living/1500)+9*care+10*Math.log1p(l.joy/400)+(l.home?5:0)+(l.car?2:0)-stress*3,5,100)
 s.health=clamp(s.health+.12*(happy-s.health)-Math.max(0,l.age/12-63)*.026,0,100)
 l.bond=clamp(l.bond+.09*(clamp(32+18*care-stress*3,5,100)-l.bond),0,100)
 for(let [i,k] of l.kids.entries()){
  k.age++
  k.bond=clamp(k.bond+.1*(l.bond-k.bond),0,100)
  let adult=k.age>=216,r=random(s.seed,s.day,13400+i)
  let intensity=[.32,.55,.46,.79,1,.72][k.school]
  if(k.age>=48&&(!adult||k.school>=3))k.skill+=Math.max(0,100-k.skill)*intensity*(.004+.008*r+.00085*care)
  if(k.school>=3&&++k.study>=(k.school===5?12:36)){
   let ok=r<Math.min(.95,.26+k.skill*.007+k.bond*.001)
   if(ok){k.skill=Math.min(100,k.skill+9);l.graduates++;k.grad=true}
   news(s,ok?'A qualification earned':'An uncertain next step','Child '+(i+1)+' finished a course in '+k.interest+'. '+(ok?'They earned a qualification.':'They did not qualify this time.')+' The course fees have ended.','family')
   k.school=k.study=k.fee=0
  }
  if(k.age===216){
   if(k.school<3)k.school=k.fee=0
   news(s,'A future of their own','Child '+(i+1)+' turned 18. Their interest in '+k.interest+' could guide a course of study or an apprenticeship. School fees and the childhood allowance have ended.','legacy')
  }
  if(!i&&l.mentor&&k.age>=144){k.practice++;k.skill+=.012*(100-k.skill)}
 }
 if(l.service>0||l.trust>12){
  let conflicts=l.office&&autonomy(s)<.45&&!s.firms[0].dormant
  let service=Math.min(l.service,4)
  l.trust=clamp(l.trust+service*(.42+.38*random(s.seed,s.day,14500))*(1-l.trust/105)-(conflicts?2:.18),0,100)
 }
 if(l.campaign&&s.day>=l.campaign){
  l.campaign=0
  let odds=clamp((l.trust-18)/85+.04*l.service-.2*(autonomy(s)<.45&&!s.firms[0].dormant),.03,.88)
  let elected=random(s.seed,s.day,14012)<odds
  if(elected){l.office=s.day+1080;l.service=Math.max(3,l.service)}
  news(s,elected?'A public responsibility':'The vote went elsewhere',elected?'You won a three-year seat on the fictional River Council. At least three hours of each day now belong to public work.':'You lost the River Council election. You can keep serving the community and try again after the waiting period.','civic')
 }
 if(l.office&&s.day>=l.office){l.office=0;news(s,'A term comes to an end','Your council term is over. You decide how much time to keep giving to public work.','civic')}
 if(l.age===90*12)news(s,'Ninety years','The next chapter is yours to choose. You can arrange a handover to a prepared adult child or keep playing this generation.','legacy')
}
function closeDay(s){
 let l=s.life,v=worth(s)
 l.low=Math.min(l.low,s.cash);l.peak=Math.max(l.peak,v);l.maxFall=Math.max(l.maxFall,l.peak-v)
}
const fields=(label,x,min,max,step=1)=>({label,x,min,max,step})
const pick=(label,x,options)=>({label,x,options})
const cash=(x=5000,min=1,max=1e8,label='Amount · RM')=>fields(label,x,min,max)
const defs={
 price:['Business','Set a selling price','shop','Higher prices can cost you orders.',(s,f)=>[fields('Price per unit · RM',Math.round(sectors[f.k][1]*f.price),Math.ceil(.6*sectors[f.k][1]),2*sectors[f.k][1],.01)]],
 hire:['Business','Hire people','work','Recruitment takes 14 days. Better pay can improve hiring odds and output.',(s,f)=>[fields('People',1,1,20),cash(3000,1500,50000,'Monthly pay per person · RM'),pick('Role',0,[f.k?'Specialist':'Tailor','Manager']),pick('Schedule',0,['Full time','Half time'])]],
 stations:['Business','Add workstations','work','Each station needs a worker. Upkeep costs RM14 a day per station.',()=>[fields('Stations',2,1,40)]],
 marketing:['Business','Set an advertising budget','shop','Recurring campaign. Spending brings diminishing returns and can attract rivals.',()=>[cash(1200,0,100000,'Monthly budget · RM'),pick('Channel',0,['Social','Retail','Search']),fields('Months',3,1,60)]],
 tech:['Business','Invest in automation','tech','Upgrade one stage. A larger budget reduces failure risk. Running costs rise RM39 a day.',(s,f)=>[cash(10200+4500*f.tech,6000+4500*f.tech,1e7)]],
 inventory:['Business','Set an inventory target','parcels','Stock uses cash and incurs storage costs. Production stays limited by staff and machines.',(s,f)=>[fields('Days of extra stock',Math.round(f.goal),0,8)]],
 studio:['Business','Open a workshop','work','Equip a one-person studio. Your existing job can continue with less time for supervision.',()=>[cash(12000,6000,60000,'Equipment · RM')]],
 hours:['Business','Set working hours','begin','Your job, family and public commitments limit time available to the business.',s=>[fields('Business hours per day',s.effort,3,12)]],
 borrow:['Money','Borrow money','rain','Interest accrues on outstanding debt. Repayments apply to all principal.',s=>[cash(Math.min(10000,credit(s))||1,1,Math.max(1,credit(s))),cash(s.life.payment,0,1000000,'Principal per month · RM')]],
 repay:['Money','Pay down debt','rain','Use cash now to reduce interest later.',s=>[cash(Math.min(s.debt,10000)||1,1,Math.max(1,Math.floor(s.debt)))]],
 buffer:['Money','Protect a reserve','begin','Check new commitments against a cash floor and fixed costs. Trading can still eat into reserves.',s=>[fields('Months of fixed bills',s.life.buffer,0,36),cash(s.life.floor,0,1e9,'Minimum cash · RM')]],
 rent:['Property','Buy rental property','city','Gross rent is 4.5% a year. Selling costs 5%.',()=>[cash(20000,1000)]],
 land:['Property','Buy a plot of land','house','One plot. Annual upkeep is 0.4% of cost. You can build in stages.',()=>[cash(30000,5000)]],
 factory:['Property','Build a factory','work','Six months of construction. Unused land stays available. Each station needs a worker.',s=>[fields('Share of the plot · %',Math.min(50,100-s.life.used)||1,1,100-s.life.used||1),cash(25000,8000,1e8,'Construction budget · RM')]],
 home:['Property','Buy a home','house','Personal use. Allow 0.9% per year for upkeep. No rental income.',()=>[cash(120000,15000)]],
 build:['Property','Build a home','house','Nine months to complete. Requires unused land.',()=>[fields('Share of the plot · %',Math.min(50,100-s.life.used)||1,1,100-s.life.used||1),cash(80000,15000)]],
 renovate:['Property','Renovate your home','house','Two months. Most of the budget improves the property, 20% is consumed.',()=>[cash(8000,1000)]],
 sell:['Property','Sell an asset','house','Sell the selected holding at 95% of book value.',()=>[pick('Holding',0,['Rental portfolio','Home','Vacant plot','Vehicle'])]],
 budget:['Life','Set household spending','house','Below RM1,500 a month, essentials suffer and wellbeing can fall. Children, upkeep and leisure cost extra.',s=>[cash(s.p.living,0,50000,'Per month · RM')]],
 car:['Life','Buy a vehicle','house','Upkeep costs 4% a year. The vehicle loses 0.9% of its value each month.',()=>[cash(28000,3000)]],
 travel:['Life','Take a trip','rest','Time away from work can help you recover and reconnect.',()=>[cash(2500,200),fields('Days away',7,1,60)]],
 hobby:['Life','Take up a hobby','rest','Monthly leisure spending can improve wellbeing. Extra spending has diminishing effects.',()=>[cash(250,0,10000,'Per month · RM')]],
 quit:['Life','Leave employment','begin','Give up your salary to recover six hours a day.',()=>[]],
 marry:['Family','Get married','family','Make a commitment and share more of your day. No additional salary is assumed.',()=>[cash(5000,0,100000)]],
 child:['Family','Welcome a child','family','Allow RM360 each month until age 18 in addition to the initial expense.',()=>[cash(2000,0,100000)]],
 time:['Family','Spend time together','family','Set time aside each day for family. More time together can strengthen relationships.',s=>[fields('Hours per day',Math.min(6,s.life.family+1),0,6)]],
 school:['Family','Choose an education','family','Fees apply per child. A qualification is uncertain. School ends at 18, adult courses last one or three years.',s=>[pick('Education',1,schools),cash(800,0,50000,'Monthly fee per child · RM'),pick('For whom',0,['All eligible children',...s.life.kids.map((k,j)=>'Child '+(j+1)+' · age '+Math.floor(k.age/12))])]],
 mentor:['Family','Prepare a successor','legacy','Set aside one hour a day for your eldest child. Apprenticeship starts at age 12.',()=>[pick('Mentoring',1,['Stop','Start'])]],
 inherit:['Family','Pass the torch','legacy','The full estate and debts stay together. The retiring generation receives RM500 a month in support.',s=>[pick('Successor',0,s.life.kids.map((k,j)=>'Child '+(j+1)+' · '+k.interest))]],
 serve:['Community','Serve the community','civic','Local service earns trust gradually. An office requires at least three hours a day.',()=>[fields('Hours per day',2,0,5)]],
 donate:['Community','Support a cause','civic','A personal gift. Donations do not buy votes or public trust.',()=>[cash(1000,1)]],
 election:['Community','Stand for election','civic','A fictional council vote in three months. Trust, service and conflicts affect the result.',()=>[]],
 aim:['Life','Change your ambition','legacy','Change the priorities used for future plans.',s=>[pick('Your aim',s.life.goal,aims)]]
}
const form=(s,k,i=0)=>defs[k][4](s,s.firms[i])
const step=(s,k,vals=[],i=0)=>({k,i,v:form(s,k,i).map((m,j)=>vals[j]??m.x)})
const names=['assets','home','land','car']
const business=['price','hire','stations','tech','factory','inventory','marketing']
function allowed(s,k){
 let l=s.life
 if(s.firms[0].dormant&&business.includes(k))return false
 return ({studio:!!s.firms[0].dormant,home:!l.home&&!l.building,land:!l.land,build:l.land&&!l.home&&!l.building&&l.used<100,factory:l.land&&l.used<100&&!l.building,renovate:!!l.home&&!l.building,sell:s.assets+l.home+l.car+l.land>0,marry:!l.partner,child:l.kids.length<10,school:!!l.kids.length,mentor:!!l.kids.length,inherit:!!l.kids.length,repay:s.debt>=1,borrow:credit(s)>=1,car:!l.car,quit:!!l.income}[k]??true)
}
function clone(l){return l&&{...l,kids:l.kids.map(k=>({...k})),news:[]}}
function draft(s){
 let life=clone(s.life)
 life.news=s.life.news.slice()
 return {...s,life,p:{...s.p},jobs:s.jobs.slice(),firms:s.firms.map(f=>({...f})),events:s.events.slice()}
}
function applyStep(s,a){
 const {k,i,v}=a,l=s.life,f=s.firms[i]
 check(Object.hasOwn(defs,k)&&Number.isInteger(i)&&f&&Array.isArray(v),'Choose an available action.')
 check(allowed(s,k),'This needs a different starting position. Check your assets, business or family.')
 const [group,title,art,hint]=defs[k],fs=form(s,k,i)
 check(fs.length===v.length,'Check the missing amounts.')
 fs.forEach((m,j)=>check(m.options?Number.isInteger(v[j])&&m.options[v[j]]!=null:num(v[j],m.min,m.max)&&(m.step===.01?Math.abs(v[j]*100-Math.round(v[j]*100))<1e-6:Number.isInteger(v[j])),m.label+(m.options?' needs a selection.':' must be between '+m.min+' and '+m.max+'.')))
 let [x,y,z,u]=v,before=s.cash,text=title,delay=0,risk=0,load=0
 function personal(cost){s.cash-=cost;s.draws+=cost;l.personal+=cost}
 function project(cost,days,hours,odds=0,cap=0){
  check(!s.jobs.some(b=>b.id==='v4'+k&&b.i===i),'That project is already underway.')
  delay=days;load=hours;risk=odds
  s.jobs.push({id:'v4'+k,spec:a,i,label:title,cost,load,risk,started:s.day,days,end:s.day+days,cap,arg:null})
  s.cash-=cost
  s.plant+=cap
  if(['build','factory','renovate'].includes(k))l.building+=cost
  else if(k==='travel'){s.draws+=cost;l.personal+=cost}
  else {s.earnings-=cost-cap;s.spend+=cost-cap;s.expenses+=cost-cap}
 }
 switch(k){
 case 'price':f.price=x/sectors[f.k][1];text=f.name+' at RM'+x+' per unit';break
 case 'inventory':f.goal=x;text='Hold '+x+' extra days of stock at '+f.name;break
 case 'hire':{
  check(!u||!z,'Choose full time for managers.')
  let typical=z?5250:sectors[f.k][5]*30
  project(1750*x,14,1,clamp(.08+.011*(x-1)+.12*(1-y/(typical*(u?.5:1))),.025,.45))
  text='Hire '+x+' '+(u?'part-time ':'')+(z?'manager':f.k?'specialist':'tailor')+(x>1?'s':'')+' at '+R(y)+' each per month'
  break}
 case 'stations':project(x*6250,35,2,.07,x*6250);text='Equip '+x+' more stations';break
 case 'tech':project(x,42,3,clamp(.18*(10200+4500*f.tech)/x,.04,.45));text='Fund automation at '+f.name;break
 case 'studio':s.cash-=x;s.plant+=x;f.dormant=false;f.name='First Stitch';f.lines=1+Math.floor((x-6000)/6250);f.n=1;f.rep=25;f.web=0;text='Open a studio with '+f.lines+' station'+(f.lines>1?'s':'');break
 case 'marketing':f.adSpend=x;f.channel=y;f.adUntil=s.day+z*30;text=x?['Social','Retail','Search'][y]+' ads at '+R(x)+' a month for '+z+' months':'End recurring advertising';break
 case 'hours':s.effort=x;text='Allow '+x+' working hours a day';break
 case 'borrow':s.cash+=x;s.debt+=x;l.payment=y;text='Borrow '+R(x)+(y?' and pay '+R(y)+' per month toward principal':' on interest-only terms');break
 case 'repay':s.debt-=x;s.cash-=x;text='Pay down '+R(x)+' of debt';break
 case 'buffer':l.buffer=x;l.floor=y;text='Protect '+x+' months of bills'+(y?' or '+R(y)+', whichever is higher':'');break
 case 'rent':s.cash-=x;s.assets+=x;text='Invest '+R(x)+' in a rental';break
 case 'land':case 'home':case 'car':s.cash-=x;l[k]+=x;text=title+' for '+R(x);break
 case 'factory':case 'build':
  if(k==='factory')check(y>=8000,'Allow at least RM8,000 for construction.')
  l.used+=x;project(y,k==='factory'?180:270,2,.09)
  text=title+' on '+x+'% of the plot for '+R(y)+(k==='factory'?' · '+stations(l,x,y)+' stations':'');break
 case 'renovate':project(x,60,1,.05);text='Renovate for '+R(x);break
 case 'sell':{
  let key=names[x],val=x?l[key]:s.assets
  check(val>0,'You do not own that asset.')
  check(!(x===2&&l.used||x===1&&l.building),'This holding is occupied or under construction.')
  if(x===1)l.used-=l.homeShare||0
  if(x)l[key]=0;else s.assets=0
  s.cash+=val*.95;s.earnings-=val*.05;s.spend+=val*.05;s.expenses+=val*.05
  text='Sell '+['rentals','your home','vacant land','your car'][x]+' for '+R(val*.95);break}
 case 'budget':s.p.living=x;text='Live on '+R(x)+' a month before extras';break
 case 'travel':project(x,y,Math.min(5,room(s),s.effort));text='Take '+y+' days away for '+R(x);break
 case 'hobby':l.joy=x;text='Spend '+R(x)+' a month on leisure';break
 case 'quit':l.income=0;break
 case 'marry':personal(x);l.partner=true;l.family=Math.max(1,l.family);break
 case 'child':personal(x);addChild(s,0);l.family=Math.max(1,l.family);break
 case 'time':l.family=x;text='Reserve '+x+' hours a day for family';break
 case 'school':{
  let kids=l.kids.filter((c,j)=>(!z||j+1===z)&&(x===0|| (x>=3?c.age>=216:c.age>=48&&c.age<216)))
  check(kids.length,x>=3?'Adult courses begin at 18.':'Private school and tuition are available from age 4 until 18.')
  check(x?y>=Math.round(fees[x]*.5):y===0,x?'Allow at least '+R(fees[x]*.5)+' per student each month.':'Set the public school fee to zero.')
  for(let c of kids){if(c.school!==x)c.study=0;c.school=x;c.fee=y}
  text=schools[x]+' education for '+(z?'child '+z:kids.length+' student'+(kids.length>1?'s':''))+' · '+R(y*kids.length)+' a month';break}
 case 'mentor':l.mentor=!!x;text=x?'Prepare your eldest for succession':'Pause mentoring';break
 case 'inherit':{
  let heir=l.kids[x]
  check(heir.age>=216,'The successor must be at least 18.')
  check(heir.grad||heir.skill>=45||heir.practice>=12,'Prepare them with a qualification, more experience or a year of mentoring.')
  check(!l.office&&!l.campaign,'Finish your term or election before handing over.')
  l.gen++;l.age=heir.age;l.retired++;l.mentor=false;l.partner=false;l.kids=[];l.trust=12;l.service=0;l.income=0;l.family=1;l.bond=heir.bond
  s.skill=heir.skill;s.health=78;text='Transfer the entire estate to child '+(x+1);break}
 case 'serve':check(x>=(l.office?3:l.campaign?2:0),'Keep the time promised to public service.');l.service=x;text='Give '+x+' hours a day to public service';break
 case 'donate':personal(x);l.charity+=x;text='Give '+R(x)+' to the community';break
 case 'election':check(!l.office&&!l.campaign&&s.day>=(l.nextVote||0),'No seat is open yet.');check(l.trust>=32&&l.service>=2,'Build 32 trust and give at least two hours a day to service first.');l.campaign=s.day+90;l.nextVote=s.day+360;break
 case 'aim':l.goal=x;text=aims[x];break
 }
 check(focus(s)<=Math.min(s.effort,room(s)),'This leaves too little time for committed projects.')
 return {text,hint,art,cost:before-s.cash,delay,risk,load}
}
function quote(s,steps,commit=false){
 try{
  check(Array.isArray(steps)&&steps.length>0&&steps.length<=10&&s.life,'Use one to ten steps.')
  let d=draft(s),seen=new Set(),items=[]
  for(let a of steps){
   check(!seen.has(a.k),'Use each kind of action once per plan.');seen.add(a.k)
   let item=applyStep(d,a);items.push(item)
   check(d.cash>=0||['sell','borrow'].includes(a.k),'You need '+R(d.cash)+' more cash at this step.')
  }
  check(!(seen.has('borrow')&&seen.has('repay')),'Choose either a new loan with monthly payments or an immediate repayment.')
  check(!seen.has('inherit')||steps.length===1,'Make succession a separate decision so you can review the whole transfer.')
  let guard=reserve(d),due=fixed(d)-fixed(s)
  check(d.cash+.01>=guard||d.cash>=s.cash&&due<=.01&&!seen.has('buffer'),'To protect your reserve, you need another '+R(guard-d.cash)+'.')
  let label=items.map(x=>x.text).join(' · '),cost=s.cash-d.cash
  let a={id:'life-'+steps[0].k,type:'life',steps,label,i:steps[0].i,cost,days:Math.max(...items.map(x=>x.delay)),risk:1-items.reduce((v,a)=>v*(1-a.risk),1),load:items.reduce((n,x)=>n+x.load,0),desc:items[0].hint,art:items[0].art,group:defs[steps[0].k][0]}
  let change=worth(d)-worth(s)
  if(commit){Object.assign(s,d);log(s,label)}
  return {a,items,due,guard,after:d.cash,change}
 }catch(e){return {error:e.message}}
}
const stations=(l,x,y)=>Math.max(1,Math.min(Math.floor(y/8000),Math.ceil(l.land*x/500000)))
function finish(s,j,fail){
 let {k,i,v:[x,y,z,u]}=j.spec,l=s.life,f=s.firms[i],b=['factory','build','renovate'].includes(k)
 if(b)l.building-=j.cost
 let title,body,art=defs[k][2]
 if(fail){
  if(['build','factory'].includes(k))l.used-=x
  let capital=b?j.cost:j.cap
  s.cash+=.6*capital;s.plant-=j.cap
  s.earnings-=.4*capital;s.spend+=.4*capital;s.expenses+=.4*capital
  l.failed++
  title=j.label+' failed';body='The project fell through. After any recovery, the loss was '+R(j.cost-.6*capital)+'.'
 }else{
  switch(k){
  case 'hire':{
   let role=z?'mgr':'n',wage=z?5250:sectors[f.k][5]*30
   f[role]+=x
   f[role+'Extra']=(f[role+'Extra']||0)+x*(y-wage)/30
   if(!z){
    f.half=(f.half||0)+(u?.5*x:0)
    f.morale=(f.morale||0)+x*clamp(Math.log(y/(u?.5*wage:wage))*.11,-.14,.09)
   }
   title='The team grows';body=x+' new '+(x===1?'person has':'people have')+' joined '+f.name+'. Payroll rises by '+R(x*y)+' a month.'+(!z&&f.lines<f.n?' There are fewer stations than workers.':'');break}
  case 'stations':f.lines+=x;title='Ready for work';body=f.name+' now has '+f.lines+' stations for '+f.n+' workers.';break
  case 'tech':f.tech++;title='A machine joins the team';body='Automation is running at '+f.name+'. It adds RM39 a day in overhead.';break
  case 'factory':l.factory+=y;f.lines+=stations(l,x,y);title='The factory opens';body='You have '+stations(l,x,y)+' more stations. '+(100-l.used)+'% of your land remains unused.';break
  case 'build':l.home=y;l.homeShare=x;title='The keys are yours';body='Construction is complete. You own a home with '+R(y)+' in book value.';break
  case 'renovate':l.home+=.8*x;s.spend+=.2*x;s.expenses+=.2*x;s.earnings-=.2*x;title='A home renewed';body='The work added '+R(.8*x)+' to the value of your home. '+R(.2*x)+' was consumed.';break
  case 'travel':s.health=Math.min(100,s.health+Math.min(22,4*Math.log1p(x/300)+y*.35));l.bond=Math.min(100,l.bond+Math.min(12,y));l.trips++;title='Back from your trip';body='You spent '+y+' days away. This was trip '+l.trips+' of your journey.';break
  }
 }
 news(s,title,body,art)
}
function context(s){
 let l=s.life,k=l.kids[0],m=Math.floor(l.age/12)
 if(l.building)return ['A work in progress','You have '+R(l.building)+' tied up in construction. The project is still underway. How much can you spend while you wait?','house']
 if(l.role===0&&s.firms[0].dormant)return [l.income?'Life on a salary':'A fresh start','You earn '+R(l.income)+' a month from employment. Your household needs about '+R(s.p.living+household(s))+' before interest. Do you build savings first, or put money into a business?','city']
 if(s.cash<fixed(s))return ['A tight month','You have '+R(s.cash)+' available. One month of regular bills comes to about '+R(fixed(s))+'. What can you afford to risk?','rain']
 if(l.age>=60*12&&k?.age>=216&&s.day%360===90)return ['Who comes next?','Your eldest is '+Math.floor(k.age/12)+' and drawn to '+k.interest+'. You can keep running things, prepare a successor or give a qualified adult child the estate, debts included.','legacy']
 if(s.day===0)return ['The first page','At '+m+', you run '+s.firms[0].name+' in Kuala Lumpur. '+(k?'Your eldest is '+Math.floor(k.age/12)+'. ':'')+'You have '+R(s.cash)+' in cash. '+['How will you divide your time?','Where will you invest first?','What would give your family a better start?','What would you do with a little more time?','How much time can you give to your community?','What do you want to leave behind?'][l.goal],k?'family':'begin']
 if(l.limit-s.day<=90)return ['The last stretch','Only '+(l.limit-s.day)+' days remain in this chapter. You have '+R(s.cash)+' available and owe '+R(s.debt)+'. How would you like to finish?','legacy']
 if(s.day%270===0&&k)return ['A life of their own','Your eldest is '+Math.floor(k.age/12)+' and interested in '+k.interest+'. '+(k.age>=216?'They could pursue further study or prepare to lead the business.':'Each hour you give to the family is one less hour available for work.'),k.age>=216?'legacy':'family']
 if(l.service&&s.day%360===180)return ['A voice in the neighbourhood','You give '+l.service+' hours a day to public work. Local trust stands at '+Math.round(l.trust)+' out of 100. '+(l.office?'Your term still demands time.':'A council campaign requires 32 trust and two hours of daily service.'),'civic']
 if(s.day%360===0&&l.bond<55)return ['Missing time together','You reserve '+l.family+' hours a day for family. Your sense of connection is at '+Math.round(l.bond)+' out of 100. Where could you find more time?','family']
}

function options(s){
 let l=s.life,f=s.firms[0],out=[]
 function add(k,v=[],bias=1){
  if(!allowed(s,k))return
  let {a}=quote(s,[step(s,k,v)])
  if(a)out.push({...a,bias})
 }
 if(f.dormant&&s.cash>=9000)add('studio',[s.cash>=14000?12000:6000],3)
 if(!f.dormant){
  if(f.lines>f.n)add('hire',[Math.min(f.lines-f.n,3),3500,0,0],2.2)
  if(s.cash>30000)add('tech',[],1.2)
  if((!f.adSpend||f.adUntil<=s.day)&&economics(s,f,0).capacity>economics(s,f,0).demand)add('marketing',[1200,0,3],2)
  if(f.n>=f.lines&&s.cash>25000)add('stations',[1],1)
 }
 if(l.bond<75&&l.family<4)add('time',[4],l.goal===2?4:1.4)
 if(l.service<2&&!l.office)add('serve',[2],l.goal===4?4:.4)
 if(l.trust>=32&&l.service>=2&&!l.office)add('election',[],l.goal===4?4:1.3)
 if(l.kids.some(k=>k.age>=48&&k.age<216&&!k.school))add('school',[1,800,0],l.goal===2?4:1)
 if(l.kids.some(k=>k.age>=216&&!k.grad&&!k.school))add('school',[5,450,0],l.goal===5?4:1)
 if(l.goal===5&&l.age>=60*12&&l.kids[0]?.age>=216)add('inherit',[0],3)
 if(!l.mentor&&l.kids[0]?.age>=144)add('mentor',[],l.goal===5?4:.9)
 if(!f.dormant&&!l.land&&s.cash>120000&&l.goal===5)add('land',[30000],1.4)
 if(l.land&&l.used<=50&&s.cash>65000&&!l.building&&f.n>=f.lines)add('factory',[50,25000],1.6)
 if(l.goal===3&&l.joy===0&&s.cash>40000)add('hobby',[250],1.7)
 if(!l.home&&s.cash>160000)add('home',[120000],1)
 if(s.cash>30000&&s.health<87)add('travel',[1800,6],l.goal===3?3.6:.8)
 if(s.cash>50000)add('rent',[Math.floor(s.cash*.2)],l.goal===3?3:1)
 if(l.income&&s.cash>100000&&!f.dormant&&free(s)<.7)add('quit',[],1)
 return out
}
function score(s){
 const l=s.life,g=l.goal,k=l.kids
 let family=Math.min(3,l.gen-1)*12500+l.bond*110+k.reduce((a,c)=>a+c.skill*170+c.bond*33+Math.min(18,c.practice)*140+(c.grad?7000:0),0)
 let publicValue=l.trust*230+(l.office?10000:0)
 let rest=s.health*220+freedom(s)*1600+Math.min(4,l.trips)*1500+(l.home?6000:0)
 let penalty=Math.max(0,Math.max(reserve(s),fixed(s)*(3-l.risk))-s.cash)
 return (family*(g===2||g===5?4:1)+publicValue*(g===4?5:1)+rest*(g===3?4:1))*(g===1?.28:1)-penalty*[2.3,1.35,.65][l.risk]
}
function describe(s,a){
 let q=quote(s,a.steps),z=q.a
 if(!z)throw Error(q.error)
 if(a.steps.length>1)return {k:'life',title:'Your plan in motion',art:z.art,cost:(z.cost<0?'+':'')+R(z.cost),hint:'Coordinated decision',reason:z.label}
 let l=s.life,k=a.steps[0].k,f=s.firms[a.i],v=economics(s,f,a.i)
 let family=l.kids.filter(x=>x.age>=48&&x.age<216).length
 let reason={
  school:a.steps[0].v[0]>=3?'A course could give an adult child more options, including a chance to take over. You pay fees even if they do not qualify.':'You have '+family+' school-age '+(family===1?'child':'children')+'. You’re willing to take on regular fees for a chance to build their skills.',
  time:'You currently set aside '+l.family+' hours a day for family. More time together could strengthen those ties, leaving fewer hours for the business.',
  serve:'Public trust stands at '+Math.round(l.trust)+' out of 100. To earn a place on the ballot, you need at least 32 and time spent serving the community.',
  election:'With trust at '+Math.round(l.trust)+' and '+l.service+' hours of service a day, you can run for council. Winning would mean three years of public duties.',
  travel:'Your wellbeing stands at '+Math.round(s.health)+' out of 100. You take time away to recover. That leaves less time for work.',
  studio:'You put part of your '+R(s.cash)+' into a workshop. It gives you a chance to earn from sales, but wages and upkeep start right away.',
  hire:'You have '+f.n+' workers and '+f.lines+' stations. A larger team could fill idle stations. If hiring succeeds, payroll rises by '+R(q.due)+' per month.',
  stations:'Your team has '+f.n+' workers and '+f.lines+' stations. More equipment makes room for growth, but it needs people to use it.',
  marketing:'You could handle about '+Math.round(v.capacity)+' orders per day against demand of about '+Math.round(v.demand)+'. You’re trying to bring in more buyers. You pay for the ads even if sales stay flat.',
  tech:'The team can currently make about '+Math.round(v.capacity)+' units a day. You’re trying to raise output without adding staff. A successful upgrade costs RM39 a day to run.',
  rent:'You turn some of your cash into a rental income stream. The new holding would bring in about '+R(z.cost*.045/12)+' each month, but selling costs 5%.',
  home:'You could own a place of your own and have '+R(q.after)+' left in cash. Upkeep would cost about '+R(q.due)+' a month.',
  quit:'You give up '+R(l.income)+' a month in exchange for six hours a day. The business will have to carry more of the household bills.',
  mentor:'Your eldest is '+Math.floor((l.kids[0]?.age||0)/12)+' and drawn to '+l.kids[0]?.interest+'. An hour together each day can prepare them for a future handover.'
 }[k]||z.desc
 let hint=({school:'Monthly fees, with no guaranteed qualification',serve:'Build trust with time away from work',travel:'Rest while the team manages',time:'Less time for work, more time together',rent:'Earn rent but tie up cash',studio:'Pay for equipment and start a payroll',mentor:'One hour a day to share your experience'})[k]||z.desc
 return {k:'life',title:z.label,art:z.art,cost:z.cost?(z.cost<0?'+':'')+R(z.cost):'',hint,reason}
}
function outcome(s,old,a){
 let l=s.life,k=a.steps[0].k,changes=l.news.filter(e=>e.day>old.day)
 let e=changes.find(x=>x.title.includes('failed'))||changes[0]
 if(e)return [e.title,e.body,e.art]
 if(l.building)return ['Still taking shape','Work continues. '+R(l.building)+' remains invested in construction. '+(100-l.used)+'% of the plot is still free.','house']
 if(k==='price')return ['At the new price',s.firms[a.i].name+' filled '+(s.firms[a.i].sold-old.firms[a.i].sold)+' of '+(s.firms[a.i].requests-old.firms[a.i].requests)+' orders at RM'+a.steps[0].v[0]+' each.','parcels']
 if(k==='hire'||k==='tech'||k==='stations'||k==='travel')return ['The wait continues','There is still time left on the commitment you made. The result is yet to come.',a.art]
 if(k==='quit')return ['A day of your own','You no longer earn a salary. Leaving the job has freed six hours each day. Your household will have to rely on other income or savings.','city']
 if(k==='school')return ['A different education','Your family now spends '+R(l.kids.reduce((v,c)=>v+c.fee,0))+' per month on education. Skills develop over time and qualifications remain uncertain.','family']
 if(k==='serve'||k==='election')return ['Showing up','You are giving '+l.service+' hours each day to public work. Your community trust now stands at '+Math.round(l.trust)+' out of 100.','civic']
 if(k==='inherit')return ['A new generation','You now play the successor, aged '+Math.floor(l.age/12)+'. The estate changed hands with its debts intact. Your household now supports '+l.retired+' retired generation'+(l.retired===1?'':'s')+'.','legacy']
 if(k==='borrow'||k==='repay')return ['The debt you carry','You now owe '+R(s.debt)+'. Interest cost '+R(s.interest-old.interest)+' over this period.','rain']
 if(['land','home','car','rent','sell'].includes(k))return ['What you own','You hold '+R(book(l)+s.assets)+' in property and vehicles, including construction. '+(k==='sell'?'Selling cost 5% of the asset’s book value.':'The purchase converted cash into an asset.'),a.art]
 if(['time','child','marry','mentor'].includes(k))return ['Time together','You have '+l.kids.length+' children. You set aside '+l.family+' hours each day for family. Your sense of connection is at '+Math.round(l.bond)+' out of 100.','family']
 if(k==='marketing')return ['A chance to be seen',s.firms[a.i].name+' received '+(s.firms[a.i].requests-old.firms[a.i].requests)+' orders over this period. Marketing is one of several influences on demand.',a.art]
 return ['Life moves on',a.label+'. You have '+(s.cash<0?'a shortfall of ':'')+R(s.cash)+(s.cash<0?'':' available')+' and your wellbeing now stands at '+Math.round(s.health)+' out of 100.',a.art]
}
function deltas(s,o,a){
 let l=s.life,p=o.life,f=s.firms[a.i],b=o.firms[a.i],rows=[]
 function push(name,v,u='RM'){if(Math.abs(v)>=.5)rows.push([name,Math.round(v),u])}
 let k=a.steps?.[0].k||a.id
 if(a.steps?.length>1){
  let loan=a.steps.find(x=>x.k==='borrow'),paid=a.steps.find(x=>x.k==='repay')
  if(loan)push('Borrowed',loan.v[0])
  if(paid)push('Principal paid',-paid.v[0])
  push(loan||paid?'Other cash upfront':'Cash upfront',-a.cost-(loan?.v[0]||0)+(paid?.v[0]||0))
 }else if(k==='borrow'||k==='loan')push('Borrowed',-a.cost)
 else if(k==='repay'||k==='pay')push('Principal paid',-a.cost)
 else if(a.cost)push(a.cost<0?'Cash received':(['rent','land','car','home','factory','stations','asset','build','line'].includes(k)?'Cash invested':'Cash paid'),-a.cost)
 push('Team',f.n+f.mgr-b.n-b.mgr,'')
 push('New stations',f.lines-b.lines,'')
 if(['serve','election'].includes(k))push('Public trust',l.trust-p.trust,'')
 if(['time','travel','child','marry'].includes(k))push('Family bond',l.bond-p.bond,'')
 if(['hobby','travel','hours','rest'].includes(k))push('Wellbeing',s.health-o.health,'')
 if(k==='school')push('Learning',l.kids.reduce((v,c,i)=>v+c.skill-(p.kids[i]?.skill??c.skill),0),'')
 if(a.type==='policy'||k==='price'||k==='marketing'||k==='ads')push('Revenue',s.revenue-o.revenue)
 push('Debt',s.debt-o.debt)
 push('Asset value',book(l)+s.assets-book(p)-o.assets)
 if(l.earned>p.earned)push('Job income',l.earned-p.earned)
 push('Period profit',s.earnings-o.earnings)
 push('Cash change',s.cash-o.cash)
 return rows.slice(0,2)
}
return {defaults4,defs,fields,form,step,quote,origin,aims,routes,schools,fees,allowed,book,room,freedom,household,pending,fixed,reserve,clone,daily,closeDay,finish,context,options,score,describe,outcome,deltas,
 left:s=>s.life?Math.max(0,s.life.limit-s.day):Infinity}
})()
if(typeof module!=='undefined')module.exports=Life
