import * as T from 'three'
const {smoothstep}=T.MathUtils

// A moving head, joined to the collar by a swept curve in torso space.
export function smiling(source:T.BufferGeometry){
  // The original face stays bound. Move the lip corners and cheeks on her
  // own mesh, without substituting a different portrait or hiding the beard.
  const neutral=source.clone(),smile=neutral.clone()
  const uv=smile.attributes.uv,vertices=smile.attributes.position
  for(let k=0;k<vertices.count;k++){
    if(vertices.getZ(k)<.055)continue
    const x=Math.abs(uv.getX(k)-.5),y=uv.getY(k)
    const corner=Math.exp(-(((x-.18)/.086)**2)-(((y-.29)/.095)**2))
    const cheek=Math.exp(-(((x-.245)/.105)**2)-(((y-.44)/.12)**2))
    const lip=Math.exp(-((x/.075)**2)-(((y-.27)/.08)**2))
    const lid=Math.exp(-(((x-.19)/.085)**2)-(((y-.59)/.055)**2))
    vertices.setY(k,vertices.getY(k)+corner*.015+cheek*.005+lid*.002-lip*.002)
    vertices.setX(k,vertices.getX(k)*(1+.105*corner))
    vertices.setZ(k,vertices.getZ(k)+cheek*.004)
  }
  smile.computeVertexNormals()
  neutral.morphAttributes.position=[vertices]
  neutral.morphAttributes.normal=[smile.attributes.normal]
  return neutral
}
export function stare(head:T.Object3D){
  const torso=head.parent!,rest=head.position.clone()
  const face=head.getObjectByName('photographicFace') as T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>
  face.geometry=smiling(face.geometry)
  face.updateMorphTargets()
  const beard=head.getObjectByName('stageBeard')
  const path=new T.CubicBezierCurve3()
  // Deform the existing neck. Sharing vertices around each ring avoids
  // a lighting seam, and the resting mesh never protrudes through a bend.
  const neck=torso.getObjectByName('neck') as T.Mesh<T.BufferGeometry>
  const resting=neck.geometry,geo=new T.BufferGeometry()
  const sides=8,segments=26,index:number[]=[]
  for(let j=0;j<segments;j++)for(let k=0;k<sides;k++){
    const a=j*sides+k,b=j*sides+(k+1)%sides
    index.push(a,b,a+sides,b,b+sides,a+sides)
  }
  geo.setIndex(index)
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array((segments+1)*sides*3),3).setUsage(T.DynamicDrawUsage))
  neck.frustumCulled=false
  const point=new T.Vector3(),normal=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3()
  const target=new T.Vector3(),q=new T.Quaternion(),local=new T.Quaternion()
  const pos=geo.attributes.position
  const facing=new T.Matrix4()
  return (amount:number,camera:T.PerspectiveCamera,studio=false,preview?:number,cabinetAngle?:number)=>{
    head.position.copy(rest)
    neck.geometry=amount>.001?geo:resting
    const expression=preview??smoothstep(amount,.12,.94)
    face.morphTargetInfluences![0]=expression
    // The same beard height in both comparison poses keeps the lips visible.
    if(beard)beard.position.y=-.032
    if(neck.geometry===resting)return
    if(studio)torso.localToWorld(target.set(.36,1.13,1.06))
    else if(cabinetAngle!==undefined)target.set(camera.position.x+Math.sin(cabinetAngle)*.78,camera.position.y+.035,camera.position.z-Math.cos(cabinetAngle)*.78)
    else camera.localToWorld(target.set(Math.min(.21,camera.aspect*.17),.045,-.62))
    head.position.lerp(torso.worldToLocal(target),amount)
    head.getWorldPosition(point)
    q.setFromRotationMatrix(facing.lookAt(camera.position,point,camera.up))
    torso.getWorldQuaternion(local).invert()
    head.quaternion.slerp(local.multiply(q),amount)
    head.rotateZ(-.17*amount)
    // Start inside the ribbed collar, with the resting neck's forward
    // slope. Keep the end inside the skull even as the head turns.
    path.v0.set(0,.539,.0039)
    path.v3.copy(head.position).add(point.set(0,-.025,-.009).multiply(head.scale).applyQuaternion(head.quaternion))
    path.v1.copy(path.v0).add(point.set(0,.069+.94*amount,.01+.124*amount))
    path.v2.copy(path.v3).add(point.set(0,-.069-.15*amount,-.01-.39*amount).applyQuaternion(head.quaternion))
    up.set(1,0,0)
    for(let j=0;j<=segments;j++){
      const t=j/segments
      path.getPoint(t,point);path.getTangent(t,normal)
      side.crossVectors(normal,up).normalize();up.crossVectors(side,normal).normalize()
      const r=.072-.010*smoothstep(t,0,.46)+.004*smoothstep(t,.74,1)
      for(let k=0;k<sides;k++){
        const a=k*2*Math.PI/sides
        target.copy(point).addScaledVector(side,(r-.001)*Math.sin(a)).addScaledVector(up,r*Math.cos(a))
        pos.setXYZ(j*sides+k,target.x,target.y,target.z)
      }
    }
    pos.needsUpdate=true;geo.computeVertexNormals()
  }
}

