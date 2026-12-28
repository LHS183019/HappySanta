import * as T from 'three'
import { items,ready } from './factory'

export function starLamp(){
  const star=new T.Group()
  const s=new T.Shape()
  for(let i=0;i<10;i++){
    const a=i*.2*Math.PI, r=i%2?.18:.44
    if(i===0)s.moveTo(0,r)
    else s.lineTo(Math.sin(a)*r,Math.cos(a)*r)
  }
  s.closePath()
  const brass=new T.MeshPhongMaterial({color:0xbe7426,emissive:0x63331b,flatShading:true})
  const shape=new T.ExtrudeGeometry(s,{depth:.10,bevelSize:.018,bevelThickness:.025,bevelSegments:1})
  shape.center()
  star.add(new T.Mesh(shape,brass))
  const shell=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.19,bevelEnabled:false}),new T.MeshBasicMaterial({color:0xffd572}))
  shell.geometry.center()
  shell.scale.set(.83,.83,1)
  star.add(shell)
  star.add(new T.Mesh(new T.IcosahedronGeometry(.115,1),brass))
  const jewel=new T.Mesh(new T.IcosahedronGeometry(.048,0),new T.MeshBasicMaterial({color:0xff5a24}))
  jewel.position.z=.10
  star.add(jewel)
  return star
}
export function letter(name:boolean){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=176
  const g=canvas.getContext('2d')!
  g.fillStyle='#f6dfab';g.fillRect(0,0,256,176)
  g.strokeStyle='#8f5642';g.lineWidth=4
  g.strokeRect(6,6,244,164)
  g.beginPath();g.moveTo(6,8);g.lineTo(128,86);g.lineTo(250,8);g.stroke()
  g.fillStyle=name?'#ac3026':'#1b685d'
  g.beginPath();g.arc(128,82,34,0,7);g.fill()
  g.strokeStyle='#fde4a8';g.lineWidth=2
  g.beginPath();g.arc(128,82,29,0,7);g.stroke()
  g.fillStyle='#ffe8b2'
  if(name){
    g.beginPath();g.arc(128,73,9,0,7);g.fill()
    g.fill(new Path2D('M111 98 Q128 69 145 98Z'))
  }else g.fill(new Path2D('M107 81L128 62L149 81H143V99H132V86H124V99H113V81Z'))
  g.strokeStyle='#99633999'
  for(let i=0;i<3;i++)g.stroke(new Path2D('M162 '+(126+i*9)+'q18 -8 34 0t34 0'))
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  return new T.Mesh(new T.BoxGeometry(.71,.49,.042),new T.MeshBasicMaterial({map}))
}
function shears(){
  const tool=new T.Group()
  const enamel=new T.MeshPhongMaterial({color:0x34b69d,emissive:0x0b4639})
  const steel=new T.MeshPhongMaterial({color:0xc1d9db,emissive:0x5a6267})
  for(const side of [-1,1]){
    const handle=new T.Mesh(new T.TorusGeometry(.075,.024,6,16),enamel)
    handle.position.set(side*.088,-.15,0)
    const blade=new T.Mesh(new T.BoxGeometry(.045,.42,.024),steel)
    blade.rotation.z=side*.34;blade.position.set(-side*.022,.078,side*.014)
    tool.add(handle,blade)
  }
  tool.add(new T.Mesh(new T.IcosahedronGeometry(.043,1),new T.MeshBasicMaterial({color:0xffcc67})))
  return tool
}
export function parcels(scene:T.Scene){
  const signs=items.filter(i=>i.bit).map(i=>{
    const parcel=i.bit===1 ? starLamp():i.bit===64?shears():[4,8].includes(i.bit)?letter(i.bit===4):null
    if(parcel)scene.add(parcel)
    return {i,parcel,collected:-10}
  })
  let previous=0
  return (t:number,mask:number,stage:number,x:number,z:number,still:boolean)=>{
    for(const entry of signs){
      const {i,parcel}=entry
      const {bit,box}=i
      const show=i.zone<=stage && ready(bit,mask)
      if(t===0||!(mask&bit))entry.collected=-10
      else if(!(previous&bit))entry.collected=t
      // Uncollected items stay at full scale, even with reduced motion.
      const progress=show?0:still?1:T.MathUtils.clamp((t-entry.collected)/.29,0,1)
      const bob=still?0:Math.sin(t*2.8)*.046
      if(!parcel)continue
      parcel.visible=show||progress<1
      if(!parcel.visible)continue
      parcel.position.set(box.x,(bit===1?1.58:1.43)+bob+progress*.43,box.z)
      parcel.rotation.y=Math.atan2(x-box.x,z-box.z)+(still?0:Math.sin(t*1.6)*.24)
      parcel.rotation.x=-.16
      parcel.scale.setScalar(1-progress*progress)
    }
    previous=mask
  }
}
