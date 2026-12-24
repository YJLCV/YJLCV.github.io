'use strict'
// A small architectural model inspired by HKU's Centennial Campus.
// Orthographic projection and a depth buffer keep this usable without WebGL.
class Tower {
 constructor(field){
  this.field=field
  this.layer=document.createElement('canvas')
  this.ctx=this.layer.getContext('2d')
  this.faces=[];this.points=[];this.lamps=[]
  this.build()
  this.xyz=new Float32Array(this.points.length)
  let r=71,rand=()=>((r=Math.imul(r,1664525)+1013904223>>>0)/4294967296)
  const p=field.p
  for(let i=0;i<field.N;i++){
   const f=this.faces[Math.floor(rand()*this.faces.length)],a=rand(),b=(1-a)*rand()
   for(let j=0;j<3;j++)p[i*12+9+j]=this.points[f[0]+j]*a+this.points[f[1]+j]*b+this.points[f[2]+j]*(1-a-b)
  }
 }
 build(){
  let seed=117
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function tone(c,f){
   return Math.min(255,Math.round((c>>16)*f))*65536+Math.min(255,Math.round((c>>8&255)*f))*256+Math.min(255,Math.round((c&255)*f))
  }
  const vertex=(x,y,z)=>this.points.push(x,y,z)-3
  const tri=(a,b,c,col)=>this.faces.push([a,b,c,0xff000000|((col&255)<<16)|(col&65280)|(col>>16)])
  const quad=(a,b,c,d,col)=>{tri(a,b,c,col);tri(a,c,d,col)}
  const box=(x,y,z,w,h,d,c)=>{
   const X=x+w/2,Z=z+d/2
   x-=w/2;z-=d/2
   const a=vertex(x,y,z),b=vertex(X,y,z),e=vertex(X,y,Z),f=vertex(x,y,Z)
   const A=vertex(x,y+h,z),B=vertex(X,y+h,z),E=vertex(X,y+h,Z),F=vertex(x,y+h,Z)
   quad(f,e,E,F,c);quad(a,b,B,A,tone(c,.78));quad(f,a,A,F,tone(c,.66))
   quad(b,e,E,B,tone(c,.88));quad(A,B,E,F,tone(c,1.35))
  }
  const band=(x,z,r,y,h,c,n=24,start=0,end=2*Math.PI)=>{
   const o=vertex(x,y+h,z)
   let a,b
   for(let j=0;j<=n;j++){
    const t=start+(end-start)*j/n,X=x+Math.cos(t)*r,Z=z+Math.sin(t)*r
    const u=vertex(X,y,Z),v=vertex(X,y+h,Z)
    if(j){quad(a,u,v,b,tone(c,.79+.24*Math.sin(t)+.25*Math.cos(t)));tri(o,b,v,tone(c,1.26))}
    a=u;b=v
   }
  }
  const lamp=(x,y,z,s=1,c=0)=>this.lamps.push([x,y,z,s,c,rnd()*6])
  const brick=0xb96945, trim=0xe9b57c, glass=0x123746, metal=0x51767b
  // A layered bronze plinth, garden and warm pool of light below the colonnade.
  box(0,-2.4,0,76,1.5,33,0x183c3a)
  box(0,-1,0,76,.35,33,0xf4b968)
  box(0,-.65,0,75.6,.65,32.6,0x355354)
  box(0,0,-1,64,4.4,17,0x102534)
  for(let j=0;j<3;j++)box(1,j*.22,12-j*1.13,17-j,.24,4,0x847360)
  for(let s of [-1,1])for(let i=-15;i<=15;i++){
   box(i*2,.7,s*8.6-1,1.85,3.3,.16,i%5===0?0x588397:0xf6ae55)
   if(!(i%3))box(i*2,0,s*9.2-1,.84,4.4,.98,0xdab693)
  }
  box(0,4.3,0,69,6.8,22,brick)
  for(const s of [-1,1]){
   for(let i=-8;i<=8;i++){
    box(i*4,4.28,s*11.12,1.07,6.96,.27,metal)
    box(i*4,6,s*11.3,.59,4,.12,glass)
    for(let j=0;j<7;j++)box(i*4+1.88,4.4+j*.95,s*11.02,2.91,.89,.23,tone(brick,.72+.43*rnd()))
   }
   for(let j=0;j<6;j++)box(34.57*s,4.32,-9+j*3.45,.23,6.8,.9,metal)
  }
  box(0,11.1,0,69,.39,22.2,trim)
  box(0,11.42,0,59,3.95,17,glass)
  for(let i=-5;i<=5;i++)box(i*5.6,11.4,0,.77,4.1,19.7,0xc1ab8c)
  // Seven bands of curtain wall and brise-soleil above the open terrace.
  box(1.6,15.2,-.7,57,28.6,17.2,glass)
  box(-28.8,15.2,-3.8,5,28.6,11,glass)
  for(let s of [-1,1]){
   const z=s>0?8:-9.35
   for(let f=0;f<7;f++){
    const y=15.25+4*f
    for(let j=0;j<27;j++){
     const x=-25.8+j*2.1
     let lit=rnd()<.38
     const col=lit?[0xffd888,0xffa74a,0xffeac1][Math.floor(rnd()*3)]:tone(0x275b70,.44+.81*rnd())
     box(x,y+1.25,z,2.04,2.47,.16,col)
     box(x,y+.16,z,2.04,1.02,.18,tone(j===0||j===26?metal:brick,.74+rnd()*.44))
     box(x-1.03,y+.16,z+s*.17,.105,3.79,.28,0x9aa9a1)
     if(lit&&rnd()<.32)lamp(x,y+2.55,z+s*.35,.44)
     if(lit)box(x,y+3.42,z+s*.1,1.89,.18,.05,0xfff5cf)
    }
    box(1.53,y+3.79,z+s*.36,56.85,.18,1.14,0x879897)
    box(1.53,y+3.98,z+s*.8,56.9,.07,.11,0xf3bd7e)
    for(let j=0;j<14;j++)box(-25.9+4.18*j,y+3.24,z+s*.67,.1,.62,.15,0xb8c1ae)
   }
   // Projecting brick core and recessed strip of blue glass.
   box(2.1,15.05,z+s*.84,6.9,30,2.05,0xb06543)
   for(let i=0;i<25;i++)box(1.5,15.25+i*1.19,z+s*1.91,5.7,1.13,.23,tone(0xcd8057,.81+rnd()*.22))
   box(4.45,15.3,z+s*1.96,1,29.7,.14,0x192e39)
   box(5.4,15.06,z+s*2.11,.88,29.97,.46,brick)
   for(let k=0;k<7;k++)box(4.45,16+k*4,z+s*2.05,1,.24,.1,metal)
  }
  // End fins and the curved open stair at the near corner.
  for(let s of [-1,1]){
   const x=s<0?-31.4:30.2, count=s<0?7:10
   for(let j=0;j<count;j++){
    const z=-9+j*1.76
    box(x+s*.55,15.12,z,1.6,28.82,.29,tone(brick,1.14))
    box(x+s*1.37,15.16,z,.085,28.82,.32,trim)
    for(let k=0;k<7;k++){
     box(x,15.3+k*4,z+.79,.2,1.1,1.63,metal)
     box(x,16.5+k*4,z+.79,.16,2.5,1.62,rnd()>.77?0xffb961:0x285064)
    }
   }
  }
  for(let level=0;level<=3;level++){
   const y=15.1+level*8.9
   band(-26.7,2,6.17,y,1.61,0x9caca8,16,Math.PI/2,Math.PI)
   band(-26.7,2,6.26,y+1.56,.16,0xffdea2,16,Math.PI/2,Math.PI)
   for(let j=0;j<10;j++){
    const a=Math.PI/2+j*Math.PI/18
    lamp(-26.7+6.39*Math.cos(a),y+1.65,2+6.39*Math.sin(a),.52)
   }
   if(level<3)for(let j=0;j<22;j++){
    const q=j<11?j:21-j
    box(-30.8+q*.368,y+1.68+j*.397,j<11?4.31:3.06,.47,.45,1.27,0xc19265)
   }
  }
  box(1.63,43.35,-.7,57.41,.54,17.5,0x779096)
  box(.6,43.86,-.6,48.5,1.82,14.3,0x884530)
  for(let x of [-18,-15,15,18])band(x,-1,1.3,45.6,1.86,0x819493,12)
  for(let j=0;j<5;j++)box(-7+j*3,45.65,-.5,2.65,1,5,0x557077)
  for(let x of [-23,24]){
   box(x,45.6,2,.16,2.5,.16,trim);lamp(x,48.2,2,.94)
  }
  // Miniature firs and strings of lights around the podium.
  for(let [x,z,h] of [[-32,12,9],[-27,13,6],[29,13,10],[33,11,7],[-35,-7,7],[34,-8,8],[23,-13,5],[-26,-13,10]]){
   box(x,0,z,.54,2,.55,0x674326)
   for(let k=0;k<4;k++){
    const y=1+k*h*.155,r=h*(.26-.041*k)
    const top=vertex(x,y+h*.42,z)
    let last
    for(let j=0;j<=13;j++){
     let a=j*Math.PI*2/13,u=x+r*Math.cos(a),v=z+r*Math.sin(a)
     let n=vertex(u,y+rnd()*.5,v)
     if(j)tri(last,n,top,tone(0x226953,.48+rnd()*.83))
     if(j%3===1)lamp(u,y+.24,v,.45,j%2?0:3)
     last=n
    }
   }
   lamp(x,h+1,z,1.2)
  }
  for(const s of [-1,1])for(let i=0;i<=74;i++)lamp(i-37,.36,s*16,.41)
 }
 draw(g,t,angle,unit,cx,cy,alpha){
  const f=this.field,cos=Math.cos(angle),sin=Math.sin(angle)
  const res=Math.min(Math.max(f.scale,1.85),1040/(86*unit)),s=unit*res
  const W=Math.ceil(86*s),H=Math.ceil(69*s)
  if(W!==this.layer.width||H!==this.layer.height){
   this.layer.width=W;this.layer.height=H
   this.im=this.ctx.createImageData(W,H);this.buf=new Uint32Array(this.im.data.buffer)
   this.depth=new Float32Array(W*H)
  }
  const a=this.xyz,p=this.points,b=this.buf,z=this.depth
  z.fill(-100);b.fill(0)
  for(let i=0;i<p.length;i+=3){
   const d=p[i+2]*cos-p[i]*sin
   a[i]=W/2+(p[i]*cos+p[i+2]*sin)*s
   a[i+1]=H/2+(23-p[i+1]+d*.19)*s
   a[i+2]=d
  }
  for(let i=0;i<this.faces.length;i++){
   const face=this.faces[i],A=face[0],B=face[1],C=face[2]
   const x=a[A],y=a[A+1],d=a[A+2],x1=a[B],y1=a[B+1],x2=a[C],y2=a[C+1]
   const ux=x1-x,uy=y1-y,vx=x2-x,vy=y2-y,det=ux*vy-vx*uy
   if(Math.abs(det)<.03)continue
   const l=Math.ceil(Math.min(x,x1,x2)),r=Math.floor(Math.max(x,x1,x2))
   const u=Math.ceil(Math.min(y,y1,y2)),v=Math.floor(Math.max(y,y1,y2))
   const su=vy/det,sv=-uy/det,du=a[B+2]-d,dv=a[C+2]-d
   for(let j=u;j<=v;j++){
    let m=((l-x)*vy-(j-y)*vx)/det,n=((j-y)*ux-(l-x)*uy)/det
    for(let k=l,q=j*W+l;k<=r;k++,q++,m+=su,n+=sv){
     if(m<-.00001||n<-.00001||m+n>1.00001)continue
     const depth=d+du*m+dv*n
     if(depth>z[q]){z[q]=depth;b[q]=face[3]}
    }
   }
  }
  this.ctx.putImageData(this.im,0,0)
  g.save();g.globalCompositeOperation='source-over';g.globalAlpha=alpha
  g.drawImage(this.layer,cx-W/(2*res),cy-H/(2*res),W/res,H/res)
  g.globalCompositeOperation='lighter'
  for(const [x,y,v,size,c,phase] of this.lamps){
   const d=v*cos-x*sin,dx=x*cos+v*sin,dy=23-y+d*.19
   if(z[Math.round(H/2+dy*s)*W+Math.round(W/2+dx*s)]>d+.5)continue
   const shine=(.79+.21*Math.sin(phase+t*2))*alpha
   f.glow(cx+dx*unit,cy+dy*unit,unit*size*4.6,c,shine)
   if(size>.75)f.shine(cx+dx*unit,cy+dy*unit,unit*size*1.4,shine)
  }
  g.restore()
 }
}
