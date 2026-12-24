/* A rotating point field, projected into a luminous density map. */
class Field{
 static get duration(){return 6.2}
 constructor(canvas){
  this.canvas=canvas; this.g=canvas.getContext('2d',{alpha:false})
  this.layer=document.createElement('canvas');this.l=this.layer.getContext('2d')
  this.halo=document.createElement('canvas');this.b=this.halo.getContext('2d')
  this.initialTime=matchMedia('(prefers-reduced-motion:reduce)').matches?4.4:0
  this.opening=this.initialTime
  this.t=0;this.spin=.22;this.v=0;this.k=0;this.dest=0;this.heading=0
  this.sparks=[];this.party=0;this.yaw=.76
  let seed=1984
  const rand=()=>((seed=1664525*seed+1013904223>>>0)/4294967296)
  this.dust=Array.from({length:1260},()=>[rand(),rand(),rand(),rand(),rand()])
  this.specks=Array.from({length:4700},()=>[rand(),rand(),rand(),rand()])
  this.flames=['255,177,76','255,234,192','119,222,236','255,123,75','152,104,255','61,255,174','255,55,65','70,152,255'].map(rgb=>{
   let c=document.createElement('canvas');c.width=c.height=104
   let g=c.getContext('2d'),a=g.createRadialGradient(52,52,0,52,52,52)
   for(let [k,v] of [[0,1],[.042,.98],[.1,.51],[.23,.18],[.49,.053],[.77,.013],[1,0]])a.addColorStop(k,'rgba('+rgb+','+v+')')
   g.fillStyle=a;g.fillRect(0,0,104,104);return c
  })
  this.N=74880
  this.p=new Float32Array(this.N*12)
  this.fir=new Fir(this,rand)
  this.star=new Starfall(rand)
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
  this.lw=this.layer.width=Math.floor(Math.min(w,ht*(this.tower?3.2:1.65))*this.scale)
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
  a.addColorStop(0,'#062324');a.addColorStop(.51,'#031111');a.addColorStop(1,'#000000')
  g.fillStyle=a;g.fillRect(0,0,w,h)
  this.glow(cx,cy+ht*.22,ht*.88,0,.22*(1-k))
  this.glow(cx,cy+ht*.1,ht*.95,0,.14*k)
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
  {
   const y0=this.base+ht*.054
   const floor=Math.min(1,Math.max(0,(this.opening-.62)/1.05))
   g.save();g.translate(cx,y0);g.scale(1,.069)
   this.glow(0,0,.83*ht,0,.55*(1-k)*floor);this.glow(0,0,.29*ht,1,.74*(1-k)*floor)
   g.restore()
   for(const [a,b,c,d] of this.specks){
    let radius=ht*(.1+a*a*1.09),angle=6.283*b+t*.074
    let x=cx+Math.cos(angle)*radius,y=y0+Math.sin(angle)*radius*.076+(c-.5)*ht*.025
    g.fillStyle='#ffdb97';g.globalAlpha=floor*(1-k)*(.15+.57*c**3)*(.62+.34*Math.sin(t*2+d*17))*(1-a*a)
    g.fillRect(x,y,(.42+d*2.2)*sp,sp*(.35+d*.69))
   }
  }
 }
 draw(dt,elapsed=dt){
  this.opening=Math.min(Field.duration,this.opening+elapsed)
  if(this.opening===Field.duration)this.manualIntro=false
  const opening=this.opening,flight=this.fir.flight
  this.t+=dt
  const {t,g,cx,cy,ht,sp,rad,p,lw,lh,scale}=this
  if(!this.tower)this.dest=0
  if(opening>=Field.duration)this.k+=Math.sign(this.dest-this.k)*Math.min(Math.abs(this.k-this.dest),dt*.59)
  let k=this.k*this.k*(3-2*this.k),explode=Math.sin(k*Math.PI),scatter=explode*explode
  this.v*=Math.exp(-4*dt)
  if(!this.dragging){
   this.spin+=dt*(.165+this.v+.76*Math.max(0,1-opening/4.42))
   this.heading+=dt*(this.v-this.heading*1.1)
  }
  this.atmosphere(t,k)
  const ca=Math.cos(this.spin),sa=Math.sin(this.spin)
  if(!this.dragging)this.yaw+=this.v*dt*.7
  const drift=this.viewer?.step(elapsed)??Math.sin(t*.265)*.15
  const theta=this.yaw+drift,C=Math.cos(theta),S=Math.sin(theta)
  if(k>0)this.tower.view(theta,this)
  const unit=this.tower?.unit,towerY=this.tower?.y
  if(k>.25){
   const ground=towerY+unit*23.1
   g.save();g.translate(cx,ground);g.scale(1,.09)
   this.glow(0,0,unit*66,0,k*.48);this.glow(0,0,unit*30,1,k*.23);g.restore()
   g.fillStyle='#ffcf82'
   for(const [a,b,c,d] of this.specks){
    const r=unit*(6+62*a*a),th=6.283*b+t*.048
    const x=cx+Math.cos(th)*r,y=ground+Math.sin(th)*r*.095+(d-.5)*unit*3
    g.globalAlpha=k*k*(1-a*a)*(.11+.45*c*c)*(.68+.32*Math.sin(2*t+b*6))
    g.fillRect(x,y,(.48+1.84*c)*sp,.76*sp)
   }
  }
  if(k<.6)this.fir.foliage(this,ca,sa,(1-k/.6)**2)
  const soil=ht*.358, pixels=this.bitmap.data
  pixels.fill(0)
  const sun=[],aa=Math.cos(t*1.9),bb=Math.sin(t*1.9)
  if(k<1&&opening>.78)for(let i=0;i<this.N;i++){
   let o=i*12,px=p[o],py=p[o+1],pz=p[o+2]
   let z=pz*ca-px*sa,u=px*ca+pz*sa
   let X=u*soil*(1+.094*z),Y=ht*((py-.5)+z*(.052+.045*(py-.5)))
   let c=p[o+4],q=p[o+5]
   let tw=Math.sin(q+t*(.82+1.14*c));tw=tw*tw;tw*=tw;tw*=tw
   const facing=Math.min(1,Math.max(0,.53+1.14*z/(py+.043)))
   let a=p[o+3]*(.57+1.21*tw)*(.23+.88*facing)
   let rr=1.14,gr=.61+.3*(1-c),bl=.22+.4*(1-c)
   if(c<.43){rr=.21+c;gr=.7+.19*c;bl=.28+.31*c}
   else if(c<.64){rr=.89;gr=.95;bl=.93}
   if(opening<5.2){
    const j=i*5,s=Math.min(1,(opening-flight[j])*flight[j+4])
    if(s<=0)continue
    if(s<1){
     // Inward flight curls around the 3D branch before settling onto it.
     const loose=(1-s)*(1-s),curl=Math.sin(s*Math.PI)
     const angle=flight[j+2]+loose*3.4
     const radius=flight[j+1]*loose
     X+=ht*radius*Math.cos(angle)
     Y+=ht*(loose*flight[j+3]+radius*Math.sin(angle)*.27+.066*curl)
     a=(a*s+(.13+.19*tw+.12*flight[j+1])*curl)*Math.min(1,s*4)
     rr+=(1.12-rr)*curl;gr+=(.74-gr)*curl;bl+=(.29-bl)*curl
    }
   }
   if(opening>4.32&&opening<5.96){
    const dist=(py-(opening-4.42)*.84)*13
    const wave=1/(1+dist*dist)
    a*=1+1.46*wave;rr+=wave*.76;gr+=wave*.18
   }
   if(k>0){
    const z2=p[o+11]*C-p[o+9]*S
    const x2=(p[o+9]*C+p[o+11]*S)*unit
    const y2=(this.tower.mid-p[o+10]+z2*this.tower.tilt)*unit+towerY-cy
    X+=(x2-X)*k;Y+=(y2-Y)*k
    a+=((.27+.24*tw)*(1-k)-a)*k
    rr+=(1.12-rr)*k;gr+=(.58+c*.34-gr)*k;bl+=(.21+c*c*.51-bl)*k
    if(scatter>0){
     X+=scatter*ht*(p[o+6]*aa-p[o+8]*bb)
     Y+=scatter*ht*p[o+7];a+=scatter*(.25+.22*tw-a)
    }
   }
   let xx=X*scale+lw/2,yy=Y*scale+lh/2
   if(xx<0||xx>=lw-1||yy<0||yy>=lh-1)continue
   let x=xx|0,y=yy|0,fx=xx-x,fy=yy-y,l=(x+y*lw)*4
   let gain=a*232*Math.min(2.8,(sp*scale)**1.55*.71)
   let e=(1-fx)*(1-fy)*gain
   pixels[l]+=rr*e;pixels[l+1]+=gr*e;pixels[l+2]+=bl*e;pixels[l+3]=255
   e=fx*(1-fy)*gain;l+=4
   pixels[l]+=rr*e;pixels[l+1]+=gr*e;pixels[l+2]+=bl*e;pixels[l+3]=255
   l+=(lw-1)*4;e=(1-fx)*fy*gain
   pixels[l]+=rr*e;pixels[l+1]+=gr*e;pixels[l+2]+=bl*e;pixels[l+3]=255
   l+=4;e=fx*fy*gain
   pixels[l]+=rr*e;pixels[l+1]+=gr*e;pixels[l+2]+=bl*e;pixels[l+3]=255
   if(i%109===1&&a>.095)sun.push(cx+X,cy+Y,tw,a,c)
  }
  if(k>.52)this.tower.illuminate(this,Math.min(1,(k-.52)*2.15),sun)
  this.l.putImageData(this.bitmap,0,0)
  this.b.clearRect(0,0,this.halo.width,this.halo.height)
  this.b.drawImage(this.layer,0,0,this.halo.width,this.halo.height)
  const dx=cx-lw/(2*scale),dy=cy-lh/(2*scale)
  g.globalAlpha=1;g.drawImage(this.layer,dx,dy,lw/scale,lh/scale)
  g.globalAlpha=.42;g.drawImage(this.halo,dx,dy,lw/scale,lh/scale)
  {
   for(let j=0;j<sun.length;j+=5){
    const x=sun[j],y=sun[j+1],tw=sun[j+2],v=sun[j+3],c=sun[j+4]
    const power=(1-.26*k)*Math.min(1,1.95*v)
    this.glow(x,y,(4+tw*11+c*8)*sp,c<.75?0:1,power)
    if(tw>.55)this.shine(x,y,(3+6*c)*sp,power*tw)
   }
   if(k<.65)this.fir.draw(this,ca,sa,Math.max(0,1-k/.65)**2)
  }

  if(k>.85)this.tower.dial(this,(k-.85)/.15)
  for(let i=this.sparks.length-1;i>=0;i--){
   let s=this.sparks[i],j=s.age+=dt
   if(j>s.life){this.sparks.splice(i,1);continue}
   let p=1-Math.exp(-3*j),x=s.x+s.u*p,y=s.y+s.v*p+j*j*ht*.054
   this.glow(x,y,(4+i%10)*sp,i%2,1-j/s.life)
  }
 }
}
