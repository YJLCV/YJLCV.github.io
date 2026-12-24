'use strict'
const $=id=>document.getElementById(id)
const scene=new Field($('night')), overlay=$('overlay'), start=$('start'), statusLine=$('status')
const guide=$('guide'),music=$('song'),toggle=$('turn'),video=$('view'),preview=$('handview'),handBtn=$('hands')
let silent=false, pressed=null,releaseTime=-1000,lastDraw=0,stream=null,tracking=false,cameraModel=null,attempt=0
let latestPose='',since=0,lastSeen=0,lastFrame=0,previousVideoTime=-1,palmX=null,messageTimer
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
let atlas, cameraWatch
async function land(){
 if(!atlas)atlas=fetch('land.bin').then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(b=>scene.setLand(b))
 try{await atlas;return true}catch{atlas=null;return false}
}
land()
function fit(){
 const H=window.innerHeight,W=window.innerWidth
 document.documentElement.style.setProperty('--v',H/100+'px')
 scene.resize(W,H,window.devicePixelRatio||1,document.querySelector('header').getBoundingClientRect().bottom,$('guide').getBoundingClientRect().top)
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
function help(){
 const txt=scene.dest?'globe':'tree'
 guide.innerHTML='Tap the '+txt+' <i></i> Drag to rotate'
}
async function transform(to){
 if(trace.active)return
 if(to===scene.dest)return
 if(to&&!scene.map){
  guide.textContent='Gathering stars…'
  if(!await land()){guide.textContent='Couldn’t load the globe. Tap to retry.';return}
 }
 if(trace.active)return
 scene.dest=to
 scene.heading=0;scene.v=0;palmX=null
 scene.spark(scene.cx,scene.cy,.89,120)
 toggle.setAttribute('aria-label',to?'Return to the tree':'Reveal the globe')
 document.body.classList.add('fade')
 clearTimeout(messageTimer)
 messageTimer=setTimeout(()=>{
  $('message').textContent=to?'Thank you for making my time at HKU so special.':'Wishing you and your family peace and joy.'
  document.body.classList.remove('fade')
  fit()
 },540)
 if(!tracking)help()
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
  scene.spin+=d;scene.heading+=d;scene.v=Math.max(-5,Math.min(5,d*25))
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
  delta+=Math.abs(dx);lastTouch=x;scene.spin+=dx/scene.rad;scene.heading+=dx/scene.rad
 },{passive:true})
 toggle.addEventListener('touchend',()=>{if(delta>6)releaseTime=performance.now();scene.dragging=false})
 toggle.addEventListener('touchcancel',()=>{scene.dragging=false})
}
let modelPromise,readyLabel='',lastHint='',aim=null,old=null,lastAimTime=0,lastWave=0,origin=null
const badge=$('signal'),motion=document.createElement('canvas')
motion.width=72;motion.height=60
const mg=motion.getContext('2d',{willReadFrequently:true})
function say(text){
 if(text!==lastHint||text!==guide.textContent)guide.textContent=text
 lastHint=text
}
function controls(active){
 tracking=active
 preview.hidden=!active
 handBtn.classList.toggle('active',active)
 $('scene').classList.toggle('live',active)
 handBtn.querySelector('span').textContent=active?'Stop camera':'Trace a Christmas tree'
 if(!active){help();badge.textContent='';lastResult=null;videoRect=null;preview.width=1;preview.height=1;old=origin=aim=null;mg.clearRect(0,0,72,60)}
 else{
  badge.textContent=readyLabel
  say('Wave left or right to turn the stars')
  cameraFit()
 }
}
let videoRect
function cameraFit(){
 if(!tracking||!video.videoWidth)return
 const W=scene.w,H=scene.h,d=Math.min(window.devicePixelRatio||1,1.65)
 const a=Math.min(W/video.videoWidth,H/video.videoHeight),w=a*video.videoWidth,h=a*video.videoHeight
 preview.width=W*d;preview.height=H*d
 preview.getContext('2d').setTransform(d,0,0,d,0,0)
 videoRect={x:(W-w)/2,y:(H-h)/2,w,h}
 if(trace.drawing)trace.frameCamera()
}
addEventListener('resize',cameraFit)
video.addEventListener('resize',cameraFit)
function stop(){
 attempt++
 clearTimeout(cameraWatch)
 controls(false)
 if(stream)stream.getTracks().forEach(track=>track.stop())
 stream=null;video.pause();video.srcObject=null
 palmX=null;lastSeen=0;latestPose='';previousVideoTime=-1
}
function hide(){
 overlay.hidden=true
 $('scene').removeAttribute('inert')
 handBtn.focus({preventScroll:true})
}
function dismiss(){stop();hide()}
function dialog(){
 overlay.hidden=false;$('scene').setAttribute('inert','')
 statusLine.textContent='';start.disabled=false;start.textContent='Trace with camera'
 $('moves').hidden=false;$('privacy').hidden=false;start.hidden=false
 start.focus({preventScroll:true})
}
function problem(text,retry=true){
 if(trace.active){trace.manual();return}
 stop();dialog()
 $('moves').hidden=true;$('privacy').hidden=true
 statusLine.textContent=text
 start.hidden=!retry;start.textContent='Try again'
}
handBtn.onclick=()=>{
 if(tracking)stop()
 else {
  dialog()
  if(window.isSecureContext&&navigator.mediaDevices?.getUserMedia&&!cameraModel)detector().catch(()=>{})
 }
}
$('back').onclick=dismiss
$('touch').onclick=()=>{dismiss();play();trace.begin(false)}
overlay.onclick=e=>{if(e.target===overlay)dismiss()}
window.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!overlay.hidden)dismiss();else if(trace.active)trace.close();else if(tracking)stop()}})
const noCamera='Camera access is unavailable here. Open this link in Safari or Chrome, or use touch.'
function label(t){readyLabel=t;if(tracking)badge.textContent=t}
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
   minHandDetectionConfidence:.56,minHandPresenceConfidence:.53,minTrackingConfidence:.5})
   label('Gestures ready')
   return cameraModel
  }finally{URL.revokeObjectURL(url)}
 })()
 try{return await modelPromise}
 catch(e){label('Motion mode');throw e}
 finally{modelPromise=null}
}
start.onclick=async()=>{
 if(start.disabled)return
 if(!navigator.mediaDevices?.getUserMedia||!window.isSecureContext){problem(noCamera,false);return}
 start.disabled=true;start.textContent='Starting…';statusLine.textContent='Allow camera access to begin.'
 const id=++attempt
 try{
  const input=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:480},height:{ideal:360},frameRate:{ideal:24}},audio:false})
  if(id!==attempt){input.getTracks().forEach(t=>t.stop());return}
  stream=input;video.srcObject=input;video.muted=true;video.playsInline=true
  cameraWatch=setTimeout(()=>{if(id===attempt&&!tracking)problem(noCamera)},12000)
  await video.play()
  if(id!==attempt)return
  if(input.getVideoTracks()[0].readyState==='ended')throw Error()
  input.getVideoTracks()[0].onended=()=>{if(id===attempt)problem(noCamera)}
  clearTimeout(cameraWatch);hide();controls(true);trace.begin(true)
  detector().catch(()=>{if(id===attempt)trace.unavailable()})
 }catch(e){
  if(id!==attempt)return
  if(e.name==='NotAllowedError')problem('Camera access is off. Allow it in your browser settings, or use touch.')
  else problem(noCamera)
 }
}
function handPose(p,ratio){
 const dist=(a,b)=>Math.hypot((p[a].x-p[b].x)*ratio,p[a].y-p[b].y)
 const scale=Math.max(.001,dist(0,9))
 let open=0,closed=0
 for(let j of [8,12,16,20]){
  const reach=dist(j,0)/scale,mid=dist(j-2,0)/scale
  if(reach>mid*1.13&&dist(j,j-3)>scale*.48)open++
  if(reach<mid*1.04||dist(j,j-3)<scale*.38)closed++
 }
 return open>=3?'open':closed>=3?'fist':''
}
function paintCamera(p,point,now){
 if(!videoRect)return
 const g=preview.getContext('2d'),{x,y,w,h}=videoRect,W=scene.w,H=scene.h
 g.clearRect(0,0,W,H)
 g.save();g.translate(x+w,y);g.scale(-1,1);g.globalAlpha=.49;g.drawImage(video,0,0,w,h);g.restore()
 const mask=g.createLinearGradient(0,y,0,y+h)
 for(const [pos,a] of [[0,0],[.13,.88],[.33,1],[.77,1],[1,0]])mask.addColorStop(pos,'rgba(0,0,0,'+a+')')
 g.globalCompositeOperation='destination-in';g.fillStyle=mask;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'
 if(!p&&!point)return
 g.save();g.lineCap='round';g.lineJoin='round'
 if(p){
  const coords=p.map(v=>[x+(1-v.x)*w,y+v.y*h])
  g.strokeStyle='#ffdc94';g.lineWidth=1.9;g.fillStyle='#fffaec'
  g.shadowColor='#ffb34a';g.shadowBlur=8
  for(const path of [[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]]){
   g.beginPath();for(const i of path)g.lineTo(...coords[i]);g.stroke()
  }
  for(let i=0;i<coords.length;i++){g.beginPath();g.arc(...coords[i],i%4===0?4:2.4,0,Math.PI*2);g.fill()}
  point=[1-p[8].x,p[8].y]
  if(!trace.active&&latestPose&&Number(latestPose==='open')!==scene.dest){
   g.lineWidth=3.5;g.beginPath();g.arc(...coords[9],26,-Math.PI/2,Math.PI*2*Math.min(1,(now-since)/270)-Math.PI/2);g.stroke()
  }
 }
 const tx=x+point[0]*w,ty=y+point[1]*h
 g.drawImage(scene.flames[0],tx-47,ty-47,94,94)
 if(!p){
  g.strokeStyle='#ffdda7';g.lineWidth=1.3
  g.beginPath();g.arc(tx,ty,17,0,2*Math.PI);g.stroke()
 }
 g.restore()
}
function followMovement(now){
 mg.drawImage(video,0,0,72,60)
 const frame=mg.getImageData(0,0,72,60).data
 const prev=old;old=frame
 if(!prev)return null
 let sx=0,sy=0,n=0
 for(let y=4;y<56;y++)for(let x=3;x<69;x++){
  let i=(y*72+x)*4
  if(Math.abs(frame[i+1]-prev[i+1])+Math.abs(frame[i]-prev[i])>65){sx+=x;sy+=y;n++}
 }
 if(n<30||n>1950){if(now-lastAimTime>260)origin=aim=null;return null}
 let q=1-sx/n/72,v=sy/n/60
 if(!aim||now-lastAimTime>260){aim=[q,v];origin=null}
 lastAimTime=now
 const dx=(q-aim[0])*.57
 aim[0]+=dx;aim[1]+=(v-aim[1])*.6
 if(!origin||now-origin.t>830)origin={x:aim[0],t:now}
 scene.spin+=dx*4;scene.heading+=dx*3
 if(Math.abs(dx)>.009)scene.spark(aim[0]*scene.w,aim[1]*scene.h,.2,6)
 if(now-lastWave>1400&&Math.abs(aim[0]-origin.x)>.30){
  transform(aim[0]>origin.x?1:0);origin=null;lastWave=now
 }
 return aim
}
let lastResult=null,detectedAt=0
function sense(timestamp){
 if(!tracking||video.readyState<2||timestamp-lastFrame<41||video.currentTime===previousVideoTime)return
 lastFrame=timestamp;previousVideoTime=video.currentTime
 if(!videoRect)cameraFit()
 if(trace.drawing&&!cameraModel){
  paintCamera(null,null,timestamp)
  return
 }
 if(!cameraModel){
  const pt=followMovement(timestamp)
  say(scene.dest?'Wave left to bring back the tree':'Wave right to reveal the Earth')
  paintCamera(null,pt,timestamp);return
 }
 if(timestamp-detectedAt<(trace.drawing?50:83)){paintCamera(lastResult,null,timestamp);return}
 detectedAt=timestamp
 let p
 try{p=cameraModel.detectForVideo(video,timestamp).landmarks[0]}catch{cameraModel=null;label('Motion mode');if(trace.drawing)trace.unavailable();return}
 lastResult=p
 paintCamera(p,null,timestamp)
 if(trace.drawing){
  if(p)trace.finger(p[8],timestamp)
  return
 }
 if(!p){
  latestPose=''
  if(timestamp-lastSeen>450){palmX=null;say('Raise one hand in front of you');label('Looking for a hand')}
  return
 }
 lastSeen=timestamp
 const pose=handPose(p,video.videoWidth/video.videoHeight)
 if(pose!==latestPose){latestPose=pose;since=timestamp}
 if(pose&&timestamp-since>260)transform(pose==='open'?1:0)
 label(pose==='open'?'Palm detected':pose==='fist'?'Fist detected':'Hand detected')
 const target=1-(p[5].x+p[17].x+p[9].x)/3
 if(palmX==null)palmX=target
 const delta=(target-palmX)*.52
 if(Math.abs(delta)>.004&&!scene.dragging){
  scene.spin+=delta*6.2;scene.heading+=delta*5.4
  const {x,y,w,h}=videoRect
  scene.spark(x+(1-p[8].x)*w,y+p[8].y*h,.3,6)
 }
 palmX+=delta
 say(scene.dest?'Make a fist to bring back the tree':'Open your palm to reveal the Earth')
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  if(trace.active)trace.close()
  if(tracking||!overlay.hidden)dismiss()
  music.pause()
 }
})
window.addEventListener('pagehide',()=>{if(trace.active)trace.close();stop();music.pause()})
function frame(now){

 if(!document.hidden){
  if(tracking)sense(now)
  if(trace.active)trace.render(now)
  if(!trace.drawing&&now-lastDraw>=(reduce&&!pressed&&!tracking&&scene.k===scene.dest?110:tracking?30:19)){
   scene.draw(Math.min(.1,(now-lastDraw)/1000)*(reduce&&!pressed&&!tracking&&scene.k===scene.dest?.18:1))
   lastDraw=now
  }
 }
 requestAnimationFrame(frame)
}
