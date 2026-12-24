'use strict'
// Model coordinates, triangle indices and sampled facade luminance come from
// HKSAR Lands Department, CSDI Portal 3D-BIT00. See sources.html.
class Tower{
 constructor(raw,name){
  const d=new DataView(raw),nv=d.getUint32(256,true),nf=d.getUint32(260,true)
  this.n=d.getUint32(264,true)
  const last=268+12*nv+6*nf+7*this.n
  if(raw.byteLength!==last+(name==="hku"?nf*12+1048576:0)||this.n<31841)throw Error('Incomplete model')
  this.name=name
  this.main=name==='hku'
  this.home=this.main?.09:.58
  this.vertices=new Float32Array(raw,268,nv*3)
  this.faces=new Uint16Array(raw,268+nv*12,nf*3)
  this.projected=new Float32Array(nv*3)
  const cloud=this.cloud=new Float32Array(5*this.n)
  for(let i=0,o=268+12*nv+6*nf;i<this.n;i++,o+=7){
   const j=i*5
   cloud[j]=d.getInt16(o,true)/500
   cloud[j+1]=d.getInt16(o+2,true)/500
   cloud[j+2]=d.getInt16(o+4,true)/500
   cloud[j+3]=d.getUint8(o+6)/160
   cloud[j+4]=6.28*((i*.61803399)%1)
  }
  this.depth=new Float32Array(584*400)
  this.light=new Float32Array(584*400)
  if(this.main){
   this.tex=new Uint8Array(raw,last+12*nf)
   this.uv=new Uint16Array(raw.slice(last,last+12*nf))
  }
 }
 bind(field){
  for(let i=0;i<field.N;i++)for(let j=0;j<3;j++)field.p[12*i+9+j]=this.cloud[i*5+j]
  field.tower=this;field.yaw=this.home
 }
 // Orthographic projection of the same mesh is used as a hidden-surface mask.
 view(angle,field){
  const C=this.C=Math.cos(angle),S=this.S=Math.sin(angle)
  const tilt=this.tilt=this.main?.066:.18
  const mid=this.mid=this.main?18.5:19.25
  const a=this.projected,v=this.vertices,tri=this.faces,z=this.depth
  let radius=0
  for(let i=0;i<v.length;i+=3){
   const dx=v[i]*C+v[i+2]*S,d=v[i+2]*C-v[i]*S
   a[i]=292+dx*4.65;a[i+1]=200+(mid-v[i+1]+tilt*d)*4.65;a[i+2]=d
   radius=Math.max(radius,Math.abs(dx))
  }
  this.unit=Math.min(field.w*.455/radius,field.ht/(this.main?55:61))*(1-.09*field.party)
  this.y=field.cy+field.ht*(.016+field.party*.215)
  z.fill(-100);this.light.fill(0)
  const tex=this.tex,uv=this.uv,L=this.light
  for(let i=0;i<tri.length;i+=3){
   const A=3*tri[i],B=3*tri[i+1],D=3*tri[i+2]
   const x=a[A],y=a[A+1],d=a[A+2],x1=a[B],y1=a[B+1],x2=a[D],y2=a[D+1]
   const ux=x1-x,uy=y1-y,vx=x2-x,vy=y2-y,det=ux*vy-vx*uy
   if(Math.abs(det)<.001)continue
   const l=Math.ceil(Math.min(x,x1,x2)),r=Math.floor(Math.max(x,x1,x2))
   const u=Math.ceil(Math.min(y,y1,y2)),bottom=Math.floor(Math.max(y,y1,y2))
   const su=vy/det,sv=-uy/det,du=a[B+2]-d,dv=a[D+2]-d
   const q0=i*2,tx=uv?uv[q0]:0,ty=uv?uv[q0+1]:0
   const p1=uv?uv[q0+2]-tx:0,p2=uv?uv[q0+4]-tx:0,p3=uv?uv[q0+3]-ty:0,p4=uv?uv[q0+5]-ty:0
   const vertical=Math.abs(v[A+1]-v[B+1])+Math.abs(v[A+1]-v[D+1])>.01
   for(let j=u;j<=bottom;j++){
    let m=((l-x)*vy-(j-y)*vx)/det,n=((j-y)*ux-(l-x)*uy)/det
    for(let k=l,q=j*584+l;k<=r;k++,q++,m+=su,n+=sv){
     if(m<-.00001||n<-.00001||m+n>1.00001)continue
     const depth=d+du*m+dv*n
     if(depth<=z[q])continue
     z[q]=depth
     if(tex){
      const sample=tex[Math.round(tx+m*p1+n*p2)+1024*Math.round(ty+m*p3+n*p4)]/255
      const up=v[A+1]+m*(v[B+1]-v[A+1])+n*(v[D+1]-v[A+1])
      const face=Math.abs(du*vy-dv*uy)/Math.abs(det)
      L[q]=(.009+sample*sample*1.15)*(vertical?1:.19)*(up>15.71?.49:1)*(face>1?.6:1)
     }else if(vertical){
      // Decorative illumination only; 11-SW-7C has no facade image here.
      const X=v[A]+m*(v[B]-v[A])+n*(v[D]-v[A])
      const Y=v[A+1]+m*(v[B+1]-v[A+1])+n*(v[D+1]-v[A+1])
      const Z=v[A+2]+m*(v[B+2]-v[A+2])+n*(v[D+2]-v[A+2])
      const xx=Z>0?X:-X,zz=Z>0?Z:-Z
      const floor=Y/4.81,fy=floor%1,col=(xx+52)/2.75,fx=col%1
      let val=.14
      if(Math.abs(X)>45)val=.14+((Z+15)%1.45<.3?.8:0)
      else if(xx<-39.9&&zz>1)val=(floor%2<.27?.88:.08)
      else if(xx>-4&&xx<7.7)val=xx>2.45&&xx<5.65?.07:.42
      else if(fy<.075)val=1
      else if(fy<.32)val=.33
      else if(fx<.08)val=.61
      else val=Math.sin(Math.floor(col)*14.94+Math.floor(floor)*8.55)>.28?.62:.075
      L[q]=val
     }else L[q]=.055
    }
   }
  }
 }
 dial(field,k){
  if(!this.main||this.C<.3)return
  const {C,S,unit,tilt}=this
  const g=field.g,x=-1.49,z=29.78
  g.save();g.translate(field.cx+unit*(x*C+z*S),this.y+unit*(this.mid-25.25+(z*C-x*S)*tilt))
  g.transform(C,-S*tilt,0,1,0,0)
  const r=unit*1.38
  g.globalAlpha=Math.min(1,k);g.globalCompositeOperation='source-over'
  g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fillStyle='#1b1910';g.fill()
  g.strokeStyle='#ffe9ac';g.lineWidth=Math.max(.74,r*.11);g.stroke()
  for(let i=0;i<12;i++){
   g.rotate(Math.PI/6)
   g.fillStyle='#fff0c6';g.fillRect(-r*.048,-.84*r,r*.096,.15*r)
  }
  g.beginPath();g.moveTo(-r*.42,-r*.26);g.lineTo(0,0);g.lineTo(r*.51,-r*.42);g.stroke()
  g.restore()
 }
 illuminate(field,k,sun){
  const {cloud:p,C,S,tilt,mid,unit,depth}=this
  const {lw,lh,scale,bitmap,t,cy,cx}=field,buf=bitmap.data
  const px=unit*scale,dx=lw/2,dy=lh/2+(this.y-cy)*scale
  // Render the registered light map as fine gold grains beneath the moving stars.
  const step=4.65/px,span=this.light,shade=(this.main?265:126)*k
  for(let iy=Math.max(0,Math.ceil(dy-39*px));iy<Math.min(lh,dy+36*px);iy++){
   const row=200+(iy-dy)*step,ry=Math.floor(row),fy=row-ry
   for(let ix=Math.max(0,Math.ceil(dx-61*px));ix<Math.min(lw,dx+61*px);ix++){
    const col=292+(ix-dx)*step,rx=Math.floor(col),fx=col-rx
    const at=ry*584+rx
    const power=(span[at]*(1-fx)+span[at+1]*fx)*(1-fy)+(span[at+584]*(1-fx)+span[at+585]*fx)*fy
    if(!power)continue
    const seed=Math.imul((ix*134775813)^(iy*16807),1597334677)>>>0
    const glow=shade*power*(.36+1.16*(seed/4294967296))
    const idx=(iy*lw+ix)*4
    buf[idx]=glow;buf[idx+1]=glow*.725;buf[idx+2]=glow*.381;buf[idx+3]=255
   }
  }
  const gain=(this.main?80:83)*Math.min(2.65,(px/6)**1.36)*k
  for(let i=0;i<p.length;i+=5){
   const d=p[i+2]*C-p[i]*S,u=p[i]*C+p[i+2]*S,v=mid-p[i+1]+d*tilt
   const m=Math.round(292+u*4.65)+Math.round(200+v*4.65)*584
   if(depth[m]>d+.58)continue
   const x0=dx+u*px,y0=dy+v*px
   if(x0<0||y0<0||x0>=lw-1||y0>=lh-1)continue
   const x=x0|0,y=y0|0,fx=x0-x,fy=y0-y
   const phi=p[i+4],tw=Math.sin(phi+t*(.76+phi*.18))**8
   const intensity=p[i+3]*(.76+tw*.66)*(.85+.005*d)
   const val=gain*intensity*(this.main&&p[i+1]>15?.17:.84),green=.62+phi*.041,blue=.245+phi*.052
   let l=(x+y*lw)*4,e=(1-fx)*(1-fy)*val
   buf[l]+=e;buf[l+1]+=green*e;buf[l+2]+=blue*e;buf[l+3]=255
   e=fx*(1-fy)*val;l+=4
   buf[l]+=e;buf[l+1]+=green*e;buf[l+2]+=blue*e;buf[l+3]=255
   l+=(lw-1)*4;e=(1-fx)*fy*val
   buf[l]+=e;buf[l+1]+=green*e;buf[l+2]+=blue*e;buf[l+3]=255
   l+=4;e=fx*fy*val
   buf[l]+=e;buf[l+1]+=green*e;buf[l+2]+=blue*e;buf[l+3]=255
   if(i%255===0&&intensity>.19)sun.push(cx+u*unit,this.y+v*unit,tw,intensity*k*(this.main&&p[i+1]>15?.088:.39),phi/6.29)
  }
 }
}
