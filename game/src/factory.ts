export type Box = {x:number,z:number,w:number,d:number,kind:string}
export const boxes:Box[] = []
function prop(kind:string,x:number,z:number,w:number,d:number) {
  const b = {x,z,w,d,kind}
  boxes.push(b)
  return b
}
for(const z of [-10,10]) prop('wall',24,z,72,.4)
for(const x of [-12,60]) prop('wall',x,0,.4,20)
for(const x of [12,36]) {
  for(const z of [-6,6]) prop('wall',x,z,.4,8)
  prop('gate',x,0,.4,4)
}
const tree = prop('tree',0,0,2.9,2.9)
const star = prop('desk',0,-7,2.6,1.2)
for(const x of [-5,5]){
  prop('desk',x,4,3.5,1.4)
  prop('crate',x,-3,2.3,3.6)
}
for(const z of [-7,7])prop('crate',9,z,2.5,2)
prop('desk',-9,-6,2.8,1.3)
for(const x of [19,25,30]){
  for(const z of [-4.5,4.5])prop('rack',x,z,1.6,6.2)
}
const name = prop('desk',22,-8.5,2,1)
const addr = prop('desk',27.5,8.5,2,1)
const press = prop('press',34,2.4,2.3,1.6)
const sled = prop('sled',40,0,3,1.8)
const lever = prop('lever',57,0,1.6,1.5)
prop('crate',48,0,6,5.5)
for(const x of [43,53.5]){
  prop('fence',x,4,2.7,1.4)
  prop('crate',x,-4,2,2)
}
const snip = prop('desk',48,8.5,2,1)
const cabinets=[[-3,-6],[6,7],[-9,1],[9,-3],[16,-5],[22,5],[32,-5],[38,-6],[55,6],[51,-8]].map(([x,z])=>prop('locker',x,z,1.4,1.1))
export const items = [
  {box:star,bit:1,label:'取走星灯',zone:0},
  {box:tree,bit:2,label:'点亮圣诞树',zone:0},
  {box:name,bit:4,label:'取姓名联',zone:1},
  {box:addr,bit:8,label:'取住址联',zone:1},
  {box:press,bit:16,label:'压印礼签',zone:1},
  {box:lever,bit:32,label:'拉下放行闸',zone:2},
  {box:snip,bit:64,label:'剪掉明年存根',zone:2},
  {box:sled,bit:128,label:'登上雪橇',zone:2},
  ...cabinets.map(box=>({box,bit:0,label:'躲进柜子',zone:0}))
]
export const jobs=['去备件台拿星灯','点亮大厅的圣诞树','找齐姓名联和住址联','在分拣台压好回家礼签','拉下装车站的放行闸','带上礼签，坐进雪橇']
export const flags=[1,2,12,16,32,128]
export const notes:Record<number,string>={
  1:'精灵便笺　「先绕过箱子，别让她看见你躲进柜里。」',
  2:'库门开启　·　老二开始查验，听到第三拍就停步。',
  4:'旧名册　「三姐妹从前的名字，也都写在品名栏。」',
  8:'去年的运单　「地址是家，可为什么每年都寄回这里？」',
  16:'品名　1225 号　·　是你。装车站已开，当心烟灰！',
  32:'雪橇已放行　·　鹿厩有把剪票钳，能剪去明年的存根。',
  64:'存根已剪　·　明年，他们找不到你了。'
}
export function distance(x:number,z:number,b:Box){
  return Math.hypot(Math.max(0,Math.abs(x-b.x)-b.w/2),Math.max(0,Math.abs(z-b.z)-b.d/2))
}
export function open(b:Box,stage:number){
  return b.kind==='gate' && stage >= (b.x===12?1:2)
}
export function ready(bit:number,mask:number){
  return !(bit&mask) && (bit!==2 || !!(mask&1)) && (bit!==16 || (mask&12)===12) && (bit!==128 || !!(mask&32))
}
