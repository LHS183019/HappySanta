import * as T from 'three'
import {frog,champion} from './champions'
import {general} from './finale-art'
import {friend} from './films'
import {portraitSurface} from './portrait'
import {stare,surprise,smiling} from './apparitions'
import {portraitSister} from './actors'
import {selectHair} from './sister-face'
import {bride} from './haunts'
import {coatDefault,setCoatRed,fitDefaults,fitSister} from './uniform'
const canvas=document.querySelector('canvas')!
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
const scene=new T.Scene(),eye=new T.PerspectiveCamera(32,1,.03,35)
scene.add(new T.HemisphereLight(0xfff3e4,0x9b8c87,1.8))
const key=new T.DirectionalLight(0xffede1,1.36)
key.position.set(-2,3,4)
scene.add(key)
const sisters=[0,1,2].map(portraitSister)
const weapon=frog()
const fighters=[champion('bull').root,champion('sigma').root,weapon.root]
weapon.root.position.y=.96
const models=([0,1,2] as const).map(i=>[sisters[i].root,bride(i),fighters[i]])
for(const pair of models)scene.add(...pair)
const generalModel=general()
generalModel.arms[0].shoulder.rotation.x=-1.09
const alumni=[generalModel.root,...[0,1,2].map(i=>friend(scene,i).root)]
scene.add(generalModel.root)
const button=(id:string)=>document.getElementById(id) as HTMLButtonElement
const red=document.getElementById('red') as HTMLInputElement
function previewRed(value:number){
  red.value=String(value)
  document.getElementById('level')!.textContent=red.value
  setCoatRed(value)
}
red.oninput=()=>previewRed(red.valueAsNumber)
button('old').onclick=()=>previewRed(0)
button('current').onclick=()=>previewRed(coatDefault)
previewRed(coatDefault)
const fit={...fitDefaults}
const names={upper:'上身长度',shoulders:'肩宽',legs:'腿长',hips:'下身宽度',head:'头部大小'}
const refreshFit=()=>sisters.forEach(s=>fitSister(s.root,fit))
for(const k of Object.keys(fit) as (keyof typeof fit)[]){
  const row=document.createElement('label')
  row.innerHTML=names[k]+'<input type="range" min="80" max="135"><output></output>'
  const input=row.querySelector('input')!
  input.value=String(fit[k])
  input.oninput=()=>{
    fit[k]=input.valueAsNumber;row.querySelector('output')!.value=fit[k]+'%'
    refreshFit()
  }
  input.dispatchEvent(new Event('input'))
  button('fit-default').addEventListener('click',()=>{input.value=String(fitDefaults[k]);input.dispatchEvent(new Event('input'))})
  document.getElementById('measure')!.append(row)
}
button('fit-save').onclick=()=>{
  const a=document.createElement('a')
  a.download='HappySanta-fit.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify(fit,null,2)],{type:'application/json'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
const choices=Array.from(document.querySelectorAll<HTMLButtonElement>('nav button'))
let ink=true,beards=false,which=0,chapter=0,whole=true,turn=false,angle=0,zoom=1,drag:number|null=null
function resize(){
  const a=innerWidth/innerHeight
  eye.aspect=a;eye.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(2,devicePixelRatio))
  renderer.setSize(innerWidth,innerHeight,false)
}
function menu(){
  choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(which===i)))
  button('turn').setAttribute('aria-pressed',String(turn))
  button('zoom').textContent=whole?'查看面部':'查看全身'
  const combat=chapter===2,ending=chapter===3
  button('endingModels').textContent=ending?'三姐妹':'归校造型'
  button('retreat').hidden=button('faceMode').hidden=chapter!==0
  document.querySelector('h1')!.textContent=ending?'造型室　／　归校':combat?'造型室　／　终战':'造型室　／　三姐妹'
  button('duelModels').textContent=combat?'三姐妹':'终战造型'
  button('chapter').hidden=button('hair').hidden=combat||ending
  button('laugh').hidden=!combat||(which!==0&&which!==3)
  choices[4].hidden=!ending
  choices.forEach((b,i)=>b.textContent=(ending?['合照','周静怡','老许','老王','老潘']:combat?['合照','牛来','奶格玛','奶蛙']:['合照','Jane · 笑声','青蒸 · 木头人','老周 · 哼唱'])[i])
  button('chapter').textContent=chapter?'换装 · 圣诞工厂':'换装 · 纸嫁夜'
  button('beard').hidden=document.getElementById('fit')!.hidden=chapter!==0
  button('smile').hidden=button('gift').hidden=button('stare').hidden=button('strike').hidden=chapter!==0
  document.getElementById('swatch')!.hidden=chapter!==0||which>1
  button('beard').textContent=beards?'摘下白胡子':'戴上白胡子'
  const counts=(ending?alumni:models.map(pair=>pair[chapter])).map(actor=>{
    let triangles=0
    actor.getObjectByName('stageBeard')?.children.forEach(m=>{m.visible=beards})
    actor.traverse(o=>{
      if(o instanceof T.Mesh&&o.visible&&o.parent?.visible&&o.parent?.name!=='礼盒'&&o.parent?.parent?.name!=='礼盒')
        triangles+=(o.geometry.index??o.geometry.attributes.position).count/3
    })
    return triangles.toLocaleString('zh-CN')
  })
  document.getElementById('stats')!.textContent=which?
    counts[which-1]+' 个三角面':'三角面　'+counts.join('　/　')
}
function reset(){angle=0;zoom=1;turn=false;menu()}
choices.forEach((b,i)=>b.onclick=()=>{which=i;reset()})
button('zoom').onclick=()=>{whole=!whole;zoom=1;menu()}
button('chapter').onclick=()=>{chapter=1-chapter;menu()}
button('endingModels').onclick=()=>{chapter=chapter===3?0:3;which=0;whole=true;reset()}
button('duelModels').onclick=()=>{
  chapter=chapter===2?0:2;whole=true;which=0;autoSmile();reset()
}
let laughing=false
button('laugh').onclick=()=>{
  laughing=!laughing
  weapon.laugh(laughing?1:0)
  button('laugh').textContent=laughing?'收起笑容':'奶蛙大笑'
}
button('beard').onclick=()=>{beards=!beards;menu()}
button('turn').onclick=()=>{turn=!turn;menu()}
button('hair').onclick=()=>{
  ink=!ink;selectHair(scene,ink)
  button('hair').textContent=ink?'头发 · 贴图':'头发 · 网格'
  menu()
}
button('side').onclick=()=>{turn=false;angle=angle===Math.PI/2?Math.PI:Math.PI/2;menu()}
button('reset').onclick=canvas.ondblclick=reset
canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId);turn=false;menu()}
canvas.onpointermove=e=>{if(drag!==null){angle+=(e.clientX-drag)*.011;drag=e.clientX}}
canvas.onlostpointercapture=()=>{drag=null}
canvas.onwheel=e=>{zoom=T.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),.48,2)}
addEventListener('resize',resize);resize();menu()
let previous=0
const inspect=stare(sisters[1].root.getObjectByName('head')!)
// Preserve the game head and the studio sculpt independently, including smile morphs.
const sculpt=portraitSurface(-1),grin=smiling(sculpt)
let detailed=false
const faces=sisters.flatMap(({root},i)=>root.getObjectByName('sisterFace')!.children
  .filter((o):o is T.Mesh=>o instanceof T.Mesh&&o.name==='photographicFace')
  .map(mesh=>({mesh,original:mesh.geometry,alternate:i===1?grin:sculpt})))
