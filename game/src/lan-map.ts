import {boxes as original,distance,type Box} from './factory'
import {applyFactory} from './layout'
import {fixtures,fixtureBoxes,onPlant} from './plant'
import {blocked} from './hunt'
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
fixtures[bin]=['bins',38.8,-23.3,4.86,1.03,2]
Object.assign(fixtureBoxes[bin][0],{x:38.8,z:-23.3,w:4.86,d:1.03})
export const boxes:Box[]=[]
for(const b of original){
  if(b.kind==='door')continue
  const z=[12,29].includes(b.x)?ventZ:[44,70].includes(b.x)?cableZ:0
  if(z&&b.kind==='wall'&&b.w<.4&&Math.abs(b.z-z)<b.d/2){
    const top=b.z-b.d/2,end=b.z+b.d/2
    for(const [a,c] of [[top,z-1],[z+1,end]])if(c>a)boxes.push({...b,z:(a+c)/2,d:c-a})
  }else boxes.push({...b})
}
const find=(kind:string)=>boxes.find(b=>b.kind===kind)!
export const tree=find('tree'),lever=find('lever'),sled=find('sled')
export const presses=[find('press'),{...find('press'),x:24,z:3}]
export const cutters=[-13.7,13.7].map(z=>({kind:'scenery',x:76,z,w:1.5,d:1.1}))
boxes.push(presses[1],...cutters)
export const solids=boxes.filter(b=>b.kind!=='gate'&&b.kind!=='opened')
export const clear=(a:Point,b:Point,ignore?:Box)=>!solids.some(s=>s!==ignore&&s!==sled&&blocked(a,b,s,0))
export function free(x:number,z:number,crouch:boolean,launched:boolean,r=.31){
  if(!onPlant(x,z)&&!(x>=12&&x<=29&&Math.abs(z-ventZ)<=1-r))return false
  if(!crouch&&inVent({x,z}))return false
  if(x>44-r&&x<70+r&&Math.abs(z-cableZ)<1.2)return false
  return !solids.some(s=>(launched||s!==sled)&&distance(x,z,s)<r)
}
function open(x:number,z:number){
  for(let i=0;i<12;i++)for(let k=0;k<16;k++){
    const a=k*Math.PI/8,X=x+i*.3*Math.cos(a),Z=z+i*.3*Math.sin(a)
    if(free(X,Z,false,true,.58))return point(X,Z)
  }
  throw Error('没有空地 '+x+','+z)
}
export const hall=[open(-13,0),open(0,10),open(13,-5),
  open(26,-1),open(40,-9),open(54,1),
  open(68,-5),open(80,10),open(93,2)]
export const rooms=[open(4,-19),open(-13,21),open(37,-19),open(41,18.5),open(75,-19),open(92,13)]
export const ornamentSites=[open(-16,-8),open(-8,14),open(8,2),open(25,-8),open(35,13),open(48,-6)]
export const ticketSites=[open(31,3),open(40,-13),open(51,12),open(65,-10),open(74,9),open(87,-6),open(97,9)]
export const supplies=racks.map(row=>row.map(([x,z,q])=>({
  x:x+.24*Math.sin(q*Math.PI/2),z:z+.24*Math.cos(q*Math.PI/2),q
})))
