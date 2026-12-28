import * as T from 'three'
import {frog} from './champions'
import {domainTime,dropAt,sealAt,firstContact,waveStep,waves,spokes,wheelAngle,type Duel} from './duel'

const {sin,cos,PI}=Math
const {smoothstep:step,lerp}=T.MathUtils
const gold=0xffce70,ivory=0xfff2c9,jade=0x229c90,red=0xd33127,iron=0x302436
const up=new T.Vector3(0,1,0)
const point=new T.Vector3(),orientation=new T.Quaternion()

// Bake rigid pieces into one coloured mesh. Keep the two legs separate so
// every rank can march at a different cadence without duplicating skeletons.
function bake(root:T.Group,skip:T.Group[]=[]){
  const positions:number[]=[],colors:number[]=[],normals:number[]=[],indices:number[]=[]
  root.updateMatrixWorld(true)
  root.traverseVisible(m=>{
    if(!(m instanceof T.Mesh)||skip.includes(m.parent as T.Group))return
    const geo:T.BufferGeometry=m.geometry
    const {position,normal,color}=geo.attributes
    const base=positions.length/3,n=new T.Matrix3().getNormalMatrix(m.matrixWorld)
    for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld)
      positions.push(point.x,point.y,point.z)
      point.fromBufferAttribute(normal,i).applyMatrix3(n).normalize()
      normals.push(point.x,point.y,point.z)
      if(color)colors.push(color.getX(i),color.getY(i),color.getZ(i))
      else colors.push(m.material.color.r,m.material.color.g,m.material.color.b)
    }
    for(let i=0;i<(geo.index?.count??position.count);i++)indices.push(base+(geo.index?.getX(i)??i))
  })
  const g=new T.BufferGeometry()
  for(const [name,data] of Object.entries({position:positions,color:colors,normal:normals}))
    g.setAttribute(name,new T.Float32BufferAttribute(data,3))
  g.setIndex(indices)
  return g
}

function weapon(kind:number){
  const group=new T.Group()
  function piece(g:T.BufferGeometry,c:number,x:number,y:number,z=0){
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({color:c}))
    mesh.position.set(x,y,z);group.add(mesh);return mesh
  }
  function plate(c:number,points:number[][],z=0,depth=.046){
    const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
    piece(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),c,0,0,z-depth/2)
  }
  const pole=kind===4
  const bottom=pole?-1.04:-.46,top=pole?1.07:.19
  piece(new T.CylinderGeometry(.04,.04,top-bottom,9),pole?0x194842:iron,0,(bottom+top)/2)
  for(const y of [bottom,top,top-.1,bottom+.105])
    piece(new T.CylinderGeometry(.056,.056,.058,9),gold,0,y)
  piece(new T.OctahedronGeometry(.084),red,0,bottom-.07).scale.y=1.65
  if(pole){
    // Swept crescent, inset jade fuller, raised spine and two silk streamers.
    plate(0x27796d,[[-.06,1],[-.19,1.24],[-.14,1.26],[-.26,1.47],[-.2,1.47],[-.35,1.92],[-.02,1.75],[.145,1.57],[.22,1.35],[.16,1.16],[.054,1]])
    plate(ivory,[[-.35,1.92],[.01,1.78],[.22,1.59],[.3,1.35],[.26,1.12],[.08,.96],[.16,1.23],[.15,1.42],[.055,1.62]])
    plate(gold,[[-.24,1.75],[.038,1.48],[.09,1.27],[.024,1.14],[.008,1.35]],.028,.009)
    piece(new T.OctahedronGeometry(.123),gold,0,1.055).scale.y=1.44
    piece(new T.OctahedronGeometry(.052),red,0,1.07,.105)
    for(const s of [-1,1])plate(red,[[-.02,.99],[-.18,.87],[-.31,.58+s*.09],[-.17,.68],[-.1,.85]],.07*s)
  }else if(kind===2){
    for(const s of [-1,1])plate(s<0?jade:ivory,[[0,.23],[s*.4,.08],[s*.31,.42],[s*.4,.74],[0,.55]])
    piece(new T.ConeGeometry(.09,.78,6),gold,0,.57)
  }else{
    const spear=kind===1,curve=kind===3?.26:0,w=spear?.145:.105
    const h=spear?.58:.19
    if(spear)piece(new T.CylinderGeometry(.029,.036,.44,6),red,0,.39)
    else piece(new T.BoxGeometry(.53,.062,.105),gold,0,.16)
    for(const s of [-1,1])plate(s<0?ivory:kind===3?jade:0x94b1bd,[[0,h],[w*s,h+.066],[w*s+curve*.35,.85],[curve,1.25],[curve*.31,.83]])
    piece(new T.OctahedronGeometry(.09),red,0,h)
  }
  return new T.Mesh(bake(group),new T.MeshPhongMaterial({vertexColors:true,emissive:0x462219,shininess:55,side:T.DoubleSide}))
}