function showFace(){
  for(const {mesh,original,alternate} of faces){
    mesh.geometry=detailed?alternate:original
    mesh.updateMorphTargets()
  }
  button('faceMode').textContent=detailed?'当前：肖像脸 · 切换原版':'当前：原版脸 · 切换肖像'
}
button('faceMode').onclick=()=>{detailed=!detailed;showFace();menu()}
showFace();menu()
const gift=surprise(sisters[2].root)
let unboxing=false,peek=-5000,open=-7000
let compareSmile:number|undefined
function autoSmile(){
  compareSmile=undefined;button('smile').textContent='笑容对照'
}
button('smile').onclick=()=>{
  compareSmile=compareSmile===1?0:1
  which=2;whole=false;peek=previous-3400;reset();zoom=.57
  sisters[1].root.getObjectByName('head')!.rotation.set(-.086,0,0)
  button('smile').textContent=compareSmile?'切回原表情':'查看微笑'
}
button('stare').onclick=()=>{autoSmile();which=2;whole=true;peek=previous;reset()}
button('gift').onclick=()=>{which=3;whole=true;open=previous;reset()}
button('retreat').onclick=()=>{which=3;whole=true;open=previous-4230;reset()}
let swingAt:number|null=null
button('strike').onclick=()=>{swingAt=previous}
renderer.setAnimationLoop(time=>{
  if(unboxing&&time-open>=6500){
    unboxing=false
    gift(2.1)
    sisters[2].root.traverse(j=>{if(j.name==='hip'||j.name==='knee')j.rotation.x=0})
    sisters[2].strike(0)
  }
  if(swingAt!==null){
    const t=Math.min(1,(time-swingAt)/1300)
    for(const sister of sisters)sister.strike(t)
    if(t===1)swingAt=null
  }
  if(turn)angle+=Math.min(60,time-previous)*.00068
  previous=time
  const spacing=chapter===3?1.16:chapter===2?1.46:whole?1.21:chapter?1.04:.87
  const dist=zoom*Math.max(whole?(chapter===2?6.43:5.52):chapter===2&&which!==3?2.97:chapter?2.14:1.78,(which?(whole?2.3:1.65):spacing*(chapter===3?7.5:5.65))/eye.aspect)
  eye.position.set(0,whole?(chapter===2?1.19:1.05):chapter===2?(which===3?1.49:1.77):chapter===3?1.58:chapter?1.67:.91*fit.legs/100+.674*fit.upper/100,dist)
  for(const [i,pair] of models.entries())for(const [j,m] of pair.entries()){
    m.visible=j===chapter&&(!which||i===which-1)
    m.position.x=which?0:(i-1)*spacing
    m.rotation.y=angle+Math.atan2(-m.position.x,dist)
  }
  for(const [i,m] of alumni.entries()){
    m.visible=chapter===3&&(!which||which===i+1)
    m.position.x=which?0:(i-1.5)*spacing
    m.rotation.y=angle+Math.atan2(-m.position.x,dist)
  }
  const t=(time-peek)*.001
  const head=sisters[1].root.getObjectByName('head')!
  if(t<3.35)head.rotation.set(-.086,0,0)
  if(which!==2&&compareSmile!==undefined)autoSmile()
  inspect(T.MathUtils.smoothstep(t,0,.63)*(1-T.MathUtils.smoothstep(t,2.6,3.3)),eye,true,compareSmile)
  const elapsed=(time-open)/1000
  unboxing=elapsed<6.5
  gift(unboxing?Math.max(0,Math.min(elapsed,(6-elapsed)*1.4)):-1)
  renderer.render(scene,eye)
})
