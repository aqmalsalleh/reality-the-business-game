'use strict'
const assert=require('node:assert/strict')
const T=require('./docs/tale'),I=Intelligence
const roundtrip=t=>validate(copy({version:1,lines:[t],active:0})).lines[0]
function setup(seed,person=6,auto=true,init={}){
 const t={...newLine('Story',{...defaults,seed,...init}),world:2}
 t.ops.push(I.climate(seed))
 const s=I.launch(t,person,seed+199,'sprint')
 T.init(t,s,auto)
 return {t,s}
}
const check=(s,t)=>{
 assert(!Object.hasOwn(s,'receipts'))
 assert(Math.abs(worth(s)-s.base-s.earnings+s.draws)<.001)
 assert.deepEqual(copy(simulate(t)),copy(s))
 assert.deepEqual(roundtrip(t),copy(t))
 for(const f of t.story.frames){
  assert.doesNotMatch(f.title+' '+f.body,/NaN|undefined|Infinity|\[object Object\]/)
  assert(T.duration(f,1)>=9300)
  assert(T.duration(f,0)>T.duration(f,1)&&T.duration(f,1)>T.duration(f,2)&&T.duration(f,2)>T.duration(f,3))
  assert(['begin','shop','work','rain','parcels','rest','tech','port','city'].includes(f.art))
 }
}
function turn(s,t,mode='sprint'){
 const before=copy(s),length=t.ops.length
 const r=I.plan(s,t.pilot,mode)
 assert(r.root>=7&&r.depth>=5&&r.n>=3)
 const decision=T.proposal(t,s,r)
 assert.equal(decision.key,I.code(r.action))
 assert.equal(decision.at,length)
 assert.equal(t.ops.length,length)
 assert.deepEqual(copy(s),before)
 const stored=roundtrip(t),restored=simulate(stored)
 assert.deepEqual(I.plan(restored,stored.pilot,mode),r)
 const plain=copy(t)
 delete plain.story
 const raw=simulate(plain)
 const e=I.executeTurn(raw,plain,r)
 const frame=T.resolve(t,s,r)
 assert.deepEqual(copy(s),copy(raw))
 assert.deepEqual(t.pilot,plain.pilot)
 assert.deepEqual(t.ops,plain.ops)
 assert.deepEqual(decision.why,e.notes.slice(0,6))
 assert.equal(frame.review,t.pilot.entries.length-1)
 assert.equal(t.story.frames[t.story.pos],frame)
 assert.equal(frame.type,'outcome')
 assert.equal(frame.wealth,worth(s))
 assert.equal(frame.cash,s.cash)
 assert.equal(frame.day,s.day)
 assert.equal(frame.at,length)
 assert.equal(frame.end,t.ops.length)
 assert.equal(frame.results.span,s.day-before.day)
 assert.equal(frame.results.profit,s.earnings-before.earnings)
 assert.equal(frame.results.oldCash,before.cash)
 const i=r.action.i
 assert.equal(frame.results.sold,s.firms[i].sold-before.firms[i].sold)
 assert.equal(frame.results.requests,s.firms[i].requests-before.firms[i].requests)
 assert.equal(frame.results.missed,frame.results.requests-frame.results.sold)
 if(r.action.type==='policy'&&r.action.label.startsWith('Set')){
  assert(frame.body.includes(T.rm(economics(s,s.firms[i],i).price)))
  assert(frame.body.includes(frame.results.sold.toLocaleString('en-US')))
 }
 if(e.failed)assert(frame.body.includes('failed'))
 T.situation(t,s)
 check(s,t)
 return e.code
}
let count=0,paths=new Set()
for(let p=0;p<7;p++){
 let {s,t}=setup(4601+p,p),path=[]
 for(let i=0;i<12&&!I.terminal(s,t.pilot);i++){
  path.push(turn(s,t,i===0?'mobile':'sprint'));count++
 }
 paths.add(path.join(','))
 const saved=copy(t)
 let f=t.story.frames.filter(f=>f.type==='decision')[1]
 const fork=T.fork(t,f.at,'Alternative')
 const prior=simulate(fork)
 assert.equal(prior.day,f.day)
 assert.equal(worth(prior),f.wealth)
 assert.equal(fork.pilot.entries.length,1)
 T.situation(fork,prior)
 T.choose(fork,prior,T.moves(prior,fork).find(a=>a.id==='wait'))
 check(prior,fork)
 assert.deepEqual(copy(t),saved)
}
assert(paths.size>=4)
console.log('PASS',count,'planned story turns identical to direct V2 execution, matched notes, pending reloads, fork isolation,',paths.size,'different paths')
function replay(){
 const {s,t}=setup(11871,4)
 for(let j=0;j<6&&!I.terminal(s,t.pilot);j++)turn(s,t)
 return t
}
let record=replay()
assert.deepEqual(replay(),record)
let corrupt=copy(record)
corrupt.story.frames.find(f=>f.results).results.span='invalid'
assert.throws(()=>roundtrip(corrupt))
corrupt=copy(record);corrupt.story.pos=1e7;assert.throws(()=>roundtrip(corrupt))
console.log('PASS deterministic scene replay and malformed save rejection')
{
 let {t,s}=setup(14,2,false)
 assert.match(T.home(s).body,/three employees and RM80,000/)
 let choices=T.moves(s,t)
 assert.equal(choices[3].id,'wait')
 for(let action of choices){
  const game=setup(14,2,false)
  assert(!action.locked)
  const f=T.choose(game.t,game.s,action)
  assert(f.player)
  const e=game.t.pilot.entries[0]
  assert.equal(e.roots,0)
  assert.equal(e.notes.length,8)
  assert.equal(e.notes[3],T.describe(s,action).title)
  assert(!e.notes[2].split(' · ').includes(e.notes[3]))
  assert.equal(game.s.day,f.results.span)
  if(game.s.day<90){assert(game.s.cash<0);assert.match(f.body,/Trading stopped/)}
  else assert.equal(game.s.day,90)
  check(game.s,game.t)
 }
 console.log('PASS all',choices.length,'opening actions, tradeoffs, costs and financial reconciliation')
}
let failed=0,success=0
for(let seed=1;seed<=40;seed++){
 let {s,t}=setup(seed,6,false)
 const a=T.moves(s,t).find(a=>a.id==='auto')
 let f=T.choose(t,s,a)
 if(s.firms[0].tech){
  assert.match(f.body,/Automation is up and running/);success++
 }else{
  assert.match(f.body,/failed/);assert.match(f.body,/RM10,200/);failed++
 }
 T.situation(t,s)
 t.story.auto=true
 if(seed===2)turn(s,t)
 check(s,t)
}
assert(failed&&success)
console.log('PASS project outcomes,',success,'automation successes and',failed,'failures, manual to autonomous handover')
{
 let {s,t}=setup(231,6,false,{cash:0,assets:0})
 let f=T.choose(t,s,T.moves(s,t).find(z=>z.id==='wait'))
 assert(T.crisis(s)&&s.day===1)
 assert.match(f.body,/Trading stopped after 1 day /)
 assert.equal(T.situation(t,s).type,'crisis')
 let branch=parallel(t,t.ops.length,'Recover')
 const aid=T.moves(s,branch).find(a=>a.id==='rescue')
 let old=s.debt
 T.choose(branch,s,aid)
 assert(!T.crisis(s)&&s.debt===old+30000)
 assert(T.crisis(simulate(t)))
 T.situation(branch,s)
 T.choose(branch,s,T.moves(s,branch).find(a=>a.id==='wait'))
 check(s,branch)
 console.log('PASS insolvency, recovery and preservation of original failure')
}
{
 // Continue from a pre-existing project and verify the delayed settlement.
 const {t,s}=setup(401)
 delete t.story
 const command={i:0,id:'ops',arg:null,label:'Streamline operations'}
 assert(perform(s,command,t.goals));t.ops.push(command)
 let legacy=newLine()
 legacy.ops.push({type:'time',n:30})
 const restored=validate(copy({version:1,active:1,lines:[legacy,t]}))
 assert.equal(Math.round(worth(simulate(restored.lines[0]))),124885)
 assert(!restored.lines[1].story)
 const branch=parallel(restored.lines[1],t.ops.length,'Continuation')
 T.init(branch,s,false)
 T.choose(branch,s,T.moves(s,branch).find(a=>a.id==='wait'))
 assert(branch.story.frames.some(f=>f.body.includes('earlier commitment')))
 assert(!t.story)
 check(s,branch)
 console.log('PASS mixed V1 and V2 save, ongoing project carried into V3')
}
{
 const {t,s}=setup(1018,0)
 for(let j=0;j<80;j++){
  assert(!I.terminal(s,t.pilot))
  let r=I.plan(s,t.pilot,'sprint')
  T.proposal(t,s,r);T.resolve(t,s,r);T.situation(t,s)
 }
 assert.equal(s.day,7200)
 check(s,t)
 assert.equal(new Set(t.story.frames.filter(f=>f.badge).map(f=>f.badge)).size,t.story.frames.filter(f=>f.badge).length)
 console.log('PASS 20-year story,',t.story.frames.length,'scenes, save size',JSON.stringify(t).length,'characters')
}
{
 const {t,s}=setup(7,6,false)
 const opening=worth(s)
 const f=T.choose(t,s,T.moves(s,t).find(a=>a.id==='ops'))
 assert(s.earnings>0&&s.draws>s.earnings&&s.firms[0].ops===1)
 assert.equal(f.results.draws,s.draws)
 assert(f.body.includes('earned '+T.rm(s.earnings)+' in profit'))
 assert(f.body.includes('living costs came to '+T.rm(s.draws)))
 assert(f.body.includes('net worth fell by '+T.rm(opening-worth(s))))
 check(s,t)
 console.log('PASS profitable quarter with falling personal net worth and actual owner withdrawals')
}
