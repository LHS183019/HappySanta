import * as T from 'three'
import {createWorld} from './world'
import {plantInteriors} from './plant-art'
import {eggStart,eggRelease,eggImpact} from './lan-egg'
import {batchCostume} from './lan-costume'
import {champion,frog,milkEgg} from './champions'
import {model,grip} from './uniform'
import {fingers} from './lan-fingers'
import {prop} from './keepsakes'
import {defaults,savedGrade,original,preset,parseGrade,encodeGrade,penanceStrength} from './grade'
import {tape} from './tape'
import {danger} from './lan-powers'
import {friend} from './films'
import {starLamp,letter} from './parcels'
import {shutters} from './shutters'
import {wearyPaint} from './printworks'
import {obstacles} from './lan-obstacles'
import {pileStart,thresholds,free,lockerFront,boxes,cableZ,ventZ,docks,shrines,tree,lever,sleds,cutters,lockers,gap} from './lan-map'
import {executionTime,hitTime,strikeStart,strikeEnd,searchDuration,labels,member,roster,hunterRole,botSurvivor,type Player,type State} from './lan-rules'

const cube=new T.BoxGeometry(),round=new T.SphereGeometry(.5,12,10)
const mats=new Map<number,T.Material>()
function piece(root:T.Object3D,c:number,x:number,y:number,z:number,w:number,h:number,d:number,geo:T.BufferGeometry=cube){
  if(!mats.has(c))mats.set(c,c<0?new T.MeshBasicMaterial({color:-c}):new T.MeshLambertMaterial({color:c}))
  const m=new T.Mesh(geo,mats.get(c))
  m.position.set(x,y,z);m.scale.set(w,h,d);root.add(m)
  return m
}
const gold=-0xffcc76,mint=-0x91e6cb,iron=0x25363b,red=0xac3228
const hoop=new T.TorusGeometry(.51,.013,5,36)
function surprise(parent:T.Object3D){
  const box=new T.Group(),lid=new T.Group()
  parent.add(box);box.add(lid)
  piece(box,red,0,.26,0,.62,.5,.62)
  piece(box,gold,0,.26,0,.1,.51,.625)
  piece(box,gold,0,.26,0,.625,.51,.1)
  piece(lid,0x25574b,0,0,.32,.67,.14,.67)
  piece(lid,gold,0,0,.32,.11,.145,.675)
  piece(lid,gold,0,0,.32,.675,.145,.11)
  for(const k of [-1,1])piece(lid,gold,k*.084,.126,.32,.2,.08,.13,round).rotation.z=k*.45
  const warn=piece(box,-0xff6433,0,.028,0,1,1,1,hoop);warn.rotation.x=-Math.PI/2
  return {box,update(f:number,t:number){
    lid.position.set(0,.57+(f?.035*Math.abs(Math.sin(25*t)):0),-.32)
    lid.rotation.x=-f*f*1.82
    warn.visible=f>0;warn.scale.setScalar(1+f*2+.17*Math.sin(t*17))
  }}
}
function rituals(parent:T.Group){
  const boxes=[surprise(parent),surprise(parent)]
  const prayer=shrines.map(a=>{
    const root=new T.Group();parent.add(root);root.position.set(a.x,0,a.z)
    const ring=piece(root,gold,0,.033,0,1.65,1.65,1.65,hoop)
    ring.rotation.x=-Math.PI/2
    const flames:T.Mesh[]=[]
    for(const j of [-1,0,1]){
      const h=j?.33:.57
      piece(root,0xb08957,j*.19,.08,0,.15,.16,.15)
      piece(root,0xffe3b3,j*.19,.14+h/2,0,.112,h,.112)
      flames.push(piece(root,gold,j*.19,.21+h,0,.075,.15,.075,round))
    }
    const star=piece(root,gold,0,1.17,0,.105,.105,.105)
    star.rotation.z=.785
    return (on:boolean,t:number)=>{
      root.visible=on
      if(!on)return
      star.position.y=1.17+.06*Math.sin(t*3);star.rotation.y=t
      flames.forEach((m,i)=>{m.scale.y=.137+.029*Math.sin(t*13+i*3)})
    }
  })
  const neckStart=new T.Vector3(),neckEnd=new T.Vector3(),dir=new T.Vector3()
  const tubes:T.Mesh[]=[],axis=new T.Vector3(0,1,0),tube=new T.CylinderGeometry(.067,.077,1,10)
  return (s:State,g:Player,self:Player,t:number)=>{
    for(const show of prayer)show(g.hero===8,t)
    boxes.forEach(({box,update},i)=>{
      const b=s.gifts[i],placing=g.channel==='放置礼盒'&&g.target===i
      box.visible=!!b||placing
      if(!box.visible)return
      const a=b||{x:g.focusX,z:g.focusZ}
      box.position.set(a.x,0,a.z)
      box.scale.setScalar(placing?smooth(g.progress,.5,.61):g.channel==='回收礼盒'&&g.target===i?1-smooth(g.progress,.5,.61):1)
      update(i===g.warp?1-g.warpLeft/2:0,t)
    })
    for(const m of tubes)m.visible=false
    if(g.hero!==4||!g.active||self===g)return
    const path=[...s.neck,g]
    for(let i=0;i<path.length-1;i++){
      if(!tubes[i])tubes.push(piece(parent,0xdb9975,0,0,0,1,1,1,tube))
      const m=tubes[i],a=path[i],b=path[i+1]
      const A=neckStart.set(a.x,i?1.29:g.homeDuck?.95:1.5,a.z)
      const B=neckEnd.set(b.x,b===g?(g.crouch?.89:1.65):1.29,b.z)
      const direction=dir.subVectors(B,A),length=direction.length()
      if(length<.01)continue
      m.visible=true;m.scale.y=length+.025
      m.position.copy(A).addScaledVector(direction.normalize(),length/2)
      m.quaternion.setFromUnitVectors(axis,direction)
    }
  }
}
// Refract a clean view of the room across the actual skinned silhouette.
const invisibility=(p:Player)=>T.MathUtils.smoothstep(Math.max(p.still/10,p.veil*p.reveal/3),0,1)
function shimmer(filtered:boolean){
  let room=new T.FramebufferTexture(1,1),pending=false
  const frame={value:room}
  const time={value:0},size={value:new T.Vector2()}
  const air=new T.MeshBasicMaterial({transparent:true})
  // Copy once, after opaque geometry and only when the silhouette is on screen.
  air.onBeforeRender=renderer=>{
    if(!pending)return
    pending=false
    // Copy from the bound world target, which may be smaller than the canvas.
    const target=renderer.getRenderTarget()
    if(target)size.value.set(target.width,target.height)
    else renderer.getDrawingBufferSize(size.value)
    if(room.image.width!==size.value.x||room.image.height!==size.value.y){
      room.dispose()
      frame.value=room=new T.FramebufferTexture(size.value.x,size.value.y)
      if(filtered)room.colorSpace=T.SRGBColorSpace
    }
    renderer.copyFramebufferToTexture(room)
  }
  air.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{room:frame,clock:time,size})
    shader.fragmentShader='uniform sampler2D room; uniform float clock; uniform vec2 size;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 uvScreen = gl_FragCoord.xy / size;
      vec2 offset = vec2(sin(uvScreen.y*83.0+clock*2.6),cos(uvScreen.x*59.0-clock*2.0));
      outgoingLight = texture2D(room,uvScreen+.0038*offset).rgb;
      ${filtered?'':'outgoingLight = sRGBTransferEOTF(vec4(outgoingLight,1.)).rgb;'}
      outgoingLight *= 1.024;
      #include <opaque_fragment>`)
  }
  const originals=new Map<T.Mesh,T.Material>(),copies=new Map<T.Material,T.Material>()
  let last=0
  return (root:T.Group,amount:number,t:number)=>{
    if(amount>=1){
      pending=true
      time.value=t
    }
    if(last===amount)return
    if(!originals.size)root.traverse(m=>{
      if(!(m instanceof T.Mesh)||Array.isArray(m.material))return
      originals.set(m,m.material)
      if(!copies.has(m.material)){
        const copy=m.material.clone()
        copy.transparent=true
        copies.set(m.material,copy)
      }
    })
    if(amount>0&&amount<1)for(const [source,copy] of copies){
      copy.opacity=source.opacity*(1-amount);copy.depthWrite=amount<.6
    }
    if(!amount||!last||amount>=1||last>=1)for(const [m,source] of originals)
      m.material=!amount?source:amount>=1?air:copies.get(source)!
    last=amount
  }
}
function aura(root:T.Group){
  const group=new T.Group();root.add(group)
  const bands=[0,1,2].map(()=>piece(group,-0x95ddff,0,0,0,1,1,1,hoop))
  const sparks=Array.from({length:10},()=>piece(group,gold,0,0,0,.04,.04,.04))
  const colors=[0x9fe5ff,0xff5843,0x70ffd8,0xffc85e].map(color=>new T.MeshBasicMaterial({color}))
  return (p:Player,t:number)=>{
    group.visible=!!(p.stuck||p.grace||p.active||p.channel||p.heal||p.flourish||p.hero===1&&p.working||p.action==='祈祷'||p.action==='赎罪')
    if(!group.visible)return
    const color=p.ghost&&p.stuck?3:p.stuck||p.hero===4?0:p.grace||p.hero===3?1:p.heal||p.flourish&&!p.ghost?2:3
    bands.forEach((m,i)=>{
      m.visible=!!p.stuck||!!p.grace
      m.position.y=.24+i*.33+.075*Math.sin(5*t+i)
      m.rotation.set(Math.PI/2+.18*Math.sin(t*3+i),.13,0)
      m.material=colors[color]
    })
    sparks.forEach((m,i)=>{
      const u=(i*.37+t*.95)%1,r=p.channel?.26:.48,angle=i*2.4+t*3
      m.position.set(Math.cos(angle)*r,.13+u*1.43,Math.sin(angle)*r+(p.channel?.44:0))
      m.rotation.set(angle,u,angle);m.scale.set(.025,.107*Math.sin(u*Math.PI),.025)
      m.material=colors[color]
    })
  }
}
const smooth=T.MathUtils.smoothstep
const lifting=(f:number)=>smooth(f,.285,.515)*(1-smooth(f,.775,.94))
const gripping=(f:number)=>smooth(f,.15,.285)*(1-smooth(f,.77,.88))
const crouching=(f:number)=>smooth(f,.08,.24)*(1-smooth(f,.315,.51))
function swingPose(p:Player){
  if(p.action==='处决'){
    const f=p.progress,drive=smooth(f,.64,.705)
    return {swing:drive*(1-smooth(f,.79,.985)),lift:smooth(f,.48,.615)*(1-drive),phase:f*executionTime,flick:0,spin:0,arc:0,wipe:0}
  }
  if(p.channel==='破坏房门'){
    const k=blow(p.progress)
    return {swing:k.impact,flick:0,spin:0,arc:0,wipe:0,lift:k.lift,phase:p.progress}
  }
  const t=p.searchTime?(p.found?(searchDuration-p.searchTime-1.56)*1.84:0):p.recover?(p.hit?hitTime:2)-p.recover:0
  const lift=smooth(t,0,.32)*(1-smooth(t,strikeStart,.68))
  const drive=T.MathUtils.clamp((t-strikeStart)/.235,0,1)
  const hit=p.hit&&!p.searchTime&&p.recover>0
  const back=smooth(t,strikeEnd,hit?1.45:2)
  const swing=drive**2.7*(1-back**1.8)
  const wipe=hit?smooth(t,1.07,1.62)*(1-smooth(t,2.43,3)):0
  const u=hit?smooth(t,2.8,hitTime):0
  const arc=Math.sin(Math.PI*u)
  const flick=p.hero===6||p.hero===7?Math.sin(u*4*Math.PI)*arc:0
  const spin=p.hero===6||p.hero===7?0:u*2*Math.PI
  return {swing,wipe,lift,phase:t,flick,spin,arc}
}
function blow(f:number){
  const heavy=f>.56
  const start=heavy?.56:f>.28?.28:0
  const top=heavy?.76:start+.128,hit=heavy?.9:start? .513:.243
  const down=T.MathUtils.clamp((f-hit+(heavy?.039:.075))/(heavy?.039:.075),0,1)**2.4
  const lift=smooth(f,start,top)*(1-down)
  const impact=down*(1-smooth(f,hit,heavy?1:start+.28))
  return {lift:lift*(heavy?1.45:1),impact,heavy}
}
function equip(hand:T.Object3D,id:number){
  if(id<6)return {prop:hand.getObjectByName(['报到铃','验件槌','星灯杖'][id-3])!,flex:undefined}
  hand.getObjectByName('验件槌')?.removeFromParent()
  const prop=new T.Group()
  prop.name=['太极剑','长鞭','竖笛'][id-6]
  hand.add(prop)
  const cylinder=new T.CylinderGeometry(.5,.5,1,12)
  const band=(y:number,r:number,h:number,color=0xe7b363)=>piece(prop,color,0,y,0,r,h,r,cylinder)
  if(id===6){
    band(0,.035,.2,0x16223c)
    for(let i=0;i<6;i++)band(.075-i*.03,.037,.007,0x4c978e)
    band(.107,.048,.034)
    piece(prop,0xc22b20,0,.17,0,.033,.108,.028,new T.CylinderGeometry(.23,.55,1,8))
    piece(prop,0x967143,0,-.123,0,.21,.027,.04).rotation.z=.04
    piece(prop,0xe57726,0,-.123,0,.132,.132,.132,round)
    for(const a of [0,Math.PI/2,-.79,.79]){
      const seam=piece(prop,0x382521,0,-.123,0,1,1,1,new T.TorusGeometry(.066,.0026,4,24))
      if(a===0)seam.rotation.x=1.57
      else seam.rotation.y=a
    }
    const steel=new T.CylinderGeometry(.042,.024,.55,4)
    piece(prop,0xdeeef2,0,-.446,0,1,1,.36,steel)
    piece(prop,0x709da5,0,-.44,.015,.006,.49,.004)
    piece(prop,0xf5fcff,0,-.773,0,1,1,.36,new T.CylinderGeometry(.024,0,.106,4))
  }else if(id===7){
    band(-.028,.033,.264,0x48231e)
    for(const y of [.095,.058,-.074,-.116,-.158])band(y,.038,.014)
    const links:T.Group[]=[]
    let last=prop
    for(let j=0;j<18;j++){
      const pivot=new T.Group();last.add(pivot)
      pivot.position.y=j?-.069:-.16
      const d=.024-.00087*j
      piece(pivot,j>15?0xb9452c:j%4?0x492017:0xb47a44,0,-.034,0,d,.076,d,cylinder)
      links.push(pivot);last=pivot
    }
    return {prop,flex:(t:number,swing:number,phase:number)=>links.forEach((link,j)=>{
      // A bend runs down the tapered lash, followed by a smaller rebound.
      const travel=phase-.36-.39*(j/17)**.83
      const shake=Math.max(0,phase-2.83-.23*j/17)
      const wave=shake<.94?.18*Math.sin(shake*15)*Math.sin(Math.PI*shake/.94):0
      const kick=wave+Math.exp(-110*travel*travel)-.74*Math.exp(-84*(travel-.18)**2)
      link.rotation.x=-.194*(1-.88*swing)+.048*Math.sin(t*3-.45*j)+.46*kick
      link.rotation.z=-.065+.052*Math.cos(t*2-.24*j)-.24*kick
    })}
  }else{
    band(-.174,.046,.51,0x6b3020)
    band(.095,.058,.05,0xffedc9)
    piece(prop,0xffedd4,0,.137,0,.034,.041,.016)
    band(-.441,.067,.059,0x41211a)
    for(const y of [.074,-.071,-.09,-.378,-.413,-.463])band(y,y<-.38?.072:.054,.012)
    for(let j=0;j<7;j++)for(const z of [-1,1])piece(prop,0x170f0a,0,-.13-j*.036,z*.022,.017,.018,.007,round)
  }
  return {prop,flex:undefined}
}

