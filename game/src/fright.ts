import * as T from 'three'
import {bride,paperDoll} from './haunts'
import {impactTime,portraitSister} from './actors'
import {Floor,type Hunt} from './hunt'
import type {Box} from './factory'
import type {Foley} from './foley'

// Paper figures stalk the player only outside the camera cone. The contact
// steals light for one breath, never movement, and cannot interrupt a rule cue.
export function fright(scene:T.Scene,camera:T.PerspectiveCamera,sound:Foley,night:boolean,boxes:Box[]){
  const floor=new Floor()
  const ghost=night?bride():null
  const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0x060509,opacity:.66})
  function shadow(actor:T.Group){
    const ell=new T.Mesh(new T.CircleGeometry(.41,16),shade)
    ell.scale.y=.63;ell.rotation.x=-Math.PI/2;ell.position.y=.038
    actor.add(ell)
  }
  const attendants=night?[-1,1].map(s=>{
    const doll=paperDoll()
    scene.add(doll);doll.position.set(1.18*s,0,1.51);shadow(doll)
    doll.rotation.y=-s*.18
    return doll
  }):[]
  const stalker=night?paperDoll():null
  const portraits=([0,1,2] as const).map(i=>night?{root:bride(i),strike:null}:portraitSister(i))
  let sister=0
  let nightmare=portraits[0]
  if(ghost){scene.add(ghost);ghost.position.set(0,0,1.56);shadow(ghost)}
  if(stalker){scene.add(stalker);shadow(stalker)}
  const ambush=night?paperDoll():null
  if(ambush){
    camera.add(ambush);ambush.visible=false
    ambush.getObjectByName('head')!.rotation.z=.32
  }
  for(const {root} of portraits){camera.add(root);root.visible=false}
  let shown=true,black=0,shock=0,breath=0,beat=0,area=-1,delay=0,recoil=0
  let dying=0,wasWatching=true
  function reset(at:number,preview=false){
    area=-1;shown=!preview&&at===0;black=shock=dying=delay=recoil=beat=breath=0
    wasWatching=true
    document.body.classList.remove('stalked','caught')
    nightmare.root.visible=false
    if(ambush)ambush.visible=false
    if(stalker)stalker.visible=false
    if(ghost)ghost.visible=shown
    for(const a of attendants){a.visible=!preview;a.getObjectByName('head')!.rotation.set(0,0,0)}
  }
  function take(bit:number,_t:number){
    if(bit===1||bit===16||bit===32){
      sound.hit(68,1.7,.27,0,false,25)
      black=.31
      if(night&&bit===1)recoil=.38
    }
    if(bit===2||bit===64){
      sound.hit(1800,1.75,.32,.08,true)
      sound.hit(282,.72,.15,.08,false,57)
    }
  }
  function die(reason:string,still:boolean){
    nightmare.root.visible=false
    sister=/^(第三拍|轮到青蒸)/.test(reason)?1:/^(灰圈|那只礼盒)/.test(reason)?2:0
    nightmare=portraits[sister]
    dying=still?0:.8
    document.body.classList.toggle('caught',dying>0)
    document.body.classList.remove('stalked')
    sound.rasp(0)
  }
  function step(dt:number,t:number,p:{x:number,z:number,hidden:boolean},stage:number,mask:number,h:Hunt,yaw:number,still:boolean){
    const hunter=h.girls[0]
    const danger=hunter.action==='chase'||hunter.action==='warn'
    if(danger&&t>breath){
      const d=Math.hypot(hunter.x-p.x,hunter.z-p.z)
      breath=t+.4+Math.min(.47,d*.038)
      sound.hit(82,.2,.125,0,false,38);sound.hit(72,.16,.085,.135,false,37)
    }
    black=Math.max(0,black-dt);recoil=Math.max(0,recoil-dt)
    if(!night||!ghost||!stalker)return
    if(beat!==h.beats){
      beat=h.beats
      if(beat){sound.hit(705,.21,.17,0,false,282);sound.hit(1250,.115,.16,0,true)}
    }
    if(shown&&(p.z<4.22||t>6.5||mask)){
      ghost.visible=shown=false
      black=.26;sound.rasp(-.8)
    }
    for(const a of attendants){
      const dx=p.x-a.position.x,dz=p.z-a.position.z
      const head=a.getObjectByName('head')!
      head.rotation.y=Math.atan2(dx,dz)-a.rotation.y
      head.rotation.z=shown?0:a.position.x*.25
    }
    if(stage!==area){
      floor.rebuild(boxes,stage);area=stage
      stalker.visible=false;delay=stage?2:0
    }
    delay-=dt;shock=Math.max(0,shock-dt)
    const nearShoes=stage===0&&p.z< -2.65
    if(p.hidden||h.warning||(!(mask&1)&&!nearShoes)){
      stalker.visible=false
      delay=Math.max(delay,1.4)
      shock=0
    }else if(delay<=0&&!stalker.visible){
      // Choose a reachable patch behind the player, never inside a wall.
      for(const offset of [0,1,-1,1.42,-1.42]){
        const a=yaw+offset
        const x=p.x-Math.sin(a)*3.8,z=p.z+Math.cos(a)*3.8
        if(Math.abs(z)>=9.4||x< -11.4||x>59.4||!floor.clear(p,{x,z},.31))continue
        stalker.position.set(x,0,z);stalker.visible=true;wasWatching=false;break
      }
      delay=.7
    }
    if(stalker.visible){
      const from=stalker.position
      const dx=p.x-from.x,dz=p.z-from.z,dist=Math.hypot(dx,dz)
      const seen=(dz*Math.cos(yaw)-dx*Math.sin(yaw))/Math.max(.01,dist)>
        Math.cos(Math.atan(camera.aspect*.71)+.1)&&floor.clear(from,p)
      stalker.rotation.y=Math.atan2(dx,dz)
      const head=stalker.getObjectByName('head')!
      head.rotation.z=seen?.32:-.15
      if(seen&&!wasWatching)sound.hit(108,.62,.145,0,false,32)
      wasWatching=seen
      if(!seen){
        if(dist<.86){
          stalker.visible=false;shock=.68;delay=8;black=.61
          sound.rasp(0);sound.hit(211,.58,.19,0,false,38)
        }else if(dist>8||!floor.clear(from,p,.14)){
          stalker.visible=false;delay=1.4
        }else{
          const v=Math.min(dist-.6,dt*1.19)
          from.x+=dx*v/dist;from.z+=dz*v/dist
          if(Math.floor(t*2.8)!==Math.floor((t-dt)*2.8)){
            sound.hit(2460,.28,.29/dist,0,true)
            sound.hit(248,.21,.1/dist,.04,false,153)
          }
        }
      }
      if(!still)from.y=.01*Math.sin(18*t)
    }
    if(!stage)attendants[1].visible=!stalker.visible
    document.body.classList.toggle('stalked',shock>0||recoil>0)
  }
  function draw(dt:number,mode:string,t:number,still:boolean){
    if(ambush){
      ambush.visible=shock>.23&&!still&&mode==='active'
      if(ambush.visible)ambush.position.set(-.056,-1.765,-.405-.56*Math.pow((shock-.23)/.45,3))
    }
    if(mode==='lost'){
      const prev=1-dying/.8
      dying=still?0:Math.max(0,dying-dt)
      document.body.classList.toggle('caught',dying>0)
      {
        // Separate portrait space so doors and props cannot obscure the face.
        camera.position.set(-90,5,0)
        camera.rotation.set(0,0,0)
        const {root,strike}=nightmare
        root.visible=true
        const k=dying/.8
        const t=1-k
        const d=dying===0?.79:night?.65+.56*k*k:1+.32*k*k-.21*T.MathUtils.smoothstep(t,.9,1)
        root.position.set(dying===0&&camera.aspect>1.1?.27*camera.aspect*d:0,-1.68,-d)
        strike?.(t,true)
        if(strike&&!still&&prev<impactTime&&t>=impactTime){
          sound.hit(115,.19,.48,0,false,32)
          sound.hit([1750,440,2450][sister],.21,.27,0,true)
          if(sister===0)sound.hit(1490,.45,.14,0,false,1370)
        }
        const head=root.getObjectByName('head')!
        head.rotation.z=-.11+(still?0:k*.27)
        if(!strike||!dying)head.rotation.y=dying>0?0:-.12
      }
    }else nightmare.root.visible=false
    if(ghost?.visible&&!still)ghost.getObjectByName('head')!.rotation.z=.06+.38*Math.min(1,t/4)
    if(mode==='active'&&!still&&recoil>0)camera.rotation.z+=.047*Math.sin(recoil*18)
  }
  return {reset,take,step,die,draw,get dark(){return black>0},get dying(){return dying>0}}
}
