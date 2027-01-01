import {boxes as original,distance,type Box} from './factory'
import {applyFactory} from './layout'
import {fixtures,fixtureBoxes,onPlant} from './plant'
import {blocked,lowCover} from './hunt'
import {racks} from './search-spots'

export type Point={x:number,z:number}
export const gap=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
export const point=(x:number,z:number)=>({x,z})
export const ventZ=19.5, cableZ=-19
export const docks=[point(43,cableZ),point(71,cableZ)]
export const inVent=(p:Point)=>p.x>11.55&&p.x<29.45&&Math.abs(p.z-ventZ)<1.1

// LAN runs in its own entry point. Apply the same revision before copying
// colliders on both sides, moving the sorting bins off the cable landing.
applyFactory()
const bin=fixtures.findIndex(f=>f[0]==='bins'&&f[1]>40)
fixtures[bin]=['bins',37.4,-23.3,2.2,1.03,2]
Object.assign(fixtureBoxes[bin][0],{x:37.4,z:-23.3,w:2.2,d:1.03})
// Park the trolley beside the north shelves, clear of the new doorway.
const cart=fixtures.findIndex(([kind,x,z])=>kind==='cart'&&x===-5.3&&z===-19.7)
fixtures[cart][1]=-4.79;fixtures[cart][2]=-22
Object.assign(fixtureBoxes[cart][0],{x:-4.79,z:-22})
// Multiplayer-only link from the packing store to the lounge. The shared
// plant mesh and the collision plan both consume these wall segments.
export const passage={x:-1.5,z:-20,w:5,d:6}
export const boxes:Box[]=[]
for(const b of original){
  if(b.kind==='door'||b.kind==='locker'&&b.x===-4&&b.z===3)continue
  if(b.kind==='wall'&&b.w<.4&&(b.x===-4||b.x===1)&&b.z< -17){
    const top=b.z-b.d/2
    for(const [a,c] of [[top,-20.4],[-18.4,-17]])boxes.push({...b,z:(a+c)/2,d:c-a})
    continue
  }
  const z=[12,29].includes(b.x)?ventZ:[44,70].includes(b.x)?cableZ:0
  if(z&&b.kind==='wall'&&b.w<.4&&Math.abs(b.z-z)<b.d/2){
    const top=b.z-b.d/2,end=b.z+b.d/2
    for(const [a,c] of [[top,z-1],[z+1,end]])if(c>a)boxes.push({...b,z:(a+c)/2,d:c-a})
  }else boxes.push({...b})
}
boxes.push({kind:'wall',x:-1.5,z:-23,w:5,d:.28})
const find=(kind:string)=>boxes.find(b=>b.kind===kind)!
export const tree=find('tree'),lever=find('lever'),sled=find('sled')
export const sleds=[sled,{...sled,x:-16,z:-9}]
boxes.push(sleds[1])
// Index order preserves the original door styles. The unmarked southern
// annex remains open. State -1 absent, 0 open/upright, 1..3 blocking, 4 gone.
const barrier=(x:number,z:number,span:number,vertical=false,depth=.28):Box=>
  ({kind:'door',x,z,w:vertical?depth:span,d:vertical?span:depth})
export const thresholds=original.filter(b=>b.kind==='door')
thresholds.push(barrier(-28,-2,2),barrier(25,-3.6,3.1),barrier(51,6.55,2.1,true),
  barrier(28,-24,1.45),barrier(32,-10,2.2,true),barrier(84.2,-11.5,2.15),
  barrier(94,-7,2.1),barrier(63.6,7.9,2.9))
export const pileStart=thresholds.length
thresholds.push(
  barrier(-5.65,3.125,2.75,true,.55),barrier(13.57,-6.27,1.75,true,.54),
  barrier(-7.1,-4.65,1.8,false,.5),barrier(9.07,7.65,1.92,true,.52),
  barrier(28.65,7.83,1.7,false,.52),barrier(43.6,.25,3.5,true,.56),
  barrier(36.7,6,3,true,.55),barrier(53.6,-4.88,1.25,true,.52),
  barrier(71.7,-7.48,2.12,true,.53))