// The fist and shaft share one pivot throughout the stroke, wipe and return.
function viewpoint(id:number,side:number){
  const hand=new T.Group()
  const pose=fingers(hand,id,side)
  const weapon=side>0&&hunterRole(id)?heldWeapon(hand,id):undefined
  const [color,trim]=!hunterRole(id)?(side<0?[0x3a2730,0x23474a]:[0x811c29,0x75202a]):
    [[0x941621,0xffefd0],[0x632424,0xb0633a],[0x7c1620,0x1a6241],
    [0x131827,0x6fdac8],[0xefe9d9,0x1a2334],[0xffe6bb,0x8c4925]][id-3]
  const sleeve=new T.Group();hand.add(sleeve)
  sleeve.rotation.set(-.89,0,side*.24)
  piece(sleeve,color,0,-.321,0,1,1,1,new T.CylinderGeometry(.044,.101,.56,12))
  piece(sleeve,trim,0,-.064,0,.103,.061,.103,new T.CylinderGeometry(.5,.5,1,12))
  piece(sleeve,id===6?0x16252f:0xd5ac65,0,-.093,0,.11,.009,.11,new T.CylinderGeometry(.5,.5,1,12))
  return {hand,weapon,sleeve,pose}
}
function heldWeapon(hand:T.Group,id:number){
  const wrist=new T.Bone()
  if(id<6)grip(wrist,id-3)
  const weapon=equip(wrist.getObjectByName('grip')??wrist,id)
  hand.add(weapon.prop)
  weapon.prop.rotation.z=Math.PI
  return weapon
}

