'use strict'
// Follow ordered points in a tree-shaped path. The same coordinates drive the
// visible guide, the mirrored camera and touch input, even after a resize.
const trace=(()=>{
 const root=$('scene'),panel=$('challenge'),canvas=$('lights'),g=canvas.getContext('2d')
 const hint=$('hint'),progress=$('meter'),caption=$('meterText'),manualBtn=$('manual')
 const tau=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 const outline=[[0,0],[-.265,.42],[-.135,.42],[-.42,.84],[-.078,.84],[-.078,1],
                [.078,1],[.078,.84],[.42,.84],[.135,.42],[.265,.42],[0,0]]
 const nodes=[outline[0]]
 for(let i=1;i<outline.length;i++){
  const [x,y]=outline[i-1],[u,v]=outline[i]
  const n=Math.ceil(Math.hypot(u-x,v-y)/.17)
  for(let j=1;j<=n;j++)nodes.push([x+(u-x)*j/n,y+(v-y)*j/n])
 }
 let mode='',at=0,points=[],size,top,cx,w,h,lastHit=0,seen=0,lastPoint,held=null,flash=[],endTime=0,started=0
 let failed=false,bursts=[],lastPaint=0,skyAt=0
 function text(el,value){if(el.textContent!==value)el.textContent=value}
 function frameCamera(){
  if(!video.videoWidth||!size)return
  // Keep the path in the central part of the camera. Leave room below the
  // fingertip so the tracker can still see the palm at the lowest branch.
  const a=Math.max(size*1.64/video.videoWidth,size*2.1/video.videoHeight)
  const vw=a*video.videoWidth,vh=a*video.videoHeight
  videoRect={w:vw,h:vh,x:cx-vw/2,y:top+size*.5-vh*.41}
 }
 function resize(){
  if(!mode)return
  w=scene.w;h=scene.h;cx=w/2
  const d=Math.min(2,devicePixelRatio||1,Math.sqrt(2800000/(w*h)))
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  g.setTransform(d,0,0,d,0,0)
  g.lineJoin='round';g.lineCap='round'
  if(mode!=='draw')return
  const upper=$('lesson').getBoundingClientRect().bottom
  const lower=$('steps').getBoundingClientRect().top
  size=Math.max(60,Math.min(w*.88,(lower-upper)*.79,560))
  top=(upper+lower-size)*.5
  points=nodes.map(([x,y])=>[cx+x*size,top+y*size])
  if(tracking)frameCamera()
  lastPoint=null;flash=[];skyAt=0
 }
 function begin(camera){
  mode='draw';at=0;seen=0;started=lastHit=performance.now();failed=false;held=null
  pressed=null;scene.dragging=false;scene.dest=scene.k=0;scene.sparks.length=0;scene.v=0
  clearTimeout(messageTimer);document.body.classList.remove('fade')
  $('message').textContent='Wishing you and your family peace and joy.'
  toggle.setAttribute('aria-label','Reveal the globe')
  if(!camera)help()
  panel.hidden=false;$('lesson').hidden=$('steps').hidden=false;$('finale').hidden=true
  root.classList.add('tracing')
  $('free').hidden=!camera
  manualBtn.textContent=camera?'Draw by touch':'Start over'
  $('leave').focus({preventScroll:true})
  instructions(started);fit();resize()
  if(camera)cameraFit()
 }
 function manual(){
  if(mode!=='draw')return
  if(!tracking){begin(false);return}
  stop();seen=0;held=null;lastPoint=null
  $('free').hidden=true;manualBtn.textContent='Start over'
  instructions(performance.now());resize()
 }
 function unavailable(){
  if(mode==='draw'&&tracking){failed=true;manual()}
 }
 function close(free=false){
  if(!mode)return
  mode='';held=null;lastPoint=null;flash=[];bursts=[]
  if(tracking&&!free)stop()
  panel.hidden=true;root.classList.remove('tracing','celebrating')
  $('message').textContent='Wishing you and your family peace and joy.'
  if(free){cameraFit();say('Open your palm to reveal the Earth');lastSeen=0}
  else help()
  fit();lastDraw=0;handBtn.focus({preventScroll:true})
 }
 function instructions(now){
  const pct=Math.round(100*Math.max(0,at-1)/(nodes.length-1))
  const lost=tracking&&(!seen||now-seen>600)
  let tip
  if(tracking&&!cameraModel)tip=now-started>5500?'Still loading? Switch to touch below.':'Raise one hand while the camera gets ready.'
  else if(lost)tip=at?'Show your hand again to continue.':'Raise one hand and point your index finger.'
  else if(tracking&&lastPoint&&(lastPoint.x<0||lastPoint.x>w||lastPoint.y<top-55||lastPoint.y>top+size+55))tip='Move your finger toward the gold ring.'
  else if(!at)tip=tracking?'Move your fingertip to the star.':failed?'Camera unavailable. Touch the star to begin.':'Touch the star to begin.'
  else if(at===nodes.length-1)tip='Back to the star to make your wish!'
  else if(now-lastHit>2400)tip=tracking?'Move your fingertip into the gold ring.':'Touch the gold ring to keep going.'
  else tip=tracking?'Follow the gold ring with your fingertip.':'Slide your finger along the golden path.'
  const status=tracking&&!cameraModel?(readyLabel||'Preparing the camera…'):lost&&at?'Progress saved · '+pct+'%':!at?'Follow the golden light':pct+'% lit'
  // Keep a two-line instruction from shifting the target during play.
  text(hint,tip);text(caption,status)
  if(progress.value!==pct)progress.value=pct
 }
 function finger(point,now){
  const r=videoRect
  move(r.x+(1-point.x)*r.w,r.y+point.y*r.h,now)
 }
 function move(x,y,now){
  if(mode!=='draw')return
  const prev=lastPoint,continuous=prev&&now-seen<235
  seen=now;lastPoint={x,y}
  const dx=continuous?x-prev.x:0,dy=continuous?y-prev.y:0
  const length=Math.hypot(dx,dy)
  // Interpolate short sweeps between detections. Never bridge a lost hand.
  let hits=0
  while(at<points.length&&hits<4){
   const [tx,ty]=points[at]
   const dist=Math.hypot(tx-x,ty-y)
   const step=at?Math.hypot(tx-points[at-1][0],ty-points[at-1][1]):size*.21
   const assist=clamp((now-lastHit-1400)/2000,0,1)
   const radius=Math.min(step*.91,clamp(size*(tracking?.092:.071),tracking?23:18,tracking?53:40)*(1+.38*assist))
   let gap=dist
   if(length>0&&length<size*.57){
    const t=clamp(((tx-prev.x)*dx+(ty-prev.y)*dy)/(length*length),0,1)
    gap=Math.min(gap,Math.hypot(tx-prev.x-dx*t,ty-prev.y-dy*t))
   }
   if(gap>radius)break
   flash.push({x:tx,y:ty,t:now})
   at++;hits++;lastHit=now
   if(at===points.length){finish(now);return}
  }
 }
 function pointer(e){
  if(tracking||mode!=='draw'||held!==e.pointerId)return
  move(e.clientX,e.clientY,performance.now())
 }
 canvas.onpointerdown=e=>{
  if(mode!=='draw'||!e.isPrimary)return
  if(tracking)manual()
  held=e.pointerId;canvas.setPointerCapture(held);lastPoint=null;play();pointer(e)
 }
 canvas.onpointermove=pointer
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{held=null;lastPoint=null}
 $('leave').onclick=$('return').onclick=()=>close()
 $('free').onclick=()=>close(true)
 manualBtn.onclick=manual
 $('replay').onclick=()=>{close();dialog()}
 addEventListener('resize',resize)
 document.fonts.ready.then(resize)
 function disc(x,y,r,color){
  g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,tau);g.fill()
 }
 function glow(x,y,r,c=0){
  g.drawImage(scene.flames[c],x-r,y-r,2*r,2*r)
 }
 function star(x,y,r){
  g.beginPath()
  for(let i=0;i<10;i++){
   const a=(i*2-5)*Math.PI/10,l=r*(i%2?.45:1)
   g.lineTo(x+l*Math.cos(a),y+l*Math.sin(a))
  }
  g.closePath();g.fillStyle='#fff0ba';g.fill()
 }
 function route(now){
  const t=now/1000,pulse=reduce?.5:.5+.5*Math.sin(4*t),s=clamp(size/360,.65,1.45)
  const [tx,ty]=points[at],[sx,sy]=points[0]
  // A soft dark stroke protects the outline against a bright camera feed.
  g.beginPath();for(const [x,y] of points)g.lineTo(x,y)
  g.strokeStyle='#021212ad';g.lineWidth=5*s;g.stroke()
  g.strokeStyle='#e9dec499';g.lineWidth=1.6*s;g.setLineDash([3*s,6*s]);g.stroke();g.setLineDash([])
  for(const [x,y] of points)disc(x,y,2.4*s,'#dfd5bdbb')
  if(at){
   g.beginPath()
   for(let i=0;i<at;i++)g.lineTo(...points[i])
   g.strokeStyle='#ffad41';g.lineWidth=4*s;g.shadowBlur=16;g.shadowColor='#ffb74a';g.stroke()
   g.strokeStyle='#fff6d2';g.lineWidth=1.8*s;g.stroke();g.shadowBlur=0
   for(let i=0;i<at;i++){glow(...points[i],18*s);disc(...points[i],3*s,'#ffffea')}
   const [px,py]=points[at-1]
   g.beginPath();g.moveTo(px,py);g.lineTo(tx,ty);g.lineWidth=2*s;g.strokeStyle='#ffc565';g.stroke()
   const u=reduce?.6:(now%950)/950
   glow(px+(tx-px)*u,py+(ty-py)*u,14*s,1)
  }
  g.save();g.globalAlpha=at?.86:1;glow(sx,sy,45*s);star(sx,sy,(at?12:16)*s);g.restore()
  const r=clamp((at?16:22)*s,12,30)
  glow(tx,ty,r*2.1)
  g.strokeStyle='#ffde8a';g.lineWidth=2.5
  g.beginPath();g.arc(tx,ty,r,0,tau);g.stroke()
  g.strokeStyle='rgba(255,203,100,'+(.66-pulse*.47)+')';g.lineWidth=1.5
  g.beginPath();g.arc(tx,ty,r+4+pulse*9,0,tau);g.stroke()
  if(at)disc(tx,ty,4*s,'#fff5ce')
  if(!at){
   g.textAlign='left';g.textBaseline='middle';g.fillStyle='#ffe3aa'
   g.font='italic '+clamp(size*.058,16,24)+'px Christmas,serif'
   g.fillText('Start',sx+r+17,sy)
  }
  if(lastPoint&&now-seen<260){
   const x=clamp(lastPoint.x,14,w-14),y=clamp(lastPoint.y,top-38,top+size+38)
   disc(x,y,9,'#051b21');disc(x,y,6.5,'#a1fff5');glow(x,y,23,2)
   if(now-lastHit>1700&&Math.hypot(x-tx,y-ty)>48){
    g.strokeStyle='#a9fff688';g.setLineDash([2,8]);g.beginPath();g.moveTo(x,y);g.lineTo(tx,ty);g.stroke();g.setLineDash([])
   }
  }
  flash=flash.filter(f=>now-f.t<500)
  if(!reduce)for(const f of flash){
   const k=(now-f.t)/500
   g.globalAlpha=1-k
   for(let j=0;j<8;j++){
    const a=tau*j/8,b=32*s*k
    glow(f.x+Math.cos(a)*b,f.y+Math.sin(a)*b+8*k*k,9*s)
   }
  }
  g.globalAlpha=1
 }
 function finish(now){
  progress.value=100;text(caption,'100% lit')
  mode='wish';endTime=now;held=null;lastPoint=null
  if(tracking)stop()
  root.classList.remove('tracing');root.classList.add('celebrating')
  $('lesson').hidden=$('steps').hidden=true;$('finale').hidden=false
  $('message').textContent='Thank you for making my time at HKU so special.'
  fit();lastDraw=0
  if(!reduce)scene.spark(scene.cx,scene.top,1.15,145)
  const palette=['#ffda86','#91efe1','#ffad99','#fff1bd']
  bursts=[[0,.5,.09,0],[.58,.19,.27,1],[1.06,.82,.37,2],[1.94,.26,.59,0],[2.42,.76,.18,3],
          [3.36,.16,.33,2],[3.42,.84,.42,1],[4.23,.5,.16,0]].map(([delay,x,y,c])=>({
   delay,x,y,c,color:palette[c],stars:Array.from({length:85},(_,i)=>{
    const a=i*2.4,b=(.52+Math.random()*.56)*Math.sqrt(1-Math.random()**2)
    return [b*Math.cos(a),b*Math.sin(a),1.05+Math.random()*.86]
   })
  }))
 }
 function wish(now){
  const age=(now-endTime)/1000
  const scale=Math.min(w,scene.ht*1.3,790)
  g.globalCompositeOperation='lighter'
  if(age<.72&&!reduce){
   g.save()
   g.globalAlpha=(1-age/.72)**2
   g.lineWidth=3;g.strokeStyle='#ffe6ad';g.shadowColor='#ffac43';g.shadowBlur=16
   g.beginPath();for(const p of points)g.lineTo(...p)
   g.stroke()
   for(const p of points)glow(...p,26)
   g.restore()
  }
  for(const b of bursts){
   const t=age-b.delay
   if(t<-.48||t>2)continue
   const x=b.x*w,y=scene.top+scene.ht*(b.y-.09)
   if(reduce){g.globalAlpha=.75;glow(x,y,26,b.c);star(x,y,7);continue}
   if(t<0){
    const v=-t/.48
    glow(x,y+v**1.6*scale*.36,17,0)
    continue
   }
   g.globalAlpha=Math.exp(-t*6);glow(x,y,scale*.32,b.c)
   g.strokeStyle=b.color;g.lineWidth=clamp(scale*.0035,1,2.3)
   for(const [a,d,life] of b.stars){
    if(t>life)continue
    const radius=u=>scale*.265*(1-Math.exp(-2.3*u))
    const trail=Math.max(0,t-.084),r=radius(t),r0=radius(trail)
    const tx=x+a*r,ty=y+d*r+.058*scale*t*t
    g.globalAlpha=Math.min(1,(life-t)*1.55)*(.86+.14*Math.cos(t*24+a*74))
    g.beginPath();g.moveTo(x+a*r0,y+d*r0+.058*scale*trail*trail);g.lineTo(tx,ty);g.stroke()
    glow(tx,ty,6+scale*.007,b.c)
   }
  }
  g.globalCompositeOperation='source-over';g.globalAlpha=1
 }
 function render(now){
  if(now-lastPaint<16)return
  lastPaint=now
  if(mode==='wish'&&now-endTime>6600&&!bursts.length)return
  g.clearRect(0,0,w,h)
  if(mode==='draw'){
   if(!skyAt||(!reduce&&now-skyAt>95)){
    scene.atmosphere(scene.t+(now-started)/1000,0)
    skyAt=now
   }
   instructions(now);route(now)
  }
  else if(now-endTime>6600)bursts=[]
  else wish(now)
 }
 return {get active(){return !!mode},get drawing(){return mode==='draw'},begin,close,render,manual,unavailable,frameCamera,finger}
})()
requestAnimationFrame(frame)
