import './recording.css'
import {suites} from './plant'
import type { Foley } from './foley'
import type { Hunt } from './hunt'

const files=import.meta.glob<string>('../audio/*.{mp3,wav}',{eager:true,query:'?inline',import:'default'})
const voiceSlots={
  noticeJane:['Jane · 发现目标',.8],caughtJane:['Jane · 抓到',1],caughtQing:['青蒸 · 抓到',1],
  surprise:['老周 · 跳出',.9],caughtZhou:['老周 · 抓到',1],mergeVoice:['三姐妹 · 合体',1],
  battle1:['周静怡 · 登场',1],battle2:['周静怡 · 转阶段',1],battle3:['周静怡 · 归校',1],
  intro3:['Jane · 登场',.85],  attack3:['Jane · 挥击',.85],  search3:['Jane · 搜柜',.85],
  intro4:['青蒸 · 登场',.85],  attack4:['青蒸 · 挥击',.85],  search4:['青蒸 · 搜柜',.85],
  intro5:['老周 · 登场',.85],  attack5:['老周 · 挥击',.85],  search5:['老周 · 搜柜',.85],
  intro6:['老许 · 登场',.85],  attack6:['老许 · 挥击',.85],  search6:['老许 · 搜柜',.85],
  intro7:['老王 · 登场',.85],  attack7:['老王 · 挥击',.85],  search7:['老王 · 搜柜',.85],
  intro8:['老潘 · 登场',.85],  attack8:['老潘 · 挥击',.85],  search8:['老潘 · 搜柜',.85],
  smashXu:['老许 · 砸设备',.9],hushWang:['老王 · 隐身',.85],
  pain:['幸存者 · 受击',.85],breath:['幸存者 · 入柜',.72],chant:['幸存者 · 念经',.85]
} as const
const slots = {
  score:['环境配乐',.18],laugh:['Jane · 笑声',.92],hum:['老周 · 哼唱',.44],
  three:['青蒸 · 三',1],two:['青蒸 · 二',1],one:['青蒸 · 一',1],freeze:['青蒸 · 木头人',1],
  giggle:['青蒸探头',.7],lid:['老周开盒',.58],
  walk:['硬地 · 1',.38],hard2:['硬地 · 2',.38],hard3:['硬地 · 3',.38],
  wood1:['木板 · 1',.35],wood2:['木板 · 2',.35],wood3:['木板 · 3',.35],
  soft1:['软地 · 1',.34],soft2:['软地 · 2',.34],soft3:['软地 · 3',.34],boot:['Jane 长靴',.69],heel:['青蒸鞋跟',.52],drag:['老周拖步',.6],
  hinge:['进柜',.51],leave:['出柜',.5],door:['开门',.5],shut:['关门',.52],gate:['闸门开启',.48],
  paper:['展开清单',.29],fold:['收起清单',.39],light:['打开手电',.36],lightOff:['关闭手电',.36],
  sputter:['手电低电量杂音',.3],
  star:['拿星灯',.41],tree:['点亮圣诞树',.44],
  name:['拿姓名联',.53],address:['拿住址联',.54],
  press:['压印礼签',.44],lever:['拉下放行闸',.49],
  cut:['剪存根',.4],boat:['乘雪橇',.4],
  blade:['拔剑',.5],egg:['奶弹发射',.45],slam:['重击',.55],roar:['奶啸断魂',1],
  warning:['校准预警',.48],swingDoor:['打开房门',.55],latchDoor:['关上房门',.55],
  pursuit:['进入追击',.55],slash:['挥击',.46],impact:['击中',.57],wrap:['套麻袋',.65],tie:['扎口',.5],pray:['祈祷',.49],repair:['维修',.41],miss:['校准失败',.45],...voiceSlots
} as const
type Slot=keyof typeof slots
const keys=Object.keys(slots) as Slot[]
const recordings:Partial<Record<Slot,string>>={gate:'liftGate',cut:'punch',press:'stamp',lever:'switch',paper:'listOpen',name:'pickupA',address:'pickupB',tree:'success',star:'pickupB',walk:'hard1',light:'lightOn',door:'push',hinge:'unlatch',leave:'relatch',slash:'blade',impact:'slam',tie:'fold',repair:'lever',miss:'sputter'}
const url=(id:Slot)=>files['../audio/'+(recordings[id]??id)+(['score','hum'].includes(id)?'.mp3':'.wav')]
const builtIn=(id:Slot)=>{
  const src=url(id)
  if(!src)return
  const raw=atob(src.split(',')[1])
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
export function mixer(audio:Foley,night:boolean,multiplayer=false){
  const cache=new Map<Slot,AudioBuffer>()
  const local=new Map<Slot,RecordFile>()
  let bed:AudioBufferSourceNode|undefined,bus:GainNode|undefined,filter:BiquadFilterNode|undefined
  const enable=document.getElementById('enable-music')??document.createElement('button')
  let titleTrack:HTMLAudioElement|undefined
  let titleURL=''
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
    const raw=builtIn(id)
    if(raw)return ctx.decodeAudioData(raw)
  }
  function stopTitle(){
    const offset=titleTrack?.currentTime??0
    titleTrack?.pause()
    titleTrack=undefined
    if(titleURL)URL.revokeObjectURL(titleURL)
    titleURL=''
    return offset
  }
  // Start the title independently of the effects bank. Once Web Audio is
  // running, hand over at the same playhead so the mix can follow the hunt.
  function titleMusic(){
    if(audio.ctx?.state==='running'||audio.muted||bed)return
    const file=local.get('score')
    const track=titleTrack=new Audio(file?(titleURL=URL.createObjectURL(new Blob([file.bytes]))):url('score'))
    track.loop=true
    track.volume=.48*slots.score[1]
    track.playbackRate=night?.87:1
    track.preservesPitch=false
    void track.play().catch(()=>{
      if(track===titleTrack&&!audio.muted&&audio.ctx?.state!=='running')enable.hidden=false
    })
  }
  function music(){
    const ctx=audio.ctx
    const clip=cache.get('score')
    if(!ctx||ctx.state!=='running'||!clip||!bus||!filter)return
    const offset=stopTitle()
    bed?.stop()
    bed=ctx.createBufferSource()
    bed.buffer=clip;bed.loop=true;bed.playbackRate.value=night?.87:1
    bed.connect(filter);bed.start(0,offset%clip.duration)
    plays.score=(plays.score||0)+1
  }
  function audioState(){
    if(audio.ctx?.state!=='running')return
    enable.hidden=true
    if(!bed)music()
  }
  enable.onclick=()=>{audio.start();audioState()}
  function start(menu=false){
    const ctx=audio.ctx
    if(!ctx||!audio.master)return
    suspended=false
    audio.effects(!menu)
    if(bus){
      if(menu){
        bus.gain.setTargetAtTime(slots.score[1],ctx.currentTime,.45)
        filter?.frequency.setTargetAtTime(3100,ctx.currentTime,.36)
      }
      return
    }
    bus=ctx.createGain();bus.gain.value=slots.score[1]
    filter=ctx.createBiquadFilter();filter.frequency.value=3100
    filter.connect(bus).connect(audio.master)
    ctx.addEventListener('statechange',audioState)
    restore.then(async()=>{
      titleMusic()
      await Promise.all(keys.map(async id=>{
        const clip=await decode(id)
        if(clip)cache.set(id,clip)
        if(id==='score')audioState()
      }))
      loaded=true
    }).catch(e=>console.warn('无法加载音效',e))
  }
  const variants=[['walk','hard2','hard3'],['wood1','wood2','wood3'],['soft1','soft2','soft3']] as const
  const lastFoot=[-1,-1,-1]
  function footstep({x,z}:{x:number,z:number},level=1,rate=1,pan=0){
    const room=suites.findIndex(r=>x>=r.l&&x<=r.r&&z>=r.t&&z<=r.b)
    const surface=night||[0,8,9,12,16,20].includes(room)?1:room<0||[2,4,5,6,7,10,15,17].includes(room)?0:2
    const prev=lastFoot[surface]
    const pick=prev<0?Math.floor(Math.random()*3):(prev+1+Math.floor(Math.random()*2))%3
    lastFoot[surface]=pick
    play(variants[surface][pick],pan,level,rate*(.97+.06*Math.random()))
  }
  let echo:DelayNode|undefined
  function play(id:Slot,pan=0,level=1,rate=1){
    const c=audio.ctx,clip=cache.get(id)
    if(!c||!clip||!audio.bus||audio.muted)return
    plays[id]=(plays[id]||0)+1
    const s=c.createBufferSource(),p=c.createStereoPanner(),g=c.createGain()
    if(!echo){
      echo=c.createDelay()
      const tail=c.createGain(),low=c.createBiquadFilter()
      echo.delayTime.value=night?.166:.119;tail.gain.value=.275;low.frequency.value=1750
      echo.connect(low).connect(tail).connect(audio.bus)
    }
    s.buffer=clip
    s.playbackRate.value=rate
    p.pan.value=Math.max(-1,Math.min(1,pan))
    g.gain.value=level*slots[id][1]
    s.connect(g).connect(p).connect(audio.bus)
    g.connect(echo)
    s.addEventListener('ended',()=>{s.disconnect();g.disconnect();p.disconnect()},{once:true})
    s.start()
  }
  let pursuit:AudioBufferSourceNode|undefined
  let chaseGain:GainNode|undefined
  function chase(active:boolean){
    const c=audio.ctx,clip=cache.get('pursuit')
    if(!c||!clip||!audio.bus||active===!!pursuit)return
    if(!active){
      chaseGain!.gain.setTargetAtTime(0,c.currentTime,.1)
      pursuit!.stop(c.currentTime+.45)
      pursuit=chaseGain=undefined
      return
    }
    const s=pursuit=c.createBufferSource(),g=chaseGain=c.createGain()
    s.buffer=clip;s.loop=true;g.gain.value=0
    s.connect(g).connect(audio.bus)
    g.gain.setTargetAtTime(.35,c.currentTime,.09)
    s.addEventListener('ended',()=>{s.disconnect();g.disconnect()},{once:true})
    s.start();plays.pursuit=(plays.pursuit||0)+1
  }
  const prayers=new Map<number,{s:AudioBufferSourceNode,g:GainNode,p:StereoPannerNode}>()
  function prayer(id:number,level:number,pan:number){
    let loop=prayers.get(id)
    const c=audio.ctx,clip=cache.get('chant')
    if(!level||!clip||!c||!audio.bus||loop&&loop.s.buffer!==clip){
      if(loop){loop.s.stop();prayers.delete(id)}
      return
    }
    if(!loop){
      const s=c.createBufferSource(),g=c.createGain(),p=c.createStereoPanner()
      s.buffer=clip;s.loop=true;s.connect(p).connect(g).connect(audio.bus)
      s.addEventListener('ended',()=>{s.disconnect();p.disconnect();g.disconnect()},{once:true})
      s.start();prayers.set(id,loop={s,g,p})
    }
    loop.g.gain.setTargetAtTime(level*slots.chant[1],c.currentTime,.04)
    loop.p.pan.setTargetAtTime(Math.max(-1,Math.min(1,pan)),c.currentTime,.04)
  }
  function silencePrayer(){for(const id of prayers.keys())prayer(id,0,0)}
  function voice(hero:number,event:'intro'|'attack'|'search'){
    play((event+hero) as Slot)
  }
  let peek=false,opened=false
  function reset(){peek=opened=false;previous='';lastBeat=laughAfter=humAfter=0;oldFreeze=oldAsh=false}
  function step(clock:number,p:{x:number,z:number,hidden:boolean},yaw:number,h:Hunt){
    const [a,b,c]=h.girls
    const gap=(g:typeof a)=>Math.hypot(g.x-p.x,g.z-p.z)
    const side=(g:typeof a)=>.84*((g.x-p.x)*Math.cos(yaw)+(g.z-p.z)*Math.sin(yaw))/Math.max(1,gap(g))
    const close=gap(a),alert=a.action==='chase'||a.action==='warn'
    if(a.visible&&!h.beats&&!c.visible){
      if((a.action==='warn'&&previous!=='warn')||(clock>=laughAfter&&close<(alert?18:12))){
        if(a.action==='warn'&&previous!=='warn'&&cache.has('noticeJane'))play('noticeJane',side(a))
        else play('laugh',side(a),(p.hidden?.35:1)*(alert?.93:.58)*Math.max(.48,1-close/26),alert?1.06:.89)
        laughAfter=clock+(alert?3.1:8.9)
      }
    }
    if(h.reaching&&!peek&&!night)play('giggle',.31,.92,1.06)
    peek=h.reaching
    if(h.giftTime<0)opened=false
    if(night&&h.giftTime>=.64&&!opened){play('lid',side(c),.92);opened=true}
    if(night&&!oldAsh&&c.visible)play('drag',side(c))
    if(h.beats&&h.beats!==lastBeat){
      play('heel',side(b),.78)
      play((['three','two','one'] as const)[h.beats-1],side(b)*.7,1.08,.96)
    }
    if(h.freeze&&!oldFreeze)play('freeze',side(b)*.7,1.05,.89)
    if(oldFreeze&&!h.freeze)audio.hit(885,.53,.12,0,false,1280)
    if(c.visible&&!oldAsh)play('surprise',side(c))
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
  dialog.innerHTML='<form method="dialog"><button aria-label="关闭">×</button></form><h2>录音带</h2><p>点名称试听。选取本地音频可替换，文件只保存在此浏览器。</p><nav id="banks" aria-label="录音分类"></nav><div id="tracks"></div><p id="track-note" role="status"></p>'
  document.body.append(dialog)
  const note=dialog.querySelector('#track-note')!
  const demo=new Audio()
  // Keep the recording editor's audition separate from the looping score.
  const duck=(value:number)=>{
    if(bus&&audio.ctx)bus.gain.setTargetAtTime(value,audio.ctx.currentTime,.06)
  }
  demo.onplaying=()=>duck(0)
  demo.onpause=()=>duck(suspended?.025:slots.score[1])
  let objectURL=''
  function stop(){demo.pause();if(objectURL)URL.revokeObjectURL(objectURL);objectURL=''}
  dialog.onclose=stop
  const editor=document.getElementById('tapes')??document.createElement('button')
  const edit=async()=>{await restore;refresh();dialog.showModal()}
  editor.onclick=edit
  const rows=dialog.querySelector('#tracks')!
  const voices=keys.filter(k=>k in voiceSlots||['laugh','hum','three','two','one','freeze','giggle','roar'].includes(k))
  const groups=[
    'score lid walk hard2 hard3 wood1 wood2 wood3 soft1 soft2 soft3 boot heel drag hinge leave door shut gate paper fold light lightOff sputter star tree name address press lever cut boat'.split(' '),
    'score lid walk hard2 hard3 wood1 wood2 wood3 soft1 soft2 soft3 boot heel drag hinge leave swingDoor latchDoor gate paper star tree name address press cut boat warning pursuit slash impact wrap tie pray repair miss'.split(' '),
    ['score','blade','egg','slam'],voices
  ] as Slot[][]
  let tab=multiplayer?1:0
  const tabs=['单人模式','多人模式','终战','角色语音'].map((name,i)=>{
    const b=document.createElement('button')
    b.textContent=name
    b.onclick=()=>{stop();tab=i;refresh();dialog.scrollTop=0}
    dialog.querySelector('#banks')!.append(b)
    return b
  })
  function refresh(){
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===tab)))
    note.textContent=tab===3?'未录制的台词可直接上传 WAV 或 MP3。':'同名音效共用一份录音。'
    rows.replaceChildren()
    const sections:Partial<Record<Slot,string>>={score:'配乐与事件',laugh:'已有配音',noticeJane:'单人故事',mergeVoice:'终战',intro3:'多人追猎者',pain:'多人幸存者',warning:'校准与追击',walk:'脚步',hinge:'柜子和门',paper:'随身物品',star:'任务道具',blade:'终战',pursuit:'追击与协作'}
    for(const id of groups[tab]){
      if(sections[id]){
        const title=document.createElement('h3')
        title.textContent=sections[id]!
        rows.append(title)
      }
      const row=document.createElement('div'),listen=document.createElement('button'),load=document.createElement('button'),undo=document.createElement('button')
      const input=document.createElement('input'),file=local.get(id)
      row.dataset.track=id;const names:Partial<Record<Slot,string>>={boot:'新娘脚步',heel:'戏伶脚步',drag:'纸娘脚步',star:'拿绣花鞋',tree:'送入花轿',name:'拿红戏服',address:'拿白戏服',press:'纸人换装',cut:'烧婚书',boat:'登船',lid:'纸钱落地'}
      listen.disabled=!file&&!url(id)
      listen.textContent=(tab===1&&({paper:'治疗',star:'捡起道具',tree:'完成动作',lid:'礼盒'} as Partial<Record<Slot,string>>)[id])||(night&&tab===0&&names[id])||slots[id][0]
      load.textContent=file?.name||(url(id)?'替换':'上传');undo.textContent='还原';undo.disabled=!file
      load.title=file?.name||'选择本地音频';input.type='file';input.hidden=true;input.accept='audio/*'
      listen.onclick=async()=>{
        if(!demo.paused&&demo.dataset.track===id){stop();return}
        stop();demo.dataset.track=id
        demo.src=file?(objectURL=URL.createObjectURL(new Blob([file.bytes]))):url(id)
        demo.volume=.48;note.textContent='正在试听 '+listen.textContent
        try{await demo.play()}catch{note.textContent='此浏览器无法播放该文件。'}
      }
      async function change(val?:RecordFile){
        stop()
        const bytes=val?.bytes||builtIn(id)
        let clip:AudioBuffer|undefined
        try{if(bytes)clip=await new OfflineAudioContext(1,1,24000).decodeAudioData(bytes.slice(0))}
        catch{note.textContent='无法读取，请选用有效的 WAV 或 MP3 文件。';return}
        if(val)local.set(id,val);else local.delete(id)
        if(audio.ctx){if(clip)cache.set(id,clip);else cache.delete(id);if(id==='score')music()}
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
  return {start,chase,voice,prayer,silencePrayer,edit,footstep,step,play,hush,reset,dialog,stats:()=>({loaded,plays:{...plays},custom:[...local.keys()]})}
}
