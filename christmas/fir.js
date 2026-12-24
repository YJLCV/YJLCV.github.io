'use strict'
// Particles share a helical surface. The width and twist of its cross
// section change along the strand, like a ribbon turning in the light.
class Fir{
 constructor(field,rand){
  const p=field.p,N=field.N,turn=Math.PI*2
  this.flight=new Float32Array(N*5)
  this.lights=[]
  // Translucent layers of light fan out from the central axis. Each layer
  // has a phase offset and a fluted edge, so the silhouette moves in depth.
  this.silk=[]
  for(let level=0;level<8;level++){
   const tier=[]
   for(let j=0;j<=135;j++){
    const a=j/135*turn
    const h=.15+level*.108
    const wave=a*3+level*1.75
    const tip=h+.034*Math.sin(wave)+.015*Math.sin(a*5-level*3)
    const r=(.958+.089*Math.cos(wave)+.036*Math.sin(a*5+level))*h**.876
    const sin=Math.sin(a),cos=Math.cos(a)
    tier.push({h,tip,r,sin,cos,wave})
   }
   this.silk.push(tier)
  }
  this.rim=[]
  const shape=(q,v)=>{
   const a=turn*4.56*q+.6+.21*Math.sin(q*13)
   const width=(.29+.71*q)*(.78+.22*Math.sin(3.11*a))
   const twist=a*.78+.85*Math.sin(2.07*a)
   const y=.048+.881*q+width*(.113*Math.sin(twist)*v+.066*v+.022*Math.sin(a*1.9))
   const r=(.015+1.027*q**.89)+width*(.154*Math.cos(twist)*v+.042*Math.sin(1.9*a))
   return [r*Math.cos(a),y,r*Math.sin(a)]
  }
  for(let i=0;i<N;i++){
   const o=i*12,kind=i%20
   const q=rand()**.775
   const v=rand()-.5
   const n=rand()+rand()+rand()-1.5
   let x,y,z,power,tone
   if(kind<12){
    // Striations of different density weave through the main ribbon.
    const s=kind<3?.49+.017*n:kind===3?-.5+.028*n:Math.round(v*31)/31
    ;[x,y,z]=shape(q,s)
    const spread=(.23+.77*q)*(kind<4?.009:.065)*(.32+rand()**2)
    x+=spread*(rand()-.5);y+=spread*.43*n;z+=spread*(rand()-.5)
    tone=kind<3?.88:kind===3?.09:.46+.45*s+.12*Math.sin(q*21)
    power=(kind<3?.43:.195)*(.44+.8*rand())*(.32+q)
   }else{
    const a=rand()*turn
    const u=kind<18?.28+.68*Math.sqrt(rand()):1.03+.62*rand()**2
    const radius=q**.86*u
    x=Math.cos(a)*radius;z=Math.sin(a)*radius
    y=.043+.884*q+.043*n+.024*Math.sin(3*a+q*23)
    tone=rand()<.63?.06:rand()
    power=(kind<18?.16:.12)*(.3+rand()**3*3.2)*(.21+q)
   }
   p[o]=x;p[o+1]=y;p[o+2]=z;p[o+3]=power;p[o+4]=tone;p[o+5]=rand()*turn
   p[o+6]=(rand()-.5)*2.58;p[o+7]=(rand()-.5)*1.92;p[o+8]=(rand()-.5)*1.3
   const j=5*i
   const radius=rand()**.58
   this.flight[j]=.1+1.68*(1-y)+rand()*.35
   this.flight[j+1]=(.11+radius*.54)*(.9+.16*n)
   this.flight[j+2]=(i%5)*turn/5+radius*4.2+n*.19
   this.flight[j+3]=n*.11
   this.flight[j+4]=1/(1.02+rand()*.43)
   if(i%151===0)this.lights.push(i)
  }
  for(const v of [-.58,.53,.62]){
   const line=[]
   for(let i=0;i<=620;i++)line.push(shape(i/620,v))
   this.rim.push(line)
  }
 }
 draw(field,ca,sa,opacity){
  const {g,cx,top,t,ht,sp,p,opening}=field
  const clamp=x=>Math.min(1,Math.max(0,x))
  const flare=clamp((opening-2.94)*3.2),shock=Math.exp(-(((opening-3.26)*4)**2))
  const project=(x,y,z)=>{
   const u=x*ca+z*sa,d=z*ca-x*sa
   return [cx+u*.358*ht*(1+.094*d),top+ht*(y+d*(.052+.045*(y-.5))),d]
  }
  g.save()
  // Light travelling along the ribs changes the apparent folds as the
  // tree turns. Render thin strokes in batches instead of a solid mesh.
  for(let layer=0;layer<this.silk.length;layer++){
   const tier=this.silk[layer],h=tier[0].h
   const reveal=clamp((opening-1.38-1.68*(1-h))*2.6)*opacity
   if(!reveal)continue
   const wave=Math.exp(-((((opening-3.12)*1.14-h)*8)**2))
   for(let k=0;k<25;k++){
    const v=k/24
    const spread=.28+.72*v
    const lift=.014*Math.sin(2*t+layer*1.46)
    const r0=spread**1.65
    g.beginPath()
    for(let j=0;j<tier.length;j++){
     const b=tier[j]
     const radius=r0*b.r
     const z=radius*(b.sin*ca-b.cos*sa),u=radius*(b.cos*ca+b.sin*sa)
     const y=h-(1-spread)*(.145+.075*h)+spread*spread*(b.tip-h+lift)+.016*Math.sin(b.wave+v*3+t)*spread
     if(z<-.045)continue
     const X=cx+u*.358*ht*(1+.094*z),Y=top+ht*(y+z*(.052+.045*(y-.5)))
     if(j===0||tier[j-1].sin*ca-tier[j-1].cos*sa<-.045/Math.max(.001,r0*tier[j-1].r))g.moveTo(X,Y)
     else g.lineTo(X,Y)
    }
    g.globalAlpha=reveal*(.04+.13*v*v+wave*.14)*(k===24?2:1)
    g.lineWidth=(k===24?.89:.63)*sp
    g.strokeStyle=k===24?'#8afff6':k<13?'#5273ff':k<21?'#00c8e3':'#2ef6cc'
    g.stroke()
   }
  }
  if(opening<3.25){
   // Comets spiral round an ascending focus while the disk contracts.
   const strength=clamp(opening*4)*clamp((3.25-opening)*1.9)
   const ascend=clamp((opening-.6)/2.58),ease=ascend*ascend*(3-2*ascend)
   const center=top+ht*(.595-.57*ease)
   const w=ht*(.43-.417*ease)
   field.glow(cx,center,w*.87,2,strength*.94)
   field.glow(cx,center,w*.53,1,strength*.57)
   for(let arm=0;arm<5;arm++){
    const a=arm*1.256637-opening*3.9
    const hue=arm%2?2:0
    let x,y
    for(let j=0;j<8;j++){
     const perturb=(j-3.5)*.011
     g.beginPath()
     for(let k=0;k<=74;k++){
      const q=k/74,angle=a+q*3.2+perturb
      const r=w*(.115+.95*q+perturb)
      x=cx+Math.cos(angle)*r
      y=center+r*(.46*Math.sin(angle)+Math.cos(angle)*.23+perturb)+ht*.105*q*ease
      if(!k)g.moveTo(x,y);else g.lineTo(x,y)
      if(j===3&&k%4===0)field.glow(x,y,sp*(k===72?27:6),hue,strength)
     }
     g.globalAlpha=strength*(j===3?.77:.18)
     g.lineWidth=(j===3?1.16:.5)*sp
     g.strokeStyle=arm%2?'#69fffd':'#ffe8a3'
     g.stroke()
    }
    field.shine(x,y,sp*13,strength)
    field.glow(x,y,sp*43,hue,strength)
   }
  }
  // Edge filaments are dim on the back half, bright on the near side.
  let f=0
  for(const line of this.rim){
   g.strokeStyle=['#5dffec','#ffe5a5','#ffd688'][f]
   g.lineWidth=(f===1?.85:.45)*sp
   let prev
   for(const point of line){
    const reveal=clamp((opening-1.46-1.68*(1-point[1]))*3.2)
    if(!reveal)continue
    const [x,y,z]=project(...point)
    if(prev){
     g.globalAlpha=opacity*reveal*(f===1?.66:.36)*(.54+.46*Math.tanh(z*6))
     g.beginPath();g.moveTo(prev[0],prev[1]);g.lineTo(x,y);g.stroke()
    }
    prev=[x,y]
   }
   f++
  }
  for(const i of this.lights){
   const o=i*12,q=p[o+5],py=p[o+1]
   const reveal=clamp((opening-1.51-1.68*(1-py))*3.8)
   if(!reveal)continue
   const [x,y,z]=project(p[o],py,p[o+2])
   const a=opacity*reveal*clamp(.54+z*1.67)
   const pulse=(.5+.5*Math.cos(t*(1+q*.24)+q*11))**4
   const color=p[o+4]<.34?2:p[o+4]>.75?0:1
   field.glow(x,y,(4+13*pulse)*sp,color,a*(.2+.78*pulse))
   if(pulse>.65&&i%4===0)field.shine(x,y,(4+q*1.33)*sp,a*pulse)
  }
  // The last converging particles ignite the star and send a wave down.
  const y=top+ht*.024
  const a=flare*opacity
  if(a>0){
   field.glow(cx,y,ht*(.28+shock*.24),0,a*(.66+.33*shock))
   field.glow(cx,y,ht*.12,1,a)
   const r=ht*(.062+.039*shock+.005*Math.cos(t*2))
   g.save();g.translate(cx,y)
   for(let i=0;i<8;i++){
    const h=r*(i%2?.37:i%4?.84:1.15)
    g.fillStyle=i%2?'#ffbc51':'#fff4c9';g.globalAlpha=a
    g.beginPath();g.moveTo(-r*.18,0);g.quadraticCurveTo(-r*.055,-h*.2,0,-h)
    g.quadraticCurveTo(r*.055,-h*.2,r*.18,0);g.fill()
    g.rotate(Math.PI/4)
   }
   g.scale(1,.017);field.glow(0,0,ht*(.37+shock*.4),1,a)
   g.restore()
  }
  g.restore()
 }
}
