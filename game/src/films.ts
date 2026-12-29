import * as T from 'three'
import {uniform} from './fabrics'
import {createWorld} from './world'
import {boxes} from './factory'
import {general,arena} from './finale-art'
import {portraitSurface} from './portrait'
import type {champion} from './champions'
import {model,neutralFit,fitSister,courtDetails} from './uniform'
import portraits from './friends.png?inline'
import xu from './xu.webp?inline'

const {sin,cos,PI}=Math
const step=T.MathUtils.smoothstep
export const rideLength=21,closingLength=23
const cube=new T.BoxGeometry(),round=new T.SphereGeometry(.5,12,9)
const cone=new T.ConeGeometry(.5,1,8)
function piece(parent:T.Object3D,c:number,x:number,y:number,z:number,w:number,h:number,d:number,geometry:T.BufferGeometry=cube){
  const m=new T.Mesh(geometry,new T.MeshLambertMaterial({color:c}))
  m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m)
  return m
}
function group(parent:T.Object3D,x=0,y=0,z=0){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
const gold=0xe9b659,red=0x9d1c17,ink=0x1d1b27,snow=0xc6d5df

function faceMaterial(url:string){
  const map=new T.TextureLoader().load(url)
  map.colorSpace=T.SRGBColorSpace
  return new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x808080})
}
const portraitMaterial=faceMaterial(portraits),xuMaterial=faceMaterial(xu)
function portrait(head:T.Group,i:number){
  const hair=[0x251d22,0x211b1c,0x19161b][i],isXu=i===0
  head.add(new T.Mesh(portraitSurface(i),isXu?xuMaterial:portraitMaterial))
  piece(head,hair,0,.041,-.069,.44,.484,.38,round)
  piece(head,hair,0,-.145,-.138,.414,i===0?.64:.45,.23,round)
  for(const s of [-1,1]){
    piece(head,hair,.166*s,.078,-.002,.14,.362,.252,round).rotation.z=s*.37
    piece(head,hair,(isXu?.204:.19)*s,-.098,-.04,.117,.481,.31,round).rotation.z=-s*.068
    const length=[.51,.34,.29][i]
    piece(head,hair,(isXu?.22:.201)*s,-length*.53,.043,.109,length,.156,round).rotation.z=.14*s
    if(i===2)piece(head,0xe5ab85,s*.244,.003,.017,.089,.132,.065,cone).rotation.z=-s*1.09
  }
  if(i===2){
    for(let n=0;n<26;n++){
      const a=n*PI/13
      const leaf=group(head,.199*sin(a),.175+.044*cos(a),.165*cos(a)-.02)
      leaf.rotation.y=a
      piece(leaf,n%2?0x29412d:0x49613e,0,0,0,.088,.035,.035,round).rotation.z=n%2?.6:-.55
      if(n%3===0)piece(leaf,0xf2df9f,0,.014,.015,.024,.035,.024,round)
    }
  }
}

