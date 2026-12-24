'use strict'
// The needles, ornaments and light strings all use the same cylindrical
// coordinates as the particles that travel to the Main Building.
class Fir{
 constructor(field,random){
  const turn=2*Math.PI,branches=[]
  this.items=[];this.garland=[]
  const item=(type,r,angle,y,size,color=0)=>this.items.push({
   type,x:Math.cos(angle)*r,z:Math.sin(angle)*r,y,size,color,phase:turn*random()
  })
  for(let level=0;level<13;level++){
   const height=.099+level*.0665
   const count=7+level*1.5|0
   const start=level*2.41+random()*.26
   for(let j=0;j<count;j++){
    const a=start+turn*(j+.23*random())/count
    const r=1.148*height**.85*(.9+.151*random())
    const y=height+.024*(random()-.5)
    const bend=(random()-.5)*.35
    branches.push({r,y,a,bend})
    const tip=a+bend
    if(level>0&&j%3===level%3){
     const color=[0,2,1,0,3,1,2,0][(j+level*3)%8]
     const type=(level+j)%7===0?'flake':(level+j)%6===0?'star':'ball'
     item(type,r*.925,tip,y+.029,.011+.008*random()+level*.00052,color)
    }
    for(let i=0;i<3;i++){
     const u=.64+random()*.39
     item('bulb',r*u,a+bend*u+(random()-.5)*.18,y+.029*(random()-.6)+.013*u,.003+random()*.004,i===1?1:0)
    }
   }
  }
  // Draw the particles from the same finite set of boughs on every frame.
  // Lateral shoots fork off each bough, with tiny fans of individual needles.
  const p=field.p
  for(let i=0;i<field.N;i++){
   const o=i*12
   const b=branches[Math.floor(random()**.82*branches.length)]
   const shoot=(1+(random()*12|0))/13
   const tip=random(),side=random()<.5?1:-1
   const u=shoot+tip*(1-shoot)*.37
   const a=b.a+b.bend*u
   const r=b.r*u
   const spread=side*tip*(.019+.116*b.r)*(1-.62*shoot)
   const y=b.y-.1*(1-u)*(1-u)*(.55+.83*b.r)+.026*Math.sin(u*3.6)+tip*(.018-.046*shoot)
   const jitter=(.38+.62*b.r)*(.35+random()*.65)
   const along=r+(random()-.35)*.065*jitter
   const across=spread+(random()-.5)*.077*jitter
   const ca=Math.cos(a),sa=Math.sin(a)
   p[o]=along*ca-across*sa;p[o+2]=along*sa+across*ca
   p[o+1]=y+(.5-random())*.037*jitter
   const c=random()
   p[o+3]=(.12+random()**2*.84)*(.29+u*.87)*(.5+.73*tip)
   p[o+4]=c;p[o+5]=random()*turn
   p[o+6]=(random()-.5)*2.58;p[o+7]=(random()-.5)*1.92;p[o+8]=(random()-.5)*1.3
  }
  // Strings settle into small swags between successive attachment points.
  for(let j=0;j<=864;j++){
   const q=j/864,a=q*turn*5.25+.44
   const y=.056+q*.836
   const radius=1.12*y**.855+.019
   const drop=(.009+.023*q)*(1-Math.cos(a*5))*.5
   this.garland.push({x:radius*Math.cos(a),z:radius*Math.sin(a),y:y+drop})
  }
  // Needle tips radiating from each twig give the boughs an uneven edge.
  this.sprays=[]
  for(const b of branches){
   for(let i=0;i<9;i++){
    const u=.56+i*.051,a=b.a+u*b.bend
    const h=b.y-.1*(1-u)**2*(.55+.83*b.r)+.026*Math.sin(u*3.6)
    const r=b.r*u
    const x=r*Math.cos(a),z=r*Math.sin(a)
    for(let j=0;j<8;j++){
     const angle=a+(j%2?1:-1)*(.3+random()*1.14)
     const len=(.05+.063*random())*(.43+b.r*.71)
     this.sprays.push({x,z,y:h,dx:len*Math.cos(angle),dz:len*Math.sin(angle),dy:-(.17+random()*.94)*len*.35,tint:j%4})
    }
   }
  }
  this.balls=[
   ['#ffe6c3','#ff6949','#bf1328','#590319','#ec6546'],
   ['#fffed1','#ffe086','#c57a21','#764118','#ffda72'],
   ['#f1ffff','#91f8e6','#159589','#053d3b','#67dbbf'],
   ['#fffde9','#fff4cb','#eac583','#816342','#ffe9a6']
  ].map((colors,index)=>this.bauble(colors,index))
 }
 bauble(colors,index){
  const c=document.createElement('canvas');c.width=c.height=128
  const ctx=c.getContext('2d')
  ctx.translate(64,64)
  const gradient=ctx.createRadialGradient(-19,-23,2,0,0,53)
  colors.forEach((col,i)=>gradient.addColorStop([0,.18,.56,.86,1][i],col))
  ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(0,0,52,0,Math.PI*2);ctx.fill()
  ctx.strokeStyle='#ffdb8f';ctx.lineWidth=2;ctx.stroke()
  ctx.clip()
  ctx.strokeStyle='#fff5c1aa';ctx.lineWidth=2
  if(index%2===0)for(let j=-1;j<=1;j++){
   ctx.beginPath();ctx.moveTo(-56,-9+j*8);ctx.quadraticCurveTo(0,33+j*8,56,-9+j*8);ctx.stroke()
  }
  ctx.fillStyle='#fffcea';ctx.beginPath();ctx.ellipse(-21,-24,11,6,-.61,0,Math.PI*2);ctx.fill()
  ctx.fillStyle='#fff8cc80';ctx.beginPath();ctx.arc(24,32,4,0,Math.PI*2);ctx.fill()
  return c
 }
 star(g,x,y,r,phase){
  g.save();g.translate(x,y)
  g.scale(.94+.06*Math.cos(phase),1)
  const point=i=>{
   const a=i*Math.PI/5-Math.PI/2,l=r*(i%2?.434:1)
   return [Math.cos(a)*l,Math.sin(a)*l]
  }
  for(let i=0;i<10;i++){
   const glow=(1+Math.cos(phase+i*.63))/2
   g.fillStyle=i%2?(glow>.6?'#fffbd1':'#ffda73'):(glow>.4?'#efaa30':'#ac5e18')
   g.beginPath();g.moveTo(0,0);g.lineTo(...point(i));g.lineTo(...point(i+1));g.closePath();g.fill()
  }
  g.beginPath()
  for(let i=0;i<10;i++)g.lineTo(...point(i))
  g.closePath();g.strokeStyle='#fff5b7';g.lineWidth=Math.max(.5,r*.044);g.stroke()
  g.restore()
 }
 flake(g,x,y,r){
  g.save();g.translate(x,y);g.strokeStyle='#fff6cf';g.lineWidth=Math.max(.85,r*.09)
  g.beginPath()
  for(let i=0;i<6;i++){
   g.rotate(Math.PI/3);g.moveTo(0,0);g.lineTo(r,0)
   g.moveTo(r*.8,-r*.24);g.lineTo(.56*r,0);g.lineTo(.8*r,.24*r)
  }
  g.stroke();g.restore()
 }
 draw(field,ca,sa,opacity){
  const {g,ht,cx,top,t,sp}=field
  const project=p=>{
   const z=p.z*ca-p.x*sa,u=p.x*ca+p.z*sa
   p.sx=cx+u*ht*.358*(1+.094*z)
   p.sy=top+ht*(p.y+z*(.052+.045*(p.y-.5)))
   p.front=z/Math.max(.05,Math.hypot(p.x,p.z))
   p.depth=z
  }
  g.save()
  // Batch short, translucent needles by tint. Only their front-facing
  // silhouettes are lit, so the opposite side doesn't show through.
  const hues=['#3a9a7a','#63c591','#c19c44','#4ab189']
  g.lineWidth=.72*sp
  for(let c=0;c<4;c++){
   g.strokeStyle=hues[c];g.globalAlpha=(c===2?.19:.23)*opacity;g.beginPath()
   for(let i=c;i<this.sprays.length;i+=4){
    const p=this.sprays[i]
    const z=p.z*ca-p.x*sa
    if(z<-.06)continue
    const u=p.x*ca+p.z*sa
    const endZ=z+p.dz*ca-p.dx*sa,endX=u+p.dx*ca+p.dz*sa
    g.moveTo(cx+u*ht*.358*(1+.094*z),top+ht*(p.y+z*(.052+.045*(p.y-.5))))
    g.lineTo(cx+endX*ht*.358*(1+.094*endZ),top+ht*(p.y+p.dy+endZ*(.052+.045*(p.y+p.dy-.5))))
   }
   g.stroke()
  }
  // Hide rear strands behind the needles and brighten the front arcs.
  g.lineWidth=.8*sp;g.strokeStyle='#ffd688'
  const strings=this.garland
  for(let i=0;i<strings.length;i++){
   const p=strings[i]
   project(p)
   if(p.front<-.19)continue
   const power=opacity*Math.min(1,.29+p.front*1.8)
   const x=p.sx,y=p.sy
   if(i){
    g.globalAlpha=.64*power;g.beginPath();g.moveTo(strings[i-1].sx,strings[i-1].sy);g.lineTo(x,y);g.stroke()
   }
   if(i%2===0){
    const pulse=.5+.5*Math.cos(t*3.3-i*.12)
    field.glow(x,y,(4.5+6*pulse)*sp,i%6===0?1:0,power*(.54+.45*pulse))
    g.globalAlpha=power;g.fillStyle='#ffeda9';g.fillRect(x-sp*.69,y-sp*.69,1.38*sp,1.38*sp)
   }
   if(i===864)field.glow(x,y,.05*ht,1,power)
   if(i%13===0)field.shine(x,y,5*sp,power*(.58+.4*Math.sin(t*2+i)))
  }
  for(const p of this.items)project(p)
  this.items.sort((a,b)=>a.depth-b.depth)
  for(const p of this.items){
   if(p.front<-.2)continue
   const x=p.sx,y=p.sy,r=p.size*ht*(1+.13*p.depth)
   const alpha=opacity*Math.min(1,Math.max(0,.43+p.front*1.95))
   const twinkle=.5+.5*Math.sin(p.phase*17+t*(1.8+.19*p.phase))
   if(p.type==='bulb'){
    if(p.front<0)continue
    const a=alpha*(.34+.66*twinkle)
    field.glow(x,y,r*(5+3*twinkle),p.color,a)
    if(twinkle>.89)field.shine(x,y,3.25*r,a)
    continue
   }
   field.glow(x,y,3.1*r,p.color===0?3:0,.75*alpha)
   g.save();g.globalCompositeOperation='source-over'
   g.globalAlpha=alpha
   g.lineWidth=.8*sp;g.strokeStyle='#e3b55f'
   g.beginPath();g.moveTo(x,y-r*.65);g.lineTo(x,y-r-ht*.022);g.stroke()
   if(p.type==='ball'){
    g.fillStyle='#ffda88';g.fillRect(x-r*.24,y-r*1.18,r*.48,r*.38)
    g.drawImage(this.balls[p.color],x-r*1.22,y-r*1.22,2.44*r,2.44*r)
   }else if(p.type==='star')this.star(g,x,y,r*1.28,t+p.phase)
   else this.flake(g,x,y,r*1.18)
   g.restore()
   field.glow(x,y-r-ht*.022,ht*.02,0,alpha*.76)
   if(twinkle>.83)field.shine(x-.33*r,y-.49*r,r*1.02,alpha*(twinkle-.83)*5)
  }
  const r=ht*.064,y=top+.008*ht
  field.glow(cx,y,ht*.24,0,opacity*.72)
  field.glow(cx,y,ht*.111,1,opacity*.76)
  g.save();g.globalCompositeOperation='source-over';g.globalAlpha=opacity
  this.star(g,cx,y,r,field.spin*2)
  g.restore()
  field.shine(cx,y,r*.75,opacity*.81)
  field.glow(cx,y,.052*ht,1,opacity*.95)
  for(let j=0;j<5;j++){
   const a=j*2*Math.PI/5-Math.PI/2
   field.shine(cx+r*Math.cos(a),y+r*Math.sin(a),r*.34,opacity*(.55+.38*Math.sin(t*2.4+j)))
  }
  g.restore()
 }
}
