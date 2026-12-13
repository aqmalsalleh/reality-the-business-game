const el=id=>document.getElementById(id)
const colors=['#61ebc1','#69b8ff','#ffab76','#ffda79','#5fdcff','#ff91bb','#b395ff','#81a1ff','#5ffff0']
const names=['Capital','Team','Production','Opportunities','Customers','Reputation','Technology','Knowledge']
const small=()=>matchMedia('(max-width:810px)').matches
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
let ctx,W,H,pts=[],scale=1,ox=0,oy=0,lastDraw=0,changed=true
function prep(c){
 let d=Math.min(2,devicePixelRatio)
 c.width=Math.round(c.clientWidth*d);c.height=Math.round(c.clientHeight*d)
 let g=c.getContext('2d');g.scale(d,d);return g
}
function halo(g,x,y,r,color,alpha){
 let a=g.createRadialGradient(x,y,0,x,y,r)
 a.addColorStop(0,color);a.addColorStop(1,color+'00');g.fillStyle=a;g.globalAlpha=alpha;g.fillRect(x-r,y-r,2*r,2*r);g.globalAlpha=1
}
function dot(g,x,y,r,c,a=1){
 g.fillStyle=c;g.globalAlpha=a;g.beginPath();g.arc(x,y,r,0,6.29);g.fill();g.globalAlpha=1
}
function background(){
 let c=el('sky'),g=prep(c),w=c.clientWidth,h=c.clientHeight
 g.fillStyle='#040813';g.fillRect(0,0,w,h)
 let n=0,rand=()=>random(71,++n,16)
 let field=Float32Array.from({length:65536},rand)
 function noise(x,y){
  let a=x|0,b=y|0,f=x-a,j=y-b,p=a+b*256&65535
  f=f*f*(3-2*f);j=j*j*(3-2*j)
  return (field[p]*(1-f)+field[p+1&65535]*f)*(1-j)+(field[p+256&65535]*(1-f)+field[p+257&65535]*f)*j
 }
 let neb=document.createElement('canvas'),v=neb.getContext('2d')
 let a=neb.width=Math.ceil(w*.65),b=neb.height=Math.ceil(h*.65),im=v.createImageData(a,b)
 for(let x=0;x<a;x++)for(let y=0;y<b;y++){
  let u=x/a,z=y/b,m=0,t=1
  for(let j=1;j<=64;j*=2){m+=t*(noise(3+j*u*4,7+j*z*3)-.5);t*=.58}
  let k=Math.exp(-Math.pow((z+u*.45-.76+m*.27)*6,2))*(.12+Math.abs(u-.5)*1.7)*Math.pow(Math.max(0,.52+m),2)
  let p=(x+y*a)*4
  im.data[p]=4+k*(u<.44?38:9);im.data[p+1]=8+10*Math.sin(z*3.14)+k*(u<.44?20:54);im.data[p+2]=18+15*Math.sin(z*3.14)+k*(u<.44?86:87);im.data[p+3]=255
 }
 v.putImageData(im,0,0);g.drawImage(neb,0,0,w,h)
 halo(g,w*.49,h*.47,w*.32,'#0b716e',.15)
 for(let i=0;i<w*h/185;i++){
  let x=w*rand(),y=h*rand(),s=rand()**5,r=s*.94+.19
  dot(g,x,y,r,rand()>.5?'#a4c5ff':'#efffff',.08+rand()*.52)
  if(s>.98){halo(g,x,y,6,'#76a9ff',.48);g.fillStyle='#b7deff85';g.fillRect(x-4,y-.3,8,.6);g.fillRect(x-.3,y-4,.6,8)}
 }
}
function layout(){
 let m=small(),w=el('map').clientWidth,h=el('map').clientHeight
 W=w;H=h;ctx=prep(el('space'))
 let narrow=w/h<1.16||w<580
 let unit=narrow?Math.min(w/390,h/463):Math.min(w/1190,h/550)
 let rad=narrow?clamp(23*unit,17,30):clamp(31*unit,20,39)
 let dx=narrow?Math.min(w*.365,h*.58):Math.min(w*.35,h*.78)
 let dy=narrow?h*(h<342?.35:.376):h*.35
 let cx=w*.5+ox,cy=h*(narrow?.45:.44)+oy
 let loc=narrow?[[-.95,-.45],[-.44,-.91],[.44,-.91],[.92,-.44],[.96,.36],[.49,1],[-.49,1],[-.96,.36],[0,0]]:[[-.94,-.39],[-.42,-.92],[.39,-.91],[.95,-.45],[.94,.43],[.43,.98],[-.4,.96],[-.99,.42],[0,0]]
 let core=narrow?clamp(49*unit,29,62):clamp(71*unit,41,94)
 pts=loc.map(([x,y],j)=>({x:cx+dx*x*scale,y:cy+dy*y*scale,r:(j===8?core:rad)*Math.sqrt(scale),c:colors[j]}))
 ;[...el('nodes').children].forEach((e,i)=>{
  let p=pts[i];e.style.cssText='left:'+p.x+'px;top:'+p.y+'px;--size:'+2*p.r+'px;--c:'+p.c
 })
 changed=true
}
function line(g,pts,c,width=1,a=1){
 g.strokeStyle=c;g.lineWidth=width;g.globalAlpha=a;g.beginPath();g.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);g.stroke();g.globalAlpha=1
}
function orbit(g,x,y,a,b,rot,col,opacity,start=0,end=6.284,width=1){
 g.beginPath();g.ellipse(x,y,a,b,rot,start,end);g.lineWidth=width;g.strokeStyle=col;g.globalAlpha=opacity;g.stroke();g.globalAlpha=1
}
function route(a,b,bend,t,bright,index){
 let g=ctx,dx=b.x-a.x,dy=b.y-a.y,m=(a.x+b.x)/2-dy*bend,n=(a.y+b.y)/2+dx*bend
 let gr=g.createLinearGradient(a.x,a.y,b.x,b.y);gr.addColorStop(0,a.c);gr.addColorStop(1,b.c)
 function path(size,alpha){
  g.beginPath();g.moveTo(a.x,a.y);g.quadraticCurveTo(m,n,b.x,b.y);g.strokeStyle=gr;g.lineWidth=size;g.globalAlpha=alpha;g.stroke();g.globalAlpha=1
 }
 if(bright){path(6,.055);path(2,.23);path(.85,.95)}
 else {g.setLineDash([2,5]);path(1,.46);g.setLineDash([])}
 let speed=bright?.00012:.000055
 for(let j=0;j<(bright?3:1);j++){
  let u=(t*speed+index*.237+j*.34)%1,v=1-u,x=a.x*v*v+2*m*v*u+b.x*u*u,y=a.y*v*v+2*n*v*u+b.y*u*u
  if(Math.hypot(x-a.x,y-a.y)<a.r||Math.hypot(x-b.x,y-b.y)<b.r)continue
  halo(g,x,y,bright?10:5,b.c,.7);dot(g,x,y,bright?1.8:1.2,'#efffff')
 }
}
function nucleus(g,p,t){
 let {x,y,r,c}=p,rot=t*.00014
 g.save();g.translate(x,y)
 halo(g,0,0,r*2.15,'#11edc5',.19)
 for(let j=0;j<4;j++){
  let rad=r*(1.04+j*.105)
  orbit(g,0,0,rad,rad,0,c,.17)
  if(j===1)g.setLineDash([1,4])
  for(let i=0;i<4;i++){
   let a=i*Math.PI*.5+rot*(j%2?-1:1)+j*1.25
   orbit(g,0,0,rad,rad,0,c,j===2?.26:.65,a,a+.35+j*.095,j===1?3:1)
   if(j===0||j===3)dot(g,Math.cos(a)*rad,Math.sin(a)*rad,1.6,c)
  }
  g.setLineDash([])
 }
 let grd=g.createRadialGradient(0,0,r*.05,0,0,r)
 ;[[0,'#0d383f'],[.65,'#0e514f'],[.92,'#178479'],[1,'#77ffe0']].forEach(([v,s])=>grd.addColorStop(v,s))
 dot(g,0,0,r,grd)
 for(let j=0;j<22;j++){
  let a=j*.286+rot
  orbit(g,0,0,r*Math.abs(Math.cos(a)),r,.47,c,.17)
  if(j<12)orbit(g,0,0,r*.99,r*(.46+.09*Math.cos(a*4)),a+rot,'#86ffeb',.32)
 }
 for(let j=0;j<540;j++){
  let z=2*random(64,j)-1,a=j*2.4+rot,rad=r*Math.sqrt(1-z*z)
  dot(g,rad*Math.cos(a),rad*Math.sin(a),.3+random(87,j)*.7,'#bafff7',.14+.68*Math.abs(Math.sin(a*3+z*7)))
 }
 halo(g,0,0,r*.94,'#013536',.95)
 orbit(g,0,0,r,r,0,'#92fff1',1,0,6.29,1.6)
 halo(g,r*.69,-r*.7,r*.49,'#64ffec',.66);halo(g,-r*.79,r*.6,r*.4,'#64ffec',.72)
 g.restore()
}
function draw(t){
 if(Story.visible())return
 requestAnimationFrame(draw)
 if(!pts.length||(!changed&&(reduce||t-lastDraw<40||el('panel').open)))return
 changed=false;lastDraw=t
 let g=ctx;g.clearRect(0,0,W,H)
 let p=pts[8],a=pts[3].x-p.x,b=pts[6].y-p.y
 for(let i=0;i<5;i++){
  g.setLineDash(i%2?[2,6]:[])
  orbit(g,p.x,p.y,a*(.94+i*.115),b*(.91+i*.14),-.08,'#83c9ff',.095+i*.008)
 }
 g.setLineDash([])
 for(let j=0;j<8;j++){
  route(pts[j],pts[(j+1)%8],-.16,t,false,j)
  route(p,pts[j],j%2?.11:-.12,t,true,j)
 }
 let f=current.firms[company]
 if(f.tech)route(pts[6],pts[2],-.26,t,true,1)
 if(f.web>.1)route(pts[4],pts[0],.29,t,true,5)
 if(f.mgr)route(pts[1],pts[6],.35,t,true,2)
 if(f.ip)route(pts[7],pts[2],.19,t,true,4)
 for(let i=0;i<current.firms.length-1&&i<16;i++){
  let angle=i*2.4+t*.00017,x=p.x+p.r*1.68*Math.cos(angle),y=p.y+p.r*1.68*Math.sin(angle)
  halo(g,x,y,13,'#5dffdf',.6);dot(g,x,y,3.4,'#b5fff2')
 }
 let q=pts[3]
 if(current.offer){g.setLineDash([3,6]);orbit(g,q.x,q.y,q.r+12,q.r+12,t*.00024,q.c,.86);g.setLineDash([])}
 // Attention, rivalry and foreign reach are distinct rings.
 let u=autonomy(current),drain=f.rival
 orbit(g,p.x,p.y,p.r*1.44,p.r*1.44,0,'#71ffe5',.72,-1.57,-1.57+u*6.28,2)
 if(current.rivals){
  let q=pts[4];orbit(g,q.x,q.y,q.r+10,q.r+10,0,'#ff8e91',.9,-1.57,-1.57+drain*6.28,2.5)
 }
 for(let j=0;j<Math.min(f.countries.length,24);j++){
  let a=t*.00012+j*2.4
  dot(g,p.x+Math.cos(a)*p.r*1.52,p.y+Math.sin(a)*p.r*1.52,2.6,'#ffce78')
 }
 if(current.cash<0)halo(g,p.x,p.y,p.r*3,'#ff4378',.65)
 nucleus(g,p,t)
}
function zoom(k){scale=clamp(scale+k,1,1.65);if(scale===1)ox=oy=0;layout()}
function resetMap(){ox=oy=0;scale=1;layout()}
let drag
el('map').onpointerdown=e=>{if(!e.target.closest('button'))drag=[e.clientX-ox,e.clientY-oy]}
el('map').onpointermove=e=>{if(drag){ox=clamp(e.clientX-drag[0],-W*.45,W*.45);oy=clamp(e.clientY-drag[1],-H*.45,H*.45);layout()}}
window.addEventListener('pointerup',()=>drag=null)
window.addEventListener('pointercancel',()=>drag=null)

