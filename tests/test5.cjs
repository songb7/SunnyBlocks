const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const rows=require('./classResults.json'), own=require('./ownVoice.json')
const file=require('url').pathToFileURL(require('path').resolve(process.argv[2]||'assets/index.html')).href
;(async()=>{
let b=await chromium.launch({channel:'msedge',args:['--autoplay-policy=no-user-gesture-required']})
try{
let p=await b.newPage({viewport:{width:1280,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1.25})
let errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
await p.addInitScript(()=>{
 localStorage.wakeMode='on'
 window.IslandVoice={listen(id){setTimeout(()=>voiceEvent(id,'ready',''),1)},cancel(){}}
 if(localStorage.testNative){window.calls=[];IslandVoice.speak=(id,n)=>calls.push([id,n]);IslandVoice.quiet=()=>{}};window.played=[]
 window.Audio=class extends Audio { constructor(src){super(src);this.addEventListener('playing',()=>played.push(this.currentSrc));this.addEventListener('error',()=>console.log('audio error',this.error?.code))} }
})
await p.goto(file)
await p.waitForFunction(()=>micState==='ready')
const emit=async i=>p.evaluate(words=>words.forEach(t=>voiceEvent(voiceToken,'result',t)),typeof i==='number'?rows[i]:[i])
const tap=async id=>p.locator(id).tap({timeout:3000})
const check=async code=>{if(!await p.evaluate(code))console.log(await p.evaluate(()=>[played,artLesson?.name,artLesson?.index,topic,lastLine,guide,progress,micState,speech?.text]));assert(await p.evaluate(code),code)}
const shot=async name=>p.screenshot({path:name+'.png',scale:'css'})
await emit(0)
await check("speech.text===ack&&wakeUntil>performance.now()")
await p.waitForFunction(()=>!speech,null,{timeout:6000})
await emit('教我画城堡')
await p.waitForFunction(()=>!speech,null,{timeout:9000})
await check("artLesson.index===0&&artLesson.cues.length===8&&played.length===2")
await emit(8)
await check("speech.text===artLesson.cues[0].text")
await emit(4)
await check("artLesson.index===1&&speech.text===ack&&pendingLine.text===artLesson.cues[1].text")
await p.waitForFunction(()=>speech?.text===artLesson.cues[1].text)
await emit('小爱同学等一下')
await check("paused&&artLesson.index===1")
await emit('小爱同学继续')
await check("!paused&&artLesson.index===1")
await p.evaluate(()=>{
 quietLine(true)
 window.nativeLog=[]
 IslandVoice.speak=(id,seq)=>{nativeLog.push(id);queueMicrotask(()=>spoken(seq))}
 window.fastSpeak=(text,caption)=>{window.nativeLog.push(text);lastLine=text}
})
await p.evaluate(()=>{window.realSpeak=speak;speak=fastSpeak;speakingUntil=0})
await emit(6)
await check('artLesson.index===2')
await emit(14)
await check('artLesson.index===1')
for(let i=0;i<4;i++)await tap('#nextStep')
await check('artLesson.index===5')
await p.evaluate(()=>{artLesson.started-=10000;demoFrame()})
await p.waitForTimeout(870);await shot('drawing-class')
let r=await p.locator('#sheet').boundingBox()
await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
await check('pages[page].length===1')
await p.setViewportSize({width:390,height:844})
await p.waitForTimeout(230);await shot('phone-class')
await emit(33);await check('!artLesson&&pages[page].length===1')
await emit(2);await check("topic==='build'")
await emit(19);await check("guide===3&&!!next()&&!inStudio")
await emit(32);await check("progress[3]===1")
for(let i=0;i<8;i++){
 let xy=await p.evaluate(()=>{let {id,z}=next(),[dx,dy]=project(id,7);return [X+dx*A,O+dy*B-z*Z-A*.35]})
 await p.touchscreen.tap(...xy)
}
await p.waitForTimeout(700);await shot('blocks-class')
await check('progress[3]===9')
await emit(0);await emit(14);await check('progress[3]===8')
await emit(5);await check('progress[3]===9')
await emit(17);await check("topic==='either'")
await emit(18);await check("topic==='draw'")
await emit(19);await check("artLesson.name==='城堡'&&inStudio")
await emit(21);await emit(22);await check("lastLine.includes('三条边围成')")
await emit(21);await emit(23);await check("lastLine.includes('车轮')")
await emit(21);await emit(24);await check("lastLine.includes('答对了')")
await emit(26);await check("lastLine.includes('小伙伴')")
await emit(25);await check("lastLine.includes('不客气')")
await emit(28);await check("lastLine.includes('再见')")
await emit(0);await emit('我 在');await emit(3);await check("artLesson.name==='小兔'")
await emit(16);await check("artLesson.name==='小花'")
await emit(31);await check("topic==='build'")
await emit(46);await check("guide===0")
await emit(34);await check("artLesson.name==='彩虹'")
await emit('小爱同学暂停');await emit(13);await check('!paused')
await emit(44);await check("artLesson.name==='小狗'")
await emit(45);await check("artLesson.name==='小鱼'")
await emit(47);await check("artLesson.name==='小花'")
await emit(48);await check("artLesson.name==='大树'")
await p.evaluate(echo=>{
 endArtLesson()
 for(let lines of echo)for(let line of lines)if(line.replace(/\s/g,'').includes('小爱同学'))throw Error('self-wake')
 for(let name of drawingNames){
  startDrawingLesson(name)
  for(let cue of artLesson.cues){
   if(!recordings[cue.text]||!recordings[drawingTips[name]])throw Error(name)
   advanceLesson()
  }
  if(artLesson)throw Error('did not finish')
 }
 for(let i=0;i<plans.length;i++){
  progress[i]=0;startBlocks(i)
  while(next()){
   if(!recordings[blockLine(next())])throw Error('Missing audio')
   advanceLesson()
  }
  if(JSON.stringify(board)!==JSON.stringify(plans[i][1]))throw Error('building mismatch')
  leaveGuide()
 }
 for(let t of nativeLog)if(typeof t==='string'&&!recordings[t])throw Error('No audio '+t)
},own)
await p.evaluate(()=>{localStorage.testNative='yes'});await p.reload();await p.waitForFunction(()=>nativeSound&&micState==='ready')
await emit(1)
await check("calls.length===1&&calls[0][0]===recordings[ack][0]")
await p.evaluate(()=>spoken(calls[0][1]))
await check("calls.length===2&&calls[1][0]===recordings[artLesson.cues[0].text][0]")
await emit(0)
await check("calls.length===3&&calls[2][0]===recordings[ack][0]")
await p.evaluate(()=>{spoken(calls[1][1]);toggleSound()})
await check('speech===null&&!sound')
assert.deepEqual(errors,[])
console.log('Actual browser voice playback, wake interruptions, child responses, following steps, 25 drawing lessons, 9 block guides, 3 quizzes, mute and stale callback checks passed')
}finally{await b.close()}
})()
