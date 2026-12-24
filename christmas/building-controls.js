'use strict'
// Loaded after card.js. Reuse its interaction surface, but only take over
// once the model is fully visible and the current visit has been unlocked.
;(()=>{
 const tools=document.createElement('div')
 tools.id='model-tools'
 tools.hidden=true
 tools.setAttribute('role','group')
 tools.setAttribute('aria-label','Building view')
 tools.innerHTML=`
  <button type="button" aria-label="Zoom out" title="Zoom out"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button>
  <button type="button" aria-label="Reset building view" title="Reset building view"><svg viewBox="0 0 24 24"><path d="M4 10a8 8 0 1 1 1 7M4 5v5h5"/></svg></button>
  <button type="button" aria-label="Zoom in" title="Zoom in"><svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg></button>`
 const [minus,home,plus]=tools.children
 root.append(tools)
 const hint=document.createElement('span')
 hint.className='model-hint'
 $('finale').prepend(hint)
 const canExplore=()=>unlocked&&overlay.hidden&&scene.tower&&scene.dest===1&&scene.k===1&&(phase==='party'||phase==='card')
 const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
 const points=new Map()
 let active='',moved=false,span=0,zoom=1,tilt=.066,manual=false
 let layout,top,bottom,limit=2.5
 const angle=t=>.15*Math.sin(t*.265)
 function takeControl(){
  if(!manual)scene.yaw+=angle(scene.t)
  manual=true
  scene.v=0
 }
 function magnify(factor){
  if(!canExplore())return
  takeControl()
  zoom=clamp(zoom*factor,.75,limit)
 }
 function reset(){
  if(!canExplore())return
  takeControl()
  zoom=1;tilt=.066
  scene.yaw=scene.tower.home
 }
 function orbit(dx,dy){
  takeControl()
  scene.yaw+=dx*1.46/scene.rad
  tilt=clamp(tilt+dy*.43/scene.rad,.012,.30)
 }
 minus.onclick=()=>magnify(1/1.23)
 plus.onclick=()=>magnify(1.23)
 home.onclick=reset
 function release(){
  points.clear()
  span=0
 }
 scene.viewer={
  scale:1,tilt:.066,
  step(dt){
   const mode=canExplore()?phase:''
   if(mode!==active){
    active=mode
    layout=null
    tools.hidden=!active
    root.classList.toggle('explore',!!active)
    release()
    if(!active){
     zoom=this.scale=1
     this.tilt=tilt=.066
     manual=false
    }
   }
   if(active&&layout!==scene.bitmap){
    layout=scene.bitmap
    const action=matchMedia('(pointer:coarse)').matches?'Pinch':'Scroll'
    const text='Drag to rotate <i></i> '+action+' to zoom'
    hint.innerHTML=text
    if(active==='card')guide.innerHTML='Tap to return <i></i> '+text
    toggle.setAttribute('aria-label',active==='party'?'Rotate or zoom the HKU Main Building':'Rotate or zoom the HKU Main Building, or tap to return to the tree')
    const upper=document.querySelector('header').getBoundingClientRect().bottom
    const lower=$(active==='party'?'finale':'building').getBoundingClientRect().top
    top=Math.max(upper+8,scene.cy-scene.ht*.645)
    bottom=Math.min(lower-12,scene.cy+scene.ht*.64)
   }
   if(active){
    const ease=reduce?1:1-Math.exp(-dt*17)
    this.scale+=(zoom-this.scale)*ease
    this.tilt+=(tilt-this.tilt)*ease
   }
   return manual?0:angle(scene.t)
  },
  frame(tower,unit){
   if(!active)return
   // Keep the roof and foreground clear of the greeting and signature.
   // Zoom the 3D projection itself so the particles and clock stay sharp.
   const roof=25+this.tilt*15,base=23+this.tilt*31
   limit=clamp((bottom-top)/(unit*(roof+base)),1.35,2.5)
   zoom=Math.min(zoom,limit)
   tower.unit=unit*Math.min(limit,this.scale)
   const low=top+roof*tower.unit,high=bottom-base*tower.unit
   tower.y=low>high?(low+high)/2:clamp(tower.y,low,high)
   minus.disabled=zoom<=.751
   plus.disabled=zoom>=limit-.001
  }
 }
 function distance(){
  const [a,b]=points.values()
  return Math.hypot(a.x-b.x,a.y-b.y)
 }
 // Capture both fingers, even if one is released outside the canvas.
 // A pinch must never also trigger the single-tap return to the tree.
 toggle.addEventListener('pointerdown',e=>{
  if(!canExplore()||e.button!==0)return
  e.stopImmediatePropagation()
  if(!points.size)moved=false
  points.set(e.pointerId,{x:e.clientX,y:e.clientY})
  toggle.setPointerCapture(e.pointerId)
  if(points.size>1){moved=true;span=distance()}
 },true)
 toggle.addEventListener('pointermove',e=>{
  const p=points.get(e.pointerId)
  if(!p)return
  e.stopImmediatePropagation()
  if(!canExplore()){release();return}
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  if(!moved&&Math.hypot(dx,dy)<6)return
  p.x=e.clientX;p.y=e.clientY;moved=true
  if(points.size===1)orbit(dx,dy)
  else{
   const next=distance()
   if(span>10&&next>10)magnify(next/span)
   span=next
  }
 },true)
 function end(e){
  if(!points.delete(e.pointerId))return
  e.stopImmediatePropagation()
  releaseTime=performance.now()
  if(points.size>=2)span=distance()
  if(!points.size&&!moved&&e.type==='pointerup'&&canExplore()&&phase==='card'){
   play();transform(0)
  }
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])toggle.addEventListener(event,end,true)
 toggle.addEventListener('wheel',e=>{
  if(!canExplore())return
  e.preventDefault()
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?scene.h:1)
  magnify(Math.exp(clamp(-delta*.0025,-.5,.5)))
 },{passive:false})
 toggle.addEventListener('keydown',e=>{
  if(!canExplore())return
  switch(e.key){
   case 'ArrowLeft':orbit(-scene.rad*.18,0);break
   case 'ArrowRight':orbit(scene.rad*.18,0);break
   case '+':case '=':magnify(1.23);break
   case '-':magnify(1/1.23);break
   case '0':case 'Home':reset();break
   default:return
  }
  e.preventDefault()
 })
 addEventListener('blur',release)
})()
