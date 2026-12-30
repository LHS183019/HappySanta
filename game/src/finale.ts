import * as T from 'three'
import {closingStep,closingVoice,closingLines} from './closing'
import {caption} from './failure-editor'
import {films,cliffAt,cliffWarningAt,rideLength,closingLength} from './films'
import {model} from './uniform'
import {frog,champion,type Champion} from './champions'
import {general,arena,eggModel} from './finale-art'
import {domain} from './domain'
import {duelSound} from './duel-sound'
import {Duel,fusionStart,powerCost,releaseAt,sealAt,lastStandAt,dropAt,domainTime,rollWindow,type Action,type Event} from './duel'
import type {Foley} from './foley'
import type {mixer} from './mixer'
const {PI,sin,cos,atan2,max}=Math
const {lerp,smoothstep:step}=T.MathUtils
const el=(id:string)=>document.getElementById(id)!
export function finalBattle(audio:Foley,mix:ReturnType<typeof mixer>){
  const {scene,wind,clearView,passage}=arena(),eye=new T.PerspectiveCamera(59,1,.05,80)
  const girls=[0,1,2].map(model)
  const queen=general(),heroes={bull:champion('bull'),sigma:champion('sigma')}
  const showDomain=domain(scene,queen.sword)
  let hero=heroes.bull
  const {root:doll,laugh}=frog()
  let hand=hero.arms[0].wrist.getObjectByName('grip')!
  hand.add(doll)
  const eggs=[eggModel(),eggModel(),eggModel()]
  for(const egg of eggs)egg.scale.setScalar(.76)
  const heldEgg=eggModel()
  const release=new T.Vector3(),powerRing=new T.Mesh(new T.TorusGeometry(.82,.019,6,48),new T.MeshBasicMaterial({color:0xffd76c}))
  powerRing.rotation.x=Math.PI/2
  scene.add(heldEgg,powerRing)
  const blast=new T.PointLight(0xffca7b,0,13,1.34)
  scene.add(queen.root,hero.root,...eggs,...girls.map(g=>g.root),blast)
  const halo=(color:number,inner=.86,angle=2*PI)=>{
    const mesh=new T.Mesh(new T.RingGeometry(inner,1,80,1,0,angle),new T.MeshBasicMaterial({
      color,transparent:true,opacity:.67,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending
    }))
    scene.add(mesh);mesh.rotation.x=-PI/2;return mesh
  }
  const tell=halo(0xe33423,.96),pool=halo(0xa41c1c,0),pulse=halo(0xff762a,.84)
  const cone=halo(0xff4524,0,2*PI/3),lip=halo(0xffae59,.955,2*PI/3)
  const lane=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    color:0xff4627,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending
  }))
  scene.add(lane)
  const caps=[halo(0xff4627,0),halo(0xff4627,0)]
  const missiles=Array.from({length:9},()=>{
    const dart=new T.Group(),core=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffe5b0}))
    core.scale.set(.145,.16,.64)
    const trail=new T.Mesh(new T.ConeGeometry(.16,1.72,6),new T.MeshBasicMaterial({color:0xff3323,transparent:true,opacity:.74}))
    trail.rotation.x=-PI/2;trail.position.z=-.79
    dart.add(core,trail);scene.add(dart)
    return dart
  })
  const trails=[halo(0xffb047,.896,2.46),halo(0xffdf86,.975,2.28)]
  const circles=[halo(0xff8647,.981),halo(0xffc767,.971),halo(0xfff0ac,.982)]
  const arcs=girls.map((_,i)=>halo([0xf29145,0xffd66a,0xff2722][i],.955))
  const cast=new T.Group();scene.add(cast)
  for(let j=0;j<22;j++){
    const ray=new T.Mesh(new T.ConeGeometry(.051,8+j%6,4),new T.MeshBasicMaterial({color:j%2?0xffdca9:0xff5126,blending:T.AdditiveBlending,transparent:true}))
    ray.rotation.set(j*.76,0,j*2.42);cast.add(ray)
  }
  const falling=queen.sword.clone()
  scene.add(falling)
  const arcSword=halo(0xd93b21,.82,3.6)
  const embers=new T.InstancedMesh(new T.OctahedronGeometry(.058),new T.MeshBasicMaterial({color:0xffd372}),64)
  embers.frustumCulled=false;scene.add(embers)
  const burst=new T.Object3D()
  const shadows=[hero,queen].map((actor,i)=>{
    const r=i?1.32:.49
    const m=new T.Mesh(new T.CircleGeometry(r,28),new T.MeshBasicMaterial({color:0x100609,transparent:true,opacity:.72,depthWrite:false}))
    m.rotation.x=-PI/2;m.position.y=.013;actor.root.add(m);if(i)m.scale.setScalar(.335)
    return m
  })
  function selectHero(kind:Champion){
    if(hero===heroes[kind])return
    hero.root.removeFromParent()
    hero=heroes[kind]
    scene.add(hero.root)
    if(ride<rideLength)movies.seat(hero)
    hero.root.add(shadows[0])
    hand=hero.arms[0].wrist.getObjectByName('grip')!
    hand.add(doll)
  }
  const flash=el('flash-hit')
  let fight:Duel,shake=0,dialogueLeft=0,lastStandUntil=0
  function sound(e:Event,index=0){
    duelSound(mix,fight.enemy,e,index,fight.phase)
    switch(e){
      case 'fusionStart':audio.hit(77,3.44,.36,0,false,173);break
      case 'fusion':case 'win':
        if(e==='win')mix.play('battle3')
        shake=.56;mix.play('slam',0,1.5,.72);audio.rasp(.2);break
      case 'roar':mix.play('frogCry',0,1);audio.hit(126,.82,.55,0,false,31);shake=.4;break
      case 'hurt':shake=.32;break
      case 'batHit':case 'eggHit':shake=.17;break
      case 'hit':shake=.17;mix.play('slam',0,.82,1+fight.chain*.12);break
      case 'bolt':mix.play('blade',-.16,.74,1.46);break
      case 'charge':mix.play('blade',.2,1,.69);break
      case 'phase':
        dialogueLeft=mix.duration('battle2')||mix.duration('lament')
        mix.play(mix.has('battle2')?'battle2':'lament')
        break
      case 'discard':mix.play('blade',-.46,1.2,.85);break
      case 'lastStand':
        mix.play('lastStand')
        lastStandUntil=fight.time+(mix.duration('lastStand')||sealAt-lastStandAt)
        break
      case 'unseal':shake=.73;mix.play('slam',0,1.5,.68);audio.hit(106,1.85,.48,0,false,34);break
      case 'land':shake=.61;mix.play('slam',0,1.6,.57);audio.hit(92,.95,.52,0,false,26);break
      case 'strike':shake=.23;break
      case 'bat':mix.play('blade',-.28,.66,1.36);break
      case 'break':audio.hit(1770,.71,.17,0,false,321);break
    }
  }
  const movies=films()
  let ride=rideLength
  let entering=0,entryX=0
  let waking=false,wakeTime=0,bearing=PI
  let speaking=-1,spokenLength=0
  const entryDuration=2.1,endingAt=1.16
  const screening=()=>ride<rideLength||!fight.life&&fight.deadTime>=endingAt
  function reset(retry=false){
    ride=retry?rideLength:0
    waking=false;motion=0;entering=0
    doll.visible=shadows[0].visible=retry
    if(retry)scene.add(hero.root)
    else movies.seat(hero)
    fight=new Duel(sound,retry);shake=0
    dialogueLeft=0;lastStandUntil=0;speaking=-1;spokenLength=0
  }
  function act(a:Action){if(!waking&&!screening())fight.input(a)}
  function render(aspect:number,dt:number,still:boolean){
    const filmMode=screening()
    el('battle').classList.toggle('film',filmMode)
    passage.visible=waking
    el('battle').classList.toggle('waking',waking)
    if(filmMode){
      const end=!fight.life,t=end?fight.deadTime-endingAt:ride
      eye.fov=48;eye.aspect=aspect;eye.updateProjectionMatrix()
      const banner=el('fusion-line')
      banner.className='dialogue'
      el('duel-status').hidden=true
      banner.textContent=caption(movies.render(eye,t,end,still))
      flash.style.opacity=String(end?max(1-step(t,0,.8),1-step(Math.abs(t-16.3),.06,.79)):step(t,20.18,20.76))
      return
    }
    const f=fight,p=f.player,b=f.boss,t=f.time,film=t<6
    const cut=f.transforming,sec=cut?f.elapsed:0,air=f.height
    const bow=cut?step(sec,0,1.22)*(1-step(sec,dropAt,dropAt+.67)):0
    const flourish=cut?step(sec,dropAt-.4,dropAt+.14)*(1-step(sec,dropAt+.21,dropAt+.95)):0
    const open=cut?step(f.liftSeconds,0,1.95)*(1-step(sec,sealAt+.84,domainTime)):0
    const spin=f.state==='spinning'
    const fusion=step(t,fusionStart,3.6),rise=step(t,3.23,4.31)
    const ending=step(f.deadTime,0,1.52)
    const death=f.life?0:ending,fallen=f.hp?0:ending
    const windup=f.state==='windup'?1-f.wait/f.duration:0
    const recovery=f.state==='recover'?1-f.wait/f.duration:0
    const impact=f.state==='recover'?1-step(recovery,.04,.57):0
    const tilt=step(windup,0,.6)-step(windup,.76,1)*1.46-impact*.46
    shake=max(0,shake-dt)
    const noise=still?0:shake*.11
    const moving=f.fighting&&motion>.1
    wind(still?0:waking?wakeTime:t)
    for(const [i,g] of girls.entries()){
      const a=i*PI*2/3+fusion*PI*(still?.24:3.1)
      g.root.visible=t<3.54
      g.root.position.set(3.16*sin(a)*(1-fusion),fusion*1.5+(waking?0:.12*sin(4*t+i)),b.z+2*cos(a)*(1-fusion))
      g.root.rotation.y=PI*.3*sin(a)+t*.38
      g.root.scale.setScalar(max(.01,1-step(fusion,.72,1)))
      for(const arm of g.arms)arm.shoulder.rotation.z=arm.s*(.24+fusion*1.5)
      const r=arcs[i]
      r.visible=t<4.2
      r.rotation.set(PI/2+t*.7+i,t*1.3+i,t*1.6)
      r.position.set(0,1.1+fusion,b.z)
      r.scale.setScalar(3.7-3.6*fusion+7*rise)
      r.material.opacity=step(t,0,.62)*(1-rise)
    }
    const glow=sin(PI*step(t,3.06,4.04))+sin(PI*step(sec,sealAt-.21,sealAt+.53))
    cast.visible=glow>.02||death>0
    cast.position.set(b.x,2.44+air,b.z);cast.rotation.y=t
    cast.scale.setScalar(glow+sin(death*PI))
    const k=queen.root
    k.visible=rise>0;k.scale.setScalar(max(.01,3.16*rise*(1-.98*death)))
    k.position.set(b.x,death*2+air*(1-death),b.z)
    shadows[1].position.y=.013-air/3.16
    shadows[1].material.opacity=.72/(1+.32*air)
    shadows[1].visible=!death
    const heading=atan2(f.direction.x,f.direction.z)
    k.rotation.y=(f.enemy==='dash'||f.enemy==='cone')&&(windup||impact||f.state==='rushing')?heading:atan2(p.x-b.x,p.z-b.z)
    const yaw=k.rotation.y
    if(spin)k.rotation.y+=4*PI*f.elapsed/f.duration
    queen.body.rotation.set(.115+.24*bow-.21*open+.16*impact+(f.state==='stagger'?.43:0)-.17*tilt,.61*tilt-.22*impact,0)
    queen.head.rotation.set(.205+.38*bow-.31*open,-.38*tilt,.055*sin(t*2)+.32*(f.state==='stagger'?1:0))
    queen.pony.rotation.set(-.36+sin(t*3)*.14,tilt,.16*cos(t*2))
    queen.cape.rotation.x=.24+.51*step(air,0,3)+.59*open+.09*sin(t*3)+.12*impact
    for(const arm of queen.arms){
      const walk=f.state==='advance'&&!film&&!f.airborne&&f.range>2.58?.26*sin(7*t):0
      arm.hip.rotation.x=arm.s*walk+step(air,0,3)*(arm.s<0?-.51:.2)
      arm.knee.rotation.x=max(0,arm.s*cos(7*t)*Math.abs(walk))+.5*step(air,0,3)
      arm.shoulder.rotation.set(arm.s<0?-.57-1.81*tilt-1.26*impact:.2+impact-.55*tilt,0,arm.s*(.24+.36*Math.abs(tilt)))
      arm.elbow.rotation.x=arm.s<0?-.67-.22*tilt:-.23
      arm.shoulder.rotation.z+=arm.s*(1.23*open+.38*step(air,0,3))
      if(arm.s<0)arm.shoulder.rotation.z-=flourish
      if(spin){
        arm.shoulder.rotation.set(-.22,0,arm.s*1.08)
        arm.elbow.rotation.x=-.23
      }
    }
    if(f.enemy==='quake'&&f.fighting)k.position.y+=sin(PI*windup)*1.1
    if(f.enemy==='sweep'&&!still)queen.body.rotation.y+=impact*2*PI
    queen.sword.rotation.set(-.26,0,-.58+.42*tilt)
    if(f.state==='rushing'){queen.body.rotation.x=.69;queen.cape.rotation.x=1.35}
    if(f.state==='firing'){
      queen.arms[1].shoulder.rotation.x=-1.47-.26*sin(19*t)
      queen.sword.rotation.z=-1.36
    }
    if(f.enemy==='cone')queen.body.rotation.y+=.64*tilt-.89*impact
    showDomain(f,k.rotation.y,still,death)
    const aim=atan2(b.x-p.x,b.z-p.z)
    const attack=f.action==='bat',roll=f.action==='roll',toss=f.action==='throw'
    const swing=attack?sin(PI*step(f.anim,0,.37)):0
    const windBack=toss?step(f.anim,0,.128)*(1-step(f.anim,.15,releaseAt)):0
    const handUp=toss?step(f.anim,.16,releaseAt)*(1-step(f.anim,.355,.65)):0
    hero.root.visible=t>5.88&&(!cut||sec<.68||sec>domainTime-.51)
    hero.root.position.set(p.x,(roll?.083:0)-fallen*.71,p.z);hero.root.rotation.y=aim
    hero.pelvis.rotation.x=roll&&!fallen?-2*PI*step(f.anim,0,rollWindow):-fallen*1.51
    hero.body.rotation.set(.11+.24*swing+fallen*.05,swing*(f.chain===1?-.72:.72),0)
    const roar=max(0,f.roar)
    hero.pose(t,moving?.54*sin(t*14):0,swing,handUp,roar,false,windBack,f.charging?1:0)
    if(hero===heroes.sigma&&!still)hero.root.position.y+=.042*sin(4*t)
    powerRing.visible=f.charging&&f.fighting
    powerRing.position.set(p.x,.05,p.z)
    powerRing.scale.setScalar(still?1:.92+.13*sin(t*11))
    doll.visible=true
    doll.scale.setScalar(1.08+.32*roar)
    doll.position.set(-.37,.035-.37*swing,.053)
    laugh(roar)
    // Local +X is the green glove. Keep the frog attached to the other wrist.
    const palm=hero.arms[1].wrist
    palm.localToWorld(release.set(.077,-.19,.118))
    heldEgg.visible=toss&&f.anim>.084&&f.anim<releaseAt
    if(heldEgg.visible){
      hero.mouth.getWorldPosition(heldEgg.position)
      heldEgg.position.lerp(release,step(f.anim,.084,.16))
      heldEgg.scale.setScalar(.19+.24*step(f.anim,.084,.245))
      heldEgg.rotation.set(0,aim,0)
    }
    for(const [i,m] of eggs.entries()){
      const shot=f.shots[i]
      m.visible=!!shot
      if(!shot)continue
      const start=shot.origin??=release.clone()
      const a=shot.t/shot.total
      m.scale.setScalar(.43+.33*step(a,0,.37))
      m.position.set(lerp(start.x,shot.to.x,a),lerp(start.y,2.22+air,a)+sin(PI*a)*1.42,lerp(start.z,shot.to.z,a))
      m.rotation.set(shot.t*13,aim,0)
    }
    shadows[0].visible=!roll
    for(const m of [tell,pool,pulse,arcSword]){
      m.visible=f.fighting&&(windup>0||recovery>0)&&['sweep','fall','quake'].includes(f.enemy)
      m.position.set(f.target.x,.03,f.target.z)
      m.scale.setScalar(f.radius)
    }
    for(const m of [cone,lip]){
      m.visible=f.fighting&&f.enemy==='cone'&&(windup>0||impact>0)
      m.rotation.set(-PI/2,0,heading-PI/2-PI/3)
      m.position.set(f.target.x,.035,f.target.z)
      m.scale.setScalar(f.radius)
      m.material.opacity=m===lip?.92:.13+windup*.28+impact*.39
    }
    const dash=f.enemy==='dash',firing=f.state==='firing'
    lane.visible=f.fighting&&((dash&&(windup>0||f.state==='rushing'))||(f.phase&&f.enemy==='volley'&&(windup>0||firing)))
    const end=dash?f.target:p
    lane.position.set((end.x+b.x)/2,.027,(end.z+b.z)/2)
    lane.rotation.set(-PI/2,0,atan2(end.x-b.x,end.z-b.z))
    lane.scale.set(dash?f.dashRadius*2:f.phase?6.16:1.34,Math.hypot(end.x-b.x,end.z-b.z),1)
    lane.material.opacity=firing?.13:.21+.33*windup
    for(const [i,cap] of caps.entries()){
      cap.visible=dash&&lane.visible
      const c=i?end:b
      cap.position.set(c.x,.028,c.z);cap.scale.setScalar(f.dashRadius)
      cap.material.opacity=lane.material.opacity*.68
    }
    missiles.forEach((dart,i)=>{
      const blade=f.blades[i]
      dart.visible=!!blade&&f.fighting
      if(!blade)return
      dart.position.set(blade.x,blade.y,blade.z)
      dart.rotation.set(blade.y>1?atan2(-blade.vy,Math.hypot(blade.vx,blade.vz)):0,atan2(blade.vx,blade.vz),0,'YXZ')
    })
    const hot=f.phase?0xfe4a33:0xe93216
    pool.material.color.setHex(hot)
    pool.material.opacity=windup*.26+impact*.46
    tell.material.opacity=windup>0?.87:impact
    pulse.scale.setScalar(f.radius*(windup||recovery))
    pulse.material.opacity=windup>0?.46:impact
    falling.visible=f.enemy==='fall'&&(windup>0||impact>0)&&f.fighting
    if(falling.visible){
      falling.position.set(f.target.x,3.25+7*(1-step(windup,.61,1))*(impact?0:1),f.target.z)
      falling.scale.setScalar(2.5)
      falling.rotation.y=t*5
    }
    arcSword.visible=impact>0&&(f.enemy==='sweep'||f.enemy==='quake'||f.enemy==='cone')
    arcSword.position.y=.34+impact
    arcSword.rotation.set(-PI/2,-.29,aim+recovery*3.1)
    arcSword.material.opacity=impact
    if(spin){
      arcSword.visible=true;arcSword.material.opacity=.86
      arcSword.position.set(b.x,1.54,b.z);arcSword.scale.setScalar(f.radius)
      arcSword.rotation.set(-PI/2,.085*sin(t*8),k.rotation.y-1.13)
    }
    for(const [i,m] of trails.entries()){
      m.visible=swing>.1
      m.rotation.set(-PI/2,.31*(f.chain===1?-1:1),aim-PI/2+f.anim*6)
      m.position.set(p.x,1+i*.12,p.z);m.scale.setScalar(1.74+i*.31)
      m.material.opacity=.8*swing
    }
    for(const [i,m] of circles.entries()){
      const v=step(.78-f.roar,i*.096,.78)
      m.visible=f.roar>0;m.scale.setScalar(.2+v*9)
      m.position.set(p.x,.15+.66*i,p.z);m.material.opacity=1-v
    }
    embers.visible=f.spark>0||glow>.01||death>0
    if(embers.visible){
      const rad=death?death*6:glow?glow*5:(1-f.spark/.19)*2.15
      for(let j=0;j<64;j++){
        burst.position.set(b.x+rad*sin(52*j),1.72+air+rad*(sin(154*j)+.27),b.z+rad*cos(52*j))
        burst.rotation.set(j,t*2,j*4);burst.scale.set(1,1+2*sin(j)**2,1)
        burst.updateMatrix();embers.setMatrixAt(j,burst.matrix)
      }
      embers.instanceMatrix.needsUpdate=true
    }
    blast.position.set(b.x,2.13+air,b.z+1.48)
    if(f.charging)blast.position.set(p.x,1.4,p.z)
    blast.intensity=still?2:f.charging?9+2*sin(t*17):glow*64+max(0,f.spark)*48+windup*6+impact*17
    eye.aspect=aspect;eye.fov=59+(still?0:6*swing+max(0,f.roar)*8)
    eye.updateProjectionMatrix()
    const a=still?0:.34*sin(t*.92)
    const radius=8.3+max(0,1.28/aspect-1)*5
    eye.position.set(b.x+sin(a)*radius,2.06+sin(t)*.21,b.z+cos(a)*radius)
    const cameraMix=step(t,4.87,6)
    // Hold the wide shot until impact. Compressing the zoom into the last
    // few frames of the dive makes the dodge cue very hard to read.
    const landing=f.enemy==='plunge'&&f.state==='recover'
    const framing=landing?7.2*(1-step(f.elapsed,.05,.84)):
      f.enemy==='plunge'&&f.state==='windup'?3+4.2*step(f.elapsed,0,.94):air
    const lift=step(framing,0,3)
    const pull=5.58+lift*3.82+max(framing-3,0)*.93+max(0,1/aspect-1)*1.35
    const to=new T.Vector3(p.x-sin(aim)*pull,3.76+lift*1.42,p.z-cos(aim)*pull)
    eye.position.lerp(to,cameraMix)
    eye.position.y+=sin(t*134)*noise
    const focus=new T.Vector3(b.x,1.29+1.41*rise,b.z)
    focus.lerp(to.set(p.x+sin(aim)*2.36,1.88+.52*framing+.58*lift,p.z+cos(aim)*2.36),cameraMix)
    if(cut){
      const weight=step(sec,0,.85)*(1-step(sec,domainTime-1,domainTime))
      const wide=.58*step(f.liftSeconds,0,2.1)+.42*step(sec,lastStandAt,sealAt+.85)
      const angle=yaw+(still?0:.34*sin(sec*1.03)-.25)
      const tossView=step(sec,1.53,2.28)*(1-step(f.liftSeconds,0,1.38))
      const zoom=(5.6+wide*6.9+3.4*tossView)*max(1,1.05/aspect)
      to.set(b.x+sin(angle)*zoom,lerp(4.63,2.02,wide)+air*.56,b.z+cos(angle)*zoom)
      eye.position.lerp(to,weight)
      focus.lerp(to.set(b.x-1.3*tossView*cos(yaw),4.37-.76*bow-.86*wide+air-1.5*tossView,b.z+1.3*tossView*sin(yaw)),weight)
    }
    if(waking){
      const up=step(wakeTime,.88,2.54),gait=motion*.54*sin(13*wakeTime)
      hero.root.visible=true
      hero.root.rotation.y=bearing
      hero.root.position.y=-.59*(1-up)
      hero.pelvis.rotation.x=-1.48*(1-up)
      hero.body.rotation.x=.16+.52*sin(PI*up)
      hero.pose(wakeTime,gait,0,0,0)
      doll.visible=false
      eye.position.set(.63*p.x,1.52+1.34*up,p.z+4.36)
      focus.set(.81*p.x,.38+up*.65,p.z-2.73*up)
      const push=step(entering,0,entryDuration)
      eye.position.lerp(new T.Vector3(b.x,2.06,b.z+radius),push)
      eye.position.y+=.89*sin(push*PI)
      focus.lerp(new T.Vector3(b.x,1.29,b.z),push)
    }
    eye.lookAt(focus)
    clearView(eye.position)
    doll.lookAt(eye.position)
    doll.rotateZ(-.19+1.73*swing+.11*sin(17*t)*max(0,f.roar))
    const banner=el('fusion-line')
    const doom=f.fighting&&f.enemy==='plunge'&&f.state==='windup'
    const speakingLast=t<lastStandUntil&&!doom&&f.hp>0&&f.life>0
    banner.classList.toggle('dialogue',cut||speakingLast)
    banner.classList.toggle('danger',doom)
    const dodgeNow=doom&&f.wait<=rollWindow-.02
    banner.classList.toggle('now',dodgeNow)
    banner.textContent=caption(speakingLast?'哈哈哈哈，战至最后一刻！':cut?(sec<dropAt?'哎，天要亡我大宋...':''):
      doom?(dodgeNow?'现在闪避！':'全场坠击　·　落地前闪避'):
      t>=4.12&&t<5.96?'唉，又是类魂':'')
    el('battle').classList.toggle('unsealing',cut)
    el('duel-status').hidden=film||cut
    el('skill-name').textContent=f.phase?'亿万奶蛙，听我号令':'奶啸断魂'
    el('skill-cost').textContent=String(f.specialCost)
    el('vital').classList.toggle('full-cost',f.phase)
    el('boss-hp').style.transform='scaleX('+f.life/f.maxLife+')'
    el('hero-hp').style.transform='scaleX('+f.hp/100+')'
    el('anger').style.transform='scaleX('+f.energy/100+')'
    el('duel-name').textContent=f.phase?(f.airborne?'周静怡　·　万刃凌空':'周静怡　·　偃月临阵'):'周静怡'
    el('skill').classList.toggle('charged',f.energy>=f.specialCost)
    el('throw').classList.toggle('waiting',f.energy<powerCost.throw)
    el('gather').classList.toggle('charged',f.charging)
    el('gather').setAttribute('aria-pressed',String(f.charging))
    el('power-title').textContent=(f.shortfall>0?'力量不足':f.charging?'正在蓄力':'奶娃之力')+'　'+Math.floor(f.energy)
    el('vital').classList.toggle('shortfall',f.shortfall>0)
    el('roll').classList.toggle('waiting',f.roll>0)
    flash.style.opacity=String(still?0:max(0,f.hurt)*1.4)
    if(waking){
      flash.style.opacity=String(1-step(wakeTime,.48,2.42))
      banner.className='dialogue'
      banner.textContent=caption(entering||wakeTime<2.54?'':matchMedia('(pointer:coarse)').matches?'推动摇杆，走进灯笼下的门':'WASD　走进灯笼下的门')
    }
  }
  let motion=0
  // All entrances (including retry and Shift+F2) follow the same scene clock.
  function score(){
    if(ride<rideLength){
      mix.theme(ride>=cliffAt?'quiet':'chaseScore',ride>=cliffWarningAt?.35:1)
    }else if(waking&&!entering)mix.theme('score',.55)
    else if(!fight.life){
      const end=fight.deadTime-endingAt
      if(end<0)mix.theme('quiet')
      else mix.theme('schoolScore',end<16.6||end>=19&&end<22.6?.52:1)
    }else if(!fight.hp)mix.theme('quiet')
    else if(fight.transforming&&fight.elapsed<lastStandAt)mix.theme('firstScore',.24)
    else if(fight.phase)mix.theme('skyScore',fight.time<lastStandUntil?.46:1)
    else mix.theme('firstScore',fight.time<6?.56:1)
  }
  function tick(dt:number,x:number,z:number,gather=false){
    score()
    if(ride<rideLength){
      if(ride<cliffWarningAt&&ride+dt>=cliffWarningAt)mix.play('down1')
      ride+=dt
      if(ride>=rideLength){
        scene.add(hero.root)
        shadows[0].visible=true
        waking=true;wakeTime=0;bearing=PI
        Object.assign(fight.player,{x:0,z:25})
      }
      return
    }
    if(waking){
      wakeTime+=dt
      if(wakeTime<2.54)return
      const p=fight.player,n=Math.hypot(x,z),d=4.25*dt/max(1,n)
      if(entering){
        entering+=dt
        const advance=step(entering,0,entryDuration)
        p.x=entryX*(1-advance);p.z=15-9*advance
        bearing=PI;motion=sin(advance*PI)
        if(advance>=1){waking=false;entering=0;mix.play('battle1');mix.play('hum',0,.88)}
        return
      }
      const limit=p.z>23?1:2.08
      p.x=T.MathUtils.clamp(p.x+x*d,-limit,limit)
      p.z=Math.min(26,p.z-z*d)
      motion=Math.min(1,n)
      if(n>.05)bearing=atan2(x,-z)
      if(p.z<=15){
        entering=.001;entryX=p.x
      }
      return
    }
    motion=Math.hypot(x,z)
    // Only the opening lament waits for its recording. From the sword toss
    // onward the cutscene runs at normal speed, even while the next line plays.
    const wallDt=dt
    if(fight.transforming&&fight.elapsed<dropAt){
      const remaining=dropAt-fight.elapsed
      if(dialogueLeft>remaining)dt*=remaining/dialogueLeft
      dialogueLeft=Math.max(0,dialogueLeft-wallDt)
    }
    if(!fight.life){
      const t=fight.deadTime-endingAt,index=closingVoice(t)
      if(index!==-1&&index!==speaking){
        speaking=index
        const key=closingLines[index]
        spokenLength=mix.duration(key)
        mix.play(key)
      }
      dt=closingStep(t,dt,spokenLength)
    }
    fight.tick(dt,x,z,gather,wallDt)
    if(!fight.hp&&fight.deadTime>1.56)return 'lost'
    if(!fight.life&&fight.deadTime>endingAt+closingLength)return 'won'
  }
  return {reset,tick,act,selectHero,render,eye,get scene(){return screening()?movies.scene:scene},
    previewEnding(){ride=rideLength;fight.life=0;fight.deadTime=endingAt},
    get state(){return fight}}
}
