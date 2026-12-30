import * as T from 'three'
import {defaults,original,defaultName,keys,effects,preset,encodeGrade,parseGrade,savedGrade,penanceStrength,type Key} from './grade'
import {tape} from './tape'
import {keepsakes} from './keepsakes'
import {suites,bays} from './plant'
import {wings} from './annex'
import {sideRooms} from './side-rooms'
import {createWorld} from './world'
import {createManor} from './manor'
import {boxes as warehouse} from './factory'
import {boxes as estate} from './estate'
import {createActors} from './actors'
import {createHaunts} from './haunts'
import {parcels} from './parcels'
import {rites} from './rites'
import {Hunt} from './hunt'
import {inspectionLight} from './lantern'

const $=(id:string)=>document.getElementById(id) as HTMLInputElement
const grade={...defaults},compare={cut:0}
const canvas=document.querySelector('canvas')!
const renderer=new T.WebGLRenderer({canvas,antialias:false})
const render=tape(renderer,grade,compare)
const slot='HappySanta.lab.3'
const shot=document.querySelector<HTMLSelectElement>('#shot')!
function make(night:boolean){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.055,65)
  scene.background=new T.Color(0x151522)
  scene.fog=new T.FogExp2(0x090d14,.056)
  const world=night?createManor(scene,estate):createWorld(scene,warehouse)
  const rooms=sideRooms(scene,(night?estate:warehouse).filter(b=>b.kind==='door'),night)
  if(!night)keepsakes(scene).reset()
  const actors=night?createHaunts(scene):createActors(scene)
  const items=night?rites(scene):parcels(scene)
  const h=new Hunt(night?estate:warehouse)
  const torch=new T.PointLight(0x919da7,.074,3,.98)
  scene.add(torch,camera)
  return {scene,camera,rooms,actors,h,world,items,torch,light:inspectionLight(camera)}
}
import {heldPaper} from './paper'
import paperURL from './holiday.webp?inline'
import {paperFibre} from './printworks'
const receipt=new Image()
receipt.onload=()=>{dirty=true}
receipt.src=paperURL
paperFibre()
const sheets=[heldPaper(false,receipt),heldPaper(true,receipt)]
const factory=make(false)
let other:ReturnType<typeof make>|undefined
let focus=factory
const views=[[0,10,0],[40,0,Math.PI/2],[67,-10,Math.PI/2],[0,7,0],[16,0,Math.PI/2],[43,6,Math.PI/2]]
const plantViews=[...suites,...bays]
for(const {label,x,z,tx,tz} of plantViews){
  views.push([x,z,Math.atan2(tx-x,z-tz)])
  shot.add(new Option('工厂 · '+label))
}
for(const wing of wings(true)){
  const {x,z,s,w,d,label}=wing
  const dx=w/2-1.6
  views.push([x+dx,z+s*d*.52,Math.atan2(-dx,-s*.16*d)])
  shot.add(new Option('纸嫁夜'+' · '+label))
}
let x=0,z=10,facing=0,yaw=0,pitch=-.04,angle=68,t=0,last=0
const flags:Record<string,boolean>={sheet:false,detail:false,actor:true,lit:true,stress:false,atonement:false,freeze:false}
let dirty=true
function camera(){
  const idx=shot.selectedIndex
  focus=(idx<3||(idx>=6&&idx<6+plantViews.length))?factory:(other??=make(true))
  ;[x,z,facing]=views[idx]
  yaw=facing;pitch=-.04;angle=68;dirty=true
}
shot.onchange=camera
function showPenance(on:boolean){
  flags.atonement=on
  $('atonement').setAttribute('aria-pressed',String(on))
  $('countdown').hidden=!on
  $('aim').hidden=!on
  dirty=true
}
$('elapsed').oninput=()=>{
  $('remaining').textContent='剩余 '+(60-Number($('elapsed').value))+' 秒'
  dirty=true
}
for(const k in flags){
  const update=()=>{$(k).setAttribute('aria-pressed',String(flags[k]));dirty=true}
  $(k).onclick=()=>{
    flags[k]=!flags[k]
    if(k==='atonement'){
      showPenance(flags[k])
      if(flags[k])$('sliders').scrollTop=$('sliders').scrollHeight
    }
    if(k==='detail'&&flags.detail){flags.sheet=true;$('sheet').setAttribute('aria-pressed','true')}
    if(k==='sheet'&&!flags.sheet){flags.detail=false;$('detail').setAttribute('aria-pressed','false')}
    update()
  }
  update()
}
function paint(now:number){
  const dt=Math.min(.1,(now-last)/1000);last=now
  if(flags.freeze&&!dirty)return
  if(!flags.freeze)t+=dt
  dirty=false
  const {camera:eye,scene,world,actors,items,torch,light,h}=focus
  eye.aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight)
  eye.fov=angle;eye.updateProjectionMatrix()
  eye.position.set(x,1.6,z);eye.rotation.set(pitch,-yaw,0,'YXZ')
  torch.position.copy(eye.position)
  light(flags.lit,true,0,false,t,false,dt)
  const view=shot.selectedIndex
  const stage=plantViews[view-6]?.stage??(view>=6?(view-6-plantViews.length)%3:view%3),mask=[0,3,31][stage]
  const index=flags.stress?0:stage
  h.girls.forEach((g,i)=>{
    g.visible=i===index&&flags.actor&&(shot.selectedIndex<6||flags.stress)
    const dist=flags.stress?1.75:3.65
    g.x=x+Math.sin(facing)*dist;g.z=z-Math.cos(facing)*dist
    g.yaw=-facing
    g.action=flags.stress&&i===0?'chase':'idle'
  })
  focus.rooms(dt,t,{x,z},flags.freeze)
  world(t,stage,mask,0);actors(t,h.girls);items(t,mask,stage,x,z,flags.freeze)
  render(scene,eye,t,flags.freeze?1:dt,h,x,z,false,flags.sheet?()=>sheets[Number(focus!==factory)].draw(renderer,eye.aspect,1,flags.detail,mask,t,flags.freeze,flags.lit,0):undefined,
    flags.atonement?penanceStrength(60-Number($('elapsed').value)):0,$('aim'))
}
function resize(){
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight)
  const s=Math.min(devicePixelRatio,1.5,Math.sqrt(2600000/w/h))
  renderer.setSize(Math.floor(w*s),Math.floor(h*s),false);dirty=true
}
new ResizeObserver(resize).observe(canvas)
resize();renderer.setAnimationLoop(paint)
T.DefaultLoadingManager.onLoad=()=>{dirty=true}
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
canvas.onpointermove=e=>{
  if(!canvas.hasPointerCapture(e.pointerId))return
  yaw-=e.movementX*.005;pitch=T.MathUtils.clamp(pitch+e.movementY*.005,-1.4,1.4);dirty=true
}
canvas.ondblclick=camera
canvas.onwheel=e=>{angle=T.MathUtils.clamp(angle+e.deltaY*.035,25,94);dirty=true}
$('cut').oninput=()=>{
  compare.cut=Number($('cut').value)*.01;dirty=true
  $('divider').hidden=compare.cut===0||compare.cut===1
  $('divider').style.left=$('cut').value+'%'
}
function refresh(msg='已更新预览'){
  dirty=true
  for(const k of keys)$('r-'+k).value=$('n-'+k).value=String(grade[k])
  $('msg').textContent=msg
  try{localStorage.setItem(slot,encodeGrade(grade))}catch{}
}
const sections:Partial<Record<Key,string>>={exposure:'色调',edge:'显像管与录像带',pixel:'像素与印刷',glow:'光学与遭遇',warp:'老潘 · 赎罪'}
$('sliders').innerHTML=keys.map(k=>{
  const [name,min,max]=effects[k]
  return (sections[k]?'<h3>'+sections[k]+'</h3>':'')+'<div class="row"><span id="l-'+k+'">'+name+'</span>'+
    ['r','n'].map((prefix,i)=>'<input aria-label="'+name+'" type="'+(i?'number':'range')+'" min="'+min+'" max="'+max+'" id="'+prefix+'-'+k+'">').join('')+'</div>'
}).join('')
for(const k of keys){
  const [,min,max]=effects[k]
  const update=(v:number)=>{
    if(k==='paperPixel'||k==='paperStyle'){flags.sheet=true;$('sheet').setAttribute('aria-pressed','true')}
    if(k==='warp'||k==='spread'||k==='pulse')showPenance(true)
    grade[k]=T.MathUtils.clamp(Math.round(v),min,max);$('preset').value=''
    refresh('自定义效果已生效 · 双击参数名称还原')
  }
  $('r-'+k).oninput=()=>update(Number($('r-'+k).value))
  $('n-'+k).onchange=()=>update(Number($('n-'+k).value))
  $('l-'+k).ondblclick=()=>update(defaults[k])
}
$('preset').innerHTML='<option value="" disabled>自定义</option>'+Object.keys(preset).map(n=>'<option>'+n+'</option>').join('')
$('preset').onchange=()=>{Object.assign(grade,original,preset[$('preset').value]);refresh('可在预设基础上继续微调。')}
$('clear').onclick=()=>{Object.assign(grade,defaults);$('preset').value=defaultName;refresh('已恢复游戏默认参数')}
$('load').onclick=()=>$('file').click()
$('file').onchange=async()=>{
  const file=$('file').files?.[0];if(!file)return
  try{Object.assign(grade,parseGrade(await file.text()));$('preset').value='';refresh('已载入 '+file.name)}
  catch{$('msg').textContent='无法识别这份画面配置。'}
  $('file').value=''
}
$('export').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([encodeGrade(grade)],{type:'application/json'}))
  a.download='HappySanta-grade.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  $('msg').textContent='在联机候场室或暂停菜单点「导入画面」即可使用。'
}
$('preset').value=defaultName
try{
  const latest=localStorage.getItem(slot)
  const current=latest??localStorage.getItem('HappySanta.lab.2')
  const draft=current??localStorage.getItem('HappySanta.lab.1')
  if(draft){
    const saved=savedGrade(draft,latest===null)
    const former=keys.every(k=>saved[k]===(k==='pixel'?30:defaults[k]))
    if(current||(!former&&!keys.every(k=>saved[k]===original[k])))Object.assign(grade,saved)
    $('preset').value=keys.every(k=>grade[k]===defaults[k])?defaultName:''
  }
}catch{}
refresh('拖动滑杆即时预览，双击参数名称还原单项。')
