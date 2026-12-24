'use strict'
// Coordinates are relative to the 164 脳 188 hand drawing. The two joint
// curves keep the palm still as the tips swing towards each other.
function pinchDemo(ctx,cx,cy,height,time,dashed){
 const cycle=time/2540
 const t=reduce?.58:cycle%1
 const mirror=!reduce&&Math.floor(cycle)%2?-1:1
 const ease=v=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,v)))
 const pinch=ease((t-.17)/.32)-ease((t-.7)/.25)
 const tx=124-59*pinch,ty=76-38*pinch
 const ix=43+57*pinch,iy=36+12*pinch
 ctx.save()
 if(!reduce)ctx.globalAlpha*=ease(Math.min(t,1-t)/.065)
 ctx.translate(cx,cy);ctx.scale(mirror*height/188,height/188);ctx.translate(-82,-94)
 ctx.lineJoin='round';ctx.lineCap='round'
 ctx.lineWidth=2.15
 // View from the camera. Paint thumb pad first, then knuckles, and
 // finally the nail side of the index as an opaque foreground layer.
 const thumb=new Path2D()
 thumb.moveTo(64,115)
 thumb.bezierCurveTo(74,88,tx-17,ty+24,tx-14,ty)
 thumb.bezierCurveTo(tx-12,ty-20,tx+13,ty-19,tx+14,ty)
 thumb.quadraticCurveTo(tx+19,ty+28,109,124)
 ctx.fillStyle='#63452c';ctx.strokeStyle='#ffd28a'
 ctx.fill(thumb);ctx.stroke(thumb)
 tipLamp(ctx,tx,ty,'#ffb34e',.92)
 const hand=new Path2D('M50 173 Q48 157 38 144 Q18 118 39 92 L85 89 Q104 71 116 91 Q132 89 134 106 Q148 111 139 130 Q134 141 123 152 L119 173')
 ctx.fillStyle='#192e2d';ctx.strokeStyle='#ffebbd'
 ctx.fill(hand);if(dashed)ctx.setLineDash([4,4]);ctx.stroke(hand)
 ctx.stroke(new Path2D('M116 91 L95 114 M134 106 L116 126 M139 130 L131 138'))
 ctx.setLineDash([])
 const index=new Path2D()
 index.moveTo(32,124)
 index.bezierCurveTo(22,103,ix-11-30*pinch,iy+27,ix-13+4*pinch,iy-6*pinch)
 index.bezierCurveTo(ix-11,iy-18,ix+12,iy-17,ix+14,iy)
 index.bezierCurveTo(ix+16,iy+13,83,91,68,108)
 ctx.save()
 ctx.shadowColor='#041817';ctx.shadowBlur=7;ctx.shadowOffsetY=4
 const tint=ctx.createLinearGradient(56,115,ix,iy)
 tint.addColorStop(0,'#192e2d');tint.addColorStop(1,'#37776f')
 ctx.fillStyle=tint;ctx.fill(index);ctx.restore()
 ctx.strokeStyle='#a0f2de';ctx.lineWidth=2.65;ctx.stroke(index)
 ctx.save();ctx.translate(ix,iy);ctx.rotate(.92*pinch)
 ctx.lineWidth=1.4
 ctx.stroke(new Path2D('M-8 6 Q-9 -9 0 -9 Q9 -9 8 6 Q0 11 -8 6 M-9 22 Q0 26 9 22'))
 ctx.restore()
 tipLamp(ctx,ix,iy,'#90f2e2',.72)
 if(pinch<.7)pinchArrows(ctx,tx,ty,ix,iy,(t*4)%1,1)
 if(pinch>.78){
  const glow=(pinch-.78)/.22
  ctx.globalAlpha=glow
  ctx.translate(82,15);ctx.scale(glow,glow)
  ctx.fillStyle='#ff9982'
  ctx.fill(new Path2D('M0 9 C-25 -6 -9 -15 0 -6 C9 -15 25 -6 0 9'))
 }
 ctx.restore()
}
function tipLamp(ctx,x,y,color,scale){
 ctx.save()
 ctx.translate(x,y);ctx.scale(scale,scale)
 const bloom=ctx.createRadialGradient(0,0,1,0,0,24)
 bloom.addColorStop(0,color);bloom.addColorStop(1,color+'00')
 ctx.fillStyle=bloom;ctx.fillRect(-24,-24,48,48)
 ctx.lineWidth=2;ctx.strokeStyle=color
 ctx.beginPath();ctx.arc(0,0,8,0,tau);ctx.stroke()
 ctx.fillStyle='#fffbea';ctx.beginPath();ctx.arc(0,0,3.1,0,tau);ctx.fill()
 ctx.restore()
}
function pinchArrows(ctx,x1,y1,x2,y2,progress,scale){
 const span=Math.hypot(x2-x1,y2-y1)/scale
 if(span<36)return
 ctx.save()
 ctx.translate((x1+x2)/2,(y1+y2)/2)
 ctx.rotate(Math.atan2(y2-y1,x2-x1));ctx.scale(scale,scale)
 ctx.lineWidth=2.9;ctx.strokeStyle='#fff9e7';ctx.lineCap='round';ctx.lineJoin='round'
 for(let i=0;i<2;i++){
  const end=-4-(1-progress)*Math.max(0,span/2-26)
  ctx.beginPath();ctx.moveTo(end-6,-5);ctx.lineTo(end,0);ctx.lineTo(end-6,5);ctx.stroke()
  ctx.rotate(Math.PI)
 }
 ctx.restore()
}
function targetCorners(ctx,cx,cy,size){
 ctx.save();ctx.translate(cx,cy)
 ctx.lineWidth=2.1;ctx.strokeStyle='#ffdb93';ctx.lineCap='round'
 const r=size/2
 for(let i=0;i<4;i++){
  ctx.beginPath();ctx.moveTo(-r,-r+.115*size);ctx.lineTo(-r,-r+14)
  ctx.quadraticCurveTo(-r,-r,-r+14,-r);ctx.lineTo(-r+.115*size,-r);ctx.stroke()
  ctx.rotate(Math.PI/2)
 }
 ctx.restore()
}

// Once the fingers are tracked, move the example above the live markers.
function drawLesson(canvas,time,trackingHand){
 if(trackingHand)return drawExample(canvas,time)
 const ctx=canvas.getContext('2d')
 ctx.clearRect(0,0,canvas.width,canvas.height)
 ctx.save()
 ctx.translate(164,212)
 ctx.strokeStyle='#ffd388';ctx.lineCap='round'
 const pulse=reduce?0:Math.sin(time*.003)
 for(let i=0;i<32;i++){
  ctx.rotate(tau/32)
  ctx.lineWidth=i%2?2.6:4
  const r=(i%2?74:118)+(i%3)*7+6*pulse
  ctx.globalAlpha=i%2?.55:.88
  ctx.beginPath();ctx.moveTo(0,r*.54);ctx.lineTo(0,r*.86);ctx.stroke()
  ctx.beginPath();ctx.arc(0,r,3,0,tau);ctx.fillStyle='#fff0be';ctx.fill()
 }
 ctx.globalAlpha=1
 for(let i=0;i<8;i++){
  ctx.rotate(Math.PI/4)
  ctx.beginPath();ctx.moveTo(-6,0);ctx.lineTo(0,i%2?44:20);ctx.lineTo(6,0);ctx.fill()
 }
 ctx.restore()
}
