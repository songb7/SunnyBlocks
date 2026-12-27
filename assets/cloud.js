'use strict'
const cloud=window.IslandCloud
let cloudOn=false,setupAfterMic=false,cloudId=0,cloudPhase='',cloudTimer,cloudLeft=0
function updateCloud(){
 el('cloudSetup').hidden=!cloud
 el('audioPanel').classList.toggle('cloudAvailable',!!cloud)
 el('talk').classList.toggle('connected',cloudOn)
 el('cloudTitle').textContent=cloudOn?'千问对话 · 剩余 '+cloudLeft+' 轮':'千问对话 · 未开启'
 el('cloudHint').textContent=cloudOn?(cloudLeft?'单独喊“小爱同学”，听到“我在”后再问':'本次已用完，请关闭后由家长重新开启'):'家长开启后才联网，按量计费'
 el('cloudToggle').textContent=cloudOn?'关闭千问':'家长设置'
 if(!veil.hidden)showExample()
 if(!inStudio)draw()
}
function cloudCard(title,text,active=false){
 clearTimeout(cloudTimer)
 el('message').hidden=true
 el('cloudCard').hidden=false
 el('cloudCard').classList.toggle('listening',cloudPhase==='listening')
 el('cloudStep').textContent=title
 el('cloudText').textContent=text
 el('cloudStop').textContent=active?'取消':'关闭'
 if(!active)cloudTimer=setTimeout(()=>{
  el('cloudCard').hidden=true
  el('cloudText').textContent=''
 },Math.max(5000,text.length*300))
}
function cancelCloud(){
 if(!cloud)return
 clearTimeout(cloudTimer)
 if(cloudPhase){
  cloud.cancel()
  if(cloudPhase==='ack')quietLine(true)
 }
 if(speech&&speech.record&&speech.record[0]===-1)quietLine(true)
 cloudId++;cloudPhase=''
 el('cloudCard').hidden=true
 el('cloudText').textContent=''
 el('cloudStep').textContent=''
}
el('cloudStop').onclick=cancelCloud
el('cloudToggle').onclick=()=>{
 if(cloudOn){cancelCloud();cloud.off();return}
 if(micState!=='ready'){
  setupAfterMic=true
  if(micState==='starting')say('麦克风准备好后会打开家长设置')
  else askVoice()
  return
 }
 cloud.configure()
}
function cloudHear(text){
 if(!cloudOn)return false
 const t=text.replace(/\s/g,'')
 if(t!=='小爱同学'){
  if(t.includes('小爱同学')){cancelCloud();return false}
  return !!cloudPhase||!!(speech&&speech.record&&speech.record[0]===-1)
 }
 // The native recognizer has already invalidated the previous request.
 clearTimeout(cloudTimer);clearTimeout(wakeTimer)
 wakeUntil=0;topic='';cloudId++;cloudPhase='ack'
 el('cloudCard').hidden=true
 closeVoice()
 speak(ack)
 if(!sound)cloudAfterAck(true)
 else cloudTimer=setTimeout(()=>{if(cloudPhase==='ack')cancelCloud()},4500)
 return true
}
function cloudAfterAck(ok){
 if(cloudPhase!=='ack')return false
 clearTimeout(cloudTimer)
 if(!ok||!cloudOn||micState!=='ready'||document.hidden){cancelCloud();return true}
 let scene=inStudio?'画板':'积木小岛'
 if(artLesson)scene+='，跟画'+artLesson.name+'第'+(artLesson.index+1)+'步：'+artLesson.cues[artLesson.index].text
 else if(!inStudio&&next())scene+='，跟搭'+plans[guide][0]+'第'+(progress[guide]+1)+'步：'+blockLine(next())
 cloudPhase='arming'
 cloud.begin(cloudId,scene,sound)
 cloudTimer=setTimeout(()=>{
  cancelCloud()
  cloudCard('千问暂时没有回应','仍可一口气说“小爱同学画城堡”，用离线模式玩。')
 },45000)
 return true
}
function cloudEvent(type,id,data,left){
 if(type==='limit'){
  cloudCard('已回到离线模式','本次 30 轮已用完。如需继续，请家长重新开启。')
  return
 }
 if(type==='disabled'){
  cancelCloud();cloudOn=false;updateCloud();return
 }
 if(type==='enabled'){
  if(document.hidden||micState!=='ready'){cloud.off();return}
  cloudOn=true;cloudLeft=left
  updateCloud();closeVoice()
  cloudCard('千问对话已开启','先喊“小爱同学”，听到“我在”后再说。每次只听一句。')
  return
 }
 if(!cloudOn||id!==cloudId||!cloudPhase||document.hidden)return
 cloudLeft=left;updateCloud()
 cloudPhase=type
 // Keep a timeout while the native request is still in progress.
 if(type==='listening'||type==='thinking'||type==='heard'){
  if(type==='listening')cloudCard('我在 · 这句话将发给千问','请说吧，最多听 8 秒。',true)
  if(type==='thinking')cloudCard('小爱在听','正在识别这句话…',true)
  if(type==='heard')cloudCard('我听到你说',data,true)
  cloudTimer=setTimeout(()=>{
   cancelCloud()
   cloudCard('等待时间太长了','可以再喊一次小爱同学，或玩离线图册。')
  },type==='listening'?10500:35000)
  return
 }
 clearTimeout(cloudTimer);cloudPhase=''
 if(type==='error'){cloudCard('小爱提示',data);return}
 if(type!=='answer')return
 el('cloudCard').hidden=true
 const answer=JSON.parse(data)
 if(answer.action==='chat'){
  const reply=answer.reply
  cloudCard(answer.silent?'小爱 · 语音合成暂不可用':'小爱同学 · 千问回答',reply)
  if(answer.ms>0&&sound)speak(reply,false,[-1,answer.ms])
  return
 }
 if(job||animation){speak('马上就好啦，等一等吧。');return}
 const {action,subject,color}=answer
 const ink=inkNames.indexOf(color)
 const building=buildings.find(b=>b.name===subject)
 if((action==='draw'||action==='teach_draw')&&drawingNames.includes(subject)){
  if(action==='draw')demonstrateArt(subject,ink)
  else startDrawingLesson(subject,ink)
 }else if(building&&(action==='build'||action==='teach_build')){
  if(action==='build')demonstrateBlocks(building,ink<6?ink:-1)
  else startBlocks(plans.findIndex(([title])=>title.includes(subject)))
 }else if(studying()&&action==='next')advanceLesson()
 else if(studying()&&action==='previous')previousStep()
 else if(studying()&&action==='repeat')repeatStep()
 else if(studying()&&action==='pause')pauseLesson(true)
 else if(studying()&&action==='resume')pauseLesson(false)
 else speak('我没听清，你可以说，教我画画，或者教我搭积木。')
}
