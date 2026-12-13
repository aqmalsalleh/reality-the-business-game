if(typeof module!=='undefined')Object.assign(globalThis,require('./engine.js'),{Life:require('./life.js')})
const objectives=[
 ['Survive',12,'months without a cash crisis'],['Sustainable profit',6,'profitable months in a row'],
 ['Financial stability',6,'months of fixed expenses in cash'],['Business autonomy',75,'% independent operations'],
 ['Financial freedom',100,'% of living costs covered by net rent after interest'],
 ['Millionaire',1e6,'RM net worth'],['Eight figures',1e7,'RM net worth'],['Nine figures',1e8,'RM net worth'],['Billionaire',1e9,'RM net worth'],
 ['International reach',1,'foreign markets across companies'],['Diversification',3,'different industries'],['Legacy',20,'years with positive equity and 70% autonomy at review'],
 ['Founder wellbeing',90,'wellbeing points'],['Expertise',80,'knowledge points']]
function indicators(s){
 let fixed=s.firms.reduce((a,f,i)=>a+economics(s,f,i).fixed,0)*30+s.p.living+s.debt*s.p.apr/1200
 if(s.life)fixed=Life.fixed(s)
 return [s.survived,s.streak,s.cash/Math.max(1,fixed),s.firms[0].dormant?0:autonomy(s)*100,Math.max(0,passive(s)-s.debt*s.p.apr/1200)/Math.max(1,s.p.living+(s.life?Life.household(s):0))*100,
 ...Array(4).fill(worth(s)),new Set(s.firms.flatMap(f=>f.countries)).size,new Set(s.firms.map(f=>f.k)).size,!s.firms[0].dormant&&worth(s)>0&&autonomy(s)>=.7?s.day/360:0,s.health,s.skill]
}
function milestone(s,goals){
 let v=indicators(s)
 v.forEach((x,i)=>{if(x>=goals[i]&&s.best[i]==null){s.best[i]=s.day;log(s,'Milestone · '+objectives[i][0])}})
}
function perform(s,o,goals){
 if(o.type==='time'){
  let left=s.life?Math.min(o.n,Life.left(s)):o.n
  while(left>0&&s.cash>=0){
   let span=Math.min(left,30-s.day%30)
   run(s,span);left-=span
   if(s.cash<0)s.survived=0
   milestone(s,goals)
  }
 }else if(!action(s,o))return false
 milestone(s,goals)
 return true
}
function simulate(t,skip=-1){
 let s=start(t.init);if(t.world===2)evolve(s);if(t.ops[0]?.type!=='origin')milestone(s,t.goals)
 for(let j=0;j<t.ops.length;j++){
  let o=t.ops[j]
  if(j===skip)continue
  if(o.type==='time'&&s.cash<0&&skip!==-1)break
  if(o.i!=null&&!s.firms[o.i]){if(skip<0)throw Error('Invalid company');continue}
  let ok=perform(s,o,t.goals)
  if(!ok&&skip<0)throw Error('Invalid decision')
 }
 return s
}
function parallel(t,j,name){
 let r={...copy(t),name,ops:copy(t.ops.slice(0,j))}
 if(r.pilot){r.pilot.entries=r.pilot.entries.filter(e=>e.end<=j);if(r.pilot.from>j)delete r.pilot}
 if(r.story){
  let v=r.story
  v.frames=v.frames.filter(f=>f.end<=j&&(f.at<j||f.type==='situation'&&f.at===j))
  v.pos=Math.max(0,v.frames.length-1)
  v.through=v.frames.at(-1)?.end??-1
  if(!v.frames.length)delete r.story
 }
 delete r.star;delete r.trial
 return r
}
function newLine(name='Prime',init=defaults){return {name,init:{...init},ops:[],goals:objectives.map(x=>x[1])}}
function validate(o){
 const num=(x,l,h)=>Number.isFinite(x)&&x>=l&&x<=h, title=x=>typeof x==='string'&&x.trim()&&x.length<=55
 if(o?.version!==1||!Array.isArray(o.lines)||!Number.isInteger(o.active)||!o.lines[o.active])throw Error('Invalid save')
 let days=0
 for(let t of o.lines){
  if(!title(t.name)||!Array.isArray(t.ops)||!Array.isArray(t.goals)||t.goals.length!==objectives.length||t.goals.some(x=>!num(x,1,1e15)))throw Error('Invalid timeline')
  if(Object.keys(t.init).length!==5||Object.keys(defaults).some(k=>!num(t.init[k],0,1e12)))throw Error('Invalid start')
  for(let a of t.ops){
   if(['origin','extend','life'].includes(a.type)){
    if(typeof a.label!=='string'||a.label.length>1200)throw Error('Invalid life command')
    continue
   }
   if(a.type==='scenario'&&Number.isInteger(a.seed)&&num(a.seed,0,4294967295))continue
   if(a.type==='scenario')throw Error('Invalid scenario')
   if(a.type==='economy')continue
   if(a.type==='time'){
    if(!Number.isInteger(a.n)||!num(a.n,1,360)||(days+=a.n)>2e6)throw Error('Invalid time span')
   }else if(a.type==='params'){
    if(Object.entries(a.p).some(([k,v])=>!Object.hasOwn(limits,k)||!num(v,...limits[k])))throw Error('Invalid parameter')
   }else {
    if(!Number.isInteger(a.i)||a.i<0||a.name!=null&&!title(a.name))throw Error('Invalid company')
    if(a.type==='policy'&&(!num(a.effort,3,12)||!num(a.goal,0,8)||!num(a.price,.6,2)))throw Error('Invalid policy')
   }
  }
  if(t.pilot){
   let b=t.pilot
   if(!Number.isInteger(b.from)||b.from<0||b.from>t.ops.length||!Array.isArray(b.entries)||!Number.isInteger(b.seed)||!Number.isInteger(b.person)||b.person<0||b.person>6)throw Error('Invalid pilot')
   if(!['mobile','deep','sprint'].includes(b.mode))throw Error('Invalid search mode')
   for(let e of b.entries)if(!Number.isInteger(e.company)||e.company<0||!Number.isInteger(e.roots)||!Number.isInteger(e.start)||!Number.isInteger(e.at)||!Number.isFinite(e.delta)||!Number.isFinite(e.cash)||!Array.isArray(e.path)||e.path.some(v=>typeof v!=='string')||!Number.isInteger(e.end)||e.end>t.ops.length||e.end<1||!Array.isArray(e.notes)||e.notes.length!==8||e.notes.some(x=>typeof x!=='string')||typeof e.name!=='string'||!Number.isFinite(e.wealth)||!Number.isInteger(e.day)||typeof e.key!=='string'||!Number.isFinite(e.effect))throw Error('Invalid log')
  }
  if(t.story){
   let v=t.story
   if(!Array.isArray(v.frames)||!Number.isInteger(v.pos)||v.pos<0||!v.frames[v.pos]||!Number.isInteger(v.through)||v.through>t.ops.length||typeof v.auto!=='boolean'||!Number.isInteger(v.rate)||!num(v.rate,0,3))throw Error('Invalid story')
   if([v.paused,v.replay].some(x=>x!=null&&typeof x!=='boolean'))throw Error('Invalid playback')
   for(let f of v.frames){
    if(f.changes&&(!Array.isArray(f.changes)||f.changes.some(x=>!Array.isArray(x)||typeof x[0]!=='string'||!Number.isFinite(x[1])||typeof x[2]!=='string')))throw Error('Invalid changes')
    if(!Number.isInteger(f.at)||!Number.isInteger(f.end)||f.at<0||f.at>f.end||f.end>t.ops.length||!Number.isInteger(f.day)||f.day<0||![f.type,f.title,f.body,f.art,f.chapter].every(x=>typeof x==='string')||!Number.isFinite(f.cash)||!Number.isFinite(f.wealth))throw Error('Invalid scene')
    if(!['situation','decision','outcome','moment','crisis'].includes(f.type)||f.review!=null&&(!Number.isInteger(f.review)||f.review<0))throw Error('Invalid story index')
    if(f.why!=null&&(!Array.isArray(f.why)||f.why.some(x=>typeof x!=='string')))throw Error('Invalid explanation')
    if(f.results!=null&&(!Number.isInteger(f.results.span)||!num(f.results.span,1,90)||!['profit','oldWorth','oldCash','atFirm','sold','requests','missed','cheaper','oldLoad','load'].every(k=>Number.isFinite(f.results[k]))))throw Error('Invalid outcome')
   }
  }
  let s=simulate(t)
  if(!Number.isFinite(worth(s)))throw Error('Invalid balance')
 }
 return o
}
if(typeof module!=='undefined')module.exports={newLine,simulate,perform,parallel,validate,indicators}
