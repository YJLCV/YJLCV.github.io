/* A rotating point field, projected into a luminous density map. */
class Field{
 constructor(canvas){
  this.canvas=canvas; this.g=canvas.getContext('2d',{alpha:false})
  this.layer=document.createElement('canvas');this.l=this.layer.getContext('2d')
  this.halo=document.createElement('canvas');this.b=this.halo.getContext('2d')
  this.t=0;this.spin=.22;this.v=0;this.k=0;this.dest=0;this.heading=0
  this.sparks=[];this.map=null
  let seed=1984
  const rand=()=>((seed=1664525*seed+1013904223>>>0)/4294967296)
  this.dust=Array.from({length:1260},()=>[rand(),rand(),rand(),rand(),rand()])
  this.specks=Array.from({length:4700},()=>[rand(),rand(),rand(),rand()])
  this.flames=['255,177,76','255,234,192','119,222,236','255,123,75'].map(rgb=>{
   let c=document.createElement('canvas');c.width=c.height=104
   let g=c.getContext('2d'),a=g.createRadialGradient(52,52,0,52,52,52)
   for(let [k,v] of [[0,1],[.042,.98],[.1,.51],[.23,.18],[.49,.053],[.77,.013],[1,0]])a.addColorStop(k,'rgba('+rgb+','+v+')')
   g.fillStyle=a;g.fillRect(0,0,104,104);return c
  })
  const N=31841
  this.N=N;this.p=new Float32Array(N*12)
  for(let i=0;i<N;i++){
   const ind=i*12,branch=i%420,loop=i%8===2
   let h=.042+.947*Math.pow((branch+.4)/420,.68),a=branch*2.399964
   let u=.1+.9*Math.sqrt(rand()),d=Math.pow(h,.84),v=rand()
   let r=(.88+.135*Math.sin(34*branch)+.04*Math.cos(23*branch))*u*d
   let z=(rand()+rand()+rand()-1.5)
   let y=h+.056*d*(z*.67+(u-.49)*1.54+.45*Math.sin(94*branch))-.045*d
   a+=u*.77+z*.16+(.8-u*.61)*(rand()-.5)
   let amp=.22+rand()**3*.83
   if(i%5===0){r*=.42+.82*rand();a=rand()*6.28;y+=.064*z; amp*=.62}
   if(loop){
    let q=rand()
    a=q*26.4+1.36
    r=(1.095+.014*z+.011*Math.sin(q*90))*Math.pow(q,.87)
    y=q+z*.012; amp=.62+rand()*.9
   }
   const p=this.p
   p[ind]=r*Math.cos(a);p[ind+1]=y;p[ind+2]=r*Math.sin(a)
   p[ind+3]=amp;p[ind+4]=v;p[ind+5]=rand()*6.28
   p[ind+6]=(rand()-.5)*2.58;p[ind+7]=(rand()-.5)*1.92;p[ind+8]=(rand()-.5)*1.3
  }
 }
 setLand(raw){
  let v=new Uint16Array(raw)
  if(v.length!==this.N*2)throw Error('Incomplete atlas')
  for(let i=0;i<this.N;i++){
   const a=(v[i*2]/65535*360-180-114.14)*Math.PI/180,b=(.5-v[2*i+1]/65535)*Math.PI
   this.p[i*12+9]=Math.sin(a)*Math.cos(b)
   this.p[i*12+10]=Math.sin(b)
   this.p[i*12+11]=Math.cos(a)*Math.cos(b)
  }
  this.map=true
 }
 resize(w,h,dpr,upper,lower){
  this.w=w;this.h=h
  const dp=Math.min(dpr,2,Math.sqrt(2650000/(w*h)))
  this.canvas.width=Math.round(w*dp);this.canvas.height=Math.round(h*dp)
  this.g.setTransform(dp,0,0,dp,0,0)
  const ht=this.ht=Math.max(80,Math.min((lower-upper)*.813,w*1.27))
  this.cx=w*.5;this.cy=(upper+lower)*.5+ht*.015
  this.top=this.cy-ht*.5; this.base=this.top+ht
  this.rad=Math.min(w*.43,ht*.484)
  this.sp=Math.max(.6,Math.min(1.55,ht/435))
  this.scale=Math.min(dp,1090/ht)
  this.lw=this.layer.width=Math.floor(Math.min(w,ht*1.65)*this.scale)
  this.lh=this.layer.height=Math.floor(ht*1.34*this.scale)
  this.halo.width=Math.ceil(this.lw/18);this.halo.height=Math.ceil(this.lh/18)
  this.bitmap=this.l.createImageData(this.lw,this.lh)
 }
 glow(x,y,sz,c,op){
  if(op<.012||sz<=0)return
  this.g.globalAlpha=Math.min(op,1)
  this.g.drawImage(this.flames[c],x-sz,y-sz,sz*2,sz*2)
 }
 shine(x,y,length,op,col='#fff2cc'){
  if(op<.015)return
  const g=this.g
  g.save();g.translate(x,y);g.fillStyle=col;g.globalAlpha=Math.min(1,op)
  for(let j=0;j<8;j++){
   let a=j%2?.38:(j%4?.78:1)
   g.beginPath();g.moveTo(-.052*length,0);g.lineTo(0,-a*length);g.lineTo(.052*length,0);g.fill();g.rotate(Math.PI*.25)
  }
  g.restore()
 }
 spark(x,y,size=1,n=68){
  for(let i=0;i<n;i++){
   const a=Math.random()*6.284,d=(.08+Math.random()*.45)*this.ht*size
   this.sparks.push({x,y,u:Math.sin(a)*d,v:Math.cos(a)*d,age:0,life:.64+Math.random()*1.44})
  }
  if(this.sparks.length>550)this.sparks.splice(0,this.sparks.length-550)
 }
 atmosphere(t,k){
  const {g,w,h,cx,cy,ht,sp}=this
  g.globalCompositeOperation='source-over';g.globalAlpha=1;g.fillStyle='#030708';g.fillRect(0,0,w,h)
  g.globalCompositeOperation='lighter'
  const a=g.createRadialGradient(cx,cy,0,cx,cy,ht*1.15)
  a.addColorStop(0,'#092627');a.addColorStop(.51,'#041313');a.addColorStop(1,'#000000')
  g.fillStyle=a;g.fillRect(0,0,w,h)
  this.glow(cx,cy+ht*.22,ht*.88,0,.22*(1-k))
  this.glow(cx,cy,ht*.9,2,.24*k)
  for(let i=0;i<this.dust.length;i++){
   const [a,b,c,d,e]=this.dust[i]
   let x=a*w+Math.sin(t*.21+e*13)*8*sp,y=((b+t*(.003+.016*d))%1)*(h+44)-22
   let brightness=(.48+.39*Math.sin(e*15+t*(.48+c)))*(.22+.76*c*c)
   if(y<this.top-ht*.02&&Math.abs(x-cx)<Math.min(ht*.8,w*.42))brightness*=.34
   if(i%13===0){
    this.glow(x,y,(1+15*e*e)*sp,i%3?0:1,brightness*(.46+.43*d))
    if(i%52===0)this.shine(x,y,5*sp*e,brightness)
   }else{
    g.fillStyle=e>.61?'#ffdc9b':'#ecfffc';g.globalAlpha=brightness
    let size=(.3+1.32*c*c)*sp;g.fillRect(x,y,size,size)
   }
  }
  if(k>.001){
   g.save()
   let R=this.rad
   const grad=g.createRadialGradient(cx,cy,0,cx,cy,R*1.16)
   grad.addColorStop(0,'#051c24');grad.addColorStop(.72,'#06202d');grad.addColorStop(.84,'#16536c');grad.addColorStop(.86,'#55a1b1');grad.addColorStop(.871,'#0d394b');grad.addColorStop(1,'#000000')
   g.globalAlpha=k*.72;g.fillStyle=grad;g.fillRect(0,0,w,h)
   g.restore()
  }
  if(k<.99){
   const y0=this.base+ht*.054
   g.save();g.translate(cx,y0);g.scale(1,.069)
   this.glow(0,0,.83*ht,0,.55*(1-k));this.glow(0,0,.29*ht,1,.74*(1-k))
   g.restore()
   for(const [a,b,c,d] of this.specks){
    let radius=ht*(.1+a*a*1.09),angle=6.283*b+t*.074
    let x=cx+Math.cos(angle)*radius,y=y0+Math.sin(angle)*radius*.076+(c-.5)*ht*.025
    g.fillStyle='#ffdb97';g.globalAlpha=(1-k)*(.15+.57*c**3)*(.62+.34*Math.sin(t*2+d*17))*(1-a*a)
    g.fillRect(x,y,(.42+d*2.2)*sp,sp*(.35+d*.69))
   }
  }
 }
 draw(dt){
  this.t+=dt
  const {t,g,cx,cy,ht,sp,rad,p,lw,lh,scale}=this
  this.k+=Math.sign(this.dest-this.k)*Math.min(Math.abs(this.k-this.dest),dt*.59)
  let k=this.k*this.k*(3-2*this.k),explode=Math.sin(k*Math.PI),scatter=explode*explode
  this.v*=Math.exp(-4*dt)
  if(!this.dragging){
   this.spin+=dt*(.246+this.v)
   this.heading+=dt*(this.v-this.heading*1.1)
  }
  this.atmosphere(t,k)
  const ca=Math.cos(this.spin),sa=Math.sin(this.spin),theta=this.heading-.285+Math.sin(t*.275)*.126
  const C=Math.cos(theta),S=Math.sin(theta),cp=.9578,sl=.2874
  const soil=ht*.358, pixels=this.bitmap.data
  pixels.fill(0)
  const sun=[],aa=Math.cos(t*1.9),bb=Math.sin(t*1.9)
  for(let i=0;i<this.N;i++){
   let o=i*12,px=p[o],py=p[o+1],pz=p[o+2]
   let z=pz*ca-px*sa,u=px*ca+pz*sa
   let X=u*soil,Y=(py-.5)*ht+z*ht*.054
   let c=p[o+4],q=p[o+5]
   let tw=Math.sin(q+t*(.82+1.14*c));tw=tw*tw;tw*=tw;tw*=tw
   let a=p[o+3]*(.52+.61*tw)*(.93+.68*z)
   let gr=.51+.43*c,bl=.24+.57*c*c,rr=1.06
   if(i%6===1){gr=.87;bl=.78;rr=.68}
   if(k>0){
    let z2=p[o+11]*C-p[o+9]*S
    let depth=z2*cp+p[o+10]*sl
    let x2=(p[o+9]*C+p[o+11]*S)*rad
    let y2=(z2*sl-p[o+10]*cp)*rad
    X+=(x2-X)*k;Y+=(y2-Y)*k
    a+=((depth<0?.023:(.53+.62*c)*(.69+.33*depth+.24*tw))-a)*k
    if(c<.79){rr+=k*(.42-rr);gr+=k*(.855-gr);bl+=k*(1-bl)}
    if(scatter>0){
     X+=scatter*ht*(p[o+6]*aa-p[o+8]*bb)
     Y+=scatter*ht*p[o+7];a+=scatter*(.25+.22*tw-a)
    }
   }
   let xx=X*scale+lw/2,yy=Y*scale+lh/2
   if(xx<0||xx>=lw-1||yy<0||yy>=lh-1)continue
   let x=xx|0,y=yy|0,fx=xx-x,fy=yy-y,l=(x+y*lw)*4
   let gain=a*267*Math.min(1.75,sp*scale*.82)
   let e=(1-fx)*(1-fy)*gain
   pixels[l]+=rr*e;pixels[l+1]+=gr*e;pixels[l+2]+=bl*e;pixels[l+3]=255
   e=fx*(1-fy)*gain;l+=4
   pixels[l]+=rr*e;pixels[l+1]+=gr*e;pixels[l+2]+=bl*e;pixels[l+3]=255
   l+=(lw-1)*4;e=(1-fx)*fy*gain
   pixels[l]+=rr*e;pixels[l+1]+=gr*e;pixels[l+2]+=bl*e;pixels[l+3]=255
   l+=4;e=fx*fy*gain
   pixels[l]+=rr*e;pixels[l+1]+=gr*e;pixels[l+2]+=bl*e;pixels[l+3]=255
   if(i%64===1&&a>.095&&k<.99)sun.push(cx+X,cy+Y,tw,a,c)
  }
  this.l.putImageData(this.bitmap,0,0)
  this.b.clearRect(0,0,this.halo.width,this.halo.height)
  this.b.drawImage(this.layer,0,0,this.halo.width,this.halo.height)
  const dx=cx-lw/(2*scale),dy=cy-lh/(2*scale)
  g.globalAlpha=1;g.drawImage(this.layer,dx,dy,lw/scale,lh/scale)
  g.globalAlpha=.42;g.drawImage(this.halo,dx,dy,lw/scale,lh/scale)
  if(k<.99){
   for(let j=0;j<sun.length;j+=5){
    const x=sun[j],y=sun[j+1],tw=sun[j+2],v=sun[j+3],c=sun[j+4]
    const power=(1-k)*Math.min(1,1.95*v)
    this.glow(x,y,(4+tw*11+c*8)*sp,c<.75?0:1,power)
    if(tw>.55)this.shine(x,y,(3+6*c)*sp,power*tw)
   }
   this.thread(t,ca,sa,(1-k)**3)
   const f=Math.max(0,1-3*k)
   this.glow(cx,this.top,.26*ht,0,.57*f)
   this.glow(cx,this.top,ht*.093,1,f)
   this.shine(cx,this.top,(.071+.006*Math.cos(t*2))*ht,f)
   g.save();g.translate(cx,this.top);g.scale(1,.028);this.glow(0,0,.34*ht,1,f*.84);g.restore()
  }
  if(k>.5)this.globe(theta,(k-.5)*2)
  for(let i=this.sparks.length-1;i>=0;i--){
   let s=this.sparks[i],j=s.age+=dt
   if(j>s.life){this.sparks.splice(i,1);continue}
   let p=1-Math.exp(-3*j),x=s.x+s.u*p,y=s.y+s.v*p+j*j*ht*.054
   this.glow(x,y,(4+i%10)*sp,i%2,1-j/s.life)
  }
 }
 thread(t,ca,sa,opacity){
  const {g,ht,cx,top}=this
  g.lineWidth=.65*this.sp;g.strokeStyle='#ffe1a0'
  for(let j=0;j<4;j++){
   g.beginPath()
   for(let i=0;i<385;i++){
    let q=i/384,a=q*26.4+1.36+this.spin+j*.013
    let radius=Math.pow(q,.87)*(.391+.003*j)
    let x=cx+Math.cos(a)*ht*radius
    let y=top+ht*(q+.152*radius*Math.sin(a)+j*.0015)
    if(i===0)g.moveTo(x,y);else g.lineTo(x,y)
    if(!j&&i%5===0)this.glow(x,y,ht*.015,0,opacity*(.6+.4*Math.cos(t*2+i)))
   }
   g.globalAlpha=opacity*(j?.15:.64);g.stroke()
  }
 }
 globe(theta,op){
  const {g,cx,cy,rad,t,sp}=this
  g.save();g.translate(cx,cy)
  g.strokeStyle='#abeaff';g.globalAlpha=.17*op;g.lineWidth=.65*sp
  const project=(lat,lon)=>{
    const a=lat*Math.PI/180,b=(lon-114.14)*Math.PI/180+theta
    return [Math.cos(a)*Math.sin(b),.2874*Math.cos(a)*Math.cos(b)-.9578*Math.sin(a),.9578*Math.cos(a)*Math.cos(b)+.2874*Math.sin(a)]
  }
  for(let j=0;j<19;j++){
   let skip=true;g.beginPath()
   for(let i=0;i<=120;i++){
    let [x,y,z]=j<12?project(i*1.5-90,j*30):project((j-15)*20,i*3)
    if(z<0){skip=true;continue}
    if(skip)g.moveTo(x*rad,y*rad);else g.lineTo(x*rad,y*rad)
    skip=false
   }
   g.stroke()
  }
  g.beginPath();g.arc(0,0,rad,0,Math.PI*2);g.stroke()
  let [x,y,z]=project(22.283,114.137)
  if(z>.02){
   x*=rad;y*=rad
   const a=Math.min(1,z*4)*op
   for(let i=0;i<2;i++){
    let f=(t*.58+i*.5)%1
    g.globalAlpha=a*(1-f);g.lineWidth=1.2;g.strokeStyle='#ffcd81'
    g.beginPath();g.arc(x,y,(5+f*31)*sp,0,Math.PI*2);g.stroke()
   }
   this.glow(x,y,44*sp,0,a);this.shine(x,y,12*sp,a)
   g.globalCompositeOperation='source-over';g.globalAlpha=a
   g.font='500 '+Math.max(12,13*sp)+'px Arial, sans-serif';g.textAlign='center'
   g.shadowColor='#000';g.shadowBlur=6;g.lineWidth=4;g.strokeStyle='#061317'
   g.strokeText('Hong Kong',x,y-21*sp);g.fillStyle='#ffedc4';g.fillText('Hong Kong',x,y-21*sp)
  }
  g.restore()
 }
}
