import * as T from 'three'
import {stare,surprise} from './apparitions'
import { model } from './uniform'

type Girl = { x: number; z: number; yaw: number; visible: boolean; action: string }
const {sin,cos,PI,abs,max} = Math
const tau=PI*2

export const impactTime=.7
export function portraitSister(index=0){
  const {root,arms,body,head,pelvis}=model(index)
  const {shoulder,elbow,wrist}=arms[0]
  const tip=root.getObjectByName('impact')!
  const point=new T.Vector3()
  // Normalised time from the start of the close-up. Use the identical arm
  // motion in the wardrobe, without the camera move or the impact sound.
  function strike(t:number,aimAtCamera=false){
    const {smoothstep,lerp}=T.MathUtils
    const up=smoothstep(t,0,.42)*(1-smoothstep(t,.79,1))
    const down=smoothstep(t,.41,impactTime)
    const pose=(rest:number,high:number,low:number)=>lerp(rest,lerp(high,low,down),up)
    // The hips lead, the shoulder unwinds and the forearm follows through.
    const load=smoothstep(t,0,.32),turn=smoothstep(t,.30,.62)
    const recovery=1-smoothstep(t,.74,1)
    const twist=(-.42*load+.89*turn)*recovery
    pelvis.rotation.y=twist*.25
    body.rotation.y=twist*.75
    body.rotation.x=.062+index*.024+pose(0,-.15,.24)
    head.rotation.y=-twist*.89
    head.rotation.x=-body.rotation.x
    shoulder.rotation.set(pose(0,-1.88,-1.36),pose(0,-.21,-.29),pose(-.094,-.48,.05),'YXZ')
    elbow.rotation.x=pose(-.16,-1.31,-.24)
    wrist.rotation.set(pose(-.39,-.08,.02),pose(-.21,-.24,-.12),pose(0,.09,-.04))
    arms[1].shoulder.rotation.set(pose(0,-.72,.92),0,pose(.094,.25,.42))
    arms[1].elbow.rotation.x=pose(-.16,-.48,-.39)
    const aim=smoothstep(t,.49,impactTime)*(1-smoothstep(t,.75,.86))
    if(aimAtCamera&&aim>0){
      root.worldToLocal(tip.getWorldPosition(point))
      // Leave room in front of the near plane for the clapper and star tips.
      point.z+=index===2?.205:.15
      root.position.lerp(point.negate(),aim)
    }
  }
  return {root,strike}
}

function ashMark(scene: T.Scene) {
  const mark = new T.Group()
  scene.add(mark)
  const radius = 3.2
  const signal = new T.MeshBasicMaterial({color:0xffdfaa,side:T.DoubleSide})
  const ring = new T.Mesh(new T.RingGeometry(radius-.11,radius,80),signal)
  ring.rotation.x = -Math.PI/2
  ring.position.y=.036
  mark.add(ring)
  const warning:number[]=[]
  const xy=(r:number,a:number)=>[r*sin(a),.033,r*cos(a)]
  for(let k=0;k<24;k++){
    const a=k*tau/24,b=(k+.69)*tau/24
    warning.push(...xy(radius,a),...xy(radius,b),...xy(radius-.24,a),
      ...xy(radius-.24,a),...xy(radius,b),...xy(radius-.24,b))
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(warning,3))
  const dashes=new T.Mesh(geometry,signal)
  mark.add(dashes)
  const ashes = new T.BufferAttribute(new Float32Array(160*3),3)
  const dustGeo = new T.BufferGeometry()
  dustGeo.setAttribute('position',ashes)
  const dust = new T.Points(dustGeo,new T.PointsMaterial({color:0xe5d4c2,size:.055}))
  dust.frustumCulled=false
  mark.add(dust)
  return (t:number,g?:Girl) => {
    mark.visible=!!g?.visible && (g.action==='ash'||g.action==='block')
    if (!mark.visible || !g) return
    mark.position.set(g.x,0,g.z)
    ring.visible=g.action==='block'
    dashes.visible=!ring.visible
    dashes.rotation.y=t*.34
    for (let j=0;j<ashes.count;j++) {
      const a=j*2.4+t*.54, r=(.2+((j*37)%101)/101)*2.5
      ashes.setXYZ(j,r*Math.sin(a),3.2-((j*.153+t*.97)%3.2),r*Math.cos(a))
    }
    ashes.needsUpdate=true
  }
}

export function createActors(scene:T.Scene,camera?:T.PerspectiveCamera) {
  const contact=new T.MeshBasicMaterial({color:0x0b0509,transparent:true,opacity:.57,depthWrite:false})
  const shadow=new T.CircleGeometry(.41,16)
  const rigs=[0,1,2].map(model)
  for(const {root} of rigs){
    const shade=new T.Mesh(shadow,contact)
    shade.rotation.x=-PI/2
    shade.position.y=.026
    shade.scale.y=.72
    root.add(shade)
    scene.add(root)
  }
  const ash=ashMark(scene),stretch=stare(rigs[1].head),emerge=surprise(rigs[2].root)
  return (time:number,girls:Girl[],reach=0,giftTime=-1)=>{
    ash(time,girls[2])
    rigs.forEach((rig,i)=>{
      const {root,pelvis,body,head,arms,pom}=rig
      const g=girls[i]
      root.visible=!!g?.visible
      if(!root.visible){rig.previous='';return}
      if(rig.previous!==g.action||time<rig.since){
        rig.since=time;rig.previous=g.action
      }
      const t=time-rig.since
      root.position.set(g.x,0,g.z)
      root.rotation.y=g.yaw
      const run=g.action==='chase',walk=g.action==='walk',warn=g.action==='warn'
      const stop=g.action==='check',block=g.action==='block'
      const stride=run ? .55 : walk ? .309 : 0
      const phase=time*(run ? 12 : 6.5)+i
      const swing=sin(phase)*stride
      const count=warn&&i===1 ? Math.min(3,1+Math.floor(t/.8)) : 0
      const arc=warn&&i===0 ? sin(Math.min(1,t/.73)*tau*2) : 0
      pelvis.position.set(0,pelvis.userData.standing-.023*abs(swing),0)
      body.rotation.x=run ? .19 : warn&&i===0 ? .134 : .062+i*.024
      body.rotation.y=.125*swing
      rig.drape(swing)
      head.rotation.x=-body.rotation.x+(warn ? .064 : .023)
      head.rotation.z=count ? (count-2)*.086 : stop||run ? 0 : .032*sin(time*1.8+i)
      head.rotation.y=warn||stop||run ? 0 : sin(time*1.1+i)*.16
      if(i===1&&camera)stretch(T.MathUtils.smoothstep(reach,0,1),camera)
      pom.rotation.x=i===0?.6*swing+.26*arc:.14*swing
      for(const {shoulder,elbow,wrist,hip,knee,s} of arms){
        const lift=stop||(warn&&(s===-1||count===3))
        shoulder.rotation.z=s*(block ? 1.19 : lift ? .36 : .094)
        shoulder.rotation.x=lift ? -1.64+.28*arc : run ? .28+.95*s*swing : .076+.8*s*swing
        elbow.rotation.x=lift ? -.91 : run ? -.98 : block ? -.18 : -.16
        wrist.rotation.x=lift ? -.1+.42*arc : run ? .41 : s===-1 ? -.39 : .056
        wrist.rotation.y=s*(lift ? .2 : s===-1 ? .21 : 1.15)
        hip.rotation.x=-s*swing
        knee.rotation.x=stride*max(0,s*cos(phase))*.95
      }
      if(i===2)emerge(giftTime)
    })
  }
}
