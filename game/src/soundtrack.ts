// Long tracks stay compressed. Only the current cue and its outgoing fade
// need a media decoder, even in the offline, single-file build.
export const musicSlots={
  chaseScore:['追逐战 · 追猎与雪橇',.46],
  firstScore:['终战 · 第一阶段',1.32],
  skyScore:['终战 · 第二阶段',1.02],
  schoolScore:['返校',.96],
} as const
export type Song=keyof typeof musicSlots
export type Theme=Song|'score'|'quiet'
export const isSong=(key:string):key is Song=>Object.hasOwn(musicSlots,key)

export function soundtrack(ctx:AudioContext,bus:GainNode,ambient:GainNode,
  source:(id:Song)=>string|Blob,started:(id:Song)=>void){
  let current:ReturnType<typeof stream>|undefined
  let theme:Theme='score',level=1,chasePosition=0
  function fade(node:GainNode,target:number,seconds:number){
    const now=ctx.currentTime
    node.gain.cancelScheduledValues(now)
    node.gain.setTargetAtTime(target,now,seconds/5)
  }
  function stream(id:Song,offset:number){
    const input=source(id)
    const blob=typeof input==='string'?'':URL.createObjectURL(input)
    const media=new Audio(typeof input==='string'?input:blob)
    media.loop=true
    if(offset>0)media.currentTime=offset
    const gain=ctx.createGain(),node=ctx.createMediaElementSource(media)
    gain.gain.value=0
    node.connect(gain).connect(bus)
    function stop(){
      media.pause()
      node.disconnect();gain.disconnect()
      media.removeAttribute('src');media.load()
      if(blob)URL.revokeObjectURL(blob)
    }
    return {media,gain,stop,id}
  }
  function select(next:Theme,amount=1,reload=false){
    if(theme===next&&!reload){
      if(level!==amount){
        if(current)fade(current.gain,musicSlots[current.id][1]*amount,.65)
        else if(next==='score')fade(ambient,amount,.65)
      }
      level=amount
      return
    }
    const old=current
    theme=next;level=amount;current=undefined
    if(old){
      if(old.id==='chaseScore')chasePosition=old.media.currentTime
      fade(old.gain,0,.72)
      window.setTimeout(old.stop,850)
    }
    fade(ambient,next==='score'?amount:0,.85)
    if(!isSong(next))return
    const track=current=stream(next,next==='chaseScore'?chasePosition:0)
    fade(track.gain,musicSlots[next][1]*amount,.85)
    void track.media.play().then(()=>{
      if(current===track)started(next)
    }).catch(()=>{
      if(current!==track)return
      // Keep the requested theme latched: a bad file must not retry every tick.
      track.stop();current=undefined;fade(ambient,1,.4)
      console.warn('配乐未能播放，恢复环境配乐',next)
    })
  }
  return {select,reset(){select('score');chasePosition=0},
    refresh(id:Song){if(id===theme)select(id,level,true)},
    get theme(){return theme}}
}
