import type { Foley } from './foley'
import type { Hunt } from './hunt'

const files=import.meta.glob<string>('../audio/*.{mp3,wav}',{eager:true,query:'?inline',import:'default'})
const slots = {
  score:['环境配乐',.18],laugh:['老三 · 笑声',.92],hum:['老大 · 哼唱',.44],
  three:['老二 · 三',1],two:['老二 · 二',1],one:['老二 · 一',1],freeze:['老二 · 木头人',1],
  paper:['清单纸响',.29],hinge:['衣柜',.51],press:['机械碰撞',.44]
} as const
type Slot=keyof typeof slots
const keys=Object.keys(slots) as Slot[]
const url=(id:Slot)=>files['../audio/'+id+(['three','two','one','freeze','laugh'].includes(id)?'.wav':'.mp3')]
const builtIn=(id:Slot)=>{
  const raw=atob(url(id).split(',')[1])
  return Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer
}
type RecordFile={name:string,bytes:ArrayBuffer}
function storage(){
  return new Promise<IDBDatabase>((resolve,reject)=>{
    try{
      const req=indexedDB.open('santa-soundbank',1)
      req.onupgradeneeded=()=>req.result.createObjectStore('clips')
      req.onsuccess=()=>resolve(req.result)
      req.onerror=()=>reject(req.error)
      req.onblocked=()=>reject(new Error('storage blocked'))
    }catch(e){reject(e)}
  })
}
export function mixer(audio:Foley,night:boolean){
  const cache=new Map<Slot,AudioBuffer>()
  const local=new Map<Slot,RecordFile>()
  let bed:AudioBufferSourceNode|undefined,bus:GainNode|undefined,filter:BiquadFilterNode|undefined
  let previous='',laughAfter=0,humAfter=0,suspended=false
  let lastBeat=0,oldFreeze=false,oldAsh=false,loaded=false
  const plays:Partial<Record<Slot,number>>={}
  const db=storage().catch(()=>null)
  const restore=db.then(async store=>{
    if(!store)return
    await Promise.all(keys.map(id=>new Promise<void>(ok=>{
      const r=store.transaction('clips').objectStore('clips').get(id)
      r.onsuccess=()=>{if(r.result)local.set(id,r.result);ok()}
      r.onerror=()=>ok()
    })))
  })
  async function decode(id:Slot){
    const ctx=audio.ctx!
    const saved=local.get(id)
    if(saved)try{return await ctx.decodeAudioData(saved.bytes.slice(0))}catch{local.delete(id)}
    return ctx.decodeAudioData(builtIn(id))
  }
  function music(){
    const ctx=audio.ctx
    const clip=cache.get('score')
    bed?.stop()
    if(!ctx||!clip||!bus||!filter)return
    bed=ctx.createBufferSource()
    bed.buffer=clip;bed.loop=true;bed.playbackRate.value=night?.87:1
    bed.connect(filter);bed.start()
    plays.score=(plays.score||0)+1
  }
  function start(){
    const ctx=audio.ctx
    if(!ctx||!audio.bus)return
    suspended=false
    if(bus)return
    bus=ctx.createGain();bus.gain.value=.001
    filter=ctx.createBiquadFilter();filter.frequency.value=3100
    filter.connect(bus).connect(audio.bus)
    restore.then(()=>Promise.all(keys.map(async id=>{
      cache.set(id,await decode(id))
      if(id==='score')music()
    }))).then(()=>{loaded=true}).catch(e=>console.warn('无法加载音效',e))
  }
  function play(id:Slot,pan=0,level=1,rate=1){
    const c=audio.ctx,clip=cache.get(id)
    if(!c||!clip||!audio.bus||audio.muted)return
    plays[id]=(plays[id]||0)+1
    const s=c.createBufferSource(),p=c.createStereoPanner(),g=c.createGain()
    const wall=c.createDelay(),tail=c.createGain(),low=c.createBiquadFilter()
    s.buffer=clip
    s.playbackRate.value=rate
    p.pan.value=Math.max(-1,Math.min(1,pan))
    g.gain.value=level*slots[id][1]
    wall.delayTime.value=night?.166:.119;tail.gain.value=.275;low.frequency.value=1750
    s.connect(g).connect(p).connect(audio.bus)
    g.connect(wall).connect(low).connect(tail).connect(audio.bus)
    s.start()
  }
  function reset(){previous='';lastBeat=laughAfter=humAfter=0;oldFreeze=oldAsh=false}
  function step(clock:number,p:{x:number,z:number,hidden:boolean},yaw:number,h:Hunt){
    const [a,b,c]=h.girls
    const gap=(g:typeof a)=>Math.hypot(g.x-p.x,g.z-p.z)
    const side=(g:typeof a)=>.84*((g.x-p.x)*Math.cos(yaw)+(g.z-p.z)*Math.sin(yaw))/Math.max(1,gap(g))
    const close=gap(a),alert=a.action==='chase'||a.action==='warn'
    if(a.visible&&!h.beats&&!c.visible){
      if((a.action==='warn'&&previous!=='warn')||(clock>=laughAfter&&close<(alert?18:12))){
        play('laugh',side(a),(p.hidden?.35:1)*(alert?.93:.58)*Math.max(.48,1-close/26),alert?1.06:.89)
        laughAfter=clock+(alert?3.1:8.9)
      }
    }
    if(h.beats&&h.beats!==lastBeat){
      play((['three','two','one'] as const)[h.beats-1],side(b)*.7,1.08,.96)
    }
    if(h.freeze&&!oldFreeze)play('freeze',side(b)*.7,1.05,.89)
    if(oldFreeze&&!h.freeze)audio.hit(885,.53,.12,0,false,1280)
    if(c.visible&&(!oldAsh||clock>humAfter)){
      play('hum',side(c),.88+.25*Math.max(0,1-gap(c)/17),night?.91:1)
      humAfter=clock+6.1
    }
    oldAsh=c.visible;oldFreeze=h.freeze;lastBeat=h.beats;previous=a.action
    if(bus&&filter&&audio.ctx&&!suspended){
      const t=audio.ctx.currentTime
      bus.gain.setTargetAtTime(slots.score[1]*(h.beats||c.visible?.34:alert?.62:p.hidden?.43:1),t,.27)
      filter.frequency.setTargetAtTime(p.hidden?330:alert?980:2850,t,.22)
    }
  }
  function hush(){
    suspended=true
    if(bus&&audio.ctx)bus.gain.setTargetAtTime(.025,audio.ctx.currentTime,.14)
  }
  // The audition channel is deliberately independent of the in-game mute bus.
  const dialog=document.createElement('dialog');dialog.id='audio-edit'
  dialog.innerHTML='<form method="dialog"><button aria-label="关闭">×</button></form><h2>录音带</h2><p>点名称试听。选取本地音频可替换，文件只保存在此浏览器。</p><div id="tracks"></div><p id="track-note" role="status"></p>'
  document.body.append(dialog)
  const note=dialog.querySelector('#track-note')!
  const demo=new Audio()
  let objectURL=''
  function stop(){demo.pause();if(objectURL)URL.revokeObjectURL(objectURL);objectURL=''}
  dialog.onclose=stop
  const editor=document.getElementById('tapes')!
  editor.onclick=async()=>{await restore;refresh();dialog.showModal()}
  const rows=dialog.querySelector('#tracks')!
  function refresh(){
    rows.replaceChildren()
    for(const id of keys){
      const row=document.createElement('div'),listen=document.createElement('button'),load=document.createElement('button'),undo=document.createElement('button')
      const input=document.createElement('input'),file=local.get(id)
      row.dataset.track=id;listen.textContent='▷  '+slots[id][0]
      load.textContent=file?.name||'替换';undo.textContent='还原';undo.disabled=!file
      load.title=file?.name||'选择本地音频';input.type='file';input.hidden=true;input.accept='audio/*'
      listen.onclick=async()=>{
        if(!demo.paused&&demo.dataset.track===id){stop();return}
        stop();demo.dataset.track=id
        demo.src=file?(objectURL=URL.createObjectURL(new Blob([file.bytes]))):url(id)
        demo.volume=.48;note.textContent='试听 · '+slots[id][0]
        try{await demo.play()}catch{note.textContent='此浏览器无法播放该文件。'}
      }
      async function change(val?:RecordFile){
        stop()
        const bytes=val?.bytes||builtIn(id)
        let clip:AudioBuffer
        try{clip=await new OfflineAudioContext(1,1,24000).decodeAudioData(bytes.slice(0))}
        catch{note.textContent='无法读取，请选用有效的 WAV 或 MP3 文件。';return}
        if(val)local.set(id,val);else local.delete(id)
        if(audio.ctx){cache.set(id,clip);if(id==='score')music()}
        refresh()
        try{
          const store=await db
          if(!store)throw Error()
          await new Promise<void>((ok,bad)=>{
            const tx=store.transaction('clips','readwrite'),clips=tx.objectStore('clips')
            tx.oncomplete=()=>ok();tx.onabort=()=>bad()
            if(val)clips.put(val,id);else clips.delete(id)
          })
          note.textContent=slots[id][0]+(val?' · 已替换':' · 已还原')
        }catch{note.textContent='存储受限，本次替换仅当前窗口有效。'}
      }
      load.onclick=()=>input.click();undo.onclick=()=>void change()
      input.onchange=async()=>{const f=input.files?.[0];if(f)await change({name:f.name,bytes:await f.arrayBuffer()})}
      row.append(listen,load,undo,input);rows.append(row)
    }
  }
  return {start,step,play,hush,reset,dialog,stats:()=>({loaded,plays:{...plays},custom:[...local.keys()]})}
}
