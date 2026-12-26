'use strict'
const buildingColors=['红','橙','黄','绿','蓝','紫']
let job=null
function parseOrder(text){
 let t=text.replace(/[\s，。！？、,.!？?]/g,'')
 if(/取消|停止|不要|不想|别搭|别建|算了|不用/.test(t))return
 let design=buildings.find(d=>d.words.test(t))
 if(!design)return
 let paint=buildingColors.findIndex(c=>t.includes(c))
 return {design,paint}
}
function locate(design,paint){
 let pieces=[]
 design.map.forEach((s,k)=>{
  if(!s.length)return
  let i=Math.floor(k/7)-3,j=k%7-3
  for(let r=0;r<turn;r++)[i,j]=[j,-i]
  pieces.push({i,j,s})
 })
 let rows=pieces.map(p=>p.i),cols=pieces.map(p=>p.j)
 let top=Math.min(...rows),bottom=Math.max(...rows),left=Math.min(...cols),right=Math.max(...cols)
 let occupied=[]
 board.forEach((stack,id)=>{if(stack.length)occupied.push(project(id))})
 let best=null,cost=Infinity
 for(let i=-top;i<size-bottom;i++)for(let j=-left;j<size-right;j++){
  let [x,y]=project(i*size+j)
  let value=Math.hypot(x-camera.x,(y-camera.y)*.69)
  if(value>=cost)continue
  let blocked=false,near=false
  for(let r=Math.max(0,i+top-1);r<=Math.min(size-1,i+bottom+1);r++){
   for(let c=Math.max(0,j+left-1);c<=Math.min(size-1,j+right+1);c++){
    if(board[r*size+c].length){
     if(r>=i+top&&r<=i+bottom&&c>=j+left&&c<=j+right)blocked=true
     else near=true
    }
   }
  }
  if(blocked)continue
  value+=near?5:0
  let obstruction=0
  for(let [ox,oy] of occupied){
   let horizontal=Math.abs(x-ox),behind=y-oy
   if(horizontal<6&&behind<7&&behind>-13)
    obstruction=Math.max(obstruction,(6-horizontal)*(behind<0?2.5:1))
  }
  value+=obstruction
  if(value<cost){best={i,j,x,y};cost=value}
 }
 if(!best)return
 let queue=[]
 for(let {i,j,s} of pieces){
  let id=(i+best.i)*size+j+best.j
  s.forEach(([t,c],z)=>{
   let hue=paint>=0&&t!==3&&(t===1||t===0||t===6||!s.some(p=>p[0]===1))?paint:c
   queue.push({id,z,piece:[t,hue]})
  })
 }
 queue.sort((a,b)=>a.z-b.z||project(a.id)[1]-project(b.id)[1])
 return {name:design.name,queue,index:0,x:best.x,y:best.y}
}
function startBuild(design,paint=-1){
 if(guide>=0||job)return
 closeVoice()
 let plan=locate(design,paint)
 if(!plan){tell('空地不够啦，试试另一座岛');return}
 release();record()
 job=plan;camera.x=job.x;camera.y=job.y;camera.scale=1
 until=0;buildStep()
}
function buildStep(){
 const {id,piece,z}=job.queue[job.index++]
 board[id].push(piece);snap={id,start:performance.now()}
 if(job.index%2||job.index===job.queue.length)beep(340+z*68)
 if(job.index===job.queue.length){
  tell(job.name+'搭好啦！点 ↶ 可撤销')
  job=null;save();celebrate=performance.now()+1800
 }else job.timer=setTimeout(buildStep,Math.min(235,Math.max(105,4400/job.queue.length)))
 draw()
}
function stopBuild(){
 clearTimeout(job.timer);job=null
 restore();save();tell('已取消，原来的积木都在')
}
function buildingPanel(){
 let u=U,y=Y+49*u
 box(0,Y,W,H-Y+30*u,30*u,'#fffbee')
 label('正在搭'+job.name+'   '+job.index+' / '+job.queue.length,X,y,20*u)
 box(X-126*u,y+23*u,252*u,13*u,7*u,'#d4e4ed')
 box(X-126*u,y+23*u,252*u*job.index/job.queue.length,13*u,7*u,'#20c18b')
 pill(X,y+82*u,177,'取消搭建',stopBuild,'#ffdf63')
}
