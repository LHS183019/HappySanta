import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {wings} from './annex'
import {plantInteriors} from './plant-art'
import {shutters} from './shutters'
import {paperDoll} from './haunts'
import type {Box} from './factory'

export function sideRooms(scene:T.Scene,doors:Box[],manor:boolean){
  const cube=new T.BoxGeometry(),mats=new Map<number,T.Material>()
  function part(parent:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,c:number){
    if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.22}))
    const m=new T.Mesh(cube,mats.get(c))
    m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m)
    return m
  }
  const plant=manor?null:plantInteriors(scene)
  const gates=shutters(scene,doors,manor)
  const rooms=wings(manor).map(({x,z,s,d,w},i)=>{
    const room=new T.Group(),set=new T.Group()
    room.position.set(x,0,z);room.rotation.y=s===1?0:Math.PI;scene.add(room);room.add(set)
    const wood=manor?0x572b22:0x374748,paper=0xcdaf82
    part(set,0,-.083,d/2,w,.16,d+.07,manor?0x64504a:0x455153)
    part(set,0,3.34,d/2,w,.19,d,0x211815)
    for(let j=-5;j<=5;j++){
      const a=j*(w-.7)/11
      part(set,a,.003,d/2,.023,.012,d,0x171818)
      part(set,a,3.19,d/2,.104,.12,d,wood)
      if(j%2===0){
        const y=2.65+Math.sin(j*52)*.21
        part(set,a,3.03,d-.6,.016,.68,.016,0x2f1d13)
        part(set,a,y,d-.6,.42,.53,.42,i===1?0x851726:0xd0a47b)
        for(const h of [y-.26,y+.26])part(set,a,h,d-.6,.47,.046,.46,0x27191a)
      }
    }
    // Repeated child-sized doors, empty costume rails, or a row of waiting seats.
    for(let j=-2;j<=2;j++){
      const a=j*(w-3)/5
      if(i===3){
        // Each clock tells a different time. The opposite corridor has memorial tablets.
        part(set,a,1.26,d-.55,1,2.5,.38,wood)
        part(set,a,1.72,d-.77,.86,1.08,.05,paper)
        if(manor){
          for(let n=0;n<4;n++)part(set,a,2-n*.19,d-.81,.21,.115,.05,0x43191b)
        }else{
          for(const dir of [j*.83+.52,j*1.47-1])part(set,a-.145*Math.sin(dir),1.72+.145*Math.cos(dir),d-.82,.035,.35,.045,0x271811).rotation.z=dir
        }
      }else if(i===4){
        for(let k=0;k<4;k++){
          part(set,a,.36+k*.45,d-.57,1.33,.36,.64,wood)
          part(set,a,.4+k*.45,d-.91,.68,.058,.045,paper)
          part(set,a,.31+k*.45,d-.92,.2,.05,.05,0x98622c)
        }
      }else if(i===5){
        part(set,a,1.14,d-.55,.14,2.3,.17,wood)
        for(const k of [-1,1]){
          part(set,a+k*.28,1.76,d-.55,.095,.84,.1,wood).rotation.z=-k*.72
          part(set,a+k*.53,1.99,d-.55,.22,.43,.2,manor?0xbd4124:paper)
        }
      }else if(i===0){
        const h=1.85-.22*Math.abs(j)
        part(set,a,h/2,d-.25,1.17,h,.06,wood)
        part(set,a+.38,.76,d-.32,.1,.13,.08,paper)
        part(set,a,h*.84,d-.3,.62,.19,.07,0x161316)
      }else if(i===1){
        part(set,a,2.68,d-.71,2.9,.05,.06,0x816340)
        part(set,a,2.43,d-.71,.04,.48,.07,0x936139)
        const color=j%2?0x791925:0xc0a185
        part(set,a,1.56,d-.71,.62,1.44,.17,color)
        part(set,a,1.94,d-.71,1.44,.49,.15,color).rotation.z=j*.028
        part(set,a,1.57,d-.81,.075,1.38,.05,0x382822)
      }else{
        part(set,a,.94,d-.43,1.22,.97,.11,wood)
        part(set,a,.48,d-.7,1.18,.1,.68,wood)
        for(const k of [-1,1])part(set,a+.43*k,.22,d-.76,.085,.47,.09,wood)
      }
      for(let n=0;n<7;n++){
        const v=j*7+n
        part(set,a+Math.sin(v),.014,d*.73+Math.cos(v*7)*.79,.19,.009,.36,v%3?paper:0x631a21).rotation.y=v
      }
    }
    const geometry=set.children.map(obj=>{
      const m=obj as T.Mesh<T.BoxGeometry,T.MeshLambertMaterial>
      m.updateMatrix()
      const g=cube.clone().applyMatrix4(m.matrix),rgb=[]
      for(let k=0;k<24;k++)rgb.push(...m.material.color.toArray())
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));return g
    })
    room.remove(set)
    room.add(new T.Mesh(mergeGeometries(geometry),new T.MeshLambertMaterial({vertexColors:true,emissive:0x080506})))
    const doll=paperDoll()
    room.add(doll);doll.position.set(i===1?2:-1.6,0,d-1.57)
    const bulb=new T.PointLight(i===0?0x9acac0:i===1?0xf04a33:0xf1b25a,3.2,6,1.5)
    bulb.position.set(0,2.87,d*.77);room.add(bulb)
    return {room,doll,bulb,x,z,w,d,s}
  })
  function update(dt:number,t:number,p:{x:number,z:number},still:boolean,preview=false){
    plant?.(dt,t,p,still||preview)
    const opened=gates.step(dt,p,still)
    for(const {room,doll,bulb,x,z,w,d,s} of rooms){
      const near=Math.abs(p.x-x)<w*.5+3&&Math.abs(p.z-z)<d+5
      doll.visible=!preview
      room.visible=near
      if(!near)continue
      bulb.intensity=still?3.3:3.4+.17*Math.sin(t*9)+(Math.sin(t*1.8)>.968?-.98*Math.sin(43*t)-1.6:0)
      doll.rotation.y=Math.atan2(s*(p.x-x)-doll.position.x,s*(p.z-z)-doll.position.z)
      doll.getObjectByName('head')!.rotation.z=(p.z-z)*s>1.6?.48:0
    }
    return opened
  }
  return Object.assign(update,{toggle:gates.toggle,reset:gates.reset})
}
