import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type {Box} from './factory'
import {portals} from './plant'

// Use the same threshold for picking, sight, pathfinding and collision.
// Opening clears it at the end of travel. Closing reserves it immediately.
export function shutters(scene:T.Scene,doors:Box[],manor:boolean){
  const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,8,5)
  const mat=new T.MeshLambertMaterial({vertexColors:true,emissive:0x0d0906})
  const brass=0xd6a457,cream=0xe8d6aa,pine=0x155943,red=0xb3271f,iron=0x242528
  const palette:Record<string,[number,string]>={
    包装耗材库:[0x99502b,'crate'],休息室:[0x7f201c,'wreath'],盥洗室:[0x86aaa4,'tile'],
    员工通道:[0x205942,'star'],更衣室:[0x335247,'vent'],退件检查:[0x996334,'mail'],
    退信处:[0x901f19,'mail'],打单室:[0x2a524c,'mail'],调度办公室:[0x694636,'star'],
    备件库:[0x6e6955,'crate'],维修间:[0x955122,'stripe'],配电间:[0x373947,'stripe'],
    装卸值班室:[0x2a4452,'vent'],暂存间:[0x502118,'crate']
  }
  const frames=doors.map((b,i)=>{
    const root=new T.Group()
    root.position.set(b.x,0,b.z)
    if(b.d>b.w)root.rotation.y=Math.PI/2
    scene.add(root)
    const [base,type]=manor?[[0x672426,0x332229,0x5a4432,0x2d4541,0x874330,0x43282c][Math.floor(i/2)],'lattice']:palette[portals[i]?.[2]??'退件检查']
    if(!manor)root.scale.x=Math.max(b.w,b.d)/1.96
    const h=manor?3.94:6.6
    const batch:T.BufferGeometry[]=[]
    function part(x:number,y:number,z:number,w:number,height:number,d:number,c:number,angle=0,g=cube as T.BufferGeometry){
      const m=g.clone().scale(w,height,d).rotateZ(angle).translate(x,y,z)
      const color=new T.Color(c),rgb=[]
      for(let j=0;j<m.attributes.position.count;j++)rgb.push(color.r,color.g,color.b)
      m.setAttribute('color',new T.Float32BufferAttribute(rgb,3));batch.push(m)
    }
    function bake(){
      const mesh=new T.Mesh(mergeGeometries(batch),mat)
      batch.length=0;root.add(mesh);return mesh
    }
    part(0,(h+2.5)/2,0,1.97,h-2.5,.33,manor?0x351e1c:0x514337)
    for(const k of [-1,1]){
      part(k*.964,1.25,0,.077,2.5,.31,iron)
      part(0,2.55,k*.24,4.04,.092,.102,iron)
      for(const j of [-1,0,1])part(j*1.87,2.56,k*.3,.06,.06,.032,brass)
      if(type==='star'||type==='wreath'){
        if(type==='wreath')for(let j=0;j<20;j++){
          const a=j*Math.PI/10
          part(.347*Math.cos(a),2.98+.347*Math.sin(a),k*.255,.22,.16,.16,j%3?pine:0x336e40,a,ball)
          if(j%3===0)part(.34*Math.cos(a),2.98+.34*Math.sin(a),k*.335,.072,.072,.07,red,0,ball)
        }
        for(let j=0;j<4;j++)part(0,2.98,k*.254,.055,j%2?.35:.5,.07,brass,j*Math.PI/4)
        for(const s of [-1,1])part(.103*s,2.68,k*.35,.098,.348,.052,red,.44*s)
      }
    }
    bake()
    const leaves=[-1,1].map(s=>{
      // Twin leaves ride outside both wall faces, leaving their handles visible.
      part(s*.483,1.25,0,.956,2.46,.412,base)
      for(const k of [-1,1]){
        const face=(x:number,y:number,w:number,h:number,c:number,a=0,z=.218)=>part(s*x,y,k*z,w,h,.025,c,a)
        for(const x of [.092,.88])face(x,1.25,.045,2.42,iron)
        for(const y of [.12,2.38])face(.48,y,.91,.065,iron)
        if(type==='crate'||type==='wreath'||type==='star'){
          for(let j=1;j<=4;j++)face(.1+.15*j,1.24,.014,2.31,0x391e16)
          for(const y of [.67,1.81])face(.49,y,.078,1.26,type==='crate'?0xa87748:brass,s*.59,.24)
        }else if(type==='mail'){
          for(const y of [.6,1.82])face(.5,y,.59,.65,0x372320)
          for(const y of [.6,1.82])face(.5,y,.53,.59,base,0,.239)
          face(.5,1.58,.51,.15,brass,0,.256);face(.5,1.58,.43,.069,iron,0,.273)
        }else if(type==='tile'){
          for(let j=0;j<4;j++)face(.49,.19+j*.26,.74,.11,j%2?cream:0x215256)
          face(.49,1.81,.46,.72,0xbcdbcf)
        }else if(type==='lattice'){
          face(.49,1.73,.7,1.07,0xc58456)
          for(let j=0;j<5;j++)face(.21+j*.14,1.73,.043,1.09,0x411e19,0,.237)
          for(const y of [1.32,1.72,2.12])face(.49,y,.7,.044,0x411e19,0,.24)
        }else{
          for(let j=0;j<6;j++)face(.49,1.6+j*.089,.59,.05,iron,-.02)
          if(type==='stripe'){
            face(.49,.44,.74,.39,iron)
            for(let j=0;j<4;j++)face(.22+j*.17,.44,.084,.45,brass,-s*.51,.236)
          }
        }
        face(.17,1.09,.107,.43,iron,0,.252);face(.17,1.09,.046,.329,brass,0,.284)
        for(const x of [.19,.79])face(x,2.47,.083,.184,brass,0,.24)
      }
      return bake()
    })
    return {b,root,leaves,amount:0,opening:false}
  })
  function reset(){
    for(const f of frames){
      f.b.kind='door';f.amount=0;f.opening=false
      for(const leaf of f.leaves)leaf.position.x=0
    }
  }
  function toggle(b:Box){
    const f=frames.find(v=>v.b===b)!
    if(f.opening||f.amount>0&&b.kind==='door')return false
    if(b.kind==='opened')b.kind='door'
    else f.opening=true
    return true
  }
  function step(dt:number,p:{x:number,z:number},still:boolean){
    let cleared:Box|undefined
    for(const f of frames){
      f.root.visible=Math.hypot(p.x-f.b.x,p.z-f.b.z)<32
      const open=f.opening||f.b.kind==='opened'
      const t=f.amount=still?Number(open):T.MathUtils.clamp(f.amount+(open?1:-1)*dt*2.7,0,1)
      const travel=t*t*(3-2*t)*1.006
      f.leaves[0].position.x=-travel;f.leaves[1].position.x=travel
      if(f.opening&&t===1){f.b.kind='opened';f.opening=false;cleared=f.b}
    }
    return cleared
  }
  return {step,reset,toggle,frames}
}
