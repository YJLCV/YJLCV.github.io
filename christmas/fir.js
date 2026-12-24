'use strict'
// Each whorl of the fir carries radial boughs. A bough droops under
// its weight and forks into smaller shoots, with the last buds turned up.
class Fir{
 constructor(field,rand){
  const p=field.p,N=field.N,turn=2*Math.PI
  this.flight=new Float32Array(N*5)
  this.shoots=[]
  this.lights=[]
  this.layers=Array.from({length:32},()=>[])
  this.needles=Array.from({length:12},(_,i)=>this.sprig(rand,i))
  const sprout=(x,y,z,dx,dy,dz,size,shade)=>{
   const shoot={x,y,z,dx,dy,dz,size,shade,style:rand()*4|0}
   this.shoots.push(shoot)
  }
  for(let l=0;l<16;l++){
   const q=l/15,h=.077+q*.815
   const count=6+l*.72|0
   const offset=2.4*l+.32*rand()
   for(let b=0;b<count;b++){
    const a=offset+turn*(b+.31*rand())/count
    const r=(.049+.875*q**.89)*(.89+rand()*.175)
    const lean=(rand()-.5)*.38
    const drop=(.03+.108*q)*(.86+rand()*.38)
    const tipHeight=h+(rand()-.5)*(.024+.034*q)
    const point=u=>{
     const angle=a+lean*u
     const y=tipHeight-drop*(1-u**.73)+.024*Math.sin(Math.PI*u)
     return [r*u*Math.cos(angle),y,r*u*Math.sin(angle)]
    }
    const steps=4+Math.floor(q*6)
    for(let n=1;n<=steps;n++){
     const u=(n+rand()*.27)/steps
     const [x,y,z]=point(u),angle=a+u*lean
     const size=(.37+.68*q)*(.85+rand()*.28)
     for(let side=-1;side<=1;side++){
      const bearing=angle+side*(.54+rand()*.6)
      const reach=(.12+.096*rand())*size*(1.09-.41*u)
      const dx=reach*Math.cos(bearing),dz=reach*Math.sin(bearing)
      const dy=(.038*(1-u)-.014+rand()*.018)*size
      sprout(x,y,z,dx,dy,dz,size,u*.78+.22*rand())
     }
    }
   }
  }
  // The point cloud and the rendered foliage are sampled from the same
  // shoots so the needles dissolve into the building without a shape jump.
  for(let i=0;i<N;i++){
   const o=i*12,s=this.shoots[Math.floor(rand()**.78*this.shoots.length)]
   const u=rand(),spread=s.size*(1.21-u*.7)
   const noise=()=>rand()+rand()-1
   const x=s.x+s.dx*u+.072*spread*noise()
   const y=s.y+s.dy*u-.026*spread*rand()**2+.016*noise()
   const z=s.z+s.dz*u+.072*spread*noise()
   const c=rand()
   p[o]=x;p[o+1]=y;p[o+2]=z
   p[o+3]=(.028+.41*rand()**5)*(.28+s.shade)*(.31+.83*u)
   p[o+4]=c;p[o+5]=rand()*turn
   p[o+6]=(rand()-.5)*2.58;p[o+7]=(rand()-.5)*1.92;p[o+8]=(rand()-.5)*1.3
   const j=i*5,radius=rand()**.58
   this.flight[j]=.1+1.68*(1-y)+rand()*.35
   this.flight[j+1]=(.11+radius*.54)*(.9+.16*noise())
   this.flight[j+2]=(i%5)*turn/5+radius*4.2+noise()*.19
   this.flight[j+3]=noise()*.11
   this.flight[j+4]=1/(1.02+rand()*.43)
   if(i%87===0&&s.shade>.48)this.lights.push(i)
  }
 }
 // Paint a few sizes and lighting levels of an individual shoot once.
 // The projected 3D endpoints determine its foreshortening and direction.
 sprig(rand,index){
  const c=document.createElement('canvas');c.width=144;c.height=96
  const ctx=c.getContext('2d')
  const palette=[
   ['#071813','#0a211b','#0e382b','#235141'],
   ['#0a241c','#103e2e','#21513b','#488164'],
   ['#123422','#255738','#417454','#7eac77']
  ][index>>2]
  ctx.lineCap='round'
  const stem=(x,y,toX,toY,weight,color)=>{
   ctx.lineWidth=weight;ctx.strokeStyle=color
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(toX,toY);ctx.stroke()
  }
  stem(2,48,116,48,3,palette[0])
  for(let j=0;j<15;j++){
   const side=j%2?1:-1,u=j/15,x=4+u*96
   const dx=22+rand()*18,dy=(20+rand()*9)*(1-u*.65)*side
   stem(x,48,x+dx,48+dy,2.8,palette[1])
   for(let n=0;n<28;n++){
    const v=rand(),px=x+v*dx,py=48+v*dy
    const end=py+dy*.26+(rand()-.5)*26
    stem(px,py,px+7+rand()*13,end,1.1+rand()*2,palette[Math.min(3,Math.floor(rand()*2.5+v))])
    if(end<py&&rand()<.18)stem(px+6,end+1,px+11,end-1,1.3,'#c8d8b8aa')
   }
  }
  return c
 }
 foliage(field,ca,sa,alpha){
  const {g,cx,ht,top,opening}=field
  if(opening<1.13)return
  g.save();g.globalCompositeOperation='source-over'
  for(const layer of this.layers)layer.length=0
  for(const b of this.shoots){
   const z=b.z*ca-b.x*sa
   b.depth=z
   this.layers[Math.max(0,Math.min(31,16+z*14|0))].push(b)
  }
  for(const layer of this.layers)for(const b of layer){
   const reveal=Math.min(1,(opening-1.17-1.82*(1-b.y))*2.4)
   if(reveal<=0)continue
   const z=b.depth,u=b.x*ca+b.z*sa
   const dx=(b.dx*ca+b.dz*sa)*.358,dz=b.dz*ca-b.dx*sa
   const dy=b.dy+.054*dz
   const x=cx+ht*.358*u*(1+.094*z)
   const y=top+ht*(b.y+z*(.052+.045*(b.y-.5)))
   const len=Math.hypot(dx,dy)
   const w=ht*(len+.027*b.size),h=ht*.067*b.size*(1+z*.14)
   const shade=b.shade+.37*z+.17*u
   const sprite=this.needles[(shade<.46?0:shade<.99?4:8)+b.style]
   const angle=Math.atan2(dy,dx)
   g.globalAlpha=alpha*reveal
   g.save();g.translate(x,y);g.rotate(angle)
   g.drawImage(sprite,-w*.09,-h/2,w,h);g.restore()
  }
  g.restore()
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
  if(opening<3.25){
   // Comets spiral round an ascending focus while the disk contracts.
   const strength=clamp(opening*4)*clamp((3.25-opening)*1.9)
   const ascend=clamp((opening-.6)/2.58),ease=ascend*ascend*(3-2*ascend)
   const center=top+ht*(.595-.57*ease)
   const w=ht*(.43-.417*ease)
   field.glow(cx,center,w*.87,0,strength*.94)
   field.glow(cx,center,w*.53,1,strength*.57)
   for(let arm=0;arm<5;arm++){
    const a=arm*1.256637-opening*3.9
    const hue=arm%2?1:0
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
     g.strokeStyle=arm%2?'#fff0c8':'#ffe8a3'
     g.stroke()
    }
    field.shine(x,y,sp*13,strength)
    field.glow(x,y,sp*43,hue,strength)
   }
  }
  for(const i of this.lights){
   const o=i*12,q=p[o+5],py=p[o+1]
   const reveal=clamp((opening-1.51-1.68*(1-py))*3.8)
   if(!reveal)continue
   const [x,y,z]=project(p[o],py,p[o+2])
   const a=opacity*reveal*clamp(.26+z*3.35)
   const pulse=(.5+.5*Math.cos(t*(1+q*.24)+q*11))**4
   const color=p[o+4]<.12?3:p[o+4]<.86?0:1
   const intensity=a*(.61+.39*pulse)
   const size=sp*(.73+.84*(q/6.28)**2)
   field.glow(x,y,14*size,color,intensity)
   if(i%4===0)field.glow(x,y,21*size,3,.59*intensity)
   g.globalAlpha=intensity;g.fillStyle='#ffe7ac'
   g.beginPath();g.arc(x,y,size,0,Math.PI*2);g.fill()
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
