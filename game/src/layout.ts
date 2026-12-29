import revision from './factory-revision.json'
import {fixtures,fixtureBoxes,startCart,startShelf} from './plant'
import {defaults,readExtras,radii,pages,parcelsAt} from './setting'
import {westEdge} from './plant'
import {clues,racks} from './search-spots'
import * as factory from './factory'
import * as manor from './estate'
import {ghostStarts,manorPatrol,factoryPatrol} from './hunt'
export type Chapter='factory'|'manor'
export type Position={x:number,z:number,q?:number}
const moves:Record<string,Position & {origin:Position}>=revision
export type Item=Position & {id:string,label:string,group:string,kind:string,w:number,d:number,origin:Position,bit?:number,zone?:number,badge?:string}
const names:Record<string,string>={desk:'工作台',crate:'箱堆',screen:'屏风',stage:'戏台',pool:'水池',fence:'围栏',rack:'货架',locker:'藏柜'}
export const pos=({x,z,q}:Position)=>({x,z,q})
export const diff=(a:Position,b:Position)=>a.x!==b.x||a.z!==b.z||a.q!==b.q
export function make(ch:Chapter){
  const m=ch==='manor',data=m?manor:factory
  const rooms=m?manor.zones:['包装大厅','货架库','装车站']
  const walls=data.boxes.filter(b=>['gate','wall','door'].includes(b.kind))
  const objects:Item[]=[]
  function add(id:string,label:string,group:string,p:Position,kind=group,w=0,d=0,bit?:number){
    const at=pos(!m&&moves[id]||p)
    objects.push({id,label,group,kind,w,d,origin:at,...at,bit})
  }
  data.boxes.forEach((b,i)=>{
    if(walls.includes(b)||b.kind==='scenery')return
    const t=data.items.find(it=>it.box===b)
    add('box-'+i,t?.bit?t.label:(names[b.kind]||b.kind)+' '+i,t?.bit?'道具':b.kind==='locker'?'柜子':'障碍',b,b.kind,b.w,b.d,t?.bit)
  })
  ghostStarts[ch].slice(0,m?4:2).forEach(([x,z],i)=>add('ghost-'+i,['Jane · 出现点','青蒸 · 查验位','老周 · 南侧封路','老周 · 北侧封路'][i],'鬼',{x,z}))
  const starts=m?[{x:0,z:7},{x:13.4,z:0},{x:37.4,z:0}]:factory.spawns
  starts.forEach((p,i)=>add('start-'+i,!m&&!i?'暂存间 · 起点':rooms[i]+(i?' · 续关':' · 起点'),'出生',p))
  const routes=m?manorPatrol:factoryPatrol
  routes.forEach((r,i)=>r.forEach((p,j)=>add('path-'+i+'-'+j,rooms[i]+' · 巡逻 '+(j+1),'巡逻',p)))
  if(m)for(const i of [-1,0,1])add('opening-'+(i+1),['左纸人','新娘 · 开场','右纸人'][i+1],'鬼',{x:i*1.18,z:i?1.51:1.56})
  if(!m){
    const names={shelves:'货架',cart:'推车',bench:'长凳',lockers:'衣柜',sofa:'沙发',table:'餐桌',sink:'盥洗台',stall:'隔间',cleaning:'清洁架',coffee:'咖啡台',fridge:'冰箱',files:'文件柜',bins:'分拣架',terminal:'终端',printer:'打印机',tools:'工具台',power:'电箱',boiler:'锅炉',mail:'信件台',goat:'草羊',nisse:'精灵',clock:'打卡机'}
    fixtures.forEach(([kind,x,z,w,d,q=0],i)=>add('fixture-'+i,names[kind]+' '+(i+1)+(i===0?' · 饮料':i===2?' · 手电筒':''),'陈设',{x,z},kind,q%2?d:w,q%2?w:d))
    parcelsAt.forEach((p,i)=>add('gift-'+i,'老周 · 礼盒 '+(i+1),'鬼',p,'parcel',1.48,1.6))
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
  return {extras:defaults(),objects,walls,rooms,r:m?12:20,minX:m?-12:westEdge,h:m?16:31}
}
export function decode(raw:string){
  const v=JSON.parse(raw)
  if(v?.format!=='HappySanta.layout.1'||!['factory','manor'].includes(v.chapter)||!Array.isArray(v.objects))throw Error()
  const base=make(v.chapter)
  // Old factory drafts contain no wall mounts. Retain every edited object
  // and initialise only those newly introduced IDs to their game positions.
  base.extras=readExtras(v)
  if(!v.objects.length)throw Error()
  for(const it of base.objects){
    const o=v.objects.find((a:Item)=>a.id===it.id)
    if(!o&&v.chapter==='factory'&&(/^(fixture|gift)-/.test(it.id)||it.q!==undefined))continue
    if(it.q!==undefined){
      if(!Number.isInteger(o?.q)||o.q<0||o.q>3||o.zone!==it.zone)throw Error()
    }else if(o?.q!==undefined)throw Error()
    if(v.chapter==='factory'&&moves[it.id]&&o?.origin&&!diff(o.origin,moves[it.id].origin)){
      if(!diff(o,o.origin))Object.assign(o,it.origin)
      o.origin=it.origin
    }
    // Keep custom placements when a default is relocated.
    if(v.chapter==='factory'&&o?.origin&&(
      (it.id==='clue-3'&&o.origin.x===37.25&&o.origin.z===-23.8)||
      (it.id==='clue-5'&&o.origin.x===87.8&&o.origin.z===-22.4)||
      (it.id==='start-0'&&o.origin.x===0&&o.origin.z===10)||(it.kind==='rack'&&it.origin.x===54.45)||(it.id==='supply-B5'&&o.origin.x===45.3))){
      if(!diff(o,o.origin))Object.assign(o,it.origin)
      o.origin=it.origin
    }
    if(!o||it.kind!==o.kind||it.bit!==o.bit||diff(it.origin,o.origin)||!Number.isFinite(o.x)||!Number.isFinite(o.z)||o.x<base.minX||o.x>base.r*5||Math.abs(o.z)>base.h)throw Error()
    Object.assign(it,pos(o))
  }
  return {chapter:v.chapter as Chapter,base}
}
export function install(raw:string,apply:boolean){
  const {base,chapter}=decode(raw)
  if(chapter!=='factory')throw Error('请选择工厂地图')
  if(!apply)return
  applyFactory(base)
}
export function applyFactory(base=make('factory')){
  Object.assign(radii,base.extras.ranges)
  base.extras.story.forEach((p,i)=>Object.assign(pages[i],p))
  for(const {id,x,z,q} of base.objects){
    const [group,num,sub]=id.split('-'),i=Number(num)
    const set=(p:{x:number,z:number})=>Object.assign(p,{x,z})
    switch(group){
      case 'box':set(factory.boxes[i]);break
      case 'fixture':{
        const f=fixtures[i]
        for(const b of fixtureBoxes[i]){b.x+=x-f[1];b.z+=z-f[2]}
        f[1]=x;f[2]=z
        if(!i)set(startShelf)
        if(i===2)set(startCart)
        break
      }
      case 'start':set(factory.spawns[i]);break
      case 'path':set(factoryPatrol[i][Number(sub)]);break
      case 'ghost':ghostStarts.factory[i]=[x,z];break
      case 'gift':set(parcelsAt[i]);break
      case 'clue':clues[i-1][0]=[x,z,q!];break
      case 'supply':racks['ABC'.indexOf(num[0])][Number(num.slice(1))-1]=[x,z,q!];break
    }
  }
}