export function surprise(root:T.Group){
  const parcel=new T.Group(),lid=new T.Group()
  parcel.name='礼盒'
  root.add(parcel);parcel.add(lid)
  const crimson=new T.MeshLambertMaterial({color:0x9d1326,emissive:0x330509})
  const ribbon=new T.MeshLambertMaterial({color:0xf9c361,emissive:0x63441a})
  function panel(parent:T.Group,w:number,h:number,d:number,x:number,y:number,z:number,gold=false){
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),gold?ribbon:crimson)
    mesh.position.set(x,y,z);parent.add(mesh)
  }
  const front=new T.Group()
  front.position.z=.48;parcel.add(front)
  for(const s of [-1,1]){
    panel(s>0?front:parcel,1,.72,.035,0,.36,s>0?0:-.48)
    panel(parcel,.035,.72,.98,.48*s,.36,0)
    panel(s>0?front:parcel,.14,.72,.038,0,.36,s>0?0:-.48,true)
    panel(parcel,.038,.72,.14,.48*s,.36,0,true)
    const loop=new T.Mesh(new T.TorusGeometry(.126,.034,4,12),ribbon)
    loop.position.set(s*.125,.146,.5);loop.rotation.z=s*.47;loop.scale.y=.55;lid.add(loop)
  }
  panel(lid,1.05,.14,1.05,0,0,.5)
  panel(lid,.145,.15,1.06,0,0,.5,true)
  panel(lid,1.06,.15,.145,0,0,.5,true)
  const pelvis=root.getObjectByName('pelvis')!,body=root.getObjectByName('body')!
  const head=root.getObjectByName('head')!
  const joints=(name:string)=>{const parts:T.Object3D[]=[];root.traverse(o=>{if(o.name===name)parts.push(o)});return parts}
  const thighs=joints('hip'),knees=joints('knee'),arms=joints('shoulder'),elbows=joints('elbow')
  // The soles stay on the floor. Thigh and shin fold in opposite directions.
  parcel.scale.set(1.48,1.68,1.6)
  lid.position.set(0,.74,-.5)
  return (t:number,shake=0)=>{
    parcel.visible=t>=0
    pelvis.visible=t<0||t>.54
    if(t<0)return
    const fold=1-smoothstep(t,.83,1.97)
    const h=pelvis.userData.standing,angle=1.19*fold
    parcel.rotation.z=shake
    lid.rotation.x=-2.55*smoothstep(t,.55,.98)
    front.rotation.x=1.51*smoothstep(t,.74,1.16)
    pelvis.position.set(0,h*Math.cos(angle)+.105*fold,-.22*fold)
    if(!fold)return
    body.rotation.x=.11+.96*fold
    head.rotation.x=-.11-.5*fold+.45*fold*(1-smoothstep(t,.72,1.21))
    for(const hip of thighs)hip.rotation.x=-angle
    for(const knee of knees)knee.rotation.x=angle*2
    for(const arm of arms){
      arm.rotation.x=.076-1.46*fold
      arm.rotation.z=Math.sign(arm.position.x)*(.094-.28*fold+Math.sin(fold*Math.PI)*.56)
    }
    for(const elbow of elbows)elbow.rotation.x=-.16-1.65*fold
  }
}
