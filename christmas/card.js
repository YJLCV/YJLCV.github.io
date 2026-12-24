'use strict'
const $=id=>document.getElementById(id)
const scene=new Field($('night')), overlay=$('overlay'), start=$('start'), statusLine=$('status')
const guide=$('guide'),music=$('song'),toggle=$('turn'),video=$('view'),preview=$('handview'),handBtn=$('hands')
let silent=false, pressed=null,releaseTime=-1000,lastDraw=0,stream=null,tracking=false,cameraModel=null,closeHand=null,attempt=0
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
// Access lasts only for the current visit, including any number of replays.
let unlocked=false,buildingPromise,requested=false,revealAt=0

function updateAccess(){
 root.classList.toggle('unlocked',unlocked)
 $('watch').hidden=!unlocked
 if(unlocked&&!scene.dest){
  toggle.setAttribute('aria-label','Reveal the HKU Main Building')
  guide.innerHTML='Tap to switch <i></i> Drag to rotate'
 }
}
updateAccess()
function unlock(){
 unlocked=true
 updateAccess()
}
function loadBuilding(){
 if(!buildingPromise)buildingPromise=fetch('hku.bin?v=finger12').then(r=>{
  if(!r.ok)throw Error('Model unavailable')
  return r.arrayBuffer()
 }).then(raw=>{
  const tower=new Tower(raw)
  tower.bind(scene)
  if(phase==='reveal'&&unlocked){
   $('waiting').hidden=true
   scene.dest=1
  }else if(requested&&phase==='card')transform(1)
  return tower
 }).catch(err=>{buildingPromise=null;throw err})
 return buildingPromise
}
function prepare(){
 loadBuilding().catch(()=>{
  if(phase==='reveal'){closeCard();guide.textContent='Tap to try again'}
  else if(requested){requested=false;guide.textContent='Tap to reload the building'}
 })
}
function playIntro(){
 if(phase!=='card'||!overlay.hidden||scene.dest||scene.k)return
 scene.opening=scene.v=0;scene.spin=.22;scene.sparks.length=0
 scene.manualIntro=true
}
$('intro').onclick=playIntro
function transform(to,spark=true){
 if(phase!=='card'||!overlay.hidden)return
 if(!unlocked){
  if(spark)scene.spark(scene.cx,scene.cy,.52,36)
  return
 }
 if(!to)clearSky()
 $('watch').textContent=to?'Full show':'Fireworks'
 requested=!!to
 if(to&&!scene.tower){guide.textContent='Gathering stars…';prepare();return}
 if(to){scene.manualIntro=false;scene.opening=Field.duration}
 scene.dest=to;scene.v=0
 $('building').hidden=!to
 $('intro').hidden=!!to
 if(to)scene.yaw=scene.tower.home
 if(spark)scene.spark(scene.cx,scene.cy,.89,120)
 toggle.setAttribute('aria-label',to?'Return to the tree':'Reveal the HKU Main Building')
 guide.innerHTML=to?'Tap to return <i></i> Drag to rotate':'Tap to switch <i></i> Drag to rotate'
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
  const {HandLandmarker,FilesetResolver,ImageEmbedder}=await import('./vision/vision.js')
  const files=await FilesetResolver.forVisionTasks(new URL('vision',document.baseURI).href)
  const [wasm,modelAssetBuffer]=await Promise.all([getData(files.wasmBinaryPath+'.bin'),getData('vision/hand.task.bin')])
  label('Starting gestures…')
  const url=URL.createObjectURL(new Blob([wasm],{type:'application/wasm'}))
  files.wasmBinaryPath=url
  try{
   cameraModel=await HandLandmarker.createFromOptions(files,{
   baseOptions:{modelAssetBuffer,delegate:'CPU'},runningMode:'VIDEO',numHands:1,
   minHandDetectionConfidence:.55,minHandPresenceConfidence:.6,minTrackingConfidence:.5})
   // The regular hand tracker still works on devices without enough
   // memory for a second inference graph. No second download is needed.
   if(!closeHand)try{closeHand=await CloseHand.create(ImageEmbedder,files,modelAssetBuffer)}
   catch(error){console.warn('Close-up hand tracking unavailable',error)}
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
 zoom=false;misses=seenAt=crossedAt=matches=0
 closeHand?.clear()
 crop.getContext('2d').clearRect(0,0,384,384)
 preview.getContext('2d').clearRect(0,0,preview.width,preview.height)
}
function show(mode){
 if(mode==='camera'||mode==='reveal')clearSky()
 phase=mode;panel.hidden=mode==='card'
 root.classList.toggle('revealing',mode==='reveal')
 $('waiting').hidden=mode!=='reveal'||!!scene.tower
 root.classList.toggle('camera',mode==='camera');root.classList.toggle('celebrating',mode==='party')
 $('lesson').hidden=$('steps').hidden=mode!=='camera'
 $('finale').hidden=mode!=='party'
 fit()
}
function hide(){
 overlay.hidden=true;root.removeAttribute('inert')
}
function closeCard(){
 const leaving=phase==='party'||phase==='reveal'
 stop();hide();show('card');scene.party=0;revealAt=0
 transform(leaving?0:scene.dest,false);handBtn.focus({preventScroll:true})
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
$('watch').onclick=$('replay').onclick=()=>{
 if(!unlocked||!overlay.hidden||!['card','party'].includes(phase))return
 play()
 if(phase==='party'&&showSky){showSky.encore((performance.now()-started)/1000);return}
 celebrate(performance.now())
}
addEventListener('keydown',e=>{if(e.key==='Escape'&&(!overlay.hidden||phase!=='card'))closeCard()})
const unavailable='Camera unavailable. Allow camera access in your browser and try again.'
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
  prepare()
  $('hint').textContent='Raise either hand.'
  $('meterText').textContent='Index finger in front, thumb behind.'
  $('leave').focus({preventScroll:true})
  detector().catch(()=>{if(id===attempt)dialog(unavailable)})
 }catch{if(id===attempt)dialog(unavailable)}
}
// Try a second framing when the hand is small in the camera feed.
// Keep tracking in the successful framing and map results back to the preview.
const crop=document.createElement('canvas')
crop.width=crop.height=384
let zoom=false,misses=0,seenAt=0,crossedAt=0,matches=0
function readHand(now){
 const width=video.videoWidth,height=video.videoHeight
 const side=Math.min(width,height)*.8
 const left=(width-side)/2,top=(height-side)/2
 if(zoom)crop.getContext('2d').drawImage(video,left,top,side,side,0,0,384,384)
 const source=zoom?crop:video
 let hand=cameraModel.detectForVideo(source,now).landmarks[0]
 // A failed tracked region resets MediaPipe's palm detector. While holding
 // a heart, allow one fresh detection on the SAME frame. Count it once.
 if(!hand&&crossedAt&&now-seenAt<=250)
  hand=cameraModel.detectForVideo(source,now+1).landmarks[0]
 if(!hand){
  zoom=!zoom&&++misses%4===0
  if(closeHand){
   try{return closeHand.detect(video)}
   catch(error){
    closeHand.clear();closeHand=null
    console.warn('Close-up hand tracking unavailable',error)
   }
  }
  return null
 }
 misses=0
 if(zoom){
  hand=hand.map(p=>({x:(p.x*side+left)/width,y:(p.y*side+top)/height,z:p.z*side/width}))
  if(hand.some(p=>Math.abs(p.x-.5)*width>.47*side||Math.abs(p.y-.5)*height>.47*side))zoom=false
 }
 return hand
}
// Compare the ordering of the two fingertips with the ordering at their
// bases. The transverse axis follows the fingers, so rotation, left/right
// hands and a mirrored preview all use the same test.
function fingerHeart(hand,aspect){
 const dx=(i,j)=>(hand[i].x-hand[j].x)*aspect,dy=(i,j)=>hand[i].y-hand[j].y
 const distance=(i,j)=>Math.hypot(dx(i,j),dy(i,j))
 const palm=Math.max(distance(0,9),distance(5,17),distance(0,5)*.87)
 if(palm<.065)return 'Move a little closer.'
 if([4,8].some(i=>hand[i].x<0||hand[i].x>1||hand[i].y<0||hand[i].y>1))
  return 'Keep both fingertips in view.'
 const d=(i,j)=>distance(i,j)/palm
 const axisX=dx(4,2)+dx(8,6),axisY=dy(4,2)+dy(8,6)
 const length=Math.hypot(axisX,axisY)
 if(d(5,17)<.23||d(0,9)<.32)return 'Turn your hand toward the camera.'
 if(length<.63*palm||d(0,8)<.97||d(0,4)<.92||d(5,8)<.48||d(2,4)<.3)
  return 'Lift your thumb and index finger.'
 if(d(4,8)>.72)return 'Bring the two glowing dots closer.'
 const across=(i,j)=>(dx(i,j)*axisY-dy(i,j)*axisX)/(length*palm)
 const base=.65*across(2,6)+.35*across(2,5)
 const sign=Math.sign(base),overlap=-sign*across(4,8)
 // Touching tips have no overlap. A heart requires both a change of
 // sides and two differently angled fingertips, not just a small gap.
 const crossed=Math.abs(base)>.032&&overlap>.02&&overlap+sign*across(3,7)>.052
 // In a close, foreshortened view the bases can project onto each other.
 // Measure the crossover along the knuckles and confirm the index finger
 // is closer to the camera. A simple pinch has no sideways separation.
 const towardPinky=(dx(8,4)*dx(17,5)+dy(8,4)*dy(17,5))/(distance(17,5)*palm)
 const depth=(hand[4].z-hand[8].z)*aspect/palm
 const front=depth>.035&&towardPinky>.09&&d(3,6)<.45&&d(4,8)>d(3,6)*.66&&d(5,8)>.73
 if(!crossed&&!front)
  return 'Cross the tips like the example.'
 if([12,16,20].filter(i=>d(i,0)>d(i-2,0)+.22).length>=2)
  return 'Relax your other fingers.'
 return ''
}
const confirmMs=210
const minMatches=4
function consume(hand,now){
 // Only verified hand landmarks can advance the timer.
 // Any missing frame ends the hold, including misses during a zoom change.
 if(hand?.length!==21||!hand.every(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)))hand=null
 const aspect=video.videoWidth/video.videoHeight
 const hint=hand?fingerHeart(hand,aspect):now-started<3600?'Raise either hand.':'Keep both fingertips in view.'
 if(hand&&frameHand&&crossedAt){
  // Don't combine separate glimpses from different hands or positions.
  const jumped=[4,8].some(i=>Math.hypot((hand[i].x-frameHand[i].x)*aspect,hand[i].y-frameHand[i].y)>.14)
  if(jumped)crossedAt=matches=0
 }
 frameHand=hand
 const set=(el,text)=>{if(el.textContent!==text)el.textContent=text}
 if(hint){
  crossedAt=matches=0
 }else{
  if(!crossedAt||now-seenAt>250){crossedAt=now;matches=0}
  matches++
  if(matches>=minMatches&&now-crossedAt>=confirmMs&&phase==='camera'&&tracking&&stream?.active){
   unlock();celebrate(now);return
  }
 }
 seenAt=hand?now:0
 set($('hint'),hint||'Hold your finger heart…')
 set($('meterText'),!hand?'Index finger in front, thumb behind.':hint?'Index finger in front, thumb behind.':'Make a wish…')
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
 if(crossedAt){
  const radius=Math.hypot(a-c,b-d)/2+19*k
  g.strokeStyle='#ffe4a6';g.lineWidth=2.6*k;g.beginPath()
  g.arc((a+c)/2,(b+d)/2,radius,-tau/4,tau*(Math.min(1,(seenAt-crossedAt)/confirmMs,matches/minMatches)-.25))
  g.stroke()
 }else pinchArrows(g,a,b,c,d,reduce?.5:(time%870)/870,k)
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
 if(!unlocked)return
 stop();hide();pressed=null;scene.dragging=false;scene.v=0
 scene.opening=Field.duration;scene.manualIntro=false;scene.yaw=scene.tower?.home??0
 requested=false;revealAt=0;showSky=null
 show('reveal')
 $('leave').focus({preventScroll:true})
 if(!scene.tower)prepare()
 else scene.dest=1
}
function clearSky(){
 showSky=null;g.clearRect(0,0,scene.w,scene.h)
}
function startShow(now){
 started=now
 showSky=new FireworkShow()
 showSky.layout()
}
function fireworks(now){
 if(!unlocked||!scene.tower||scene.k!==1)return
 show('party');startShow(now)
 $('replay').focus({preventScroll:true})
}
function frame(now){
 const quiet=reduce&&!scene.manualIntro&&!pressed&&scene.k===scene.dest
 if(!document.hidden&&now-lastDraw>=(phase==='camera'?30:quiet?90:21)){
  if(!overlay.hidden&&!$('example').hidden)drawExample($('example'),now)
  if(phase==='camera'){
   camera(now)
   if(tracking)drawLesson($('demo'),now-started,frameHand||video.readyState<2)
  }
  else{
   if(phase==='party')scene.party=Math.min(1,(now-started)/840)
   const dt=Math.min(.1,(now-lastDraw)/1000)
   scene.draw(quiet?dt*.13:dt,dt)
   // Let the original building stand on its own before the first launch.
   if(phase==='reveal'&&scene.tower&&scene.k===1){
    if(!revealAt)revealAt=now
    if(now-revealAt>=320)fireworks(now)
   }
   if(unlocked&&scene.dest===1&&scene.k===1&&(phase==='party'||phase==='card')){
    if(!showSky)startShow(now)
    showSky.draw((now-started)/1000)
   }
  }
  lastDraw=now
 }
 requestAnimationFrame(frame)
}
function suspend(){if(phase==='camera'||!overlay.hidden)closeCard();music.pause()}
// A back/forward-cache restoration keeps the old JS heap alive. Seal
// the card before it is frozen, so even the restored canvas shows no finale.
addEventListener('pagehide',()=>{
 suspend();stop();hide();show('card')
 unlocked=requested=false;pressed=showSky=null;scene.dragging=false
 scene.k=scene.dest=scene.party=scene.v=revealAt=0
 scene.manualIntro=false;scene.opening=scene.initialTime
 scene.t=0;scene.spin=.22;scene.sparks.length=0
 $('building').hidden=true;$('intro').hidden=false
 toggle.setAttribute('aria-label','Scatter stardust on the tree')
 guide.innerHTML='Tap for stardust <i></i> Drag to rotate'
 updateAccess();fit();scene.draw(0)
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
requestAnimationFrame(frame)
