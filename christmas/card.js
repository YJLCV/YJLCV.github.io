'use strict'
const $=id=>document.getElementById(id)
const scene=new Field($('night')), overlay=$('overlay'), start=$('start'), statusLine=$('status')
const guide=$('guide'),music=$('song'),toggle=$('turn'),video=$('view'),preview=$('handview'),handBtn=$('hands')
let silent=false, pressed=null,releaseTime=-1000,lastDraw=0,stream=null,tracking=false,cameraModel=null,attempt=0
let cameraWatch,modelPromise,loading='',phase='card',frameHands=[],lastGood=0,held=0
let lastFrame=0,previousVideoTime=-1,started=0,bursts=[],skyAt=0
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
 skyAt=0;scene.sparks.length=0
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
function transform(to){
 if(phase!=='card')return
 scene.dest=to;scene.v=0
 if(to)scene.yaw=.76
 scene.spark(scene.cx,scene.cy,.89,120)
 toggle.setAttribute('aria-label',to?'Return to the tree':'Reveal the Jockey Club Tower')
 guide.innerHTML=to?'Tap the tower <i></i> Drag to rotate':'Tap the tree <i></i> Drag to rotate'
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
   baseOptions:{modelAssetBuffer,delegate:'CPU'},runningMode:'VIDEO',numHands:2,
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
 stop();hide();show('card');bursts=[];scene.party=0
 transform(scene.dest);handBtn.focus({preventScroll:true})
}
function dialog(msg=''){
 stop();show('card')
 root.setAttribute('inert','');overlay.hidden=false;start.disabled=false
 statusLine.textContent=msg;start.textContent=msg?'Try again':'Use camera'
 $('moves').hidden=$('example').hidden=!!msg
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
  $('leave').focus({preventScroll:true})
  detector().catch(()=>{if(id===attempt)dialog(unavailable)})
 }catch{if(id===attempt)dialog(unavailable)}
}
// Evaluate the two pairs of tips in units of palm length. No handedness
// labels are needed, so mirroring and swapped detector order are harmless.
function heartPose(hands,aspect){
 if(!hands.length)return 'Raise both hands.'
 if(hands.length<2)return 'Bring your other hand into view.'
 const [a,b]=hands
 const dist=(u,v)=>Math.hypot((u.x-v.x)*aspect,u.y-v.y)
 const palm=h=>Math.max(dist(h[0],h[9]),dist(h[5],h[17]))
 const scale=(palm(a)+palm(b))*.5
 const gap=i=>dist(a[i],b[i])/scale
 if(scale<.055||Math.min(palm(a),palm(b))<.53*scale)return 'Keep both hands side by side.'
 if(gap(8)>.75)return 'Bring your index fingertips together.'
 if(gap(4)>.82)return 'Now touch your thumbs below.'
 const height=(a[4].y+b[4].y-a[8].y-b[8].y)/2/scale
 const across=(a[4].x+b[4].x-a[8].x-b[8].x)*aspect/2/scale
 if(height<.4||Math.abs(across)>height*.98)return 'Keep your thumbs below your fingertips.'
 if(gap(0)<1.25||Math.max(gap(5),gap(6),gap(7))<1.02||gap(9)<1.22)
  return 'Curve your fingers into a heart.'
 if(Math.min(...hands.map(h=>dist(h[4],h[8])/scale))<.34)return 'Leave a little space inside the heart.'
 return ''
}
// Joined hands often become one detection. When one hand is already
// curved, cover its side of the frame and look for the other hand again.
const splitView=document.createElement('canvas')
let lastSplit=-1000,splitIndex=0
function readHands(source,now){
 const raw=cameraModel.detectForVideo(source,now).landmarks
 const w=source.videoWidth||source.width,h=source.videoHeight||source.height,ratio=w/h
 if(!raw.length||!heartPose(raw,ratio)||now-lastSplit<95)return raw
 const dist=(a,b)=>Math.hypot((a.x-b.x)*ratio,a.y-b.y)
 const half=raw.find(p=>{
  const size=dist(p[0],p[9])
  const dy=(p[4].y-p[8].y)/size
  const dx=Math.abs(p[8].x-p[4].x)*ratio/size
  const reach=Math.abs(p[0].x-(p[4].x+p[8].x)/2)*ratio/size
  return size>.05&&dy>.37&&dy<2.15&&dx<.85&&reach>.78
 })
 if(!half)return raw
 lastSplit=now
 if(splitView.width!==w||splitView.height!==h){splitView.width=w;splitView.height=h}
 const ctx=splitView.getContext('2d')
 const mid=(half[8].x+half[4].x)*.5*w,edge=mid+(half[0].x*w>mid?1:-1)*w*[.012,.025,.004,.038][splitIndex++%4]
 ctx.drawImage(source,0,0,w,h)
 ctx.fillStyle='#88939e'
 if(half[0].x*w>mid)ctx.fillRect(edge,0,w,h)
 else ctx.fillRect(0,0,edge,h)
 const others=cameraModel.detectForVideo(splitView,now+1).landmarks
 ctx.clearRect(0,0,w,h)
 for(const b of others){
  if((b[0].x*w-mid)*(half[0].x*w-mid)>=0)continue
  if(!heartPose([half,b],ratio))return [half,b]
 }
 return raw
}
function consume(hands,now){
 frameHands=hands
 const hint=heartPose(hands,video.videoWidth/video.videoHeight)
 if(!hint){
  if(lastGood&&now-lastGood<370)held+=Math.min(220,now-lastGood)
  else held=0
  lastGood=now
 }else if(now-lastGood>290)held=lastGood=0
 $('hint').textContent=lastGood?'Hold your heart still…':hint
 $('meterText').textContent=lastGood?'Make a wish…':hands.length===2?'Join your fingertips and thumbs.':'Keep both hands in the frame.'
 if(held>=620)celebrate(now)
}
function camera(now){
 if(!skyAt||now-skyAt>110){scene.atmosphere(scene.t+(now-started)/1000,0);skyAt=now}
 if(!cameraModel){
  $('hint').textContent=now-started>5200?'Still loading? Tap for fireworks below.':'Raise both hands while the camera gets ready.'
  $('meterText').textContent=loading
 }
 if(video.readyState<2)return
 if(cameraModel&&now-lastFrame>=56&&video.currentTime!==previousVideoTime){
  previousVideoTime=video.currentTime;lastFrame=now
  try{consume(readHands(video,now),now)}
  catch{cameraModel=null;dialog(unavailable);return}
  if(!tracking)return
 }
 const W=scene.w,H=scene.h,v=preview.getContext('2d')
 const scale=Math.min(W/video.videoWidth,.66*H/video.videoHeight)
 const w=scale*video.videoWidth,h=scale*video.videoHeight,x=(W-w)/2,y=(H-h)/2
 v.clearRect(0,0,W,H)
 v.save();v.translate(x+w,y);v.scale(-1,1);v.globalAlpha=.62;v.drawImage(video,0,0,w,h);v.restore()
 const mask=v.createLinearGradient(0,y,0,y+h)
 for(const [k,a] of [[0,0],[.12,1],[.88,1],[1,0]])mask.addColorStop(k,'rgba(0,0,0,'+a+')')
 v.globalCompositeOperation='destination-in';v.fillStyle=mask;v.fillRect(0,0,W,H);v.globalCompositeOperation='source-over'
 g.clearRect(0,0,W,H)
 const xy=p=>[x+(1-p.x)*w,y+p.y*h]
 for(const hand of frameHands){
  for(const i of [4,8]){
   const [a,b]=xy(hand[i])
   g.drawImage(scene.flames[i===8?1:0],a-35,b-35,70,70)
   g.strokeStyle=i===8?'#ffefd1':'#ffb269';g.lineWidth=1.6;g.beginPath();g.arc(a,b,9,0,tau);g.stroke()
  }
 }
 if(lastGood&&frameHands.length===2){
  const pts=frameHands.flatMap(p=>[xy(p[4]),xy(p[8])])
  const av=i=>pts.reduce((a,v)=>a+v[i],0)/4
  const r=Math.min(w,h)*.23
  g.strokeStyle='#ffe5a3';g.lineWidth=3;g.beginPath()
  g.arc(av(0),av(1),r,-tau/4,tau*(held/620-.25));g.stroke()
  g.drawImage(scene.flames[0],av(0)-r,av(1)-r,r*2,r*2)
 }else if(!frameHands.length){
  const s=Math.min(w,h)*.23
  g.strokeStyle='#fff0c49c';g.lineWidth=1.4;g.save();g.setLineDash([4,6]);g.beginPath()
  for(let i=0;i<=100;i++){const [a,b]=heartPoint(i*tau/100);g.lineTo(W/2+s*a,H/2+s*b)}
  g.stroke();g.restore()
 }
}
function heartPoint(t){
 return [Math.sin(t)**3,(-13*Math.cos(t)+5*Math.cos(2*t)+2*Math.cos(3*t)+Math.cos(4*t))/16]
}
function celebrate(now){
 stop();hide();show('party');started=now
 scene.dest=1;scene.yaw=.76;scene.v=0;scene.dragging=false
 $('replay').focus({preventScroll:true})
 const timing=[[.56,0,.27,4],[1.24,-.3,.16,0],[1.78,.31,.24,1],[2.16,-.14,.31,3],
 [2.84,.21,.098,2],[3.42,-.33,.25,1],[3.85,.34,.3,0],[4.25,0,.16,3],
 [5.15,-.29,.25,2],[5.18,.29,.25,2],[5.95,0,.21,4],[6.55,-.35,.38,0],[6.61,.35,.38,0]]
 bursts=timing.map(([delay,x,y,c])=>{
  const n=c===4?164:96
  const stars=Array.from({length:n},(_,i)=>{
   const a=tau*i/n,r=Math.sqrt(1-Math.random()**2)*(.74+.3*Math.random())
   const [u,v]=c===4?heartPoint(a):[r*Math.sin(a),r*Math.cos(a)]
   return [u,v,1.4+Math.random()*.75,Math.random()*6]
  })
  return {delay,x,y,c,stars}
 })
}
function fireworks(now){
 const t=(now-started)/1000,W=scene.w,H=scene.h
 const top=document.querySelector('header').getBoundingClientRect().bottom
 const size=Math.min(W*.98,scene.ht*1.15)
 const gap=scene.cy+scene.ht*.108-top
 g.clearRect(0,0,W,H)
 g.save();g.globalCompositeOperation='lighter'
 g.lineCap='round';g.lineWidth=Math.min(2.5,Math.max(1.27,size/300))
 for(const b of bursts){
  const dt=t-b.delay
  if(dt<-.55||dt>2.2)continue
  const x=W*.5+size*b.x,y=top+gap*(.16+b.y*1.45)
  const color=[0,2,3,1,3][b.c],r=Math.min(size*.26,gap*.43)
  if(reduce){g.globalAlpha=.73;g.drawImage(scene.flames[color],x-18,y-18,36,36);continue}
  if(dt<0){
   const rise=-dt/.55
   for(let j=0;j<11;j++){
    g.globalAlpha=1-j/11
    const a=rise+.008*j
    g.drawImage(scene.flames[color],x-b.x*a*size*.35-11,y+gap*.8*a**1.7-11,22,22)
   }
   continue
  }
  g.globalAlpha=Math.exp(-dt*6)
  g.drawImage(scene.flames[color],x-r,y-r,r*2,r*2)
  g.strokeStyle=['#ffd491','#85e5ee','#ff9c81','#fff1b3','#ffad88'][b.c]
  const heart=b.c===4
  const dist=u=>r*(1-Math.exp(-u*3))*(heart?1.09:1)
  const trail=Math.max(0,dt-(heart?.045:.088)),r1=dist(dt),r0=dist(trail)
  for(const [a,d,life,p] of b.stars){
   if(dt>=life)continue
   const gravity=(heart?.058:.24)*r
   const X=x+a*r1,Y=y+d*r1+gravity*dt*dt
   g.globalAlpha=Math.min(1,(life-dt)*1.7)*(.81+.19*Math.sin(dt*18+p))
   g.beginPath();g.moveTo(x+a*r0,y+d*r0+gravity*trail*trail);g.lineTo(X,Y);g.stroke()
   const q=(heart?8:5)+size*.006
   g.drawImage(scene.flames[color],X-q,Y-q,2*q,2*q)
  }
 }
 g.restore()
}
function frame(now){
 if(!document.hidden&&now-lastDraw>=(phase==='camera'?30:reduce&&!pressed&&scene.k===scene.dest?90:21)){
  if(phase==='camera')camera(now)
  else{
   if(phase==='party')scene.party=Math.min(1,(now-started)/840)
   scene.draw(Math.min(.1,(now-lastDraw)/1000)*(reduce&&!pressed&&scene.k===scene.dest?.13:1))
   if(phase==='party')fireworks(now)
  }
  lastDraw=now
 }
 requestAnimationFrame(frame)
}
function suspend(){if(phase==='camera'||!overlay.hidden)closeCard();music.pause()}
addEventListener('pagehide',suspend)
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
requestAnimationFrame(frame)
