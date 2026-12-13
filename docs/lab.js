if(typeof importScripts==='function')importScripts('engine.js?v=4','life.js?v=4')
else Object.assign(globalThis,require('./engine.js'))
function roll(state,plan,horizon,seed,change){
 let s={...state,...(state.life?{life:Life.clone(state.life)}:{}),rivals:cloneMarkets(state),seed,fast:true,history:[],events:[],firms:state.firms.map(f=>({...f,countries:[...f.countries]})),jobs:[...state.jobs],p:{...state.p,...change}}
 if(plan[0])execute(s,plan[0])
 let wait=Math.min(horizon,90)
 run(s,wait)
 if(plan[1]&&s.cash>=0) {
  let step=plan[1]
  if(step.type)action(s,step)
  else {let a=choices(s,step.i).find(a=>a.id===step.id&&a.arg===step.arg);if(a&&!a.locked)enact(s,a)}
 }
 run(s,horizon-wait)
 if(state.meter)state.meter.days+=s.day-state.day
 return {w:worth(s),stuck:s.cash<0,rev:s.revenue-state.revenue,fix:s.fixed-state.fixed,cost:s.unitCosts-state.unitCosts,fee:s.fees-state.fees}
}
function execute(s,a){return a.type?action(s,a):enact(s,a)}
function stats(s,plan,n,h,start=0){
 let runs=[],bad=0,cost=0,rev=0,fix=0,fee=0,total=0
 for(let b=start;b<start+n;b++){
  let q=roll(s,plan,h,(s.seed+Math.imul(b+1,104729))>>>0)
  runs.push(q.w);cost+=q.cost;bad+=+q.stuck;total+=q.w;rev+=q.rev;fix+=q.fix;fee+=q.fee
 }
 runs.sort((a,b)=>a-b)
 let low=runs[Math.floor(.1*n)],mid=runs[Math.floor(.5*n)],high=runs[Math.floor(.9*n)],avg=total/n
 return {plan,low,mid,high,avg,risk:bad/n,score:.7*avg+.3*low-(bad/n)*Math.max(30000,Math.abs(worth(s))*.5),cost:cost/n,rev:rev/n,fix:fix/n,fee:fee/n,runs}
}
function candidates(s,i,h){
 let f=s.firms[i],pool=choices(s,i).filter(a=>!a.locked)
 for(let p of [.9,1,1.12,1.25,1.4])if(f.price!==p)pool.push({type:'policy',i,price:p,goal:f.goal,effort:s.effort,label:'Set price to '+Math.round(p*100)+'%'})
 let plans=pool.map(a=>[a])
 if(h>100){
  for(let [id,next] of [['line','hire'],['learn','ip'],['web','ads'],['mgr','world'],['auto','new'],['ops','web'],['auto','world'],['care','new']]){
   let a=pool.find(x=>x.id===id),b=choices(s,i).find(x=>x.id===next)
   if(a&&b)plans.push([a,b])
  }
 }
 return plans
}
function investigate({s,i,n,h},progress=()=>{}){
 let all=candidates(s,i,h),count=all.length,b=6,offset=20000
 // Keep price tests from displacing different kinds of investment.
 let policies=all.filter(p=>p[0].type==='policy')
 let plans=all.filter(p=>p[0].type!=='policy')
 while(plans.length>4){
  let scores=plans.map(plan=>stats(s,plan,b,h,offset))
  plans=scores.sort((x,y)=>y.score-x.score).slice(0,Math.ceil(plans.length/2)).map(x=>x.plan)
  offset+=b;b*=2;progress({remaining:plans.length})
 }
 if(policies.length)plans.push(policies.map(p=>stats(s,p,48,h,18000)).sort((a,b)=>b.score-a.score)[0].plan)
 let base=stats(s,[],n,h),order=[base,...plans.map(p=>stats(s,p,n,h))].sort((x,y)=>y.score-x.score)
 let top=order[0]
 let sens=['demand','cost','fee','apr','shock','living','elasticity'].map(k=>{
  let change=Math.min(s.p[k]*1.1,limits[k][1])
  if(change===s.p[k])change=Math.max(limits[k][0],s.p[k]*.9)
  let delta=0
  for(let j=0;j<32;j++){
   let seed=(s.seed+Math.imul(j+1,104729))>>>0
   delta+=roll(s,top.plan,h,seed,{[k]:change}).w-roll(s,top.plan,h,seed).w
  }
  return {k,change,delta:delta/32}
 }).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta))
 return {order,sens,count,n,h}
}
if(typeof importScripts==='function')onmessage=e=>{try{postMessage(investigate(e.data,p=>postMessage(p)))}catch(e){postMessage({error:e.message})}}
else module.exports={investigate,stats,roll}
