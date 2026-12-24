'use strict'
// Each whorl of the fir carries radial boughs. A bough droops under
// its weight and forks into smaller shoots, with the last buds turned up.
class Fir{
 constructor(field,rand){
  const p=field.p,N=field.N,turn=2*Math.PI
  this.flight=new Float32Array(N*5)
  this.shoots=[]
  this.hanging=[]
  this.trimmings={}
  for(const kind of ['ruby','gold','snow','bell'])this.trimmings[kind]=this.ornament(kind)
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
   const tips=[]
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
      if(n===steps&&side===0)tips.push({x:x+dx*.53,y:y+dy*.53,z:z+dz*.53})
     }
    }
   }
   // Stagger the hanging points on successive whorls, using actual tips.
   const number=2+Math.floor(l*.4)
   const pattern=['ruby','gold','snow','ruby','bell','gold','ruby','snow','gold','ruby','bell']
   if(l===0||l===15)continue
   // Select the stagger with the most clearance from the preceding row.
   let row,best=-Infinity
   for(let start=0;start<tips.length;start++){
    const candidate=Array.from({length:number},(_,i)=>tips[(start+Math.floor(i*count/number))%tips.length])
    let score=0
    for(const a of candidate)for(const b of this.hanging){
     if(Math.abs(a.y-b.y)>.09)continue
     const dx=a.x-b.x,dz=a.z-b.z,dy=a.y-b.y
     score-=1/(.00005+dy*dy+.128*(dx*dx+dz*dz))**2
    }
    if(score>best){best=score;row=candidate}
   }
   for(let i=0;i<number;i++){
    const tip=row[i]
    const kind=pattern[(i*3+l*7)%pattern.length]
    const phase=l*9.76+i*2.4
    const size=(.015+.007*q+.0026*Math.sin(phase))*(kind==='bell'?1.13:kind==='snow'?1.07:1)
    this.hanging.push({...tip,kind,size,phase})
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
   if(i%87===0&&s.shade>.48){
    const nearDecoration=this.hanging.some(b=>Math.abs(y-b.y-.034)<.035&&Math.hypot(x-b.x,z-b.z)<.105)
    if(!nearDecoration)this.lights.push(i)
   }
  }
 }
 // Cache the four materials at high resolution. The suspension loop is at
 // (0,-66) and the ornament body occupies about 100 drawing units.
 ornament(kind){
  const c=document.createElement('canvas');c.width=c.height=160
  const g=c.getContext('2d')
  g.translate(80,80);g.lineJoin=g.lineCap='round'
  const metal=(w)=>{
   const a=g.createLinearGradient(-w,0,w,0)
   for(const [k,t] of [[0,'#98511a'],[.15,'#ffd585'],[.3,'#fffed4'],[.51,'#ecad40'],[.75,'#a85a14'],[.96,'#ffda78'],[1,'#fff0aa']])a.addColorStop(k,t)
   return a
  }
  const oval=(x,y,w,h,fill,a=0)=>{
   g.fillStyle=fill;g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fill()
  }
  const gold=metal(48)
  g.beginPath();g.arc(0,-60,6,0,Math.PI*2);g.strokeStyle='#efcd82';g.lineWidth=3;g.stroke()
  if(kind==='snow'){
   for(let i=0;i<6;i++){
    g.rotate(Math.PI/3)
    g.beginPath();g.moveTo(0,0);g.lineTo(0,-54)
    for(const y of [17,34]){
     g.moveTo(-12,-y-10);g.lineTo(0,-y);g.lineTo(12,-y-10)
    }
    g.lineWidth=5;g.strokeStyle='#ffefc7';g.stroke()
    oval(0,-52,4,4,'#ffffff')
   }
   oval(0,0,10,10,gold);oval(-2,-2,5,5,'#fff9de')
  }else if(kind==='bell'){
   const shell=new Path2D('M-48 32 C-19 7 -43 -42 0 -44 C43 -42 19 7 48 32 Q0 49 -48 32Z')
   g.fillStyle=gold;g.fill(shell)
   g.lineWidth=2;g.strokeStyle='#fff3bc';g.stroke(shell)
   g.beginPath();g.moveTo(-37,17);g.quadraticCurveTo(0,26,37,17)
   g.lineWidth=4;g.strokeStyle='#91450f';g.stroke()
   oval(0,33,49,9,'#fff3b2');oval(0,35,46,7,'#723414');oval(0,41,10,10,metal(10))
   g.fillStyle='#b30a2a'
   g.fill(new Path2D('M0 -44 Q-34 -72 -31 -43 Q-30 -32 0 -41 Q30 -32 31 -43 Q34 -72 0 -44'))
   oval(0,-44,8,8,'#eb3843')
  }else{
   const ruby=kind==='ruby'
   const glass=g.createRadialGradient(-17,-24,1,0,0,51)
   const colors=ruby?['#ffbca6','#ff5449','#c90824','#6c0018','#390518','#f35132']:['#fffde7','#ffe49d','#efa943','#a4510b','#68310a','#f5c16c']
   ;[0,.18,.46,.71,.89,1].forEach((k,i)=>glass.addColorStop(k,colors[i]))
   oval(0,0,51,51,glass)
   g.save();g.clip()
   const bounce=g.createRadialGradient(8,47,1,8,47,36)
   bounce.addColorStop(0,ruby?'#ff633f':'#ffde82');bounce.addColorStop(1,'#ffab4400')
   g.fillStyle=bounce;g.fillRect(-55,-10,110,67)
   if(!ruby){
    for(let j=-4;j<=4;j++){
     const x=Math.sin(j*.32)*49
     g.strokeStyle='#fff9c575';g.lineWidth=1.8
     g.beginPath();g.moveTo(0,-51);g.bezierCurveTo(x*1.37,-38,x*1.37,37,0,51);g.stroke()
    }
   }
   oval(-14,-25,27,13,'#fff7d530',-.48)
   oval(-20,-28,11,5,'#fffaec',-.61)
   oval(-6,-33,3,3,'#fff5c3')
   oval(32,14,3.5,3.5,'#ffcd85')
   oval(25,21,2,2,'#ffeca7')
   g.restore()
   g.fillStyle=metal(12);g.fillRect(-12,-57,24,10)
  }
  return c
 }
 hang(field,bauble,x,y,fade){
  const {g,ht,t,sp}=field
  const {size,phase,kind,depth}=bauble
  const r=ht*size*(1+.105*depth)
  const sway=.042*Math.sin(t*1.85+phase)+Math.max(-.13,Math.min(.13,field.v*.035))
  const drop=ht*.008+r*1.29
  g.save();g.translate(x,y);g.rotate(sway)
  g.globalAlpha=fade*.87;g.strokeStyle='#ffdb92';g.lineWidth=sp*.67
  g.beginPath();g.moveTo(0,0);g.lineTo(0,drop-r*1.16);g.stroke()
  g.translate(0,drop)
  g.globalAlpha=fade
  if(kind!=='snow'){
   const shade=g.createRadialGradient(0,r*.18,.15*r,0,r*.18,1.55*r)
   shade.addColorStop(0,'#000e0bf0');shade.addColorStop(1,'#000e0b00')
   g.fillStyle=shade;g.fillRect(-1.6*r,-1.4*r,r*3.2,r*3.2)
  }
  g.drawImage(this.trimmings[kind],-r*1.6,-r*1.6,r*3.2,r*3.2)
  const glint=Math.max(0,Math.cos(t*1.59+phase))**12
  g.globalCompositeOperation='lighter'
  field.shine(-.39*r,-.54*r,r*.91,glint*fade)
  g.restore()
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
  // Interleave ornaments with the foliage so nearer needles occlude them.
  for(const b of this.hanging){
   b.depth=b.z*ca-b.x*sa
   const z=b.depth+.12
   this.layers[Math.max(0,Math.min(31,16+z*14|0))].push(b)
  }
  for(const layer of this.layers)for(const b of layer){
   const reveal=Math.min(1,(opening-1.17-1.82*(1-b.y))*2.4)
   if(reveal<=0)continue
   const z=b.depth,u=b.x*ca+b.z*sa
   const x=cx+ht*.358*u*(1+.094*z)
   const y=top+ht*(b.y+z*(.052+.045*(b.y-.5)))
   if(b.kind){
    const light=Math.min(1,Math.max(0,.14+6*z/Math.max(.15,b.y)))
    const appear=Math.min(1,Math.max(0,(opening-1.62-1.68*(1-b.y))*3))
    if(light*appear>0)this.hang(field,b,x,y,alpha*appear*light)
    continue
   }
   const dx=(b.dx*ca+b.dz*sa)*.358,dz=b.dz*ca-b.dx*sa
   const dy=b.dy+.054*dz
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
