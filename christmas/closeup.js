'use strict'
// At very short distances the wrist can leave the frame. Look for two
// rounded tips and a diagonal edge that CONTINUES across the back finger.
// Units are the distance between the fingertips, independent of handedness.
const nearHeart=(()=>{
 const buffer=document.createElement('canvas')
 const ctx=buffer.getContext('2d',{willReadFrequently:true})
 function find(source){
  const width=source.videoWidth||source.width,height=source.videoHeight||source.height
  const scale=192/Math.max(width,height)
  const w=Math.round(width*scale),h=Math.round(height*scale)
  if(buffer.width!==w||buffer.height!==h){buffer.width=w;buffer.height=h}
  ctx.drawImage(source,0,0,w,h)
  const rgba=ctx.getImageData(0,0,w,h).data
  const n=w*h,light=new Uint8Array(n),warm=new Uint8Array(n)
  const gx=new Int16Array(n),gy=new Int16Array(n)
  for(let i=0;i<n;i++){
   const j=i*4,r=rgba[j],g=rgba[j+1],b=rgba[j+2]
   light[i]=(r+2*g+b)>>2
   warm[i]=r>g+6&&r>b+9&&g>b-12&&r-g<130
  }
  const peaks=[]
  for(let i=w+1;i<n-w-1;i++){
   gx[i]=light[i+1]-light[i-1];gy[i]=light[i+w]-light[i-w]
   if(Math.abs(gy[i])>20&&Math.abs(gx[i])<Math.abs(gy[i])*.72&&warm[i+w*4])peaks.push(i)
  }
  let best=.785,found=null
  const short=Math.min(w,h)
  for(const p of peaks){
   const x=p%w,y=(p/w)|0
   if(y<h*.1||y>h*.8)continue
   for(let d=Math.max(10,Math.round(short*.115));d<=short*.38&&y+d*1.6<h;d+=2){
    for(const side of [-1,1]){
     const u=side*d
     if(x+u*1.45>w-2||x+u*1.45<1||x-u*.65<1||x-u*.65>w-2)continue
     const at=(a,b)=>p+Math.round(a*u)+w*Math.round(b*d)
     if(!warm[at(0,.35)]||!warm[at(.05,.66)]||!warm[at(.42,.94)]||!warm[at(.77,.64)]||!warm[at(1,.53)])continue
     if(!warm[at(-.13,.5)]||!warm[at(.2,.51)]||!warm[at(.19,1.14)]||!warm[at(.62,.76)])continue
     const rear=light[at(0,.4)]
     if(Math.abs(light[at(.74,.7)]-rear)>78)continue
     const reach=Math.max(1,Math.round(.085*d))
     // Sample contrast along each normal, allowing for soft focus and
     // slight variations in finger thickness and tilt.
     function edge(a,b,dx,dy){
      const loc=at(a,b),step=Math.abs(dx)>Math.abs(dy)?1:w
      let top=0
      for(let i=loc-step*reach;i<=loc+step*reach;i+=step){
       const xx=side*gx[i],yy=gy[i]
       const score=Math.abs(xx*dx+yy*dy)-.7*Math.abs(xx*dy-yy*dx)
       if(score>top)top=score
      }
      return Math.min(1,top/36)
     }
     const rim=(edge(-.21,.08,-.65,.76)+edge(.21,.08,.65,.76)+edge(.32,.25,.95,.31)+edge(-.35,.27,-1,0)+edge(-.38,.48,-1,0)+edge(-.4,.7,-1,0))/6
     if(rim<.60)continue
     for(const slope of [.55,.72,.82]){
      const apex=.86-slope*.85
      const line=a=>edge(a,.86-a*slope,slope*.82,.82)
      const cross=(line(-.26)+line(-.13)+line(.01)+line(.15)+line(.3))/5
      if(cross<.7)continue
      // A pinch leaves background between the fingers at the joint.
      // Follow the front finger all the way back across that junction.
      let gap=false
      for(const a of [.2,.3,.4,.5,.6,.7,.8,.9,1]){
       const b=.86-slope*a
       if(!warm[at(a,b+.09)]||!warm[at(a,b+.19)]){gap=true;break}
      }
      if(gap)continue
      // A genuine overlap casts one consistent edge across both sides.
      let rising=0,falling=0
      for(const a of [-.23,-.1,.04,.18,.31]){
       const b=.86-a*slope
       const change=light[at(a,b+.13)]-light[at(a,b-.13)]
       if(change>16)rising++
       if(change< -16)falling++
      }
      if(Math.max(rising,falling)<4)continue
      // Both pads should be solid, with no gaps or unrelated features.
      let holes=0,noise=0
      for(const a of [-.12,.02,.16,.3,.44,.58,.72,.86,1]){
       const b=.86-a*slope
       for(const offset of [.22,.34,.46]){
        const j=at(a,b+offset)
        noise+=Math.min(50,Math.abs(gx[j])+Math.abs(gy[j]))
       }
       if(!warm[at(a,b+.23)]||!warm[at(a,b+.4)])holes++
      }
      if(holes>1||noise>535)continue
      const cap=(line(.49)+line(.67)+edge(.89,apex,.25,1)+edge(1.05,apex,0,1)+edge(1.2,apex+.1,-.7,.7)+edge(1.27,apex+.25,1,0))/6
      const outer=(edge(1.23,apex+.45,.85,.52)+edge(1.1,apex+.61,.74,.67)+edge(.92,apex+.78,.7,.7)+edge(.74,apex+.95,.7,.7)+edge(.55,apex+1.12,.7,.7))/5
      const low=Math.min(rim,cross,cap,outer)
      const score=(rim+cross+cap+outer+low)/5
      if(low>.58&&score>best){
       best=score
       found={
        4:{x:x/w,y:(y+.26*d)/h},
        8:{x:(x+u*.96)/w,y:(y+(apex+.23)*d)/h}
       }
      }
     }
    }
   }
  }
  return found
 }
 return {find,clear(){buffer.width=1}}
})()
