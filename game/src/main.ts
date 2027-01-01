import {caption,lines,openEditor} from './failure-editor'
import {failure} from './failure-lines'
import './styles.css'
import './title.css'
import './battle.css'
import './search.css'
import {inspection} from './evidence'
import {keepsakes} from './keepsakes'
import {finalBattle} from './finale'
import {sensitivity,mouseControl} from './mouse'
import chaseScore from '../../SFX/追逐战BGM_需要降低一下音量.mp3?inline'
import firstScore from '../../SFX/一阶段终战BGM.mp3?inline'
import skyScore from '../../SFX/二阶段终战BGM.mp3?inline'
import schoolScore from '../../SFX/返校BGM.mp3?inline'
import {summonCost,type Action} from './duel'
import * as T from 'three'
import { distance, flags, open, ready } from './factory'
import * as factory from './factory'
import * as estate from './estate'
import { createManor } from './manor'
import { createHaunts } from './haunts'
import { rites } from './rites'
import { fright } from './fright'
import { createActors } from './actors'
import {sideRooms} from './side-rooms'
import { createWorld } from './world'
import { Hunt, Floor, blocked, chaseSpeed } from './hunt'
import { Foley } from './foley'
import {wings} from './annex'
import { parcels } from './parcels'
import { beamStrength, inspectionLight, warningLevels } from './lantern'
import tickURL from './holiday.webp?inline'
import { paperFibre } from './printworks'
import {defaults,original,preset,parseGrade,savedGrade,encodeGrade} from './grade'
import { tape } from './tape'
import { mixer } from './mixer'
import { heldPaper } from './paper'

import {parcelsAt} from './setting'
import {install,applyFactory} from './layout'
const el=(id:string)=>document.getElementById(id)!
const canvas=el('game-canvas') as HTMLCanvasElement
const night=location.hash==='#manor'||(location.hash!=='#factory'&&document.body.dataset.start==='manor')
const layoutKey='hs-installed-v1'
const fileInput=el('layout-file') as HTMLInputElement
mouseControl(el('sensitivity'))
let advanced=false
function showEditors(){
  for(const id of ['edit-failures','load-style','default-style','map-controls'])el(id).hidden=!advanced||(night&&id==='map-controls')
}
showEditors()
if(!night)applyFactory()
if(!night)try{
  const saved=localStorage.getItem(layoutKey)
  if(saved)install(saved,true)
}catch{el('grade-msg').textContent='未能载入地图，使用默认地图'}
el('load-layout').onclick=()=>fileInput.click()
fileInput.onchange=async()=>{
  const file=fileInput.files?.[0]
  if(!file)return
  fileInput.value=''
  try{
    const raw=await file.text()
    install(raw,false)
    if(confirm('应用地图并重新加载游戏？未到存档点的进度将丢失。')){
      localStorage.setItem(layoutKey,raw);location.reload()
    }
  }catch{el('grade-msg').textContent='地图无效或图片占用空间过大'}
}
el('restore-layout').onclick=()=>{
  if(confirm('恢复默认地图并重新加载游戏？')){localStorage.removeItem(layoutKey);location.reload()}
}
const {boxes,items,notes,sideDoors}=night?estate:factory
if(!night)for(const {x,z} of parcelsAt)boxes.push({kind:'parcel',x,z,w:1.45,d:1.54})
const doors=night?[12,36]:factory.doors
if(night){
  document.body.classList.add('night')
  document.title='纸嫁夜 · 中国篇'
  canvas.setAttribute('aria-label','第一人称民俗恐怖游戏 · 纸嫁夜')
  el('chapter').textContent='圣诞工厂'
  el('masthead').innerHTML='<small>THE PAPER BRIDE</small><h1>纸嫁夜</h1>'
}
el('chapter').onclick=()=>{location.hash=night?'factory':'manor'}
window.addEventListener('hashchange',()=>location.reload())
function setup(){
  try{return new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})}
  catch(e){el('overlay').textContent='无法启动 3D 画面。请开启浏览器硬件加速，使用支持 WebGL 2 的 Chrome 或 Edge。';throw e}
}
const renderer=setup()
const scene=new T.Scene()
scene.background=new T.Color(0x151522)
scene.fog=new T.FogExp2(0x090d14,.056)
const camera=new T.PerspectiveCamera(68,1,.055,65)
const world=night?createManor(scene,boxes):createWorld(scene,boxes)
const roomUpdate=sideRooms(scene,sideDoors,night)
const pack=night?null:keepsakes(scene)
const hasLamp=()=>!pack||pack.state.hasLamp
type Pickup=NonNullable<typeof pack>['active'][number]
let resizeNeeded=true
let preview=false,inspecting=false,arrival=false
// Opening beats use game time so pausing keeps the line, hand and sound in sync.
const opening={
  wake:2.65,first:3.65,stand:5.6,notice:6.7,reach:8.6,grip:9.75,
  read:11.65,fold:13.9,call:15.1,dark:18.6,end:23.1
}
const pickingUp=()=>arrival&&clock<opening.call
const floorNote=new T.Vector3(factory.spawns[0].x-.53,.029,factory.spawns[0].z-.77)
let entryPack='',entryStage=-1
const actors=night?createHaunts(scene):createActors(scene,camera)
const labels=night?rites(scene):parcels(scene)
const sound=new Foley()
const dread=fright(scene,camera,sound,night,boxes)
const torch=new T.PointLight(0x919da7,.085,3,.98)
scene.add(torch,camera)
const light=inspectionLight(camera)
const preferences={...defaults}
const gradeKey='hs-grade-v3'
try{
  const current=localStorage.getItem(gradeKey)
  const raw=current??localStorage.getItem('hs-grade-v2')
  if(raw)Object.assign(preferences,savedGrade(raw,current===null))
}catch{}
const activeGrade={...preferences}
const cameraFeed=tape(renderer,activeGrade)
let pixels=true
try{pixels=localStorage.getItem('santa-pixels')!=='off'}catch{}
function applyLook(enabled:boolean){
  pixels=enabled
  if(enabled)Object.assign(activeGrade,preferences)
  else Object.assign(activeGrade,original,preset['旧电视'])
  el('stylize').textContent=enabled?'像素风格 开':'像素风格 关 · 旧电视'
  el('stylize').setAttribute('aria-pressed',String(enabled))
  try{localStorage.setItem('santa-pixels',enabled?'on':'off')}catch{}
}
applyLook(pixels)
el('stylize').onclick=()=>{applyLook(!pixels);resizeNeeded=true;el('grade-msg').textContent=''}
const file=el('style-json') as HTMLInputElement
el('load-style').onclick=()=>file.click()
file.onchange=async()=>{
  const data=file.files?.[0];if(!data)return
  try{
    Object.assign(preferences,parseGrade(await data.text()))
    applyLook(true)
    resizeNeeded=true
    el('grade-msg').textContent='已导入画面'
    try{localStorage.setItem(gradeKey,encodeGrade(preferences))}catch{}
  }catch{el('grade-msg').textContent='请选画面调节器导出的 JSON'}
  file.value=''
}
el('default-style').onclick=()=>{
  Object.assign(preferences,defaults)
  applyLook(true)
  try{localStorage.removeItem(gradeKey);localStorage.removeItem('hs-grade-v2')}catch{}
  el('grade-msg').textContent='已恢复默认画面'
  resizeNeeded=true
}
const receipt=new Image()
receipt.src=tickURL
const sheet=heldPaper(night,receipt)
const mix=mixer(sound,night,false,{chaseScore,firstScore,skyScore,schoolScore})
let arena:ReturnType<typeof finalBattle>|undefined
let fighter:'bull'|'sigma'='bull'
try{if(localStorage.getItem('santa-hero')==='sigma')fighter='sigma'}catch{}
function showFighter(){
  el('champion').hidden=night
  el('champion').textContent='终战角色　'+(fighter==='bull'?'牛来':'奶格玛')
  arena?.selectHero(fighter)
}
showFighter()
el('champion').onclick=()=>{
  fighter=fighter==='bull'?'sigma':'bull'
  showFighter();resizeNeeded=true
  try{localStorage.setItem('santa-hero',fighter)}catch{}
}
let battling=false,resumeDuel=false
const touch=matchMedia('(pointer:coarse)').matches
const practice=!night&&(document.body.dataset.start==='duel'||location.hash==='#duel')
function bindings(rows:string[][]){
  return '<div class="bindings">'+rows.map(([key,action])=>'<div><kbd>'+key+'</kbd><span>'+action+'</span></div>').join('')+'</div>'
}
function controlsFight(){
  const second=battling&&arena?.state.phase
  return bindings([[touch?'摇杆':'WASD','移动'],[touch?'闪避':'空格','闪避'],[touch?'普攻':'J / 左键','蛙斩三式'],[touch?'远攻':'K / 右键','奶弹发射 · 20'],[touch?'按住蓄力':'按住 R','蓄力'],[touch?'绝技':'L',second?'亿万奶蛙，听我号令 · '+summonCost:'奶啸断魂 · 60']])+
    (second?'周静怡免疫眩晕。落地前闪避坠击，趁她落地近攻。':'')
}
let chargeFinger=-1
const gather=el('gather')
gather.onpointerdown=e=>{
  if(!battling||mode!=='active'||chargeFinger!==-1)return
  e.preventDefault();chargeFinger=e.pointerId;gather.setPointerCapture(e.pointerId)
}
function beginDuel(retry=false){
  el('thought').hidden=true
  reading=false;lift=lower=0
  resetInput()
  el('shade').classList.remove('danger')
  document.body.classList.remove('checking')
  el('battle').hidden=false
  document.body.classList.add('in-duel')
  hunt=new Hunt(boxes,banned)
  battling=true;resumeDuel=false
  arena??=finalBattle(sound,mix)
  arena.selectHero(fighter)
  arena.reset(retry)
}
const attacks:Record<string,Action>={KeyJ:'bat',KeyK:'throw',KeyL:'roar',Space:'roll'}
for(const a of Object.values(attacks))el(a==='roar'?'skill':a).onpointerdown=e=>{
  e.preventDefault()
  if(battling&&mode==='active')arena!.act(a)
}
canvas.oncontextmenu=e=>{if(battling)e.preventDefault()}
let assist=false
let lift=0,lower=0,elapsed=0
let reading=false,holdTime=0
paperFibre()
const nav=new Floor()
let navStage=-1,routeKey='',waypoint={x:0,z:0},origin={x:0,z:0}
let lit=false,still=matchMedia('(prefers-reduced-motion: reduce)').matches
try{
  still=localStorage.getItem('santa-motion')===null?still:localStorage.getItem('santa-motion')==='off'
  sound.muted=localStorage.getItem('santa-mute')==='on'
  assist=localStorage.getItem('santa-help')==='on'
}catch{/* Private mode */}
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  // Keep the ink and glove at display resolution. Bound the largest canvases.
  const scale=Math.min(devicePixelRatio||1,touch?2:1.5,Math.sqrt((touch?1440000:2600000)/(innerWidth*innerHeight)))
  renderer.setSize(Math.floor(innerWidth*scale),Math.floor(innerHeight*scale),false)
}
resize()
window.addEventListener('resize',resize)

