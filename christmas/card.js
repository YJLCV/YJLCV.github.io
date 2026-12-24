'use strict'
const $=id=>document.getElementById(id)
const scene=new Field($('night')), overlay=$('overlay'), start=$('start'), statusLine=$('status')
const guide=$('guide'),music=$('song'),toggle=$('turn'),video=$('view'),preview=$('handview'),handBtn=$('hands')
let silent=false, pressed=null,releaseTime=-1000,lastDraw=0,stream=null,tracking=false,cameraModel=null,attempt=0
let cameraWatch,modelPromise,loading='',phase='card',frameHand=null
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
   minHandDetectionConfidence:.27,minHandPresenceConfidence:.25,minTrackingConfidence:.36})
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
 tracking=false;frameHand=null;previousVideoTime=-1
 zoom=false;misses=seenAt=nearAt=previousGap=0
 crop.getContext('2d').clearRect(0,0,384,384)
 preview.getContext('2d').clearRect(0,0,preview.width,preview.height)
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
  $('hint').textContent='Raise one hand in the frame.'
  $('meterText').textContent='Follow the glowing dots.'
  $('leave').focus({preventScroll:true})
  detector().catch(()=>{if(id===attempt)dialog(unavailable)})
 }catch{if(id===attempt)dialog(unavailable)}
}
// Try a second framing when the hand is small in the camera feed.
// Keep tracking in the successful framing and map results back to the preview.
const crop=document.createElement('canvas')
crop.width=crop.height=384
let zoom=false,misses=0,seenAt=0,nearAt=0,previousGap=0
function readHand(now){
 const width=video.videoWidth,height=video.videoHeight
 const side=Math.min(width,height)*.8
 const left=(width-side)/2,top=(height-side)/2
 if(zoom)crop.getContext('2d').drawImage(video,left,top,side,side,0,0,384,384)
 let hand=cameraModel.detectForVideo(zoom?crop:video,now).landmarks[0]
 if(!hand){
  zoom=!zoom&&++misses%4===0
  return null
 }
 misses=0
 if(zoom){
  hand=hand.map(p=>({x:(p.x*side+left)/width,y:(p.y*side+top)/height}))
  if(hand.some(p=>Math.abs(p.x-.5)*width>.47*side||Math.abs(p.y-.5)*height>.47*side))zoom=false
 }
 return hand
}
// Measure the tip gap in palm lengths. A close match needs just one
// frame. Exclude a fully closed fist or a thumb tucked under a raised index.
function pinchGap(hand,aspect){
 const dist=(i,j)=>Math.hypot((hand[i].x-hand[j].x)*aspect,hand[i].y-hand[j].y)
 const palm=Math.max(dist(0,9),dist(5,17),dist(0,5)*.87)
 if(palm<.028)return Infinity
 const gap=dist(4,8)/palm
 const thumb=dist(0,4)/palm,index=dist(0,8)/palm
 const tucked=index<.82&&thumb<1.02
 const pointing=thumb<1.1&&index-thumb>.55&&gap>.68
 if(tucked||pointing)return null
 return gap
}
function consume(hand,now){
 if(!hand&&seenAt&&now-seenAt<155)return
 frameHand=hand
 const set=(el,text)=>{if(el.textContent!==text)el.textContent=text}
 if(!hand){
  nearAt=previousGap=seenAt=0
  set($('hint'),'Raise one hand in the frame.')
  set($('meterText'),'Follow the glowing dots.')
  return
 }
 const gap=pinchGap(hand,video.videoWidth/video.videoHeight)
 if(gap===null){
  previousGap=nearAt=0;seenAt=now
  set($('hint'),'Lift your thumb and index finger.')
  set($('meterText'),'Make a little finger heart.')
  return
 }
 // Accept fingertips that are still apart as soon as they move inward.
 // For a wider, stationary pinch, confirm with just one more detection.
 const moving=seenAt&&now-seenAt<260&&Number.isFinite(previousGap)&&previousGap-gap>.1
 if(gap<=.81||(gap<=1.1&&moving)||(gap<=1.02&&nearAt&&now-nearAt<240)){
  celebrate(now)
  return
 }
 nearAt=gap<=1.02?now:0
 previousGap=gap;seenAt=now
 set($('hint'),Number.isFinite(gap)?'Cross the two glowing dots.':'Move a little closer.')
 set($('meterText'),'Make a little finger heart.')
}
function camera(now){
 if(!skyAt||now-skyAt>110){scene.atmosphere(scene.t+(now-started)/1000,0);skyAt=now}
 if(!cameraModel&&$('meterText').textContent!==loading){
  $('meterText').textContent=loading
 }
 if(video.readyState<2)return
 if(cameraModel&&now-lastFrame>=32&&video.currentTime!==previousVideoTime){
  previousVideoTime=video.currentTime
  try{consume(readHand(now),now)}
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
 v.save();v.translate(x+w,y);v.scale(-1,1);v.globalAlpha=frameHand?.83:.51;v.drawImage(video,0,0,w,h);v.restore()
 const mask=v.createLinearGradient(0,y,0,y+h)
 for(const [k,a] of [[0,0],[.1,1],[.9,1],[1,0]])mask.addColorStop(k,'rgba(0,0,0,'+a+')')
 v.globalCompositeOperation='destination-in';v.fillStyle=mask;v.fillRect(0,0,W,H);v.globalCompositeOperation='source-over'
 g.clearRect(0,0,W,H)
 const hand=frameHand,time=now-started
 const size=Math.min(w,h)*.86
 if(!hand){
  targetCorners(g,W/2,y+h/2,size)
  pinchDemo(g,W/2,y+h/2,size,time,true)
  return
 }
 const xy=p=>[x+(1-p.x)*w,y+p.y*h]
 const [a,b]=xy(hand[4]),[c,d]=xy(hand[8])
 const k=Math.min(1.8,Math.max(1,size/245))
 g.save()
 g.shadowColor='#00110d';g.shadowBlur=5
 g.setLineDash([3,5]);g.lineWidth=1.6;g.strokeStyle='#fff3c47f'
 g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()
 g.setLineDash([])
 pinchArrows(g,a,b,c,d,reduce?.5:(time%870)/870,k)
 tipLamp(g,a,b,'#ffb34e',1.3*k)
 tipLamp(g,c,d,'#90f2e2',1.3*k)
 g.restore()
}
function drawExample(canvas,now){
 const ctx=canvas.getContext('2d')
 ctx.clearRect(0,0,canvas.width,canvas.height)
 pinchDemo(ctx,canvas.width/2,canvas.height/2,canvas.height,now,false)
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
  if(!overlay.hidden&&!$('example').hidden)drawExample($('example'),now)
  if(phase==='camera'){
   camera(now)
   if(tracking)drawLesson($('demo'),now-started,frameHand||video.readyState<2)
  }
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
