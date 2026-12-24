'use strict'
// Coordinates are relative to the 164 × 188 hand drawing. The two joint
// curves keep the palm still as the tips swing towards each other.
function pinchDemo(ctx,cx,cy,height,time,dashed){
 const t=reduce?.12:(time/2280)%1
 const ease=v=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,v)))
 const pinch=ease((t-.17)/.32)-ease((t-.7)/.25)
 const tx=26+39*pinch,ty=68-16*pinch
 const ix=105-26*pinch,iy=29+6*pinch
 ctx.save()
 ctx.translate(cx,cy);ctx.scale(height/188,height/188);ctx.translate(-82,-94)
 ctx.lineJoin='round';ctx.lineCap='round'
 ctx.strokeStyle='#ffebbd';ctx.lineWidth=dashed?2.15:2.45
 if(dashed)ctx.setLineDash([4.2,4.6])
 const palm=new Path2D()
 palm.moveTo(57,172)
 palm.bezierCurveTo(57,151,38,151,32,119)
 // Thumb
 palm.bezierCurveTo(29,103,tx-10,ty+19,tx-11,ty+4)
 palm.bezierCurveTo(tx-13,ty-11,tx+5,ty-14,tx+10,ty-2)
 palm.bezierCurveTo(tx+13,ty+11,54+13*pinch,103,62+12*pinch,96)
 // Index
 palm.bezierCurveTo(72+10*pinch,87,ix-16+27*pinch,iy+27,ix-10+12*pinch,iy+7)
 palm.bezierCurveTo(ix-15,iy-8,ix+3,iy-16,ix+10,iy-5)
 palm.bezierCurveTo(ix+20,iy+10,114,51,113,79)
 palm.bezierCurveTo(124,74,132,80,131,93)
 palm.bezierCurveTo(144,91,151,99,147,114)
 palm.bezierCurveTo(143,145,121,147,121,172)
 ctx.fillStyle=dashed?'rgba(24,34,34,.47)':'rgba(240,180,91,.07)'
 ctx.fill(palm);ctx.stroke(palm)
 const folds=new Path2D('M113 79 C111 66 95 65 92 78 L84 102 C80 116 99 121 104 107 L113 79 M131 93 L123 116 C118 129 100 122 104 107 M146 117 L140 126 C135 138 117 129 123 116 M59 104 Q70 109 73 123 M45 125 Q47 133 53 137')
 ctx.stroke(folds)
 ctx.setLineDash([])
 if(pinch<.87){
  // A moving pair of inward chevrons indicates the two fingertips.
  const swing=(t*4)%1
  pinchArrows(ctx,tx,ty,ix,iy,reduce?.6:swing,1)
 }
 tipLamp(ctx,tx,ty,'#ffb34e',1)
 tipLamp(ctx,ix,iy,'#90f2e2',1)
 if(pinch>.78){
  const glow=(pinch-.78)/.22
  const r=12+33*Math.min(1,Math.max(0,(t-.45)*3.2))
  ctx.globalAlpha=glow
  ctx.lineWidth=1.4;ctx.strokeStyle='#ffda82'
  ctx.beginPath();ctx.arc(72,43,r,0,tau);ctx.stroke()
  ctx.translate(72,43)
  ctx.fillStyle='#fff2bc'
  for(let i=0;i<8;i++){
   ctx.rotate(Math.PI/4)
   ctx.beginPath();ctx.moveTo(-2,0);ctx.lineTo(0,i%2?-23:-12);ctx.lineTo(2,0);ctx.fill()
  }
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
