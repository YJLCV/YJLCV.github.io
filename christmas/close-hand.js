'use strict'
// The palm detector may miss a hand cut off by the camera frame. Reuse the
// landmark model inside the same MediaPipe task on a wider, padded region.
// The independent hand-presence score is mandatory before interpreting a pose.
class CloseHand{
 static async create(ImageEmbedder,files,task){
  // Installed .task is a ZIP with stored (uncompressed) TFLite members.
  const view=new DataView(task.buffer,task.byteOffset,task.byteLength)
  const decoder=new TextDecoder()
  let pos=task[0]===80?0:2
  while(pos+30<=view.byteLength&&view.getUint32(pos,true)===0x04034b50){
   const size=view.getUint32(pos+18,true),len=view.getUint16(pos+26,true)
   const start=pos+30+len+view.getUint16(pos+28,true)
   const name=decoder.decode(task.subarray(pos+30,pos+30+len))
   if(name==='hand_landmarks_detector.tflite'&&view.getUint16(pos+8,true)===0){
    // ImageEmbedder returns the model's four raw float heads unchanged.
    const model=await ImageEmbedder.createFromOptions(files,{
     baseOptions:{modelAssetBuffer:task.slice(start,start+size),delegate:'CPU'},
     runningMode:'IMAGE',l2Normalize:false,quantize:false
    })
    return new CloseHand(model)
   }
   pos=start+size
   while(pos<task.length&&task[pos]===0)pos++
  }
  throw Error('Missing hand landmark model')
 }
 constructor(model){
  this.model=model
  this.input=document.createElement('canvas')
  this.input.width=this.input.height=224
  this.ctx=this.input.getContext('2d',{alpha:false})
 }
 clear(){
  this.ctx.clearRect(0,0,224,224)
 }
 detect(source){
  const w=source.videoWidth||source.width,h=source.videoHeight||source.height
  const side=Math.min(1.24*h,1.6*w),scale=224/side
  const left=(224-w*scale)/2,top=112-(h*.53+side*.31)*scale
  const ctx=this.ctx
  ctx.fillStyle='#000';ctx.fillRect(0,0,224,224)
  ctx.drawImage(source,left,top,w*scale,h*scale)
  const heads=this.model.embed(this.input).embeddings
  const confidence=heads[1]?.floatEmbedding?.[0]
  if(!(confidence>=.8))return null
  const p=heads[0].floatEmbedding
  if(p.length!==63)return null
  const points=Array.from({length:21},(_,i)=>({
   x:(p[3*i]-left)/(w*scale),y:(p[3*i+1]-top)/(h*scale),z:p[3*i+2]/(w*scale)
  }))
  // Ignore predictions that are small or located in the black padding.
  const span=Math.hypot((points[8].x-points[6].x)*w,(points[8].y-points[6].y)*h)
  if(span<side*.08||[4,7,8].some(i=>points[i].x<0||points[i].x>1||points[i].y<0||points[i].y>1))return null
  return points
 }
}
