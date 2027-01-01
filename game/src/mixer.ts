import './recording.css'
import {mixPanel} from './mix-panel'
import {chorus} from './chant'
import {isSong,musicSlots,soundtrack,type Song,type Theme} from './soundtrack'
import {balance,profiles,readMix,gainFor,channelGain,group,type Side} from './lan-sound'
import {suites} from './plant'
import type { Foley } from './foley'
import type { Hunt } from './hunt'

const files=import.meta.glob<string>(['../audio/*.{mp3,wav}','!../audio/freeze3.mp3','!../audio/egg.wav'],{eager:true,query:'?inline',import:'default'})
const voiceSlots={
  caughtJaneb:['Jane · 抓到 2',1],caughtJanec:['Jane · 抓到 3',1],caughtQingb:['青蒸 · 抓到 2',1],
  yourTurn:['青蒸 · 轮到你了',.84],myTurn:['青蒸 · 轮到我了',.84],myTurnb:['青蒸 · 轮到我了 2',.84],
  laugh2:['Jane · 笑声 2',.92],laugh3:['Jane · 笑声 3',.92],
  persuadeXu:['老许 · 说服',.9],persuadeWang:['老王 · 说服',.9],persuade:['老潘 · 说服',.9],
  regret:['周静怡 · 终究是做错了',.9],releaseFrogs:['周静怡 · 放小奶蛙回家',.9],schoolLunch:['周静怡 · 今天吃什么',.9],
  hit4b:['青蒸 · 命中 2',.85],hit5b:['老周 · 命中 2',.85],
  snicker:['青蒸 · 靠近偷笑',.75],zhouHum:['老周 · 礼盒哼歌',.5],
  mergeOther:['三姐妹 · 合体（叠声）',.76],lament:['周静怡 · 天要亡我大宋',.95],lastStand:['周静怡 · 战至最后一刻',.95],
  noticeJane:['Jane · 发现目标',.8],caughtJane:['Jane · 抓到',1],caughtQing:['青蒸 · 抓到',1],
  surprise:['老周 · 跳出',.9],caughtZhou:['老周 · 抓到',1],mergeVoice:['三姐妹 · 合体',1],
  battle1:['周静怡 · 登场',1],battle2:['周静怡 · 转阶段',1],battle3:['周静怡 · 归校',1],
  battleDash:['周静怡 · 冲刺',.86],battleSlash:['周静怡 · 挥刀',.86],battleSpin:['周静怡 · 旋舞',.86],
  groundBolt1:['周静怡 · 飞弹 1',.73],groundBolt2:['周静怡 · 飞弹 2',.73],
  groundBolt3:['周静怡 · 飞弹 3',.75],groundBolt4:['周静怡 · 飞弹 4',.78],groundArea:['周静怡 · 一阶段范围攻击',.77],
  skyBolt1:['周静怡 · 凌空飞弹 1',.69],skyBolt2:['周静怡 · 凌空飞弹 2',.7],skyBolt3:['周静怡 · 凌空飞弹 3',.76],
  skyRain1:['周静怡 · 剑雨 1',.78],skyRain2:['周静怡 · 剑雨 2',.78],skyLand:['周静怡 · 坠击落地',.76],
  intro3:['Jane · 登场',.85],  attack3:['Jane · 挥击',.85],  search3:['Jane · 搜柜',.85],
  intro4:['青蒸 · 登场',.85],  attack4:['青蒸 · 挥击',.85],  search4:['青蒸 · 搜柜',.85],
  intro5:['老周 · 登场',.85],  attack5:['老周 · 挥击',.85],  search5:['老周 · 搜柜',.85],
  intro6:['老许 · 登场',.85],  attack6:['老许 · 挥击',.85],  search6:['老许 · 搜柜',.85],
  intro7:['老王 · 登场',.85],  attack7:['老王 · 挥击',.85],  search7:['老王 · 搜柜',.85],
  intro8:['老潘 · 登场',.85],  attack8:['老潘 · 挥击',.85],  search8:['老潘 · 搜柜',.85],
  breach3:['Jane · 破门',.85],idle3a:['Jane · 闲聊 1',.64],idle3b:['Jane · 闲聊 2',.64],idle3c:['Jane · 闲聊 3',.64],
  breach4:['青蒸 · 破门',.85],idle4a:['青蒸 · 闲聊 1',.64],idle4b:['青蒸 · 闲聊 2',.64],idle4c:['青蒸 · 闲聊 3',.64],
  breach5:['老周 · 破门',.85],idle5a:['老周 · 闲聊 1',.64],idle5b:['老周 · 闲聊 2',.64],idle5c:['老周 · 闲聊 3',.64],
  breach6:['老许 · 破门',.85],idle6a:['老许 · 闲聊 1',.64],idle6b:['老许 · 闲聊 2',.64],idle6c:['老许 · 闲聊 3',.64],
  breach7:['老王 · 破门',.85],idle7a:['老王 · 闲聊 1',.64],idle7b:['老王 · 闲聊 2',.64],idle7c:['老王 · 闲聊 3',.64],
  breach8:['老潘 · 破门',.85],idle8a:['老潘 · 闲聊 1',.64],idle8b:['老潘 · 闲聊 2',.64],idle8c:['老潘 · 闲聊 3',.64],
  execute3:['Jane · 处决',.85],execute4:['青蒸 · 处决',.85],execute5:['老周 · 处决',.85],
  execute6:['老许 · 处决',.85],execute7:['老王 · 处决',.85],execute8:['老潘 · 处决',.85],
  stunShared:['三姐妹 · 被蛋砸',.85],stun6:['老许 · 被蛋砸',.85],stun8:['老潘 · 被蛋砸',.85],
  stun7:['老王 · 被蛋砸 1',.85],stun7b:['老王 · 被蛋砸 2',.85],stun7c:['老王 · 被蛋砸 3',.85],stun7d:['老王 · 被蛋砸 4',.85],
  hit6:['老许 · 命中 1',.85],hit6b:['老许 · 命中 2',.85],hit6c:['老许 · 命中 3',.85],
  breach6b:['老许 · 破门 2',.85],device6:['老许 · 砸设备 1',.9],device6b:['老许 · 砸设备 2',.9],
  attack8c:['老潘 · 挥击 3',.85],breach8c:['老潘 · 破门 3（砸板）',.85],
  attackShared:['三姐妹 · 通用挥击',.85],hitShared:['三姐妹 · 通用命中',.85],
  hit3:['Jane · 命中',.85],frenzy3:['Jane · 狂暴命中',.85],hit4:['青蒸 · 命中',.85],hit5:['老周 · 命中',.85],jump5:['老周 · 跳盒',.85],
  close6:['老许 · 关柜',.85],smashXub:['老许 · 砸板 2（备用）',.9],
  attack7b:['老王 · 挥击 2',.85],attack7c:['老王 · 挥击 3',.85],attack7d:['老王 · 挥击 4',.85],
  attack7e:['老王 · 挥击 5',.85],attack7f:['老王 · 挥击 6',.85],
  hit7:['老王 · 命中',.85],hit7b:['老王 · 命中 2',.85],breach7b:['老王 · 破门 2',.85],breach7c:['老王 · 破门 3',.85],
  reveal7:['老王 · 解除隐身',.85],reveal7b:['老王 · 解除隐身 2',.85],
  attack8b:['老潘 · 六脉神剑',.85],hit8:['老潘 · 命中',.85],hit8b:['老潘 · 命中 2',.85],hit8c:['老潘 · 命中 3',.85],
  breach8b:['老潘 · 破门 2',.85],packed8:['老潘 · 扎袋',.85],packed8b:['老潘 · 扎袋 2',.85],
  attack6b:['老许 · 挥击 2',.85],frogCry:['奶蛙 · 蛙啸',.83],
  pain0:['奶格玛 · 受击',.82],down0:['奶格玛 · 倒地',.9],
  pain1:['牛来 · 受击',.82],down1:['牛来 · 倒地',.84],
  pain2:['奶蛙 · 受击',.82],down2:['奶蛙 · 倒地',.84],
  smashXu:['老许 · 砸板 1（备用）',.9],hushWang:['老王 · 隐身',.85],
  pain:['幸存者 · 通用受击',.85],breath:['幸存者 · 柜内呼吸',.72],chant:['幸存者 · 念经',.85]
} as const
const countNames=['three','two','one','freeze'] as const
type CountSlot=`${typeof countNames[number]}${0|1|2|3}`
const counts=Object.fromEntries(['慢速','中速','快速','极快速'].flatMap((label,i)=>
  (i===3?countNames.slice(0,3):countNames).map((key,j)=>
    [key+i,['青蒸 · '+label+' · '+(i===3&&j===2?'一木头人（连读）':['三','二','一','木头人'][j]),.9]]))) as Record<CountSlot,[string,number]>
