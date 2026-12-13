'use strict'
const assert=require('node:assert/strict')
const T=require('./docs/tale'),I=Intelligence,L=Life,P=require('./docs/intent')
const close=(a,b)=>assert(Math.abs(a-b)<.0001,a+' != '+b)
function begin(c={},init={},seed=123){
 const t={...newLine('Life',{...defaults,seed,...init}),world:2}
 t.ops.push({type:'origin',config:{...L.defaults4,...c},label:'Begin a life'},I.climate(seed))
 const s=I.launch(t,6,seed,'sprint')
 T.init(t,s,true)
 return {s,t}
}
function books(s){
 close(worth(s),s.base+s.earnings+s.life.earned-s.draws)
 close(s.earnings,s.revenue-s.unitCosts-s.fixed-s.fees-s.interest-s.wear+s.rent-s.spend)
 assert(s.life.used>=0&&s.life.used<=100&&s.life.building>=0)
}
function check(t,s){
 const game=validate(copy({version:1,active:0,lines:[t]}))
 assert.deepEqual(copy(simulate(game.lines[0])),copy(s))
 books(s)
 for(const f of t.story.frames)assert.doesNotMatch(f.body+f.title,/undefined|NaN|Infinity|\[object Object\]/)
}
const q=(s,k,...v)=>L.quote(s,[L.step(s,k,v)])
function apply(s,k,...v){
 const result=L.quote(s,[L.step(s,k,v)],true)
 assert(result.a,result.error)
 books(s)
 return result
}
function read(s,text,keys){
 const r=P.parse(s,text)
 assert.deepEqual(r.errors,[])
 assert.deepEqual(r.steps.map(x=>x.k),keys)
 return r.steps
}
{
 const {s,t}=begin({months:7})
 for(const d of [3,2,1]){
  const before=copy(s),len=t.ops.length,r=I.plan(s,t.pilot,'sprint')
  assert.equal(r.depth,d)
  T.proposal(t,s,r)
  assert.deepEqual(copy(s),before)
  assert.equal(t.ops.length,len)
  check(t,s)
  const f=T.resolve(t,s,r)
  assert.equal(f.results.span,d===1?30:90)
  close(f.results.profit,s.earnings-before.earnings)
  check(t,s)
  if(d!==1)T.situation(t,s)
 }
 assert.equal(s.day,210)
 assert.equal(L.left(s),0)
 assert(I.terminal(s,t.pilot))
 assert.throws(()=>I.executeTurn(s,t,{}))
 const op={type:'extend',months:1,label:'Add one month'}
 assert(perform(s,op,t.goals));t.ops.push(op)
 T.situation(t,s)
 T.choose(t,s,T.moves(s,t).find(a=>a.id==='wait'))
 assert.equal(s.day,240)
 assert.equal(s.life.age,32*12+8)
 check(t,s)
 console.log('PASS planning before consent, horizon, exact endpoint, extension, restoration')
}
{
 const {s,t}=begin()
 const before=copy(s)
 const parts=read(s,'I want to buy a piece of land, build a factory on half of it and reserve the remaining half for future expansion.',['land','factory'])
 const plan=L.quote(s,parts)
 assert.deepEqual(copy(s),before)
 assert.equal(plan.change,0);assert.equal(plan.after,25000)
 assert(plan.due>=3*420)
 const base=t.ops.length
 const f=T.choose(t,s,plan.a)
 assert.equal(s.life.used,50)
 assert.equal(s.life.building,25000)
 assert.deepEqual(f.changes.map(x=>x[1]),[-55000,55000])
 assert(q(s,'sell',2).error)
 const saved=copy(t)
 const b=T.fork(t,base,'What if'),alt=simulate(b)
 assert.equal(alt.life.land,0)
 assert.deepEqual(copy(t),saved)
 T.situation(t,s)
 T.choose(t,s,T.moves(s,t).find(a=>a.id==='wait'))
 assert.equal(s.life.building,0)
 assert.equal(s.life.factory,s.life.failed?0:25000)
 assert(s.life.news.some(x=>/factory/.test(x.title)))
 check(t,s)
 const invalid=copy(t);invalid.ops[base].steps[1].v[0]=150
 assert.throws(()=>validate({version:1,active:0,lines:[invalid]}))
 console.log('PASS construction, animated deltas, branching, invalid command rejection')
}
{
 const {s,t}=begin()
 let steps=read(s,'I want to increase my product price to RM159, hire three additional tailors at RM2,500 per month and reduce my advertising expenditure.',['price','hire'])
 assert.deepEqual(steps.map(x=>x.v),[[159],[3,2500,0,0]])
 close(L.quote(s,steps).due,7500)
 const guard=read(s,'I want to send my children to private school while maintaining enough cash reserves to operate my business for six months.',['school','buffer'])
 assert.equal(guard[1].v[0],6)
 assert(L.quote(s,guard).error)
 read(s,'I want to gradually reduce my involvement in the business and prepare my eldest child to eventually take over.',['hours','mentor'])
 read(s,'I want to enter politics without jeopardizing my companies or my family’s financial security.',['serve','buffer'])
 assert(P.parse(s,'buy a rocket and sell the moon').errors.length)
 assert(P.parse(s,'don’t hire ten tailors').errors.length)
 assert(P.parse(s,'buy land for -RM40000').errors.length)
 assert(q(s,'price',1).error&&q(s,'hire',-3).error&&q(s,'borrow',1e6).error)
 T.choose(t,s,L.quote(s,steps).a)
 close(economics(s,s.firms[0],0).price,159)
 if(!s.life.failed){assert.equal(s.firms[0].n,6);close(s.firms[0].nExtra*30,3*(2500-4050))}
 check(t,s)
 console.log('PASS plain English, numerical terms, payroll, infeasible reserves and unsupported requests')
}
{
 const {s}=begin({age:50,kids:[17]}, {cash:600000})
 const old=worth(s)
 apply(s,'home',100000);apply(s,'car',15000);apply(s,'borrow',10000,500)
 close(worth(s),old)
 apply(s,'sell',1);close(worth(s),old-5000)
 apply(s,'school',1,800,0)
 apply(s,'mentor',1)
 assert(q(s,'inherit',0).error&&q(s,'election').error)
 const debt=s.debt
 run(s,360);books(s)
 close(s.debt,debt-6000)
 assert.equal(s.life.kids[0].fee,0)
 assert.equal(s.life.kids[0].practice,12)
 const v=worth(s)
 apply(s,'inherit',0);close(worth(s),v)
 assert.equal(s.life.gen,2);assert.equal(s.life.age,216)
 apply(s,'serve',4);run(s,540)
 assert(s.life.trust>=32)
 apply(s,'election');run(s,90);books(s)
 assert.equal(s.life.campaign,0)
 assert(s.life.news.some(x=>x.art==='civic'))
 console.log('PASS home sale, depreciation, repayments, education, succession, public office')
}
{
 const {s,t}=begin({income:5200,living:2800,role:0,kids:[]},{plant:0,assets:0,debt:0,cash:6500})
 const r=I.plan(s,t.pilot,'sprint')
 assert(r.action)
 T.choose(t,s,T.moves(s,t).find(a=>a.id==='wait'))
 close(s.earnings,0);close(s.cash,13700);close(s.life.earned,15600)
 check(t,s)
 const crash=begin({role:0,income:0},{cash:10,assets:0,plant:0,debt:0})
 T.choose(crash.t,crash.s,T.moves(crash.s,crash.t).find(a=>a.id==='wait'))
 assert(crash.s.cash<0)
 T.choose(crash.t,crash.s,T.moves(crash.s,crash.t).find(a=>a.id==='rescue'))
 assert(crash.s.cash>0)
 check(crash.t,crash.s)
 console.log('PASS employed start, income separate from profit, cash crisis and recovery')
}
