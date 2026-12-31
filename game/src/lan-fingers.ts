import * as T from 'three'
import {yarn} from './paper'

// Camera space +Z is towards the eye. In the open pose +Y points along
// the fingers, +Z is the back of the glove. Mirror the thumb, never the prop.
const joint=new T.SphereGeometry(.5,10,7)
let fabric:T.Texture|undefined
export function fingers(parent:T.Group,id:number,side:number){
  const knit=id<3||id===9
  const material=new T.MeshLambertMaterial({
    color:knit?(side<0?0x336260:0x95333a):[0xe8ad83,0xc99177,0xd49e7b,0xbf835e,0xe1ac86,0xe9b791][id-3],
    map:knit?(fabric??=yarn()):null
  })
  const mesh=new T.InstancedMesh(joint,material,16)
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(mesh)
  const part=new T.Object3D(),axis=new T.Vector3(0,1,0)
  const a=new T.Vector3(),b=new T.Vector3(),delta=new T.Vector3()
  let index=0,previous=-1
  function segment(x:number,y:number,z:number,width:number){
    b.set(x,y,z)
    delta.subVectors(b,a)
    const length=delta.length()
    part.position.lerpVectors(a,b,.5)
    part.quaternion.setFromUnitVectors(axis,delta.normalize())
    part.scale.set(width,length+width*.68,width*.93)
    part.updateMatrix()
    mesh.setMatrixAt(index++,part.matrix)
    a.copy(b)
  }
  return (curl:number,gripping:boolean)=>{
    const key=gripping?2:curl
    if(previous===key)return
    previous=key;index=0
    part.position.set(gripping?.036:0,0,0)
    part.quaternion.identity()
    if(gripping)part.scale.set(.054,.11,.091)
    else part.scale.set(.095,.117,.053)
    part.updateMatrix();mesh.setMatrixAt(index++,part.matrix)
    for(let i=0;i<4;i++){
      const width=(knit?.025:.023)-.001*i
      if(gripping){
        const y=.034-i*.022
        a.set(.032,y,-.016)
        segment(.006,y,-.033,width)
        segment(-.026,y,-.016,width)
        segment(-.025,y,.014,width*.95)
      }else{
        const length=[.079,.09,.083,.066][i],x=(i-1.5)*.0205*side
        a.set(x,.033-(i===3?.01:0),0)
        let angle=.035
        for(let j=0;j<3;j++){
          angle+=curl*(.64+i*.064)*(j===1?1.35:.87)
          const l=length*(j===0?.44:j===1?.31:.25)
          segment(a.x+l*x*(4-3*curl),a.y+Math.cos(angle)*l,a.z-Math.sin(angle)*l,width-j*.001)
        }
      }
    }
    if(gripping){
      a.set(.035,.013,.018)
      segment(.021,.038,.034,.034)
      segment(-.007,.045,.031,.029)
      segment(-.025,.028,.016,.025)
    }else{
      a.set(-side*.021,-.021,-.006)
      segment(-side*.044,.002,-.011,.035)
      segment(-side*(.058-.02*curl),.024,-.021-.022*curl,.029)
      segment(-side*(.061-.04*curl),.047,-.024-.033*curl,.025)
    }
    mesh.instanceMatrix.needsUpdate=true
  }
}
