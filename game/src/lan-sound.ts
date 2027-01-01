// The interval is selected at playback time so an attack also delays the next
// footfall when the previous one was taken walking or in Jane's frenzy.
import {strikeStart} from './lan-rules'
export function stepInterval(a:{ghost:boolean,crouch:boolean,run:boolean,recover:number,hit?:boolean}){
  if(a.crouch||(a.ghost&&a.recover>0&&(a.hit||2-a.recover>=strikeStart-1e-8)))return .72
  return a.run?.31:a.ghost?.37:.5
}

export const mixLabels={feet:'鬼脚步',voice:'鬼语音',victim:'幸存者语音',impact:'受击音效',action:'挥击与柜门',chant:'祈祷声',room:'房间回声'}
export type Channel=keyof typeof mixLabels
export const defaults={feet:0,voice:0,victim:0,impact:0,action:0,chant:0,room:0}
export const channels=Object.keys(mixLabels) as Channel[]
export const gainFor=(db:number)=>10**(db/20)

export const sides=['ghost','survivor'] as const
export type Side=typeof sides[number]
export function profiles(){
  return {ghost:{...defaults,feet:-2,victim:-3},survivor:{...defaults,voice:-2}}
}
export type Profiles=ReturnType<typeof profiles>
export function readMix(value:any){
  const result=profiles()
  for(const side of sides)for(const k of channels){
    const db=(value?.[side]??value)?.[k]
    if(Number.isFinite(db))result[side][k]=Math.max(-12,Math.min(6,db))
  }
  return result
}
export function channelGain(levels:Profiles,side:Side,k:Channel){
  const opposite=side==='ghost'?k==='victim':k==='voice'
  return gainFor(levels[side][k]-(opposite?3:0))
}
const target={feet:-26,voice:-23,victim:-23,impact:-20,action:-20}
export function group(id:string){
  if(/^(boot|boots[23]|heel|heels[23])$/.test(id))return 'feet'
  if(/^(?:(?:execute|stun|device|attack|breach|idle|search|intro|close|hit|reveal|packed|jump|frenzy)[3-8][a-f]?|hushWang|smashXub?|stunShared|attackShared|hitShared)$/.test(id))return 'voice'
  if(/^(pain[0-2]?|down[0-2])$/.test(id))return 'victim'
  if(/^(impact|thud|crack)$/.test(id))return 'impact'
  if(/^(slash|longSword|blunt|longBlunt|whip[12]|hinge|leave|swingDoor|latchDoor|pileFall|hatchKey|hatchOpen|giftPut|giftLift|sip)$/.test(id))return 'action'
}

// Approximate perceived strength with the loudest 200 ms instead of the peak
// sample. Reject rumble and give consonants / sharp transients a modest boost.
// Run once on decode, never on a network tick or a footstep.
export function balance(clip:AudioBuffer,channel:keyof typeof target){
  const rate=clip.sampleRate,window=Math.min(clip.length,Math.round(.2*rate))
  const bass=1-Math.exp(-2*Math.PI*45/rate),treble=1-Math.exp(-2*Math.PI*1600/rate)
  const ring=new Float32Array(window)
  let max=0,peak=0
  for(let ch=0;ch<clip.numberOfChannels;ch++){
    const samples=clip.getChannelData(ch)
    let dc=0,low=0,sum=0
    ring.fill(0)
    for(let i=0;i<samples.length;i++){
      const x=samples[i],at=i%window
      peak=Math.max(peak,Math.abs(x))
      dc+=(x-dc)*bass
      const hi=x-dc
      low+=(hi-low)*treble
      const filtered=hi+.58*(hi-low)
      sum+=filtered*filtered-ring[at]
      ring[at]=filtered*filtered
      max=Math.max(max,sum)
    }
  }
  return Math.min(2,1.08/Math.max(.01,peak),gainFor(target[channel])/Math.sqrt(Math.max(1e-8,max/window)))
}
