'use strict'
let speech=null,sequence=0,pendingLine=null,lastLine='',speakingUntil=0
let artLesson=null,paused=false,teachingMode=false
const ack='我在。'
const nativeSound=window.IslandVoice&&typeof IslandVoice.speak==='function'
let webSound=nativeSound&&localStorage.pcmPlayer==='web'
let playbackFailure=''
function soundControls(){
 el('voiceSound').textContent=sound?'声音已开':'声音已关'
 el('voiceSound').setAttribute('aria-pressed',sound)
 el('testSound').textContent=sound?'试听声音':'开启并试听'
 el('talk').classList.toggle('muted',!sound)
 el('playerChoice').hidden=!nativeSound
 el('playerChoice').textContent=webSound?'换回直接播放':'改用备用播放'
}
function outputStatus(route=''){
 let volume=nativeSound&&IslandVoice.mediaVolume?IslandVoice.mediaVolume():-1
 let status=!sound?'游戏声音已关':volume===0?'媒体已静音，请按音量＋键':
  [route,volume>=0?'媒体音量 '+volume+'%':'',nativeSound&&!route?(webSound?'备用播放':'直接播放'):''].filter(Boolean).join(' · ')
 el('soundStatus').textContent=(sound&&volume!==0&&playbackFailure)||status||'可以直接试听，无需打开麦克风'
 return volume
}
function audioOutput(id,route){
 if(speech&&speech.id===id&&!speech.audio)outputStatus(route)
}
function quietLine(force=false){
 pendingLine=null
 if(!speech||(!force&&speech.text===ack))return
 clearTimeout(speech.timer)
 if(speech.audio)speech.audio.pause()
 else IslandVoice.quiet()
 speech=null
}
function spoken(id,ok=true,reason='音轨播放超时'){
 if(!speech||speech.id!==id||speech.audio)return
 if(!ok){
  speech.reason=reason
  IslandVoice.quiet()
  playWeb(id)
  return
 }
 finishLine(id,true)
}
function playWeb(id){
 clearTimeout(speech.timer)
 let [clip,ms]=speech.record
 if(nativeSound)outputStatus(webSound?'':'已切换备用播放')
 speech.timer=setTimeout(()=>finishLine(id,false,'备用播放超时'),ms+2300)
 if(nativeSound&&IslandVoice.pcmData){
  let failure='录音读取失败'
  try{
   const bytes=atob(IslandVoice.pcmData(clip))
   if(!bytes.length||bytes.length%2)return finishLine(id,false,failure)
   failure='备用音轨启动失败'
   ctx=ctx||new AudioContext()
   const buffer=ctx.createBuffer(1,bytes.length/2,clip===-1?24000:16000)
   const samples=buffer.getChannelData(0)
   for(let i=0;i<samples.length;i++){
    const value=bytes.charCodeAt(2*i)|(bytes.charCodeAt(2*i+1)<<8)
    samples[i]=(value>=32768?value-65536:value)/32768
   }
   const source=ctx.createBufferSource()
   source.buffer=buffer
   source.connect(ctx.destination)
   source.onended=()=>finishLine(id,true)
   source.start()
   speech.audio={pause(){source.onended=null;source.stop()}}
   ctx.resume().catch(()=>finishLine(id,false,'备用播放未获准启动'))
  }catch(e){finishLine(id,false,failure)}
  return
 }
 const audio=speech.audio=new Audio('voice/'+clip+'.wav')
 audio.onended=()=>finishLine(id,true)
 audio.onerror=()=>finishLine(id,false)
 audio.play().catch(()=>finishLine(id,false))
}
function finishLine(id,ok,reason='备用播放失败'){
 if(!speech||speech.id!==id)return
 let current=speech
 clearTimeout(current.timer);speech=null
 if(!ok&&sound){
  if(current.audio)current.audio.pause()
  playbackFailure=[current.reason,reason].filter(Boolean).join(' · ')
  el('soundStatus').textContent=playbackFailure
  say('声音播放失败，点小爱同学检查声音')
 }
 if(current.text!==ack)speakingUntil=performance.now()+950
 if(current.text===ack&&cloudAfterAck(ok))return
 if(pendingLine){
  let nextLine=pendingLine;pendingLine=null
  speak(nextLine.text,nextLine.caption)
 }
}
function speak(text,caption=true,record=recordings[text]){
 if(!text||document.hidden)return
 if(text!==ack&&(!record||record[0]!==-1))lastLine=text
 if(speech&&speech.text===ack&&text!==ack){
  pendingLine={text,caption};return
 }
 quietLine(true)
 if(caption)say(text,text===ack?820:record?Math.max(1550,record[1]):2400)
 if(!sound){
  if(text===ack)say('我在。游戏已静音，点小爱同学开启声音')
  return
 }
 if(!record)return
 playbackFailure=''
 if(outputStatus()===0)say('媒体已静音，请按音量＋键')
 let id=++sequence
 speech={id,text,record}
 if(!nativeSound||webSound)return playWeb(id)
 speech.timer=setTimeout(()=>spoken(id,false),record[1]+1600)
 try{IslandVoice.speak(record[0],id)}catch(e){spoken(id,false,'系统播放未启动')}
}
function toggleSound(){
 sound=!sound
 if(!sound)quietLine(true)
 else speak('好啦，现在能听到我的声音了。')
 soundControls();outputStatus()
 save();draw()
}
function testVoice(){
 quietLine(true)
 if(!sound){sound=true;soundControls();save();draw()}
 const previous=lastLine
 speak('好啦，现在能听到我的声音了。',false)
 lastLine=previous
}
el('testSound').onclick=testVoice
el('playerChoice').onclick=()=>{
 webSound=!webSound
 localStorage.pcmPlayer=webSound?'web':'native'
 soundControls();testVoice()
}
function studying(){return !!artLesson||!inStudio&&!!next()}
function setLessonMode(on){
 teachingMode=on
 el('picker').classList.toggle('learning',on)
 el('lessonMode').classList.toggle('active',on)
 el('autoMode').classList.toggle('active',!on)
 el('lessonMode').setAttribute('aria-pressed',on)
 el('autoMode').setAttribute('aria-pressed',!on)
 showExample()
}
function startBlocks(index){
 closeVoice()
 if(inStudio)closeStudio()
 if(guide<0)freeTurn=turn
 release();turn=0;guide=index;choosing=false;paused=false;until=0
 if(progress[guide]===steps[guide].length)progress[guide]=0
 board=rebuild();selectNext();save();draw();explainBlock()
}
function blockLine(step){
 let [type,c]=step.piece
 let shade=inkNames[c]+'色'
 if(type===3)return '在亮光处种一棵小树。'
 if(type===5)return '把'+shade+'的大门放在亮光处。'
 if(type===1)return '把'+shade+'的屋顶盖在最上面。'
 if(type===6)return '把屋檐叠在塔身上，尖角朝上。'
 if(type===7)return '装上风车，让叶片朝着我们。'
 if(type===8)return '把时钟放在学校的高处。'
 let piece=shade+'的'+(type===2?'窗户':'方块')
 return step.z?'往上叠一块'+piece+'。':'在亮光处放一块'+piece+'。'
}
function explainBlock(){
 if(!next()){speak('搭好了！转一转小岛，看看另一边吧。');return}
 if(!paused)speak(blockLine(next()),false)
}
function guidePanel(){
 let u=U,y=Y,total=steps[guide].length
 pill(X-116*u,103*u,87,'返回',leaveGuide)
 box(X-59*u,83*u,220*u,40*u,20*u,'#ffffffed')
 box(X-46*u,113*u,194*u*progress[guide]/total,5*u,3*u,'#35ca8b')
 label(plans[guide][0]+'  '+progress[guide]+' / '+total,X+51*u,100*u,16*u)
 pill(193*u,39*u,67,cloudOn?'千问':'小爱',openAssistant,'#ffdf63')
 box(X-172*u,y+18*u,344*u,85*u,19*u,'#e4f5ff')
 block(X-127*u,y+72*u,29*u,kind,color)
 label('第 '+(progress[guide]+1)+' 步  ·  '+names[kind],X+34*u,y+44*u,17*u,'#1070bb')
 label(paused?'等你准备好了再继续':blockLine(next()),X+34*u,y+76*u,15*u)
 pill(X-119*u,y+139*u,102,'上一步',()=>{paused=false;undoBlock()})
 pill(X,y+139*u,115,'再讲一遍',repeatStep)
 pill(X+119*u,y+139*u,102,paused?'继续':'帮我放',advanceLesson,'#ffdf63')
}
function startDrawingLesson(name,paint=-1){
 closeVoice();finishStroke()
 if(!inStudio)openStudio()
 if(!artLesson&&pages[page].length&&!pages[page][pages[page].length-1].clear){
  const blank=pages.findIndex(a=>!a.length||a[a.length-1].clear)
  if(blank>=0){page=blank;tools();keepArt()}
 }
 let cues=[],art=illustration(name,paint,cues)
 if(!cues.length)return
 artLesson={name,cues,art,index:0}
 el('teacher').hidden=false;el('sample').hidden=false
 studio.classList.add('learning')
 paused=false
 tools();sizePaper();explainDrawing()
}
function endArtLesson(){
 if(!artLesson)return
 quietLine();artLesson=null;paused=false
 el('teacher').hidden=true;el('sample').hidden=true
 studio.classList.remove('learning')
 tools();sizePaper()
}
function demoFrame(){
 if(!artLesson)return
 let {index,cues,art}=artLesson,first=cues[index].start
 let last=index+1<cues.length?cues[index+1].start:art.length
 let c=el('model').getContext('2d')
 c.clearRect(0,0,640,500)
 c.lineCap=c.lineJoin='round'
 let t=paused?1:Math.min(1,Math.max(0,(performance.now()-artLesson.started)/artLesson.duration))
 let edge=first+(last-first)*t
 for(let i=0;i<Math.floor(edge);i++)vector(c,art[i])
 if(edge>=last)return
 let item=art[Math.floor(edge)]
 let path=artLesson.path
 path.setAttribute('d',item.d)
 let length=path.getTotalLength(),done=length*(edge%1)
 c.save()
 c.setLineDash([done,length+1]);c.lineWidth=item.w;c.strokeStyle=item.stroke||item.fill
 c.stroke(new Path2D(item.d));c.restore()
 let pt=path.getPointAtLength(done)
 c.beginPath();c.arc(pt.x,pt.y,11,0,Math.PI*2);c.fillStyle='#ffb11d';c.fill()
 c.strokeStyle='white';c.lineWidth=4;c.stroke()
}
function lessonTrace(){
 if(!artLesson)return
 let tmp=el('sample'),c=tmp.getContext('2d')
 tmp.width=sheet.width;tmp.height=sheet.height
 let scale=brush.getTransform().a*.94
 c.translate(tmp.width/2,tmp.height/2);c.scale(scale,scale);c.translate(-320,-250)
 let {index,cues,art}=artLesson
 let last=index+1<cues.length?cues[index+1].start:art.length
 c.setLineDash([9,7]);c.lineWidth=4;c.lineCap='round'
 for(let i=0;i<last;i++){
  let path=new Path2D(art[i].d)
  if(art[i].fill){c.fillStyle='#fffefa';c.fill(path)}
  c.strokeStyle=i<cues[index].start?'#a4aebc':'#2972bd'
  c.stroke(path)
 }
}
let demoId
function explainDrawing(){
 let lesson=artLesson
 if(!lesson)return
 let {name,cues,index}=lesson,line=cues[index].text
 el('courseTitle').textContent=name+'  ·  '+(index+1)+' / '+cues.length
 el('instruction').textContent=paused?'不着急，准备好了再继续。':line
 el('prevStep').disabled=!index
 el('nextStep').textContent=paused?'继续':index===cues.length-1?'完成':'下一步'
 lessonTrace()
 lesson.path=document.createElementNS('http://www.w3.org/2000/svg','path')
 lesson.duration=Math.min(6500,Math.max(1800,(recordings[line]||[0,3300])[1]))
 lesson.started=performance.now()+(speech&&speech.text===ack?recordings[ack][1]:0)
 cancelAnimationFrame(demoId)
 function animate(){
  if(artLesson!==lesson)return
  demoFrame()
  if(!paused&&performance.now()-lesson.started<lesson.duration)demoId=requestAnimationFrame(animate)
 }
 animate()
 if(!paused){
  if(line.includes('什么颜色')){topic='color';replyEnd=performance.now()+24000}
  speak(line,false)
 }
}
function repeatStep(){
 paused=false
 if(artLesson)explainDrawing()
 else if(!inStudio&&next()){explainBlock();draw()}
 else if(lastLine)speak(lastLine)
}
function pauseLesson(on){
 if(!studying())return
 paused=on
 if(!on){repeatStep();return}
 if(artLesson)explainDrawing()
 else draw()
 speak('好，我等你。')
}
function advanceLesson(){
 if(paused){pauseLesson(false);return}
 if(artLesson){
  if(artLesson.index+1===artLesson.cues.length){
   endArtLesson();speak('完成啦！你还想给这幅画添点什么呢？')
  }else{artLesson.index++;explainDrawing()}
 }else if(!inStudio&&next()){
  let id=next().id,[i,j]=project(id,7)
  place(id,X+i*A,O+j*B-board[id].length*Z);draw()
 }
}
function previousStep(){
 paused=false
 if(artLesson){artLesson.index=Math.max(0,artLesson.index-1);explainDrawing()}
 else if(guide>=0&&!inStudio){undoBlock();draw()}
}
toolButton(el('endClass'),endArtLesson)
toolButton(el('nextStep'),advanceLesson)
toolButton(el('prevStep'),previousStep)
toolButton(el('replay'),repeatStep)
el('lessonMode').onclick=()=>setLessonMode(true)
el('autoMode').onclick=()=>setLessonMode(false)
el('voiceSound').onclick=toggleSound
const drawingTips={
 城堡:'看，长方形的高塔，戴上了三角形的帽子。',灯塔:'灯塔上面窄，下面宽，顶上有一盏灯。',小屋:'三角形做屋顶，长方形做墙。',学校:'中间画时钟，两边的窗户排排坐。',高楼:'一层一层向上数，每层都有小窗户。',风车:'四片叶子，都从中间的小圆伸出来。',双子塔:'画两栋一样高的楼，像一对双胞胎。',别墅:'先画大房子，中间再添一座小楼。',宝塔:'从下往上画，每一层都小一点。',太阳:'画个大圆，周围加上短短的太阳光。',彩虹:'用不同的颜色，画一道道弯弯的桥。',小花:'花心是个圆，花瓣围着它排一圈。',小兔:'长耳朵，圆脸蛋，再画两只小眼睛。',小猫:'尖尖的耳朵，圆圆的脸，两边添胡须。',小狗:'小狗的耳朵，像两个长长的椭圆。',火箭:'尖尖的火箭头，圆圆的小舷窗。',蝴蝶:'左边画好，右边像照镜子一样画。',大树:'先画树干，再添上蓬松的树冠。',小鱼:'椭圆的身体，配上会摇的尾巴。',汽车:'画个长方形，再画两个圆做车轮。',爱心:'两边的弧线，在下面碰成一个尖角。',苹果:'两条圆弧，顶上加一片小叶子。',雪人:'大雪球上面，叠一个小雪球。',星星:'数一数，星星有五个尖角。',白云:'让三个小圆弧手拉手，变成一朵云。'
}