function eggFlight(scene:T.Scene){
  const root=new T.Group(),burst=new T.Group()
  scene.add(root);root.add(burst)
  const shell=piece(root,0xfff2cb,0,0,0,.19,.25,.19,round)
  piece(shell,0xffad22,0,0,0,1.04,.36,1.04,round)
  const fragments=Array.from({length:18},(_,i)=>{
    const angle=i*2.4,rad=.56+.42*Math.sin(i*8)
    const shard=piece(burst,i%2?gold:0xfff0c8,0,0,0,.05,.1,.047,round)
    return {shard,x:Math.cos(angle)*rad,z:Math.sin(angle)*rad,y:Math.cos(i*7)}
  })
  return {root,draw(p:Player){
    root.visible=p.eggTime>0&&p.eggTime<=eggRelease
    if(!root.visible)return
    shell.visible=p.eggTime>eggImpact;burst.visible=!shell.visible
    const k=Math.min(1,(eggRelease-p.eggTime)/(eggRelease-eggImpact))
    root.position.set(p.eggX+(p.eggToX-p.eggX)*k,p.eggY+(p.eggToY-p.eggY)*k+.21*Math.sin(k*Math.PI),p.eggZ+(p.eggToZ-p.eggZ)*k)
    shell.rotation.x=k*9
    if(burst.visible){
      const f=1-p.eggTime/eggImpact
      for(const {shard,x,z,y} of fragments){
        shard.position.set(2.5*f*x,f*(y*1.5+1-2.4*f),2.5*f*z)
        shard.rotation.set(y+6*f,0,x*4)
        shard.scale.set(.086*(1-f),.17*(1-f),.08*(1-f))
      }
    }
  }}
}
function tossWeight(p:Player){
  return smooth(p.eggTime,.5,.7)*(1-smooth(p.eggTime,eggRelease,eggStart))
}
function daze(p:Player){
  return p.ghost?smooth(p.stuck,0,.28)*(1-smooth(p.stuck,4.76,5)):0
}
function actor(id:number){
  const root=new T.Group(),figure=new T.Group(),bag=new T.Group(),carrier=new T.Group()
  root.add(figure,bag,carrier)
  piece(bag,0x856043,0,.47,0,.79,1.02,.75,round)
  piece(bag,0x634636,0,.99,0,.32,.21,.35,round)
  const knot=new T.Group();bag.add(knot);knot.position.y=.9
  piece(knot,0xd69553,0,0,0,.34,.065,.34,round)
  for(const side of [-1,1]){
    piece(knot,0xf7c876,side*.083,.025,.14,1,1,1,new T.TorusGeometry(.072,.014,5,14)).scale.y=.63
    piece(knot,0xf7c876,side*.045,-.074,.16,.027,.19,.024).rotation.z=side*.35
  }
  piece(carrier,red,0,.19,0,.98,.18,.92)
  for(const k of [-1,1]){
    piece(carrier,iron,0,1.53,k*.45,.04,2.72,.04)
    piece(carrier,gold,0,.24,k*.46,.96,.04,.03)
  }
  piece(carrier,iron,0,2.87,0,.44,.24,1.04)
  const shadow=piece(root,0x151317,0,.022,0,.82,.019,.67,round)
  let animate:(t:number,walk:number,p:Player)=>void
  const effect=aura(root)
  let duck=0
  if(id===9){
    const {body,limbs}=milkEgg()
    batchCostume(body,limbs.map(a=>a.hand))
    figure.add(body.parent!)
    animate=(t,walk,p)=>{
      const toss=tossWeight(p),flail=lifting(p.execution)
      const pray=p.action==='祈祷'||p.action==='赎罪'
      body.scale.y=1-.31*duck
      body.position.y=.019*Math.sin(t*3)+.088*Math.abs(walk)
      body.rotation.set(duck*.23+.12*toss,walk*.24,.055*Math.sin(t*3)+walk*.12-.13*toss)
      for(const {s,hand} of limbs){
        const work=p.working||p.heal||p.action.startsWith('营救')
        const reach=s<0?toss:0
        hand.position.set(s*(pray?.092:work?.28:.51-.34*reach),
          .61+.034*Math.sin(t*4+s)+.43*reach+flail*(.38+.22*s*Math.cos(t*15))+(pray?.12:0),
          pray?.49:work?.5+.09*s*Math.sin(t*10):.14-.24*walk*s+.45*reach)
        hand.rotation.set(pray?-2.9:work?-1.5:-.48-1.65*reach-flail,.15*s,s*(.24+flail*.8))
      }
    }
  }else if(id===2){
    const f=frog()
    batchCostume(f.root,[f.grin,f.calm,...f.legs,...f.flippers])
    figure.add(f.root);f.root.position.y=.75
    animate=(t,walk,p)=>{
      f.legs.forEach((leg,i)=>{
        leg.rotation.x=(i?1:-1)*walk*.67-.69*duck
        leg.rotation.z=(i?1:-1)*duck*.31
        const k=lifting(p.execution),beat=Math.sin(t*17+i*Math.PI)
        leg.rotation.x+=k*beat
        f.flippers[i].rotation.set(k*(beat*.83-.7),0,(i?1:-1)*k*(.96+.39*Math.cos(t*15+i)))
      })
      f.laugh(p.flourish)
      f.root.rotation.x=(p.heal?.24+.12*Math.sin(t*7):p.action?.25:.05)+duck*.36
      f.root.rotation.z=p.life==='down'&&p.heal?.19*Math.sin(t*6):0
      f.root.position.y=.75-duck*.14+Math.abs(walk)*.14+.018*Math.sin(t*4)
    }
  }else if(id<2){
    const a=champion(id?'bull':'sigma')
    batchCostume(a.body,[a.folded,...a.arms.flatMap(arm=>[arm.hip,arm.knee,arm.shoulder,arm.elbow])])
    figure.add(a.root)
    a.root.scale.setScalar(id?.77:.76)
    animate=(t,walk,p)=>{
      const strain=p.grace?.5+.5*Math.sin(t*9):0
      a.pose(t,walk,0,p.action?.65+.22*Math.sin(t*(p.working&&id?10:8)):0,0,false,0,strain)
      a.body.rotation.z=strain*.12
      a.body.rotation.x=(p.action?.26:p.run?.29:.09)+duck*.54
      for(const arm of a.arms){
        if(p.action==='祈祷'||p.action==='赎罪'){
          arm.shoulder.rotation.set(-.85,-arm.s*.46,arm.s*.06)
          arm.elbow.rotation.x=-1.42+.09*Math.sin(t*4)
        }else if(p.working&&id===1){
          arm.shoulder.rotation.x=-1.18+.48*arm.s*Math.sin(t*10)
          arm.elbow.rotation.x=-.53+.28*arm.s*Math.cos(t*10)
        }
        const struggle=lifting(p.execution)
        if(struggle){
          const wave=arm.s*Math.sin(t*16)
          arm.shoulder.rotation.x-=struggle*(1.36+.86*wave)
          arm.shoulder.rotation.z+=arm.s*struggle*(.84+.38*Math.cos(t*13))
          arm.elbow.rotation.x-=struggle*(.83-.35*wave)
          arm.hip.rotation.x+=.86*wave*struggle
          arm.knee.rotation.x+=struggle*(.56+.49*wave)
        }
        arm.hip.rotation.x-=duck*1.23
        arm.knee.rotation.x+=duck*1.96
        arm.elbow.rotation.x-=p.run?.7:0
      }
      a.root.position.y=-.18*duck+.075*Math.abs(walk)+.014*Math.sin(t*3)
    }
  }else{
    const a=id<6?model(id-3):friend(figure,id-6)
    figure.add(a.root)
    const rest=a.head.position.clone()
    const weapon=equip(a.root.getObjectByName('grip')!,id)
    const restAngle=weapon.prop.rotation.z
    const headPoint=new T.Vector3()
    animate=(t,walk,p)=>{
      const {swing,wipe,lift,phase,flick,spin,arc}=swingPose(p)
      weapon.prop.rotation.z=restAngle+spin
      const smash=blow(p.progress)
      weapon.flex?.(t,swing,phase)
      const execute=p.action==='处决',hold=execute?gripping(p.progress):0
      const packing=p.action==='装入麻袋'||!!p.channel&&p.channel!=='破坏房门'||!!p.warpLeft
      const reach=p.channel==='破坏设备'?1+smash.lift-.47*smash.impact:packing?.9+.23*Math.sin(t*7):p.searchTime?smooth(p.progress,.1,.26)*(1-smooth(p.progress,.87,1)):0
      a.root.position.y=-.35*duck
      if(id===5&&p.target===-2&&p.flourish)a.root.position.y+=.16*Math.sin(Math.PI*p.flourish/.65)
      a.body.rotation.x=duck*(execute?.97:.49)+(packing?.84:0)+(p.run?.19:0)+.08+Math.abs(walk)*.2+swing*.35
      a.body.rotation.y=swing*.6-wipe*.32+.075*flick+.11*arc
      const stunned=daze(p)
      a.body.rotation.y+=stunned*.42*Math.sin(t*6)
      a.body.rotation.z=stunned*.144*Math.sin(t*9)
      a.body.rotation.x+=stunned*(.16+.09*Math.cos(t*8))
      a.head.rotation.x=-(1-stunned)*a.body.rotation.x
      for(const {s,hip,knee,shoulder,elbow,wrist} of a.arms){
        hip.rotation.x=-s*walk-1.15*duck
        knee.rotation.x=duck*1.87+Math.max(0,s*Math.cos(t*(p.run?13:8)))*.8*Math.abs(walk)
        shoulder.rotation.order='XYZ'
        shoulder.rotation.set(-reach*(packing?.68:1.39)+.72*s*walk-(s<0?1.42*swing+wipe:.67*wipe),0,s*(.12+.26*wipe+.22*swing))
        if(s<0){
          shoulder.rotation.x-=1.86*lift+.75*arc+.16*flick
          if(id===6){shoulder.rotation.z+=.51*swing;wrist.rotation.x=-1.48*swing}
          if(id===7)shoulder.rotation.y=.92*swing-.45*lift
          if(p.searchTime)shoulder.rotation.x+=reach*1.1
        }
        if(s>0)shoulder.rotation.x+=.82*swing-.27*lift-.65*wipe
        if(s>0&&hold){
          shoulder.rotation.x+=(-1.44+.48*duck-shoulder.rotation.x)*hold
          shoulder.rotation.z*=1-hold
        }
        weapon.prop.visible=execute||p.pack<0||p.progress<.24||p.progress>.89
        if(id===3&&p.active)shoulder.rotation.x-=.52+.1*Math.cos(t*11)
        elbow.rotation.x=-.34+(id===6&&s<0?.34*swing:0)-.89*wipe-(p.run?.53:0)-reach*.41
        if(id===5&&p.target===-2&&p.flourish)shoulder.rotation.z+=s*1.36*Math.sin(Math.PI*p.flourish/.7)
        wrist.rotation.z=s<0?-.49*wipe+.17*swing+.81*flick:0
        if(stunned){
          weapon.prop.visible=false
          shoulder.rotation.order='YXZ'
          shoulder.rotation.x+=(-1.36-shoulder.rotation.x)*stunned
          shoulder.rotation.y=-s*.58*stunned
          shoulder.rotation.z*=1-stunned
          elbow.rotation.x+=(-2.0-elbow.rotation.x)*stunned
          wrist.rotation.z=s*.08*stunned
          wrist.rotation.x=.55*stunned
        }else if(id!==6||s>0)wrist.rotation.x=0
      }
      if(id===4){
        a.head.position.copy(rest)
        a.head.rotation.y=0
        if(p.active){
          a.body.rotation.x=.05
          a.head.position.copy(a.body.worldToLocal(headPoint.set(p.x,p.crouch?.9:1.67,p.z)))
          a.head.rotation.y=p.homeYaw-p.yaw
        }
      }
      a.drape(walk)
    }
  }
  return {root,figure,update(t:number,p:Player){
    const dead=p.life==='dead',aboard=p.life==='aboard',executing=p.action==='处决'
    if(dead)t=0
    effect(p,t)
    figure.visible=!p.deadBag&&p.life!=='bag'&&p.wrap<.68
    figure.scale.setScalar(1-.75*smooth(p.wrap,.48,.686))
    bag.visible=!figure.visible||p.wrap>.43
    const bound=p.deadBag||p.life==='bag'?1:smooth(p.wrap,.43,.68)
    bag.scale.set(1+.29*(1-bound),.16+.84*bound,1+.38*(1-bound))
    knot.scale.setScalar(p.deadBag||p.life==='bag'?1:smooth(p.wrap,.7,.82))
    bag.rotation.x=p.deadBag?-1.52:1.25*(1-bound)
    bag.rotation.y=p.wrap||p.life==='bag'?Math.PI-p.yaw:0
    bag.position.y=p.deadBag?.32:.21*(1-bound)
    carrier.visible=p.ride>0
    shadow.visible=!aboard&&!carrier.visible&&invisibility(p)<.24
    const down=p.life==='down'||dead
    const raised=lifting(p.execution)
    duck+=((executing?crouching(p.progress):aboard?1:down?0:p.pack>=0||p.hero===5&&p.channel&&p.channel!=='破坏房门'?smooth(p.progress,.05,.3)*(1-smooth(p.progress,.75,1)):(id===4&&p.active?p.homeDuck:p.crouch)||p.ride?1:0)-duck)*.24
    figure.rotation.x=down?-1.5*(1-raised)*(1-smooth(p.wrap,.38,.68)):0
    figure.rotation.z=raised*(.072*Math.sin(t*14)+.26*smooth(p.execution,.7,.746))
    figure.position.z=raised*.17
    figure.position.y=aboard?.63:down?.32*(1-smooth(p.wrap,.38,.68))+.13*raised+.024*raised*Math.cos(t*13):p.ride?.3:0
    animate(t,p.moving&&!(id===4&&p.active)?Math.sin(t*(p.run?13:8))*(p.run?.83:p.crouch?.28:.46):0,p)
  }}
}
function roomDoors(scene:T.Scene){
  const panels=shutters(scene,thresholds.slice(0,pileStart).map(b=>({...b})),false)
  const scars=panels.frames.map(({leaves})=>leaves.map((panel,j)=>{
    const cuts=new T.Group();panel.add(cuts)
    for(const s of [-1,1])for(let k=0;k<4;k++){
      const x=(j?1:-1)*(.32+k*.086)
      piece(cuts,0x301d18,x,1.31+.105*k,.293*s,.035,.38,.012).rotation.z=-.68+k*.14
      piece(cuts,0xbf9462,x+.027,1.33+.105*k,.293*s,.012,.32,.013).rotation.z=-.68+k*.14
    }
    return cuts
  }))
  return (s:State,p:T.Vector3,dt:number)=>{
    panels.frames.forEach((f,i)=>{
      f.b.kind=s.doors[i]===0?'opened':'door'
      if(f.root.userData.last===undefined)f.amount=Number(s.doors[i]===0)
      f.root.userData.last=s.doors[i]
    })
    panels.step(dt,p,false)
    panels.frames.forEach((f,i)=>{
      const state=s.doors[i]??-1
      if(state<0||!f.root.visible){f.root.visible=false;return}
      f.leaves.forEach((leaf,j)=>{
        leaf.visible=state<4
        scars[i][j].visible=state>=2+j
        leaf.rotation.z=state===3?(j?-.09:.07):0
        leaf.position.y=state===3?-.09:0
      })
    })
  }
}
function routes(parent:T.Group){
  const begin=parent.children.length
  // The two apertures have physical lintels and fully enclosed ductwork.
  for(const x of [12,29]){
    piece(parent,iron,x,2.26,ventZ,.33,1.8,2)
    piece(parent,mint,x,1.42,ventZ,.39,.07,1.96)
  }
  piece(parent,0x465558,20.5,0,ventZ,17,.04,2)
  piece(parent,iron,20.5,1.37,ventZ,17,.12,2)
  for(const s of [-1,1]){
    piece(parent,0x516666,20.5,.66,ventZ+s,17,1.36,.09)
    for(let x=12;x<=29;x++){
      piece(parent,iron,x,.66,ventZ+s*.94,.067,1.33,.065)
      piece(parent,mint,x+.5,.14,ventZ+s*.94,.47,.034,.055)
    }
    piece(parent,iron,57,2.98,cableZ+s*.45,28,.05,.055)
    piece(parent,0x435363,57,-3.1,cableZ+s*1.12,26,12,.1)
    for(let x=45;x<70;x+=2){
      piece(parent,iron,x,0,cableZ+s, .12,6,.15)
      piece(parent,gold,x,1.74,cableZ+s*.91,.14,.29,.07)
    }
  }
  piece(parent,iron,57,3.22,cableZ,26,.12,2.3)
  const benches:T.Group[]=[]
  for(const a of docks){
    const bench=new T.Group()
    parent.add(bench);bench.position.set(a.x,0,a.z);benches.push(bench)
    for(const sign of [-1,1]){
      piece(bench,iron,0,1.54,sign*.45,.044,2.76,.044)
      piece(bench,gold,0,.24,sign*.46,.96,.04,.03)
    }
    piece(bench,red,0,.19,0,.98,.18,.92)
    piece(parent,iron,a.x,.027,a.z,1.64,.042,1.61)
    for(let j=-3;j<=3;j++)piece(parent,gold,a.x+j*.21,.052,a.z,.1,.015,1.47)
    piece(parent,red,a.x,2.91,a.z,.86,.4,1.14)
  }
  for(const b of cutters){
    piece(parent,iron,b.x,.61,b.z,1.5,1.22,1.1)
    piece(parent,0x287462,b.x,1.39,b.z,1.53,.38,1.13)
    piece(parent,0xc3975b,b.x,1.59,b.z,1.57,.058,1.17)
    for(const k of [-1,1]){
      piece(parent,0x121619,b.x,1.35,b.z+.57*k,.89,.13,.04)
      piece(parent,mint,b.x,1.48,b.z+.57*k,.84,.041,.04)
      piece(parent,0xeedaa6,b.x,1.33,b.z+.63*k,.42,.03,.19)
    }
  }
  for(const x of [12,29]){
    const side=x===12?-1:1
    for(const k of [-1,1]){
      piece(parent,0x76422e,x,.7,ventZ+k*.986,.48,1.42,.126)
      for(let j=0;j<6;j++)piece(parent,0xd3a04d,x+side*.25,.14+j*.22,ventZ+k*.987,.035,.044,.147).rotation.x=.48
    }
    for(let j=-4;j<=4;j++)piece(parent,0x152222,x+side*.173,1.75+j*.108,ventZ,.056,.050,1.56)
  }
  for(const a of docks)for(const k of [-1,1]){
    piece(parent,0x7b3028,a.x,.75,a.z+.91*k,.21,1.48,.14)
    piece(parent,0xc69247,a.x,1.42,a.z+.91*k,.26,.13,.2)
    for(const y of [.24,.66,1.08])piece(parent,0xdfad58,a.x,y,a.z+.91*k,.23,.15,.152).rotation.x=.34
    piece(parent,iron,a.x,2.71,a.z+.38*k,.45,.45,.12,round)
  }
  // Keep moving benches independent from static painted steel.
  const fixed=parent.children.slice(begin).filter((o):o is T.Mesh=>o instanceof T.Mesh&&o.geometry===cube)
  const paint=wearyPaint()
  for(const mat of new Set(fixed.map(o=>o.material as T.Material))){
    const group=fixed.filter(o=>o.material===mat)
    const surface=mat.clone()
    if(surface instanceof T.MeshLambertMaterial)surface.map=paint
    const batch=new T.InstancedMesh(cube,surface,group.length)
    group.forEach((part,i)=>{part.updateMatrix();batch.setMatrixAt(i,part.matrix);parent.remove(part)})
    parent.add(batch)
  }
  const box=piece(parent,0x3b817c,lever.x,2.24,lever.z,.84,.32,.54)
  const bands=Array.from({length:40},(_,i)=>{
    const a=i*.81,r=1.43-i*.025
    return piece(parent,i%3?gold:-0xff4940,tree.x+Math.cos(a)*r,.78+i*.071,tree.z+Math.sin(a)*r,.17,.17,.17,round)
  })
  return (s:State)=>{
    bands.forEach((m,i)=>m.visible=i<s.tree)
    benches.forEach((bench,i)=>bench.visible=!s.players.some(a=>a.ride&&gap(a,docks[i])<1.1))
    box.visible=!!(s.installed&16)
  }
}
function item(k:number){
  const group=new T.Group()
  if(k===0){
    piece(group,-0xf04434,0,0,0,.5,.5,.5,round)
    piece(group,gold,0,.27,0,.12,.1,.1)
    piece(group,gold,0,0,0,.51,.075,.51,round)
  }else if(k===1)group.add(starLamp())
  else if(k<=3)group.add(letter(k===2))
  else if(k===4){
    piece(group,0x197063,0,0,0,.77,.61,.51)
    for(const s of [-1,1]){
      piece(group,gold,s*.22,.34,0,.12,.1,.1)
      piece(group,gold,0,0,.257*s,.34,.052,.02)
    }
  }else if(k===5){
    piece(group,red,0,0,0,.44,.31,.21)
    piece(group,-0xfff0ce,0,0,.11,.22,.066,.02)
    piece(group,-0xfff0ce,0,0,.11,.066,.22,.02)
  }else if(k===6){
    prop(group,'soda',true)
  }else if(k===8){
    piece(group,gold,0,.25,0,1,1,1,new T.TorusGeometry(.13,.035,6,14))
    piece(group,gold,0,-.1,0,.066,.45,.065)
    for(const y of [-.17,-.29])piece(group,gold,.08,y,0,.12,.06,.06)
    group.rotation.z=-.44
  }else{
    piece(group,iron,0,0,0,.52,.3,.28)
    piece(group,0xe19432,0,.1,0,.53,.09,.29)
    piece(group,iron,0,.23,0,.24,.04,.05)
    for(const s of [-1,1]){
      piece(group,iron,s*.11,.19,0,.04,.09,.05)
      piece(group,gold,s*.17,.052,.15,.055,.084,.03)
    }
  }
  return group
}
export function stage(canvas:HTMLCanvasElement){
  const renderer=new T.WebGLRenderer({canvas,antialias:false})
  const camera=new T.PerspectiveCamera(64,1,.041,65)
  const scene=new T.Scene()
  scene.add(camera)
  // The scene root is always identity. Skip whole inactive suites, hidden
  // figures and collected props instead of walking every descendant.
  scene.matrixWorldAutoUpdate=false
  scene.background=new T.Color(0x141b20);scene.fog=new T.FogExp2(0x13171b,.048)
  const world=createWorld(scene,boxes,true,lockerFront),interiors=plantInteriors(scene)
  const set=new T.Group();scene.add(set)
  const grade={...defaults}
  let pixels=true
  let filtered=true
  try{
    filtered=localStorage.getItem('lan-no-tape')!=='1'
    const current=localStorage.getItem('hs-grade-v3'),raw=current??localStorage.getItem('hs-grade-v2')
    if(raw)Object.assign(grade,savedGrade(raw,current===null))
    pixels=localStorage.getItem('santa-pixels')!=='off'
  }catch{/* Storage is optional. */}
  const pixelGrade={...grade}
  const applyLook=()=>pixels?Object.assign(grade,pixelGrade):Object.assign(grade,original,preset['旧电视'],{
    warp:pixelGrade.warp,spread:pixelGrade.spread,pulse:pixelGrade.pulse
  })
  function importGrade(raw?:string){
    Object.assign(pixelGrade,raw===undefined?defaults:parseGrade(raw))
    pixels=true;resize()
    try{
      localStorage.setItem('hs-grade-v3',encodeGrade(pixelGrade))
      localStorage.setItem('santa-pixels','on')
    }catch{return false}
    return true
  }
  applyLook()
  const toggle=()=>{
    pixels=!pixels;resize()
    try{localStorage.setItem('santa-pixels',pixels?'on':'off')}catch{}
  }
  const modes=['均衡','流畅','原画'] as const
  let quality=0,sceneScale=1
  try{quality=Math.max(0,modes.findIndex(v=>v===localStorage.getItem('lan-quality')))}catch{}
  const feed=tape(renderer,grade,undefined,()=>sceneScale)
  const animateRooms=roomDoors(scene),updateObstacles=obstacles(scene)
  const updateSet=routes(set),ritual=rituals(set),cloak=shimmer(filtered)
  scene.add(new T.HemisphereLight(0xffe5ce,0x61758b,.95))
  const fill=new T.PointLight(0xffddae,4,8)
  scene.add(fill)
  const handlePoint=new T.Vector3()
  let openDoor=-1
  function animateDoor(p?:Player){
    const index=p?.search??-1
    if(openDoor>=0&&openDoor!==index)world.lockerDoors[openDoor](0,handlePoint)
    openDoor=index
    if(!p||index<0)return
    const sec=searchDuration-p.searchTime
    const angle=1.43*smooth(sec,.7,1.35)*(1-smooth(sec,2.15,2.79))
    world.lockerDoors[index](angle,handlePoint)
    if(!angle){
      const b=lockers[index],side=lockerFront[index]
      handlePoint.set(b.x+.293*b.w*side,1.055,b.z+side*(b.d/2+.154))
    }
  }
  const hands=new T.Group();camera.add(hands)
  const workRotation=new T.Quaternion(),workEuler=new T.Euler()
  const sets=new Map<number,ReturnType<typeof viewpoint>[]>()
  const gift=surprise(hands),kit=new T.Group()
  hands.add(kit);kit.position.set(0,-.135,-.44)
  piece(kit,0x2c6751,0,0,0,.21,.136,.105)
  piece(kit,-0xffe8cc,0,0,.054,.078,.021,.005)
  piece(kit,-0xffe8cc,0,0,.054,.021,.078,.005)
  gift.box.scale.setScalar(.32)
  const sack=new T.Group();hands.add(sack)
  piece(sack,0x886646,0,-.127,0,.33,.31,.27,round)
  const rim=piece(sack,0xbd9557,0,0,0,1,1,1,new T.TorusGeometry(.146,.016,6,24))
  rim.rotation.x=1.57
  const inverse=new T.Quaternion(),aim=new T.Vector3()
  let equipped=-1
  let joined=0
  function gesture(p:Player,t:number,dt:number){
    const execute=p.action==='处决',pack=p.pack>=0&&!execute,pray=p.action==='祈祷'||p.action==='赎罪',breaking=p.channel==='破坏设备'
    const present=p.hero===5&&!!p.channel&&p.channel!=='破坏房门',search=!!p.searchTime,f=p.progress
    const sec=searchDuration-p.searchTime
    const placing=p.channel==='放置礼盒'
    const carry=placing?smooth(f,.1,.28)*(1-smooth(f,.5,.62)):smooth(f,.5,.62)*(1-smooth(f,.81,1))
    const reach=smooth(f,.18,.54)*(1-smooth(f,.58,.97))
    const covering=pack?smooth(f,.29,.41)*(1-smooth(f,.46,.57)):0
    const tie=pack?smooth(f,.63,.72)*(1-smooth(f,.81,.91)):0
    const stow=pack?smooth(f,.14,.235)*(1-smooth(f,.25,.36))+smooth(f,.8,.889)*(1-smooth(f,.9,1)):0
    joined+=((pray?1:0)-joined)*(1-Math.exp(-dt*13))
    hands.visible=(p.life==='free'||!!p.heal)&&p.locker<0&&!p.ride&&!(p.hero===4&&p.active)
    if(!hands.visible)return
    // A hidden rig is still visited by Three's world-matrix walk. Only
    // attach the active pair, even after spectating or changing roles.
    if(equipped!==p.hero){
      const previous=sets.get(equipped)
      if(previous)for(const part of previous)part.hand.removeFromParent()
      if(!sets.has(p.hero))sets.set(p.hero,[viewpoint(p.hero,-1),viewpoint(p.hero,1)])
      for(const part of sets.get(p.hero)!)hands.add(part.hand)
      equipped=p.hero
    }
    kit.visible=!!p.heal;kit.rotation.z=.12*Math.sin(t*6)
    gift.box.visible=!!p.warpLeft||present&&carry>.001
    gift.box.position.set(present?-.116+.107*reach:0,present?-.21-.046*reach-.21*(1-carry):-.25,-.43-.2*reach)
    gift.box.scale.setScalar(present?.27*carry:.32)
    gift.update(p.warpLeft?f:0,t)
    sack.visible=covering>0
    sack.position.set(.13-.12*reach,-.06-.27*(1-covering),-.47-.14*reach)
    sack.rotation.set(-.8-.48*reach,0,-.2)
    const {swing,wipe,lift,phase,flick,spin,arc}=swingPose(p),smash=blow(f)
    if(search){
      camera.worldToLocal(aim.copy(handlePoint))
      aim.multiplyScalar(.52/Math.max(.35,aim.length()))
    }
    sets.get(p.hero)!.forEach(({hand,weapon,sleeve,pose},i)=>{
      const side=i?1:-1
      const beat=t*(p.hero===1?10.5:8)+i*Math.PI
      const work=p.working||p.action.startsWith('营救')||p.heal
      const extend=work?.54+.43*Math.sin(beat):0
      const bob=(p.moving?side*Math.sin(t*(p.run?13:8))*(p.run?.026:.011):0)+.004*Math.sin(t*2.7+side)
      const grip=!!weapon&&!p.stuck&&(!pack||f<.24||f>.89)
      let curl=.32+.05*Math.cos(t*2+side)+extend*.34
      hand.position.set(side*(.232-.12*extend),-.204+.093*extend+bob,-.45-.096*extend)
      hand.rotation.set(-.83+.38*extend+.13*Math.sin(beat)*extend,side*(.69+.54*extend),side*(.43-.33*extend),'ZXY')
      if(weapon){
        weapon.prop.visible=grip
        weapon.flex?.(t,swing,phase)
        const lower=search?.114*(1-smooth(sec,1.29,1.56)+smooth(sec,2.1,2.35))*(1-smooth(sec,2.6,2.85)):present||breaking?.049:0
        hand.position.set(.189-.27*swing-.053*wipe+.045*lift,
          -.157+bob+.16*lift-.065*swing+.05*wipe-lower-.33*stow,-.435-.135*swing+.03*lift)
        hand.rotation.set(-(p.hero===6?.79:p.hero===7?.11:.43)+.74*lift-1.32*swing-.24*wipe,.26,
          (p.hero===7?-.2:.21)+.71*swing+.75*wipe-.47*lift,'ZXY')
        if(p.hero===6&&p.channel!=='破坏房门'){
          hand.position.x+=.185*swing;hand.position.y+=.145*swing
          hand.position.z-=.21*swing-.09*lift
          hand.rotation.x+=.54*swing-.56*lift
          hand.rotation.z-=.58*swing
        }
        if(p.hero===7){
          hand.position.x+=.146*lift+.081*swing
          hand.rotation.y+=.52*lift-.72*swing;hand.rotation.z-=.6*lift
        }
        hand.position.y+=.112*wipe+.063*arc+.032*flick
        hand.position.x+=.055*flick-.058*arc
        hand.position.z-=.068*arc
        hand.rotation.z+=.65*wipe+.83*flick
        hand.rotation.x+=.28*flick+.18*arc
        weapon.prop.rotation.z=Math.PI+spin
        curl-=.18*arc
      }else if(p.ghost){
        const recoil=smooth(swing,0,1)
        hand.position.x+=-.095*recoil+.018*lift+.153*wipe-.04*arc+.013*flick
        hand.position.y+=-.066*recoil+.05*lift+.158*wipe
        hand.position.z+=.116*recoil-.03*lift-.027*wipe
        hand.rotation.y+=.83*wipe
        hand.rotation.z+=.72*wipe
        curl+=.42*wipe
      }
      if(execute&&!i){
        const hold=gripping(f),raised=lifting(f)
        hand.position.lerp(aim.set(-.071+.01*Math.sin(t*13),-.127+.093*raised,-.595),hold)
        hand.rotation.set(-.83+.54*hold,-.69-.73*hold,-.43+.34*hold,'ZXY')
        curl=.29+.68*smooth(f,.235,.304)*(1-smooth(f,.769,.819))
      }
      if(!i&&wipe){
        const rub=smooth(phase,1.62,2.42)
        hand.position.x-=.136*rub*wipe
        hand.position.y+=.06*rub*wipe
      }
      if(!i&&search){
        const k=smooth(sec,.4,.7)*(1-smooth(sec,2.72,2.85))
        hand.position.lerp(aim,k)
        hand.position.y-=.021*k
        hand.rotation.z+=.63*k
        // Cross the chest to grasp the brass pull on the right.
        hand.rotation.x+=.24*k
        hand.rotation.y-=.59*k;hand.rotation.x+=.48*k;curl+=.57*k
      }
      if(!i&&breaking){
        hand.position.set(-.168+.124*smash.impact,-.156+.163*smash.lift+.05*smash.impact+bob,-.41+.032*smash.lift-.218*smash.impact)
        hand.rotation.set(-.21+.47*smash.lift-.81*smash.impact,-.25,-.33)
        curl=.105
      }
      if(!i&&present){
        hand.position.set(-.216+.12*reach,-.181+.04*reach+bob,-.425-.119*reach)
        hand.rotation.set(-.78,-1.19,-.41)
        curl=.22+.51*carry
      }
      if(pack&&(!i||!grip)){
        const k=i?covering:reach
        const pull=Math.sin((f-.7)*37)*tie
        hand.position.set(side*(.19-.109*k-.135*tie+.036*pull),
          -.186+.112*k+.083*tie+bob+side*.032*pull-(i?.31*stow:0),-.413-.17*k-.096*tie+side*.036*pull)
        hand.rotation.set(-.77+.54*tie,side*(1.18+.29*pull),side*.26)
        curl=.38+.4*(tie+k)
      }
      if(joined>.005){
        hand.position.lerp(aim.set(side*.027,-.128+.007*Math.sin(t*3),-.41),joined)
        hand.rotation.set(-.83*(1-joined),side*(.69+.881*joined),side*.43*(1-joined),'ZXY')
        curl*=1-joined
      }
      if(p.grace){hand.position.y+=.034*Math.sin(t*9)+.06;hand.position.x-=side*.08}
      if(p.stuck)hand.position.x+=.01*Math.sin(35*t)
      if(p.active&&p.hero===3)hand.position.y+=.013*Math.sin(18*t+side)
      if(p.hero===7)hand.position.y-=invisibility(p)*.52
      if(p.hero===9&&p.eggTime>.5){
        const toss=tossWeight(p)
        hand.position.y+=(i?.23:.07)*toss
        hand.position.z-=(i?.21:.08)*toss
        hand.position.x-=side*(i?.19:.06)*toss
        hand.rotation.x+=.87*toss
        curl*=1-toss
      }
      const cover=daze(p)
      if(cover){
        hand.position.lerp(aim.set(side*.049+.004*Math.sin(t*11),-.035+.005*Math.cos(t*13+side),-.15),cover)
        hand.rotation.set(-.14,side*.16,side*.18,'ZXY')
        curl=.11
      }
      pose(curl,grip)
      sleeve.rotation.set(-.79,0,side*(.39+.31*joined)+.47*swing+.31*wipe,'ZXY')
      sleeve.quaternion.premultiply(inverse.copy(hand.quaternion).invert())
    })
  }
  const people=new Map<number,ReturnType<typeof actor>[]>(),preview=member(-1,'',false)
  const objects:T.Group[]=[]
  function resize(){
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
    applyLook()
    const area=innerWidth*innerHeight
    const normal=Math.min(devicePixelRatio||1,1.5,Math.sqrt(2600000/area))
    const scale=quality===1?Math.min(normal,Math.sqrt(1156000/area)):normal
    // Pixel mode samples a coarse grid. Render at least 1.5 texels per cell
    // and keep the original grid size when changing the display ceiling.
    const cell=1+Math.floor(grade.pixel*.11)
    const adjusted=Math.max(1,Math.round(cell*scale/normal))
    if(adjusted!==cell)grade.pixel=(adjusted-.5)*100/11
    sceneScale=quality===2||!filtered||adjusted<2?1:
      Math.min(1,Math.max(1.5/adjusted,Math.sqrt(600000/area)/scale))
    renderer.setSize(Math.round(innerWidth*scale),Math.round(innerHeight*scale),false)
  }
  function cycleQuality(){
    quality=(quality+1)%modes.length
    resize()
    try{localStorage.setItem('lan-quality',modes[quality])}catch{}
  }
  resize();addEventListener('resize',resize)
  function load(id:number,index:number){
    if(!people.has(id))people.set(id,[])
    const list=people.get(id)!
    if(!list[index]){list[index]=actor(id);scene.add(list[index].root)}
    return list[index]
  }
  // An independent, compact set keeps the factory out of the lobby draw list.
  const lobby=new T.Scene(),lineup=new T.Group()
  lobby.background=new T.Color(0x102227)
  lobby.add(lineup,new T.HemisphereLight(0xffe7ce,0x719098,1.45))
  const key=new T.DirectionalLight(0xffe4c2,2.1)
  key.position.set(-3,5,4);lobby.add(key)
  const halo=new T.PointLight(0xffb15c,12,6)
  halo.position.set(0,2.6,-1.7);lobby.add(halo)
  const mystery=actor(6),black=new T.MeshBasicMaterial({color:0x100e14})
  mystery.root.traverse(m=>{if(m instanceof T.Mesh)m.material=black})
  lobby.add(mystery.root)
  for(let i=0;i<35;i++)piece(lobby,i%2?0x412723:0x392322,(i-17)*.49,-.072,0,.485,.13,10)
  piece(lobby,0x073033,0,2,-3.4,20,6,.25)
  piece(lobby,0x641e22,0,.001,0,5.25,.018,6.4)
  for(const side of [-1,1]){
    piece(lobby,gold,side*2.52,.015,0,.018,.014,6.4)
    for(let k=0;k<14;k++)piece(lobby,k%2?0x500f1a:0x762128,side*(2.45+.27*k),2,-2.9+.1*Math.sin(k),.43,6,.39,round)
    for(let k=0;k<3;k++){
      const height=2.3-k*.55
      const x=side*(3.1+.6*k)
      for(let j=0;j<3;j++)piece(lobby,j%2?0x16433e:0x0b322f,x,.25+height*(.2+j*.21),-1.65+k*.46,height*(.34-.06*j),height*.57,height*(.34-.06*j),new T.ConeGeometry(1,1,8))
      piece(lobby,gold,x,height+.18,-1.65+k*.46,.138,.138,.138,round)
    }
  }
  piece(lobby,0x342020,0,.15,-1.29,2.35,.3,1.5)
  piece(lobby,gold,0,.267,-.53,2.35,.015,.02)
  for(let i=-23;i<=23;i++){
    const x=i*.225,y=3.35-.63*Math.sin(Math.abs(x)*1.16)
    piece(lobby,0x233434,x,y,-2.26,.244,.035,.034).rotation.z=-.69*Math.cos(Math.abs(x)*1.16)*Math.sign(x)
    piece(lobby,i%4===0?-0xfe6552:i%3===0?mint:gold,x,y-.075,-2.26,.062,.102,.062,round)
  }
  const crest=new T.TorusGeometry(1.23,.014,6,64)
  piece(lobby,gold,0,1.66,-2.96,1,1,1,crest)
  const lobbyEye=new T.PerspectiveCamera(42,1,.05,30)
  // Raycast only on clicks, against visible models (including the anonymous silhouette).
  const castFigures:T.Group[]=[]
  function pickPlayer(clientX:number,clientY:number){
    const rect=canvas.getBoundingClientRect()
    const pointer=new T.Vector2((clientX-rect.left)*2/rect.width-1,1-(clientY-rect.top)*2/rect.height)
    const ray=new T.Raycaster()
    ray.setFromCamera(pointer,lobbyEye)
    let selected:number|undefined
    const hits:T.Intersection[]=[]
    for(const figure of castFigures){
      figure.traverseVisible(object=>{
        if(!(object instanceof T.Mesh))return
        hits.length=0
        ray.intersectObject(object,false,hits)
        if(hits.length&&hits[0].distance<ray.far){
          ray.far=hits[0].distance
          selected=figure.userData.playerId
        }
      })
    }
    return selected
  }
  const tagPoint=new T.Vector3()
  let cast:HTMLElement|null=null,stageWidth=0,stageHeight=0
  function showLineup(s:State,me:Player,choice:number,t:number){
    const n=s.players.length-1
    const tags=document.getElementById('cast')
    const place=tags!==cast||stageWidth!==innerWidth||stageHeight!==innerHeight
    if(place){
      cast=tags;stageWidth=innerWidth;stageHeight=innerHeight
      lobbyEye.aspect=camera.aspect
      const distance=Math.max(innerHeight<480?8.25:6.8,(n>2?6.65:4.9)/camera.aspect)
      lobbyEye.position.set(0,1.61,distance)
      lobbyEye.lookAt(0,.32,0);lobbyEye.updateMatrixWorld()
      lobbyEye.updateProjectionMatrix()
      const row=s.phase==='select'?(innerHeight<480?.49:innerWidth<=680||camera.aspect<=1?.5:.562):.654
      const feet=tagPoint.set(0,.02,.31).project(lobbyEye)
      lobbyEye.projectionMatrix.elements[9]+=row*2-1+feet.y
      lobbyEye.projectionMatrixInverse.copy(lobbyEye.projectionMatrix).invert()
    }
    let index=0,slot=0
    mystery.root.visible=false
    castFigures.length=0
    const counts=actorCounts.fill(0)
    for(const p of s.players){
      const hide=p.ghost&&!me.ghost
      const hero=p===me&&choice>=0?choice:p.hero<0?p.ghost?3:botSurvivor(p.id):p.hero
      const a=hide?mystery:load(hero,counts[hero]++)
      a.figure.userData.playerId=p.id
      castFigures.push(a.figure)
      if(!hide&&a.root.parent!==lineup)lineup.add(a.root)
      const x=p.ghost?(n===1?.62:n===3?.58:0):n===1?-.72:(index++-(n-1)/2)*1.22
      a.root.visible=true
      a.root.scale.setScalar(p.ghost?(n?1.08:s.phase==='select'?1.12:1.33):.96)
      a.root.position.set(x,p.ghost?.31:.02,p.ghost?-1.23:.31)
      if(place&&tags){
        const tag=tags.children[slot++] as HTMLElement
        const anchor=tagPoint.set(x,p.ghost?(n?2.58:2.99):.02,a.root.position.z).project(lobbyEye)
        const center=(1+anchor.x)*.5
        const y=(1-anchor.y)*.5
        const pitch=tagPoint.set(x+1.22,.02,.31).project(lobbyEye).x*.5+.5-center
        const gift=tagPoint.set(x,1.84,a.root.position.z).project(lobbyEye)
        tag.style.setProperty('--gift-height',(y-(1-gift.y)*.5)*100+'vh')
        tag.style.left=center*100+'%'
        tag.style.top=(p.ghost?Math.max(innerWidth<920&&innerHeight>=480?.103:.046,y-.036):y)*100+'%'
        tag.style.width=(p.ghost?.32:Math.min(.9/n,pitch*.99))*100+'%'
      }
      a.root.rotation.y=-x*.13+.09*Math.sin(t*.91+p.id)
      a.update(t,preview)
    }
    renderer.render(lobby,lobbyEye)
  }
  function clearRoom(){
    castFigures.length=0;cast=null;vx=vz=sampleAt=joined=0
    for(const g of objects)g.removeFromParent()
    objects.length=0
    for(const egg of eggs)if(egg)egg.root.visible=false
  }
  function build(s:State){
    castFigures.length=0;cast=null
    for(const g of [...lineup.children]){scene.add(g);g.scale.setScalar(1);g.position.y=0}
    const count=Array(roster.length).fill(0)
    for(const p of s.players)load(p.hero,count[p.hero]++)
    for(const g of objects)g.removeFromParent()
    objects.length=0
    pickups(s,0)
  }
  const beacon=new T.OctahedronGeometry(1)
  const templates=labels.map((_,i)=>item(i))
  function pickups(s:State,t:number,eye=camera.position){
    s.loot.forEach((a,i)=>{
      if(!objects[i]){
        const g=new T.Group();objects.push(g);scene.add(g)
        const m=templates[a.kind].clone()
        g.add(m)
        g.position.set(a.x,.014,a.z)
        g.rotation.y=(a.q??0)*Math.PI/2+Math.sin(a.x*4+a.z)*.84
        if(a.kind>=1&&a.kind<=3)m.rotation.x=-Math.PI/2
        if(a.kind===6&&i%2)m.rotation.z=Math.PI/2
        const bounds=new T.Box3().setFromObject(m)
        m.position.y-=bounds.min.y
        piece(g,mint,0,bounds.max.y-bounds.min.y+.125,0,.047,.073,.047,beacon)
      }
      const g=objects[i]
      if(!a.taken&&(g.position.x!==a.x||g.position.z!==a.z)){
        g.position.set(a.x,.014,a.z)
        g.rotation.y=Math.sin(a.x*4+a.z)*.84
      }
      g.visible=!a.taken&&(a.kind!==8||s.escape===1)&&gap(eye,a)<25
      if(g.visible){
        g.children[1].scale.y=.065+.023*Math.sin(t*3+i)
      }
    })
  }
  // Each client extrapolates only its own camera by at most one server tick.
  // Actual collision, attacks and all other gameplay use authoritative positions.
  let vx=0,vz=0,sampleAt=0
  function sample(now:Player,prev:Player,dt:number){
    vx=vz=0
    if(!now.moving||dt<=0||dt>.1||gap(now,prev)>dt*12)return
    vx=(now.x-prev.x)/dt;vz=(now.z-prev.z)/dt;sampleAt=performance.now()
  }
  const eggs:ReturnType<typeof eggFlight>[]=[]
  const actorCounts=new Uint8Array(roster.length)
  // Submit one extra view per countdown frame. Use the game's normal
  // render path so its programs, textures and buffers stay reusable.
  const probe=new T.PerspectiveCamera(84,1.85,.041,65)
  let warmView=0
  let wasMenu=true,primed=false
  function draw(s:State,me:Player|undefined,id:number,yaw:number,pitch:number,t:number,dt:number,spectating=-1,aim?:HTMLElement){
    const menu=!me||['lobby','select'].includes(s.phase)
    for(const list of people.values())for(const a of list)if(a)a.root.visible=false
    for(const egg of eggs)if(egg)egg.root.visible=false
    let fade=0,penance=0
    if(menu&&me){showLineup(s,me,id,t);return}
    set.visible=!menu
    hands.visible=false
    if(menu){
      animateDoor()
      camera.fov=64;camera.updateProjectionMatrix()
      for(const g of objects)g.visible=false
      const select=s.phase==='select'
      camera.position.set(select?0:-2+Math.sin(t*.1)*.45,select?1.08:1.76,select?5.4:6.4)
      camera.lookAt(select?0:-2.3,select?.94:2.04,0)
      if(select){
        const a=load(Math.max(0,id),0)
        a.root.visible=true;a.root.position.set(0,.02,3.25)
        a.root.rotation.y=Math.sin(t*.68)*.34
        a.update(t,preview)
      }
      fill.position.set(-.48,2.07,4.7);fill.intensity=6
    }else{
      const self=me.life==='dead'?s.players.find(p=>p.id===spectating&&!p.ghost&&p.life!=='dead')??s.players.find(p=>!p.ghost&&p.life!=='dead')??me:me
      if(self!==me){yaw=self.yaw;pitch=.2}
      const ghost=s.players.find(p=>p.ghost)
      if(ghost?.hero===8&&!self.ghost&&self.life==='free'&&self.penance>0)
        penance=penanceStrength(self.penance)
      animateDoor(ghost)
      const count=actorCounts.fill(0)
      for(const p of s.players){
        if(p.hero===9&&p.eggTime){
          const egg=eggs[count[p.hero]]??=eggFlight(scene)
          egg.draw(p)
        }
        const a=load(p.hero,count[p.hero]++),g=a.root
        const revealed=p.locker>=0&&ghost?.found&&ghost.search===p.locker
        g.visible=p!==self&&(p.locker<0||!!revealed)
        const seat=p.life==='aboard'?sleds[p.seat]:undefined
        const seatX=seat?seat.x+(p.bench<2?-.45:.46):0,seatZ=seat?seat.z+(p.bench%2?.34:-.34):0
        const anchor=p.hero===4&&p.active&&p!==self
        const dest=seat?{x:seatX,z:seatZ}:revealed?lockers[p.locker]:anchor?{x:p.homeX,z:p.homeZ}:p
        if(p.hero===7&&g.visible&&gap(p,self)<42)fade=invisibility(p)
        const aligning=p.pack>=0||p.searchTime||p.channel
        const alpha=seat||wasMenu||revealed||!aligning&&gap(g.position,dest)>2?1:1-Math.exp(-dt*(aligning?13:28))
        g.position.x+=(dest.x-g.position.x)*alpha;g.position.z+=(dest.z-g.position.z)*alpha
        g.rotation.y=seat?Math.PI/2:revealed?ghost.yaw:Math.PI-(anchor?p.homeYaw:p.working?p.workYaw:p===me?yaw:p.yaw)
        if(g.visible&&!anchor&&gap(self,p)>48)g.visible=false
        if(g.visible)a.update(t,p)
        if(p!==self)continue
        const x=g.position.x,z=g.position.z
        const action=p.pack>=0||p.channel&&p.hero===5&&p.channel!=='破坏房门'
        const execute=p.action==='处决'
        const kneel=execute?crouching(p.progress):action?smooth(p.progress,.075,.31)*(1-smooth(p.progress,.78,1)):0
        const h=p.life==='bag'||p.life==='down'?.51:p.ride?1.37:p.crouch?.92:p.ghost?1.61:1.32
        const rise=p.hero===5&&p.target===-2&&p.flourish?.86*T.MathUtils.smoothstep(p.flourish,.1,.65):0
        const y=wasMenu?h:h-rise+(camera.position.y-h+rise)*Math.exp(-dt*18)
        // keep the eye above the gift rim during arrival
        const eye=Math.max(.44,y)
        camera.position.set(x,eye,z)
        if(p===me&&p.moving&&!p.ride&&!p.channel&&p.pack<0&&!p.searchTime&&(p.life==='free'||p.life==='down')){
          const lead=Math.min(.025,Math.max(0,(performance.now()-sampleAt)*.001))
          const px=p.x+vx*lead,pz=p.z+vz*lead
          if(free(px,pz,p.crouch||p.life==='down',s.launched))camera.position.set(px,eye,pz)
        }
        if(p.locker>=0){
          // No exterior change when a survivor enters.
          const b=lockers[p.locker]
          const side=lockerFront[p.locker],front=side>0?Math.PI:0
          camera.position.set(b.x,1.62,b.z+side*(b.d/2+.19))
          yaw=front+T.MathUtils.clamp(Math.atan2(Math.sin(yaw-front),Math.cos(yaw-front)),-1.06,1.06)
        }
        if(p.searchTime){
          const sec=searchDuration-p.searchTime
          const back=.43*smooth(sec,.63,1.32)*(1-smooth(sec,2.13,2.78))
          const z2=z+back*Math.cos(p.yaw)
          if(free(x,z2,false,s.launched))camera.position.z=z2
        }
        if(p.life==='aboard'){
          camera.position.set(seatX,1.83,seatZ)
          yaw=Math.PI/2;pitch=.11
        }else if(p.execution){
          const up=lifting(p.execution)
          camera.position.y=.48+up*1.22
          yaw=p.yaw+.046*up*Math.sin(t*15)
          pitch=-.54+.62*up+.23*smooth(p.execution,.704,.75)*up
        }else if(p.wrap)yaw=p.yaw
        else if(p.searchTime||action||p.channel){
          const elapsed=p.searchTime?searchDuration-p.searchTime:p.progress*(execute?executionTime:p.pack>=0?5:2)
          const follow=smooth(elapsed,0,.38)
          const diff=p.yaw-yaw
          yaw+=Math.atan2(Math.sin(diff),Math.cos(diff))*follow
          camera.position.y+=(1.61-eye-.68*kneel)*follow
          const tying=p.pack>=0?smooth(p.progress,.35,.69)*(1-smooth(p.progress,.82,1)):0
          const targetPitch=execute?.79-.67*lifting(p.progress)-.32*kneel:p.searchTime?.32:action?.22+.37*kneel-.64*tying:.29
          pitch+=(targetPitch-pitch)*follow*(1-smooth(p.progress,.88,1))
        }
        const knock=p.channel==='破坏设备'?blow(p.progress):undefined
        const stroke=swingPose(p)
        pitch+=stroke.swing*.083-stroke.lift*.067+(knock?knock.impact*(knock.heavy?.14:.073)-knock.lift*.085:0)
        if(p.working||p.heal||p.action==='祈祷'||p.action==='赎罪')pitch+=.012*Math.sin(t*8)
        const dizzy=daze(p)
        camera.rotation.set(-pitch+.047*dizzy*Math.sin(t*8),-yaw+.13*dizzy*Math.sin(t*6),.1*dizzy*Math.sin(t*9)-.016*stroke.flick+.009*stroke.arc+.034*stroke.swing-.024*stroke.lift+.008*kneel*Math.sin(t*7),'YXZ')
        fill.position.copy(camera.position);fill.intensity=p.locker>=0?0:p.ghost?1.75*(1-.992*dizzy):1.38
        const fov=p.active?p.hero===4?86:76:p.warpLeft?59:64
        if(camera.fov!==fov){
          camera.fov=Math.abs(fov-camera.fov)<.01?fov:camera.fov+(fov-camera.fov)*(1-Math.exp(-dt*9))
          camera.updateProjectionMatrix()
        }
        if(p.working){
          workRotation.setFromEuler(workEuler.set(-.19,-p.workYaw,0,'YXZ'))
          hands.quaternion.copy(camera.quaternion).invert().multiply(workRotation)
        }else hands.quaternion.identity()
        gesture(p,t,dt)
      }
      if(ghost)ritual(s,ghost,self,t)
      updateSet(s);pickups(s,t)
    }
    wasMenu=menu
    if(s.phase==='count'&&warmView<6&&s.time>=-2.8+warmView*.23){
      const zone=warmView%3,side=warmView<3?1:-1
      ++warmView
      probe.position.set(zone*40,1.32,side*10)
      probe.lookAt(zone*40,1,0)
      world(t,2,0,0,probe.position.x)
      animateRooms(s,probe.position,0)
      updateObstacles(s,probe.position,0)
      pickups(s,t,probe.position)
      interiors(0,t,probe.position,false)
      for(const root of scene.children)if(root.visible)root.updateMatrixWorld()
      if(filtered)feed(scene,probe,t,0,0,0,0,false)
      else renderer.render(scene,probe)
      pickups(s,t)
    }
    animateRooms(s,camera.position,dt)
    updateObstacles(s,camera.position,dt)
    interiors(dt,t,camera.position,false)
    const working=s.players.some(p=>p.action==='打印礼签')
    world(t,2,(menu||s.tree>=40?2:0)|(working&&t%1<.5?16:0)|(s.launched?32:0))
    for(const root of scene.children)if(root.visible)root.updateMatrixWorld()
    const wang=people.get(7)?.[0]
    if(wang&&!primed&&!menu&&s.players.some(p=>p.hero===7&&p!==me)){
      // Exercise both material variants behind the loading overlay, before
      // actual contact. Preserve the simulation pose and the real camera.
      primed=true
      const previewEye=new T.PerspectiveCamera(64,camera.aspect,.041,65)
      previewEye.position.copy(wang.root.position).add(new T.Vector3(0,1,3))
      previewEye.lookAt(wang.root.position.x,1,wang.root.position.z)
      for(const amount of [.5,1]){
        cloak(wang.root,amount,t)
        if(filtered)feed(scene,previewEye,t,0,0,0,0,false)
        else renderer.render(scene,previewEye)
      }
    }
    if(wang)cloak(wang.root,fade,t)
    if(!menu&&filtered)feed(scene,camera,t,dt,danger(me,s.players.find(p=>p.ghost))*.32,0,0,false,undefined,penance,aim)
    else renderer.render(scene,camera)
  }
  return {draw,build,clearRoom,sample,pickPlayer,toggle,importGrade,cycleQuality,quality:()=>modes[quality],look:()=>pixels?'像素':'旧电视'}
}
