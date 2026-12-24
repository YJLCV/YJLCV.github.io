'use strict'
// Each shell has a launch, an expanding cloud of stars, and a falling tail.
class FireworkShow {
 constructor(){
  this.shells=[]
  this.palettes=[
   ['#ffbc58','#fff4bb','#ffd080',0],
   ['#7bece8','#d1ffff','#8fe2f8',2],
   ['#ff816c','#ffe0aa','#ffba8d',3],
   ['#ffdf95','#fffefa','#fff4d2',1]
  ]
  const add=(time,x,y,r,palette,kind='peony')=>{
   const heart=kind==='heart',willow=kind==='willow',salute=kind==='salute',ring=kind==='ring'
   const count=heart?242:willow?148:salute?39:ring?102:125
   const stars=[],duration=willow?3.45:heart?2.37:salute?1.14:2.07
   for(let i=0;i<count;i++){
    const a=6.283185*(i+.44*Math.random())/count
    let length=ring?.99+.032*Math.random():willow?.65+.45*Math.random():.26+.8*Math.sqrt(1-Math.random()**2)
    let ux=Math.cos(a)*length,uy=Math.sin(a)*length
    if(heart){
     const [u,v]=heartPoint(a)
     const scale=i%3===0?.85:1
     ux=u*scale+.016*(Math.random()-.5);uy=v*scale+.016*(Math.random()-.5)
    }
    if(willow)uy=uy*.84-.22
    const life=duration*(.74+.26*Math.random())
    const fall=heart?.041:willow?.23+Math.random()*.09:.19+Math.random()*.08
    const speed=heart?3.8:willow?1.97:2.68+Math.random()
    stars.push({ux,uy,life,fall,speed,phase:Math.random()*6.28,shift:Math.random()*.05})
   }
   this.shells.push({time,x,y,r,kind,stars,duration,palette:this.palettes[palette]})
  }
  // A single heart, then bouquets chasing one another across the roof.
  add(1.08,0,.48,.335,2,'heart')
  add(1.65,-.365,.64,.14,0)
  add(1.89,.36,.57,.155,3)
  add(2.64,-.23,.32,.25,1)
  add(2.84,-.23,.32,.123,3,'ring')
  add(3.13,.25,.41,.274,2)
  add(3.26,.25,.41,.15,0,'ring')
  add(3.75,0,.31,.36,0,'willow')
  for(let i=0;i<7;i++)add(4.25+i*.116,(i-3)*.132,.79-.19*Math.sin(i*.524),.092,3,'salute')
  add(5.45,-.34,.44,.215,2);add(5.6,.33,.44,.212,1)
  add(6.1,0,.43,.32,3,'ring')
  add(6.18,0,.43,.23,0)
  add(7.13,-.29,.32,.251,0,'willow');add(7.21,.29,.32,.25,0,'willow')
  add(7.66,0,.46,.315,2,'heart')
  for(let i=0;i<4;i++)for(const side of [-1,1]){
   add(8.42+i*.107,side*(.405-.098*i),.74-.11*i,.122,i%2?0:3,'salute')
  }
  add(9.08,0,.27,.405,0,'willow')
  add(9.26,-.354,.44,.18,3);add(9.32,.354,.44,.18,3)
  add(9.63,0,.4,.25,3,'peony')
  this.end=12.85
 }
 layout(){
  this.top=document.querySelector('header').getBoundingClientRect().bottom
  this.span=Math.min(scene.w,scene.ht*1.65)
  this.height=scene.cy+scene.ht*.072-this.top
  this.radius=Math.min(this.span,this.height*1.26)
 }
 draw(t){
  const {w,h,cx,ht}=scene,top=this.top,D=this.span,B=this.height,R=this.radius
  if(this.finished)return
  g.clearRect(0,0,w,h)
  if(t>this.end){this.finished=true;return}
  g.save();g.globalCompositeOperation='lighter';g.lineCap='round'
  const stroke=Math.min(1.9,Math.max(.8,R/390))
  // Subtle amber sky glow and distant light behind the windows.
  const light=(x,y,r,c,a)=>{
   g.globalAlpha=Math.min(1,Math.max(0,a))
   g.drawImage(scene.flames[c],x-r,y-r,r*2,r*2)
  }
  for(const shell of this.shells){
   const {time,x,y,r,kind,stars,duration,palette}=shell
   const dt=t-time
   if(dt<-.85||dt>duration)continue
   const X=cx+x*D,Y=top+y*B,radius=R*r
   const [base,core,tip,c]=palette
   if(reduce){
    if(dt>0)light(X,Y,Math.min(radius,52),c,Math.sin(Math.PI*dt/duration)*.68)
    continue
   }
   if(dt<0){
    const u=-dt/.85
    const target=top+B+ht*.22
    const dx=D*(.62*x+(time%1-.5)*.28)
    for(let j=0;j<19;j++){
     const q=u+.009*j
     if(q>1)break
     const fade=1-j/19
     const xx=X-dx*q+Math.sin(6*q)*radius*.036
     const yy=Y+(target-Y)*Math.pow(q,1.58)
     light(xx,yy,(j?4.6:17)*stroke,0,fade)
     if(j%2===1)light(xx+Math.sin(j*41+t*5)*3,yy+6,3*stroke,1,.67*fade)
    }
    continue
   }
   const willow=kind==='willow',heart=kind==='heart',ring=kind==='ring'
   const age=dt/duration,flash=Math.exp(-dt*7)
   light(X,Y,radius*1.94,c,flash*.78+.058*(1-age))
   if(dt<.46)light(X,Y,radius*.48,1,flash)
   const drag=willow?.28:heart?.067:.147
   const lifeGlow=Math.min(1,(1-age)*2.4)
   const tail=Math.min(dt,drag*(.55+Math.min(1,dt*2)))
   // Draw a brighter leading edge over long, thinning ballistic trails.
   for(let layer=0;layer<3;layer++){
    const u=layer===0?tail:layer===1?tail*.5:tail*.13
    g.lineWidth=stroke*(layer===0?1.7:layer===1?.98:.86)
    g.globalAlpha=lifeGlow*(layer===0?.135:layer===1?.45:.87)
    g.strokeStyle=layer===2?core:base;g.beginPath()
    for(let j=0;j<stars.length;j++){
     const p=stars[j],a=dt-p.shift
     if(a<0||a>p.life)continue
     const b=Math.max(0,a-u)
     const now=radius*(1-Math.exp(-p.speed*a)),prev=radius*(1-Math.exp(-p.speed*b))
     const sway=willow?Math.sin(p.phase+dt*3)*dt*1.8:0
     const x1=X+now*p.ux+sway,y1=Y+now*p.uy+radius*p.fall*a*a
     g.moveTo(X+prev*p.ux+sway,Y+prev*p.uy+radius*p.fall*b*b)
     g.lineTo(x1,y1)
     if(layer===2){p.x=x1;p.y=y1}
    }
    g.stroke()
   }
   for(let j=0;j<stars.length;j++){
    const p=stars[j]
    if(dt<p.shift||dt-p.shift>p.life)continue
    const fade=Math.min(1,(p.life-dt+p.shift)*2.7)
    const twinkle=.58+.42*Math.sin(dt*17+p.phase)
    const intensity=fade*(heart?.94:.41+.59*twinkle)
    const size=(heart?10:willow?7:6)*stroke
    light(p.x,p.y,size,c,intensity)
    if((j%4===0||heart)&&twinkle>.35){
     g.globalAlpha=fade*twinkle;g.fillStyle=tip
     g.fillRect(p.x-.68*stroke,p.y-.68*stroke,1.36*stroke,1.36*stroke)
    }
    if(!ring&&!heart&&j%2===0){
     const n=willow?6:3
     g.fillStyle=tip
     for(let k=1;k<=n;k++){
      const q=dt-p.shift-k*.062
      if(q<0)break
      const l=radius*(1-Math.exp(-p.speed*q)),xx=X+l*p.ux,yy=Y+l*p.uy+radius*p.fall*q*q
      g.globalAlpha=(1-k/(n+1))*fade*(.38+.45*Math.abs(Math.sin(p.phase+k*7+t*11)))
      g.fillRect(xx+Math.sin(k+p.phase)*1.73,yy+1.4*Math.cos(k+p.phase),stroke,stroke)
     }
    }
   }
  }
  // Keep the greeting legible on short screens.
  g.globalCompositeOperation='destination-in';g.globalAlpha=1
  const mask=g.createLinearGradient(0,top-3,0,top+B+ht*.1)
  mask.addColorStop(0,'transparent');mask.addColorStop(.14,'#000')
  mask.addColorStop(.80,'#000');mask.addColorStop(1,'transparent')
  g.fillStyle=mask;g.fillRect(0,0,w,h)
  g.restore()
 }
}