// Studio, campus and LAN share the same rig and costume.
export function friend(parent:T.Object3D,i:number){
  const rig=model(1),{root,body,head,arms:limbs}=rig
  parent.add(root)
  fitSister(root,neutralFit)
  head.clear()
  const bust=group(head)
  bust.scale.setScalar(.74)
  portrait(bust,i)
  root.getObjectByName('验件槌')!.removeFromParent()
  uniform(rig.coat,i)
  const cream=0xfff7e3
  for(const {shoulder,hip,knee,s,wrist} of limbs){
    for(const mesh of shoulder.children)if(mesh instanceof T.SkinnedMesh){
      if(i===0){
        mesh.material=new T.MeshLambertMaterial({color:0x171a25})
        const pos=mesh.geometry.attributes.position
        for(let k=0;k<pos.count;k++){
          const scale=.59+.28*T.MathUtils.smoothstep(pos.getY(k),-.55,-.08)-.075*Math.exp(-(((pos.getY(k)+.3)/.05)**2))
          pos.setX(k,pos.getX(k)*scale);pos.setZ(k,pos.getZ(k)*scale)
        }
        mesh.geometry.computeVertexNormals()
      }else uniform(mesh,i,'sleeve')
    }
    if(i===0){
      wrist.scale.setScalar(1.09)
      courtDetails(wrist,knee)
    }
    const cuff=wrist.children.find(m=>m instanceof T.Mesh)
    if(cuff instanceof T.Mesh)cuff.material=new T.MeshLambertMaterial({color:i?cream:0x76dcca})
    if(i===0){
      for(const m of hip.children)if(m instanceof T.SkinnedMesh){
        uniform(m,0,s>0?'number':'shorts')
        const pos=m.geometry.attributes.position
        for(let k=0;k<pos.count;k++){
          const scale=.66+.38*T.MathUtils.smoothstep(pos.getY(k),-.48,-.24)+.12*Math.exp(-(((pos.getY(k)+.62)/.12)**2))
          pos.setX(k,pos.getX(k)*scale);pos.setZ(k,pos.getZ(k)*scale)
        }
        m.geometry.computeVertexNormals()
      }
      piece(body,0x77ded6,s*.139,.482,.028,.023,.161,.144,round).rotation.z=-s*.21
    }else if(i===1){
      // Backpack webbing, adjusters and folded lapels.
      piece(body,ink,s*.142,.383,.105,.036,.374,.039,round).rotation.z=-s*.09
      piece(body,0x39333b,s*.143,.243,.123,.043,.042,.018)
      piece(body,cream,s*.082,.422,.121,.078,.303,.053,round).rotation.z=-s*.35
      piece(body,0x918d84,s*.067,.358,.149,.018,.018,.008,round)
    }else{
      piece(shoulder,cream,0,-.087,0,.195,.292,.208,round)
      piece(body,cream,s*.047,.437,.138,.075,.195,.054,round).rotation.z=s*.38
      piece(body,0xf6edc6,s*.045,.34,.149,.069,.19,.043,cone).rotation.z=s*.15
    }
  }
  if(i===1){
    piece(body,ink,0,.216,-.17,.356,.532,.205,round)
    piece(body,0x363343,0,.151,-.248,.269,.284,.097,round)
    piece(body,cream,0,.538,-.089,.427,.232,.266,round)
  }
  if(i===2){
    piece(body,0xc5984c,0,.45,.17,.065,.075,.028,round)
    piece(body,0x2a7454,0,.45,.182,.043,.056,.019,round)
  }
  piece(body,[0x83dfd1,cream,0xffeaba][i],0,.576,.009,.219,.082,.205,round)
  return {...rig,limbs}
}

