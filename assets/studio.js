'use strict'
const el=id=>document.getElementById(id)
const studio=el('studio'),sheet=el('sheet'),brush=sheet.getContext('2d'),veil=el('veil'),wand=el('wand'),trail=el('trail')
let inStudio=false,page=0,pages=[[],[],[]],redos=[[],[],[]],animation,stroke,penId,view,penColor=4,thickness=1,erasing=false,msgTimer
const widths=[4,10,23]
let freeArt=false
try{
 let stored=JSON.parse(localStorage.painting)
 if(stored){pages=stored.pages;page=stored.page}
}catch(e){}
function say(text,ms=2200){
 let msg=el('message')
 clearTimeout(msgTimer);msg.textContent=text;msg.hidden=false
 msgTimer=setTimeout(()=>msg.hidden=true,ms)
}
function keepArt(){
 try{localStorage.painting=JSON.stringify({page,pages})}
 catch(e){say('储存空间不足，这次修改未保存')}
}
function openStudio(){
 if(job){say('请等积木搭好，或先取消搭建');return}
 if(guide>=0)leaveGuide()
 release();choosing=false;inStudio=true
 studio.hidden=false;canvas.hidden=true
 sizePaper();tools()
}
function closeStudio(){
 finishStroke();endArtLesson();stopArt();inStudio=false
 studio.hidden=true;canvas.hidden=false
 resize()
}
function buttonsFor(list,parent,setup){
 list.forEach((value,i)=>{
  let b=document.createElement('button')
  setup(b,value,i);el(parent).appendChild(b)
 })
}
function toolButton(button,action){
 button.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  button.setPointerCapture(e.pointerId)
 }
 button.onpointerup=e=>{
  if(!button.hasPointerCapture(e.pointerId)||!e.isPrimary||button.disabled)return
  const r=button.getBoundingClientRect()
  if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)action()
 }
 button.onclick=e=>{if(!e.detail)action()}
}
function tools(){
 el('ideas').hidden=!!(freeArt||animation||stroke||artLesson||pages[page].length)
 el('artUndo').disabled=!pages[page].length&&!animation
 el('artRedo').disabled=!redos[page].length||!!animation
 el('folio').textContent=(page+1)+' / '+pages.length
 el('pen').classList.toggle('active',!erasing)
 el('rubber').classList.toggle('active',erasing)
 Array.from(el('sizes').children).forEach((b,i)=>b.classList.toggle('active',i===thickness))
 Array.from(el('palette').children).forEach((b,i)=>b.classList.toggle('active',i===penColor&&!erasing))
}
function selectInk(index){penColor=index;erasing=false;freeArt=true;tools()}
el('freeArt').onclick=()=>selectInk(penColor)
buttonsFor(inks,'palette',(b,c,i)=>{
 b.style.setProperty('--c',c);b.setAttribute('aria-label',inkNames[i]+'色')
 toolButton(b,()=>selectInk(i))
})
buttonsFor(widths,'sizes',(b,w,i)=>{
 b.innerHTML='<i style="width:'+w+'px;height:'+w+'px"></i>'
 b.setAttribute('aria-label',['细','中','粗'][i]+'笔');toolButton(b,()=>{thickness=i;freeArt=true;tools()})
})
toolButton(el('pen'),()=>selectInk(penColor))
toolButton(el('rubber'),()=>{erasing=true;tools()})
toolButton(el('backIsland'),closeStudio)
toolButton(el('artUndo'),()=>editArt(false))
toolButton(el('artRedo'),()=>editArt(true))
toolButton(el('prevPage'),()=>changePage(-1))
toolButton(el('nextPage'),()=>changePage(1))
toolButton(el('clearArt'),()=>{
 finishStroke();stopArt()
 if(!pages[page].length||pages[page][pages[page].length-1].clear)return
 commit({clear:true});sizePaper();say('已换白纸，点 ↶ 可以恢复')
})
function commit(action){
 pages[page].push(action);redos[page]=[];keepArt();tools()
}
function changePage(n){
 finishStroke();stopArt()
 page=(page+pages.length+n)%pages.length
 sizePaper();tools();keepArt()
}
function editArt(redo){
 finishStroke()
 if(animation){stopArt();return}
 let from=redo?redos[page]:pages[page],to=redo?pages[page]:redos[page]
 if(!from.length)return
 to.push(from.pop());sizePaper();tools();keepArt()
}
function vector(ctx,item){
 const path=new Path2D(item.d)
 if(item.fill){ctx.fillStyle=item.fill;ctx.fill(path)}
 if(item.stroke){ctx.lineWidth=item.w;ctx.strokeStyle=item.stroke;ctx.stroke(path)}
}
function renderPicture(ctx,shape,upto=Infinity){
 ctx.save()
 ctx.translate(shape.x,shape.y)
 ctx.scale(shape.scale,shape.scale)
 ctx.translate(-320,-250)
 ctx.lineCap=ctx.lineJoin='round'
 let art=illustration(shape.name,shape.paint)
 for(let i=0;i<Math.min(upto,art.length);i++)vector(ctx,art[i])
 ctx.restore()
}
function sizePaper(){
 if(!inStudio)return
 finishStroke()
 const w=sheet.clientWidth,h=sheet.clientHeight
 if(!w||!h)return
 let density=Math.min(devicePixelRatio,2.5,3000/Math.max(w,h))
 sheet.width=Math.round(w*density);sheet.height=Math.round(h*density)
 let actions=pages[page],first=actions.length
 while(first&& !actions[first-1].clear)first--
 let scale=Math.min(w,h)/640
 for(let i=first;i<actions.length;i++){
  let a=actions[i]
  scale=Math.min(scale,w/(2*a.rx),h/(2*a.ry))
 }
 if(animation)scale=Math.min(scale,w/(2*animation.shape.rx),h/(2*animation.shape.ry))
 view={w,h,scale}
 brush.setTransform(density*scale,0,0,density*scale,sheet.width/2,sheet.height/2)
 brush.lineCap=brush.lineJoin='round'
 for(let i=first;i<actions.length;i++){
  let a=actions[i]
  if(a.name)renderPicture(brush,a)
  else for(let j=0;j<a.xy.length;j+=2)line(a,j)
 }
 if(animation)renderPicture(brush,animation.shape,animation.i)
 lessonTrace()
}
function line(a,i){
 let xy=a.xy,x=xy[i],y=xy[i+1]
 brush.globalCompositeOperation=a.erase?'destination-out':'source-over'
 brush.strokeStyle=a.c;brush.lineWidth=a.width
 brush.beginPath();brush.moveTo(i?xy[i-2]:x-.01,i?xy[i-1]:y)
 brush.lineTo(x,y);brush.stroke()
 brush.globalCompositeOperation='source-over'
}
function addPoint(e){
 let {left,top}=sheet.getBoundingClientRect(),{w,h,scale}=view
 let x=Math.round((e.clientX-left-w/2)/scale),y=Math.round((e.clientY-top-h/2)/scale)
 let i=stroke.xy.length
 if(i&&stroke.xy[i-2]===x&&stroke.xy[i-1]===y)return
 stroke.xy.push(x,y)
 stroke.rx=Math.max(stroke.rx,Math.abs(x)+stroke.width/2)
 stroke.ry=Math.max(stroke.ry,Math.abs(y)+stroke.width/2)
 line(stroke,i)
}
function finishStroke(){
 if(!stroke)return
 let action=stroke;stroke=null;penId=null;commit(action)
}
sheet.onpointerdown=e=>{
 if(stroke||animation||e.button!==0)return
 el('ideas').hidden=true
 sheet.setPointerCapture(e.pointerId)
 penId=e.pointerId
 stroke={xy:[],width:widths[thickness]*(erasing?2.7:1),c:inks[penColor],erase:erasing,rx:0,ry:0}
 addPoint(e)
}
sheet.onpointermove=e=>{
 if(!stroke||e.pointerId!==penId)return
 let points=e.getCoalescedEvents?e.getCoalescedEvents():[]
 for(let point of points)addPoint(point)
 addPoint(e)
}
sheet.onpointerup=e=>{
 if(e.pointerId!==penId)return
 addPoint(e);finishStroke()
}
sheet.onlostpointercapture=sheet.onpointercancel=e=>{if(e.pointerId===penId)finishStroke()}
function freeSpot(){
 const tmp=document.createElement('canvas')
 const {w,h,scale}=view
 const cols=tmp.width=Math.round(w/Math.max(w,h)*96),rows=tmp.height=Math.round(h/Math.max(w,h)*96)
 let c=tmp.getContext('2d')
 c.drawImage(sheet,0,0,cols,rows)
 let px=c.getImageData(0,0,cols,rows).data
 let sums=Array.from({length:rows+1},()=>new Uint16Array(cols+1))
 for(let i=1;i<=rows;i++)for(let j=1;j<=cols;j++)
  sums[i][j]=sums[i-1][j]+sums[i][j-1]-sums[i-1][j-1]+(px[((i-1)*cols+j)*4-1]?1:0)
 for(let width=Math.floor(Math.min(cols,rows*1.28)*.94);width>7;width--){
  let height=Math.ceil(width/1.28),best,dist=Infinity
  for(let y=1;y+height<rows;y++)for(let x=1;x+width<cols;x++){
   if(sums[y+height][x+width]-sums[y][x+width]-sums[y+height][x]+sums[y][x])continue
   let dx=(x+width/2)/cols-.5,dy=(y+height/2)/rows-.5
   let score=dx*dx+dy*dy
   if(score<dist){
    dist=score
    best={x:dx*w/scale,y:dy*h/scale,scale:width/cols*w/scale/640}
   }
  }
  if(best)return best
 }
}
function stopArt(){
 if(!animation)return
 cancelAnimationFrame(animation.frame);animation=null;wand.hidden=true;trail.removeAttribute('d');sizePaper();tools()
}
function autoArt(name,paint=-1){
 if(job||animation){say('还在创作中，请稍等一下');return}
 finishStroke();endArtLesson();closeVoice()
 if(!inStudio)openStudio()
 let position=freeSpot()
 if(!position){say('画纸快满了，翻一页再画吧');return}
 let {x,y,scale}=position
 let shape={name,paint,x,y,scale,rx:Math.abs(x)+320*scale,ry:Math.abs(y)+250*scale}
 let art=illustration(name,paint)
 if(!art.length)return
 animation={shape,i:0};tools()
 let start=performance.now(),duration=Math.min(4200,1150+art.length*23)
 let current,length
 function animate(now){
  if(!animation)return
  let t=Math.max(0,(now-start)/duration)*art.length
  brush.save();brush.translate(x,y);brush.scale(scale,scale);brush.translate(-320,-250)
  while(animation.i<Math.min(art.length,Math.floor(t)))vector(brush,art[animation.i++])
  brush.restore()
  if(animation.i===art.length){
   wand.hidden=true;trail.removeAttribute('d');animation=null;commit(shape);beep(690);return
  }
  let item=art[animation.i]
  if(item!==current){
   current=item;trail.setAttribute('d',item.d)
   trail.setAttribute('stroke',item.stroke||item.fill)
   trail.setAttribute('stroke-width',item.w)
   length=trail.getTotalLength()
   trail.setAttribute('stroke-dasharray',length)
  }
  let done=length*(t-animation.i)
  trail.setAttribute('transform',`translate(${view.w/2+x*view.scale} ${view.h/2+y*view.scale}) scale(${scale*view.scale}) translate(-320 -250)`)
  trail.setAttribute('stroke-dashoffset',length-done)
  let tip=trail.getPointAtLength(done)
  wand.hidden=false
  wand.style.left=view.w/2+(x+scale*(tip.x-320))*view.scale+'px'
  wand.style.top=view.h/2+(y+scale*(tip.y-250))*view.scale+'px'
  animation.frame=requestAnimationFrame(animate)
 }
 animation.frame=requestAnimationFrame(animate)
}
