import type {Duel,Event} from './duel'
import type {mixer} from './mixer'

type Play=Pick<ReturnType<typeof mixer>,'play'|'variation'>

// Match the visual row, not each frog or the later damage tick. Allow independent tails.
const rows=[[-.42,1],[.34,1.045],[-.21,.96],[.48,1.08],[0,.995]] as const
export function duelSound(mix:Play,enemy:Duel['enemy'],event:Event,index=0,phaseTwo=false){
  if(event==='fusionStart'){
    mix.play('mergeVoice',-.17,.78)
    mix.play('mergeOther',.17)
  }else if(event==='summon'){
    const [pan,rate]=rows[index]
    mix.play('down2',pan,.31,rate)
  }else if(event==='batHit'){
    mix.play(index===2?'crack':'thud')
  }else if(event==='throw'){
    mix.play('egg')
  }else if(event==='eggHit'){
    mix.variation('eggHit',['eggHit1','eggHit2'])
  }else if(event==='roll'){
    mix.variation('dodge',['dodge1','dodge2'])
  }else if(event==='hurt'){
    mix.play('impact',0,1.1)
  }else if(event==='charge'){
    if(enemy==='rain')mix.variation('skyRain',['skyRain1','skyRain2'])
  }else if(event==='bolt'&&!phaseTwo){
    mix.play((['groundBolt1','groundBolt2','groundBolt3','groundBolt4'] as const)[index])
  }else if(event==='bolt'&&phaseTwo){
    const pan=[-.26,.24,0][index]
    mix.play((['skyBolt1','skyBolt2','skyBolt3'] as const)[index],pan)
    mix.play('slash',pan,.64,1.24-index*.1)
  }else if(event==='land'){
    mix.play('skyLand')
  }else if(event==='spinReturn'){
    mix.play('longSword',.34,.96,1.14)
  }else if(event==='strike'){
    switch(enemy){
      case 'dash':
        mix.play('battleDash',0,.98)
        mix.play('longSword',-.15,1.04,1.17)
        break
      case 'cone':
        mix.play('battleSlash',0,1)
        mix.play('slash',.2,1.16)
        break
      case 'sweep':case 'spin':
        mix.play('battleSpin',0,.94)
        mix.play('longSword',-.34,1.1,.94)
        break
      case 'fall':case 'quake':
        mix.play('groundArea')
        mix.play('slam',.24,1.1,.76)
        break
      case 'rain':
        mix.play('longSword',-.28,.8,1.23)
        mix.play('slam',.24,1.1,.76)
        break
      case 'volley':mix.play('slam',.24,.67,.85)
    }
  }
}