const slots = {
  ...musicSlots,
  ...counts,
  score:['环境配乐',.18],laugh:['Jane · 笑声',.92],hum:['老周 · 哼唱',.44],
  three:['青蒸 · 三',1],two:['青蒸 · 二',1],one:['青蒸 · 一',1],freeze:['青蒸 · 木头人',1],
  giftBell:['老周 · 礼盒预警铃',.78],rattle:['老周 · 箱子抖动',.42],
  bandage:['包扎伤口',.54],decorate:['装饰圣诞树',.43],
  giggle:['青蒸探头',.7],lid:['老周开盒',.58],
  walk:['硬地 · 1',.38],hard2:['硬地 · 2',.38],hard3:['硬地 · 3',.38],
  wood1:['木板 · 1',.35],wood2:['木板 · 2',.35],wood3:['木板 · 3',.35],
  soft1:['软地 · 1',.34],soft2:['软地 · 2',.34],soft3:['软地 · 3',.34],boot:['长靴 · 1',.59],boots2:['长靴 · 2',.59],boots3:['长靴 · 3',.59],
  heel:['高跟鞋 · 1',.49],heels2:['高跟鞋 · 2',.49],heels3:['高跟鞋 · 3',.49],drag:['老周拖步',.6],
  hinge:['进柜',.51],leave:['出柜',.5],door:['开门',.5],shut:['关门',.52],gate:['闸门开启',.48],
  paper:['展开清单',.29],fold:['收起清单',.39],light:['打开手电',.36],lightOff:['关闭手电',.36],
  sputter:['手电低电量杂音',.3],
  star:['拿星灯',.41],tree:['点亮圣诞树',.44],
  name:['拿姓名联',.53],address:['拿住址联',.54],
  press:['压印礼签',.44],lever:['拉下放行闸',.49],
  cut:['剪存根',.4],boat:['乘雪橇',.4],
  blade:['拔剑',.5],egg:['奶弹发射',.45],slam:['重击',.55],roar:['奶啸断魂',1],
  eggHit1:['奶弹命中 · 1',.33],eggHit2:['奶弹命中 · 2',.55],
  dodge1:['玩家闪避 · 1',.55],dodge2:['玩家闪避 · 2',.64],
  warning:['校准预警',.48],swingDoor:['打开房门',.55],latchDoor:['关上房门',.55],
  sip:['喝能量饮料',.54],pileFall:['推倒杂物箱',.64],
  hatchKey:['备用通道 · 开锁中',.51],hatchOpen:['备用通道 · 锁扣弹开',.64],
  giftPut:['老周 · 放下礼盒',.64],giftLift:['老周 · 拿起礼盒',.6],
  penanceStart:['虔诚耗尽 · 开始赎罪',.41],
  calibrate:['校准命中',.55],checkDone:['校准通过',.46],perfectCheck:['完美校准',.43],
  longSword:['长剑 · 收招',.42],blunt:['钝器 · 挥动',.5],longBlunt:['钝器 · 旋转',.45],thud:['钝器 · 命中',.58],
  whip1:['长鞭 · 挥动',.55],whip2:['长鞭 · 回甩',.48],crack:['长鞭 · 命中',.57],
  pursuit:['进入追击',.55],slash:['长剑 · 挥动',.46],impact:['锐器 · 命中',.57],wrap:['套麻袋',.65],tie:['扎口',.5],pray:['祈祷',.49],repair:['维修',.41],miss:['校准失败',.45],...voiceSlots
} as const
type Slot=keyof typeof slots
const keys=Object.keys(slots) as Slot[]
const recordings:Partial<Record<Slot,string>>={
  laugh:'hit5',laugh3:'idle3a',hit4b:'caughtQingb',hit5b:'caughtZhou',
  battleDash:'attack5',battleSlash:'attackShared',battleSpin:'attack4',
  hit3:'caughtJaneb',frenzy3:'caughtJanec',search3:'noticeJane',hit4:'snicker',idle4b:'myTurnb',jump5:'surprise',
  gate:'liftGate',cut:'punch',press:'stamp',lever:'switch',paper:'listOpen',name:'pickupA',address:'pickupB',tree:'success',star:'pickupB',walk:'hard1',light:'lightOn',door:'push',hinge:'unlatch',leave:'relatch',boot:'boots1',heel:'heels1',fold:'listOpen',repair:'adjust',miss:'errorClick',checkDone:'pickupB',perfectCheck:'success'}
