'use strict'
// Sample the lettering once. Each point has its own path into the script
// and its own velocity as the burst breaks apart. The stencil is typeset
// in Great Vibes by the Great Vibes Project (SIL OFL).
const skyScript=new Image()
const lettering=[]
skyScript.onload=()=>{
 const canvas=document.createElement('canvas')
 canvas.width=380;canvas.height=220
 const ctx=canvas.getContext('2d')
 ctx.drawImage(skyScript,0,0,380,220)
 const rgba=ctx.getImageData(0,0,380,220).data
 for(let y=1;y<220;y+=2)for(let x=1;x<380;x+=2){
  const i=4*(y*380+x)
  if(Math.max(rgba[i+3],rgba[i-1],rgba[i-1517])<68)continue
  const a=Math.random()*Math.PI*2,v=.045+.29*Math.random()**2
  lettering.push({
   x:(x+Math.random()-.5)/380-.5,y:(y+Math.random()-.5-110)/380,
   vx:Math.cos(a)*v,vy:Math.sin(a)*v,
   phase:a,delay:Math.random()*.23,glint:Math.random()
  })
 }
}
skyScript.src='noel.png?v=spark24'

// A rolling score: schedule only nearby cues, even after a long background pause.
class FireworkShow{
 constructor(){
  this.shells=[]
  this.next=0
  this.letterPeriod=3
  this.period=2*this.letterPeriod
  // The last ember fades at 3.86 on the lettering timeline.
  this.letterRate=3.9/this.letterPeriod
  this.lastExtra=-10
  this.colors=[
   ['#ff9e26','#ffe399','#fff8da'],['#ffdda6','#fff6e6','#ffffff'],
   ['#1cbfff','#4dfbff','#d3ffff'],['#ff5427','#ff9e42','#fff6ab'],
   ['#9452ff','#d090ff','#f6dcff'],['#08bc87','#40ffc6','#ceffeb'],
   ['#fc1946','#ff5369','#fff1c2'],['#2555ff','#5d99ff','#bbebff']
  ]
  this.pairs=[[0,6,1],[7,2,0],[4,1,2],[6,0,5],[2,4,1],[5,0,1],[4,6,0],[0,7,3]]
 }
 layout(){
  this.top=document.querySelector('header').getBoundingClientRect().bottom+3
  this.span=Math.min(scene.w,scene.ht*2)
  this.height=scene.cy+scene.ht*(phase==='party'?.11:.01)-this.top
  this.radius=Math.min(this.span,this.height*1.16)
 }
 // All stars have a launch vector and depth. Drag slows the expansion
 // while gravity continues to pull the trails down after they burn out.
 shell(time,x,y,r,color,shape='bloom',launch=true){
  const [count,life,speed,gravity,tail]={
   bloom:[148,2.1,3.25,.13,.24],willow:[135,3.5,1.85,.185,.63],
   orbit:[106,2.12,3.1,.052,.13],ring:[92,1.79,3.48,.067,.11],
   flash:[37,1.12,4.62,.14,.17],palm:[72,2.44,2.46,.13,.46],
   spiral:[164,2.65,2.61,.065,.23],snow:[180,2.42,2.9,.058,.15],
   star:[120,2.22,3.18,.061,.15],dahlia:[155,2.34,2.66,.095,.29],
   comet:[62,2.25,2.26,.18,.54]
  }[shape]
  const stars=[],rand=Math.random,rotation=rand()*tau
  const tilt=(rand()-.5)*1.35
  for(let i=0;i<count;i++){
   let a=rotation+tau*(i+.38*rand())/count
   let depth=rand()*2-1,len=Math.sqrt(1-depth*depth)*(.9+rand()*.13)
   let u=Math.cos(a)*len,v=Math.sin(a)*len
   let delay=rand()*.05,twist=0
   if(shape==='willow'||shape==='palm'){
    if(shape==='palm')a=rotation+Math.floor(i/6)*tau/12+rand()*.058
    len=.72+.34*rand()
    u=Math.cos(a)*len;v=Math.sin(a)*len*.88-.16
   }else if(shape==='orbit'||shape==='ring'){
    const angle=shape==='orbit'?tilt:0
    const dx=Math.cos(a),dy=Math.sin(a)*(shape==='orbit'?.32:1)
    u=dx*Math.cos(angle)-dy*Math.sin(angle)
    v=dy*Math.cos(angle)+dx*Math.sin(angle)
    depth=Math.sin(a)
   }else if(shape==='spiral'){
    const q=(i%41)/40
    a=rotation+Math.floor(i/41)*tau/4+q*2.76
    u=Math.cos(a)*(.17+.84*q);v=Math.sin(a)*(.17+.84*q)
    delay=.26*q;twist=.59
   }else if(shape==='snow'){
    a=Math.floor(i/30)*tau/6-Math.PI/2
    const k=i%30
    const branch=k<14?0:k<22?.42:.67
    const n=k<14?(k+1)/14:(k%2?1:-1)*(.07+.055*(Math.floor((k-14)%8/2)))
    const along=branch?branch+Math.abs(n)*.84:n,across=branch?n*.8:0
    u=along*Math.cos(a)-across*Math.sin(a)
    v=along*Math.sin(a)+across*Math.cos(a)
   }else if(shape==='star'){
    const pt=Math.floor(i/12),q=i%12/12
    a=pt*tau/10-Math.PI/2
    const outer=pt%2?.45:1
    u=Math.cos(a)*outer*(1-q)+Math.cos(a+tau/10)*(1.45-outer)*q
    v=Math.sin(a)*outer*(1-q)+Math.sin(a+tau/10)*(1.45-outer)*q
   }else if(shape==='dahlia'){
    len=.47+.53*Math.abs(Math.sin(5*a+rotation))**.78
    u=Math.cos(a)*len;v=Math.sin(a)*len;twist=-.19
   }else if(shape==='comet'){
    a=(Math.floor(i/9)-3)*.334+rand()*.052
    u=Math.sin(a)*(.82+.23*rand());v=-Math.cos(a)*(.91+.21*rand())
    delay=Math.abs(a)*.29
   }
   const exact=['star','snow','ring','orbit','spiral','dahlia'].includes(shape)
   stars.push({u,v,depth,delay,twist,phase:tau*rand(),life:life*(.78+.22*rand()),
    speed:speed*(exact?1:.83+.3*rand()),gravity:gravity*(exact?1:.8+.4*rand())})
  }
  this.shells.push({time,x,y,r,color,shape,life,tail,stars,launch})
 }
 cue(n){
  const t=n*this.period
  const [a,b,c]=this.pairs[(n+Math.floor(n/8)*3)%8]
  const side=Math.random()<.5?-1:1
  // Divide the main shells between two greetings. Keep the centre clear
  // once each word has formed, without speeding up the flight of the sparks.
  const fire=(dt,x,y,r,color,kind,launch)=>{
   const short=dt>2.8&&kind==='willow'
   const beat=dt>=2?1:0
   this.shell(t+beat*this.letterPeriod+(dt-2*beat)*.55,side*x,y,short?r*.83:r,color,short?'palm':kind,launch)
  }
  const pair=(dt,x,y,r,col,shape,lag=.12)=>{
   fire(dt,-x,y,r,col,shape);fire(dt+lag,x,y,r,col,shape)
  }
  const satellites=(dt,color,num)=>{
   for(let i=0;i<num;i++){
    const q=tau*(i+.5)/num
    fire(dt+.045*(i%3),.31*Math.cos(q),.445+.28*Math.sin(q),.077,color,'flash',false)
   }
  }
  const fan=(dt,col,inner)=>{
   for(let i=0;i<5;i++)pair(dt+.13*i,.42-i*.088,.72-.084*i,.096,i%2?col:inner,'flash',.032)
  }
  // Outriders echo the main shell in a softer, contrasting colour.
  const offset=(Math.random()-.5)*.07
  const size=.337+Math.random()*.035
  for(let beat=0;beat<2;beat++)this.flourish(2*n+beat,b,c)
  switch(n%8){
   case 0:
    fire(.36,0,.43,size,a,'bloom',n!==0)
    fire(.56,0,.43,size*.74,b,'ring',false)
    fire(.77,0,.43,size*.51,c,'palm',false)
    pair(1.23,.345,.61,.158,5,'bloom')
    satellites(1.56,0,9)
    fire(2.27,-.228,.406,.265,6,'willow')
    fire(2.51,.219,.402,.268,0,'willow')
    fire(3.14,0,.44,.233,c,'star')
    fan(3.67,3,0)
    break
   case 1:
    fire(.24,0,.43,size,b,'orbit')
    fire(.39,0,.43,.198,a)
    fire(.58,0,.43,.126,c,'ring',false)
    pair(.95,.358,.49,.112,a,'bloom')
    pair(1.27,.32,.55,.16,c,'palm')
    fire(2.23,offset,.435,size,a,'spiral')
    fire(2.63,offset,.435,.27,b,'spiral',false)
    fire(3.23,offset,.435,.142,1,'flash',false)
    pair(3.85,.26,.59,.19,c,'bloom')
    break
   case 2:
    fire(.28,0,.42,.312,1,'snow')
    fire(.46,0,.42,.345,2,'ring',false)
    satellites(1.21,4,6)
    pair(.72,.37,.62,.138,7,'palm')
    pair(2.12,.232,.39,.24,7,'dahlia')
    pair(2.33,.232,.39,.145,2,'ring')
    pair(2.59,.232,.39,.105,1,'flash')
    fire(3.11,0,.79,.39,1,'comet')
    fire(3.91,0,.37,.216,4)
    break
   case 3:
    pair(.34,.239,.46,.247,a,'palm')
    pair(.65,.239,.46,.133,b,'bloom')
    fire(1.48,0,.39,size,c,'dahlia')
    fire(1.71,0,.39,.188,b,'bloom',false)
    satellites(2.35,1,10)
    fire(3.13,0,.32,.382,0,'willow')
    pair(3.69,.32,.62,.152,a,'ring')
    break
   case 4:
    fan(.16,a,1)
    fire(1.15,0,.46,.347,b,'spiral')
    fire(1.37,0,.46,.231,c,'dahlia',false)
    fire(2.28,-.241,.36,.206,2)
    fire(2.59,.236,.42,.219,4)
    pair(3.32,.326,.82,.232,0,'comet')
    fire(3.82,0,.44,.239,1,'bloom')
    break
   case 5:
    fire(.31,0,.45,size,a,'ring')
    fire(.52,0,.45,size*.79,b,'star',false)
    fire(.78,0,.45,.107,c,'flash',false)
    pair(.73,.351,.57,.131,0,'willow')
    pair(1.4,.34,.51,.154,6,'palm')
    fire(2.15,-.23,.43,.257,b,'orbit')
    fire(2.28,-.23,.43,.154,a)
    fire(2.62,.219,.41,.26,c,'orbit')
    fire(2.76,.219,.41,.158,4)
    fire(3.62,0,.4,size,0,'dahlia')
    break
   case 6:
    pair(.24,.245,.43,.245,a,'spiral')
    pair(.59,.245,.43,.139,c,'bloom')
    fire(1.62,0,.43,size,b)
    satellites(2.26,0,12)
    fire(2.8,0,.44,.246,1,'snow')
    pair(3.69,.31,.43,.201,2,'willow')
    break
   case 7:
    fire(.24,0,.35,.377,0,'willow')
    pair(.7,.32,.45,.185,3,'palm')
    pair(1.31,.21,.418,.215,b,'bloom')
    fire(1.89,0,.76,.418,c,'comet')
    fire(2.56,0,.38,size,0,'palm')
    fire(2.84,0,.38,.235,6,'bloom',false)
    satellites(3.23,1,10)
    pair(3.89,.317,.53,.19,0,'willow')
  }
 }
 flourish(n,b,c){
  const t=n*this.letterPeriod
  const bracket=(dt,x,y,r,color,shape,lag=.14)=>{
   for(const s of [-1,1])this.shell(t+(dt+(s>0?lag:0))/this.letterRate,s*x,y,r,color,shape,false)
  }
  const motif=n%5
  if(motif===0){
   bracket(.45,.39,.32,.105,0,'flash')
   bracket(1.55,.392,.27,.123,2,'palm')
   bracket(2.35,.401,.266,.079,1,'ring')
  }else if(motif===1){
   bracket(.26,.397,.46,.156,4,'dahlia',0)
   bracket(1.44,.389,.255,.118,6,'bloom')
   bracket(2.09,.378,.268,.089,0,'palm')
  }else if(motif===2){
   bracket(.21,.345,.22,.127,7,'palm')
   bracket(1.59,.384,.258,.104,2,'snow')
   bracket(1.77,.384,.258,.131,1,'ring')
  }else if(motif===3){
   bracket(.29,.33,.807,.208,0,'comet')
   bracket(1.68,.398,.262,.112,5,'spiral')
   bracket(2.23,.4,.263,.069,1,'flash')
  }else{
   this.shell(t+.24/this.letterRate,0,.445,.224,0,'bloom')
   bracket(1.33,.4,.265,.102,3,'dahlia')
   bracket(2.14,.404,.278,.123,4,'bloom')
  }
  if(n%2)bracket(2.85,.345,.81,.128,b,'comet')
  else bracket(1.94,.379,.82,.089,c,'flash')
 }
 encore(t){
  if(t-this.lastExtra<1.55)return
  this.lastExtra=t
  const colors=this.pairs[Math.floor(Math.random()*this.pairs.length)]
  for(const side of [-1,1])this.shell(t+.06,side*.304,.69,.21,colors[0],'comet',false)
  this.shell(t+.39,0,.414,.31,colors[1],'palm',false)
  this.shell(t+.54,0,.414,.185,colors[2],'ring',false)
 }
 script(t,mode,light){
  if(t<0||!lettering.length)return
  const size=Math.min(this.radius*.90,this.span*.78)
  const k=size/380,cx=scene.cx,cy=this.top+this.height*.448
  const clamp=x=>Math.min(1,Math.max(0,x))
  const fade=clamp((t-1.53)*4)*clamp((3.26-t)*4)
  if(fade>0){
   // Soften only the shells behind the lettering while the words are lit.
   g.save()
   g.translate(cx,cy)
   g.scale(size,size*.62)
   const shade=g.createRadialGradient(0,0,.24,0,0,.59)
   shade.addColorStop(0,'#000');shade.addColorStop(1,'transparent')
   g.globalCompositeOperation='destination-out'
   g.globalAlpha=.62*fade
   g.fillStyle=shade
   g.fillRect(-.6,-.6,1.2,1.2)
   g.restore()
   g.globalAlpha=(reduce?.94:.5)*fade
   g.drawImage(skyScript,cx-size/2,cy-110*k,size,k*220)
  }
  if(reduce)return
  const sweep=(t-1.49)*.75-.58
  const colors=[['#fff1b7','#ffb343',0],['#fff2e1','#ff9572',3],
   ['#f2ffff','#81ddff',2],['#ffefa9','#ffbd58',0],['#fff1df','#f7b6ff',4]][mode]
  const [hot,edge,hue]=colors
  for(const p of lettering){
   const row=p.y<.009?0:1
   const side=p.x<0?-1:1
   let u,x=p.x,y=p.y
   if(mode===0){
    // Two comets sweep along the words, the second a beat behind.
    const travel=row?p.x+.48:p.x*1.42+.48
    u=clamp((t-.06-.43*row-.86*travel-.32*p.delay)/.29)
    if(!u)continue
    const q=(1-u)**2
    x+=q*(.065+p.vx*.25)
    y+=q*((row?.148:-.14)-p.y+p.vy*.34)
   }else if(mode===1){
    // Opposite fireworks send two streams across one another.
    u=clamp((t-.16-p.delay-.16*Math.abs(p.x))/1.15)
    if(!u)continue
    const q=(1-u)**2*(1+2*u)
    x+=q*(-side*.51-p.x)
    y+=q*(p.vy*.26-p.y)+side*.18*Math.sin(Math.PI*u)
   }else if(mode===2){
    // Ice crystals drift down in a wave and freeze into the letters.
    u=clamp((t-.14-p.delay-.56*(p.y+.29)-.13*p.x)/.99)
    if(!u)continue
    const q=(1-u)**1.7
    x+=q*(p.vx*.48+.085*Math.sin(p.phase+4*u))
    y-=q*(p.y+.55+p.glint*.12)
   }else if(mode===3){
    // A champagne fountain rises from the clock tower and splits overhead.
    u=clamp((t-.03-p.delay*1.65-.19*row)/1.03)
    if(!u)continue
    const q=1-u
    x=p.x*(1-q*q)+p.vx*q*u*.76
    y=q*q*.53+2*q*u*(-.32+p.vy*.39)+u*u*p.y
   }else{
    // A single expanding shell opens from the centre in a curled spray.
    u=clamp((t-.15-p.delay*1.5)/1.07)
    if(!u)continue
    const q=(1-u)**2,angle=q*2.42
    x=(p.x*Math.cos(angle)-p.y*Math.sin(angle))*(1-q)+p.vx*q*u
    y=(p.x*Math.sin(angle)+p.y*Math.cos(angle))*(1-q)+p.vy*q*u
   }
   const scatter=clamp((t-2.93-p.delay)/.7)
   const alpha=Math.min(u*2.1,1-scatter)
   if(alpha<=0)continue
   const shimmer=.5+.5*Math.cos(t*7+p.phase*11)
   x=cx+size*(x+p.vx*scatter)
   y=cy+size*(y+p.vy*scatter+(mode===2?.55:.34)*scatter**2)
   const beam=mode===0&&t<1.55?Math.sin(u*Math.PI):Math.exp(-((p.x-sweep)**2)*260)
   const r=k*(.52+.48*shimmer+.33*beam)
   g.fillStyle=p.glint>.54?hot:edge
   g.globalAlpha=alpha*(.55+.45*shimmer)
   g.fillRect(x-r,y-r,r*2,r*2)
   if(p.glint>.74)light(x,y,k*(8+6*shimmer),hue,alpha*(.32+.36*shimmer+.32*beam))
   if(p.glint>.982&&shimmer>.64){
    const d=k*(shimmer-.64)*(19+beam*24)
    g.fillStyle='#fffde1';g.globalAlpha=alpha*.93
    g.fillRect(x-d,y-.46*k,d*2,.92*k);g.fillRect(x-.46*k,y-d,.92*k,d*2)
   }
  }
  if(mode===0){
   for(let row=0;row<2;row++){
    const q=(t-.15-.43*row)/.86
    if(q<0||q>1)continue
    const x=cx+size*(q-.48)/(row?1:1.42)
    const y=cy+size*((row?.149:-.143)+.019*Math.sin(q*16))
    light(x,y,size*.118,0,Math.sin(q*Math.PI))
    light(x,y,size*.048,1,Math.sin(q*Math.PI))
   }
  }
 }
 draw(t){
  const {w,h,cx,ht,tower}=scene,top=this.top,D=this.span,B=this.height,R=this.radius
  // Do not accumulate particles or play missed cues after a hidden tab resumes.
  this.next=Math.max(this.next,Math.floor(t/this.period)-1)
  while(this.next*this.period<t+1)this.cue(this.next++)
  this.shells=this.shells.filter(s=>s.time+s.life+.32>=t)
  g.clearRect(0,0,w,h)
  g.save();g.globalCompositeOperation='lighter';g.lineCap='round'
  const unit=Math.min(1.85,Math.max(.72,R/367))
  const light=(x,y,r,c,a)=>{
   if(a<.012)return
   g.globalAlpha=Math.min(1,a)
   g.drawImage(scene.flames[c],x-r,y-r,r*2,r*2)
  }
  for(const shell of this.shells){
   const {time,x,y,r,shape,stars,life,tail,color}=shell
   const dt=t-time
   if(dt<(shell.launch?-.79:0))continue
   const X=cx+x*D,Y=top+y*B,radius=R*r
   const [base,hot,tip]=this.colors[color]
   if(reduce){
    if(dt>0)light(X,Y,radius,color,Math.sin(Math.PI*dt/life)*.74)
    continue
   }
   if(dt<0){
    const target=top+B+ht*.16,dx=D*(.7*x+(time%1-.5)*.24)
    for(let j=0;j<23;j++){
     const q=-dt/.79+.008*j
     if(q>1)break
     const alpha=1-j/23
     const xx=X-dx*q+Math.sin(5*q)*radius*.045,yy=Y+(target-Y)*q**1.52
     light(xx,yy,(j?5:18)*unit,j?0:1,alpha)
     if(j%2)light(xx+Math.sin(j*45+t*9)*3,yy+4,3*unit,1,.67*alpha)
    }
    continue
   }
   const age=dt/life,flash=Math.exp(-dt*8)
   const long=shape==='willow'||shape==='comet'||shape==='palm'
   const fine=shape==='snow'||shape==='ring'||shape==='orbit'||shape==='star'||shape==='spiral'
   light(X,Y,radius*2.18,color,.76*flash+.2*(1-age))
   if(r>.15&&age<.9){
    // Slow, diffuse clouds catch light as the outer shell opens.
    for(let j=0;j<9;j++){
     const star=stars[j*7],d=radius*(.22+.45*age)
     light(X+d*star.u,Y+d*star.v+age*age*radius*.24,radius*(.68+age*.6),color,.086*Math.sin(age*3.49))
    }
   }
   if(dt<.65){
    light(X,Y,radius*.52,1,flash)
    g.save();g.translate(X,Y);g.scale(1,.035)
    light(0,0,radius*1.38,color,.85*flash);g.restore()
   }
   // Project the burst through a shallow perspective. The head and each
   // ember are sampled on the same trajectory, at different burn times.
   const seg=long?10:fine?3:5
   const step=tail/seg
   const fade=Math.max(0,Math.min(1,(1.04-age)*2.75))
   const trails=shell.trails??=new Float32Array(stars.length*(seg+1)*2)
   for(let j=0;j<stars.length;j++){
    const p=stars[j],a=dt-p.delay
    p.live=a>=0&&a<p.life
    if(!p.live)continue
    const size=radius*(1+p.depth*(fine?.014:.078))
    let idx=2*j*(seg+1)
    for(let k=0;k<=seg;k++){
     const q=Math.max(0,a-k*step)
     const len=size*(1-Math.exp(-p.speed*q))
     let u=p.u,v=p.v
     if(p.twist){
      const angle=p.twist*q,cos=Math.cos(angle),sin=Math.sin(angle)
      u=p.u*cos-p.v*sin;v=p.u*sin+p.v*cos
     }
     const drift=long?Math.sin(p.phase+q*3.2)*q*unit:0
     trails[idx++]=X+u*len+drift
     trails[idx++]=Y+v*len+size*p.gravity*q*q
    }
   }
   for(let layer=0;layer<3;layer++){
    g.lineWidth=unit*(layer===0?2.05:layer===1?.98:.8)
    g.globalAlpha=fade*(layer===0?.094:layer===1?.43:.91)*(fine?.68:1)
    g.strokeStyle=layer===2?hot:base
    g.beginPath()
    const end=layer===0?seg:layer===1?Math.ceil(seg*.58):1
    for(let j=0;j<stars.length;j++){
     if(!stars[j].live)continue
     let idx=2*j*(seg+1)
     g.moveTo(trails[idx],trails[idx+1])
     for(let k=0;k<end;k++){idx+=2;g.lineTo(trails[idx],trails[idx+1])}
    }
    g.stroke()
   }
   for(let j=0;j<stars.length;j++){
    const p=stars[j]
    if(!p.live)continue
    const idx=2*j*(seg+1),px=trails[idx],py=trails[idx+1]
    const sparkle=.5+.5*Math.sin((14+p.depth*4)*dt+p.phase)
    const strength=Math.min(1,(p.life-dt+p.delay)*3.6)*(.52+.48*sparkle)
    const size=(long?11:fine?8.5:9.5)*unit*(1+.17*p.depth)
    // From colored stars to pale, twinkling magnesium points at the tips.
    const burn=age>.45&&j%3===0?1:color
    light(px,py,size,burn,strength)
    g.fillStyle=tip;g.globalAlpha=strength
    const dot=unit*(.59+.22*sparkle)
    g.fillRect(px-dot,py-dot,2*dot,2*dot)
    if(j%8===0&&sparkle>.77&&dt>.22){
     const ray=(sparkle-.77)*25*unit
     g.globalAlpha=.87*strength
     g.fillRect(px-ray,py-.33*unit,ray*2,.66*unit)
     g.fillRect(px-.33*unit,py-ray,.66*unit,ray*2)
    }
    // Individual stars split at different heights, scattering micro-stars
    // along curling ballistic arcs. Delayed ignition keeps the sky alive.
    if(r>.118&&j%(fine?4:3)===0){
     const q=dt-p.delay-(.33+p.phase*.108)
     if(q>0&&q<.92){
      const spread=radius*(fine?.083:.163)*(1-Math.exp(-3.7*q))
      const ignite=Math.min(1,q*18)*(1-q/.92)
      for(let k=0;k<7;k++){
       const angle=p.phase+k*2.4
       const dx=Math.sin(angle)*spread*(.46+.085*k),dy=Math.cos(angle)*spread
       const xx=px+dx,yy=py+dy+radius*q*q*.14
       const twinkle=.5+.5*Math.sin(angle*3+q*22)
       const glow=ignite*(.25+.75*twinkle)
       if(k%2===0)light(xx,yy,(5+3*twinkle)*unit,j%2?color:0,glow)
       g.globalAlpha=glow;g.fillStyle=k%2?tip:'#fff6dc'
       g.fillRect(xx,yy,unit*1.26,unit*1.26)
      }
     }
    }
    if(!fine&&j%2===0){
     for(let k=1;k<=seg;k++){
      if(dt-p.delay<step*k)break
      const q=idx+2*k
      const dust=.5+.5*Math.sin(p.phase+k*7+t*11)
      g.globalAlpha=(1-k/(seg+1))*strength*dust
      g.fillRect(trails[q]+Math.sin(k+p.phase)*2.2,trails[q+1]+1.6*Math.cos(k+p.phase),unit*1.3,unit*1.3)
     }
    }
   }
  }
  this.script((t%this.letterPeriod)*this.letterRate,Math.floor(t/this.letterPeriod)%5,light)
  // Only the sky is illuminated. Follow the live 3D roofline through zoom
  // and rotation rather than drawing launch trails over the clock or facade.
  if(tower?.unit){
   const u=tower.unit/4.65,z=tower.depth
   g.globalCompositeOperation='destination-out';g.globalAlpha=1
   g.fillStyle='#000';g.beginPath()
   for(let i=0;i<584;i++){
    let j=0
    while(j<400&&z[i+j*584]===-100)j++
    if(j<400)g.rect(cx+(i-292)*u-.4,tower.y+(j-200)*u,u+1,h)
   }
   g.fill()
  }
  g.globalCompositeOperation='destination-in';g.globalAlpha=1
  const mask=g.createLinearGradient(0,top-2,0,top+B+ht*.17)
  mask.addColorStop(0,'transparent');mask.addColorStop(.106,'#000')
  mask.addColorStop(.77,'#000');mask.addColorStop(1,'transparent')
  g.fillStyle=mask;g.fillRect(0,0,w,h)
  g.restore()
 }
}
