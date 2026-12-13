// A finite English grammar. No code evaluation, remote calls or inferred transactions.
const Intent=(()=>{
const words={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twelve:12,twenty:20}
function parse(s,source){
 const L=Life,l=s.life
 let steps=[],errors=[],notes=[]
 const add=(k,...v)=>steps.push(L.step(s,k,v))
 const number=x=>x==null?undefined:parseFloat(x)*(x.endsWith('k')?1000:x.endsWith('m')?1000000:1)
 let input=source.toLowerCase().replace(/’/g,"'").replace(/(\d),(?=\d{3}\b)/g,'$1').replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty)\b/g,x=>words[x]).replace(/ringgit/g,'rm').trim()
 if(!input||input.length>600)return {steps,notes,errors:['Write a decision in up to 600 characters.']}
 let parts=input.split(/\s*(?:[,;\n]+|\.(?!\d)|\b(?:and then|then|and|while|plus|but|provided that|only if|if)\b)\s*/).filter(Boolean)
 for(let q of parts){
  let amount=number(q.match(/(?:rm\s*|\b)(\d+(?:\.\d+)?[km]?)\b(?!\s*(?:%|months?|days?|years?|hours?|tailors?|employees?|workers?|people|managers?|stations?|additional|more))/)?.[1])
  let cash=number(q.match(/rm\s*(\d+(?:\.\d+)?[km]?)\b/)?.[1])??amount
  let months=+(q.match(/(\d+)\s*months?/)?.[1]||0)
  let hours=+(q.match(/(\d+)\s*h(?:ours?|rs?)?\b/)?.[1]||0)
  let days=+(q.match(/(\d+)\s*days?/)?.[1]||0)
  let portion=+(q.match(/(\d+)\s*%/)?.[1]||(/half/.test(q)?50:0))
  let get=(v,fallback,label)=>{if(v!=null)return v;notes.push('Suggested '+label+'. You can change it below.');return fallback}
  const unsupported=()=>errors.push('I could not safely translate “'+q+'”. Reword or remove this part.')
  if(/\b(?:not|never|unless|except|or|don't|without)\b/.test(q)&&!q.includes('without jeopardizing')||/-\s*(?:rm)?\s*\d/.test(q)){unsupported();continue}
  if(/^(?:i have|my cash is|cash is|i can afford|i have at least|cash reaches)\b/.test(q)){
   if(cash==null||/below|less|under|not|never/.test(q)){unsupported();continue}
   if(s.cash<cash)errors.push('Your current cash is below the condition you set. Try again later.')
   else notes.push('Your starting cash meets the RM'+cash.toLocaleString('en-US')+' condition. This is a one-time check.')
   continue
  }
  if(/(remaining|other) half|rest of the (?:land|plot)/.test(q)&&steps.some(a=>a.k==='factory')){notes.push('The unused share stays vacant.');continue}
  if(/(politic|public office|election|stand for|run for)/.test(q)){
   if(l.trust>=32&&l.service>=2)add('election')
   else{add('serve',hours||2);notes.push('Begin with community work. A council bid needs 32 trust and two hours of service a day. No election will be entered yet.')}
   if(/without jeopardizing/.test(q)){add('buffer',Math.max(3,l.buffer),l.floor);notes.push('The cash check cannot guarantee financial security.')}
  }else if(/(reserve|cash (?:above|over|exceeds|remains)|protect|keep |maintain|at least|left in cash|savings buffer)/.test(q)&&!/(stock|inventory|land|hours?)/.test(q)){
   if(!months&&cash==null){errors.push('How much cash or how many months of bills should stay in reserve?');continue}
   add('buffer',months||l.buffer,cash??l.floor)
   notes.push('The reserve is checked after all steps. Future trading can still reduce it.')
  }else if(/(price|sell (?:at|for)|charge |discount)/.test(q)){
   if(portion){let sign=/cut|drop|discount|reduc|lower/.test(q)?-1:1;add('price',Math.round(economics(s,s.firms[0],0).price*(100+sign*portion))/100)}
   else if(cash!=null)add('price',cash)
   else errors.push('What selling price or percentage change do you want?')
  }else if(/\b(hire|recruit|employ|add)\b/.test(q)&&/tailor|staff|worker|manager|specialist|employee|people|hire/.test(q)){
   let many=+(q.match(/(\d+)\s+(?:(?:more|additional|new|part[- ]time|full[- ]time)\s+)*(?:staff|workers?|people|specialists?|employees?|managers?|tailors?)/)?.[1]||1)
   let wage=number(q.match(/(?:rm\s*|(?:at|salary|pay|wage)\s+)(\d+(?:\.\d+)?k?)\b/)?.[1])
   if(/per (?:year|day|week|hour)|daily|weekly|hourly/.test(q)){errors.push('Use a monthly wage per person.');continue}
   add('hire',many,get(wage,/manager/.test(q)?5250:3000,'monthly wage'),+(/manager/.test(q)),+(/part[- ]time/.test(q)))
  }else if(/\bads?\b|marketing|advertis/.test(q)){
   let spend=s.firms[0].adSpend||0
   let cut=/cut|reduc|lower|decreas|stop/.test(q)
   if(cut&&!spend&&cash==null){notes.push('There is no recurring ad budget to cut. Earlier campaigns are already paid.');continue}
   let cost=/stop/.test(q)?0:cut&&cash!=null&&/by /.test(q)?Math.max(0,spend-cash):cut&&cash==null?Math.round(spend*(1-(portion||50)/100)):cash
   add('marketing',get(cost,1200,'monthly ad spend'),/retail/.test(q)?1:/search/.test(q)?2:0,months||3)
  }else if(/(private school|public school|tuition|education|university|overseas stud|study abroad|skills training)/.test(q)){
   let k=/overseas|abroad/.test(q)?4:/university|college/.test(q)?3:/tuition/.test(q)?2:/private/.test(q)?1:/skills/.test(q)?5:0
   add('school',k,cash??L.fees[k],/eldest|oldest/.test(q)?1:0)
  }else if(/(inherit|hand over|transfer ownership|pass (?:the|my) business)/.test(q)&&!/prepare|eventual/.test(q))add('inherit',0)
  else if(/successor|mentor|succession|take over|train my/.test(q))add('mentor',1)
  else if(/(family|children|kids)/.test(q)&&/hour|time/.test(q))add('time',hours||3)
  else if(/(involvement|work(ing)? (?:only |for |hours|\d)|hours? .*work|work less)/.test(q)){
   add('hours',hours||Math.max(3,s.effort-1))
   if(/gradual/.test(q))notes.push('This reduces your daily limit once. You decide when to take the next step.')
  }else if(/pay (?:down|off)|repay|reduce .*debt/.test(q))add('repay',cash??Math.floor(s.debt))
  else if(/borrow|loan|credit|mortgage/.test(q)){
   if(!cash){errors.push('How much should you borrow?');continue}
   let payment=number(q.match(/(?:pay|repay|principal)\s+(?:rm\s*)?(\d+k?)/)?.[1])
   add('borrow',cash,payment??l.payment)
  }else if(/\bsell\b/.test(q)&&/house|car|vehicle|home|land|rental|property/.test(q))add('sell',/home|house/.test(q)?1:/land/.test(q)?2:/vehicle|car/.test(q)?3:0)
  else if(/factory|premises/.test(q)&&/build|construct|erect/.test(q))add('factory',portion||Math.min(50,100-l.used),get(cash,25000,'construction budget'))
  else if(/\bland\b|\bplot\b/.test(q)&&/buy|acquire|purchase/.test(q))add('land',get(cash,30000,'land budget'))
  else if(/renovat/.test(q))add('renovate',get(cash,8000,'renovation budget'))
  else if(/rent(al)? (property|unit|apartment)|investment property|real estate/.test(q))add('rent',get(cash,20000,'rental investment'))
  else if(/house\b|home\b/.test(q)&&/buy|build|purchase|construct/.test(q)){
   if(/build|construct/.test(q))add('build',portion||50,get(cash,80000,'building budget'))
   else add('home',get(cash,120000,'home budget'))
  }else if(/\bcar\b|vehicle/.test(q)&&/buy|purchase|get |acquire/.test(q))add('car',get(cash,28000,'vehicle price'))
  else if(/travel|holiday|trip|vacation/.test(q))add('travel',get(cash,2500,'travel budget'),days||7)
  else if(/hobb|leisure/.test(q))add('hobby',get(cash,250,'hobby budget'))
  else if(/living (?:cost|expense)|household/.test(q))add('budget',get(cash,s.p.living,'monthly budget'))
  else if(/charity|donate|donation/.test(q))add('donate',get(cash,1000,'gift'))
  else if(/serve|community|volunteer/.test(q))add('serve',hours||2)
  else if(/marry|marri|wedding/.test(q))add('marry',cash??5000)
  else if(/(?:have|welcome|adopt) (?:another |a |my )?(?:baby|child)/.test(q))add('child',cash??2000)
  else if(/quit|leave my job/.test(q))add('quit')
  else if(/(?:focus on|prioriti[sz]e|aim for|goal is|pursue)/.test(q)&&/(legacy|wealth|freedom|balance)/.test(q))add('aim',/legacy/.test(q)?5:/wealth/.test(q)?1:/freedom/.test(q)?3:0)
  else if(/automation|automate/.test(q))add('tech',cash)
  else if(/inventory|stock/.test(q))add('inventory',days||1)
  else if(/stations?|sewing machines?/.test(q))add('stations',+(q.match(/\d+/)?.[0]||2))
  else if(/(?:open|launch|start).*(?:workshop|studio|business)/.test(q))add('studio',cash)
  else unsupported()
 }
 if(!steps.length&&!errors.length)errors.push('No new action is needed for that request.')
 return {steps,notes,errors}
}
return {parse}
})()
if(typeof module!=='undefined')module.exports=Intent
