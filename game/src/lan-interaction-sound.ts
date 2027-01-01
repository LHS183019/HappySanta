import {exits,gap,pileStart,thresholds,type Point} from './lan-map'
import type {Player,State} from './lan-rules'
import type {mixer} from './mixer'

// Use authoritative transitions. Tapping E may fail or start an action which
// is later cancelled, and more than one simulation tick can arrive at once.
export function interactionSound(mix:Pick<ReturnType<typeof mixer>,'play'>,pan:(listener:Player,at:Point)=>number){
  let key:AudioBufferSourceNode|undefined
  function stop(){key?.stop();key=undefined}
  function scenery(before:State,s:State,listener:Player){
    if(before.phase!=='play')return
    if(before.doors!==s.doors)for(let i=0;i<s.doors.length;i++){
      const v=s.doors[i]
      if(before.doors[i]===v||v<0||v>1)continue
      const b=thresholds[i],level=1-gap(listener,b)/14
      if(level>0)mix.play(i>=pileStart?'pileFall':v?'latchDoor':'swingDoor',pan(listener,b),level)
    }
    if(!s.escape)return
    const hatch=exits[s.exit]
    if(!hatch)return
    const opening=s.escape===1&&s.players.some(p=>p.action==='开启备用通道')
    if(!opening)stop()
    const level=1-gap(listener,hatch)/14
    if(level<=0)return
    if(opening&&!before.players.some(p=>p.action==='开启备用通道')){
      key=mix.play('hatchKey',pan(listener,hatch),level)
    }else if(s.escape===2&&before.escape===1){
      mix.play('hatchOpen',pan(listener,hatch),level)
    }
  }
  function actor(old:Player,p:Player,side:number,gain:number){
    if(p.sips>old.sips)mix.play('sip',side,gain)
    // The box appears / disappears between 50% and 61% of the animation.
    if(p.hero===5&&(p.channel==='放置礼盒'||p.channel==='回收礼盒')&&
      p.progress>=.53&&(old.channel!==p.channel||old.progress<.53)){
      mix.play(p.channel==='放置礼盒'?'giftPut':'giftLift',side,gain)
    }
  }
  return {actor,scenery,stop}
}
