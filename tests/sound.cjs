const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const file=require('url').pathToFileURL(require('path').resolve(process.argv[2]||'assets/index.html')).href
;(async()=>{
 const b=await chromium.launch({channel:'msedge',args:['--autoplay-policy=no-user-gesture-required']})
 try{
 const p=await b.newPage({isMobile:true,hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  localStorage.wakeMode='on'
  window.volume=60
  window.IslandVoice={listen(id){setTimeout(()=>voiceEvent(id,'ready',''),5)},cancel(){},quiet(){},
   mediaVolume(){return volume},
   speak(id,n){nativeCalls.push(id);if(!window.stuck)setTimeout(()=>spoken(n,false),20)}}
  window.nativeCalls=[];window.played=[]
  window.Audio=class extends Audio{
   constructor(src){super(src);this.onplaying=()=>played.push(this.currentSrc.split('/').pop())}
  }
 })
 await p.goto(file)
 await p.waitForFunction(()=>micState==='ready')
 await p.evaluate(()=>voiceEvent(voiceToken,'result','小 爱 同 学'))
 assert.equal(await p.locator('#message').textContent(),'我在。')
 await p.waitForFunction(()=>played.length,null,{timeout:2500})
 const calls=await p.evaluate(()=>({nativeCalls,played}))
 console.log(calls)
 assert.deepEqual(calls,{nativeCalls:[63],played:['63.wav']},'唤醒后原生播放失败，应该仍然播放“我在”')
 const tap=id=>p.locator('#'+id).tap({timeout:3000})
 await p.evaluate(()=>{spoken(1,true);hear('教我画城堡')})
 await p.waitForFunction(()=>played.length===2)
 assert.equal(await p.evaluate(()=>played[1]),await p.evaluate(()=>recordings[artLesson.cues[0].text][0]+'.wav'))
 await p.evaluate(()=>{quietLine(true);endArtLesson();window.stuck=true;hear('小爱同学')})
 await p.waitForFunction(()=>played.length===3,null,{timeout:5000})
 assert.equal(await p.evaluate(()=>played[2]),'63.wav')
 await tap('talk')
 await tap('voiceSound')
 assert(await p.evaluate(()=>!speech&&!sound))
 await p.reload()
 await p.waitForFunction(()=>micState==='ready')
 await p.evaluate(()=>{hear('小爱同学');window.volume=0})
 assert.match(await p.locator('#message').textContent(),/静音/)
 await tap('talk')
 await tap('testSound')
 await p.waitForFunction(()=>played.length===1)
 assert.match(await p.locator('#soundStatus').textContent(),/媒体已静音/)
 await p.evaluate(()=>{window.volume=35;window.stuck=true})
 await tap('testSound')
 await p.evaluate(()=>audioOutput(speech.id,'蓝牙设备'))
 assert.match(await p.locator('#soundStatus').textContent(),/蓝牙设备.*35%/)
 await tap('playerChoice')
 await p.waitForFunction(()=>played.length===2)
 await p.reload()
 await p.waitForFunction(()=>micState==='ready')
 await p.evaluate(()=>hear('小爱同学'))
 await p.waitForFunction(()=>played.length===1)
 assert.deepEqual(await p.evaluate(()=>[nativeCalls,played]),[[],['63.wav']])
 await tap('talk')
 await tap('playerChoice')
 assert.equal(await p.evaluate(()=>nativeCalls.length),1)
 assert.deepEqual(errors,[])
 console.log('Wake, fallback on failure and timeout, volume, routing, mute, test and persistent player preference passed')
 }finally{await b.close()}
})()
