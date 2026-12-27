'use strict'
let voiceToken=0,micState='off',wakeUntil=0,wakeTimer
const nativeMic=window.IslandVoice
function voiceLight(){
 return micState==='ready'?'#15c180':micState==='starting'?'#f68538':'#8394a7'
}
function updateVoice(){
 el('talk').style.setProperty('--light',voiceLight())
 el('switchMic').textContent=({off:'开启语音唤醒',ready:'麦克风已开启 · 点此关闭',starting:'准备中 · 点此关闭',error:'语音不可用 · 点此重试',denied:'未授权麦克风 · 点此重试'})[micState]
 el('switchMic').hidden=!nativeMic
 if(!inStudio)draw()
}
function initVoice(){
 if(!nativeMic)return
 if(localStorage.wakeMode==null)askVoice()
 else resumeVoice()
}
function askVoice(){
 el('dialogTitle').textContent='小爱同学'
 el('consent').hidden=false;el('picker').hidden=true;veil.hidden=false
}
function resumeVoice(){
 if(!nativeMic||localStorage.wakeMode!=='on'||micState!=='off'||document.hidden)return
 micState='starting';updateVoice()
 nativeMic.listen(++voiceToken)
}
function sleepVoice(){
 if(cloudOn)IslandCloud.off()
 cancelCloud()
 clearTimeout(wakeTimer)
 wakeUntil=0;topic='';voiceToken++
 if(nativeMic)nativeMic.cancel()
 micState='off';updateVoice()
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  if(cloudOn)cloud.off()
  cancelCloud()
  cloudOn=false
  updateCloud()
  quietLine(true)
  finishStroke()
  if(micState==='ready')sleepVoice()
 }else resumeVoice()
})
function closeVoice(){
 if(!el('consent').hidden&&localStorage.wakeMode!=='on')setupAfterMic=false
 if(!el('consent').hidden&&localStorage.wakeMode==null)localStorage.wakeMode='off'
 el('consent').hidden=true;veil.hidden=true
}
el('enableMic').onclick=()=>{
 localStorage.wakeMode='on'
 closeVoice();micState='off';resumeVoice()
}
el('skipMic').onclick=()=>{localStorage.wakeMode='off';closeVoice()}
el('switchMic').onclick=()=>{
 if(micState==='ready'||micState==='starting'){
  localStorage.wakeMode='off';sleepVoice();say('语音唤醒已关闭')
 }else askVoice()
}
function voiceEvent(token,event,text){
 if(token!==voiceToken)return
 if(event==='result'){
  if(micState==='ready'&&!cloudHear(text))hear(text)
  return
 }
 if(event==='cancel'){
  quietLine(true)
  micState='off';wakeUntil=0;topic=''
  clearTimeout(wakeTimer)
 }else if(event==='ready'){
  micState='ready'
  say('喊“小爱同学”就能开始',1800)
 }else{
  micState=event==='denied'?'denied':'error'
  localStorage.wakeMode='off'
  say(event==='denied'?'麦克风未授权，仍可点选图案':'暂时听不到，仍可点选图案')
 }
 updateVoice()
 if(event==='ready'&&setupAfterMic){
  setupAfterMic=false
  openAssistant()
  IslandCloud.configure()
 }
 if(event!=='ready')setupAfterMic=false
}
let topic='',question=0,replyEnd=0
const quizzes=[
 ['三角形有几条边？',/三|3/,'对啦，三条边围成一个三角形。','跟我数，一、二、三。三角形有三条边。'],
 ['小汽车的轮子像什么形状？',/圆|圈/,'对啦，圆圆的车轮才能滚起来。','想一想会滚的小球。车轮是圆形的。'],
 ['红色和黄色的颜料混在一起，会变成什么颜色？',/橙|桔/,'答对了，是橙色！','试着把红色和黄色调在一起，会变成橙色。']
]
function ask(topicName,line){
 topic=topicName
 replyEnd=performance.now()+22000
 speak(line)
}
function hear(text){
 let t=text.replace(/[\s，。！？、,.!?]/g,'').replace(/在讲一遍/g,'再讲一遍').replace(/学大积木/g,'学搭积木')
 const prefix='小爱同学',k=t.lastIndexOf(prefix),now=performance.now()
 const follow=/^(请|我|请你|帮我)?(下一步|下一个|继续|画好了|搭好了|放好了|画完了|上一步|再说|再讲|没听清|重复|暂停|等一下|等一等|帮我放|不会|太难|退出教学|结束教学)(一遍|一下|了|吧|画|搭)?$/
 if(now>replyEnd)topic=''
 if(k<0){
  let waiting=now<wakeUntil
  let command=studying()&&follow.test(t)
  if(!waiting&&!topic&&!command)return
  if(!waiting&&!command&&(speech&&speech.text!==ack||now<speakingUntil))return
  if(/^(我在|我再|我|在|再|\[unk\])+$/.test(t))return
  if(!waiting&&topic){
   if(/什么|你想|可以说|还是|灯塔是城堡|小屋灯塔/.test(t))return
   if(topic==='quiz'&&!/^(我猜|是|有|我觉得)?(一|两|二|三|四|五|圆|方|正方|三角|橙|红|黄|蓝|绿|紫|桔)(个|条边|条|形|色|圈|个角)?$/.test(t))return
  }
 }else{
  t=t.slice(k+prefix.length)
  speak(ack)
 }
 clearTimeout(wakeTimer);wakeUntil=0
 if(k>=0&&!t.replace(/\[unk\]/g,'')){
  wakeUntil=now+10500
  wakeTimer=setTimeout(()=>{wakeUntil=0},10500)
  return
 }
 if(k<0)el('message').hidden=true
 let lastTopic=topic;topic=''
 if(/不要|不想|别画|别搭|别建|不画|不用|别造|不搭|不建|不盖/.test(t)){speak('好的，我们可以换个玩法。');return}
 if(/停止|取消|算了|退出教学|结束教学/.test(t)){
  closeVoice()
  if(animation)stopArt()
  if(job){stopBuild();draw()}
  if(artLesson)endArtLesson()
  if(guide>=0){leaveGuide();draw()}
  speak('好的，先停在这里。')
  return
 }
 if(/关闭语音|关闭麦克风/.test(t)){localStorage.wakeMode='off';sleepVoice();speak('麦克风已经关好了。');return}
 if(studying()){
  if(/暂停|等一等|等一下|慢一点/.test(t)){pauseLesson(true);return}
  if(/上一步|前一步/.test(t)){previousStep();return}
  if(/继续/.test(t)&&paused){pauseLesson(false);return}
  if(/下一步|下一个|继续|画好了|搭好了|放好了|画完了|帮我放/.test(t)){advanceLesson();return}
  if(/不会|太难|怎么做/.test(t)){
   if(artLesson)speak('没关系，先选一支笔，沿着浅蓝色的虚线慢慢描。')
   else speak('先看看小箭头，再点下面发光的积木。也可以让我帮忙。')
   return
  }
  if(/什么颜色/.test(t)&&!inStudio){explainBlock();return}
 }
 if(/再说|再讲|再听|重复|没听清|再来一遍/.test(t)){repeatStep();return}
 if(/考考我|猜一猜|猜谜|出题/.test(t)){
  ask('quiz',quizzes[question][0]);return
 }
 if(lastTopic==='quiz'&&!/教我|画|搭|建/.test(t)){
  const q=quizzes[question]
  speak(q[q[1].test(t)?2:3]);question=(question+1)%quizzes.length;return
 }
 if(/谢谢|真棒|厉害/.test(t)){speak('不客气，我也喜欢和你一起玩！');return}
 if(/再见|拜拜/.test(t)){speak('再见！下次再来一起创作吧。');return}
 if(/你是谁|你叫什么/.test(t)){speak('我是小爱，你的画画和积木小伙伴。');return}
 if(/你好|陪我玩|你会什么|我们玩什么/.test(t)){
  ask('either','你好呀！你想学画画，还是搭积木？');return
 }
 if(job||animation){speak('马上就好啦，等一等吧。');return}
 let order=parseOrder(t),motif=motifs.find(([,pattern])=>pattern.test(t))
 let paint=inkNames.findIndex(c=>t.includes(c+'色'))
 if(paint<0&&order)paint=order.paint
 let build=/搭|建|造|盖|积木/.test(t)
 let art=/画|绘/.test(t)||!!motif||!build&&(lastTopic==='draw'||lastTopic!=='build'&&inStudio)
 let learn=!!lastTopic||/教|学画|学搭|学做|学习|怎么|一步一步|跟着|一起|不会画|不会搭/.test(t)
 closeVoice()
 if(/撤销|重做|恢复/.test(t)&&inStudio){editArt(!t.includes('撤销'));speak('好啦，接着画吧。');return}
 if(t.includes('撤销')){undoBlock();draw();return}
 if(/橡皮/.test(t)){
  if(!inStudio)openStudio()
  erasing=true;tools();speak('换好橡皮擦了。');return
 }
 if(art&&(motif||order)&&!build){
  let name=motif?motif[0]:order.design.name
  if(learn)startDrawingLesson(name,paint)
  else demonstrateArt(name,paint)
  return
 }
 if(order){
  if(learn){startBlocks(plans.findIndex(([title])=>title.includes(order.design.name)));return}
  demonstrateBlocks(order.design,order.paint)
  return
 }
 if(learn&&!(paint>=0)&&!/打开|回到|退出|返回/.test(t)){
  if(t.includes('不会画')){startDrawingLesson('太阳');return}
  if(art)ask('draw','你想学画什么？可以说，城堡、小兔子，或者彩虹。')
  else if(build)ask('build','想搭什么呢？小屋、灯塔，还是城堡？')
  else ask('either','你想学画画，还是学搭积木？')
  return
 }
 if(/积木|小岛|退出画|关闭画/.test(t)){
  if(inStudio)closeStudio()
  if(guide>=0)leaveGuide()
  choosing=false;draw();speak('回到积木小岛啦。');return
 }
 if(/画板|画画|绘画|画笔/.test(t)||paint>=0){
  if(!inStudio)openStudio()
  if(paint>=0){selectInk(paint);speak('画笔换好颜色啦。')}
  else if(t.includes('画笔')){selectInk(penColor);speak('画笔准备好了。')}
  else speak('画板打开啦。')
  return
 }
 ask('either','我没听清，你可以说，教我画画，或者教我搭积木。')
}
function demonstrateArt(name,paint=-1){
 autoArt(name,paint)
 if(animation)speak(drawingTips[name])
}
function demonstrateBlocks(design,paint=-1){
 if(inStudio)closeStudio()
 if(guide>=0)leaveGuide()
 choosing=false;startBuild(design,paint);draw()
 if(job)speak('先搭好底下的一层，再一层层往上叠。')
}
function openAssistant(){openGallery(inStudio,true)}
function openGallery(painting,assistant=false){
 cancelCloud()
 if(job||animation){say('请等小爱完成，或先取消');return}
 finishStroke();release()
 el('dialogTitle').textContent=assistant?'小爱同学':'创作图册'
 el('audioPanel').hidden=!assistant
 el('consent').hidden=true;el('picker').hidden=false;veil.hidden=false
 el('dialog').scrollTop=0
 soundControls();outputStatus();updateVoice()
 chooseTab(painting);setLessonMode(false)
}
function showExample(){
 const drawing=el('tabDraw').classList.contains('active')
 const verb=drawing?'画':'搭'
 if(cloudOn){
  el('example').textContent='听到“我在”后再说“'+(teachingMode?'教我':'')+verb+'一座城堡”'
  return
 }
 el('example').textContent=micState==='ready'?'试着说“小爱同学，'+(teachingMode?'教我':'')+verb+'一座城堡”':
  teachingMode?'点一张图，跟小爱一步一步'+verb:'点一张图，小爱会自动'+verb+'出来'
}
function pictureCard(button,name,map){
 const thumb=document.createElement('canvas')
 thumb.width=256;thumb.height=200
 const c=thumb.getContext('2d')
 if(map){
  const previous=g
  try{
   g=c;g.lineJoin=g.lineCap='round'
   let points=[]
   map.forEach((stack,id)=>stack.forEach((_,z)=>{
    const i=Math.floor(id/7),j=id%7
    points.push([i-j,(i+j-6)*.49-z*1.11])
   }))
   const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
   const l=Math.min(...xs)-1.2,r=Math.max(...xs)+1.2,t=Math.min(...ys)-2.1,b=Math.max(...ys)+.7
   const scale=Math.min(234/(r-l),183/(b-t))
   miniature(map,128-(r+l)*scale/2,100-(t+b)*scale/2,scale)
  }finally{g=previous}
 }else renderPicture(c,{name,x:128,y:100,scale:.39})
 button.append(thumb,name)
}
function chooseTab(painting){
 el('tabDraw').textContent='画一画 · '+drawingNames.length
 el('tabBuild').textContent='搭积木 · '+buildings.length
 el('tabDraw').classList.toggle('active',painting);el('tabBuild').classList.toggle('active',!painting)
 el('autoMode').textContent=painting?'自动画':'自动搭'
 showExample()
 let list=el('choices')
 list.innerHTML='';list.scrollTop=0
 buttonsFor(painting?drawingNames:buildings,'choices',(button,subject)=>{
  let name=painting?subject:subject.name
  const plan=painting?-1:plans.findIndex(([title])=>title.includes(name))
  pictureCard(button,name,painting?null:subject.map)
  if(!painting&&(progress[plan]||earned.includes(plan))){
   button.dataset.progress=progress[plan]&&progress[plan]<steps[plan].length?
    progress[plan]+'/'+steps[plan].length:'★'
  }
  button.onclick=()=>{
   closeVoice()
   if(teachingMode){
    if(painting)startDrawingLesson(name)
    else startBlocks(plan)
    return
   }
   if(painting)demonstrateArt(name)
   else demonstrateBlocks(subject)
  }
 })
}
el('tabDraw').onclick=()=>chooseTab(true)
el('tabBuild').onclick=()=>chooseTab(false)
buttonsFor(['城堡','小兔','彩虹','火箭'],'favorites',(button,name)=>{
 pictureCard(button,name)
 button.onclick=()=>startDrawingLesson(name)
})
el('gallery').onclick=el('moreArt').onclick=()=>openGallery(true)
toolButton(el('talk'),openAssistant)
el('dismiss').onclick=closeVoice
