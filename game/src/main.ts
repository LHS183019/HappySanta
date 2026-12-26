import './styles.css'
import * as T from 'three'
import { distance, flags, open, ready } from './factory'
import * as factory from './factory'
import * as estate from './estate'
import { createManor } from './manor'
import { createHaunts } from './haunts'
import { rites } from './rites'
import { fright } from './fright'
import { createActors } from './actors'
import { createWorld } from './world'
import { Hunt, Floor, blocked } from './hunt'
import { Foley } from './foley'
import { parcels } from './parcels'
import { inspectionLight } from './lantern'
import { paperFibre } from './printworks'
import { tape } from './tape'
import { mixer } from './mixer'
import { heldPaper } from './paper'

const el=(id:string)=>document.getElementById(id)!
const canvas=el('game-canvas') as HTMLCanvasElement
const night=location.hash==='#manor'||(location.hash!=='#factory'&&document.body.dataset.start==='manor')
const {boxes,items,jobs,notes}=night?estate:factory
const doors=night?[12,36]:factory.doors
const zones=night?['花轿堂','旧戏台','沉灯渡']:['包装大厅','货架库','装车站']
if(night){
  document.body.classList.add('night')
  document.title='纸嫁夜 · 中国篇'
  canvas.setAttribute('aria-label','第一人称民俗恐怖游戏 · 纸嫁夜')
  el('chapter').textContent='返回圣诞工厂　→'
  document.querySelector('.head')!.innerHTML='<em>囍</em><div>沈 宅<small>婚　仪　簿</small></div><span>岁末 · 子时<b>生人一位</b></span>'
  document.querySelector('.receipt')!.innerHTML='沈 宅　／　婚 书 <span>丙字 · 第四人</span>'
  document.querySelector('.trail')!.textContent='忌　回　头'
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
const actors=night?createHaunts(scene):createActors(scene)
const labels=night?rites(scene):parcels(scene)
const sound=new Foley()
const dread=fright(scene,camera,sound,night,boxes)
const torch=new T.PointLight(0x919da7,.085,3,.98)
scene.add(torch,camera)
const light=inspectionLight(camera)
const cameraFeed=tape(renderer)
const sheet=heldPaper(night)
const mix=mixer(sound,night)
let assist=false
let lift=0,lower=0,flip=0,reverse=false,menu=true,elapsed=0
let reading=false,lookDown=false,holdTime=0
paperFibre()
const nav=new Floor()
let navStage=-1,routeKey='',waypoint={x:0,z:0},origin={x:0,z:0}
let lit=true,still=matchMedia('(prefers-reduced-motion: reduce)').matches
try{
  still=localStorage.getItem('santa-motion')===null?still:localStorage.getItem('santa-motion')==='off'
  sound.muted=localStorage.getItem('santa-mute')==='on'
  assist=localStorage.getItem('santa-help')==='on'
}catch{/* Private mode */}
const touch=matchMedia('(pointer:coarse)').matches
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  const scale=Math.min(1,(touch?380:540)/innerHeight,1100/innerWidth)
  renderer.setSize(Math.floor(innerWidth*scale),Math.floor(innerHeight*scale),false)
}
resize()
window.addEventListener('resize',resize)

