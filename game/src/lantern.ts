import * as T from 'three'

function flashlight(body:T.Group){
  const black=0x1d191c,red=0x482524,metal=0x795840,brass=0xcfa569
  const materials=new Map<number,T.MeshPhongMaterial>()
  function part(geometry:T.BufferGeometry,x:number,y:number,z:number,col:number){
    if(!materials.has(col))materials.set(col,new T.MeshPhongMaterial({
      color:col,flatShading:true,specular:col===brass?0x987654:0x31252a,shininess:22,
      emissive:col,emissiveIntensity:.07
    }))
    const m=new T.Mesh(geometry,materials.get(col))
    m.position.set(x,y,z)
    body.add(m)
    return m
  }
  function ring(z:number,front:number,back:number,len:number,color:number){
    const m=part(new T.CylinderGeometry(front,back,len,16),0,0,z,color)
    m.rotation.x=-Math.PI/2
    return m
  }
  ring(0,.019,.019,.136,black)
  ring(-.068,.036,.021,.052,0x303432)
  ring(-.094,.037,.037,.022,red)
  for(const z of [-.106,-.084])ring(z,.0378,.0378,.004,brass)
  for(const z of [-.056,-.048,-.042,-.035])ring(z,.0255,.0255,.004,metal)
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8
    const m=part(new T.BoxGeometry(.004,.003,.039),Math.sin(a)*.019,Math.cos(a)*.019,-.008,metal)
    m.rotation.z=-a
  }
  part(new T.BoxGeometry(.016,.007,.025),0,.021,-.009,black)
  const button=part(new T.BoxGeometry(.011,.004,.012),0,.026,-.01,brass)
  ring(.061,.021,.021,.012,metal)
  return {part,button}
}

// The starting cart faces west. Rest the brass rim and tail cap on the
// cardboard just beside the packing tape, with the lens turned into the room.
export function placeFlashlight(scene:T.Scene,x:number,z:number){
  const item=new T.Group(),body=new T.Group()
  item.position.set(x,.7645,z)
  item.rotation.y=1.4
  scene.add(item);item.add(body)
  flashlight(body)
  body.scale.setScalar(2.15)
  body.rotation.x=.111
  body.position.y=.061
  const glass=new T.Mesh(new T.CircleGeometry(.032,16),new T.MeshPhongMaterial({
    color:0xd8c69c,emissive:0x91784a,specular:0xfff9de,shininess:35
  }))
  glass.position.z=-.107;glass.rotation.y=Math.PI;body.add(glass)
  const shadow=new T.Mesh(new T.CircleGeometry(1,20),
    new T.MeshBasicMaterial({color:0x20120a,transparent:true,opacity:.55,depthWrite:false}))
  shadow.rotation.x=-Math.PI/2
  shadow.scale.set(.058,.192,1)
  shadow.position.set(.009,.002,-.042)
  item.add(shadow)
  return item
}

// Remaining charge doubles as the animation clock. Turning the light off
// or pausing cannot restart a warning or drain the battery while dark.
export const warningLevels=[10,3,1.28] as const
export function beamStrength(charge:number,cells:number,still:boolean){
  const [low,critical,fading]=warningLevels
  if(cells>0||charge>low)return 1
  if(charge<=0)return 0
  const dip=still?.55:.08
  if(charge>low-.19||(charge<=critical&&charge>critical-.19))return dip
  if(charge>fading)return 1
  // Three short interruptions, then the filament fades out.
  if(charge>1.1||(charge<.86&&charge>.67)||(charge<.44&&charge>.27))return dip
  return Math.min(.82,charge*4)
}

// 1930s ribbed inspection light held just inside the near plane.
export function inspectionLight(camera:T.PerspectiveCamera){
  const hand=new T.Group()
  camera.add(hand)
  const beam=new T.SpotLight(0xffeed2,22,24,.48,.84,.86)
  beam.position.set(.04,-.035,-.265)
  beam.target.position.set(0,-.12,-5)
  camera.add(beam,beam.target)
  const {part,button}=flashlight(hand)
  const red=0x482524
  const grip=new T.IcosahedronGeometry(1,1)
  part(grip,.012,-.025,.044,red).scale.set(.047,.033,.055)
  for(let i=0;i<3;i++){
    const finger=part(grip,-.014,-.005,.02+i*.014,0x731f21)
    finger.scale.set(.017,.017,.012)
    finger.rotation.z=.48
  }
  part(grip,.015,.014,.028,0x9d3630).scale.set(.017,.014,.029)
  let sway=0
  return (on:boolean,visible:boolean,stride:number,moving:boolean,t:number,still:boolean,dt:number,strength=1,raise=1)=>{
    // Keep the same shader variant when clicking the switch.
    beam.intensity=on&&visible?22*strength*raise:0
    beam.target.position.y=-.12-3*(1-raise)
    hand.visible=visible
    button.position.z=on?-.014:-.003
    const aspect=Math.min(camera.aspect,2.25)
    const size=Math.min(1,aspect/.95)
    hand.scale.setScalar(.55*size)
    sway+=((moving?1:0)-sway)*(1-Math.exp(-dt*11))
    const bob=still?0:sway*Math.sin(stride*4)*.006+Math.sin(t*2.3)*.0014
    hand.position.set(.078*aspect,-.096+bob-(on?0:.014)-.16*(1-raise),-.182)
    hand.rotation.set(.19+bob*2-(on?0:.28)-.52*(1-raise),.32*aspect,.18+bob*3,'YXZ')
  }
}
