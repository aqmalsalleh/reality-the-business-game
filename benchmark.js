// Offline reproducible experiment. No networking and no user saves.
const I=require('./docs/intelligence'),lab=require('./docs/lab')
const conditions=['neutral','lean','stress','growth']
function source(j){
 let t=newLine('Evaluation',{...defaults,seed:random(20974429,j,411)*4294967296>>>0})
 t.world=2
 let p=[{}, {cash:24000,cost:1.1,demand:.94},{cash:35000,cost:1.23,demand:.73,shock:1.6},{demand:1.21,elasticity:2.05}][j%4]
 if(p.cash){t.init.cash=p.cash;delete p.cash}
 t.ops.push({type:'params',p})
 return t
}
function match(j,kind){
 let t=source(j),seed=random(972021,j,955)*4294967296>>>0,s=I.launch(t,6,seed)
 let days=0,depth=0,peak=0,keys=[],k=performance.now(),n=0
 let main=['V1','V2'].includes(kind)
 while(s.day<720&&s.cash>=0&&!I.terminal(s,t.pilot)){
  n++
  if(kind==='V1'){
   s.meter={days:0}
   let a=lab.investigate({s,i:0,n:8,h:360}).order[0].plan
   days+=s.meter.days;delete s.meter
   if(a.length)I.apply(s,a[0])
   keys.push(a[0]?.id||a[0]?.label||'wait');depth+=a.length;peak=Math.max(peak,a.length)
   run(s,90)
  }else{
   let options=main?{setting:[12,2,8,6,40]}:{noSMC:kind==='noResample',greedy:kind==='noGumbel'}
   let r=I.plan(s,t.pilot,main||kind==='Balanced'?'mobile':'sprint',options)
   days+=r.work;depth+=r.moves;peak=Math.max(peak,r.moves)
   let e=I.executeTurn(s,t,r);keys.push(e.key)
  }
 }
 return {kind,j,seed:t.init.seed,conditions:conditions[j%4],wealth:Math.round(worth(s)),auto:+autonomy(s).toFixed(4),draws:s.crises,decisions:n,unique:new Set(keys).size,moves:depth,peak,days,ms:Math.round(performance.now()-k),keys}
}
function summarize(rows){
 let variants=[...new Set(rows.map(x=>x.kind))]
 for(let kind of variants){
  let a=rows.filter(r=>r.kind===kind),w=a.map(q=>q.wealth),mean=k=>I.mean(a.map(x=>x[k])),d=mean('decisions')
  console.log(kind,JSON.stringify({count:a.length,median:I.quant(w,.5),adverse:I.quant(w,.1),mean:I.mean(w),crisis:mean('draws'),utility:.7*I.mean(w)+.3*I.quant(w,.1)-60000*mean('draws'),autonomy:mean('auto'),unique:mean('unique'),moves:mean('moves')/d,max:Math.max(...a.map(x=>x.peak)),days:mean('days')/d,ms:mean('ms')/d}))
 }
}
if(require.main===module){
 let rows=[]
 for(let j=0;j<12;j++){
  for(let k of (j%2?['V2','V1']:['V1','V2']).concat(['Balanced','sprint','noResample','noGumbel'])){
   let r=match(j,k);rows.push(r)
   console.error(j,k,r.wealth)
  }
 }
 require('fs').writeFileSync('benchmarks.json',JSON.stringify(rows,null,1)+'\n')
 summarize(rows)
}
module.exports={match,summarize}
