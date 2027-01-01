import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {thresholds,pileStart,exits,passage} from './lan-map'
import type {State} from './lan-rules'

// Bake trim and planks into one draw per independently moving piece.
type Block=[number,number,number,number,number,number,number,number?]
export function obstacles(scene:T.Scene){
  const lit=new T.MeshLambertMaterial({vertexColors:true})
  function batch(parent:T.Object3D,blocks:Block[],material:T.Material=lit){
    const pieces=blocks.map(([c,x,y,z,w,h,d,r])=>{
      const g=new T.BoxGeometry(w,h,d).rotateZ(r??0).translate(x,y,z)
      const color=new T.Color(c),data=new Float32Array(g.attributes.position.count*3)
      for(let i=0;i<data.length;i+=3)color.toArray(data,i)
      return g.setAttribute('color',new T.BufferAttribute(data,3))
    })
    const m=new T.Mesh(mergeGeometries(pieces),material)
    parent.add(m)
    return m
  }
  const dark=0x24191b,brass=0xd19a50,steel=0x2e4643,cream=0xffe0a3
  const {x,z,w,d}=passage
  batch(scene,[[0x706762,x,-.06,z,w,.12,d],[steel,x,3.38,z,w,.2,d],
    [dark,x,3.18,z,1.95,.16,.39],[brass,x,1.12,z-2.84,w,.09,.08]])
  batch(scene,[[cream,x,3.09,z,1.81,.04,.28]],new T.MeshBasicMaterial({vertexColors:true}))
  const hatch=new T.Group()
  scene.add(hatch)
  const frame:Block[]=[[0x0b1113,0,1.11,0,1.58,2.22,.067],[steel,0,2.23,.08,1.74,.27,.21]]
  for(const sign of [-1,1]){
    frame.push([steel,.79*sign,1.1,.08,.18,2.2,.21],[brass,.695*sign,1.1,.13,.034,2.18,.08])
    for(let i=0;i<6;i++)frame.push([brass,.79*sign,.15+.35*i,.19,.14,.1,.018,sign*.4])
  }
  batch(hatch,frame)
  const leaf:Block[]=[[0x275549,0,1,.06,1.39,2,.09],[brass,0,1.09,.15,.34,.4,.08],
    [dark,0,1.15,.2,.11,.11,.02,.78],[dark,0,1.07,.2,.06,.16,.02]]
  for(let j=1;j<10;j++)leaf.push([steel,0,j*.2,.12,1.38,.03,.025])
  const shutter=batch(hatch,leaf)
  const light=new T.MeshBasicMaterial()
  batch(hatch,[[cream,0,2.23,.2,.66,.09,.03]],light)
  const piles=thresholds.slice(pileStart).map(b=>{
    const root=new T.Group(),width=Math.max(b.w,b.d)
    scene.add(root);root.position.set(b.x,0,b.z)
    if(b.d>b.w)root.rotation.y=Math.PI/2
    const chunks=[.26,.31,.43].map((share,i)=>{
      const part:Block[]=[[0x905332,0,0,0,.99,.92,.45]]
      for(const s of [-1,1]){
        const out=.235*s
        for(const t of [-1,1]){
          part.push([0xd59858,.42*t,0,out,.13,.96,.03],[0xc58349,0,.4*t,out,.76,.1,.034])
          for(const u of [-1,1])part.push([dark,.42*t,.37*u,out*1.12,.049,.049,.026])
        }
        part.push([0xe6ae6f,0,0,.252*s,.1,1.005,.04,.77*s],
          [i===2?0xa42e27:steel,0,.22,.278*s,1,.15,.028],[cream,.24,.22,.295*s,.18,.09,.013])
      }
      return {m:batch(root,part),end:width*(.5-[.13,.415,.785][i]),span:width*share,broken:0}
    })
    return {root,width,chunks,fall:0,last:-1}
  })
  let previous=-1
  return (s:State,eye:T.Vector3,dt:number)=>{
    const pos=exits[s.exit]
    hatch.visible=!!pos&&Math.hypot(eye.x-pos.x,eye.z-pos.z)<28
    if(hatch.visible){
      hatch.position.set(pos.x,0,pos.z);hatch.rotation.y=pos.yaw
      light.color.setHex(s.escape===2?0x87ffcb:s.escape?0xffbe50:0x753326)
      if(previous!==s.exit||s.escape!==2)shutter.scale.y=1
      else shutter.scale.y=Math.max(.01,shutter.scale.y-2.6*dt)
      shutter.position.y=2*(1-shutter.scale.y)
      previous=s.exit
    }
    for(let i=0;i<piles.length;i++){
      const a=piles[i],v=s.doors[i+pileStart]??-1
      const root=a.root
      root.visible=v>=0&&Math.hypot(eye.x-root.position.x,eye.z-root.position.z)<27
      if(!root.visible){a.last=-1;continue}
      const fresh=a.last<0||v<a.last
      a.fall=fresh||!v?Number(v>0):Math.min(1,a.fall+dt*2.85)
      a.last=v
      const f=a.fall*a.fall
      for(let j=0;j<3;j++){
        const c=a.chunks[j],m=c.m
        c.broken=v<j+2?0:fresh?1:Math.min(1,c.broken+dt*4.6)
        m.visible=c.broken<1
        if(!m.visible)continue
        const k=1-c.broken*c.broken,h=.62+.12*j
        m.position.set((.31-a.width*.5)*(1-f)+c.end*f,
          (.31+(2-j)*.605)*(1-f)+h*.5*f+.19*Math.sin(c.broken*Math.PI),0)
        m.rotation.z=(j-1)*.076*(1-f)+Math.sin(f*Math.PI)*(-.42+j*.13)+c.broken*(j===1?1:-1)
        m.scale.set((.6*(1-f)+c.span*f)*k,(.62*(1-f)+h*f)*k,k)
      }
      if(v===4&&a.chunks[2].broken>=1)root.visible=false
    }
  }
}
