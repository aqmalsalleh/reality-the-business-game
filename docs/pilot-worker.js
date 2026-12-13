importScripts('engine.js?v=4','life.js?v=4','timeline.js?v=4','intelligence.js?v=4')
onmessage=({data:d})=>{
 try{
  if(d.job==='plan')postMessage({r:Intelligence.plan(d.s,d.b,d.mode)})
  if(d.job==='test')postMessage({test:Intelligence.robustness(d.t)})
  if(d.job==='battle'){
   for(let k=0;k<d.count;k++){
    let seed=Math.floor(random(d.seed,k,833)*4294967296)
    for(let person of d.people)postMessage({person,k,trial:Intelligence.trial(d.t,seed,person,d.years,k+1)})
   }
   postMessage({done:true})
  }
 }catch(e){postMessage({error:String(e.message)})}
}
