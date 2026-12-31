import {hitTime,strikeStart,type Player} from './lan-rules'
import type {mixer} from './mixer'

type SoundBank=Pick<ReturnType<typeof mixer>,'play'|'voice'|'stopIdle'|'has'>

export function voiceLevel(g:Player,distance:number,self:boolean){
  if(self)return 1
  if(g.hero===7&&(g.crouch||g.still>=10))return 0
  return Math.max(0,1-distance/(g.hero===7?6:12))
}

export function combat(mix:SoundBank,old:Player,g:Player,pan:number,level:number,voiceGain:number,nearby:boolean,players:Player[]=[]){
  const say=(cue:Parameters<SoundBank['voice']>[1],take=0)=>mix.voice(g.hero,cue,pan,voiceGain,take)
  const reachHit=g.hero===4&&g.bites>old.bites
  const bite=g.hero===4&&(g.active||old.active||reachHit)
  if(g.stuck>old.stuck){
    mix.stopIdle()
    say('stun')
    return
  }
  if(!old.recover&&g.recover){
    mix.stopIdle()
    if(!bite)say('windup')
  }
  if(g.mutter&&old.mutter!==g.mutter)say('idle',g.mutter)
  if(g.hero===7&&old.still>=10&&g.still<10&&nearby)say('reveal')
  if(g.hero===5&&old.warpLeft&&!g.warpLeft&&g.cool>old.cool)say('jump')
  // A network update can skip the one simulation tick showing 100% progress.
  if(g.hero===8&&old.action!=='处决'&&old.pack>=0&&g.pack<0&&
    (g.progress>=1-1e-8||players.some(p=>p.id===old.pack&&p.life==='bag')))say('packed')
  const sword=g.hero===6,whip=g.hero===7
  const swing=sword?'slash':whip?'whip1':'blunt',impact=sword?'impact':whip?'crack':'thud'
  const t=g.recover?(g.hit?hitTime:2)-g.recover:0
  const last=old.recover?(old.hit?hitTime:2)-old.recover:0
  const cabinetSwing=g.found&&old.searchTime>1.21&&g.searchTime<=1.21
  if((!bite&&last<strikeStart&&t>=strikeStart)||cabinetSwing){
    mix.play(swing,pan,level)
    say(cabinetSwing?'attack':'release')
  }
  if(g.hit&&!old.hit||reachHit||g.found&&old.searchTime>.95&&g.searchTime<=.95)mix.play(impact,pan,level)
  if(reachHit)say('hit')
  if(g.hit&&last<1.07&&t>=1.07)say(g.hero===3&&g.active?'frenzy':'hit')
  if(g.hit&&last<3.06&&t>=3.06)mix.play(sword?'longSword':whip?'whip2':'longBlunt',pan,level*.83)
  if(g.action==='处决'){
    const prev=old.action==='处决'?old.progress:0
    const voiced=mix.has(('execute'+g.hero) as `execute${3|4|5|6|7|8}`)
    if(old.action!=='处决'){
      mix.stopIdle()
      if(voiced)say('execute')
    }
    if(prev<.64&&g.progress>=.64){
      mix.play(swing,pan,level)
      if(!voiced)say('hit')
    }
    if(prev<.705&&g.progress>=.705)mix.play(impact,pan,level)
  }
  if(!old.searchTime&&g.searchTime)say('search')
  if(g.searchTime&&g.searchTime<=2.19&&old.searchTime>2.19)mix.play('hinge',pan,level)
  if(old.searchTime>.68&&g.searchTime<=.68){
    mix.play('leave',pan,level)
    if(g.hero===6)say('close')
  }
  if(g.channel==='破坏设备'||g.channel==='破坏房门'){
    const door=g.channel==='破坏房门',before=g.channel===old.channel?old.progress:-1
    const device=!door&&(mix.has('device6')||mix.has('device6b'))
    const voiced=door
      ?mix.has(('breach'+g.hero) as `breach${3|4|5|6|7|8}`)
      :device||mix.has('smashXu')||mix.has('smashXub')
    if(before<0){
      if(voiced)say(door?'breach':device?'device':'smash')
      else mix.stopIdle()
    }
    for(const at of [.243,.513,.9]){
      const fallback=!voiced&&at>.8
      if((door||fallback)&&g.progress>=at-.095&&before<at-.095){
        mix.play(swing,pan,level*.8)
        if(fallback)say('attack')
      }
      if(g.progress>=at&&before<at)mix.play('thud',pan,level*(at>.8?1.16:.88))
    }
  }
}
