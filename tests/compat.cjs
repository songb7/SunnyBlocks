const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const file=require('url').pathToFileURL(require('path').resolve(process.argv[2]||'assets/index.html')).href
const fs=require('node:fs'),path=require('node:path')
const folder=path.dirname(require('url').fileURLToPath(file))
;(async()=>{
 const b=await chromium.launch({channel:'msedge',args:['--autoplay-policy=no-user-gesture-required']})
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const clips={}
  for(const i of [63,64,3])clips[i]=fs.readFileSync(path.join(folder,'voice',i+'.wav')).subarray(44).toString('base64')
  await p.addInitScript(clips=>{
   localStorage.wakeMode='on'
   localStorage.voicePlayer='web'
   window.tracks=[]
   window.IslandVoice={listen(id){setTimeout(()=>voiceEvent(id,'ready',''),5)},cancel(){},quiet(){},mediaVolume(){return 60},
    speak(id,n){tracks.push(id);setTimeout(()=>spoken(n,false,'输出未启动'),10)},
    pcmData(id){return clips[id]||''}}
   window.Audio=class extends Audio {constructor(){super();this.src='no-such-clip.wav'}}
   window.buffers=[]
   const start=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(...args){
    const data=this.buffer.getChannelData(0)
    buffers.push([this.buffer.sampleRate,this.buffer.length,data.some(v=>Math.abs(v)>.08)])
    return start.apply(this,args)
   }
  },clips)
  await p.goto(file)
  await p.waitForFunction(()=>micState==='ready')
  const tap=id=>p.locator('#'+id).tap({timeout:3000})
  await tap('talk')
  await tap('testSound')
  await p.waitForFunction(()=>buffers.length||(!speech&&el('soundStatus').textContent.includes('失败')),null,{timeout:5000})
  const result=await p.evaluate(()=>({tracks,buffers,status:el('soundStatus').textContent}))
  console.log(result)
  assert.deepEqual(result.tracks,[64],'5.2 的旧备用选项不应跳过新的直通播放')
  assert.deepEqual(result.buffers,[[16000,45297,true]],'系统播放与网页音频文件都失败时仍应播出完整试听')
  await p.waitForFunction(()=>!speech,null,{timeout:5500})
  await tap('dismiss')
  await p.evaluate(()=>hear('小爱同学教我画城堡'))
  await p.waitForFunction(()=>buffers.length===3,null,{timeout:4000})
  assert.deepEqual(await p.evaluate(()=>buffers[1]),[16000,12109,true])
  assert(await p.evaluate(()=>speech.text===artLesson.cues[0].text))
  await p.evaluate(()=>quietLine(true))
  await tap('talk')
  await tap('playerChoice')
  await p.waitForFunction(()=>buffers.length===4)
  await p.reload()
  await p.waitForFunction(()=>micState==='ready')
  await p.evaluate(()=>hear('小爱同学'))
  await p.waitForFunction(()=>buffers.length===1)
  assert.deepEqual(await p.evaluate(()=>tracks),[])
  assert.deepEqual(errors,[])
  console.log('5.2 choice migration, direct PCM fallback, playback completion, wake queue and preference passed')
 }finally{await b.close()}
})()
