'use strict'
// Screen coordinates here are measured in tree heights. The star descends,
// strikes the snow, then winds around the branches and settles at the tip.
class Starfall{
 constructor(rand){
  this.dust=Array.from({length:1250},()=>[rand(),rand(),rand(),rand()])
 }
 path(s){
  if(s<1.2){
   const v=1-s/1.2
   return [v*(.52-1.88*(1-v)),.995-v*(.93+.21*(1-v)),1]
  }
  const u=Math.min(1,(s-1.2)/3.24)
  const angle=u*17.9-.57
  const radius=(1-u)**.86*(.413-.413*Math.exp(-u*29))
  const depth=Math.sin(angle)
  return [radius*Math.cos(angle),.995-u*.971+depth*radius*.18,depth]
 }
 // A tapered bundle of fine filaments with loose sparks suspended in its wake.
 comet(f){
  const {g,cx,top,ht,opening:t,sp}=f
  const clamp=x=>Math.min(1,Math.max(0,x))
  const power=clamp((5.46-t)*1.45)
  const end=Math.min(t,4.44)
  const span=t<1.2?.95:Math.min(1.6,.95+(t-1.2)*.8)
  const arc=[]
  for(let i=0;i<=128;i++){
   const [x,y,z]=this.path(end-i*span/128)
   arc.push([cx+x*ht,top+y*ht,z])
  }
  g.save()
  const [x,y,z]=arc[0]
  const fade=clamp((4.6-t)*5)*(.8+.2*z)
  // Break up the strand where it passes behind the growing tree.
  for(let i=0;i<128;i++){
   const [a,b,c]=arc[i],q=i/128
   const visibility=end-q*span>1.31?.12+.73*clamp(.5+c*3.6):.85
   const strength=visibility*(1-q)**1.6*power*clamp((end-q*span+.16)*5)
   if(strength<.01)continue
   f.glow(a,b,(.026+.035*(1-q))*ht,0,strength*.4)
   g.strokeStyle='#ffe2a0'
   for(let j=-2;j<=2;j++){
    const width=j*(.002+.009*q)*ht
    const wave=q*11-3*t+j*.62
    g.globalAlpha=strength*(j===0?1:.42)
    g.lineWidth=(j===0?1.65:.72)*sp
    g.beginPath()
    g.moveTo(a+width*Math.cos(wave),b+width*Math.sin(wave))
    g.lineTo(arc[i+1][0]+width*Math.cos(wave+.086),arc[i+1][1]+width*Math.sin(wave+.086))
    g.stroke()
   }
  }
  for(let i=0;i<this.dust.length;i++){
   const [a,b,c,d]=this.dust[i]
   const q=(a+t*.36)%1
   if(end-q*span<-.1)continue
   const [px,py,depth]=arc[Math.floor(q*128)]
   const cloud=ht*(.006+q*.21)*d**2
   const u=px+(b-.5)*cloud,v=py+(c-.48)*cloud+q*q*ht*.055
   const alpha=power*(1-q)**.83*(.5+.5*Math.sin(9*t+a*90)**2)*(depth<0?.35:1)
   if(i%6===0)f.glow(u,v,(5+13*b)*sp,i%4?0:1,alpha)
   else{
    g.fillStyle=b>.46?'#ffbe5c':'#fff2ce';g.globalAlpha=alpha
    g.fillRect(u,v,(.6+1.6*d)*sp,(.6+1.6*d)*sp)
   }
  }
  f.glow(x,y,ht*.23,0,fade)
  f.glow(x,y,ht*.105,1,fade)
  f.shine(x,y,ht*(.041+.013*Math.sin(t*9)),fade)
  g.restore()
 }
 impact(f){
  const {g,cx,base,ht,sp}=f
  const t=f.opening-1.19
  if(t<=0||t>1.92)return
  const bloom=Math.exp(-t*4)
  f.glow(cx,base,ht*.61,0,bloom)
  g.save();g.translate(cx,base);g.scale(1,.125)
  for(let i=0;i<3;i++){
   const u=t-i*.105
   if(u<=0)continue
   const r=ht*(1-Math.exp(-u*1.98))*(.76-.11*i)
   g.strokeStyle='#ffda92';g.globalAlpha=Math.exp(-u*3)*.9;g.lineWidth=sp*2.6
   g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()
  }
  g.restore()
  for(let i=0;i<590;i++){
   const [a,b,c,d]=this.dust[i]
   const age=t/(.56+1.36*d)
   if(age>1)continue
   const r=(1-Math.exp(-4*age))*(.09+.55*b)*ht
   const x=cx+Math.cos(a*6.283)*r
   const y=base+Math.sin(a*6.283)*r*.11-ht*(.025+.38*c*c)*4*age*(1-age)
   const alpha=(1-age)**1.4
   if(i%4===0)f.glow(x,y,sp*(4+12*c),i%3?0:1,alpha)
   g.fillStyle='#ffdc8b';g.globalAlpha=alpha;g.fillRect(x,y,1.55*sp,1.55*sp)
  }
 }
 crown(f,opacity){
  const {g,cx,ht,top,opening:t,sp}=f
  const age=t-4.32
  if(age<=0)return
  const y=top+ht*.024
  const pulse=f.initialTime&&!f.manualIntro?0:Math.exp(-(((age-.17)*5.8)**2))
  const a=Math.min(1,age*6)*opacity
  const r=ht*(.062+.044*pulse+.003*Math.cos(f.t*2))
  f.glow(cx,y,ht*(.29+pulse*.38),0,a*(.68+.32*pulse))
  if(age<1.8&&(!f.initialTime||f.manualIntro)){
   for(let i=0;i<330;i++){
    const [u,v,w,d]=this.dust[i]
    const t=age/(.57+1.22*d)
    if(t>1)continue
    const rad=ht*(.036+v*v*.37)*(1-Math.exp(-3.8*t))
    const x=cx+rad*Math.sin(u*6.283),py=y+rad*Math.cos(u*6.283)*.67+ht*t*t*.24
    const alpha=a*(1-t)**1.4
    if(i%3===0)f.glow(x,py,(8+14*w)*sp,0,alpha)
    g.fillStyle='#ffe4a4';g.globalAlpha=alpha;g.fillRect(x,py,(1+w)*sp,(2+w)*sp)
   }
  }
  g.save();g.translate(cx,y)
  g.scale(1,.014);f.glow(0,0,ht*(.49+pulse*.5),1,a);g.restore()
  // Alternating bright and shaded facets, with a narrow reflective edge.
  g.save();g.translate(cx,y);g.globalCompositeOperation='source-over'
  g.globalAlpha=a
  for(let i=0;i<8;i++){
   const h=r*(i%2?.56:i%4?.88:1.13)
   for(const sign of [-1,1]){
    g.beginPath();g.moveTo(0,0);g.lineTo(sign*r*.087,-r*.21);g.lineTo(0,-h);g.closePath()
    g.fillStyle=sign===1?'#ffcf65':'#fff8d7';g.fill()
   }
   g.rotate(Math.PI*.25)
  }
  g.restore()
  f.glow(cx,y,ht*.086,1,a)
  f.shine(cx,y,r*.65,a)
 }
 draw(f,opacity){
  if(f.opening<5.46&&(!f.initialTime||f.manualIntro)){this.comet(f);this.impact(f)}
  this.crown(f,opacity)
 }
}
