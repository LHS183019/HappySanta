import {chorus} from './chant'
import {channels,channelGain,mixLabels,sides,type Side,type Profiles,type Channel} from './lan-sound'

const scene=[
  [0,'boot'],[.37,'boots2'],[.74,'boots3'],[1.18,'attack6'],[1.34,'slash'],
  [1.65,'impact'],[1.7,'pain1'],[3.05,'down2'],[2.2,'heel'],[2.92,'heels2'],[3.8,'search6'],[4.42,'hinge'],[5.92,'leave'],[5.92,'close6']
] as const

export function mixPanel(
  profiles:Profiles,context:()=>AudioContext|undefined,
  get:(key:typeof scene[number][1])=>{clip?:AudioBuffer,trim:number,channel:Channel},
  chant:()=>{clip?:AudioBuffer,original:boolean},
  stopAll:()=>void,note:Element,duck:(gain:number)=>void
){
  const root=document.createElement('details')
  root.className='mix-panel'
  root.innerHTML='<summary>联机混音</summary><p>两侧独立保存，0 dB 表示不额外调整音量。试听使用已应用的录音，可边听边调。</p>'
  let side:Side='ghost',levels=profiles[side]
  const tabs=document.createElement('section')
  root.querySelector('p')!.before(tabs)
  const selectors=sides.map(id=>{
    const b=document.createElement('button')
    b.textContent=id==='ghost'?'鬼视角':'幸存者视角'
    b.onclick=()=>{stop();side=id;sync()}
    tabs.append(b)
    return b
  })
  const rows=new Map<Channel,{slider:HTMLInputElement,label:HTMLOutputElement}>()
  let buses:Map<Channel,GainNode>|undefined
  function sync(){
    levels=profiles[side]
    selectors.forEach((b,i)=>b.setAttribute('aria-pressed',String(side===sides[i])))
    for(const [key,{slider,label}] of rows){
      slider.value=String(levels[key])
      label.value=(levels[key]>0?'+':'')+levels[key]+' dB'
      const bus=buses?.get(key)
      if(bus)bus.gain.setTargetAtTime(channelGain(profiles,side,key),bus.context.currentTime,.018)
    }
  }
  for(const key of channels){
    const row=document.createElement('label'),slider=document.createElement('input'),label=document.createElement('output')
    slider.type='range';slider.min='-12';slider.max='6';slider.step='1';slider.name=key
    slider.oninput=()=>{levels[key]=slider.valueAsNumber;sync();note.textContent='混音已调整 · 待应用'}
    rows.set(key,{slider,label})
    row.append(mixLabels[key],slider,label);root.append(row)
  }
  const controls=document.createElement('section')
  root.append(controls)
  function button(text:string,click:()=>void){
    const b=document.createElement('button')
    b.textContent=text;b.onclick=click;controls.append(b)
    return b
  }
  let cancel:(()=>void)|undefined
  function stop(){cancel?.();cancel=undefined}
  function listen(praying:boolean){
    const button=praying?prayer:action
    const playing=button.getAttribute('aria-pressed')==='true'
    stopAll()
    if(playing)return
    const c=context()
    if(!c){note.textContent='请先启用音频。';return}
    void c.resume()
    const output=c.createGain()
    output.gain.value=.48;output.connect(c.destination)
    buses=new Map(channels.map(k=>[k,c.createGain()]))
    for(const [k,b] of buses){b.gain.value=channelGain(profiles,side,k);b.connect(output)}
    const delay=c.createDelay(),tail=c.createGain(),low=c.createBiquadFilter()
    delay.delayTime.value=.119;tail.gain.value=.275;low.frequency.value=1750
    delay.connect(low).connect(tail).connect(buses.get('room')!)
    const sources:AudioBufferSourceNode[]=[]
    let voices:ReturnType<typeof chorus>|undefined
    const now=c.currentTime
    if(praying){
      const {clip,original}=chant()
      if(!clip){output.disconnect();buses=undefined;note.textContent='祈祷录音仍在加载。';return}
      voices=chorus(c,buses.get('chant')!,clip,original,8)
      voices.update(.85,0);voices.schedule(now+10)
    }else for(const [at,id] of scene){
      const {clip,trim,channel}=get(id)
      if(!clip)continue
      const s=c.createBufferSource(),g=c.createGain()
      s.buffer=clip;g.gain.value=trim
      const b=buses.get(channel)!
      s.connect(g).connect(b)
      b.connect(delay)
      s.start(now+at);sources.push(s)
    }
    duck(0)
    button.setAttribute('aria-pressed','true')
    const title=button.textContent
    button.textContent='停止试听'
    const timer=window.setTimeout(stop,praying?10000:8000)
    cancel=()=>{
      clearTimeout(timer);voices?.stop()
      const t=c.currentTime
      output.gain.setTargetAtTime(0,t,.018)
      for(const s of sources)s.stop(t+.1)
      setTimeout(()=>output.disconnect(),140)
      buses=undefined;button.textContent=title;button.setAttribute('aria-pressed','false')
      duck(.18)
    }
  }
  const action=button('脚步与攻防',()=>listen(false))
  const prayer=button('祈祷轮唱',()=>listen(true))
  button('本侧归零',()=>{for(const k of channels)levels[k]=0;sync();note.textContent='当前视角已归零 · 待应用'})
  button('导出配置',()=>{
    const a=document.createElement('a')
    a.download='HappySanta-mix.json'
    a.href=URL.createObjectURL(new Blob([JSON.stringify({version:2,offsetDB:profiles},null,2)],{type:'application/json'}))
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  })
  root.ontoggle=()=>{if(!root.open)stop()}
  return {root,sync,stop}
}
