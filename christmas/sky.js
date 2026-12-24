'use strict'
// Each shell has a launch, an expanding cloud of stars, and a falling tail.
class FireworkShow {
 constructor(){
  this.shells=[]
  this.palettes=[
   ['#ffac38','#fff0a4','#ffe493',0], // gold
   ['#19cfef','#93f7ff','#72faff',2], // ice
   ['#ff6d31','#ffd690','#ffb84b',3],
   ['#ffdfab','#fffefe','#fff7e4',1],
   ['#8a55ff','#debaff','#d4a0ff',4],
   ['#15da94','#90ffd5','#57ffb6',5],
   ['#ff293a','#ffa88b','#ff594a',6],
   ['#3466ff','#94bdff','#73aaff',7]
  ]
  const add=(time,x,y,r,palette,kind='peony',launch=true)=>{
   const willow=kind==='willow',salute=kind==='salute',ring=kind==='ring',palm=kind==='palm'
   const count=willow?139:salute?38:ring?86:palm?54:119
   const stars=[],duration=willow?3.38:salute?1.04:ring?1.68:palm?2.32:2.02
   const rotation=Math.random()*tau
   for(let i=0;i<count;i++){
    // Bundle palm stars in nine broad fronds. Peonies project a sphere.
    const a=rotation+(palm?Math.floor(i/6)*tau/9+.049*(Math.random()-.5):tau*(i+.56*Math.random())/count)
    const length=ring?.98+.034*Math.random():willow||palm?.69+.39*Math.random():.14+.91*Math.sqrt(1-Math.random()**2)
    const ux=Math.cos(a)*length,uy=willow?Math.sin(a)*length*.87-.19:Math.sin(a)*length
    const life=duration*(.72+.28*Math.random())
    const fall=willow?.21+Math.random()*.082:ring?.094:.15+Math.random()*.08
    const speed=willow?1.85:palm?2.24:ring?3.8:2.7+Math.random()
    stars.push({ux,uy,life,fall,speed,phase:Math.random()*tau,shift:Math.random()*.052})
   }
   this.shells.push({time,x,y,r,kind,stars,duration,launch,palette:this.palettes[palette]})
  }
  // Separate ignition times let the core open inside a growing outer shell.
  const bouquet=(t,x,y,r,outer,inner)=>{
   add(t,x,y,r,outer)
   add(t+.17,x,y,r*.62,inner,'ring',false)
   add(t+.31,x,y,r*.34,3,'salute',false)
  }
  // A gold crown and two staggered sprays over the clock tower.
  bouquet(.87,0,.44,.345,0,6)
  add(1.23,-.32,.63,.17,5)
  add(1.43,.34,.57,.155,1)
  add(1.62,0,.44,.25,3,'palm',false)
  // Cool double blooms followed by a low fan of champagne crackles.
  bouquet(2.38,-.236,.415,.253,7,1)
  bouquet(2.72,.217,.38,.274,4,0)
  add(3.07,0,.49,.28,0,'palm')
  for(let i=0;i<9;i++)add(3.44+i*.082,(i-4)*.105,.757-.16*Math.sin(i*Math.PI/8),.093,i%2?0:3,'salute')
  add(4.37,0,.35,.373,0,'willow')
  add(4.64,-.35,.53,.154,6)
  add(4.92,.35,.54,.162,5)
  // A blue shell breaks into smaller silver and turquoise clusters.
  add(5.67,0,.46,.318,7)
  add(5.81,0,.46,.18,4,'palm',false)
  for(let i=0;i<8;i++){
   const a=(i+.5)*tau/8
   add(6.22+(i%3)*.074,.31*Math.cos(a),.466+.302*Math.sin(a),.089,i%2?1:3,'salute',false)
  }
  add(6.55,0,.46,.2,0,'ring',false)
  add(7.02,-.282,.38,.244,0,'willow')
  add(7.17,.29,.407,.244,0,'willow')
  bouquet(7.64,.012,.405,.28,6,3)
  // Fan inward, then let a long gold curtain fall behind the building.
  for(let i=0;i<4;i++)for(const side of [-1,1])
   add(8.24+i*.115,side*(.409-.092*i),.72-.099*i,.108,i%2?3:5,'salute')
  add(8.98,0,.32,.404,0,'willow')
  add(9.16,-.324,.49,.184,4)
  add(9.34,.31,.505,.204,1)
  bouquet(9.64,0,.437,.29,0,3)
  add(10.24,-.235,.52,.164,0,'palm')
  add(10.37,.241,.496,.176,0,'palm')
  this.end=Math.max(...this.shells.map(s=>s.time+s.duration))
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
   if(dt<(shell.launch?-.85:0)||dt>duration)continue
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
   const willow=kind==='willow',palm=kind==='palm',ring=kind==='ring'
   const age=dt/duration,flash=Math.exp(-dt*7)
   light(X,Y,radius*1.94,c,flash*.72+.125*(1-age))
   if(dt<.46)light(X,Y,radius*.48,1,flash)
   const drag=willow?.32:palm?.37:ring?.086:.184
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
    const intensity=fade*(.48+.52*twinkle)
    const size=(palm?9:willow?7:ring?8:7.5)*stroke
    light(p.x,p.y,size,c,intensity)
    if((j%3===0||ring)&&twinkle>.32){
     g.globalAlpha=fade*twinkle;g.fillStyle=tip
     g.fillRect(p.x-.68*stroke,p.y-.68*stroke,1.36*stroke,1.36*stroke)
    }
    // A few bright points scintillate as the burning stars slow down.
    if(j%9===0&&twinkle>.82&&dt>.26){
     const span=(twinkle-.82)*23*stroke
     g.globalAlpha=.87*fade;g.fillStyle=core
     g.fillRect(p.x-span,p.y-.35*stroke,span*2,.7*stroke)
     g.fillRect(p.x-.35*stroke,p.y-span,.7*stroke,span*2)
    }
    if(!ring&&j%2===0){
     const n=willow?7:palm?6:3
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
