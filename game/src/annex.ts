import type {Box} from './factory'
import {plant,onPlant} from './plant.ts'
function makeWings(){ 
  const entries=[[2,10,-10],[22,30,-10],[42,50,10],[-8,1,10],[17,27,10],[41,49,-10]]
  return entries.map(([a,b,z],i)=>({
    a,b,z,s:Math.sign(z),x:(a+b)/2,w:b-a+3.4,d:6-[0,.5,1,1.25,0,.75][i],
    label:['照骨房','梳头间','白事铺','还魂廊','缝衣房','灯库'][i]
  }))
}
const locations=makeWings()
export function wings(manor:boolean){return manor?locations:[]}
export function within(x:number,z:number,manor:boolean){
  if(!manor)return onPlant(x,z)
  return Math.abs(z)<=10||wings(manor).some(r=>Math.abs(x-r.x)<r.w/2&&z*r.s<Math.abs(r.z)+r.d&&z*r.s>0)
}
// Preserve the old object indices so saved editor layouts still import.
export function annex(boxes:Box[],manor:boolean){
  if(!manor)return plant(boxes)
  const rooms=wings(manor),newDoors:Box[]=[]
  function wall(x:number,z:number,w:number,d:number){boxes.push({x,z,w,d,kind:'wall'})}
  for(const facade of boxes.slice(0,2)){
    let edge=facade.x-facade.w/2
    const end=edge+facade.w,z=facade.z
    const gaps=rooms.filter(r=>r.z===z).flatMap(r=>[r.a,r.b]).sort((a,b)=>a-b)
    if(!gaps.length)continue
    for(const x of gaps){
      const right=x-.98,w=right-edge
      if(x===gaps[0])Object.assign(facade,{x:edge+w/2,w})
      else wall(edge+w/2,z,w,.4)
      const door={kind:'door',x,z,w:1.96,d:.27}
      boxes.push(door);newDoors.push(door)
      edge=x+.98
    }
    wall((edge+end)/2,z,end-edge,.4)
  }
  for(const {x,z,w,d,s} of rooms){
    // A staggered perimeter with a missing corner and an off-axis entrance.
    const edge=x+s*w/2,cut=1.36,step=d*.39
    wall(x-s*cut/2,z+s*d,w-cut,.32)
    wall(edge-s*cut,z+s*(d-step/2),.32,step)
    wall(edge-s*cut/2,z+s*(d-step),cut,.32)
    wall(edge,z+s*(d-step)/2,.32,d-step)
    wall(x-s*w/2,z+s*d/2,.32,d)
    // Return the facade into the main hall to create an alcove by the door.
    wall(x-s*(w/2-.05),z-s*.89,.32,1.8)
    const depth=.72
    for(let j=-2;j<=2;j++){
      boxes.push({kind:'scenery',x:x+j*(w-3)/5,z:z+s*(d-depth),w:1.25,d:.79})
    }
    // A dogleg screen leaves a deep pocket and two paths round the blind corner.
    wall(x-.9,z+s*d*.49,w*.32,.3)
    wall(x-.9+w*.16,z+s*d*.35,.3,d*.28)
  }
  // Stepped service shafts take bites out of the long, straight hall walls.
  const corners=[
    [-9,-9.2,6,1.6],[10.55,7,2.9,6],[14.4,-8.35,4.8,3.3],
    [33.5,8,5,4],[34.7,5,2.6,2],[57.6,-7.5,4.8,5],[54,-9,2.4,2]
  ]
  for(const [x,z,w,d] of corners)wall(x,z,w,d)
  return newDoors
}
