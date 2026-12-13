const assert=require('node:assert/strict')
const {start,run,choices,enact,worth,inventory,copy,economics,random,params,limits,defaults}=require('./docs/engine')
const {newLine,perform,simulate,parallel,validate}=require('./docs/timeline')
const {investigate}=require('./docs/lab')
const close=(a,b)=>assert(Math.abs(a-b)<1e-5+Math.abs(b)*1e-9,a+' != '+b)
let checks=0
function books(s){
 checks++
 close(worth(s),s.base+s.earnings-s.draws)
 close(s.earnings,s.revenue-s.unitCosts-s.fixed-s.fees-s.interest-s.wear+s.rent-s.spend)
 for(let f of s.firms){
  assert(f.stock>=0&&f.value>=0&&f.sold<=f.requests)
  assert.equal(f.stock,f.made-f.sold)
  if(!f.stock)close(f.value,0)
 }
 assert(s.debt>=0&&s.plant>=0&&s.assets>=0)
 for(let x of Object.values(s))if(typeof x==='number')assert(Number.isFinite(x))
}
function doIt(s,id,arg=null){let x=choices(s,0).find(a=>a.id===id&&a.arg===arg);assert(x&&!x.locked,id);assert(enact(s,x));books(s)}
let s=start()
for(let id of ['asset','sell','loan','pay','line','hire','ops'])doIt(s,id)
run(s,360);books(s)
let crash=start({cash:0,assets:0})
run(crash,360);assert.equal(crash.day,1);assert(crash.cash<0)
doIt(crash,'rescue');run(crash,30);assert.equal(crash.day,31);assert(crash.cash>0);books(crash)
console.log('PASS transactions, inventory, negative cash, suspension and recovery')
let t=newLine()
function add(o){t.ops.push(o)}
add({type:'time',n:30});add({id:'auto',arg:null,i:0,label:'AI'});add({type:'time',n:360})
let u=parallel(t,1,'Branch');u.ops.push({type:'time',n:360})
let a=simulate(t),b=simulate(u)
assert.notEqual(worth(a),worth(b));assert.equal(a.market,b.market);assert.equal(a.day,b.day)
assert.deepEqual(a,simulate(t));assert.equal(t.ops.length,3)
let game={version:1,active:1,lines:[t,u]}
assert.deepEqual(validate(JSON.parse(JSON.stringify(game))),game)
assert.deepEqual(simulate(copy(game.lines[0])),a)
assert.throws(()=>validate({...game,active:8}));assert.throws(()=>validate({...game,active:0,lines:[{...t,ops:[{type:'time',n:-1}]}]}))
console.log('PASS matched shocks, alternate outcomes, reproducibility, save replay and rejection')
let good=0,bad=0
for(let seed=0;seed<100;seed++){
 let s=start({seed,cash:1e6})
 doIt(s,'launch',1);doIt(s,'buy',3);doIt(s,'world','Singapore')
 run(s,24);books(s);run(s,21);books(s);run(s,10);books(s)
 if(s.firms.length===3&&s.firms[0].countries[0]==='Singapore')good++
 else bad++
}
assert(good>0&&bad>0)
console.log('PASS launch, acquisition, exports and project failure recovery',good,bad)
for(let z=0;z<40;z++){
 let s=start({cash:2e6,seed:z})
 for(let i=0;i<100;i++){
  let f=Math.floor(random(z,i)*s.firms.length)
  let pool=choices(s,f).filter(a=>!a.locked)
  if(pool.length)enact(s,pool[Math.floor(random(z,i,3)*pool.length)])
  if(i%10===0)for(let k in params)s.p[k]=limits[k][random(z,i,k.length)<.5?0:1]
  run(s,30);books(s)
 }
}
let long=start({cash:5e7});run(long,360*200);assert.equal(long.day,72000);books(long)
console.log('PASS parameter extremes, stability for 200 years and',checks,'balance checks')
let lab=investigate({s:start(),i:0,n:1024,h:360}),other=start()
assert(lab.order.every(a=>a.runs.length===1024&&a.low<=a.mid&&a.mid<=a.high&&Number.isFinite(a.score)))
assert(lab.order.some(a=>!a.plan.length))
other.p.elasticity=4
let test=investigate({s:other,i:0,n:128,h:360})
assert.notDeepEqual(lab.order[0].plan,test.order[0].plan)
console.log('PASS 1024 paths per finalist, ranks change with elasticity',lab.order.map(x=>x.plan.map(a=>a.label)),test.order[0].plan.map(a=>a.label))