function march(scene:T.Scene){
  const {root,legs}=frog(),count=waves*6
  const material=new T.MeshPhongMaterial({vertexColors:true,emissive:0x472508})
  const army=[root,...legs].map((part,i)=>{
    // With a full meter, the next cast can start before the last rank hits.
    const mesh=new T.InstancedMesh(bake(part,i?[]:legs),material,count*2)
    mesh.frustumCulled=false;scene.add(mesh);return mesh
  })
  const pawn=new T.Object3D(),stride=new T.Matrix4(),pose=new T.Matrix4()
  return (f:Duel)=>{
    for(const m of army)m.visible=f.summons.length>0&&f.fighting
    if(!army[0].visible)return
    let index=0
    for(const wave of f.summons)for(let i=0;i<count;i++){
      const dx=sin(wave.heading),dz=cos(wave.heading)
      const row=Math.floor(i/6),age=f.time-wave.start-row*waveStep
      if(age<0||age>=firstContact)continue
      const u=age/firstContact,j=i%6-2.5,side=j*1.27,back=1.75+row*.42
      const x=wave.from.x+dz*side-dx*back,z=wave.from.z-dx*side-dz*back
      const beat=age*22+i*1.72
      const height=lerp(.73+row*.24,2.5+f.height,u)+sin(PI*u)*(1.26+Math.abs(j)*.54)
      pawn.position.set(lerp(x,f.boss.x,u),height+.12*Math.abs(sin(beat)),lerp(z,f.boss.z,u))
      pawn.rotation.set(.22,Math.atan2(f.boss.x-x,f.boss.z-z),.1*sin(beat),'YXZ')
      pawn.scale.setScalar(.77*step(u,0,.16)*(1-step(u,.86,1)))
      pawn.updateMatrix();army[0].setMatrixAt(index,pawn.matrix)
      for(let leg=1;leg<3;leg++){
        const angle=(leg===1?1:-1)*.83*sin(beat)
        stride.makeRotationX(angle).setPosition(0,.25*(cos(angle)-1),.25*sin(angle))
        army[leg].setMatrixAt(index,pose.multiplyMatrices(pawn.matrix,stride))
      }
      index++
    }
    for(const m of army){m.count=index;m.instanceMatrix.needsUpdate=true}
  }
}

