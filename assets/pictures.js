'use strict'
const motifs=[
 ['太阳',/太阳|阳光/],['彩虹',/彩虹/],['小花',/花/],['小兔',/兔/],['小猫',/猫/],
 ['小狗',/狗/],['火箭',/火箭/],['蝴蝶',/蝴蝶/],['大树',/树/],['小鱼',/鱼/],['汽车',/汽车|小车/],
 ['爱心',/爱心|心形/],['苹果',/苹果/],['雪人',/雪人/],['星星',/星星/],['白云',/云/]
]
const drawingNames=['城堡',...motifs.map(m=>m[0]),...buildings.slice(1).map(b=>b.name)]
const inks=['#fa534b','#ff9737','#ffcf35','#26bc77','#278bff','#9763ee','#ff74a9','#18c8d2','#995633','#283750','#8998ad','#ffffff']
const inkNames=['红','橙','黄','绿','蓝','紫','粉','青','棕','黑','灰','白']
function illustration(name,paint=-1,cues=[]){
 function teach(text){cues.push({start:steps.length,text})}
 const outline='#393650',cream='#fff3ce',gold='#ffce38',pink='#ff87a7',red='#ff5c58',blue='#479bff',violet='#9873ef',grass='#52cc83',aqua='#8adef9'
 const accent=inks[paint],main=accent||red,steps=[]
 function p(d,fill=null,stroke=outline,w=6){steps.push({d,fill,stroke,w})}
 function e(x,y,rx,ry,fill,stroke=outline,w=6){
  p('M'+(x-rx)+' '+y+'a'+rx+' '+ry+' 0 1 0 '+2*rx+' 0a'+rx+' '+ry+' 0 1 0 '+(-2*rx)+' 0Z',fill,stroke,w)
 }
 function dot(x,y,r,c){e(x,y,r,r,c,null)}
 function rect(x,y,a,b,r,c,s=outline,w=6){
  p(`M${x+r} ${y} h${a-2*r} q${r} 0 ${r} ${r} v${b-2*r} q0 ${r} ${-r} ${r} h${2*r-a} q${-r} 0 ${-r} ${-r} v${2*r-b} q0 ${-r} ${r} ${-r}Z`,c,s,w)
 }
 function face(x,y,r){
  for(let s of [-1,1]){
   e(x+s*42*r,y,8*r,12*r,outline,null);dot(x+(s*42-2)*r,y-4*r,2.8*r,'white')
   e(x+s*65*r,y+17*r,14*r,7*r,'#ff8592',null)
  }
  p(`M${x-16*r} ${y+12*r}q${16*r} ${21*r} ${32*r} 0`,null,outline,5*r)
 }
 function sparkle(x,y,r,c=gold){
  p(`M${x} ${y-r}q0 ${r} ${r} ${r}q${-r} 0 ${-r} ${r}q0 ${-r} ${-r} ${-r}q${r} 0 ${r} ${-r}Z`,c,outline,r/6)
 }
 function cloud(x,y,r,c='#e0f7ff'){
  p(`M${x-r} ${y}a${.4*r} ${.4*r} 0 0 1 ${.36*r} ${-.64*r}a${.65*r} ${.65*r} 0 0 1 ${1.26*r} 0a${.4*r} ${.4*r} 0 0 1 ${.38*r} ${.64*r}Q${x} ${y+.22*r} ${x-r} ${y}Z`,c,outline,Math.min(7,r*.068))
 }
 function sun(x,y,r,c=gold){
  if(name==='太阳')teach('先用短短的线，围成一圈太阳光。')
  for(let i=0;i<12;i++){
   let a=i*Math.PI/6,dx=Math.cos(a)*r,dy=Math.sin(a)*r
   p(`M${x+dx*1.2} ${y+dy*1.2}l${dx*.19} ${dy*.19}`,null,'#ff9e2b',Math.max(4,r*.08))
  }
  if(name==='太阳')teach('在光线中间，画一个大圆。')
  e(x,y,r,r,c,outline,Math.max(3,r*.06))
  if(name==='太阳')teach('点上两只眼睛，再画一条向上弯的微笑。')
  face(x,y,r/110)
 }
 function flower(x,y,r,c){
  for(let i=0;i<6;i++)dot(x+r*.65*Math.cos(i*Math.PI/3),y+r*.65*Math.sin(i*Math.PI/3),r*.45,c)
  dot(x,y,.38*r,gold)
 }
 function tree(x,y,r){
  rect(x-r*.16,y-r*1.6,r*.32,r*1.65,4,'#dd9560',outline,4)
  e(x,y-1.75*r,r,1.36*r,'#64d994',outline,5)
  for(let i of [-1,1])dot(x+i*.5*r,y-(i>0?1.9:1.52)*r,.14*r,red)
  dot(x-.22*r,y-2.42*r,.14*r,gold)
  p(`M${x} ${y-.46*r}v${-.86*r}m${-.34*r} 0 l${.34*r} ${.36*r}l${.38*r} ${-.46*r}`,null,outline,4)
 }
 function windowArch(x,y,w=32,h=51){
  p(`M${x-w/2} ${y+h}v${w/2-h}a${w/2} ${w/2} 0 0 1 ${w} 0v${h-w/2}Z`,aqua,outline,4.5)
  p(`M${x} ${y+3}v${h-3}M${x-w/2} ${y+h*.5}h${w}`,null,outline,3)
 }
 function flag(x,y,c){
  p(`M${x} ${y}v-48`,null,outline,5)
  p(`M${x} ${y-48}q20 -11 52 1l-12 13 12 13q-29 -12 -52 -1Z`,c,outline,4)
  dot(x,y-48,5,gold)
 }
 function roof(x,y,w,h,c){
  p(`M${x-w/2} ${y}L${x} ${y-h}L${x+w/2} ${y}Z`,c)
  p(`M${x-w*.32} ${y-12}l${w*.19} ${-h*.39}`,null,'#ffffffa6',6)
  rect(x-w*.51,y-6,w*1.02,15,7,c,outline,4)
 }
 function gate(x,y,width){
  let r=width/2
  p(`M${x-r} ${y}v${-width*.66}a${r} ${r} 0 0 1 ${width} 0v${width*.66}Z`,'#b76d4a')
  p(`M${x} ${y-width*1.1}V${y}`,null,outline,4)
  for(let s of [-1,1])dot(x+s*.26*r,y-.78*r,5,gold)
 }
 function tower(x,y,w,h,c,wall){
  flag(x,y-h,gold);rect(x-w*.38,y,w*.76,425-y,8,wall)
  rect(x-w*.38,y+6,w*.76,13,0,'#6c42652a',null)
  roof(x,y,w,h,c);windowArch(x,y+34,w*.28,w*.46)
  for(let i=0;i<2;i++)rect(x-27+i*25,y+103+12*i,21,9,3,'#eca573',null)
 }
 function landscape(){
  teach('在角落画个小太阳，再画两朵卷卷的云。')
  sun(88,92,40);cloud(512,90,60);cloud(180,87,35)
  teach('纸的下方画一个扁扁的椭圆，做草地。')
  e(320,424,294,49,'#aee696','#437450',5)
  e(320,430,220,20,'#71cd7b',null)
 }
 function garden(){
  teach('给草地添上小树和花朵。你喜欢什么颜色的花？')
  tree(65,426,31);tree(575,426,31)
  for(let s of [-1,1])for(let i=0;i<4;i++)flower(320+s*(104+42*i),450-i*4,10,i%2?red:'#fff')
 }
 function clock(x,y){
  e(x,y,28,28,'#fff',outline,5);p(`M${x} ${y-17}v17l14 6`,null,outline,5)
 }
 function pets(){
  if(name==='小兔'){
   teach('先画两只长长的耳朵，里面再添一点粉色。')
  p('M205 239C93 6 233 -62 279 201M361 201C407 -62 547 6 435 239',accent||cream)
   p('M228 198Q160 6 248 187M412 198Q480 6 392 187',pink,null)
  }
  if(name==='小猫'){
   teach('先画两个尖尖的三角形，当作猫耳朵。')
  p('M164 245L179 72Q193 45 288 162M476 245L461 72Q448 45 352 162',accent||'#ffbc65')
   p('M191 197L202 105L251 161M449 197L438 105L389 161',pink,null)
  }
  teach('画一个横着的大椭圆，这是它的脸。')
  e(320,292,179,145,accent||(name==='小猫'?'#ffbc65':cream))
  if(name==='小狗'){
   teach('两边各画一个长椭圆，做耷拉下来的耳朵。')
  for(let x of [150,490])e(x,234,50,104,'#bd7848')
   e(385,277,51,59,'#e7b17b',null)
  }
  teach('点上两只眼睛。中间加鼻子，下面画笑脸。')
  face(320,287,1.64);e(320,290,15,10,name==='小狗'?outline:'#fa7885',outline,4)
  if(name==='小猫')for(let s of [-1,1])for(let i=0;i<3;i++)p(`M${320+s*137} ${298+i*19}l${s*86} ${(i-1)*17}`,null,outline,5)
  teach('最后，画两个碰在一起的小圈，变成蝴蝶结。')
  p('M320 425Q214 355 245 463Q260 486 320 436Q380 486 395 463Q426 355 320 425Z',red)
  e(320,430,17,17,gold);sparkle(97,119,28);sparkle(533,362,24,pink)
 }
 if(name==='城堡'){
  landscape()
  teach('中间画个高高的长方形。顶上画三角形，再插一面小旗。')
  tower(320,184,169,107,accent||red,'#ffe5a5')
  teach('画一堵宽宽的城墙。上面画一排小方块，像牙齿一样。')
  rect(162,281,316,144,6,'#ffca85')
  for(let x=188;x<471;x+=47)rect(x,259,26,38,4,'#ffca85',outline,4)
  rect(165,292,310,14,4,'#ef9760',outline,4)
  teach('左边画一座矮一点的塔，别忘了尖屋顶。')
  tower(145,257,131,99,accent||blue,'#ffe4ab')
  teach('右边也画一座。和左边的塔一样高。')
  tower(495,257,131,99,accent||blue,'#ffe4ab')
  teach('中间画一扇圆拱门，两边添窗户。再画条通向大门的小路。')
  for(let x of [252,388])windowArch(x,330,29,48)
  gate(320,425,83)
  p('M279 426Q296 438 230 468Q309 484 413 468Q349 437 361 426','#ffdc9b','#df9a54',4)
  garden();sparkle(236,94,14);sparkle(405,73,11,pink)
 }else if(buildings.some(b=>b.name===name)){
  landscape()
  if(name==='灯塔'||name==='风车'){
   teach('画两条斜线，上面窄，下面宽。把两头连起来。')
  p('M214 424L268 162H372L426 424Z',cream)
   if(name==='灯塔'){
    teach('给塔身画两条彩带，顶上画一盏亮亮的灯。')
  p('M233 334L246 271H394L407 334Z M260 204L270 157H370L380 204Z',main)
    rect(266,94,108,76,5,gold);p('M301 96V165M339 96V165');roof(320,94,144,65,main)
    rect(240,159,160,18,6,blue)
   }else{
    teach('先画尖屋顶。再从同一个圆心，向四周画四片大叶片。')
  roof(320,171,176,90,main)
    for(let i=0;i<4;i++){
     let a=Math.PI*i/2+.6,pt=(u,v)=>(320+u*Math.cos(a)-v*Math.sin(a))+' '+(189+u*Math.sin(a)+v*Math.cos(a))
     p('M320 189L'+pt(175,0)+'L'+pt(155,48)+'L'+pt(52,27)+'Z',i%2?gold:main)
    }
    e(320,189,20,20,'white')
   }
   teach('底下画一扇门，门顶像个倒扣的小碗。')
  gate(320,424,61)
  }else if(name==='宝塔'){
   teach('从下面往上画，每层都有翘起来的屋檐，越往上越小。')
  for(let i=0;i<4;i++){
    let y=336-78*i,w=351-58*i
    rect(320-w*.4,y,w*.8,88,5,cream)
    for(let x of [320-w*.3,320,320+w*.3])windowArch(x,y+20,21,38)
    p(`M${320-w*.57} ${y-21}q${w*.25} 27 ${w*.57} -56q${w*.32} 83 ${w*.57} 56l-24 31H${344-w*.57}Z`,main)
   }
   teach('塔尖点个小圆，底层画一扇大门。')
  dot(320,24,11,gold);gate(320,424,55)
  }else if(name==='高楼'||name==='双子塔'){
   for(let i=0;i<2;i++){
    teach(i===0?'画一个高长方形，再把小窗户一排排画整齐。':name==='高楼'?'右边再画一栋矮一点的楼。':'右边画一栋一样高的楼，像一对双胞胎。')
  let x=155+i*176,y=name==='高楼'&&i?186:84
    rect(x,y,156,424-y,8,accent||(i?violet:blue))
    rect(x+22,y-18,112,18,3,cream)
    for(let j=0;j<3;j++)for(let k=y+22;k<361;k+=54)rect(x+16+j*45,k,32,35,4,(j+k)%3?aqua:gold,outline,4)
    gate(x+78,424,43)
   }
  }else{
   let school=name==='学校',villa=name==='别墅'
   teach('画一个大长方形当墙，上面留点地方画屋顶。')
  rect(125,222,390,202,8,school?'#f7aa7a':cream)
   teach('画两条斜线，尖尖的地方碰在一起。再添个烟囱。')
  rect(404,125,48,86,4,'#f28267')
   roof(320,222,452,126,accent||(school?blue:red))
   if(school||villa){
    teach('中间加一座小楼，屋顶也画成三角形。')
  rect(244,169,152,255,5,cream)
    roof(320,171,208,91,main)
    if(school){clock(320,224);flag(320,80,red)}
    else windowArch(320,198,55,72)
   }else e(320,177,20,20,aqua)
   teach('左右各画窗户，中间开一扇大门。')
  for(let x of [185,455]){
    windowArch(x,255,54,school?52:76)
    if(school||villa)windowArch(x,337,54,52)
   }
   gate(320,424,90)
  }
  garden()
 }else if(['小兔','小猫','小狗'].includes(name))pets()
 else if(name==='太阳')sun(320,250,154,accent||gold)
 else if(name==='白云'){teach('把三个鼓鼓的圆弧连起来，下面用一条弯线封口。');cloud(320,358,200,accent||'#def6ff');teach('云朵也会笑，给它画眼睛和弯弯的嘴巴。');face(320,253,1.6)}
 else if(name==='彩虹'){
  teach('先画一道大大的弧线，就像一座桥。')
  for(let i=0;i<6;i++){
   if(i===1)teach('换几种颜色，在里面一层一层画小一点的弧线。')
  let r=248-29*i
   p(`M${320-r} 354a${r} ${r} 0 0 1 ${r*2} 0`,null,inks[i],34)
  }
  teach('彩虹的两头各画一朵云。再加几颗闪闪的星星。')
  for(let x of [131,509]){cloud(x,409,102);face(x,359,.84)}
  sparkle(120,111,22);sparkle(500,84,29,pink)
 }else if(name==='小花'){
  teach('先画一条直直的花茎，两边各长一片尖尖的叶子。')
  p('M320 209V450M320 422Q185 419 171 326Q294 320 320 422M320 396Q335 292 463 305Q428 404 320 396',grass)
  teach('围着花茎顶端，画一圈圆圆的花瓣。')
  for(let i=0;i<8;i++)e(320+108*Math.cos(i*.7854),191+108*Math.sin(i*.7854),56,56,accent||pink)
  teach('中间画个圆做花心，再给它一个笑脸。')
  e(320,191,85,85,gold);face(320,186,.94)
 }else if(name==='大树'){
  teach('先在下面画一块扁扁的草地。')
  e(320,444,206,30,'#a3e58e')
  teach('画一条粗树干，上面画一个大椭圆当树冠。')
  tree(320,440,130);teach('给大树加个笑脸吧。');face(320,218,1.12)
 }else if(name==='苹果'){
  teach('先画一小段弯弯的果柄，旁边加一片叶子。')
  p('M320 162Q332 95 294 48',null,'#8a5237',19)
  p('M319 125Q359 17 464 54Q420 136 319 125',grass)
  teach('从果柄出发，左右各画一条鼓鼓的弧线，在下面碰头。')
  p('M320 158C99 28 90 352 233 443Q271 462 320 443Q369 462 407 443C550 352 541 28 320 158Z',main)
  teach('画一小道白色亮光，再给苹果画上表情。')
  p('M189 224Q195 184 243 181',null,'#ffb9ad',18);face(320,302,1.42)
 }else if(name==='爱心'){
  teach('从上面的小凹口开始，画两条弯线，在最下面碰成一个尖角。')
  p('M320 445C-192 130 244 -59 320 145C396 -59 832 130 320 445Z',accent||pink);teach('画出眼睛和笑脸。你想把这颗心送给谁呢？');face(320,245,1.55)
 }else if(name==='星星'){
  teach('画一颗五角星。线条一会儿向外，一会儿向里。')
  p('M320 31L389 167L540 192L430 300L456 450L320 379L184 450L210 300L100 192L251 167Z',accent||gold)
  teach('给星星画个笑脸，旁边再添两颗小星星。')
  face(320,253,1.38);sparkle(116,95,24,pink);sparkle(513,339,23,aqua)
 }else if(name==='火箭'){
  teach('画几条尖尖的火苗，尖头朝下。')
  p('M269 338Q263 421 320 479Q377 421 371 338Z','#ff9435');p('M296 348L320 439L344 348',gold,null)
  teach('两边画小翅膀。中间画一个尖尖头、大肚子的火箭。')
  p('M244 232Q138 286 186 396L262 332M396 232Q502 286 454 396L378 332',main)
  p('M320 24Q191 145 250 340H390Q449 145 320 24Z',cream)
  p('M320 24Q267 73 252 133H388Q373 73 320 24Z',main)
  teach('画两个套在一起的圆做舷窗，再点上几颗星星。')
  e(320,214,50,50,blue);e(320,214,37,37,aqua);rect(244,328,152,23,7,main)
  sparkle(145,134,33);sparkle(489,212,38);sparkle(433,78,19,pink)
 }else if(name==='小鱼'){
  teach('先画一条开叉的鱼尾巴。')
  p('M218 237Q131 126 65 129L101 246L65 368Q131 363 218 254Z',gold)
  teach('画个大椭圆做鱼身，上下加鱼鳍。')
  p('M233 173Q260 47 385 142M247 334Q298 451 403 344',gold)
  e(360,246,183,119,accent||'#ff994b')
  teach('画两条弯弯的花纹。添上小脸，再吹几个圆泡泡。')
  for(let x of [266,327])p(`M${x} 147q-70 102 0 199`,null,cream,25)
  face(445,232,.95)
  for(let i=0;i<3;i++)e(523+i*24,121-i*34,20-i*4,20-i*4,aqua,outline,4)
 }else if(name==='汽车'){
  teach('先画车顶，下面宽一点。中间分出两扇车窗。')
  p('M148 276L213 141Q228 114 267 114H380Q410 114 430 142L493 276',main)
  p('M188 254L238 153H313V254ZM336 153H401L455 254H336Z',aqua)
  teach('画一个横着的长方形，把四个角画得圆一点。')
  rect(71,249,498,120,40,main)
  teach('车底画两个一样大的圆做车轮，再添车灯。')
  for(let x of [179,461]){e(x,365,55,55,outline);dot(x,365,28,'#dceafa');dot(x,365,10,blue)}
  rect(504,276,61,32,15,gold);face(320,291,1)
 }else if(name==='蝴蝶'){
  for(let s of [-1,1]){
   teach(s<0?'画一边的翅膀。上面大，下面小，再画上圆斑点。':'另一边也画一对翅膀，像照镜子一样。')
  p(`M320 247c${300*s} -511 ${340*s} 78 ${113*s} 16c${301*s} 155 ${-74*s} 322 ${-113*s} 34Z`,accent||pink)
   e(320+s*152,174,42,47,cream);e(320+s*105,354,29,29,gold)
   p(`M320 203q${12*s} -96 ${56*s} -115`);dot(320+56*s,88,10,outline)
  }
  teach('中间画个长椭圆做身体，再画圆脑袋和笑脸。')
  e(320,275,45,111,gold);e(320,189,66,63,gold);face(320,183,.69)
 }else if(name==='雪人'){
  teach('先画大雪球当身体，上面放一个小雪球当脑袋。')
  e(320,336,131,129,'#e7faff');e(320,167,99,91,'#fff')
  teach('给雪人戴上帽子，围一条暖暖的围巾。')
  rect(249,23,142,87,10,accent||blue);rect(214,89,212,32,12,accent||blue)
  rect(220,237,200,40,20,main);rect(350,258,43,92,13,main)
  teach('点三颗纽扣，画上眼睛，再加个尖尖的胡萝卜鼻子。')
  for(let i=0;i<3;i++)dot(315,308+i*41,10,outline)
  face(320,164,1);p('M320 168L373 185L320 186Z','#ff9630',outline,3)
 }
 return steps
}
