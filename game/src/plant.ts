import type {Box} from './factory'

// Architectural plan in metres. The view point doubles as a clear patrol stop.
// The first four numbers are the extents, the last four describe a sight line.
function space(label:string,l:number,t:number,r:number,b:number,x:number,z:number,tx:number,tz:number){
  return {label,l,t,r,b,x,z,tx,tz,stage:x<20?0:x<60?1:2}
}
export const suites=[
  space('包装耗材库',-12,-23,-4,-17,-7,-18.5,-10,-21),
  space('员工通道',-31,-6,-20,-2,-22,-4,-29,-4),
  space('杂物间',-30,6,-23,11.5,-25,7.5,-29,10),
  space('更衣室',-32,-2,-20,6,-22,3.5,-29,1),
  space('休息室',1,-25,11,-17,3,-19,8,-23),
  space('茶水间',11,-23.5,16.5,-17,12.5,-19,15,-22),
  space('盥洗室',-6,17,3,24,-3,18.5,1,22),
  space('洗手间',3,17,12,25,5,20,9,23),
  space('退件检查',26,-24,35,-17,29,-19,33,-23),
  space('退信处',35,-24,44,-17,37,-19,41,-22),
  space('档案走廊',26,-27,35,-24,28,-25.5,35,-25.5),
  space('档案室',35,-30,41,-24,36.5,-25.5,39,-29),
  space('打单室',29,17,36,24,31,18.5,34,22),
  space('调度办公室',36,17,44,23,42,18.5,38,22),
  space('交班廊',44,17,50,20,48,18.5,44,18.5),
  space('备件库',70,-22,78,-17,72,-18.5,76,-21),
  space('维修间',78,-25,88,-17,85,-18.5,81,-22),
  space('配电间',82,12,90,17,84,13.5,88,15),
  space('装卸值班室',90,11,100,17,92,12.5,98,15),
  space('司机签收处',93,17,100,22,95,18.5,98,21),
  space('暂存间',-16.5,17,-8.5,24,-12.5,22,-12.5,17)
]
// High-bay partitions cut into the existing warehouse floor. Leave its
// original concrete, shelving and overhead industrial lighting in place.
export const bays=[
  space('收货区',20,-17,32,-3.6,30,-6,23,-10),
  space('待发区',48,9,60,17,50,12,57,13),
  space('设备间',92,-17,100,-7,94,-9,98,-15),
  space('维修前室',82.5,-17,92,-11.5,83.8,-15,87,-13),
  space('周转箱库',60,7.9,71.7,17,65,12,68,15)
]
export const bayGaps:[number,number,boolean,number][]=[
  [25,-3.6,false,3.1],[32,-10,true,2.2],[48,13.6,true,2.8],[51,6.55,true,2.1],
  [84.2,-11.5,false,2.15],[92,-14,true,1.8],[94,-7,false,2.1],
  [63.6,7.9,false,2.9],[71.7,12,true,2.1]
]
export const westEdge=Math.min(-20,...suites.map(r=>r.l))
export const onPlant=(x:number,z:number)=>(x>=-20&&x<=100&&Math.abs(z)<=17)||suites.some(r=>x>=r.l&&x<=r.r&&z>=r.t&&z<=r.b)
export const portals=[
  // x, z, door finish key, patrol sequence past the threshold
  [-7,-17,'包装耗材库',[0]],[3,-17,'休息室',[4,5]],[-3,17,'盥洗室',[6,7]],
  [-20,-4,'员工通道',[1,3]],[-20,4,'更衣室',[3,1]],
  [29,-17,'退件检查',[8,10,11,9]],[41,-17,'退信处',[9,11,10,8]],
  [31,17,'打单室',[12,13,14]],[46,17,'调度办公室',[14,13,12]],
  [72,-17,'备件库',[15,16]],[84,-17,'维修间',[16,15]],
  [84,12,'配电间',[17,18]],[97,11,'装卸值班室',[18,17]],[-12.5,17,'暂存间',[20]]
] as const
// Permanent open doorways. A vertical partition has a passage along X.
export const openings:[number,number,boolean,number][]=[
  [-28,-2,false,2],[-25.5,6,false,1.75],[11,-19.5,true,2.6],[3,20,true,1.85],
  [35,-19.5,true,1.55],[28,-24,false,1.45],[35,-25.5,true,1.55],[39,-24,false,1.55],
  [36,22,true,1.7],[44,18.5,true,1.7],[78,-19,true,2.25],
  [90,14,true,1.5],[95,17,false,1.6]
]
type Fixture='shelves'|'cart'|'bench'|'lockers'|'sofa'|'table'|'sink'|'stall'|'cleaning'|'coffee'|'fridge'|'files'|'bins'|'terminal'|'printer'|'tools'|'power'|'boiler'|'mail'|'goat'|'nisse'|'clock'
export const startCart={x:-9.41,z:19.5}
export const startShelf={x:-15.6,z:20.6,width:4.92}
export const fixtures:[Fixture,number,number,number,number,number?][]=[
  // angle in quarter turns. Local +Z is the front.
  ['shelves',startShelf.x,startShelf.z,startShelf.width,1,1],['bench',-10.89,23.25,2.98,.77,2],
  ['cart',startCart.x,startCart.z,1.83,.84,3],['goat',-14.25,18.15,1.1,.55],
  ['shelves',-11.2,-20,4.6,1,1],['shelves',-7.9,-22.2,4.9,1],
  ['cart',-5.3,-19.7,1.45,.96,3],['goat',-9,-20,1.1,.55,1],
  ['power',99.1,-13,5.4,1.26,3],['boiler',93.46,-15.48,1.96,1.96],
  ['clock',-25,-5.57,2.5,.35],['bench',-30.37,-4,2.74,.58,1],
  ['cleaning',-29.19,8.8,4.45,1.05,1],['cart',-26,10.65,1.65,.8,2],
  ['shelves',-23.86,9,3.5,1,3],
  ['lockers',-31.33,2,6.8,.82,1],['lockers',-23.74,-1.32,5.8,.82],
  ['bench',-27.2,2,3.85,.67],['nisse',-30.1,5.1,.88,.84,2],
  ['sofa',4.2,-24.12,3.75,1.13],['table',7.7,-21.3,2.87,2.05],
  ['coffee',13.2,-22.73,3.25,.89],['fridge',15.54,-22.55,.87,1.16],
  ['goat',9.8,-24,1.13,.57],['sink',-5.3,20.5,4.5,.92,1],
  ['sink',.85,23.3,3.32,.81,2],['stall',7.5,23.48,7.8,2.46,2],
  ['bins',26.83,-20.55,4.4,.95,1],['mail',31.71,-21.55,3.6,1.28],
  ['cart',33.9,-18.2,1.62,.81],['files',35.7,-22.27,2.47,.86,1],
  ['bins',43.2,-20.63,4.86,1.03,3],['goat',41.82,-23.3,1.12,.6],
  ['files',31.8,-26.45,4.75,.61],['files',35.73,-28.3,2.42,.95,1],
  ['files',40.3,-27.2,4.74,.95,3],['files',38.05,-28.53,2.26,.9,1],
  ['printer',30,23,1.36,1.06,2],['files',34,23.36,2.86,.8,2],
  ['terminal',39.15,20.1,2.8,1.46,2],['files',41.42,22.3,3.9,.83,2],
  ['clock',47.6,19.58,2.41,.4,2],['shelves',74,-21.24,6.8,1.01],
  ['boiler',79.36,-23.69,1.92,1.94],['tools',84.82,-24.13,4.66,1.02],
  ['cart',79.4,-18.25,1.82,1.03],['nisse',81.55,-24.15,.96,.85],
  ['power',86,16.17,6.88,1.11,2],['power',88.28,12.7,2.85,.81],
  ['terminal',94.9,14.53,3,1.33],['files',99.25,13.8,4.7,.89,3],
  ['mail',97.26,21.06,4.3,1.14,2],['bench',99.34,18.55,2.28,.68,3]
]

