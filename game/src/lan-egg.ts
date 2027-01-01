import {gap,lineClear} from './lan-map'
import {countdown,stopReach} from './lan-powers'
import type {Input,Player,State} from './lan-rules'

// Remaining time at wind-up, release and burst. A thrown egg survives its owner's knockdown.
export const eggStart=.85,eggRelease=.70,eggImpact=.45
const halfHeight=Math.tan(32*Math.PI/180)
function visible(s:State,p:Player,g:Player,u:Input){
  if(g.still>=10||gap(p,g)>20)return false
  const dx=g.x-p.x,dz=g.z-p.z,sn=Math.sin(p.yaw),cs=Math.cos(p.yaw)
  const ahead=dx*sn-dz*cs,pitch=u.pitch??0
  // The survivor camera is 1.32 m high. Test the visible body, not just the forehead.
  const eye=p.crouch?.92:1.32
  const top=(g.crouch?1.15:1.84)-eye,base=.18-eye
  const c=Math.cos(pitch),sine=Math.sin(pitch)
  const depth=ahead*c-Math.min(base*sine,top*sine)
  const upper=ahead*sine+top*c,lower=ahead*sine+base*c
  return ahead>0&&depth>0&&Math.abs(dx*cs+dz*sn)<=depth*halfHeight*(u.aspect??16/9)+.25
    &&upper>=-depth*halfHeight&&lower<=depth*halfHeight
    &&lineClear(p,g,undefined,!p.crouch&&!g.crouch,s.launched)
}

export function stun(s:State,g:Player,seconds=5){
  if(g.pack>=0){
    const victim=s.players.find(a=>a.id===g.pack)
    if(victim){
      if(victim.execution>0&&victim.life==='down'){
        victim.life='free';victim.hp=1
        victim.heal=victim.stuck=0
        victim.patient=-1
      }
      victim.wrap=victim.execution=0
    }
  }
  if(g.hero===4&&g.active){stopReach(g);s.neck=[]}
  g.pack=g.search=g.warp=g.target=-1
  g.warpLeft=g.searchTime=g.recover=g.progress=g.charge=g.still=g.flourish=0
  g.channel=g.action=g.hint=''
  g.found=g.moving=g.run=g.hit=false
  g.stuck=Math.max(g.stuck,seconds)
}

export function eggStep(s:State,p:Player,g:Player,u:Input){
  if(!p.eggTime){
    if(p.eggUsed>=2||!u.skill||p.life!=='free'||p.locker>=0||p.stuck||p.ride||p.heal||p.autoUse||p.penance||!visible(s,p,g,u))return
    p.eggUsed++;p.eggTime=eggStart
    p.eggX=p.x;p.eggZ=p.z;p.eggY=p.crouch?.84:1.32
    p.eggToX=g.x;p.eggToZ=g.z;p.eggToY=g.crouch?.85:1.51
    return
  }
  const before=p.eggTime
  p.eggTime=countdown(before)
  if(before<=eggImpact||p.eggTime>eggImpact+1e-8)return
  p.eggTime=eggImpact
  const origin={x:p.eggX,z:p.eggZ},hit={x:p.eggToX,z:p.eggToZ}
  // A door may have closed during the throw. Stop the burst on its near side.
  const high=p.eggY>1&&p.eggToY>1
  if(!lineClear(origin,hit,undefined,high,s.launched)){
    let lo=0,hi=1
    for(let i=0;i<10;i++){
      const f=(lo+hi)*.5
      hit.x=p.eggX+(p.eggToX-p.eggX)*f;hit.z=p.eggZ+(p.eggToZ-p.eggZ)*f
      if(lineClear(origin,hit,undefined,high,s.launched))lo=f
      else hi=f
    }
    p.eggToX=p.eggX+(p.eggToX-p.eggX)*lo;p.eggToZ=p.eggZ+(p.eggToZ-p.eggZ)*lo
    return
  }
  if(gap(g,hit)<=2.5&&lineClear(hit,g,undefined,!g.crouch&&p.eggToY>1,s.launched))stun(s,g)
}
