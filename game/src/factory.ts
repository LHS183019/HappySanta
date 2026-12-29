import {annex} from './annex.ts'
export type Box = {x:number,z:number,w:number,d:number,kind:string,low?:boolean}
export const rooms = [0, 40, 80]
export const doors = [20, 60]
export const spawns = [{x:-12.5,z:22}, ...doors.map(x=>({x:x+1.4,z:0}))]
export const boxes:Box[] = []
function prop(kind:string,x:number,z:number,w:number,d:number) {
  const b = {x,z,w,d,kind}
  boxes.push(b)
  return b
}
for(const z of [-17,17]) prop('wall',40,z,120,.4)
for(const x of [-20,100]) prop('wall',x,0,.4,34)
for(const x of doors) {
  for(const z of [-9.75,9.75]) prop('wall',x,z,.4,14.5)
  prop('gate',x,0,.4,5)
}

// The wrapping benches leave a dogleg behind the tree. Both side workshops
// return to the star desk without crossing the central packing line.
const tree = prop('tree',0,0,2.9,2.9)
const star = prop('desk',0,-13,2.6,1.2)
prop('crate',4,-6.5,6,2)
prop('crate',-5,-8,2.4,7)
prop('crate',-11,-4,6,2)
prop('crate',-14,4,2.5,8)
prop('desk',-10,11,6,1.5)
prop('desk',-14,-12,5,1.5)
prop('desk',-7,1,5,1.5)
prop('crate',-5,7,2,5)
prop('desk',6,6,5,1.6)
prop('crate',11,0,2.8,5)
prop('crate',12,-10,3,6)
prop('desk',7,-13,4,1.6)
prop('desk',16,-5,4,1.6)
prop('crate',12,10,5,3)
prop('desk',5,14,6,1.4)

// Three staggered aisles; cross the exposed inspection strip or duck out
// through the outer bypasses around the two endcaps.
const name = prop('desk',40.5,-21.55,2,1)
const addr = prop('desk',33.5,21.05,2,1)
const press = prop('press',56,3,2.3,1.6)
for(const [x,z,d] of [
  [27,-7,6.2],[27,5,6],[37,-12,5],[37,0,9],[37,11,7],
  [44,-6,9],[44,7,10],[53,-9,7],[54.45,7.65,5.9],
]) prop('rack',x,z,1.6,d)
prop('crate',31,7,3,3)
prop('crate',25,12,5,2)
prop('crate',47,-14,7,2)
prop('crate',56,13,4,2)
prop('desk',23,-11,3,1.4)
prop('desk',56,-3.5,4,1.5)

// Narrow the two loading lanes only at the chimney mouths, then open them
// into flanking pens and back corridors. Each route has a return path.
const sled = prop('sled',66,0,3,1.8)
const lever = prop('lever',96,0,1.6,1.5)
const snip = prop('desk',83,-20.05,2,1)
prop('crate',80,0,10,11)
prop('crate',80,-15,4,3.4)
prop('crate',80,15.7,4,1.8)
for(const sign of [-1,1]){
  prop('crate',80,sign*6.1,3,1.2)
  prop('crate',72,sign*4,2,5)
  prop('fence',68,sign*9,7,1.2)
  prop('crate',90,sign*8,2,6)
  prop('fence',94,sign*5,4,1)
}
prop('desk',66,-14,4,1.4)
prop('crate',86,-13,2.5,3)
prop('crate',68,15,6,2)
const cabinets=[
  [-3.7,-13.4],[-10,-7],[-15,11],[-4,3],[6,10],[8,-3],[16,7],
  [23,-5],[24,7],[35,-11],[35,9],[42,-4],[46,9],[51,-9],[57,7],
  [63,-7],[68,7],[74,-12],[85,8],[94,9],[87,-4],[96,-10],
].map(([x,z])=>prop('locker',x,z,1.4,1.1))
export const sideDoors=annex(boxes,false)
export const items = [
  {box:star,bit:1,label:'取走星灯',zone:0},
  {box:tree,bit:2,label:'点亮圣诞树',zone:0},
  {box:name,bit:4,label:'取姓名联',zone:1},
  {box:addr,bit:8,label:'取住址联',zone:1},
  {box:press,bit:16,label:'压印礼签',zone:1},
  {box:lever,bit:32,label:'拉下放行闸',zone:2},
  {box:snip,bit:64,label:'剪掉明年存根',zone:2},
  {box:sled,bit:128,label:'登上雪橇',zone:2},
  ...cabinets.map(box=>({box,bit:0,label:'躲进柜子',zone:box.x<doors[0]?0:box.x<doors[1]?1:2}))
]
export const jobs=['去备件台拿星灯','点亮大厅的圣诞树','找齐姓名联和住址联','在分拣台压好回家礼签','拉下装车站的放行闸','带上礼签，坐进雪橇']
export const flags=[1,2,12,16,32,128]
export const notes:Record<number,string>={
  1:'精灵便笺　「先绕过箱子，别让她看见你躲进柜里。」',
  2:'库门开启　·　青蒸开始查验，听到第三拍就停步。',
  4:'旧名册　「三姐妹从前的名字，也都写在品名栏。」',
  8:'去年的运单　「地址是家，可为什么每年都寄回这里？」',
  16:'品名　1225 号　·　是你。装车站已开，小心会哼歌的礼盒！',
  32:'雪橇已放行　·　维修间有把剪票钳，能剪去明年的存根。',
  64:'存根已剪　·　明年，他们找不到你了。'
}
export function distance(x:number,z:number,b:Box){
  return Math.hypot(Math.max(0,Math.abs(x-b.x)-b.w/2),Math.max(0,Math.abs(z-b.z)-b.d/2))
}
export function open(b:Box,stage:number){
  return b.kind==='opened'||b.kind==='gate' && stage >= (b.x===12||b.x===doors[0]?1:2)
}
export function ready(bit:number,mask:number){
  return !(bit&mask) && (bit!==2 || !!(mask&1)) && (bit!==16 || (mask&12)===12) && (bit!==128 || !!(mask&32))
}