export const obstaclePools=[
  {main:[1,2,14,22,23],extra:[0,3,4,24,25]},
  {main:[15,16,26,27],extra:[5,6,7,8,17,18,28,29]},
  {main:[10,11,19,30],extra:[9,12,20,21]}
]
// Wall-mounted doors face into the room, +Z is the local front.
export const exits=[
  {x:16.31,z:-19.7,yaw:-Math.PI/2},{x:-14.15,z:23.81,yaw:Math.PI},
  {x:56.35,z:-16.81,yaw:0},{x:37.26,z:22.81,yaw:Math.PI},
  {x:61.54,z:16.81,yaw:Math.PI},{x:93.19,z:19.55,yaw:Math.PI/2}
]
const shut:Box[]=[]
// One host process serves one match. The collision cache is rebuilt only on a door change.
let current:readonly number[]=[]
export function syncDoors(doors:readonly number[],force=false){
  if(current===doors&&!force)return
  current=doors;shut.length=0
  for(let i=0;i<doors.length;i++)if(doors[i]>0&&doors[i]<4)shut.push(thresholds[i])
}
export const presses=[find('press'),{...find('press'),x:24,z:3}]
export const cutters=[[86,-19.8],[76,13.7]].map(([x,z])=>({kind:'scenery',x,z,w:1.5,d:1.1}))
boxes.push(presses[1],...cutters)
export const lockers=boxes.filter(b=>b.kind==='locker')
export const solids=boxes.filter(b=>b.kind!=='gate'&&b.kind!=='opened')
// Reuse collision buckets for short sight and interaction rays. Longer
// diagonals are cheaper to scan directly than to enumerate their whole AABB.
export function lineClear(a:Point,b:Point,ignore:Point|undefined,high:boolean,launched:boolean){
  for(const box of shut)if(box!==ignore&&blocked(a,b,box,0))return false
  const left=cell(Math.min(a.x,b.x)),right=cell(Math.max(a.x,b.x))
  const top=cell(Math.min(a.z,b.z)),bottom=cell(Math.max(a.z,b.z))
  if((right-left+1)*(bottom-top+1)>16){
    for(const box of solids)if(box!==ignore&&(launched||box.kind!=='sled')&&(!high||!lowCover(box))&&blocked(a,b,box,0))return false
  }else for(let x=left;x<=right;x++)for(let z=top;z<=bottom;z++){
    const list=buckets.get(x*256+z)
    if(list)for(const box of list)if(box!==ignore&&(launched||box.kind!=='sled')&&(!high||!lowCover(box))&&blocked(a,b,box,0))return false
  }
  return true
}
export const clear=(a:Point,b:Point,ignore?:Point)=>lineClear(a,b,ignore,false,false)
export function inSight(g:Point&{yaw:number},p:Point&{crouch:boolean},launched:boolean){
  const dot=(p.x-g.x)*Math.sin(g.yaw)-(p.z-g.z)*Math.cos(g.yaw)
  return dot>gap(p,g)*.45&&lineClear(g,p,undefined,!p.crouch,launched)
}
// Static broad phase. Include the largest query radius on all four cell
// edges; keep the original circle-vs-box test and dynamic sled condition.
const buckets=new Map<number,Box[]>()
const cell=(v:number)=>Math.floor(v/4)
for(const b of solids){
  for(let x=cell(b.x-b.w/2-1);x<=cell(b.x+b.w/2+1);x++)
    for(let z=cell(b.z-b.d/2-1);z<=cell(b.z+b.d/2+1);z++){
      const key=x*256+z
      if(!buckets.has(key))buckets.set(key,[])
      buckets.get(key)!.push(b)
    }
}
export function free(x:number,z:number,crouch:boolean,launched:boolean,r=.31){
  if(!onPlant(x,z)&&!(x>=-4&&x<=1&&z>=-23&&z<=-17)&&!(x>=12&&x<=29&&Math.abs(z-ventZ)<=1-r))return false
  if(!crouch&&inVent({x,z}))return false
  if(x>44-r&&x<70+r&&Math.abs(z-cableZ)<1.2)return false
  for(const b of shut)if(distance(x,z,b)<r)return false
  const nearby=r>1?solids:buckets.get(cell(x)*256+cell(z))
  if(nearby)for(const s of nearby)if((launched||s.kind!=='sled')&&distance(x,z,s)<r)return false
  return true
}
// The door is on the side with room for both the searcher and the swing arc.
// Ties face the central aisle. The host and all clients derive the same side.
export const lockerFront=lockers.map(b=>{
  function space(side:number){
    let score=0
    for(const depth of [1.05,1.36,1.65,2,2.42]){
      for(const offset of [0,-.52,.52]){
        if(!free(b.x+offset,b.z+side*depth,false,true,.34))continue
        score+=offset?1:6
      }
    }
    return score
  }
  const diff=space(1)-space(-1)
  return diff?Math.sign(diff):b.z>0?-1:1
})
function open(x:number,z:number){
  for(let i=0;i<12;i++)for(let k=0;k<16;k++){
    const a=k*Math.PI/8,X=x+i*.3*Math.cos(a),Z=z+i*.3*Math.sin(a)
    if(free(X,Z,false,true,.58))return point(X,Z)
  }
  throw Error('没有空地 '+x+','+z)
}
export const keySites=[open(-12.7,-9.5),open(7.9,19.9),open(37.42,-25.65),open(76.88,-7.2)]
export const hall=[open(-13,0),open(0,10),open(13,-5),
  open(26,-1),open(40,-9),open(54,1),
  open(68,-5),open(80,10),open(93,2)]
export const rooms=[open(4,-19),open(-13,21),open(37,-19),open(41,18.5),open(75,-19),open(92,13)]
export const ornamentSites=[open(-16,-8),open(-8,14),open(8,2),open(25,-8),open(35,13),open(48,-6)]
export const ticketSites=[
  [open(-14,5),open(-5,-12),open(6,12),open(14,-3)],
  [open(31,3),open(40,-13),open(51,12)],
  [open(65,-10),open(74,9),open(87,-6),open(97,9)]
]
export const supplies=racks.map(row=>row.map(([x,z,q])=>{
  const a=q*Math.PI/2
  for(const offset of [.67,.38,1.1,1.52]){
    const X=x+offset*Math.sin(a),Z=z+offset*Math.cos(a)
    if(free(X,Z,false,true,.37))return {x:X,z:Z,q}
  }
  return {...open(x,z),q}
}))

// Keep a clear prayer circle around each altar, away from supply and task sites.
export const shrines=[point(-12,-9),point(11,6),point(30,-8),point(49,7),point(70,-12),point(87,10)]