let hunt=new Hunt(boxes)
let mask=0,stage=0,clock=0,frame=0,toastTime=0,walkTime=0,stepTime=0
let mode:'intro'|'active'|'list'|'pause'|'lost'|'won'='intro'
let yaw=0,pitch=-.04,stickX=0,stickY=0,stickId=-1,lookId=-1,lastX=0,lastY=0
const keys=new Set<string>()
const p={x:0,z:7,hidden:false,moving:false,running:false}
const stick=el('touch-stick')
const knob=stick.firstElementChild as HTMLElement
const status=el('cue')
const prompt=el('prompt')
const hud=el('hud')
const guide=el('objective')
const compass=el('compass').firstElementChild as SVGSVGElement
const toast=el('toast')
const overlay=el('overlay')
const result=el('outcome')
const go=el('go')
let hadLock=false
let lastCue='',boots=0
let cabinetAngle=0
const slot=night?'happy-santa-manor-v1':'happy-santa-mvp-v1'
function save(v:number){
  try{localStorage.setItem(slot,String(v))}catch{/* session checkpoint is still in memory */}
}
function read(){
  try{const n=Number(localStorage.getItem(slot));return n===1||n===2?n:0}catch{return 0}
}
function resetInput(){
  keys.clear()
  lookId=stickId=-1
  stickX=stickY=0
  knob.style.transform=''
  stick.classList.remove('sprint')
  p.running=p.moving=false
}
function spawn(at:number){
  dread.reset(at)
  mix.reset()
  mask=[0,3,31][at];stage=at
  const start=night?{x:[0,13.4,37.4][at],z:at?0:7}:factory.spawns[at]
  p.x=start.x;p.z=start.z
  yaw=at?Math.PI/2:0;pitch=-.04
  p.hidden=false
  walkTime=stepTime=toastTime=clock=0
  hunt=new Hunt(boxes)
  lastCue='';boots=0;routeKey=''
  lit=true
  el('flash').setAttribute('aria-pressed','true')
  el('shade').classList.remove('danger')
  resetInput()
  el('slats').hidden=true
  status.textContent=toast.textContent=prompt.textContent=''
}
const instructions=touch?'左手移动，推到底奔跑　·　右手转头<br>靠近后点互动　·　点纸签看清单':'<kbd>WASD</kbd> 移动　鼠标转头　<kbd>Shift</kbd> 跑<br><kbd>E</kbd> 互动 / 躲藏　<kbd>Q</kbd> 清单　<kbd>F</kbd> 手电　<kbd>Esc</kbd> 暂停'
function panel(next:typeof mode,reason=''){
  resizeNeeded=true
  const wasReading=reading
  mode=next;resetInput()
  reading=next==='intro'||next==='list'||next==='pause'
  menu=next!=='list';lookDown=next==='intro'
  if(!wasReading)holdTime=0
  reverse=false
  if(!reading)lift=lower=flip=0
  overlay.dataset.mode=mode
  overlay.hidden=false;hud.hidden=true
  if(document.pointerLockElement)document.exitPointerLock()
  hadLock=false
  const end=mode==='lost'||mode==='won'
  el('back').hidden=end||mode==='intro'
  el('back').textContent='翻面'
  document.querySelector('h1')!.textContent=night?'纸 嫁 夜':'Good Kids TODOs'
  result.hidden=!end;el('paper').hidden=end
  el('controls').innerHTML=end?'':instructions
  if(next==='list')el('controls').innerHTML=''
  if(end){
    const won=mode==='won'
    el('stamp').textContent=won?'签 收':'退 件'
    result.querySelector('h2')!.textContent=won?(mask&64?'不再投递':'已送达家门'):'你没能离开工厂'
    result.querySelector('p')!.textContent=won?(mask&64?'三道脚印停在门外。打孔机空响了一声。':'门缝里，滑进一张印着明年日期的空白清单。'):reason
    if(night){
      el('stamp').textContent=won?(mask&64?'断 契':'礼 成'):'留 客'
      result.querySelector('h2')!.textContent=won?(mask&64?'只有你上了岸':'船里多了一双鞋'):'你成了第四个纸人'
      result.querySelector('p')!.textContent=won?(mask&64?'婚书化成灰。天亮后，河面漂过三件空嫁衣。':'上岸时，脚下响了两声铃。你低下头，绣花鞋已经穿在了自己脚上。'):reason.replace('老三','新娘')
    }
    go.textContent=won?'再玩一局　↵':'从本区重试　↵'
  }else{
    el('rows').innerHTML=jobs.map((job,i)=>{
      const f=flags[i],done=(mask&f)===f
      return '<div class="row '+(done?'done':'')+'"><b>'+(night?'壹壹贰贰叁叁':'AABBCC')[i]+'</b><i>'+(done?'✓':'')+'</i>'+job+(i===2?'<strong>'+(Number(!!(mask&4))+Number(!!(mask&8)))+'/2</strong>':'')+'</div>'
    }).join('')
    go.textContent=mode==='intro'?(stage?'继续夜班　↵':'收起清单　↵'):'继续游戏　↵'
    el('motto').textContent=stage===1?'三声木拍后停步，听到「通过」再走。':stage===2?'烟灰封路时，绕到货箱另一侧。':'好孩子要在指定的位置等人来领。'
    if(night){
      if(mode==='intro')go.textContent=stage?'继续赴宴　↵':'推 门 入 宅　↵'
      el('motto').textContent=['看住纸人。你一转身，它就会走。','三拍停步，等台上的人放行。','纸钱落在桥上时，换另一条路。'][stage]
    }
    if(mode==='intro'&&stage){
      el('controls').innerHTML+='<button id="fresh">从头开始</button>'
      el('fresh').onclick=()=>{if(confirm('要清除本次任务进度吗？')){save(0);spawn(0);panel('intro')}}
    }
  }
  if(next==='list')mix.play('paper')
  mix.hush()
  if(next==='pause'||next==='intro')void sound.ctx?.suspend()
}
function lock(){
  if(!touch && !document.pointerLockElement && canvas.requestPointerLock){
    try{canvas.requestPointerLock()?.catch(()=>{})}catch{/* drag and arrow keys remain available */}
  }
}
function play(){
  if(mode==='lost')spawn(stage)
  if(mode==='won')spawn(0)
  if(mode==='active')return
  const paperWasUp=reading
  reading=false
  resetInput()
  mode='active';overlay.hidden=true;hud.hidden=false
  updateUI()
  sound.start();mix.start()
  if(paperWasUp)mix.play('paper',-.32,.85,1.08)
  sound.click();lock()
}
function message(s:string){
  toastTime=5;toast.textContent=s
}
function focusItem(){
  if(p.hidden||hunt.freeze)return undefined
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
  if(mode!=='active'||hunt.freeze)return
  const item=focusItem()
  if(!p.hidden&&!item)return
  sound.click()
  if(p.hidden||item!.bit===0){
    p.hidden=!p.hidden
    mix.play('hinge',0,.8,p.hidden?.86:1.15)
    if(p.hidden){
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
  mix.play([2,16,32].includes(item!.bit)?'press':'paper',0,.81)
  el('list').classList.remove('hit')
  void el('list').offsetWidth
  el('list').classList.add('hit')
  if(item!.bit===128){
    save(0);panel('won');return
  }
  if(item!.bit===2||item!.bit===16){stage++;save(stage)}
  if(item!.bit===1)sound.alarm(0)
  dread.take(item!.bit,clock)
  message(notes[item!.bit])
}

go.onclick=play
el('back').onclick=()=>{
  resizeNeeded=true
  mix.play('paper',-.2,.87)
  if(el('back').textContent==='正面'){panel(mode);return}
  reverse=true
  el('back').textContent='正面'
  document.querySelector('h1')!.textContent=night?'残 页':'夜班存根'
  const bits=[1,2,4,8,16,32,64].filter(bit=>bit&mask)
  el('rows').innerHTML=bits.length?bits.map(bit=>'<div class="fragment">'+notes[bit]+'</div>').join(''):'<p>纸上只有一行铅笔字。<br>绕过大厅的树，去后面的备件台。</p>'
  el('motto').textContent='双铃躲藏　·　三拍停步　·　落灰绕路'
  if(night&&!bits.length)el('rows').innerHTML='<p>喜帖背面，指甲划出两行字。<br>「鞋在轿后。<br>听见双铃，先绕影壁，再躲进衣柜。」</p>'
}
function settings(){
  sound.volume()
  el('assist').textContent=assist?'引导 开':'引导 关'
  document.body.classList.toggle('guided',assist)
  el('sound').textContent=sound.muted?'声音 关':'声音 开'
  el('steady').textContent=still?'动态 关':'动态 开'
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
  if(p.hidden||mode!=='active')return
  lit=!lit
  sound.click()
  el('flash').setAttribute('aria-pressed',String(lit))
}
el('flash').onclick=toggleLight
el('pause').onclick=()=>panel('pause')
el('list').onclick=()=>panel('list')
el('use').onpointerdown=e=>{e.preventDefault();interact()}
window.addEventListener('keydown',e=>{
  if(e.repeat||mix.dialog.open)return
  if(mode!=='active'){
    if(mode==='list'&&e.code==='KeyE'){el('back').click();return}
    if(mode==='list'&&e.code==='Escape'){play();return}
    if(e.code==='Enter'||((mode==='list'||mode==='pause')&&e.code==='KeyQ')){
      if(e.code==='Enter' && document.activeElement instanceof HTMLButtonElement && document.activeElement!==go)return
      e.preventDefault();play()
    }
    return
  }
  keys.add(e.code)
  if(e.code==='KeyE')interact()
  if(e.code==='KeyF')toggleLight()
  if(e.code==='KeyQ')panel('list')
  if(e.code==='KeyH'){assist=!assist;settings()}
  if(e.code==='Escape')panel('pause')
})
window.addEventListener('keyup',e=>keys.delete(e.code))
function pause(){if(mode==='active')panel('pause')}
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
document.addEventListener('pointerlockchange',()=>{
  if(hadLock&&!document.pointerLockElement)pause()
  hadLock=document.pointerLockElement===canvas
})
function look(dx:number,dy:number,k:number){
  yaw+=dx*k;pitch=T.MathUtils.clamp(pitch-dy*k,-1.25,1.25)
  if(p.hidden){
    yaw=T.MathUtils.clamp(yaw,cabinetAngle-1.15,cabinetAngle+1.15)
    pitch=T.MathUtils.clamp(pitch,-.45,.45)
  }
}
document.addEventListener('mousemove',e=>{
  if(mode==='active'&&document.pointerLockElement===canvas)look(e.movementX,e.movementY,.0024)
})
canvas.onpointerdown=e=>{
  if(mode!=='active')return
  if(e.pointerType==='mouse' && document.pointerLockElement===canvas){
    if(e.button===0)interact()
    return
  }
  if(e.pointerType==='mouse')lock()
  lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(lookId)
}
canvas.onpointermove=e=>{
  if(e.pointerId===lookId&&!document.pointerLockElement){
    look(e.clientX-lastX,e.clientY-lastY,.005)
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
  yaw+=dt*2.35*(held('ArrowRight')-held('ArrowLeft'))
  look(0,held('ArrowDown')-held('ArrowUp'),dt*1.4)
  const sx=held('KeyD')-held('KeyA')+stickX,sy=held('KeyW')-held('KeyS')+stickY
  const len=Math.hypot(sx,sy)
  p.running=keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(stickX,stickY)>.87
  p.moving=!p.hidden&&len>.15
  if(p.moving){
    const speed=(p.running?4.6:2.5)*dt/len
    const x=p.x+(Math.cos(yaw)*sx+Math.sin(yaw)*sy)*speed
    const z=p.z+(Math.sin(yaw)*sx-Math.cos(yaw)*sy)*speed
    const ox=p.x,oz=p.z
    if(free(x,p.z))p.x=x
    if(free(p.x,z))p.z=z
    const travelled=Math.hypot(p.x-ox,p.z-oz)
    p.moving=travelled>.0001
    walkTime+=travelled;stepTime-=dt
    if(p.moving&&stepTime<=0){sound.step();stepTime=p.running?.31:.5}
  }
  const dead=hunt.update(dt,p,stage,mask)
  if(dead){sound.alarm(3);dread.die(clock,still);panel('lost',dead);return}
  dread.step(dt,clock,p,stage,mask,hunt,yaw,still)
  mix.step(clock,p,yaw,hunt)
  const cue=hunt.warning
  const hunter=hunt.girls[0]
  boots-=dt
  if(boots<=0 && hunter.visible && ['walk','chase'].includes(hunter.action) && !hunt.freeze){
    const gap=Math.hypot(hunter.x-p.x,hunter.z-p.z)
    boots=hunter.action==='chase'?.26:.59
    if(gap<15){
      const volume=(1-gap/15)*(p.hidden?.11:.27)
      sound.hit(132,.27,volume,0,false,46)
      sound.hit(1130,.14,volume*.42,.03,true)
    }
  }
  if(cue!==lastCue){
    el('shade').classList.toggle('danger',hunter.action==='chase'||hunter.action==='warn'||hunt.freeze)
    if(cue.includes('进柜了'))sound.hit(77,.4,.22)
    if(cue.startsWith('老大'))sound.hit(560,1.2,.15,0,true)
    lastCue=cue
  }
  toastTime-=dt
}
function label(node:Element,value:string){
  if(node.textContent!==value)node.textContent=value
}
function updateUI(){
  const item=focusItem()
  const text=p.hidden?'离开藏柜':item?.label
  label(prompt,text?(touch?'':'[ E ]  ')+text:'')
  el('dot').classList.toggle('near',!!item)
  if(touch){
    const button=el('use') as HTMLButtonElement
    button.disabled=!text||hunt.freeze
    button.setAttribute('aria-label',text||'互动')
  }
  ;(el('flash') as HTMLButtonElement).disabled=p.hidden
  const alert=el('warning')
  const safe=hunt.warning.startsWith('通过')||hunt.warning.includes('追丢')
  alert.hidden=!hunt.warning
  alert.classList.toggle('safe',safe)
  const beats=hunt.beats
  el('beats').hidden=!beats
  if(beats)for(let j=0;j<3;j++)el('beats').children[j].classList.toggle('on',j<beats)
  const hunter=hunt.girls[0],smoke=hunt.girls[2]
  const showingHunter=hunter.action==='chase'||hunter.action==='warn'
  const threat=smoke.visible?smoke:showingHunter?hunter:undefined
  let bearing=''
  if(threat&&!safe){
    const a=Math.atan2(threat.x-p.x,p.z-threat.z)-yaw
    bearing=['前方','右前','右侧','右后','身后','左后','左侧','左前'][(Math.round(a*4/Math.PI)%8+8)%8]+'　'
  }
  const warning=night?hunt.warning.replace('老三','新娘').replace('老二','戏伶').replace('老大','纸娘').replace('烟囱落灰','桥上飘纸钱').replace('木头人','三拍已落'):hunt.warning
  label(status,bearing+warning)
  toast.hidden=toastTime<=0 || !!hunt.warning || p.hidden
  label(el('count'),flags.filter(f=>(mask&f)===f).length+' / 6')
  const room=p.x<doors[0]?0:p.x<doors[1]?1:2
  label(el('zone'),(night?'壹贰叁':'ABC')[room]+'　'+zones[room])
  el('compass').hidden=p.hidden
  if(p.hidden){label(guide,'已藏身 · 听脚步');return}
  let dest:typeof items[number]|undefined,closest=Infinity
  for(const i of items){
    if(!i.bit||i.bit===64||i.zone>stage||!ready(i.bit,mask))continue
    const d=distance(p.x,p.z,i.box)
    if(d<closest){dest=i;closest=d}
  }
  if(dest){
    const door=room<dest.zone
    const target=door?{x:doors[room]+.6,z:0,w:0,d:0,kind:'exit'}:dest.box
    if(navStage!==stage){nav.rebuild(boxes,stage);navStage=stage}
    const key=room+'-'+dest.bit+'-'+(smoke.visible?smoke.z:0)
    if(routeKey!==key||Math.hypot(origin.x-p.x,origin.z-p.z)>.31){
      routeKey=key
      origin.x=p.x;origin.z=p.z
      waypoint=nav.bearing(origin,target,smoke.visible?smoke:undefined)
    }
    const focus=closest<1.56?dest.box:waypoint
    compass.style.transform='rotate('+(Math.atan2(focus.x-p.x,p.z-focus.z)-yaw)+'rad)'
    const hint=door?'进入'+zones[room+1]:mask===0&&p.z>0?(night?'绕到轿后取绣花鞋':'绕到树后取星灯'):dest.label
    label(guide,hint)
  }
}
let resizeNeeded=true
spawn(read());panel('intro')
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
  const raising=reading&&(still||holdTime>(lookDown?.28:.055))
  const oldLift=lift,oldFlip=flip,oldLower=lower
  lower=toward(lower,reading?1:0,reading?(lookDown?1.14:3):lookDown?1.56:3.4)
  lift=toward(lift,raising?1:0,reading?(lookDown?1.38:2.5):3.3)
  flip=toward(flip,reverse?1:0,3.1)
  const changing=oldLift!==lift||oldFlip!==flip||oldLower!==lower
  if(mode==='active'){
    acc+=dt
    while(acc>=1/60 && mode==='active'){simulate(1/60);acc-=1/60}
    if(mode==='active')updateUI()
  }else if(frame>2 && canvas.width>0 && !resizeNeeded&&!dread.dying&&!changing){return}
  resizeNeeded=false
  sprint+=((!still&&p.running&&p.moving?1:0)-sprint)*(1-Math.exp(-dt*10))
  const fov=68+(still?0:sprint*3)
  if(Math.abs(fov-camera.fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}
  camera.position.set(p.x,1.6+(still?0:Math.sin(walkTime*4)*.018),p.z)
  const gaze=lookDown?-1.46:Math.max(-1.43,pitch-.29)
  const inclination=T.MathUtils.lerp(pitch,gaze,ease(lower))
  camera.rotation.set(inclination,-yaw,-.035*ease(lift),'YXZ')
  camera.position.y-=.075*ease(lower)
  torch.position.copy(camera.position)
  torch.intensity=lower*.68+.074
  light(lit&&!dread.dark,(mode==='active'||reading)&&!p.hidden,walkTime,p.moving,clock,still,dt)
  world(clock,stage,mask,hunt.beats/3)
  actors(clock,hunt.girls)
  labels(clock,mask,stage,p.x,p.z,still)
  dread.draw(dt,mode,clock,still)
  const pressure=cameraFeed(scene,camera,elapsed,dt,hunt,p.x,p.z,still)
  sheet.draw(renderer,camera.aspect,ease(lift),menu,ease(flip),mask,elapsed,still)
  frame++
  const info=renderer.info
  window.__THREE_GAME_DIAGNOSTICS__={
    shot:{lift,flip,inclination,pressure,lit,mode,assist},mix:mix.stats(),
    frame,elapsed:clock,score:flags.filter(f=>(mask&f)===f).length,targetScore:6,complete:mode==='won',
    player:{position:{x:p.x,y:1.6,z:p.z},speed:p.moving?(p.running?4.6:2.5):0},
    renderer:{calls:info.render.calls,triangles:info.render.triangles,geometries:info.memory.geometries,textures:info.memory.textures},
    canvas:{width:canvas.width,height:canvas.height,clientWidth:innerWidth,clientHeight:innerHeight,dpr:devicePixelRatio}
  }
}
window.addEventListener('resize',()=>{resizeNeeded=true})
renderer.setAnimationLoop(draw)