const banned=new Set<number>()
let hunt=new Hunt(boxes,banned)
let mask=0,stage=0,clock=0,frame=0,toastTime=0,walkTime=0,stepTime=0
let mode:'intro'|'active'|'pause'|'lost'|'won'='intro'
let yaw=0,pitch=-.04,stickX=0,stickY=0,stickId=-1,lookId=-1,lastX=0,lastY=0
const keys=new Set<string>()
const p={x:0,z:7,hidden:false,moving:false,running:false,crouching:false}
let crouchDepth=0
const stick=el('touch-stick')
const knob=stick.firstElementChild as HTMLElement
const status=el('cue')
const prompt=el('prompt')
const hud=el('hud')
const eyelids=el('eyelids')
let taughtCrouch=false,crouchSubtitle=false
const upcoming:string[]=[]
let hint='',hintLeft=0,lampPickedAt=-1
function teach(action:'list'|'lamp'|'drink'){
  const line={
    list:touch?'按住左上角纸签查看清单':'[ Space ]  按住查看清单',
    lamp:touch?'轻触手电图标开关手电筒':'[ F ]  开关手电筒',
    drink:touch?'轻触饮料罐，喝能力饮料':'[ 1 ]  喝能力饮料'
  }[action]
  if(hintLeft>0){upcoming.push(line);return}
  hint=line;hintLeft=4.7
}
function syncLamp(){
  el('flash').hidden=!hasLamp()
  el('power').hidden=!pack?.state.hasLamp
  el('flash').setAttribute('aria-pressed',String(lit))
}
const compass=el('compass').firstElementChild as SVGSVGElement
const toast=el('toast')
const overlay=el('overlay')
const result=el('outcome')
const go=el('go')
let hadLock=false,notePointer=-1
let lastCue='',boots=0,following=0
let cabinetAngle=0
const slot=night?'happy-santa-manor-v1':'happy-santa-mvp-v1'
let debugging=false
function save(v:number){
  if(debugging)return
  if(practice)return
  if(pack&&v<3){
    entryStage=v
    entryPack=JSON.stringify({stage:v,state:pack.state})
  }
  try{
    localStorage.setItem(slot,String(v))
    if(pack&&v<3)localStorage.setItem(slot+'-pack',entryPack)
  }catch{/* session checkpoint is still in memory */}
}
function read(){
  if(practice)return 3
  try{const n=Number(localStorage.getItem(slot));return n===1||n===2||(!night&&(n===3||n===4))?n:0}catch{return 0}
}
function resetInput(){
  keys.clear();chargeFinger=-1
  notePointer=-1
  lookId=stickId=-1
  stickX=stickY=0
  knob.style.transform=''
  stick.classList.remove('sprint')
  p.running=p.moving=false
}
function spawn(at:number,retry=false){
  p.crouching=false;crouchDepth=0;el('crouch').setAttribute('aria-pressed','false')
  inspecting=false
  el('evidence').hidden=true
  el('tour').hidden=!preview
  document.body.classList.toggle('touring',preview)
  arrival=!night&&!debugging&&at===0&&!retry
  eyelids.hidden=true
  el('arrival').hidden=!arrival
  hud.classList.toggle('picking-up',arrival)
  if(pack){
    if(!retry){
      entryStage=at;entryPack=''
      if(!debugging&&at>0)try{entryPack=localStorage.getItem(slot+'-pack')||''}catch{}
    }
    if(entryPack&&entryStage===at)pack.restore(entryPack,at)
    else pack.reset(at>0)
    if(!entryPack||entryStage!==at){
      entryStage=at;entryPack=JSON.stringify({stage:at,state:pack.state})
    }
  }
  battling=false;resumeDuel=at>=3
  const secret=at===4
  if(resumeDuel)at=2
  document.body.classList.remove('in-duel')
  el('battle').hidden=true
  roomUpdate.reset()
  navStage=-1
  dread.reset(at,preview)
  mix.reset()
  mask=resumeDuel?(secret?255:191):[0,3,31][at];stage=at
  const start=night?{x:[0,13.4,37.4][at],z:at?0:7}:factory.spawns[at]
  p.x=start.x;p.z=start.z
  yaw=at?Math.PI/2:0;pitch=-.04
  p.hidden=false
  walkTime=stepTime=toastTime=clock=0
  hunt=new Hunt(boxes,banned,at===0&&!retry)
  lastCue='';boots=following=0;routeKey=''
  hintLeft=0;lampPickedAt=-1;taughtCrouch=retry||at>0;upcoming.length=0
  lit=hasLamp()&&(!pack||pack.state.charge>0)
  syncLamp()
  el('shade').classList.remove('danger')
  resetInput()
  el('slats').hidden=true
  status.textContent=toast.textContent=prompt.textContent=''
}
function instructions(){
  const rows=touch?[['左摇杆','移动'],['右侧滑动','转头'],['推到底','奔跑'],['蹲','蹲下 / 起身'],['手掌','互动 / 躲藏'],['按住纸签','查看清单'],['手电','开关照明'],['Ⅱ','暂停']]:
    [['WASD','移动'],['鼠标','转头'],['Shift','奔跑'],['C','蹲下 / 起身'],['E','互动 / 躲藏'],['按住空格','查看清单'],['F','开关手电'],['Esc','暂停']]
  if(!night)rows.push([touch?'饮料罐':'1','喝能力饮料'],[touch?'拖动物品':'鼠标拖动','旋转线索'])
  return bindings(rows)
}
let sub=''
function page(name=''){
  sub=name
  const intro=mode==='intro',end=mode==='lost'||mode==='won'
  el('menu-heading').textContent=name==='controls'?'操作说明':name==='settings'?'游戏设置':name==='exit'?'夜班结束':mode==='pause'?'暂停':''
  el('jump').hidden=name!=='jump'
  el('difficulty').hidden=night||name!=='jump'
  if(name==='jump')el('menu-heading').textContent='调试跳关 · 不写入存档'
  el('routes').hidden=!!name
  el('prefs').hidden=name!=='settings'
  el('back').hidden=!name
  el('masthead').hidden=!intro
  el('controls').innerHTML=name==='controls'||(!name&&mode==='pause')?((battling||resumeDuel)?controlsFight():instructions()):name==='exit'?'现在可以关闭游戏窗口了。':''
  el('fresh').hidden=practice||!intro||!stage
  el('chapter').hidden=el('quit').hidden=!intro
  el('title-screen').hidden=intro
  el('guidebook').hidden=!intro
  el('preferences').hidden=el('tapes').hidden=end
  result.hidden=!end
  overlay.dataset.page=name
}
el('preferences').onclick=()=>page('settings')
el('edit-failures').onclick=openEditor
el('guidebook').onclick=()=>page('controls')
el('back').onclick=()=>page()
el('quit').onclick=()=>{if(window.opener)window.close();page('exit')}
el('title-screen').onclick=()=>{preview=debugging=false;spawn(read());panel('intro')}
el('fresh').onclick=()=>{if(confirm('清除当前进度并重新开始？')){preview=debugging=false;spawn(0);save(0);play()}}
function panel(next:typeof mode,reason=''){
  resizeNeeded=true
  if(inspecting)putAway()
  mode=next;resetInput()
  reading=false
  holdTime=0
  document.body.classList.remove('checking')
  if(!reading)lift=lower=0
  overlay.dataset.mode=mode
  overlay.hidden=false;hud.hidden=true
  if(document.pointerLockElement)document.exitPointerLock()
  hadLock=false
  page()
  el('title-screen').textContent=mode==='lost'?lines.home:'返回标题'
  if(mode==='lost'){
    const text=failure(lines,reason,night,battling,!!arena?.state.phase)
    result.querySelector('h2')!.textContent=text.title
    result.querySelector('p')!.textContent=text.hint
    go.textContent=lines.retry
  }else if(mode==='won'){
    let title=mask&64?'不再投递':'已送达家门'
    let hint=mask&64?'三道脚印停在门外。打孔机空响了一声。':'门缝里，滑进一张印着明年日期的空白清单。'
    if(preview){
      title='地图预览完成'
      hint='已完成所有区域的任务。本次预览没有改动存档。'
    }else if(battling){
      title=mask&64?'最后一张存根':'派送完成'
      hint='新学期第一天。周静怡和老许、老王、老潘一起走进了北京一〇一中学。'
    }else if(night){
      title=mask&64?'只有你上了岸':'船里多了一双鞋'
      hint=mask&64?'婚书化成灰。天亮后，河面漂过三件空嫁衣。':'上岸时，脚下响了两声铃。你低下头，绣花鞋已经穿在了自己脚上。'
    }
    result.querySelector('h2')!.textContent=caption(title)
    result.querySelector('p')!.textContent=caption(hint)
    go.textContent='重来一次'
  }else go.textContent=mode==='intro'?(resumeDuel?(practice?'预览终战':'继续终战'):stage?'继续游戏':'开始游戏'):'继续游戏'
  if(next==='pause'||next==='intro'){
    sound.start()
    mix.start(true)
  }else mix.hush()
}
function lock(){
  if(!touch && !document.pointerLockElement && canvas.requestPointerLock){
    try{canvas.requestPointerLock()?.catch(()=>{})}catch{/* drag and arrow keys remain available */}
  }
}
function play(){
  const retry=battling&&mode==='lost'
  if(mode==='lost'&&!retry)spawn(stage,true)
  if(mode==='won')spawn(practice&&!preview?3:0)
  if(mode==='active')return
  reading=false
  resetInput()
  sub='';mode='active';overlay.hidden=true;hud.hidden=false
  sound.start();mix.start()
  if(arrival&&clock===0){
    eyelids.style.setProperty('--dark','1')
    eyelids.style.opacity='1'
    eyelids.hidden=false
    mix.play('drag',-.4,.74,.76);mix.play('door',.45,.9,.68)
  }
  if(retry||resumeDuel)beginDuel(retry)
  if(!battling)updateUI()
  sound.click();lock()
}
function message(s:string,important=false,crouchTip=false){
  crouchSubtitle=crouchTip
  toastTime=5;toast.textContent=caption(s)
  toast.classList.toggle('stock-message',important)
}
function putAway(){
  inspecting=false;el('evidence').hidden=true
  resetInput();mix.play('fold')
}
el('put-away').onclick=putAway
const reader=inspection(),artifact=el('artifact'),transcript=el('e-back')
function showTranscript(on:boolean){
  transcript.hidden=!on;artifact.hidden=on
  el('read-text').textContent=(touch?'':'[ T ] ')+(on?'看实物':'释文')
  el('rotate-help').textContent=on?'上下滚动阅读':touch?'拖动旋转　双击回正':'按住左键拖动旋转　滚轮缩放　空格回正'
}
el('read-text').onclick=()=>showTranscript(!!transcript.hidden)
let dragX=0,dragY=0
artifact.onpointerdown=e=>{
  artifact.setPointerCapture(e.pointerId)
  dragX=e.clientX;dragY=e.clientY
}
artifact.onpointermove=e=>{
  if(!artifact.hasPointerCapture(e.pointerId))return
  reader.rotate(e.clientX-dragX,e.clientY-dragY)
  dragX=e.clientX;dragY=e.clientY
}
artifact.ondblclick=reader.reset
window.addEventListener('wheel',e=>{
  if(!inspecting)return
  if(transcript.hidden)reader.scale(e.deltaY)
  else if(document.pointerLockElement)transcript.scrollTop+=e.deltaY
})
function collect(m:Pickup){
  if(!pack)return
  const firstDrink=m.kind==='soda'&&!pack.drinkUnlocked
  const letter=pack.take(m)
  if(m.kind==='lamp'){
    lampPickedAt=clock
    lit=true
    syncLamp()
    mix.play('light',.15,.95)
    teach('lamp')
    return
  }
  if(!letter){
    mix.play('name',0,.8,1.08)
    if(m.kind==='cell'&&hasLamp()&&!pack.state.charge){
      pack.state.cells--;pack.state.charge=100
      if(!lit)toggleLight()
      message('装入电池，手电重新亮了。',true)
    }else if(firstDrink)teach('drink')
    else message(m.kind==='cell'?'备用电池 +1':'能力饮料 +1',true)
    return
  }
  checkPaper(false);resetInput();lift=lower=0
  inspecting=true;mix.play('paper')
  el('e-title').textContent=letter.title
  el('e-date').textContent=letter.date
  el('e-body').textContent=letter.text
  reader.open(letter.mesh,letter.id)
  showTranscript(false)
  el('put-away').textContent='收起纸张'
  el('evidence').hidden=false;el('e-back').scrollTop=0
}
function drink(){
  if(!pack?.drinkUnlocked||battling||mode!=='active'||pickingUp()||p.hidden||inspecting||hunt.freeze||pack.state.boost>0)return
  if(!pack.state.sodas){message('能力饮料用完了。找找侧室里的红罐。',true);return}
  pack.state.sodas--;pack.state.boost=5
  mix.play('sip')
}
el('drink').onclick=drink
function moveSpeed(){
  return pack&&pack.state.boost>0?(p.running?7.3:chaseSpeed):(p.running?4.6:2.5)
}
function tickGear(dt:number){
  if(!pack)return
  const gear=pack.state
  gear.boost=Math.max(0,gear.boost-dt)
  if(!gear.hasLamp||preview||!lit||p.hidden||dread.dark)return
  const previous=gear.charge
  gear.charge=Math.max(0,previous-dt*100/52.5)
  if(!gear.cells&&gear.charge<=warningLevels[0]){
    // Sound only on crossing a flicker threshold, even after pausing or relighting.
    const pulse=warningLevels.findIndex(limit=>previous>limit&&gear.charge<=limit)
    if(pulse>=0)mix.play('sputter',.22,.76+.12*pulse,1.08-.17*pulse)
  }
  if(!gear.charge){
    if(gear.cells){
      gear.cells--;gear.charge=100;mix.play('light')
      message(caption('已自动换电　·　备用电池 {n}').replace('{n}',String(gear.cells)),true)
    }else{
      toggleLight();message('手电没电了。去侧室找电池。',true)
    }
  }
}
function focusItem(){
  if(p.hidden||hunt.freeze)return undefined
  if(pack)for(const mark of pack.active){
    const {box:b,normal}=mark,dx=p.x-b.x,dz=p.z-b.z
    // The desk itself is also a required station. After reading, aim down to re-open the page.
    if(mark.support?.kind==='desk'&&(pack.state.found&(1<<mark.id))&&pitch>-.32)continue
    if(mark.root.visible&&mark.zone<=stage&&Math.hypot(dx,dz)<1.86&&
      (!normal||normal.x*dx+normal.z*dz>0)&&Math.cos(yaw)*dz-Math.sin(yaw)*dx>.49*Math.hypot(dx,dz)&&
      !boxes.some(o=>o!==mark.support&&!open(o,stage)&&blocked(p,b,o,0)))
      return {box:b,zone:mark.zone,bit:-2,label:mark.label,mark}
  }
  for(const b of sideDoors){
    if(distance(p.x,p.z,b)<1.5&&
       Math.cos(yaw)*(p.z-b.z)+Math.sin(yaw)*(b.x-p.x)>0&&
       !boxes.some(o=>o!==b&&!open(o,stage)&&blocked(p,b,o,0)))return {box:b,zone:stage,bit:-1,label:b.kind==='opened'?'关门':'开门'}
  }
  let best:typeof items[number]|undefined,near=Infinity
  for(const i of items){
    if(i.zone>stage||!ready(i.bit,mask))continue
    const d=distance(p.x,p.z,i.box)
    if(d>=1.56)continue
    const dx=i.box.x-p.x,dz=i.box.z-p.z
    const facing=(Math.sin(yaw)*dx-Math.cos(yaw)*dz)/(Math.hypot(dx,dz)||1)
    const cost=d-.68*facing-(i.bit?.45:0)
    if(cost>=near||boxes.some(b=>b!==i.box&&!open(b,stage)&&blocked(p,i.box,b,0)))continue
    best=i;near=cost
  }
  return best
}
function interact(){
  if(mode!=='active'||pickingUp())return
  if(inspecting){putAway();return}
  if(hunt.freeze)return
  const item=focusItem()
  if(!p.hidden&&!item)return
  if(item&&'mark' in item){collect(item.mark);return}
  if(item?.bit===-1){
    const b=item.box,closing=b.kind==='opened'
    if(closing&&(distance(p.x,p.z,b)<.38||hunt.girls.some(g=>g.visible&&distance(g.x,g.z,b)<.38))){
      message('门口被挡住了，退开一步再关。',true)
      return
    }
    if(!roomUpdate.toggle(b))return
    navStage=-1;routeKey=''
    if(!preview){hunt.awake=true;if(closing)hunt.doorNoise(b)}
    if(arrival){arrival=false;el('arrival').hidden=true}
    if(!closing&&!preview&&!night&&stage===0&&!taughtCrouch){
      taughtCrouch=true
      message(touch?'轻触「蹲」蹲下，让她更难发现你。':'按 C 蹲下，让她更难发现你。',true,true)
    }
    mix.play(closing?'shut':'door',0,.83)
    return
  }
  if(p.hidden||item!.bit===0){
    p.hidden=!p.hidden
    mix.play(p.hidden?'hinge':'leave',0,.8,p.hidden?.86:1.05)
    if(p.hidden){
      reading=false
      document.body.classList.remove('checking')
      lift=lower=0
      const box=item!.box
      cabinetAngle=Math.atan2(p.x-box.x,box.z-p.z)
      // The cabinet face would otherwise fill the entire view on entry.
      yaw=cabinetAngle
      pitch=-.04
    }
    el('slats').hidden=!p.hidden
    return
  }
  mask|=item!.bit
  mix.play((['star','tree','name','address','press','lever','cut','boat'] as const)[Math.log2(item!.bit)],0,.91)
  if(item!.bit===2||item!.bit===16||item!.bit===32)mix.play('gate',.1,.65)
  el('list').classList.remove('hit')
  void el('list').offsetWidth
  el('list').classList.add('hit')
  if(item!.bit===128){
    if(night){save(0);panel('won')}
    else{save(mask&64?4:3);beginDuel()}
    return
  }
  if(item!.bit===2||item!.bit===16){stage++;save(stage)}
  if(!preview&&item!.bit===1)sound.alarm(0)
  if(!preview)dread.take(item!.bit,clock)
  if(!preview)message(notes[item!.bit])
  else message(item!.bit===2?'下一区已开放':item!.bit===16?'最后一区已开放':caption(item!.label)+'　✓',true)
}