export const fixtureBoxes:Box[][]=[]
export function plant(boxes:Box[]){
  const doors:Box[]=[]
  // Merge shared room edges before cutting the openings. A jamb cannot leave
  // a duplicate collider across the neighbouring room's half of the doorway.
  const lines=new Map<string,[number,number][]>()
  function line(vertical:boolean,at:number,from:number,to:number){
    const k=Number(vertical)+':'+at
    if(!lines.has(k))lines.set(k,[])
    lines.get(k)!.push([from,to])
  }
  for(const z of [-17,17])line(false,z,-20,100)
  line(true,-20,-17,17)
  for(const r of suites){
    for(const x of [r.l,r.r])if(x!==100)line(true,x,r.t,r.b)
    for(const z of [r.t,r.b])line(false,z,r.l,r.r)
  }
  line(true,100,17,22)
  line(false,-3.6,20,32);line(true,32,-17,-3.6)
  line(true,48,9,17);line(false,9,48,51);line(true,51,4.4,9)
  line(false,4.4,51,55.5);line(true,55.5,4.4,9);line(false,9,55.5,60)
  line(false,-11.5,82.5,92);line(true,82.5,-17,-11.5)
  line(true,92,-17,-7);line(false,-7,92,100)
  line(false,7.9,60,71.7);line(true,71.7,7.9,17)
  const gaps=[...openings,...bayGaps]
  for(const [x,z] of portals){
    const west=x===-20
    gaps.push([x,z,west,1.96])
    const door={kind:'door',x,z,w:west?.27:1.96,d:west?1.96:.27}
    boxes.push(door);doors.push(door)
  }
  let facade=0
  for(const [key,list] of lines){
    const [vertical,at]=key.split(':').map(Number)
    const merged:[number,number][]=[]
    for(const [a,b] of list.sort((u,v)=>u[0]-v[0])){
      const last=merged.at(-1)
      if(last&&last[1]>=a)last[1]=Math.max(last[1],b)
      else merged.push([a,b])
    }
    const cuts=gaps.filter(([x,z,v])=>+v===vertical&&(v?x:z)===at)
      .map(([x,z,v,w])=>[v?z:x,w/2]).sort((a,b)=>a[0]-b[0])
    for(const [a,b] of merged){
      let begin=a
      function segment(end:number){
        if(end-begin<.01)return
        const mid=(begin+end)/2,len=end-begin
        const wall={kind:'wall',x:vertical?at:mid,z:vertical?mid:at,w:vertical?.28:len,d:vertical?len:.28}
        if(!vertical&&Math.abs(at)===17&&begin===-20)Object.assign(boxes[facade++],wall)
        else if(vertical&&at===-20&&begin===-17)Object.assign(boxes[2],wall)
        else boxes.push(wall)
      }
      for(const [center,r] of cuts)if(center>a&&center<b){segment(center-r);begin=center+r}
      segment(b)
    }
  }
  for(const [kind,x,z,w,d,q=0] of fixtures){
    const first=boxes.length
    if(kind==='stall'){
      for(const s of [-1,1])boxes.push({kind:'scenery',x:x+s*w/3,z,w:w/3,d})
      boxes.push({kind:'scenery',x,z:z+.42,w:w/3,d:1.52})
    }else boxes.push({kind:'scenery',x,z,w:q%2?d:w,d:q%2?w:d,low:['cart','bench','sofa','table','sink','bins','coffee'].includes(kind)})
    fixtureBoxes.push(boxes.slice(first))
  }
  return doors
}