export function domain(scene:T.Scene,sword:T.Group){
  const arsenal=[0,1,2,3].map(weapon)
  const glaive=weapon(4),discard=sword.clone()
  sword.parent!.add(glaive);scene.add(discard)
  const fan=new T.Group(),seal=new T.Group(),sky=new T.Group()
  scene.add(fan,seal,sky)
  function halo(node:T.Object3D,r:number,c:number,width=.027,angle=PI*2){
    const m=new T.Mesh(new T.RingGeometry(r-width,r,96,1,0,angle),
      new T.MeshBasicMaterial({color:c,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    node.add(m);return m
  }
  const sockets=Array.from({length:spokes},(_,i)=>{
    const socket=new T.Group(),blade=arsenal[i%4].clone()
    fan.add(socket);socket.add(blade);blade.position.y=2.72
    return {socket,blade}
  })
  halo(fan,2.19,gold);halo(fan,2.04,red,.074);halo(fan,1.56,ivory,.016)
  const tracery=new T.Group();fan.add(tracery)
  // Eight groups of three broken/solid gold strokes counter-rotate within
  // the weapon ring. Batch the strokes into one mesh.
  const strokes=new T.Group(),bar=new T.BoxGeometry(),foil=new T.MeshBasicMaterial({color:gold})
  for(let i=0;i<8;i++){
    const rune=new T.Group();strokes.add(rune);rune.rotation.z=i*PI/4
    for(let j=0;j<3;j++){
      const split=i&(1<<j)
      for(const x of split?[-.174,.174]:[0]){
        const line=new T.Mesh(bar,foil);rune.add(line)
        line.position.set(x,1.1+j*.133,0)
        line.scale.set(split?.25:.598,.058,.018)
      }
    }
  }
  tracery.add(new T.Mesh(bake(strokes),new T.MeshBasicMaterial({vertexColors:true})))
  const motif=new T.Mesh(new T.OctahedronGeometry(.135),new T.MeshBasicMaterial({color:gold}))
  for(let i=0;i<spokes;i++){
    const a=i*2*PI/spokes
    const gem=motif.clone()
    gem.position.set(-1.8*sin(a),1.8*cos(a),0);gem.rotation.z=a;gem.scale.set(.46,1.55,.55)
    tracery.add(gem)
  }
  const pillars=Array.from({length:24},(_,i)=>{
    const m=arsenal[i%4].clone(),a=i*PI/12
    m.position.set(sin(a)*12.65,0,cos(a)*12.65);m.rotation.set(0,a,PI)
    sky.add(m);return m
  })
  seal.rotation.x=-PI/2;seal.position.y=.021
  halo(seal,10.8,gold,.055);halo(seal,10.63,red,.11)
  const glyphs=new T.Group();seal.add(glyphs)
  for(let i=0;i<8;i++){
    const a=i*PI/4
    const stroke=halo(glyphs,10.31,gold,.05,PI*.21)
    stroke.rotation.z=a
    const shard=motif.clone()
    shard.scale.set(.6,3,.5);shard.rotation.z=a;shard.position.set(-9.93*sin(a),9.93*cos(a),0)
    glyphs.add(shard)
  }
  const shock=halo(scene,1,ivory,.06),zone=halo(scene,1,red,1),timer=halo(scene,1,gold,.034)
  for(const m of [shock,zone,timer])m.rotation.x=-PI/2
  const rain=Array.from({length:5},(_,i)=>{
    const m=arsenal[i%4].clone(),rim=halo(scene,1,red,.043),fill=halo(scene,1,red,1)
    m.scale.setScalar(2.18);scene.add(m)
    rim.rotation.x=fill.rotation.x=-PI/2
    return {m,rim,fill}
  })
  const volley=Array.from({length:9},()=>arsenal[0].clone())
  for(const m of volley)scene.add(m)
  const rush=march(scene)
  const streaks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
    color:ivory,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }),96)
  streaks.frustumCulled=false;scene.add(streaks)
  const mote=new T.Object3D()
  const start=new T.Vector3(),turn=new T.Quaternion(),flat=new T.Quaternion()
  let dropped=false
  const night=new T.Color(0x281117),scarlet=new T.Color(0x601224),haze=new T.Color(0x32141a)
  const light=new T.PointLight(0xff7c35,0,19,1.4);scene.add(light)
  return (f:Duel,yaw:number,still:boolean,death:number)=>{
    const t=f.time,b=f.boss,cut=f.transforming
    const sec=cut?f.elapsed:f.phase?domainTime:0
    const reveal=step(sec,sealAt-.24,sealAt+.68)
    const flash=sin(PI*step(sec,sealAt-.22,sealAt+.47))
    const plunge=f.enemy==='plunge',wind=f.state==='windup',recover=f.state==='recover'
    const spin=f.state==='spinning',swing=f.enemy==='spin'
    const hit=plunge&&recover?1-step(f.elapsed,0,.64):0
    const lift=step(f.height,0,3)
    const air=f.height*(1-death)
    const scale=(.65+.35*lift)*reveal*(1-death)
    const facing=new T.Quaternion().setFromAxisAngle(up,yaw)
    const bladeHand=sword.parent!
    sword.visible=sec<dropAt
    if(sword.visible)dropped=false
    if(!sword.visible&&!dropped){
      sword.updateWorldMatrix(true,false)
      sword.matrixWorld.decompose(start,turn,discard.scale)
      flat.setFromEuler(new T.Euler(PI/2,yaw+.68,0,'YXZ'))
      dropped=true
    }
    discard.visible=dropped&&sec<sealAt+.6
    if(discard.visible){
      const u=step(sec,dropAt,dropAt+1.07)
      discard.position.copy(start)
      discard.position.x-=cos(yaw)*3.9*u;discard.position.z+=sin(yaw)*3.9*u
      discard.position.y=lerp(start.y,.115,u)+sin(PI*u)*1.65-step(sec,sealAt,sealAt+.6)
      discard.quaternion.copy(turn).slerp(flat,u);discard.rotateZ(2*PI*u)
    }
    glaive.visible=scale>.01
    if(glaive.visible){
      const chop=f.enemy==='cone'||plunge
      const attack=chop&&wind?step(f.elapsed/f.duration,.62,1):0
      const follow=chop&&recover?1-step(f.elapsed,.08,.59):0
      const sweep=spin||f.state==='rushing'?1:swing&&wind?step(f.elapsed,.3,1):swing&&recover?1-step(f.elapsed,0,.47):0
      const pose=new T.Euler(.13+1.63*(attack+follow),.06+.76*attack,.46+1.13*sweep+.08*sin(3*t),'YXZ')
      glaive.quaternion.copy(bladeHand.getWorldQuaternion(orientation)).invert().multiply(facing).multiply(orientation.setFromEuler(pose))
      glaive.scale.setScalar(reveal)
    }
    fan.visible=seal.visible=sky.visible=scale>.01
    fan.position.set(b.x-1.45*sin(yaw),3.65+air,b.z-1.45*cos(yaw));fan.rotation.y=yaw
    fan.scale.setScalar(scale);tracery.rotation.z=-.36*t
    for(const [i,{socket,blade}] of sockets.entries()){
      socket.rotation.z=wheelAngle(t,i)+(still?0:2.7*(1-reveal))
      blade.scale.setScalar(step(sec,sealAt+.04*i,sealAt+.04*i+.56))
      blade.visible=!f.blades.some(s=>s.slot===i&&s.y>1)
    }
    seal.scale.setScalar(step(sec,sealAt,sealAt+1.14));glyphs.rotation.z=still?0:.09*t
    for(const [i,m] of pillars.entries()){
      const u=step(sec,sealAt+i%6*.085,sealAt+1+i%6*.085)
      m.position.y=-3+u*(5.7+(still?0:.39*sin(i+t*2))+i%2)
      m.scale.setScalar(1.55)
    }
    const intensity=reveal*(1-death)
    const skyColor=scene.background as T.Color
    skyColor.copy(night).lerp(scarlet,intensity)
    scene.fog!.color.copy(haze).lerp(scarlet,intensity*.61)
    light.position.set(b.x,4.3+air,b.z)
    light.intensity=9*intensity+(still?0:112*flash+hit*75)
    const eruption=cut?step(sec,sealAt-.15,sealAt+1.52):1-hit
    streaks.visible=!still&&eruption>0&&eruption<1
    if(streaks.visible){
      streaks.material.opacity=1-step(eruption,.51,1)
      for(let i=0;i<streaks.count;i++){
        const a=i*2.39996,d=eruption*(3.8+10*sin(i*36)**2)
        const h=sin(PI*eruption)*(1+5.2*cos(i*13)**2)
        mote.position.set(b.x+sin(a)*d,h,b.z+cos(a)*d)
        mote.rotation.set(PI*.5-.91*cos(eruption*PI),a,0,'YXZ')
        mote.scale.set(.022,.25+.55*sin(i)**2,.022)
        mote.updateMatrix();streaks.setMatrixAt(i,mote.matrix)
      }
      streaks.instanceMatrix.needsUpdate=true
    }
    shock.visible=hit>0||cut&&sec>sealAt
    shock.position.set(b.x,.12,b.z)
    const pulse=hit?1-hit:step(sec,sealAt,sealAt+1.28)
    shock.scale.setScalar(.01+pulse*23);shock.material.opacity=1-pulse
    zone.visible=timer.visible=f.fighting&&(plunge&&wind||swing&&wind||spin)
    if(zone.visible){
      const u=spin?1:1-f.wait/f.duration
      zone.position.set(plunge?0:b.x,.043,plunge?0:b.z)
      zone.scale.setScalar(f.radius);zone.material.opacity=.1+.32*u
      timer.position.copy(zone.position);timer.position.y=.05
      timer.scale.setScalar(f.radius*(spin?1:1-u))
    }
    for(const [i,{m,rim,fill}] of rain.entries()){
      const target=f.marks[i]
      rim.visible=fill.visible=m.visible=!!target&&f.enemy==='rain'&&f.fighting&&(wind||recover)
      if(!m.visible)continue
      const u=wind?1-f.wait/f.duration:1
      const fade=wind?1:1-step(f.elapsed,.15,.6)
      rim.position.set(target.x,.04,target.z);fill.position.copy(rim.position)
      rim.scale.setScalar(f.radius);fill.scale.setScalar(f.radius*u)
      rim.material.opacity=.92*fade;fill.material.opacity=(.14+.29*u)*fade
      m.position.set(target.x,2.62+7*(1-step(u,.63,1))-4.5*(1-fade),target.z)
      m.rotation.set(0,t*3,PI)
    }
    for(const [i,m] of volley.entries()){
      const s=f.blades[i]
      m.visible=f.phase&&!!s&&f.fighting
      if(!m.visible)continue
      m.geometry=arsenal[s.slot%4].geometry
      m.position.set(s.x,s.y,s.z)
      m.quaternion.setFromUnitVectors(up,point.set(s.vx,s.y>1?s.vy:0,s.vz).normalize())
    }
    rush(f)
  }
}
