'use strict'
let camera=views[slot]
let mapX,origin,base,studSprite
const contacts=new Map()
let pinch,scrollFrame
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
function project(id,n=size){
 let i=Math.floor(id/n),j=id%n
 for(let t=0;t<turn;t++)[i,j]=[n-1-j,i]
 return [i-j,i+j-n+1]
}
function home(){
 camera.x=0;camera.y=0;camera.scale=1
}
function geometry(){
 base=Math.min(25.5*U,(Y-130*U)/15.6)
 if(guide>=0){
  A=Math.min((W-24*U)/14,(Y-170*U)/14.1)
  mapX=X;O=Math.min((Y+96*U)/2+2.6*A,Y-71*U-4.6*A)
 }else{
  A=base*camera.scale
  origin=(Y+72*U)/2+Math.min(3.7*A,(Y-180*U)*.23)
  let extent=Math.abs(camera.x)+Math.abs(camera.y)
  if(extent>size-1){
   camera.x*=(size-1)/extent;camera.y*=(size-1)/extent
  }
  mapX=X-camera.x*A;O=origin-camera.y*A*.49
 }
 B=A*.49;Z=A*1.11
}
function drawStud(x,y){
 if(!studSprite){
  studSprite=document.createElement('canvas')
  studSprite.width=128;studSprite.height=80
  let c=studSprite.getContext('2d')
  function disc(y,r,f){
   c.fillStyle=f;c.beginPath();c.ellipse(64,y,r,r*.47,0,0,Math.PI*2);c.fill()
  }
  disc(50,61,'#71b340');disc(46,56,'#84c64a');disc(30,58,'#d4fa9a');disc(30,52,'#a5e567')
 }
 g.drawImage(studSprite,x-.36*A,y-.19*A,.72*A,.45*A)
}
function pan(dx,dy){
 camera.x-=dx/A;camera.y-=dy/B
 geometry()
}
function zoom(scale,x=X,y=origin){
 let dx=(x-mapX)/A,dy=(y-O)/B
 let min=Math.min(.95,(W-17*U)/(2*size*base),(Y-200*U)/(size*base))
 camera.scale=clamp(scale,min,2.35)
 geometry()
 camera.x=dx-(x-X)/A;camera.y=dy-(y-origin)/B
 geometry()
}
function rotate(s){
 turn=(turn+s+4)%4
 ;[camera.x,camera.y]=[-s*camera.y,s*camera.x]
 save();beep(370)
}
function dropProblem(id){
 if(id==null)return '请放在小岛上'
 let stack=board[id]
 if(stack.length>=5)return '好高呀！换个地方试试'
 if(stack.length&&[1,3].includes(stack[stack.length-1][0]))return '屋顶和树上不能再放啦'
 return ''
}
function carrying(){return drag&&(drag.mode==='move'||drag.mode==='tray')&&drag.moved}
function drawDrop(){
 if(!carrying()||drag.id==null)return
 let {id,piece}=drag
 let [dx,dy]=project(id),x=mapX+dx*A,y=O+dy*B-Z*board[id].length
 let invalid=piece[0]===4||dropProblem(id)
 poly([[x-A,y],[x,y-B],[x+A,y],[x,y+B]],invalid?'#ff746490':'#fff35ad9','white',2.5*U)
 if(!invalid){
  g.globalAlpha=.6;block(x,y,A,...piece);g.globalAlpha=1
 }
}
function hand(){
 if(!carrying())return
 let {cx:x,cy:y,piece}=drag
 y-=42*U
 glow(x,y-9*U,47*U,'#ffffffed')
 if(piece[0]===4)label('×',x,y-10*U,39*U,'#ff514f',4*U)
 else block(x,y,27*U,...piece)
 poly([[x,y+29*U],[x-7*U,y+19*U],[x+7*U,y+19*U]],'#ffac25','#ffffff',2*U)
}
function gesture(){
 let [[x,y],[a,b]]=Array.from(contacts.values())
 return {x:(x+a)/2,y:(y+b)/2,d:Math.max(8,Math.hypot(a-x,b-y))}
}
function aim(x,y){
 drag.cx=x;drag.cy=y
 drag.id=y>124*U&&y<Y-3*U&&x>0&&x<W?pick(x,y):undefined
}
function edgePan(){
 if(!carrying()||guide>=0)return
 let {cx:x,cy:y}=drag
 if(x<=0||x>=W||y<122*U||y>=Y)return
 let dx=x<25*U?4:x>W-25*U?-4:0
 let dy=y<147*U?4:y>Y-33*U?-4:0
 if(dx||dy){
  pan(dx*U,dy*U);draw();aim(x,y)
  scrollFrame=requestAnimationFrame(edgePan)
 }
}
function release(){
 drag=null;pinch=null;contacts.clear();cancelAnimationFrame(scrollFrame)
}
canvas.onpointerdown=e=>{
 let x=e.clientX,y=e.clientY
 if(contacts.size>=2)return
 canvas.setPointerCapture(e.pointerId)
 if(contacts.size){
  if(guide<0&&!job&&!choosing){
   contacts.set(e.pointerId,[x,y]);drag=null;pinch=gesture();draw()
  }
  return
 }
 let b=buttons.find(([a,c,w,h])=>Math.abs(x-a)<w&&Math.abs(y-c)<h)
 if(b){b[4]();draw();if(b[5]==null)return}
 if(choosing||job||!b&&(y>=Y||y<120*U&&guide<0))return
 contacts.set(e.pointerId,[x,y])
 let source=b?null:pick(x,y)
 drag={x,y,cx:x,cy:y,p:e.pointerId,mode:b?'tray':'tap',source,id:source,piece:[kind,color]}
}
canvas.onpointermove=e=>{
 if(!contacts.has(e.pointerId))return
 let x=e.clientX,y=e.clientY
 contacts.set(e.pointerId,[x,y])
 if(pinch){
  if(contacts.size===2){
   let now=gesture()
   zoom(camera.scale*now.d/pinch.d,pinch.x,pinch.y)
   pan(now.x-pinch.x,now.y-pinch.y);pinch=now;draw()
  }
  return
 }
 if(!drag)return
 if(!drag.moved&&Math.hypot(x-drag.x,y-drag.y)<8*U)return
 drag.moved=true
 if(drag.mode==='tap'){
  let stack=board[drag.source]
  if(guide>=0)drag.mode='tray'
  else if(stack&&stack.length){
   drag.mode='move';drag.piece=stack[stack.length-1]
  }else drag.mode='pan'
 }
 if(drag.mode==='pan'){
  pan(x-drag.cx,y-drag.cy);drag.cx=x;drag.cy=y
 }else{
  aim(x,y);cancelAnimationFrame(scrollFrame);scrollFrame=requestAnimationFrame(edgePan)
 }
 draw()
}
canvas.onpointerup=e=>{
 if(drag&&e.pointerId===drag.p&&!drag.moved)canvas.onpointermove(e)
 if(!contacts.delete(e.pointerId))return
 if(pinch){if(!contacts.size)pinch=null;return}
 if(!drag)return
 let x=e.clientX,y=e.clientY
 if(drag.moved)aim(x,y)
 let {id,mode,source,piece,moved}=drag
 release()
 if(mode==='move'&&id!=null&&id!==source){
  let reason=dropProblem(id)
  if(reason)tell(reason)
  else{
   record();board[source].pop();board[id].push(piece);save();beep(490)
   burst(id,x,y)
  }
 }else if(mode==='tap'&&id!=null||mode==='tray'&&moved&&id!=null){
  place(id,x,y)
 }
 draw()
}
canvas.onpointercancel=()=>{release();draw()}
window.onblur=()=>{release();draw()}
canvas.onwheel=e=>{
 e.preventDefault()
 if(guide<0&&!job&&!choosing){zoom(camera.scale*Math.exp(-e.deltaY*.0014),e.clientX,e.clientY);draw()}
}
function burst(id,x,y){
 snap={id,start:performance.now()}
 particles=colors.map((c,i)=>({x,y,c,start:performance.now(),v:(i-2.5)*22*U}))
}