const clipURL=(id:Slot)=>{
  const base='../audio/'+(recordings[id]??id)
  return files[base+'.mp3']||files[base+'.wav']
}
const builtIn=(id:Slot)=>{
  const src=clipURL(id)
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
export function mixer(audio:Foley,night:boolean,multiplayer=false,songs?:Record<Song,string>){
  const url=(id:Slot)=>isSong(id)?songs?.[id]??'':clipURL(id)
  let musicPlayer:ReturnType<typeof soundtrack>|undefined
  let pursuitUntil=0
  function theme(id:Theme,level=1){
    musicPlayer?.select(id,level)
  }
  const cache=new Map<Slot,AudioBuffer>()
  const trims=new Map<Slot,number>()
  const mixes=profiles(),pendingMix=profiles()
  let listener:Side='ghost'
  function listenAs(ghost:boolean){
    const side=ghost?'ghost':'survivor'
    if(listener===side)return
    listener=side
    updateRoom()
  }
  function updateRoom(){
    if(roomGain&&audio.ctx)roomGain.gain.setTargetAtTime(.275*gainFor(mixes[listener].room),audio.ctx.currentTime,.05)
  }
  function install(id:Slot,clip?:AudioBuffer){
    if(!clip){cache.delete(id);trims.delete(id);return}
    cache.set(id,clip)
    const category=multiplayer&&group(id)
    if(category)trims.set(id,balance(clip,category))
  }
  function volume(id:Slot){
    const category=multiplayer&&group(id)
    return category?(trims.get(id)??slots[id][1])*channelGain(mixes,listener,category):slots[id][1]
  }
  const local=new Map<Slot,RecordFile>()
  let bed:AudioBufferSourceNode|undefined,bus:GainNode|undefined,filter:BiquadFilterNode|undefined
  const enable=document.getElementById('enable-music')??document.createElement('button')
  let titleTrack:HTMLAudioElement|undefined
  let titleURL=''
  let previous='',laughIndex=0,laughAfter=0,humAfter=0,suspended=false
  let lastBeat=0,oldFreeze=false,oldAsh=false,loaded=false
  const plays:Partial<Record<Slot,number>>={}
  const db=storage().catch(()=>null)
  const restore=db.then(async store=>{
    if(!store)return
    await new Promise<void>(ok=>{
      const r=store.transaction('clips').objectStore('clips').get('multiplayerMix')
      r.onsuccess=()=>{
        Object.assign(mixes,readMix(r.result))
        updateRoom()
        ok()
      }
      r.onerror=()=>ok()
    })
    await Promise.all(keys.map(id=>new Promise<void>(ok=>{
      const r=store.transaction('clips').objectStore('clips').get(id)
      r.onsuccess=()=>{if(r.result)local.set(id,r.result);ok()}
      r.onerror=()=>ok()
    })))
  })
  async function decode(id:Slot){
    const ctx=audio.ctx!
    const saved=local.get(id)
    if(saved)try{return await ctx.decodeAudioData(saved.bytes.slice(0))}catch{console.warn('无法解码本机替换，将使用内置录音',id)}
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
    const resuming=suspended
    suspended=false
    audio.effects(!menu)
    if(bus){
      if(menu||resuming){
        silencePrayer()
        bus.gain.setTargetAtTime(slots.score[1],ctx.currentTime,.45)
        filter?.frequency.setTargetAtTime(3100,ctx.currentTime,.36)
      }
      return
    }
    bus=ctx.createGain();bus.gain.value=slots.score[1]
    filter=ctx.createBiquadFilter();filter.frequency.value=3100
    const ambient=ctx.createGain()
    filter.connect(ambient).connect(bus).connect(audio.master)
    if(songs&&!night&&!multiplayer){
      musicPlayer=soundtrack(ctx,bus,ambient,id=>{
        const file=local.get(id)
        return file?new Blob([file.bytes]):songs[id]
      },id=>{plays[id]=(plays[id]||0)+1})
    }
    ctx.addEventListener('statechange',audioState)
    restore.then(async()=>{
      titleMusic()
      // Aliased voice slots share decoded audio but retain separate user overrides.
      const decoding=new Map<string,ReturnType<typeof decode>>()
      await Promise.all(keys.map(async id=>{
        if(isSong(id)||id==='chant'&&!multiplayer)return
        // The tape can still audition every original URL or custom Blob. Keep
        // story-only dialogue and finale effects out of the match PCM cache.
        if(multiplayer&&!lanTracks.has(id))return
        const file=local.get(id),source=recordings[id]??id
        let pending=file?undefined:decoding.get(source)
        if(!pending){
          pending=decode(id)
          if(!file)decoding.set(source,pending)
        }
        const clip=await pending
        if(file!==local.get(id))return
        if(clip)install(id,clip)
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
  let echo:DelayNode|undefined,roomGain:GainNode|undefined
  let idleLine:{id:Slot,s:AudioBufferSourceNode,g:GainNode,p:StereoPannerNode}|undefined
  let afterLine:(()=>void)|undefined
  let release:Slot|undefined
  function stopIdle(){
    afterLine=undefined
    release=undefined
    if(!idleLine)return
    const {s,g}=idleLine,t=s.context.currentTime
    g.gain.setTargetAtTime(0,t,.032)
    s.stop(t+.16);idleLine=undefined
  }
  function trackIdle(pan:number,level:number){
    if(!idleLine||idleLine.id==='hushWang'||/^hit4b?$/.test(idleLine.id))return
    const {p,g}=idleLine,t=p.context.currentTime
    p.pan.setTargetAtTime(Math.max(-1,Math.min(1,pan)),t,.065)
    g.gain.setTargetAtTime(level*volume(idleLine.id),t,.065)
  }
  const activeCues=new Map<AudioBufferSourceNode,number>()
  function stopSister(index:number){
    for(const [source,owner] of activeCues)if(owner===index)source.stop()
    if(index===0){previous='';laughAfter=0}
    if(index===1){lastBeat=0;near=peek=tailing=oldFreeze=false}
    if(index===2){humAfter=0;opened=oldAsh=false}
  }
  let workSource:AudioBufferSourceNode|undefined
  function workSound(id?:'decorate'|'bandage'|'wrap'){
    workSource?.stop()
    workSource=id?play(id,0,1,1,id!=='bandage'):undefined
  }
  function play(id:Slot,pan=0,level=1,rate=1,loop=false){
    const c=audio.ctx,clip=cache.get(id)
    if(!c||!clip||!audio.bus||audio.muted)return
    plays[id]=(plays[id]||0)+1
    const s=c.createBufferSource(),p=c.createStereoPanner(),g=c.createGain()
    if(!echo){
      echo=c.createDelay()
      const tail=roomGain=c.createGain(),low=c.createBiquadFilter()
      echo.delayTime.value=night?.166:.119;tail.gain.value=.275*gainFor(mixes[listener].room);low.frequency.value=1750
      echo.connect(low).connect(tail).connect(audio.bus)
    }
    s.buffer=clip
    s.loop=loop
    s.playbackRate.value=rate
    p.pan.value=Math.max(-1,Math.min(1,pan))
    g.gain.value=level*volume(id)
    s.connect(g).connect(p).connect(audio.bus)
    g.connect(echo)
    if(multiplayer&&group(id)==='voice'){
      // One speaking hunter. New actions fade out the previous voice only.
      stopIdle()
      idleLine={id,s,g,p}
    }
    if(!multiplayer){
      if(/^(noticeJane|caughtJane|laugh|heel)/.test(id))activeCues.set(s,0)
      if(/^(giggle|snicker|caughtQing|yourTurn|myTurn|three|two|one|freeze|boot)/.test(id))activeCues.set(s,1)
      if(/^(giftBell|rattle|zhouHum|hum|surprise|caughtZhou)/.test(id))activeCues.set(s,2)
    }
    s.addEventListener('ended',()=>{activeCues.delete(s);s.disconnect();g.disconnect();p.disconnect()
      if(idleLine?.s!==s)return
      idleLine=undefined
      const next=afterLine
      afterLine=undefined
      next?.()},{once:true})
    s.start()
    return s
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
  const prayers=new Map<number,ReturnType<typeof chorus>>()
  let breathing:AudioBufferSourceNode|undefined
  function prayer(id:number,level:number,pan:number){
    const c=audio.ctx
    if(id===-1){
      const clip=cache.get('breath')
      if(!level||!c||!audio.bus||!clip){
        breathing?.stop();breathing=undefined
      }else if(!breathing){
        const s=breathing=c.createBufferSource(),g=c.createGain()
        s.buffer=clip;s.loop=true
        if(!local.has('breath')&&clip.duration>8)s.loopStart=8
        g.gain.value=level*slots.breath[1]
        s.connect(g).connect(audio.bus)
        s.onended=()=>{s.disconnect();g.disconnect()}
        s.start()
      }
      return
    }
    let choir=prayers.get(id)
    const clip=cache.get('chant')
    if(!level||!clip||!c||!audio.bus){
      if(choir){choir.stop();prayers.delete(id)}
      return
    }
    if(!choir){
      choir=chorus(c,audio.bus,clip,!local.has('chant'))
      prayers.set(id,choir)
    }
    choir.update(level*slots.chant[1]*gainFor(mixes[listener].chant),pan)
  }
  function silencePrayer(){
    prayer(-1,0,0)
    for(const choir of prayers.values())choir.stop()
    prayers.clear()
  }
  const lastVariant=new Map<string,Slot>()
  type Cue='execute'|'stun'|'device'|'windup'|'release'|'intro'|'attack'|'search'|'breach'|'idle'|'pain'|'down'|'hit'|'frenzy'|'packed'|'jump'|'reveal'|'close'|'smash'
  function choose(key:string,options:Slot[],take=0){
    const available=options.filter(id=>cache.has(id))
    if(!available.length)return
    const pool=available.length>1?available.filter(id=>id!==lastVariant.get(key)):available
    const preferred=available[(take-1)%available.length]
    const id=take&&preferred!==lastVariant.get(key)?preferred:pool[Math.floor(Math.random()*pool.length)]
    lastVariant.set(key,id)
    return id
  }
  function variation(key:string,options:Slot[],pan=0,level=1,take=0){
    if(!level)return
    const id=choose(key,options,take)
    if(id)play(id,pan,level)
  }
  function voice(hero:number,event:Cue,pan=0,level=1,take=0){
    if(event==='release'){
      const id=release
      release=undefined
      if(id&&level)play(id,pan,level)
      return
    }
    if(!level&&event!=='windup')return
    if(event==='windup'){
      const key='attack'+hero
      const options=['','b','c','d','e','f'].map(s=>key+s) as Slot[]
      if(hero<=5)options.push('attackShared')
      const id=choose(key,options)
      if(id==='attack4'||id==='attack8b'){if(level)play(id,pan,level)}
      else release=id
      return
    }
    if(idleLine){
      const talking=idleLine.id
      if((event==='hit'||event==='frenzy')&&talking.startsWith('attack')||
        event==='attack'&&(talking==='search7'||talking==='search5')){
        afterLine=()=>voice(hero,event,pan,level,take)
        return
      }
    }
    const key=event==='smash'?'smashXu':event+hero
    if(hero>=3){
      if(event==='idle'&&idleLine)return
      stopIdle()
    }
    const options=(event==='idle'?['a','b','c']:['','b','c','d','e','f']).map(s=>key+s) as Slot[]
    if(hero>=3&&hero<=5&&(event==='attack'||event==='hit'&&!cache.has(key as Slot)))options.push(event==='attack'?'attackShared':'hitShared')
    if(event==='stun'&&hero>=3&&hero<=5)options.push('stunShared')
    if(event==='pain'&&!cache.has(key as Slot))options.push('pain')
    variation(key,options,pan,level,take)
  }
  function caught(who:'Jane'|'Qing'|'Zhou'){
    const key='caught'+who
    variation(key,[key,key+'b',key+'c'] as Slot[])
  }
  let previousStep=-1
  function ghostStep(hero:number,pan:number,level:number,rate=1){
    previousStep=(previousStep+1+Math.floor(Math.random()*2))%3
    const bank=hero===3||hero===8?['heel','heels2','heels3']:['boot','boots2','boots3']
    play(bank[previousStep] as Slot,pan,level,rate*(.97+.06*Math.random()))
  }
  let near=false,tailing=false,peek=false,opened=false
  function reset(){
    musicPlayer?.reset();pursuitUntil=0
    for(const source of activeCues.keys())source.stop()
    silencePrayer();near=tailing=peek=opened=false;previous='';lastBeat=laughAfter=humAfter=0;oldFreeze=oldAsh=false
  }
  const humming=()=>local.has('hum')?'hum':'zhouHum'
  const humDuration=()=>cache.get(humming())?.duration||10.71
  function step(clock:number,p:{x:number,z:number,hidden:boolean},yaw:number,h:Hunt){
    prayer(-1,p.hidden?.64:0,0)
    const [a,b,c]=h.girls
    const gap=(g:typeof a)=>Math.hypot(g.x-p.x,g.z-p.z)
    const side=(g:typeof a)=>.84*((g.x-p.x)*Math.cos(yaw)+(g.z-p.z)*Math.sin(yaw))/Math.max(1,gap(g))
    const close=gap(a),alert=a.action==='chase'||a.action==='warn'
    if(a.visible&&!h.beats&&!c.visible){
      if((a.action==='warn'&&previous!=='warn')||(clock>=laughAfter&&close<(alert?18:12))){
        if(a.action==='warn'&&previous!=='warn'&&cache.has('noticeJane'))play('noticeJane',side(a))
        else play((['laugh','laugh2','laugh3'] as const)[laughIndex++%3],side(a),(p.hidden?.35:1)*(alert?.93:.58)*Math.max(.48,1-close/26),alert?1.06:.89)
        laughAfter=clock+(alert?3.1:8.9)
      }
    }
    if(h.tailing!==tailing&&!night&&b.visible){
      if(h.tailing)play('yourTurn',side(b))
      else variation('turn',['myTurn','myTurnb'],side(b))
    }
    tailing=h.tailing
    const nearby=tailing&&b.visible&&!p.hidden&&gap(b)<=5
    if(nearby&&!near)play('snicker',side(b))
    near=nearby
    if(h.reaching&&!peek&&!night&&!h.beats&&!h.freeze)play('giggle',.31,.92,1.06)
    peek=h.reaching
    if(h.giftTime<0)opened=false
    if(night&&h.giftTime>=.64&&!opened){play('lid',side(c),.92);opened=true}
    if(night&&!oldAsh&&c.visible)play('drag',side(c))
    function countCue(i:number){
      if(!night&&h.countVoice===3&&i>=2&&cache.has('one3')){
        // The freeze marker changes the HUD and movement check, never the audio source.
        if(i===2)play('one3',side(b)*.7)
        return
      }
      const base=countNames[i],key=(base+h.countVoice) as CountSlot
      const id=night||local.has(base)||!cache.has(key)?base:key
      const duration=cache.get(id)?.duration||0
      const spacing=h.countVoice===3?[.45,.29,.192][i]:.8/h.countTempo
      play(id,side(b)*.7,1,night||i===3?1:Math.max(1,duration/spacing))
    }
    if(h.beats&&h.beats!==lastBeat){
      ghostStep(4,side(b),.78)
      countCue(h.beats-1)
    }
    if(h.freeze&&!oldFreeze)countCue(3)
    if(oldFreeze&&!h.freeze)audio.hit(885,.53,.12,0,false,1280)
    if(!night&&c.visible&&!oldAsh){
      if(h.giftBell){play('giftBell',side(c));play('rattle',side(c))}
      else play(humming(),side(c))
    }
    if(c.visible&&(night?!oldAsh:!h.giftWait&&!opened)){
      if(!night)opened=true
      play('surprise',side(c))
      humAfter=clock+(cache.get('surprise')?.duration??0)
    }
    if(night&&c.visible&&clock>humAfter){
      const id='hum'
      play(id,side(c),.88+.25*Math.max(0,1-gap(c)/17),.91)
      humAfter=clock+Math.max(6.1,(cache.get(id)?.duration??0)+1)
    }
    oldAsh=c.visible;oldFreeze=h.freeze;lastBeat=h.beats;previous=a.action
    if(bus&&filter&&audio.ctx&&!suspended){
      const t=audio.ctx.currentTime
      if(a.visible&&a.action==='chase'&&!p.hidden)pursuitUntil=clock+1.8
      const chasing=!!musicPlayer&&!p.hidden&&clock<pursuitUntil
      theme(chasing?'chaseScore':'score')
      bus.gain.setTargetAtTime(slots.score[1]*(h.beats||c.visible?.34:chasing?1:alert?.62:p.hidden?.43:1),t,.27)
      filter.frequency.setTargetAtTime(p.hidden?330:alert?980:2850,t,.22)
    }
  }
  function hush(){
    silencePrayer();suspended=true
    if(bus&&audio.ctx)bus.gain.setTargetAtTime(musicPlayer?.theme==='schoolScore' ? .12 : .025,audio.ctx.currentTime,.36)
  }
  // The audition channel is deliberately independent of the in-game mute bus.
  const dialog=document.createElement('dialog');dialog.id='audio-edit'
  dialog.innerHTML='<form method="dialog"><button aria-label="关闭">×</button></form><h2>录音带</h2><p>点名称试听，替换后请统一应用。应用到本机，或导出包含替换录音和双侧混音的配置。</p><nav id="banks" aria-label="录音分类"></nav><div id="tracks"></div><footer><p id="track-note" role="status"></p><button id="import-bank">导入配置</button><button id="export-bank">导出录音带</button><button id="restore-bank">恢复原始设置</button><button id="apply-bank">应用并设为默认</button></footer>'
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
  function stop(){panel?.stop();demo.pause();if(objectURL)URL.revokeObjectURL(objectURL);objectURL=''}
  dialog.onclose=()=>{stop();draft.clear();rows.replaceChildren()}
  const editor=document.getElementById('tapes')??document.createElement('button')
  let draft=new Map<Slot,RecordFile>(),busy=false,revision=0
  let studio=false
  const intro=dialog.querySelector('p')!,description=intro.textContent
  dialog.addEventListener('keydown',e=>{
    if(e.shiftKey&&e.code==='F3'&&!e.repeat&&!busy){
      e.preventDefault();e.stopPropagation();stop();studio=true;refresh();dialog.scrollTop=0
    }
  })
  const edit=async()=>{
    await restore
    if(dialog.open||busy)return
    if(!audio.ctx){audio.start();start()}
    studio=false;tab=multiplayer?1:0
    draft=new Map(local);Object.assign(pendingMix,readMix(mixes));revision++;refresh();dialog.showModal()
  }
  const apply=dialog.querySelector<HTMLButtonElement>('#apply-bank')!
  const defaults=dialog.querySelector<HTMLButtonElement>('#restore-bank')!
  const saveBank=dialog.querySelector<HTMLButtonElement>('#export-bank')!
  const loadBank=dialog.querySelector<HTMLButtonElement>('#import-bank')!
  saveBank.onclick=()=>{
    const clips=Array.from(draft,([id,{name,bytes}])=>{
      const data=new Uint8Array(bytes)
      let raw=''
      for(let i=0;i<data.length;i+=16384)raw+=String.fromCharCode(...data.subarray(i,i+16384))
      return {id,name,data:btoa(raw)}
    })
    const a=document.createElement('a')
    a.download='HappySanta-audio.json'
    a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'HappySanta.audio.1',clips,offsetDB:pendingMix})],{type:'application/json'}))
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
    note.textContent='已导出当前草稿，含 '+clips.length+' 条替换录音和两侧混音。'
  }
  loadBank.onclick=()=>{
    const input=document.createElement('input')
    input.type='file';input.accept='.json,application/json'
    input.onchange=async()=>{
      const file=input.files?.[0]
      if(!file||busy)return
      stop();lock(true)
      try{
        const data=JSON.parse(await file.text())
        if(!data?.offsetDB||typeof data.offsetDB!=='object')throw Error()
        if(data.format==='HappySanta.audio.1'){
          const next=new Map<Slot,RecordFile>()
          const decoder=new OfflineAudioContext(1,1,24000)
          for(const {id,name,data:raw} of data.clips){
            if(!keys.includes(id)||typeof name!=='string'||typeof raw!=='string'||next.has(id))throw Error()
            const bytes=Uint8Array.from(atob(raw),c=>c.charCodeAt(0)).buffer
            await decoder.decodeAudioData(bytes.slice(0))
            next.set(id,{name,bytes})
          }
          draft=next
        }else if(data.version!==1&&data.version!==2)throw Error()
        Object.assign(pendingMix,readMix(data.offsetDB))
        refresh();note.textContent='已导入草稿，应用后生效。'
      }catch{note.textContent='配置或录音无效，已保留原草稿。'}
      finally{lock(false)}
    }
    input.click()
  }
  function lock(held:boolean){
    saveBank.disabled=loadBank.disabled=held
    busy=held;apply.disabled=defaults.disabled=held
    rows.toggleAttribute('inert',held)
  }
  dialog.oncancel=e=>{if(busy)e.preventDefault()}
  dialog.querySelector('form')!.onsubmit=e=>{if(busy)e.preventDefault()}
  async function commit(original=false){
    if(busy||original&&!confirm('恢复全部分类的原始录音？这会清除本机已应用的替换和本次修改。'))return
    stop();lock(true);note.textContent='正在保存…'
    const next=original?new Map<Slot,RecordFile>():draft
    const changed=keys.filter(id=>local.get(id)!==next.get(id))
    try{
      const store=await db
      if(!store)throw Error()
      const decoded=new Map<Slot,AudioBuffer>()
      if(audio.ctx)for(const id of changed){
        if(isSong(id))continue
        const bytes=next.get(id)?.bytes.slice(0)??builtIn(id)
        if(bytes)decoded.set(id,await audio.ctx.decodeAudioData(bytes))
      }
      await new Promise<void>((ok,bad)=>{
        const tx=store.transaction('clips','readwrite'),clips=tx.objectStore('clips')
        tx.oncomplete=()=>ok();tx.onabort=()=>bad()
        if(!original)clips.put({...pendingMix},'multiplayerMix')
        if(original)clips.clear()
        else for(const id of changed){
          const f=next.get(id)
          if(f)clips.put(f,id);else clips.delete(id)
        }
      })
      Object.assign(mixes,original?profiles():readMix(pendingMix))
      Object.assign(pendingMix,readMix(mixes))
      updateRoom()
      if(changed.includes('pursuit'))chase(false)
      if(changed.includes('chant')||changed.includes('breath'))silencePrayer()
      for(const id of changed){
        const file=next.get(id),clip=decoded.get(id)
        if(file)local.set(id,file);else local.delete(id)
        if(isSong(id)){musicPlayer?.refresh(id);continue}
        install(id,clip)
      }
      if(changed.includes('score')){stopTitle();music()}
      draft=new Map(local);refresh()
      note.textContent=original?'已恢复原始设置':'已应用为本机默认音频'
    }catch{note.textContent='未保存，请检查浏览器存储权限和剩余空间。'}
    finally{lock(false)}
  }
  apply.onclick=()=>void commit()
  defaults.onclick=()=>void commit(true)
  editor.onclick=edit
  const rows=dialog.querySelector('#tracks')!
  const panel=mixPanel(pendingMix,()=>audio.ctx,
    id=>{
      const clip=cache.get(id),channel=group(id)!
      if(clip&&!trims.has(id))trims.set(id,balance(clip,channel))
      return {clip,channel,trim:trims.get(id)??slots[id][1]}
    },
    ()=>({clip:cache.get('chant'),original:!local.has('chant')}),stop,note,duck)
  const voices=keys.filter(k=>k in voiceSlots||k in counts||['laugh','hum','three','two','one','freeze','giggle','roar'].includes(k))
  const groups=[
    'score chaseScore giftBell rattle lid walk hard2 hard3 wood1 wood2 wood3 soft1 soft2 soft3 boot boots2 boots3 heel heels2 heels3 drag hinge leave door shut gate paper fold sip light lightOff sputter star tree name address press lever cut boat'.split(' '),
    'score lid walk hard2 hard3 wood1 wood2 wood3 soft1 soft2 soft3 boot boots2 boots3 heel heels2 heels3 drag hinge leave swingDoor latchDoor pileFall hatchKey hatchOpen giftPut giftLift sip gate paper star tree name address press cut boat warning calibrate checkDone perfectCheck miss pursuit slash impact longSword blunt longBlunt thud whip1 whip2 crack wrap tie bandage decorate pray penanceStart repair'.split(' '),
    ['score','chaseScore','firstScore','skyScore','schoolScore','blade','thud','crack','egg','eggHit1','eggHit2','dodge1','dodge2','slam','slash','longSword','impact','battleDash','battleSlash','battleSpin',
      'groundBolt1','groundBolt2','groundBolt3','groundBolt4','groundArea','skyBolt1','skyBolt2','skyBolt3','skyRain1','skyRain2','skyLand','persuadeXu','persuadeWang','persuade','regret','releaseFrogs','schoolLunch','down1','down2'],voices
  ] as Slot[][]
  const lanTracks=new Set<Slot>([...groups[1],'freeze','breath','frogCry','chant',...keys.filter(id=>group(id))])
  let tab=multiplayer?1:0
  const tabs=['单人模式','多人模式','终战','角色语音'].map((name,i)=>{
    const b=document.createElement('button')
    b.textContent=name
    b.onclick=()=>{
      stop();tab=i;refresh();dialog.scrollTop=0
      if(i===1&&!multiplayer&&audio.ctx&&!cache.has('chant')){
        const before=local.get('chant')
        void decode('chant').then(clip=>{
          if(local.get('chant')===before)install('chant',clip)
        }).catch(()=>{note.textContent='祈祷录音解码失败。'})
      }
    }
    dialog.querySelector('#banks')!.append(b)
    return b
  })
  function refresh(){
    dialog.classList.toggle('music-only',!studio)
    intro.textContent=studio?description:'点击曲名试听，再点一次暂停。'
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===tab)))
    note.textContent=tab===3?'未录制的台词可直接上传 WAV 或 MP3。':'同名音效共用一份录音。'
    if(!studio)note.textContent=''
    rows.replaceChildren()
    if(studio&&tab===1&&panel){panel.sync();rows.append(panel.root)}
    const sections:Partial<Record<Slot,string>>={score:'配乐与事件',laugh:'已有配音',noticeJane:'单人故事',mergeVoice:'终战',intro3:'多人追猎者',pain0:'多人幸存者',warning:'校准与追击',walk:'脚步',hinge:'柜子和门',paper:'随身物品',star:'任务道具',blade:'终战',pursuit:'追击与协作'}
    const playlist:Slot[]=['score',...Object.keys(musicSlots) as Song[],'pursuit']
    for(const id of studio?groups[tab]:playlist){
      if(isSong(id)&&(!songs||night))continue
      if(studio&&sections[id]){
        const title=document.createElement('h3')
        title.textContent=sections[id]!
        rows.append(title)
      }
      const row=document.createElement('div'),listen=document.createElement('button'),load=document.createElement('button'),undo=document.createElement('button')
      const input=document.createElement('input'),file=draft.get(id)
      row.dataset.track=id;const names:Partial<Record<Slot,string>>={boot:'新娘脚步',heel:'戏伶脚步',drag:'纸娘脚步',star:'拿绣花鞋',tree:'送入花轿',name:'拿红戏服',address:'拿白戏服',press:'纸人换装',cut:'烧婚书',boat:'登船',lid:'纸钱落地'}
      listen.disabled=!file&&!url(id)
      listen.textContent=(tab===2&&id==='down2'?'奶蛙大军 · 每波（共用倒地语音）':'')||(tab===1&&({paper:'治疗',star:'捡起道具',tree:'完成动作',lid:'礼盒'} as Partial<Record<Slot,string>>)[id])||(night&&tab===0&&names[id])||slots[id][0]
      load.textContent=file?.name||(url(id)?'替换':'上传');undo.textContent='还原';undo.disabled=!file
      load.title=file?.name||'选择本地音频';input.type='file';input.hidden=true;input.accept='audio/*'
      listen.onclick=async()=>{
        if(!demo.paused&&demo.dataset.track===id){stop();return}
        stop();demo.dataset.track=id
        demo.src=file?(objectURL=URL.createObjectURL(new Blob([file.bytes]))):url(id)
        demo.volume=.48;note.textContent='正在试听 '+listen.textContent
        try{await demo.play()}catch{note.textContent='此浏览器无法播放该文件。'}
      }
      async function change(file?:File){
        if(busy)return
        const session=revision
        stop();lock(true)
        try{
          const val=file?{name:file.name,bytes:await file.arrayBuffer()}:undefined
          if(val)await new OfflineAudioContext(1,1,24000).decodeAudioData(val.bytes.slice(0))
          if(session!==revision)return
          if(val)draft.set(id,val);else draft.delete(id)
          refresh();note.textContent=slots[id][0]+' · 待应用'
        }catch{note.textContent='无法读取，请选用有效的 WAV 或 MP3 文件。'}
        finally{lock(false)}
      }
      load.onclick=()=>input.click();undo.onclick=()=>void change()
      input.onchange=()=>{const f=input.files?.[0];if(f)void change(f)}
      if(!studio){if(id==='pursuit')listen.textContent='多人追击';row.append(listen)}
      else row.append(listen,load,undo,input)
      rows.append(row)
    }
  }
  return {start,theme,workSound,listenAs,humDuration,chase,voice,variation,stopSister,caught,has:(key:Slot)=>cache.has(key),duration:(key:Slot)=>cache.get(key)?.duration??0,stopIdle,trackIdle,ghostStep,prayer,silencePrayer,edit,footstep,step,play,hush,reset,dialog,stats:()=>({loaded,theme:musicPlayer?.theme,plays:{...plays},custom:[...local.keys()]})}
}
