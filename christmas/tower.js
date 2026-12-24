'use strict'
// HKU Jockey Club Tower, Department of Geography, Centennial Campus.
// Relative dimensions from the 8/F and 11/F plans, not surveyed coordinates.
// https://cc.hkuspace.hku.hk/exam/HKU.pdf#page=8
// The paired corner stairs turn 180 degrees relative to one another.
class Tower {
 constructor(field){
  const pts=[],pi=Math.PI
  let seed=2012
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const noise=()=>rand()+rand()-1
  let turn=1,nx=0,nz=1
  const dot=(x,y,z,w=1,j=.075)=>{
   pts.push([turn*x+j*noise(),y+j*noise(),turn*z+j*noise(),
     w*(.49+.82*rand()),turn*nx,turn*nz])
  }
  const line=(a,b,w=1,rate=5,j=.075)=>{
   const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
   const count=Math.ceil(Math.hypot(dx,dy,dz)*rate)
   for(let i=0;i<count;i++){
    const t=(i+rand()*.68)/count
    dot(a[0]+dx*t,a[1]+dy*t,a[2]+dz*t,w,j)
   }
  }
  function wash(x,y,z,dx,dy,n,power){
   for(let i=0;i<n;i++)dot(x+rand()*dx,y+rand()*dy,z,power,.16)
  }
  const front=(a,b,y,z,w,d)=>line([a,y,z],[b,y,z],w,d)
  const post=(x,z,a,b,w,d)=>line([x,a,z],[x,b,z],w,d)
  const rise=4.22,base=15.35,roof=base+rise*7
  for(turn of [1,-1]){
   nx=0;nz=1
   // Two unequal banks of windows, with a recessed service slot.
   for(let [left,right,count] of (turn===1?[[-36.2,-2.8,13],[8,43,14]]:[[-36.2,-8,11],[1.4,43,16]])){
    const step=(right-left)/count
    for(let f=0;f<7;f++){
     const y=base+rise*f
     front(left,right,y,10.67,1.13,5.7)
     front(left,right,y+.46,10.31,.55,3.3)
     front(left,right,y+1.54,10,.42,3.1)
     for(let i=0;i<count;i++){
      const x=left+step*i
      post(x,10.12,y+.09,y+rise,.48,3)
      line([x,y+.04,10.79],[x,y+1.19,9.86],.65,3.6)
      const warm=rand()
      if(warm>.55)wash(x+.17,y+1.68,9.87,step-.35,2.25,13+Math.floor(rand()*16),warm>.84?.76:.32)
      if(warm>.87)front(x+.18,x+step-.25,y+3.93,9.94,1,4)
      wash(x+.07,y+.51,9.97,step-.15,.91,4,.28)
     }
    }
    post(left,10,base,roof,1.25,6);post(right,10,base,roof,1.25,6)
    front(left,right,roof,10.36,1.42,6)
   }
   // The projecting central shaft has a gently bowed face.
   const lo=turn===1?-2.8:-8,hi=turn===1?8:1.4
   for(let j=0;j<=12;j++){
    const t=j/12,x=lo+(hi-lo)*t,z=10+2.01*Math.sin(pi*t)
    if(j===9||j===10)continue
    post(x,z,base-.3,roof+2.2,[0,8,11,12].includes(j)?1.25:.31,4.7)
    if(j<8)wash(x,base,z,.7,31,66,.38)
   }
   for(let y of [base-.2,roof+2.21])for(let j=0;j<80;j++){
    const t=j/80
    dot(lo+(hi-lo)*t,y,10+2.01*Math.sin(pi*t),1.1)
   }
   // Thin end fins, with the end of the glazing set back behind them.
   nx=-1;nz=0
   for(let j=0;j<=8;j++){
    const z=-10+1.49*j
    post(-43.27,z,base,roof+.4,j===0?1.33:.96,5)
    post(-42.57,z,base,roof,.46,3.6)
    line([-43.27,roof,z],[-42.15,roof,z],.98,5)
   }
   for(let f=0;f<=7;f++)line([-42.3,base+f*rise,-10],[-42.3,base+f*rise,2.1],.66,3.4)
   // Four curved outer landings and the switchback flights inside.
   const corner=(angle,y,r)=>[-36.14-r*Math.cos(angle),y,2.07+r*Math.sin(angle)]
   for(let floor=0;floor<4;floor++){
    const y=base+floor*rise*2.15
    for(let j=0;j<95;j++){
     const a=pi*.5*j/94
     nx=-Math.cos(a);nz=Math.sin(a)
     dot(...corner(a,y,7.03),1.28)
     dot(...corner(a,y+1.43,7.03),1.06)
     dot(...corner(a,y+rand()*1.38,7.01),.49)
     if(j%3===0)dot(...corner(a,y+2.21,6.99),.68)
    }
    nx=-.68;nz=.73
    if(floor<3){
     for(let i=0;i<2;i++){
      const Y=y+1.13+i*rise*1.075
      const a=i?-41.63:-36.48,b=i?-36.48:-41.63
      const z=i?4.07:5.72
      line([a,Y,z],[b,Y+rise*1.075,z],.86,6)
      line([a,Y+1,z],[b,Y+rise*1.075+1,z],.49,3)
     }
    }
   }
   // Recessed colonnade at the terrace, slender strips in the podium facade.
   nx=0;nz=1
   for(let j=-5;j<=5;j++)post(j*7.42,8.7,11.54,base,.92,6)
   front(-43,43,11.53,11.37,1.12,5)
   front(-43,43,4.1,11.39,1,4.6)
   for(let j=0;j<19;j++){
    const x=-42.65+j*4.5
    post(x,11.36,4.15,11.44,.54,4)
    post(x+.82,11.46,4.15,11.44,.88,4.4)
    wash(x+.9,4.2,11.21,3.45,7.06,35,.38)
    post(x,8.38,0,4.06,.9,5)
    wash(x+.12,.12,8.22,3.79,3.8,23,.49*rand()+.2)
   }
   front(-41,41,.12,8.42,.93,6)
   nx=-1;nz=0
   for(let j=0;j<=5;j++)post(-43,-11.3+j*4.5,4.13,11.53,.85,5)
   for(let y of [4.11,11.51])line([-43,y,-11.3],[-43,y,11.3],1.02,5)
   nx=0;nz=1
   // Roof parapet and small mechanical enclosures.
   front(-33,36,roof+1.72,7.72,.91,5)
   for(let x of [-30,-14,15,22]){
    const h=roof+2.4+rand()*1.28
    front(x,x+4.5,h,4,.96,6)
    for(let a of [x,x+4.5]){
     post(a,4,roof+1.8,h,.74,5)
     line([a,h,4],[a,h,0],.65,5)
    }
   }
   for(let j=0;j<3;j++)post(-28+j*1.1,4.7,roof+2.7,roof+5.2,.94,5)
  }
  // Distribute all samples onto the same luminous particles as the tree.
  this.ink=new Float32Array(field.N*3)
  const p=field.p
  for(let i=0;i<field.N;i++){
   const k=Math.floor((i+rand())*pts.length/field.N),a=pts[k]
   const idx=(i*7919)%field.N
   for(let j=0;j<3;j++){
    p[idx*12+9+j]=a[j];this.ink[idx*3+j]=a[j+3]
   }
  }
 }
}
