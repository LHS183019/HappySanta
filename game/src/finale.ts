import * as T from 'three'
import {model} from './uniform'
import {frog,champion,type Champion} from './champions'
import {general,arena,eggModel} from './finale-art'
import {Duel,type Action,type Event} from './duel'
import type {Foley} from './foley'
import type {mixer} from './mixer'
const {PI,sin,cos,atan2,max}=Math
const {lerp,smoothstep:step}=T.MathUtils
const el=(id:string)=>document.getElementById(id)!
export function finalBattle(audio:Foley,mix:ReturnType<typeof mixer>){
  const {scene,wind,clearView}=arena(),eye=new T.PerspectiveCamera(59,1,.05,80)
  const girls=[0,1,2].map(model)
  const queen=general(),heroes={bull:champion('bull'),sigma:champion('sigma')}
  let hero=heroes.bull
  const {root:doll,laugh}=frog()
  let hand=hero.arms[0].wrist.getObjectByName('grip')!
  hand.add(doll)
  const eggs=[eggModel(),eggModel(),eggModel()]
  for(const egg of eggs)egg.scale.setScalar(.76)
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
  const missiles=Array.from({length:6},()=>{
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
    scene.remove(hero.root)
    hero=heroes[kind]
    scene.add(hero.root)
    hero.root.add(shadows[0])
    hand=hero.arms[0].wrist.getObjectByName('grip')!
    hand.add(doll)
  }
  const flash=el('flash-hit')
  let fight:Duel,shake=0
  function sound(e:Event){
    switch(e){
      case 'fusion':case 'win':
        shake=.56;mix.play('slam',0,1.5,.72);mix.play('gate',0,.64,.6);audio.rasp(.2);break
      case 'roar':mix.play('roar',-.15,1.35,1.22);mix.play('roar',.28,.82,.78);audio.hit(126,.82,.55,0,false,31);shake=.4;break
      case 'hurt':shake=.32;mix.play('slam');break
      case 'hit':shake=.17;mix.play('slam',0,.82,1+fight.chain*.12);break
      case 'bolt':mix.play('blade',-.16,.74,1.46);break
      case 'charge':mix.play('blade',.2,1,.69);break
      case 'phase':mix.play('giggle',-.28,.93,.78);break
      case 'strike':mix.play('slam',.24,1.1,.76);shake=.23;break
      case 'bat':mix.play('blade',-.28,.66,1.36);break
      case 'throw':mix.play('egg');break
      case 'roll':mix.play('fold',0,.72,.7);break
      case 'break':audio.hit(1770,.71,.17,0,false,321);break
    }
  }
  function reset(retry=false){
    fight=new Duel(sound,retry);shake=0
    if(!retry){mix.play('hum',.33);mix.play('laugh',-.6,.74,.66);audio.hit(77,3.44,.36,0,false,173)}
  }
  function act(a:Action){fight.input(a)}
  function render(aspect:number,dt:number,still:boolean){
    const f=fight,p=f.player,b=f.boss,t=f.time,film=t<6
    const fusion=step(t,.36,3.6),rise=step(t,3.23,4.31)
    const ending=step(f.deadTime,0,1.52)
    const death=f.life?0:ending,fallen=f.hp?0:ending
    const windup=f.state==='windup'?1-f.wait/f.duration:0
    const recovery=f.state==='recover'?1-f.wait/f.duration:0
    const impact=f.state==='recover'?1-step(recovery,.04,.57):0
    const tilt=step(windup,0,.6)-step(windup,.76,1)*1.46-impact*.46
    shake=max(0,shake-dt)
    const noise=still?0:shake*.11
    const moving=f.fighting&&motion>.1
    wind(still?0:t)
    for(const [i,g] of girls.entries()){
      const a=i*PI*2/3+fusion*PI*(still?.24:3.1)
      g.root.visible=t<3.54
      g.root.position.set(3.16*sin(a)*(1-fusion),fusion*1.5+.12*sin(4*t+i),b.z+2*cos(a)*(1-fusion))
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
    const glow=sin(PI*step(t,3.06,4.04))
    cast.visible=glow>.02||death>0
    cast.position.set(b.x,2.44,b.z);cast.rotation.y=t
    cast.scale.setScalar(glow+sin(death*PI))
    const k=queen.root
    k.visible=rise>0;k.scale.setScalar(max(.01,3.16*rise*(1-.98*death)))
    k.position.set(b.x,death*2,b.z)
    const heading=atan2(f.direction.x,f.direction.z)
    k.rotation.y=(f.enemy==='dash'||f.enemy==='cone')&&(windup||impact||f.state==='rushing')?heading:atan2(p.x-b.x,p.z-b.z)
    queen.body.rotation.set(.115+.16*impact+(f.state==='stagger'?.43:0)-.17*tilt,.61*tilt-.22*impact,0)
    queen.head.rotation.set(.205,-.38*tilt,.055*sin(t*2)+.32*(f.state==='stagger'?1:0))
    queen.pony.rotation.set(-.36+sin(t*3)*.14,tilt,.16*cos(t*2))
    queen.cape.rotation.x=.24+.09*sin(t*3)+.12*impact
    for(const arm of queen.arms){
      const walk=f.state==='advance'&&!film&&f.range>2.58?.26*sin(7*t):0
      arm.hip.rotation.x=arm.s*walk
      arm.knee.rotation.x=max(0,arm.s*cos(7*t)*Math.abs(walk))
      arm.shoulder.rotation.set(arm.s<0?-.57-1.81*tilt-1.26*impact:.2+impact-.55*tilt,0,arm.s*(.24+.36*Math.abs(tilt)))
      arm.elbow.rotation.x=arm.s<0?-.67-.22*tilt:-.23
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
    const aim=atan2(b.x-p.x,b.z-p.z)
    const attack=f.action==='bat',roll=f.action==='roll',toss=f.action==='throw'
    const swing=attack?sin(PI*step(f.anim,0,.37)):0
    const handUp=step(f.anim,0,.16)*(1-step(f.anim,.23,.53))
    hero.root.visible=t>5.88
    hero.root.position.set(p.x,(roll?.083:0)-fallen*.71,p.z);hero.root.rotation.y=aim
    hero.pelvis.rotation.x=roll&&!fallen?-2*PI*step(f.anim,0,.36):-fallen*1.51
    hero.body.rotation.set(.11+.24*swing+fallen*.05,swing*(f.chain===1?-.72:.72),0)
    const roar=max(0,f.roar)
    hero.pose(t,moving?.54*sin(t*14):0,swing,toss?handUp:0,roar)
    if(hero===heroes.sigma&&!still)hero.root.position.y+=.042*sin(4*t)
    doll.visible=!toss
    doll.scale.setScalar(1.08+.32*roar)
    doll.position.set(-.37,.035-.37*swing,.053)
    laugh(roar)
    for(const [i,m] of eggs.entries()){
      const shot=f.shots[i]
      m.visible=!!shot||(i===0&&toss&&f.anim<.19)
      if(shot){
        const a=shot.t/shot.total
        m.position.set(lerp(shot.from.x,shot.to.x,a),1.22+a+sin(PI*a)*1.86,lerp(shot.from.z,shot.to.z,a))
        m.rotation.x=t*13
      }else if(m.visible)hand.getWorldPosition(m.position)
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
    lane.visible=f.fighting&&((dash&&(windup>0||f.state==='rushing'))||(f.enemy==='volley'&&(windup>0||firing)))
    const end=dash?f.target:p
    lane.position.set((end.x+b.x)/2,.027,(end.z+b.z)/2)
    lane.rotation.set(-PI/2,0,atan2(end.x-b.x,end.z-b.z))
    lane.scale.set(dash?2.82:1.34,Math.hypot(end.x-b.x,end.z-b.z),1)
    lane.material.opacity=firing?.13:.21+.33*windup
    missiles.forEach((dart,i)=>{
      const blade=f.blades[i]
      dart.visible=!!blade&&f.fighting
      if(!blade)return
      dart.position.set(blade.x,1,blade.z);dart.rotation.y=atan2(blade.vx,blade.vz)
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
        burst.position.set(b.x+rad*sin(52*j),1.72+rad*(sin(154*j)+.27),b.z+rad*cos(52*j))
        burst.rotation.set(j,t*2,j*4);burst.scale.set(1,1+2*sin(j)**2,1)
        burst.updateMatrix();embers.setMatrixAt(j,burst.matrix)
      }
      embers.instanceMatrix.needsUpdate=true
    }
    blast.position.set(b.x,2.13,b.z+1.48)
    blast.intensity=still?2:glow*64+max(0,f.spark)*48+windup*6+impact*17
    eye.aspect=aspect;eye.fov=59+(still?0:6*swing+max(0,f.roar)*8)
    eye.updateProjectionMatrix()
    const a=still?0:.34*sin(t*.92)
    const radius=8.3+max(0,1.28/aspect-1)*5
    eye.position.set(b.x+sin(a)*radius,2.06+sin(t)*.21,b.z+cos(a)*radius)
    const cameraMix=step(t,4.87,6)
    const pull=5.58+max(0,1/aspect-1)*1.35
    const to=new T.Vector3(p.x-sin(aim)*pull,3.76,p.z-cos(aim)*pull)
    eye.position.lerp(to,cameraMix)
    eye.position.y+=sin(t*134)*noise
    const focus=new T.Vector3(b.x,1.29+1.41*rise,b.z)
    focus.lerp(to.set(p.x+sin(aim)*2.36,1.88,p.z+cos(aim)*2.36),cameraMix)
    eye.lookAt(focus)
    clearView(eye.position)
    doll.lookAt(eye.position)
    doll.rotateZ(-.19+1.73*swing+.11*sin(17*t)*max(0,f.roar))
    const banner=el('fusion-line')
    banner.textContent=t>=4.12&&t<5.96?'唉，又是类魂':''
    el('duel-status').hidden=film
    el('boss-hp').style.transform='scaleX('+f.life/f.maxLife+')'
    el('hero-hp').style.transform='scaleX('+f.hp/100+')'
    el('anger').style.transform='scaleX('+f.energy/100+')'
    el('duel-name').textContent=f.phase?'周静怡　夜叉相':'周静怡'
    el('skill').classList.toggle('charged',f.energy>=60)
    el('roll').classList.toggle('waiting',f.roll>0)
    flash.style.opacity=String(still?0:max(0,f.hurt)*1.4)
  }
  let motion=0
  function tick(dt:number,x:number,z:number){
    motion=Math.hypot(x,z)
    fight.tick(dt,x,z)
    if(fight.deadTime>1.56)return fight.hp?'won':'lost'
  }
  return {reset,tick,act,selectHero,render,eye,scene,get state(){return fight}}
}
