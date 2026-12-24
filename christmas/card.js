'use strict'
const $=id=>document.getElementById(id)
const scene=new Field($('night')), overlay=$('overlay'), start=$('start'), statusLine=$('status')
const guide=$('guide'),music=$('song'),toggle=$('turn'),video=$('view'),preview=$('handview'),handBtn=$('hands')
let silent=false, pressed=null,releaseTime=-1000,lastDraw=0,stream=null,tracking=false,cameraModel=null,attempt=0
let cameraWatch,modelPromise,loading='',phase='card',frameHands=[],lastGood=0,held=0
let lastFrame=0,previousVideoTime=-1,started=0,showSky=null,skyAt=0
const root=$('scene'),panel=$('challenge'),lights=$('lights'),g=lights.getContext('2d')
const tau=Math.PI*2
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
function fit(){
 const H=window.innerHeight,W=window.innerWidth
 document.documentElement.style.setProperty('--v',H/100+'px')
 scene.resize(W,H,window.devicePixelRatio||1,document.querySelector('header').getBoundingClientRect().bottom,$('guide').getBoundingClientRect().top)
 const d=Math.min(2,devicePixelRatio||1,Math.sqrt(2600000/(W*H)))
 lights.width=W*d;lights.height=H*d;g.setTransform(d,0,0,d,0,0)
 preview.width=W*d;preview.height=H*d;preview.getContext('2d').setTransform(d,0,0,d,0,0)
 skyAt=0;scene.sparks.length=0;showSky?.layout()
}
fit()
document.fonts?.ready.then(fit)
window.addEventListener('resize',fit)
function syncMusic(){
 const playing=!music.paused
 $('sound').setAttribute('aria-pressed',String(playing))
 $('sound').setAttribute('aria-label',playing?'Mute music':'Play music')
}
function play(){if(!silent&&music.paused)music.play().catch(syncMusic)}
music.onpause=music.onplay=syncMusic
music.volume=.56
$('sound').onclick=()=>{silent=!music.paused;if(silent)music.pause();else play()}
let buildingPromise,requested=false
function loadBuilding(){
 if(!buildingPromise)buildingPromise=fetch('hku.bin?v=finger12').then(r=>{
  if(!r.ok)throw Error('Model unavailable')
  return r.arrayBuffer()
 }).then(raw=>{
  const tower=new Tower(raw)
  tower.bind(scene)
  if(requested&&phase==='card')transform(1)
  return tower
 }).catch(err=>{buildingPromise=null;throw err})
 return buildingPromise
}
function prepare(){
 loadBuilding().catch(()=>{
  if(requested){requested=false;guide.textContent='Tap to reload the building'}
 })
}
prepare()
function transform(to){
 if(phase!=='card')return
 requested=!!to
 if(to&&!scene.tower){guide.textContent='Gathering stars…';prepare();return}
 scene.dest=to;scene.v=0
 $('building').hidden=!to
 if(to)scene.yaw=scene.tower.home
 scene.spark(scene.cx,scene.cy,.89,120)
 toggle.setAttribute('aria-label',to?'Return to the tree':'Reveal the HKU Main Building')
 guide.innerHTML=to?'Tap to return <i></i> Drag to rotate':'Tap the tree <i></i> Drag to rotate'
}
toggle.addEventListener('pointerdown',e=>{
 if(!e.isPrimary)return
 if(toggle.setPointerCapture)toggle.setPointerCapture(e.pointerId)
 pressed={x:e.clientX,y:e.clientY,last:e.clientX,moved:false}
 scene.dragging=true;scene.v=0
})
toggle.addEventListener('pointermove',e=>{
 if(!pressed||!e.isPrimary)return
 const dx=e.clientX-pressed.last
 pressed.last=e.clientX
 if(Math.hypot(pressed.x-e.clientX,pressed.y-e.clientY)>6)pressed.moved=true
 if(pressed.moved){
  const d=dx/scene.rad*1.27
  scene.spin+=d;scene.yaw+=d;scene.v=Math.max(-5,Math.min(5,d*25))
  scene.spark(e.clientX,e.clientY,.24,4)
 }
})
toggle.addEventListener('pointercancel',()=>{pressed=null;scene.dragging=false})
toggle.addEventListener('pointerup',e=>{
 if(!e.isPrimary||!pressed)return
 releaseTime=performance.now()
 play()
 if(!pressed.moved){scene.spark(e.clientX,e.clientY,.65);transform(1-scene.dest)}
 pressed=null;scene.dragging=false
})
toggle.onclick=e=>{if((!window.PointerEvent||e.detail===0)&&!pressed&&performance.now()-releaseTime>200){play();transform(1-scene.dest)}}
guide.onclick=()=>{play();transform(1-scene.dest)}
if(!window.PointerEvent){
 let lastTouch=null,delta=0
 toggle.addEventListener('touchstart',e=>{lastTouch=e.touches[0].clientX;delta=0;scene.dragging=true},{passive:true})
 toggle.addEventListener('touchmove',e=>{
  const x=e.touches[0].clientX,dx=x-lastTouch
  delta+=Math.abs(dx);lastTouch=x;scene.spin+=dx/scene.rad;scene.yaw+=dx/scene.rad
 },{passive:true})
 toggle.addEventListener('touchend',()=>{if(delta>6)releaseTime=performance.now();scene.dragging=false})
 toggle.addEventListener('touchcancel',()=>{scene.dragging=false})
}
function label(t){loading=t}
async function unpack(bytes){
 if(typeof DecompressionStream==='function'){
  const ds=new DecompressionStream('gzip')
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer())
 }
 const {gunzipSync}=await import('./vision/unpack.js')
 return gunzipSync(bytes)
}
async function detector(){
 if(cameraModel)return cameraModel
 if(modelPromise)return modelPromise
 label('Gesture setup · 0%')
 modelPromise=(async()=>{
  let count=0
  async function getData(url){
   const resp=await fetch(url,{cache:'force-cache'})
   if(!resp.ok)throw Error('Connection issue')
   if(!resp.body?.getReader)return unpack(new Uint8Array(await resp.arrayBuffer()))
   const reader=resp.body.getReader(),parts=[]
   while(true){
    const {done,value}=await reader.read()
    if(done)break
    count+=value.length;parts.push(value)
    label('Gesture setup · '+Math.min(98,Math.floor(count/89000))+'%')
   }
   return unpack(new Uint8Array(await new Blob(parts).arrayBuffer()))
  }
  const {HandLandmarker,FilesetResolver}=await import('./vision/vision.js')
  const files=await FilesetResolver.forVisionTasks(new URL('vision',document.baseURI).href)
  const [wasm,modelAssetBuffer]=await Promise.all([getData(files.wasmBinaryPath+'.bin'),getData('vision/hand.task.bin')])
  label('Starting gestures…')
  const url=URL.createObjectURL(new Blob([wasm],{type:'application/wasm'}))
  files.wasmBinaryPath=url
  try{
   cameraModel=await HandLandmarker.createFromOptions(files,{
   baseOptions:{modelAssetBuffer,delegate:'CPU'},runningMode:'VIDEO',numHands:1,
   minHandDetectionConfidence:.45,minHandPresenceConfidence:.42,minTrackingConfidence:.46})
   label('Gestures ready')
   return cameraModel
  }finally{URL.revokeObjectURL(url)}
 })()
 try{return await modelPromise}
 catch(e){label('Camera unavailable');throw e}
 finally{modelPromise=null}
}
function stop(){
 attempt++;clearTimeout(cameraWatch)
 if(stream)for(const t of stream.getTracks())t.stop()
 stream=null;video.pause();video.srcObject=null;preview.hidden=true
 tracking=false;frameHands=[];held=lastGood=0;previousVideoTime=-1
}
function show(mode){
 phase=mode;panel.hidden=mode==='card'
 root.classList.toggle('camera',mode==='camera');root.classList.toggle('celebrating',mode==='party')
 $('lesson').hidden=$('steps').hidden=mode!=='camera'
 $('finale').hidden=mode!=='party'
 fit()
}
function hide(){
 overlay.hidden=true;root.removeAttribute('inert')
}
function closeCard(){
 stop();hide();show('card');showSky=null;scene.party=0
 transform(scene.dest);handBtn.focus({preventScroll:true})
}
function dialog(msg=''){
 stop();show('card')
 root.setAttribute('inert','');overlay.hidden=false;start.disabled=false
 statusLine.textContent=msg;start.textContent=msg?'Try again':'Use camera'
 $('moves').hidden=!!msg
 $('example').toggleAttribute('hidden',!!msg)
 start.focus({preventScroll:true})
}
handBtn.onclick=()=>{
 dialog()
 if(navigator.mediaDevices?.getUserMedia)detector().catch(()=>{})
}
$('leave').onclick=$('return').onclick=$('back').onclick=closeCard
overlay.onclick=e=>{if(e.target===overlay)closeCard()}
$('touch').onclick=$('manual').onclick=$('replay').onclick=()=>{play();celebrate(performance.now())}
addEventListener('keydown',e=>{if(e.key==='Escape'&&(!overlay.hidden||phase!=='card'))closeCard()})
const unavailable='Camera unavailable. Tap below to enjoy the fireworks.'
start.onclick=async()=>{
 if(start.disabled)return
 if(!navigator.mediaDevices?.getUserMedia)return dialog(unavailable)
 const id=++attempt
 start.disabled=true;start.textContent='Starting…'
 statusLine.textContent='Allow camera access to begin.'
 cameraWatch=setTimeout(()=>{if(id===attempt)dialog(unavailable)},15000)
 try{
  const input=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:24}},audio:false})
  if(id!==attempt){input.getTracks().forEach(t=>t.stop());return}
  stream=input;video.srcObject=input;video.muted=true;video.playsInline=true
  await video.play()
  if(id!==attempt)return
  const track=input.getVideoTracks()[0]
  if(track.readyState==='ended')throw Error()
  track.onended=()=>{if(id===attempt)dialog(unavailable)}
  clearTimeout(cameraWatch);hide();show('camera')
  tracking=true;preview.hidden=false;started=performance.now()
  $('hint').textContent='Show one hand to the camera.'
  $('meterText').textContent='Cross your thumb and index finger.'
  $('leave').focus({preventScroll:true})
  detector().catch(()=>{if(id===attempt)dialog(unavailable)})
 }catch{if(id===attempt)dialog(unavailable)}
}
// Palm-relative distances work for either hand, even in a mirrored preview.
function heartPose(hands,aspect){
 const p=hands[0]
 if(!p)return 'Show one hand to the camera.'
 const distance=(a,b)=>Math.hypot((p[a].x-p[b].x)*aspect,p[a].y-p[b].y)
 const size=Math.max(distance(0,9),distance(5,17))
 if(size<.068)return 'Move your hand a little closer.'
 const d=(a,b)=>distance(a,b)/size
 // The three curled fingertips fall back toward the wrist from the PIP joints.
 const curled=[12,16,20].filter(i=>d(0,i)<d(0,i-2)+.05)
 if(curled.length<2||[12,16,20].some(i=>d(0,i)>d(0,i-2)+.25))
  return 'Curl your middle, ring and little fingers.'
 // A fist also places the two tips close together. Both must project
 // beyond the folded fingers and the index must reach past its knuckle.
 if(d(0,8)<1.19||d(0,4)<1.13||d(5,8)<.5||d(8,10)<.26||d(0,8)<d(0,12)+.19)
  return 'Lift your thumb and index finger.'
 if(d(4,8)>.59||Math.min(d(3,8),d(4,7),d(3,7))>.44)
  return 'Cross your thumb and index finger.'
 return ''
}
const holdTime=620
function consume(hands,now){
 const hint=heartPose(hands,video.videoWidth/video.videoHeight)
 // A tracker can alternate between a valid pose and a missing hand.
 // Keep the overlay steady through a short dropout, but only count hits.
 if(!hands.length&&lastGood&&now-lastGood<=170)return
 frameHands=hands
 if(!hint){
  if(!lastGood||now-lastGood>290)held=0
  else held+=Math.min(150,now-lastFrame)
  lastGood=now
 }else if(now-lastGood>170)held=lastGood=0
 const set=(el,text)=>{if(el.textContent!==text)el.textContent=text}
 set($('hint'),lastGood?'Hold it there…':hint)
 set($('meterText'),lastGood?'Make a wish…':!hands.length?'Either hand works.':hint.startsWith('Cross')?'Hold for fireworks.':'Cross your thumb and index finger.')
 if(held>=holdTime)celebrate(now)
}
function camera(now){
 if(!skyAt||now-skyAt>110){scene.atmosphere(scene.t+(now-started)/1000,0);skyAt=now}
 if(!cameraModel){
  $('hint').textContent=now-started>5200?'Still loading? Tap for fireworks below.':'Show one hand to the camera.'
  $('meterText').textContent=loading
 }
 if(video.readyState<2)return
 if(cameraModel&&now-lastFrame>=56&&video.currentTime!==previousVideoTime){
  previousVideoTime=video.currentTime
  try{consume(cameraModel.detectForVideo(video,now).landmarks,now)}
  catch{cameraModel=null;dialog(unavailable);return}
  lastFrame=now
  if(!tracking)return
 }
 const W=scene.w,H=scene.h,v=preview.getContext('2d')
 const wide=W/H>=1.2
 const top=wide?0:$('lesson').getBoundingClientRect().bottom+6
 const bottom=wide?H:$('steps').getBoundingClientRect().top-6
 const scale=Math.min((wide?.46:1)*W/video.videoWidth,(bottom-top)/video.videoHeight)
 const w=scale*video.videoWidth,h=scale*video.videoHeight,x=(W-w)/2,y=(top+bottom-h)/2
 v.clearRect(0,0,W,H)
 v.save();v.translate(x+w,y);v.scale(-1,1);v.globalAlpha=.72;v.drawImage(video,0,0,w,h);v.restore()
 const mask=v.createLinearGradient(0,y,0,y+h)
 for(const [k,a] of [[0,0],[.1,1],[.9,1],[1,0]])mask.addColorStop(k,'rgba(0,0,0,'+a+')')
 v.globalCompositeOperation='destination-in';v.fillStyle=mask;v.fillRect(0,0,W,H);v.globalCompositeOperation='source-over'
 g.clearRect(0,0,W,H)
 const hand=frameHands[0]
 if(!hand)return
 const xy=p=>[x+(1-p.x)*w,y+p.y*h]
 const [a,b]=xy(hand[4]),[c,d]=xy(hand[8])
 if(lastGood){
  const r=Math.min(48,Math.min(w,h)*.115),cx=(a+c)/2,cy=(b+d)/2
  g.drawImage(scene.flames[0],cx-r,cy-r,2*r,2*r)
  g.strokeStyle='#ffe5a3';g.lineWidth=3;g.beginPath()
  g.arc(cx,cy,r,-tau/4,tau*(held/holdTime-.25));g.stroke()
  g.beginPath()
  for(let i=0;i<=60;i++){
   const [dx,dy]=heartPoint(i*tau/60)
   g.lineTo(cx+dx*r*.4,cy+dy*r*.4-r*.23)
  }
  g.fillStyle='#ff9686';g.fill()
 }else{
  for(const [u,t,color] of [[a,b,'#ffb269'],[c,d,'#ffefd1']]){
   g.drawImage(scene.flames[0],u-26,t-26,52,52)
   g.strokeStyle=color;g.lineWidth=1.6;g.beginPath();g.arc(u,t,8,0,tau);g.stroke()
  }
 }
}
function heartPoint(t){
 return [Math.sin(t)**3,(-13*Math.cos(t)+5*Math.cos(2*t)+2*Math.cos(3*t)+Math.cos(4*t))/16]
}
function celebrate(now){
 stop();hide();show('party');started=now
 if(!scene.tower)prepare()
 scene.dest=1;scene.yaw=scene.tower?.home??0;scene.v=0;scene.dragging=false
 $('replay').focus({preventScroll:true})
 showSky=new FireworkShow()
 showSky.layout()
}
function frame(now){
 if(!document.hidden&&now-lastDraw>=(phase==='camera'?30:reduce&&!pressed&&scene.k===scene.dest?90:21)){
  if(phase==='camera')camera(now)
  else{
   if(phase==='party')scene.party=Math.min(1,(now-started)/840)
   scene.draw(Math.min(.1,(now-lastDraw)/1000)*(reduce&&!pressed&&scene.k===scene.dest?.13:1))
   if(phase==='party')showSky.draw((now-started)/1000)
  }
  lastDraw=now
 }
 requestAnimationFrame(frame)
}
function suspend(){if(phase==='camera'||!overlay.hidden)closeCard();music.pause()}
addEventListener('pagehide',suspend)
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
requestAnimationFrame(frame)
