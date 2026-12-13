const assert=require('node:assert/strict'),I=require('./docs/intelligence')
const close=(a,b)=>assert(Math.abs(a-b)<.0001+Math.abs(b)*1e-9,[a,b])
function books(s){
 close(worth(s),s.base+s.earnings-s.draws)
 close(s.earnings,s.revenue-s.unitCosts-s.fees-s.fixed-s.wear-s.interest-s.spend+s.rent)
 for(let f of s.firms){
  assert.equal(f.stock,f.made-f.sold)
  assert(f.stock>=0&&f.sold<=f.requests&&f.value>=0)
  if(f.stock===0)close(f.value,0)
 }
 assert(s.debt>=0&&s.assets>=0&&s.plant>=0)
 for(let pair of Object.values(s.rivals||{}))for(let v of pair)assert(v.gap<=.20000001)
}
let legacy=newLine();legacy.ops.push({type:'time',n:30})
assert.equal(Math.round(worth(simulate(legacy))),124885)
let old=simulate(legacy)
assert(!old.rivals)
let from=parallel(legacy,1,'New');I.launch(from,0,40);assert(simulate(from).rivals);assert.deepEqual(simulate(legacy),old)
let legacyGame={version:1,active:0,lines:[legacy,from]}
validate(copy(legacyGame))
console.log('PASS V1 balances, old saves and opt-in competitive fork')
let improvements=0,gap=0,coin=0,worst=0,counts={}
for(let j=0;j<10000;j++){
 let pay=i=>Array.from({length:4},(_,c)=>random(200,j,i+c)),r=pay(4),c=pay(8),z=kite(r,c,.65,.35)
 let d=regret(r,c,z.x,z.y),q=regret(r,c,.5,.5)
 assert(z.x>=0&&z.x<=1&&z.y>=0&&z.y<=1&&Math.max(d.a,d.b)<=.200000001)
 worst=Math.max(worst,z.gap);counts[z.method]=(counts[z.method]||0)+1;gap+=z.gap;coin+=Math.max(q.a,q.b);improvements+=+(z.before>.2)
}
console.log('PASS 10000 random price games',counts,{repairs:improvements,meanRegret:gap/1e4,coin:coin/1e4,worst})
let total=0,dead=0,prices=new Set(),changes=new Set(),s=evolve(start({cash:1e8}))
for(let j=0;j<72000;j++){
 let f=s.firms[0],made=f.made
 let bank=f.bank
 tick(s)
 let v=economics(s,f,0)
 assert(f.made-made<=Math.floor(v.capacity+bank+1e-6))
 if(j%30===0){books(s);for(let x of s.rivals[0]){prices.add(x.price);changes.add(x.move);dead+=+(x.cash<0);total++}}
}
assert.equal(s.day,72000);assert(prices.size>=2&&changes.size>=4)
console.log('PASS daily production limits for 200 years, monthly balances and competing investments',changes)
let failures=evolve(start({cash:1e7}));failures.p.cost=2;failures.p.demand=.3
run(failures,720);assert(failures.rivals[0].some(x=>x.cash<=0||x.generation));books(failures)
let bankrupt=evolve(start({cash:0}));run(bankrupt,90);assert(I.terminal(bankrupt,I.pilot(1,3)))
assert(action(bankrupt,{id:'rescue',i:0,arg:null}));run(bankrupt,30);books(bankrupt);assert.equal(bankrupt.day,31)
console.log('PASS rival distress, cash crisis and recovery')
let t={...newLine(),world:2},paths=new Set(),entries=0
for(let i=0;i<7;i++){
 let a=I.journey(t,i,19342,3),b=I.journey(t,i,19342,3)
 assert.deepEqual(a,b);paths.add(a.t.pilot.entries.map(x=>x.key).join('-'))
 let saved=validate(copy({version:1,active:0,lines:[legacy,a.t]}))
 let full=simulate(saved.lines[1]);books(full)
 close(worth(full),a.end.wealth)
 let p=a.t.pilot
 for(let j=0;j<p.entries.length;j++){
  let e=p.entries[j],v=simulate(parallel(a.t,e.end,'Replay'))
  books(v);close(e.wealth,worth(v));assert.equal(v.day,e.day)
  assert.equal(e.notes.length,8);assert.equal(e.notes[3],e.name)
  assert(e.notes[6].includes(Math.round(Math.abs(e.delta)).toLocaleString('en-US')))
  assert(!e.notes.join('').match(/undefined|NaN|Infinity/))
  let start=simulate(parallel(a.t,e.at,'Before'))
  run(start,e.day-e.start)
  if(start.day===e.day)close(e.effect,e.wealth-worth(start))
  entries++
 }
 let x=I.robustness(a.t);assert(x.wins<=x.n&&x.bad<=x.n)
}
assert(paths.size>=5)
console.log('PASS identical repeat seeds, distinct strategies',paths.size,'verified decision outcomes, replay and counterfactuals',entries)
let q={...newLine(),world:2},w=I.launch(q,6,909),original=copy(w)
let rec=I.plan(w,q.pilot,'mobile')
assert.deepEqual(w,original)
assert.equal(rec.depth,8);assert(rec.low<=rec.mid&&rec.mid<=rec.high&&rec.risk>=0&&rec.risk<=1)
let desc=I.explain(w,rec)
assert(desc[5].includes(Math.round(rec.mid).toLocaleString('en-US')))
for(let option of rec.alternatives)assert(desc[2].includes(option.name))
let e=I.executeTurn(w,q,rec,90,true)
assert(e.day>0&&e.day<=90)
assert.deepEqual(simulate(q),w)
let x=I.trial(t,773,0,20,1),y=I.trial(t,773,1,20,1)
for(let z of [x,y]){
 let final=simulate(z.t);books(final);close(worth(final),z.end.wealth)
 assert.equal(final.seed,773)
 assert(z.end.day===7200||z.reason)
}
console.log('PASS worker input isolation, forecast values, event stepping, 20-year trials',x.end.day,y.end.day)