export function films(){
  const scene=new T.Scene(),sky=new T.Color(0x162239),fog=new T.Fog(sky,9,52)
  scene.fog=fog;scene.background=sky
  const sun=new T.DirectionalLight(0xffdfad,2.15)
  sun.position.set(4,8,6)
  const light=new T.HemisphereLight(0xb4d8ff,0x816970,1.55)
  scene.add(sun,light)
  const road=group(scene),square=group(scene),campus=group(square)
  const sled=group(road)
  piece(sled,red,0,.52,0,1.64,.38,2.41)
  piece(sled,red,0,.93,-1.09,1.65,.92,.22)
  for(const s of [-1,1]){
    piece(sled,gold,s*.69,.12,0,.096,.09,3.21)
    piece(sled,gold,s*.69,.307,1.758,.096,.09,.553).rotation.x=-.81
    piece(sled,red,s*.775,.817,0,.155,.51,2.49)
    piece(sled,gold,s*.78,1.08,0,.17,.04,2.52)
    for(const z of [-.74,.74])piece(sled,gold,s*.69,.292,z,.091,.33,.087)
    piece(sled,0xffc059,s*.65,.89,1.26,.244,.34,.22,round).material.emissive.setHex(0xe06e11)
  }
  const runner=group(sled,0,.54,-.11)
  runner.scale.setScalar(.83)
  const lantern=new T.PointLight(0xff8a32,9,5)
  lantern.position.set(0,1.3,1.83);sled.add(lantern)
  const sisters=[0,1,2].map(model)
  for(const g of sisters)road.add(g.root)
  const track=group(road)
  // Align the original zone-three loading pad with the animated sled.
  const bay=new T.Scene()
  bay.rotation.y=PI;bay.position.x=66;road.add(bay)
  const loading=boxes.flatMap(b=>{
    if(b.kind==='tree')return [b]
    if(b.kind==='sled'||b.x+b.w/2<59||b.z< -17.1)return []
    if(Math.abs(b.x-66)>b.w/2+3||Math.abs(b.z)>17)return [b]
    if(b.kind!=='wall')return []
    const left=b.x-b.w/2,right=b.x+b.w/2
    return [[left,63],[69,right]].filter(([a,c])=>c>a).map(([a,c])=>({...b,x:(a+c)/2,w:c-a}))
  })
  // Close side-room openings beyond the playable set, leaving the runway clear.
  for(const side of [-1,1]){
    for(const [x,w] of side<0?[[61,4],[84.5,31]]:[[80,40]]){
      loading.push({kind:'wall',x,z:side*17.35,w,d:.21})
    }
  }
  const updateBay=createWorld(bay,loading)
  piece(track,0xadbdd1,0,-.124,63.4,36,.24,92.8)
  piece(track,0x38445a,0,-9.24,107,36,18,5.6)
  piece(track,0x473a31,0,5.53,17,6,2.14,.44)
  const dispatch=document.createElement('canvas')
  dispatch.width=768;dispatch.height=128
  const board=dispatch.getContext('2d')!
  board.fillStyle='#1a3536';board.fillRect(0,0,768,128)
  board.fillStyle='#fee4ab';board.font='bold 74px SimSun,serif'
  board.textAlign='center';board.fillText('03　装车站　／　出口',384,91)
  const signMap=new T.CanvasTexture(dispatch);signMap.colorSpace=T.SRGBColorSpace
  const exit=new T.Mesh(new T.PlaneGeometry(5.4,.9),new T.MeshBasicMaterial({map:signMap}))
  exit.position.set(0,5.2,16.76);exit.rotation.y=PI;track.add(exit)
  for(let j=-9;j<=9;j++){
    const y=4.06+.38*(j/9)**2
    piece(track,ink,j*.379,y,16.75,.39,.04,.04).rotation.z=j*.025
    piece(track,gold,j*.379,y-.096,16.75,.118,.185,.118,round).material.emissive.setHex(j%2?0xffb031:0xcf2914)
  }
  for(const side of [-1,1]){
    piece(track,0x718296,side*.69,0,63.4,.075,.011,92.8)
    piece(track,red,side*3,2.28,17,.27,4.56,.49)
    for(let j=0;j<14;j++){
      const z=18+j*7
      piece(track,0x624939,side*3.7,.61,z,.18,1.22,.18)
      piece(track,0xff9127,side*3.7,1.13,z,.2,.2,.2).material.emissive.setHex(0xe23908)
    }
    piece(track,red,side*2.96,.57,82,1.52,.14,.13).rotation.z=side*.56
    for(let j=0;j<8;j++)
      piece(track,0x35455c,side*(9+2*j),-4,123+j*3,17,18+j%4*6,19,cone)
  }
  Array.from({length:42},(_,j)=>{
    const g=group(track,(j%2?1:-1)*(5.1+2.64*sin(j*52)**2))
    piece(g,0x302735,0,.98,0,.46,2,.46)
    for(let k=0;k<3;k++){
      piece(g,0x143e42,0,2+1.2*k,0,3.8-k*.77,3,3.8-k*.77,cone)
      piece(g,snow,0,2.53+1.2*k,0,3.31-k*.707,2.43,3.31-k*.707,cone)
    }
    g.position.z=19+Math.floor(j/2)*3.1
    return g
  })
  const flakes=new T.BufferGeometry()
  const dots=Float32Array.from({length:3200*3},(_,i)=>(Math.random()-.5)*(i%3===1?14:36))
  flakes.setAttribute('position',new T.BufferAttribute(dots,3))
  const storm=new T.Points(flakes,new T.PointsMaterial({color:0xe3efff,size:.055}))
  scene.add(storm)
  const court=arena()
  court.passage.visible=false
  square.add(court.scene)
  piece(campus,0xceb9a1,0,-.12,0,70,.235,70)
  const queen=general();square.add(queen.root);queen.sword.visible=false
  const friends=[0,1,2].map(i=>friend(square,i))
  // Lao Zhou is the green-caped sister, separate from Jingyi and Wang.
  const zhou=model(2)
  square.add(zhou.root)
  zhou.root.getObjectByName('星灯杖')?.removeFromParent()
  zhou.root.position.set(2.2,0,-5.2)
  zhou.root.rotation.y=-.41
  const warmth=new T.PointLight(0xffb460,14,9)
  warmth.position.set(0,2.8,1.6);square.add(warmth)
  // Red campus gate, eaves, stone steps and a bicycle by the wall.
  for(const s of [-1,1]){
    piece(campus,0xe6cfaa,s*8,1.56,-6,8,3.1,.64)
    piece(campus,ink,s*8,3.16,-6,8,.19,.96)
    for(const x of [2.35,4.32]){
      piece(campus,red,s*x,2.19,-5.6,.42,4.31,.52)
      piece(campus,0xb9b3a6,s*x,.295,-5.6,.68,.59,.68)
    }
    piece(campus,red,s*3.34,1.91,-5.85,1.8,3.67,.22)
    for(let j=0;j<4;j++){
      piece(campus,0x48352a,s*(6+j*2.4),3,-7,.47,6,.46)
      piece(campus,j%2?0x8d8d47:0xb98739,s*(6+j*2.4),6,-7,4,5,4,round)
    }
    piece(campus,ink,4+.59*s,.43,-2,.84,.84,.84,new T.TorusGeometry(.46,.04,6,24))
    piece(campus,0x365452,4+.414*s,.812,-2,.07,.94,.07).rotation.z=s*.48
  }
  piece(campus,ink,4,1.12,-2,1,.071,.071)
  piece(campus,red,0,4,-5.7,9.7,1.12,1)
  piece(campus,0xbdb8af,0,4.65,-5.7,10,.22,1.65)
  piece(campus,0xd3a27c,0,4,-18,28,8,2)
  for(let j=-6;j<=6;j++)for(let k=0;k<3;k++){
    piece(campus,0x364d60,j*2,1.4+k*2.58,-16.96,1.62,1.64,.11)
    piece(campus,0xe1d8ba,j*2,1.4+k*2.58,-16.88,.07,1.64,.07)
  }
  const sign=document.createElement('canvas');sign.width=640;sign.height=160
  const ctx=sign.getContext('2d')!
  ctx.fillStyle='#122332';ctx.fillRect(0,0,640,160);ctx.fillStyle=ctx.strokeStyle='#f1ca7b';ctx.lineWidth=6;ctx.strokeRect(5,5,630,150)
  ctx.font='bold 86px KaiTi,serif';ctx.textAlign='center';ctx.fillText('北京一〇一中学',320,110)
  const tex=new T.CanvasTexture(sign);tex.colorSpace=T.SRGBColorSpace
  const plaque=new T.Mesh(new T.PlaneGeometry(3.76,.94),new T.MeshBasicMaterial({map:tex}))
  plaque.position.set(0,4,-5.17);campus.add(plaque)
  let rider:ReturnType<typeof champion>
  function render(eye:T.PerspectiveCamera,t:number,end:boolean,still:boolean){
    road.visible=!end;square.visible=end
    const day=end?step(t,14.8,17.8):0
    sky.setHex(0x162239).lerp(new T.Color(0xf8d4a0),day)
    if(end)sky.setHex(0x281117).lerp(new T.Color(0xf8d4a0),day)
    fog.color.copy(sky)
    court.scene.visible=day<.5;campus.visible=day>=.5
    if(end)court.wind(still?0:t)
    sun.visible=light.visible=!end||campus.visible
    storm.visible=day<.52
    storm.rotation.y=still?0:t*.064
    storm.position.y=-t*.18
    const wide=Math.max(1,1.48/eye.aspect)
    if(!end){
      // Climb, sit and glance back before touching the throttle.
      const climb=step(t,.24,1.94),sit=step(t,1.33,2.23)
      const glance=step(t,2.08,3.04)*(1-step(t,4.9,5.66))
      const drive=Math.max(0,t-6),z=drive<2?2.25*drive*drive:9*(drive-1)
      const fall=Math.max(0,t-19.2),drop=4.9*fall*fall
      const sway=still?0:.24*sin(t*1.94)*step(drive,0,1)
      sled.position.set(sway,.026-drop,z)
      sled.rotation.set(.95*fall,.036*sway,still?0:.47*fall)
      runner.position.set(-1.53*(1-climb),.71*climb+.86*sin(climb*PI)-.31*sit+fall*.86,-.22)
      runner.rotation.set(0,1.3*(1-climb)-glance*1.7,0)
      rider.pose(t,.44*sin(t*10)*(1-climb),0,0,0)
      rider.body.rotation.set(.24+.17*sin(PI*climb)-.51*glance+.2*step(t,5.52,6),-.86*glance,0)
      for(const arm of rider.arms){
        arm.hip.rotation.x-=sit*1.3
        arm.knee.rotation.x+=sit*1.18
        arm.shoulder.rotation.x=-.46-.86*sit+.46*glance-1.7*fall
        arm.elbow.rotation.x=-.39
      }
      bay.visible=z<53
      if(bay.visible)updateBay(t+1,2,63)
      storm.visible=z>16;storm.position.z=z+4
      for(const [i,g] of sisters.entries()){
        const stride=.78*sin(t*12+i*3)
        const chase=t<6?-12+t:Math.min(108,z-6-1.4*step(drive,0,2)+4.7*step(drive,4,7.8)-4.3*step(drive,8.5,10.1))
        g.root.position.set((i-1)*1.43+.19*sin(t*1.9-i)+.93*step(t,11.8,13.1)*(1-step(t,14.7,16)),.09*Math.abs(stride),chase-.56*Math.abs(i-1))
        g.body.rotation.x=.31;g.drape(stride)
        for(const arm of g.arms){
          arm.hip.rotation.x=stride*arm.s
          arm.knee.rotation.x=Math.max(0,-stride*arm.s)
          arm.shoulder.rotation.x=-1.22+.51*stride*arm.s
        }
      }
      if(t<3.1){
        const push=step(t,1.65,3.09)
        eye.position.set(-3.65+2.39*push,1.68+push*.39,(3.9-2.2*push)*wide)
        eye.lookAt(runner.position.x*.7,1.07+climb*.38+.37*push,0)
      }else if(t<4.9){
        eye.position.set(0,1.92,-1.24)
        eye.lookAt(0,1.25,-7)
      }else if(t<6.18){
        eye.position.set(-1.39,2.05,2.16*wide)
        eye.lookAt(0,1.46,0)
      }else if(t<19.2){
        // Sweep around the rider, keeping the pursuers between camera and gate.
        const reverse=step(t,11.46,12.98)*(1-step(t,14.83,16.23))
        const a=PI*(1-reverse),r=3.97*Math.min(1.22,wide)
        const edge=step(t,16.23,19.2)
        eye.position.set(sway+sin(a)*r,3.04+.53*edge,z+cos(a)*r)
        eye.lookAt(sway,1.56-.94*edge,z-cos(a)*2.85)
      }else{
        eye.position.set(5.8*step(fall,0,.88),3.57-drop*.27,109.8-3.97*Math.min(1.22,wide)+fall*6)
        eye.lookAt(sway,.62-drop,z+2.85)
      }
      return t<5.1?'':t<6.8?'快走！':t<12.66?'':t<15.39?'她们要追上来了！':t<17.86?'':t<19.82?'前面是悬崖！':''
    }
    storm.position.z=0
    const stand=step(t,10.3,14),who=Math.min(2,Math.floor(Math.max(0,t-1.5)/3.6))
    const walk=step(t,17.5,23),stride=.38*sin(t*7)*day
    queen.root.position.set(-.52*day,-.6*(1-stand)+.035*Math.abs(stride),day*(-2+walk*5))
    queen.body.rotation.x=.57*(1-stand)
    const listen=step(t,.8,2.2)*(1-step(t,12.3,14.3))
    queen.head.rotation.x=.34*(1-stand)-listen*(.53+queen.body.rotation.x*.9)
    queen.cape.visible=day<.55
    // Follow the speakers from left to right, then turn back toward the gate.
    const turn=step(t,4.85,5.55)+step(t,8.45,9.15)
    queen.root.rotation.y=-PI*.5*(step(t,.7,1.7)+turn+step(t,12.3,14.3))
    for(const arm of queen.arms){
      arm.hip.rotation.x=arm.s*stride-(1-stand)*1.1;arm.knee.rotation.x=(1-stand)*1.89
      arm.shoulder.rotation.x=-arm.s*stride
    }
    queen.drape(stride)
    zhou.root.visible=day<.5
    zhou.root.scale.setScalar(2.3)
    zhou.head.rotation.x=.3+.035*sin(t*2)
    zhou.drape(.06*sin(t*2))
    for(const [i,g] of friends.entries()){
      const appear=step(t,i*.4,1.2+i*.4),say=step(t,1.5+i*3.6,2.2+i*3.6)*(1-step(t,4.5+i*3.6,5.1+i*3.6))
      const a=(i-1)*1.54
      g.root.position.set((i===1?-.98:0)*(1-day)+sin(a)*((i===1?3:4.3)+4*(1-appear))*(1-day)+[-1.68,.61,1.8][i]*day,0,-cos(a)*((i===1?3:4.3)+4*(1-appear))*(1-day)+day*(-2.3+walk*5+.22*Math.sin(i*3)))
      g.root.rotation.y=-a*(1-day)
      const arriving=sin(appear*PI)*.41*sin(t*10)
      g.root.scale.setScalar(i===1||day>=.5?1:2.3)
      g.drape(stride+arriving)
      g.head.rotation.x=(1-day)*(.39+.082*sin(t*5)*say)
      for(const {hip,shoulder,s} of g.limbs){
        hip.rotation.x=(stride+arriving)*s;shoulder.rotation.x=-(stride+arriving)*s-.97*say
        shoulder.rotation.z=s*(.085+.34*say)
      }
    }
    if(t>=1.5&&t<12.3){
      // Look back from above Jingyi's shoulder as each friend speaks.
      const a=(who-1)*1.54,side=who===2?-.37:.37
      const push=still?0:step(t,1.5+who*3.6,5.1+who*3.6)
      const giant=who!==1,d=giant?4.3:3
      const r=d-(giant?4.38-.36*push:1.97-.28*push)*Math.max(1,.91/eye.aspect)
      eye.position.set((giant?0:-.98)+sin(a)*r+cos(a)*side,1.30+push*.105,-cos(a)*r+sin(a)*side)
      eye.lookAt((giant?0:-.98)+d*sin(a),giant?3.17:1.39,-d*cos(a))
    }else if(t>=12.3&&t<14.8){
      const response=step(t,12.3,14.8)
      eye.position.set(.97*(1-response),2.25+response,(2.52+8.8*response)*wide)
      eye.lookAt(0,1.2+response,0)
    }else{
      const angle=still?0:.36*sin(t*.48)*(1-day)
      eye.position.set(sin(angle)*9,2.34-.59*day,cos(angle)*(10.4-2.67*day+walk*1.9)*wide)
      eye.lookAt(0,2.12-day*.58,0)
    }
    court.clearView(eye.position)
    return t<1.5?'':t<5.1?'老许　静怡，城守住了。你可以回家了。':
      t<8.7?'老王　那只小奶蛙也在等妈妈接他回家。':
      t<12.3?'老潘　把刀放下吧。明早的课，咱们一起去。':
      t<16.6?'周静怡　我认错了人……我去把他们放出来。':
      t<19?'北京一〇一中学　·　新学期':t<22.6?'周静怡　今天谁去食堂占座？':''
  }
  function seat(hero:ReturnType<typeof champion>){
    runner.clear()
    rider=hero
    hero.root.position.set(0,0,0);hero.root.rotation.set(0,0,0)
    hero.pelvis.rotation.set(0,0,0);hero.root.visible=true
    runner.add(hero.root)
  }
  return {scene,render,seat}
}
