import {suites,bays,westEdge} from './plant'
import {clues,racks} from './search-spots'
import {within} from './annex'
import * as factory from './factory'
import * as manor from './estate'
import {ghostStarts,manorPatrol,factoryPatrol} from './hunt'
type Chapter='factory'|'manor'
type Position={x:number,z:number,q?:number}
type Item=Position & {id:string,label:string,group:string,kind:string,w:number,d:number,origin:Position,bit?:number,zone?:number,badge?:string}
const $=(id:string)=>document.getElementById(id) as HTMLInputElement
const plan=document.querySelector<SVGSVGElement>('#plan')!
const colors:Record<string,string>={柜子:'#087f70',障碍:'#6b817b',道具:'#c08631',鬼:'#a52d34',巡逻:'#ab5365',出生:'#2e5b8c',线索:'#754294',补给点:'#1767ac'}
const names:Record<string,string>={desk:'工作台',crate:'箱堆',screen:'屏风',stage:'戏台',pool:'水池',fence:'围栏',rack:'货架',locker:'藏柜'}
const pos=({x,z,q}:Position)=>({x,z,q})
const diff=(a:Position,b:Position)=>a.x!==b.x||a.z!==b.z||a.q!==b.q
function make(ch:Chapter){
  const m=ch==='manor',data=m?manor:factory
  const rooms=m?manor.zones:['包装大厅','货架库','装车站']
  const walls=data.boxes.filter(b=>['gate','wall','door','scenery'].includes(b.kind))
  const objects:Item[]=[]
  function add(id:string,label:string,group:string,p:Position,kind=group,w=0,d=0,bit?:number){
    objects.push({id,label,group,kind,w,d,origin:pos(p),...pos(p),bit})
  }
  data.boxes.forEach((b,i)=>{
    if(walls.includes(b))return
    const t=data.items.find(it=>it.box===b)
    add('box-'+i,t?.bit?t.label:(names[b.kind]||b.kind)+' '+i,t?.bit?'道具':b.kind==='locker'?'柜子':'障碍',b,b.kind,b.w,b.d,t?.bit)
  })
  ghostStarts[ch].forEach(([x,z],i)=>add('ghost-'+i,['Jane · 出现点','青蒸 · 查验位','老周 · 南侧封路','老周 · 北侧封路'][i],'鬼',{x,z}))
  const starts=m?[{x:0,z:7},{x:13.4,z:0},{x:37.4,z:0}]:factory.spawns
  starts.forEach((p,i)=>add('start-'+i,!m&&!i?'暂存间 · 起点':rooms[i]+(i?' · 续关':' · 起点'),'出生',p))
  const routes=m?manorPatrol:factoryPatrol
  routes.forEach((r,i)=>r.forEach((p,j)=>add('path-'+i+'-'+j,rooms[i]+' · 巡逻 '+(j+1),'巡逻',p)))
  if(m)for(const i of [-1,0,1])add('opening-'+(i+1),['左纸人','新娘 · 开场','右纸人'][i+1],'鬼',{x:i*1.18,z:i?1.51:1.56})
  if(!m){
    clues.forEach(([[x,z,q],title],i)=>{
      const badge='L'+(i+1)
      add('clue-'+(i+1),badge+' · '+title,'线索',{x,z,q},'letter')
      Object.assign(objects.at(-1)!,{badge,zone:Math.floor(i/2)})
    })
    racks.forEach((rows,zone)=>rows.forEach(([x,z,q],i)=>{
      const badge='ABC'[zone]+(i+1)
      add('supply-'+badge,badge+' · '+rooms[zone]+'补给点','补给点',{x,z,q},'supply')
      Object.assign(objects.at(-1)!,{badge,zone})
    }))
  }
  return {objects,walls,rooms,r:m?12:20,minX:m?-12:westEdge,h:m?16:31}
}
let chapter:Chapter='factory',data=make(chapter),obj=data.objects[0]
const history:Position[][]=[],future:Position[][]=[]
const state=()=>data.objects.map(pos)
const storage=()=>'hs-layout-v1-'+chapter
let zoom=1,cx=40,cz=0,unit=1
let drag:{target?:Item,id:number,x:number,y:number,start:Position,from:Position[]}|null=null
const view=(p:Position)=>({x:(p.x-cx)*unit+plan.clientWidth/2,z:(p.z-cz)*unit+plan.clientHeight/2})
const layers:Record<string,string>={巡逻:'patrol',线索:'clues',补给点:'supplies'}
const show=(it:Item)=>!layers[it.group]||$(layers[it.group]).checked
const f=(v:number)=>Number(v.toFixed(2))
const changed=(it:Item)=>diff(it,it.origin)
function config(){
  return {format:'HappySanta.layout.1',chapter,unit:'m',objects:data.objects.map(({w,d,kind,id,label,bit,x,z,q,zone,origin})=>({id,label,kind,bit,x,z,q,zone,w,d,origin}))}
}
function setPositions(list:Position[]){
  data.objects.forEach((it,i)=>Object.assign(it,pos(list[i])))
}
function decode(raw:string){
  const v=JSON.parse(raw)
  if(v?.format!=='HappySanta.layout.1'||!['factory','manor'].includes(v.chapter)||!Array.isArray(v.objects))throw Error()
  const base=make(v.chapter)
  // Old factory drafts contain no wall mounts. Retain every edited object
  // and initialise only those newly introduced IDs to their game positions.
  const legacy=v.chapter==='factory'&&v.objects.length===base.objects.filter(o=>o.q===undefined).length
  if(!legacy&&base.objects.length!==v.objects.length)throw Error()
  for(const it of base.objects){
    const o=v.objects.find((a:Item)=>a.id===it.id)
    if(it.q!==undefined){
      if(legacy&&!o)continue
      if(!Number.isInteger(o?.q)||o.q<0||o.q>3||o.zone!==it.zone)throw Error()
    }else if(o?.q!==undefined)throw Error()
    // Migrate the original hall spawn without losing a customised start.
    if(v.chapter==='factory'&&it.id==='start-0'&&o?.origin?.x===0&&o.origin.z===10){
      if(!diff(o,o.origin))Object.assign(o,it.origin)
      o.origin=it.origin
    }
    if(!o||it.kind!==o.kind||it.bit!==o.bit||diff(it.origin,o.origin)||!Number.isFinite(o.x)||!Number.isFinite(o.z)||o.x<base.minX||o.x>base.r*5||Math.abs(o.z)>base.h)throw Error()
    Object.assign(it,pos(o))
  }
  return {chapter:v.chapter as Chapter,base}
}
function save(){
  try{localStorage.setItem(storage(),JSON.stringify(config()));$('save').textContent='草稿已保存'}
  catch{$('save').textContent='请导出保存'}
}
function commit(before:Position[]){
  if(data.objects.some((p,i)=>diff(p,before[i]))){
    history.push(before);if(history.length>100)history.shift()
    future.length=0;save()
  }
  draw()
}
function undo(redo=false){
  const from=redo?future:history,to=redo?history:future
  if(!from.length)return
  to.push(state());setPositions(from.pop()!);save();draw()
}
function options(){
  const items=data.objects.filter(it=>!$('type').value||it.group===$('type').value)
  $('object').innerHTML=items.map(i=>'<option value="'+i.id+'">'+i.label+'</option>').join('')
}
function select(item:Item){
  obj=item
  if(!show(obj))$(layers[obj.group]).checked=true
  if($('type').value&&$('type').value!==obj.group)$('type').value=''
  options();$('object').value=obj.id
}
const normals=[[0,1],[1,0],[0,-1],[-1,0]]
// Keep the back plate clear of the wall surface and the whole plate off jambs.
function mountAt(p:Item){
  let best:Position|undefined,dist=.57
  const margin=p.kind==='letter'?.38:.25
  for(const wall of data.walls){
    if(wall.kind!=='wall')continue
    const vertical=wall.w<wall.d
    const along=vertical?p.z-wall.z:p.x-wall.x
    if(Math.abs(along)+margin>(vertical?wall.d:wall.w)/2)continue
    const across=vertical?p.x-wall.x:p.z-wall.z
    const depth=(vertical?wall.w:wall.d)/2+.06
    const d=Math.abs(Math.abs(across)-depth)
    if(d>=dist)continue
    const sign=Math.sign(across)||(p.q!==undefined&&normals[p.q][vertical?0:1])||1
    best=vertical?{x:f(wall.x+sign*depth),z:p.z,q:sign>0?1:3}
      :{x:p.x,z:f(wall.z+sign*depth),q:sign>0?0:2}
    dist=d
  }
  return best
}
function audit(){
  const bad=new Set<Item>(),warnings:string[]=[]
  const editable=(b:factory.Box):b is Item=>'origin'in b
  const check=data.objects.filter(a=>a.group!=='巡逻'&&!a.id.startsWith('opening'))
  for(const [i,a] of check.entries()){
    if(!within(a.x,a.z,chapter==='manor')){bad.add(a);warnings.push(a.label+' 在外墙外')}
    if(a.q!==undefined){
      if(!changed(a))continue
      const flag=(msg:string)=>{bad.add(a);warnings.push(a.label+' · '+msg)}
      const wall=mountAt(a)
      if(!wall||Math.hypot(wall.x-a.x,wall.z-a.z)>.085)flag('背面未贴墙')
      else if(a.q!==wall.q)flag('正面朝墙')
      if((a.x<20?0:a.x<60?1:2)!==a.zone)flag('已跨区，仍属于原分组')
      const [dx,dz]=normals[a.q],x=a.x+dx*.86,z=a.z+dz*.86
      if(!within(x,z,false)||[...data.walls,...check].some(b=>b.w&&factory.distance(x,z,b)<.34))flag('前方站位可能被挡')
      if(check.some(b=>b!==a&&b.q!==undefined&&Math.hypot(b.x-a.x,b.z-a.z)<.66))flag('与其他挂件太近')
      continue
    }
    for(const b of [...check.slice(i+1),...data.walls]){
      if(editable(b)&&b.q!==undefined){
        if(changed(a)&&a.w&&factory.distance(b.x,b.z,a)<.25){bad.add(a);bad.add(b);warnings.push(a.label+' / '+b.label)}
        continue
      }
      if(editable(b)&&!a.w&&!b.w)continue
      if(Math.abs(a.x-b.x)<(a.w+b.w)/2+.001+(a.w?0:.29)+(b.w?0:.29)&&Math.abs(a.z-b.z)<(a.d+b.d)/2+.001+(a.d?0:.29)+(b.d?0:.29)){
        if(!changed(a)&&(!editable(b)||!changed(b)))continue
        bad.add(a);if(editable(b))bad.add(b)
        warnings.push(a.label+' / '+(editable(b)?b.label:'墙或门'))
      }
    }
  }
  $('status').textContent=warnings.length?'可能重叠 · '+warnings.length+' 处\n'+warnings.join('\n'):'未发现新增重叠'
  return bad
}
function draw(){
  const {clientWidth:w,clientHeight:h}=plan,{r,h:depth}=data
  unit=Math.min((w-36)/(r*5-data.minX),(h-80)/(depth*2))*zoom
  const {x:left,z:top}=view({x:-r,z:-depth})
  const bad=audit()
  let html='<rect x="'+left+'" y="'+top+'" width="'+6*r*unit+'" height="'+depth*2*unit+'" fill="#fdf9ef"/>'
  if(chapter==='factory'){
    html='<rect x="'+left+'" y="'+view({x:0,z:-17}).z+'" width="'+6*r*unit+'" height="'+34*unit+'" fill="#fdf9ef"/>'
    for(const a of [...suites,...bays]){
      const pos=view({x:a.l,z:a.t})
      html+='<rect x="'+pos.x+'" y="'+pos.z+'" width="'+(a.r-a.l)*unit+'" height="'+(a.b-a.t)*unit+'" fill="'+['#e2ede4','#f4e6cd','#dce8ee'][a.stage]+'"/>'
    }
  }
  function line(a:Position,b:Position,color:string,dash=''){
    const A=view(a),B=view(b)
    html+='<line x1="'+A.x+'" y1="'+A.z+'" x2="'+B.x+'" y2="'+B.z+'" stroke="'+color+'" stroke-dasharray="'+dash+'"/>'
  }
  const step=unit>32?1:r/4
  for(let x=Math.ceil(data.minX/step)*step;x<=5*r;x+=step){
    line({x,z:-depth},{x,z:depth},'#dfdfd5')
    if(x%(r/4)===0)html+='<text x="'+view({x,z:0}).x+'" y="'+(top+2*depth*unit+14)+'" fill="#56645d">'+x+'</text>'
  }
  for(let z=0;z<=depth;z+=step)for(const j of z?[z,-z]:[0])line({x:data.minX,z:j},{x:5*r,z:j},j?'#dfdfd5':'#a2ad9e')
  data.rooms.forEach((name,i)=>html+='<text x="'+view({x:i*2*r,z:0}).x+'" y="'+(top-17)+'" fill="#193e39">'+name+'</text>')
  for(const a of data.walls){
    const {x,z}=view(a)
    html+='<rect x="'+(x-a.w*unit/2)+'" y="'+(z-a.d*unit/2)+'" width="'+a.w*unit+'" height="'+a.d*unit+'" fill="'+(a.kind==='door'?'#bf7862':a.kind==='gate'?'#e4a446':a.kind==='scenery'?'#97a4a0':'#243c37')+'"/>'
  }
  if(chapter==='factory')for(const a of [...suites,...bays]){
    const p=view({x:({收货区:23.6,待发区:50.45,维修前室:89.46} as Record<string,number>)[a.label]??(a.l+a.r)/2,z:({暂存间:19.35,收货区:-7.9,待发区:11,维修前室:-15.48,维修间:-23.25,退信处:-18.7,打单室:19.35,装卸值班室:15.8} as Record<string,number>)[a.label]??(a.t+a.b)/2})
    const size=Math.min(15,unit*(a.r-a.l-.45)/a.label.length)
    html+='<text x="'+p.x+'" y="'+p.z+'" style="font-size:'+size+'px;paint-order:stroke;stroke:#fffaf2;stroke-width:3px" fill="#1c393b">'+a.label+'</text>'
  }
  if($('patrol').checked)for(let i=0;i<3;i++){
    const route=data.objects.filter(a=>a.id.startsWith('path-'+i+'-'))
    route.forEach((a,j)=>line(a,route[(j+1)%route.length],'#b05257','5 4'))
  }
  for(const a of data.objects.filter(show).sort((a,b)=>a===obj?1:b===obj?-1:Number(!!b.w)-Number(!!a.w))){
    const p=view(a),c=colors[a.group],s=a===obj
    const width=Math.max(11,a.w*unit),height=Math.max(11,a.d*unit)
    const border=s?'#ffb627':bad.has(a)?'#f33c29':'#ffffff99'
    const badge=a.bit?String(Math.log2(a.bit)+1):a.group==='鬼'?a.label.startsWith('老')?a.label[1]:a.label[0]:a.group==='出生'?'S':a.group==='巡逻'?String(Number(a.id.split('-')[2])+1):a.kind==='locker'?'=':''
    if(a.id==='ghost-2'||a.id==='ghost-3')html+='<circle cx="'+p.x+'" cy="'+p.z+'" r="'+3.2*unit+'" fill="#b74e4120" stroke="#b74e41" stroke-dasharray="4 4" pointer-events="none"/>'
    html+='<g transform="translate('+p.x+' '+p.z+')" data-id="'+a.id+'" stroke="'+border+'" stroke-width="'+(s?3:1)+'" fill="'+c+'"><title>'+a.label+' ('+a.x+', '+a.z+')</title>'
    if(a.q!==undefined){
      const angle=-90*a.q
      html+='<path d="M-5 10L0 17L5 10Z" fill="'+c+'" stroke-width="1.5" transform="rotate('+angle+')"/>'
      html+=a.kind==='letter'?'<path d="M-12 -10H6L12 -4V10H-12Z"/>':'<rect x="-12" y="-10" width="24" height="20" rx="7"/>'
      html+='<text fill="#fff" stroke="none" style="font-size:11px">'+a.badge+'</text></g>'
      continue
    }
    if(a.w)html+='<rect x="'+(-width/2)+'" y="'+(-height/2)+'" width="'+width+'" height="'+height+'" rx="2"/>'
    if(!a.w||a.bit)html+='<circle r="'+(a.group==='巡逻'?8:11)+'"/>'
    html+='<text fill="#fff" stroke="none">'+badge+'</text></g>'
  }
  plan.innerHTML=html
  $('title').textContent=obj.label
  $('id').textContent=obj.id+'  /  '+obj.group
  $('desc').textContent='原位 ('+obj.origin.x+', '+obj.origin.z+')'+(obj.w?' · 占地 '+obj.w+' × '+obj.d+' m':obj.group==='巡逻'?' · 虚线为访问顺序，实际路线会避障':'')
  $('mount').hidden=obj.q===undefined
  if(obj.q!==undefined){
    $('direction').value=String(obj.q)
    const room=suites.find(r=>obj.x>=r.l&&obj.x<=r.r&&obj.z>=r.t&&obj.z<=r.b)
    $('spot-info').textContent=(room?.label??'大厅')+' · '+data.rooms[obj.zone!]+'组。'+
      (obj.kind==='letter'?'固定线索，每局出现。':'每局从本组 5 个位置中抽取 2 处电池和 1 处能力饮料。')
  }
  $('x').value=String(obj.x);$('z').value=String(obj.z)
  $('undo').disabled=!history.length;$('redo').disabled=!future.length
  $('restore').disabled=!changed(obj)
  $('count').textContent='已改动 '+data.objects.filter(changed).length+' 个对象'
}
function fit(i=-1){
  const start=i<=0?data.minX:(2*i-1)*data.r,end=i<0?data.r*5:(2*i+1)*data.r
  cx=(start+end)/2;cz=0
  const {clientWidth:w,clientHeight:h}=plan
  zoom=i<0?1:Math.min((w-50)/(end-start),(h-80)/(data.h*2))/Math.min((w-36)/(data.r*5-data.minX),(h-80)/(data.h*2))
  draw()
}
function load(ch:Chapter,imported?:ReturnType<typeof make>){
  chapter=ch;$('map').value=ch
  data=imported||make(ch)
  $('notice').textContent='';$('save').textContent=''
  history.length=future.length=0;drag=null
  if(!imported)try{
    const draft=localStorage.getItem(storage())
    if(draft){const saved=decode(draft);if(saved.chapter===ch){data=saved.base;$('save').textContent='已恢复草稿'}}
  }catch{$('notice').textContent='未载入旧草稿'}
  $('layers').hidden=$('spot-help').hidden=ch==='manor'
  const groups=Object.entries(colors).filter(([name])=>data.objects.some(it=>it.group===name))
  $('type').innerHTML='<option value="">全部对象</option>'+groups.map(([k])=>'<option>'+k+'</option>').join('')
  $('key').innerHTML=groups.map(([name,c])=>'<span><i style="background:'+c+'"></i>'+name+'</span>').join('')
  $('rooms').innerHTML=data.rooms.map(n=>'<button>'+n+'</button>').join('')
  Array.from($('rooms').children).forEach((b,i)=>b.addEventListener('click',()=>fit(i)))
  $('type').value='';select(data.objects.find(it=>it.bit===1)!)
  fit()
}
function move(x:number,z:number,snap=false){
  obj.x=f(Math.min(data.r*5-obj.w/2,Math.max(data.minX+obj.w/2,x)))
  obj.z=f(Math.min(data.h-obj.d/2,Math.max(-data.h+obj.d/2,z)))
  if(snap&&obj.q!==undefined&&$('snap').checked)Object.assign(obj,mountAt(obj))
  draw()
}
plan.onpointerdown=e=>{
  if(drag)return
  const id=(e.target as Element).closest('[data-id]')?.getAttribute('data-id')
  const target=data.objects.find(i=>i.id===id)
  if(target)select(target)
  plan.setPointerCapture(e.pointerId)
  drag={target,id:e.pointerId,x:e.clientX,y:e.clientY,from:state(),start:target?pos(target):{x:cx,z:cz}}
  draw()
}
plan.onpointermove=e=>{
  const rect=plan.getBoundingClientRect()
  $('xy').textContent='X '+f(cx+(e.clientX-rect.left-rect.width/2)/unit)+'   Z '+f(cz+(e.clientY-rect.top-rect.height/2)/unit)
  if(!drag||drag.id!==e.pointerId)return
  const dx=(e.clientX-drag.x)/unit,dz=(e.clientY-drag.y)/unit
  const step=e.shiftKey?.1:Number($('grid').value)
  if(drag.target)move(drag.start.x+Math.round(dx/step)*step,drag.start.z+Math.round(dz/step)*step,true)
  else{cx=drag.start.x-dx;cz=drag.start.z-dz;draw()}
}
plan.onlostpointercapture=e=>{
  if(e.target!==plan)return
  if(drag?.id===e.pointerId){const d=drag;drag=null;commit(d.from)}
}
function scale(by:number,x=0,y=0){
  const old=zoom
  zoom=Math.max(.65,Math.min(12,by*zoom))
  cx+=x/unit*(1-old/zoom);cz+=y/unit*(1-old/zoom);draw()
}
plan.onwheel=e=>{
  e.preventDefault()
  if(drag)return
  const r=plan.getBoundingClientRect()
  scale(Math.exp(-e.deltaY*.0014),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
}
$('in').onclick=()=>scale(1.35);$('out').onclick=()=>scale(1/1.35)
$('focus').onclick=()=>{cx=obj.x;cz=obj.z;zoom=4;draw()}
$('fit').onclick=()=>fit()
$('undo').onclick=()=>undo();$('redo').onclick=()=>undo(true)
$('reset').onclick=()=>{
  if(!confirm('将本章所有对象恢复到游戏原位？'))return
  const old=state()
  for(const it of data.objects)Object.assign(it,it.origin)
  commit(old)
}
$('restore').onclick=()=>{const old=state();Object.assign(obj,obj.origin);commit(old)}
for(const k of ['x','z'])$(k).onchange=()=>{
  const old=state()
  if($('x').value&&$('z').value)move(Number($('x').value),Number($('z').value))
  commit(old)
}
function turn(q:number){
  if(obj.q===undefined||drag)return
  const old=state();obj.q=q;commit(old)
}
$('rotate').onclick=()=>turn((obj.q!+3)%4)
$('direction').onchange=()=>turn(Number($('direction').value))
for(const id of Object.values(layers))$(id).onchange=()=>{if(!show(obj))select(data.objects[0]);draw()}
$('type').onchange=()=>{options();select(data.objects.find(i=>i.id===$('object').value)!);draw()}
$('object').onchange=()=>{select(data.objects.find(i=>i.id===$('object').value)!);draw()}
$('map').onchange=()=>load($('map').value as Chapter)
$('export').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(config(),null,2)],{type:'application/json'}))
  a.download='HappySanta-'+chapter+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
$('load').onclick=()=>$('file').click()
$('file').onchange=async()=>{
  const file=$('file').files?.[0];if(!file)return
  try{
    const d=decode(await file.text())
    if(chapter!==d.chapter)load(d.chapter)
    const old=state();setPositions(d.base.objects);commit(old);fit();$('notice').textContent='已导入 '+file.name
  }catch{$('notice').textContent='文件无效或地图版本不匹配，原草稿未更改'}
  $('file').value=''
}
window.onkeydown=e=>{
  if(drag||(e.target as Element).matches('input,select'))return
  if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();undo(e.shiftKey);return}
  if(e.code==='KeyR'&&obj.q!==undefined&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();turn((obj.q+3)%4);return}
  const n=e.shiftKey?.1:Number($('grid').value)
  const delta:Record<string,number[]>={ArrowUp:[0,-n],ArrowDown:[0,n],ArrowRight:[n,0],ArrowLeft:[-n,0]}
  if(!delta[e.code])return
  e.preventDefault()
  const old=state(),[dx,dz]=delta[e.code]
  move(obj.x+dx,obj.z+dz);commit(old)
}
window.onresize=draw
load('factory')