go.onclick=play
// The checklist is an in-world action. It never touches the pause state,
// held movement keys, audio timeline, or mouse capture.
function checkPaper(show:boolean){
  if(battling||mode!=='active'||pickingUp()||inspecting||p.hidden||show===reading)return
  if(show)holdTime=0
  reading=show
  document.body.classList.toggle('checking',show)
  mix.play(show?'paper':'fold',-.24,.85,show?.96:1.08)
}
function settings(){
  sound.volume()
  el('assist').textContent=assist?'指南针引导 开':'指南针引导 关'
  document.body.classList.toggle('guided',assist)
  el('sound').textContent=sound.muted?'声音 关':'声音 开'
  el('steady').textContent=still?'镜头晃动 关':'镜头晃动 开'
  document.body.classList.toggle('steady',still)
  el('steady').title='切换脚步晃动、冲刺变焦和界面动画'
  try{
    localStorage.setItem('santa-motion',still?'off':'on')
    localStorage.setItem('santa-mute',sound.muted?'on':'off')
    localStorage.setItem('santa-help',assist?'on':'off')
  }catch{/* Preferences remain in memory */}
}
settings()
el('sound').onclick=()=>{sound.muted=!sound.muted;settings()}
el('assist').onclick=()=>{assist=!assist;settings()}
el('steady').onclick=()=>{still=!still;settings();resizeNeeded=true}
function toggleLight(){
  if(!hasLamp()||p.hidden||mode!=='active'||pickingUp()||inspecting||battling)return
  if(!lit&&pack&&!pack.state.charge){message('电量耗尽，去侧室找电池。',true);return}
  lit=!lit
  mix.play(lit?'light':'lightOff')
  el('flash').setAttribute('aria-pressed',String(lit))
}
el('flash').onclick=toggleLight
el('pause').onclick=()=>panel('pause')
const noteButton=el('list')
noteButton.onpointerdown=e=>{
  if(notePointer!==-1||mode!=='active'||p.hidden)return
  e.preventDefault()
  notePointer=e.pointerId
  noteButton.setPointerCapture(notePointer)
  checkPaper(true)
}
function crouch(){
  if(mode==='active'&&!battling&&!pickingUp()&&!inspecting&&!p.hidden&&!hunt.freeze)p.crouching=!p.crouching
  el('crouch').setAttribute('aria-pressed',String(p.crouching))
}
el('crouch').onpointerdown=e=>{e.preventDefault();crouch()}
el('use').onpointerdown=e=>{e.preventDefault();interact()}
const switches=['Jane','青蒸','老周'].map((name,i)=>{
  const button=document.createElement('button')
  button.innerHTML=name+'<small></small>'
  button.setAttribute('aria-label',name+' 出场')
  button.onclick=()=>toggleSister(i,banned.has(i))
  el('sisters').append(button)
  return button
})
function toggleSister(i:number,enabled:boolean){
  hunt.setDisabled(i,!enabled)
  if(!enabled)mix.stopSister(i)
  const button=switches[i]
  button.setAttribute('aria-pressed',String(enabled))
  button.querySelector('small')!.textContent=enabled?'出场':'禁用'
  el('shade').classList.toggle('danger',hunt.freeze||['warn','chase'].includes(hunt.girls[0].action))
  resizeNeeded=true
}
function enableSisters(){switches.forEach((_,i)=>toggleSister(i,true))}
el('enable-sisters').onclick=enableSisters
enableSisters()
const destinations=night?[...estate.zones]:['包装大厅','货架库','装车站','雪橇追逐 → 步行入场 → 终战','终战 · 直接战斗']
destinations.forEach((name,i)=>{
  const jump=document.createElement('button')
  jump.textContent=(i+1)+'　'+name
  jump.onclick=()=>{
    debugging=true;preview=false
    spawn(Math.min(3,i));panel('pause')
    if(i===4){resumeDuel=false;beginDuel(true)}
    play()
  }
  el('jump').appendChild(jump)
})
const tourButton=document.createElement('button')
tourButton.textContent='6　地图预览 · 无追击'
tourButton.onclick=()=>{
  debugging=preview=true
  spawn(0);panel('pause');play()
}
el('jump').appendChild(tourButton)
const domainButton=document.createElement('button')
const endingButton=document.createElement('button')
if(!night){
  domainButton.textContent='7　终战 · 二阶段'
  domainButton.onclick=()=>{
    debugging=true;preview=false
    spawn(3);panel('pause');beginDuel(true);play()
    arena!.state.enterDomain()
  }
  el('jump').appendChild(domainButton)
  endingButton.textContent='8　结局 · 归校'
  endingButton.onclick=()=>{
    debugging=true;preview=false
    spawn(3);panel('pause');beginDuel(true);arena!.previewEnding();play()
  }
  el('jump').appendChild(endingButton)
}
window.addEventListener('keydown',e=>{
  if(!mix.dialog.open&&!e.repeat&&e.shiftKey&&e.code==='F3'){
    e.preventDefault();advanced=!advanced;showEditors();return
  }
  if(!mix.dialog.open&&!e.repeat&&e.shiftKey&&e.code==='F2'){
    e.preventDefault()
    if(sub==='jump'){page();return}
    if(mode!=='intro')panel('pause')
    page('jump');return
  }
  if(sub==='jump'&&!e.repeat&&/^Digit[1-8]$/.test(e.code)){
    const i=Number(e.code.slice(-1))
    if(i===6)tourButton.click()
    else if(i===7&&!night)domainButton.click()
    else if(i===8&&!night)endingButton.click()
    else if(i<=destinations.length)el('jump').querySelectorAll('button')[i-1]?.click()
    return
  }
  if(mode==='active'&&!mix.dialog.open&&e.code==='Space')e.preventDefault()
  if(e.repeat||mix.dialog.open)return
  if(mode!=='active'){
    if(sub&&e.code==='Escape'){page();return}
    if(sub)return
    if(e.code==='ArrowDown'||e.code==='ArrowUp'){
      const list=Array.from(document.querySelectorAll<HTMLButtonElement>('#routes button:not([hidden])'))
      const at=list.indexOf(document.activeElement as HTMLButtonElement)
      list[(at+(e.code==='ArrowUp'?-1:1)+list.length)%list.length]?.focus()
      e.preventDefault();return
    }
    if(mode==='pause'&&e.code==='Escape'){play();return}
    if(e.code==='Enter'){
      if(e.code==='Enter' && document.activeElement instanceof HTMLButtonElement && document.activeElement!==go)return
      e.preventDefault();play()
    }
    return
  }
  if(inspecting){
    if(e.code==='Space')reader.reset()
    if(e.code==='KeyT')showTranscript(!!transcript.hidden)
    if(e.code==='ArrowLeft'||e.code==='ArrowRight')reader.rotate(e.code==='ArrowRight'?36:-36,0)
    if(e.code==='KeyE'||e.code==='Escape'||e.code==='Enter'){e.preventDefault();putAway()}
    return
  }
  keys.add(e.code)
  if(battling){
    if(e.code==='Escape')panel('pause')
    else if(attacks[e.code])arena!.act(attacks[e.code])
    return
  }
  if(e.code==='KeyC'&&!e.repeat)crouch()
  if(e.code==='KeyE')interact()
  if(e.code==='Digit1'||e.code==='Numpad1')drink()
  if(e.code==='KeyF')toggleLight()
  if(e.code==='Space')checkPaper(true)
  if(e.code==='KeyH'){assist=!assist;settings()}
  if(e.code==='Escape')panel('pause')
})
window.addEventListener('keyup',e=>{
  keys.delete(e.code)
  if(e.code==='Space'&&notePointer===-1)checkPaper(false)
})
function pause(){if(mode==='active')panel('pause')}
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
document.addEventListener('pointerlockchange',()=>{
  if(hadLock&&!document.pointerLockElement)pause()
  hadLock=document.pointerLockElement===canvas
})
function look(dx:number,dy:number,k:number){
  if(battling||inspecting||pickingUp())return
  yaw+=dx*k;pitch=T.MathUtils.clamp(pitch-dy*k,-1.25,1.25)
  if(p.hidden){
    yaw=T.MathUtils.clamp(yaw,cabinetAngle-1.15,cabinetAngle+1.15)
    pitch=T.MathUtils.clamp(pitch,-.45,.45)
  }
}
document.addEventListener('mousemove',e=>{
  if(inspecting&&document.pointerLockElement===canvas&&(e.buttons&1))reader.rotate(e.movementX,e.movementY)
  if(mode==='active'&&document.pointerLockElement===canvas)look(e.movementX,e.movementY,.0024*sensitivity)
})
canvas.onpointerdown=e=>{
  if(mode!=='active')return
  if(inspecting){if(e.button===2)putAway();return}
  if(battling){
    if(e.pointerType==='mouse')arena!.act(e.button===2?'throw':'bat')
    return
  }
  if(e.pointerType==='mouse' && document.pointerLockElement===canvas){
    if(e.button===0)interact()
    return
  }
  if(e.pointerType==='mouse')lock()
  lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(lookId)
}
canvas.onpointermove=e=>{
  if(e.pointerId===lookId&&!document.pointerLockElement){
    look(e.clientX-lastX,e.clientY-lastY,.005*sensitivity)
    lastX=e.clientX;lastY=e.clientY
  }
}
stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);joystick(e)}
function joystick(e:PointerEvent){
  if(e.pointerId!==stickId)return
  const rect=stick.getBoundingClientRect()
  const dx=e.clientX-rect.left-rect.width/2,dy=e.clientY-rect.top-rect.height/2
  const scale=Math.max(40,Math.hypot(dx,dy))
  stickX=dx/scale;stickY=-dy/scale
  stick.classList.toggle('sprint',Math.hypot(stickX,stickY)>.87)
  knob.style.transform='translate('+stickX*34+'px,'+(-stickY*34)+'px)'
}
stick.onpointermove=joystick
for(const event of ['pointerup','pointercancel','lostpointercapture']){
  document.addEventListener(event,e=>{
    const id=(e as PointerEvent).pointerId
    if(id===chargeFinger)chargeFinger=-1
    if(id===notePointer){notePointer=-1;if(!keys.has('Space'))checkPaper(false)}
    if(id===lookId)lookId=-1
    if(id===stickId){stickId=-1;stickX=stickY=0;knob.style.transform='';stick.classList.remove('sprint')}
  })
}
function free(x:number,z:number){
  return !boxes.some(b=>!open(b,stage)&&distance(x,z,b)<.34)
}
const held=(k:string)=>Number(keys.has(k))
function simulate(dt:number){
  clock+=dt
  if(battling){
    const result=arena!.tick(dt,held('KeyD')-held('KeyA')+stickX,held('KeyW')-held('KeyS')+stickY,chargeFinger!==-1||keys.has('KeyR'))
    if(result){if(result==='won')save(0);panel(result)}
    return
  }
  if(pickingUp()){
    if(clock-dt<opening.grip&&clock>=opening.grip)mix.play('paper',-.24,.86,.94)
    if(clock-dt<opening.fold&&clock>=opening.fold)mix.play('fold',-.27,.72,1.04)
    // Let the door and parcel cart share the final shot. Keep this angle
    // when control returns instead of snapping back to the original yaw.
    if(!still)yaw=.29*T.MathUtils.smoothstep(clock,opening.fold-.65,opening.call)
    roomUpdate(dt,clock,p,still,preview)
    mix.step(clock,p,yaw,hunt)
    return
  }
  if(arrival&&clock-dt<opening.call){
    hud.classList.remove('picking-up')
    teach('list')
    if(keys.has('Space'))checkPaper(true)
  }
  if(arrival&&clock>=opening.end){arrival=false;el('arrival').hidden=true}
  tickGear(dt)
  yaw+=dt*2.35*(held('ArrowRight')-held('ArrowLeft'))
  look(0,held('ArrowDown')-held('ArrowUp'),dt*1.4)
  const sx=held('KeyD')-held('KeyA')+stickX,sy=held('KeyW')-held('KeyS')+stickY
  const len=Math.hypot(sx,sy)
  p.running=!p.crouching&&(keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(stickX,stickY)>.87)
  p.moving=!p.hidden&&len>.15
  if(p.moving){
    const speed=moveSpeed()*dt/len*(p.crouching?.49:1)
    const x=p.x+(Math.cos(yaw)*sx+Math.sin(yaw)*sy)*speed
    const z=p.z+(Math.sin(yaw)*sx-Math.cos(yaw)*sy)*speed
    const ox=p.x,oz=p.z
    if(free(x,p.z))p.x=x
    if(free(p.x,z))p.z=z
    const travelled=Math.hypot(p.x-ox,p.z-oz)
    p.moving=travelled>.0001
    walkTime+=travelled;stepTime-=dt
    if(p.moving&&stepTime<=0){mix.footstep(p,p.crouching?.26:1,p.running?1.14:1);stepTime=p.crouching?.76:p.running?.31:.5}
  }
  const opened=roomUpdate(dt,clock,p,still,preview)
  if(opened&&!preview)hunt.doorNoise(opened)
  if(preview){toastTime-=dt;mix.step(clock,p,yaw,hunt);return}
  hunt.openDoor??=b=>{
    if(!roomUpdate.toggle(b))return false
    mix.play('door',0,Math.max(0,1-distance(p.x,p.z,b)/16))
    navStage=-1;routeKey=''
    return true
  }
  hunt.humDuration=mix.humDuration()
  const dead=hunt.update(dt,p,stage,mask,g=>{
    if(g===hunt.girls[0]){
      const dx=g.x-p.x,dz=g.z-p.z
      return dx*Math.sin(yaw)-dz*Math.cos(yaw)>=Math.hypot(dx,dz)*Math.SQRT1_2
    }
    const q=new T.Vector3(g.x,1.4,g.z).project(camera)
    return Math.abs(q.x)<=1&&Math.abs(q.y)<=1&&Math.abs(q.z)<=1
  })
  if(dead){mix.caught(dead.includes('第三拍')||dead.includes('青蒸')?'Qing':dead.includes('灰圈')||dead.includes('老周')||dead.includes('礼盒')?'Zhou':'Jane');sound.alarm(3);el('slats').hidden=true;dread.die(dead,still);panel('lost',dead);return}
  dread.step(dt,clock,p,stage,mask,hunt,yaw,still)
  mix.step(clock,p,yaw,hunt)
  const cue=hunt.warning
  const hunter=hunt.girls[0]
  const tail=hunt.girls[1]
  following-=dt
  if(tail.visible&&tail.action==='walk'&&!p.hidden&&following<=0){
    const gap=Math.hypot(tail.x-p.x,tail.z-p.z)
    if(gap<13)mix.ghostStep(4,((tail.x-p.x)*Math.cos(yaw)+(tail.z-p.z)*Math.sin(yaw))/Math.max(1,gap),.76*(1-gap/13))
    following=.63
  }
  boots-=dt
  if(boots<=0 && hunter.visible && ['walk','chase'].includes(hunter.action) && !hunt.freeze){
    const gap=Math.hypot(hunter.x-p.x,hunter.z-p.z)
    boots=hunter.action==='chase'?.26:.59
    if(gap<15){
      const volume=(1-gap/15)*(p.hidden?.11:.27)
      const pan=((hunter.x-p.x)*Math.cos(yaw)+(hunter.z-p.z)*Math.sin(yaw))/Math.max(1,gap)
      mix.ghostStep(3,pan,volume*3.2,hunter.action==='chase'?1.17:.94)
    }
  }
  if(cue!==lastCue){
    el('shade').classList.toggle('danger',hunter.action==='chase'||hunter.action==='warn'||hunt.freeze)
    if(cue.includes('进柜了'))sound.hit(77,.4,.22)
    lastCue=cue
  }
  toastTime-=dt
}
function label(node:Element,value:string){
  if(node.textContent!==value)node.textContent=value
}
function updateUI(){
  if(inspecting)return
  if(arrival){
    const [line,start,end]=clock<opening.notice?['我在哪里？',opening.first,opening.notice-.25] as const:
      pickingUp()?['这是什么...好孩子任务清单?',opening.notice+1,opening.read+.4] as const:
      clock<opening.dark?['有人吗？',opening.call,opening.dark] as const:
      [hasLamp()?'':'好暗啊...四周会有什么照明工具吗？',opening.dark,opening.end] as const
    const memory=el('memory')
    label(memory,clock>=start&&clock<end?caption(line):'')
    memory.style.opacity=String(T.MathUtils.smoothstep(Math.min(clock-start,end-clock),0,.48))
    if(pickingUp())return
  }
  el('drink').hidden=!pack?.drinkUnlocked
  if(pack){
    const s=pack.state
    const percent=Math.ceil(s.charge)
    el('level').style.clipPath='inset(0 '+(preview?0:100-s.charge)+'% 0 0)'
    el('power').classList.toggle('low',percent<=20)
    label(el('reserve'),'× '+s.cells)
    label(el('cans'),'× '+s.sodas)
    el('drink').style.setProperty('--boost',s.boost*20+'%')
  }
  const item=focusItem()
  const action=p.hidden?(night?'离开衣柜':'离开藏柜'):item?.label
  const translated=action?.startsWith('查看')?caption('查看{title}').replace('{title}',()=>action.slice(2)):caption(action??'')
  if(hintLeft<=0&&upcoming.length){hint=upcoming.shift()!;hintLeft=4.7}
  const text=translated?.replace(/^\s*\[\s*E\s*\]\s*/i,'').trim()||action||''
  const teaching=!text&&hintLeft>0&&!hunt.warning
  label(prompt,text||(teaching?caption(hint):''))
  prompt.classList.toggle('teaching',teaching)
  el('dot').hidden=p.hidden
  el('dot').classList.toggle('near',!!item)
  prompt.classList.toggle('door',item?.bit===-1)
  prompt.classList.toggle('pickup',item?.bit===-2||preview&&!!item)
  if(touch){
    const button=el('use') as HTMLButtonElement
    button.disabled=!text||hunt.freeze
    button.setAttribute('aria-label',text||'互动')
  }
  ;(el('list') as HTMLButtonElement).disabled=p.hidden
  ;(el('flash') as HTMLButtonElement).disabled=p.hidden||!hasLamp()
  const alert=el('warning')
  const safe=hunt.warning.startsWith('通过')||hunt.warning.includes('追丢')
  alert.hidden=!hunt.beats
  alert.classList.toggle('safe',safe)
  const beats=hunt.beats
  el('beats').hidden=!beats
  if(beats)for(let j=0;j<3;j++)el('beats').children[j].classList.toggle('on',j<beats)
  const smoke=hunt.girls[2]
  el('thought').hidden=!hunt.thought
  label(el('thought'),caption(hunt.thought))
  label(status,caption(hunt.freeze?'停步':beats?['三','二','一'][beats-1]:''))
  // Jane can spot the player the moment the first door opens.
  toast.hidden=toastTime<=0 || (!!hunt.warning&&!crouchSubtitle) || p.hidden
  label(el('count'),flags.filter(f=>(mask&f)===f).length+' / 6')
  const room=p.x<doors[0]?0:p.x<doors[1]?1:2
  el('compass').hidden=p.hidden
  if(p.hidden)return
  if(pack&&!pack.state.hasLamp&&p.z>17&&p.x>-16.5&&p.x<-8.5){
    const lamp=pack.lamp.box
    compass.style.transform='rotate('+(Math.atan2(lamp.x-p.x,p.z-lamp.z)-yaw)+'rad)'
    return
  }
  let dest:typeof items[number]|undefined,closest=Infinity
  for(const i of items){
    if(!i.bit||i.bit===64||i.zone>stage||!ready(i.bit,mask))continue
    const d=distance(p.x,p.z,i.box)
    if(d<closest){dest=i;closest=d}
  }
  if(dest){
    const door=room<dest.zone
    const wing=wings(night).find(r=>Math.abs(dest!.box.x-r.x)<r.w/2&&dest!.box.z*r.s>Math.abs(r.z))
    const entrances=wing?sideDoors.filter(d=>d.z===wing.z&&(d.x===wing.a||d.x===wing.b)):[]
    const entrance=entrances.some(d=>d.kind==='opened')?undefined:entrances.sort((a,b)=>distance(p.x,p.z,a)-distance(p.x,p.z,b))[0]
    const target=door?{x:doors[room]+.6,z:0,w:0,d:0,kind:'exit'}:entrance??dest.box
    if(navStage!==stage){nav.rebuild(night?boxes:boxes.filter(b=>b.kind!=='door'),stage);navStage=stage}
    const key=room+'-'+dest.bit+'-'+target.x+'-'+(night&&smoke.visible?smoke.z:0)
    if(routeKey!==key||Math.hypot(origin.x-p.x,origin.z-p.z)>.31){
      routeKey=key
      origin.x=p.x;origin.z=p.z
      waypoint=nav.bearing(origin,target,night&&smoke.visible?smoke:undefined)
    }
    const focus=closest<1.56?dest.box:waypoint
    compass.style.transform='rotate('+(Math.atan2(focus.x-p.x,p.z-focus.z)-yaw)+'rad)'
  }
}
receipt.onload=()=>{resizeNeeded=true}
spawn(read());panel('intro')
// Autoplay can be blocked on a fresh page. Resume the already loaded
// score on the first allowed gesture, even on a settings or controls page.
function unlockAudio(){
  if(sound.ctx?.state!=='running')sound.start()
  if(sound.ctx?.state==='running'){
    for(const type of ['pointerdown','pointerup','keydown'])window.removeEventListener(type,unlockAudio,true)
  }
}
for(const type of ['pointerdown','pointerup','keydown'])window.addEventListener(type,unlockAudio,true)
let last=performance.now(),acc=0
let sprint=0
function draw(now:number){
  const dt=Math.min(.12,(now-last)/1000);last=now
  elapsed+=dt
  if(reading)holdTime+=dt
  const toward=(v:number,d:number,rate:number)=>still?d:v+T.MathUtils.clamp(d-v,-dt*rate,dt*rate)
  const ease=(v:number)=>v*v*(3-2*v)
  // The wrist follows the gaze down. On closing, the paper leaves before
  // the eyes settle on the room again. Never overwrite the player's aim.
  const raising=reading&&(still||holdTime>.055)
  const oldLift=lift,oldLower=lower
  lower=toward(lower,reading?1:0,reading?3:3.4)
  lift=toward(lift,raising?1:0,reading?2.5:3.3)
  const changing=oldLift!==lift||oldLower!==lower
  if(mode==='active'){
    if(inspecting&&transcript.hidden)reader.draw()
    if(!inspecting)acc+=dt
    while(!inspecting&&acc>=1/60 && mode==='active'){simulate(1/60);acc-=1/60}
    if(mode==='active'&&!battling){
      updateUI()
      if(!inspecting&&prompt.classList.contains('teaching'))hintLeft-=dt
    }
  }else if(mode!=='intro'&&frame>2 && canvas.width>0 && !resizeNeeded&&!dread.dying&&!changing){return}
  resizeNeeded=false
  if(battling&&arena){
    arena.render(camera.aspect,dt,still)
    const f=arena.state
    cameraFeed(arena.scene,arena.eye,elapsed,dt,hunt,0,0,still)
    frame++
    window.__THREE_GAME_DIAGNOSTICS__={frame,elapsed:f.time,score:f.maxLife-f.life,targetScore:f.maxLife,complete:mode==='won',
      shot:{mode,hidden:false,lift:0,inclination:0,pressure:0,lit:false,assist,boss:f.life,hp:f.hp,phase:f.state},mix:mix.stats(),player:{position:{x:f.player.x,y:0,z:f.player.z},speed:0},
      renderer:{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures},
      canvas:{width:canvas.width,height:canvas.height,clientWidth:innerWidth,clientHeight:innerHeight,dpr:devicePixelRatio}}
    return
  }
  sprint+=((!still&&p.running&&p.moving?1:0)-sprint)*(1-Math.exp(-dt*10))
  const fov=68+(still?0:sprint*3)
  if(Math.abs(fov-camera.fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}
  const pickup=pickingUp()&&mode!=='intro'
  const beat=(from:number,to:number)=>T.MathUtils.smoothstep(clock,from,to)
  // Open partway twice before focussing. Game time freezes the blink on pause.
  eyelids.hidden=!pickup||clock>=opening.first
  if(!eyelids.hidden){
    const gap=still?beat(.35,opening.wake):
      .32*beat(.35,1.22)*(1-beat(1.22,1.5))+
      .68*beat(1.55,2.32)*(1-beat(2.32,2.58))+beat(2.61,opening.first)
    eyelids.style.setProperty('--gap',(still?150:1+gap*106)+'%')
    eyelids.style.setProperty('--dark',String(still?1-gap:1-T.MathUtils.smoothstep(gap,0,.38)))
    eyelids.style.opacity=String(1-T.MathUtils.smoothstep(gap,.75,1))
  }
  const waking=pickup&&!still?1-beat(opening.wake,opening.stand):0
  // Lean over the paper before reaching. Let the hand bring it close
  // before the player straightens so the sheet never retreats mid-lift.
  const bend=!pickup?0:still?Number(clock>=opening.notice&&clock<opening.read):
    beat(opening.notice-.52,opening.reach+.35)*(1-beat(opening.read-.12,opening.fold-.18))
  camera.position.set(p.x-.35*bend,1.6-1.42*waking-1.15*bend+(still?0:Math.sin(walkTime*4)*.018),p.z+.12*waking-.42*bend)
  const gaze=Math.max(-1.43,pitch-.19)
  const inclination=T.MathUtils.lerp(pitch,gaze,ease(lower))
  camera.rotation.set(inclination-.13*waking-.61*bend,-yaw+.48*bend,
    -.48*waking-.035*ease(lift),'YXZ')
  crouchDepth=toward(crouchDepth,p.crouching&&!p.hidden?1:0,5)
  camera.position.y-=.075*ease(lower)+.62*ease(crouchDepth)
  if(mode==='intro'){ // Keep the lit tree clear of menu labels.
    camera.position.set(night?-2.9:-3.35,1.49,night?6:7.7)
    camera.rotation.set(-.03,.026+(still?0:.041*Math.sin(elapsed*.15)),.026,'YXZ')
  }
  torch.position.copy(camera.position)
  torch.intensity=.11*lower+.074
  const strength=pack&&lit&&!preview?beamStrength(pack.state.charge,pack.state.cells,still):1
  const raise=still?1:beat(lampPickedAt,lampPickedAt+.34)
  light(lit&&!dread.dark,hasLamp()&&(mode==='active'||reading)&&!p.hidden,walkTime,p.moving,clock,still,dt,strength,raise)
  if(mode!=='active')roomUpdate(0,clock,p,still,preview)
  world(mode==='intro'?elapsed:clock,stage,mask,hunt.beats/3)
  const rattle=hunt.giftBell?Math.max(0,hunt.giftWait-1.42):0
  actors(clock,hunt.girls,hunt.reach,hunt.giftTime,rattle*.094*Math.sin(41*(2-hunt.giftWait)),p.hidden?cabinetAngle:undefined)
  labels(clock,mask,stage,p.x,p.z,still)
  dread.draw(dt,mode,clock,still)
  const pressure=cameraFeed(scene,camera,elapsed,dt,hunt,p.x,p.z,still,pickup?()=>{
    sheet.pickup(renderer,camera,floorNote,mask,beat(opening.reach,opening.grip),
      beat(opening.grip,opening.read),(.34*beat(opening.read-.12,opening.fold-.18)+.66*beat(opening.fold-.18,opening.call)),still)
  }:lift>0?()=>{
    sheet.draw(renderer,camera.aspect,ease(lift),false,mask,elapsed,still,lit&&!dread.dark,p.moving?walkTime:0)
  }:undefined)
  frame++
  const info=renderer.info
  window.__THREE_GAME_DIAGNOSTICS__={
    shot:{hidden:p.hidden,lift,inclination,pressure,lit,mode,assist},mix:mix.stats(),
    frame,elapsed:clock,score:flags.filter(f=>(mask&f)===f).length,targetScore:6,complete:mode==='won',
    player:{position:{x:p.x,y:1.6,z:p.z},speed:p.moving?moveSpeed():0},
    renderer:{calls:info.render.calls,triangles:info.render.triangles,geometries:info.memory.geometries,textures:info.memory.textures},
    canvas:{width:canvas.width,height:canvas.height,clientWidth:innerWidth,clientHeight:innerHeight,dpr:devicePixelRatio}
  }
}
window.addEventListener('resize',()=>{resizeNeeded=true})
renderer.setAnimationLoop(draw)
