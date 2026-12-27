import {annex} from './annex.ts'
import type { Box } from './factory'

export const zones = ['花轿堂', '旧戏台', '沉灯渡']
export const boxes: Box[] = []
function prop(kind: string, x: number, z: number, w: number, d: number) {
  const box = { kind, x, z, w, d }
  boxes.push(box)
  return box
}

for (const z of [-10, 10]) prop('wall', 24, z, 72, .4)
for (const x of [-12, 60]) prop('wall', x, 0, .4, 20)
for (const x of [12, 36]) {
  for (const z of [-6, 6]) prop('wall', x, z, .4, 8)
  prop('gate', x, 0, .4, 4)
}

// 花轿堂。轿子两侧各有一条近路，贴着屏风可以绕开追来的新娘。
const palanquin = prop('shrine', 0, 0, 3.4, 2.6)
const shoes = prop('desk', 0, -7, 2.4, 1.1)
for (const x of [-5, 5]) {
  prop('screen', x, 3.5, 3.2, .55)
  prop('screen', x, -3.6, .55, 4)
}

// 旧戏台挡住青蒸的视线。两件戏服可任意顺序收集，绕到台后才能见到纸人。
prop('stage', 24, 0, 4, 5)
const red = prop('desk', 29.3, -12.55, 2, 1)
const white = prop('desk', 25.8, 12.05, 2, 1)
const figures = prop('altar', 34, 0, 1.8, 2)
prop('screen', 18, 4, .55, 4)
prop('screen', 30, -4, .55, 4)

// 沉灯渡。水池两侧保留两条独立的通路，落灰时可从另一侧回船。
const boat = prop('boat', 40, 0, 3, 1.8)
const winch = prop('winch', 57, 0, 1.6, 1.5)
prop('pool', 48, 0, 6, 5.5)
for (const x of [43, 53.5]) {
  prop('fence', x, 4, 2.7, 1.4)
  prop('crate', x, -4, 2, 2)
}
const contract = prop('desk', 48.8, 11.55, 2, 1)
const cabinets = [
  [-3, -6], [6, 7], [-9, 1], [9, -3],
  [16, -5], [22, 5], [32, -5],
  [38, -6], [55, 6], [51, -8],
].map(([x, z]) => prop('locker', x, z, 1.4, 1.1))

export const sideDoors=annex(boxes,true)
export const items = [
  { box: shoes, bit: 1, label: '取走绣花鞋', zone: 0 },
  { box: palanquin, bit: 2, label: '将绣花鞋放进花轿', zone: 0 },
  { box: red, bit: 4, label: '取走红戏服', zone: 1 },
  { box: white, bit: 8, label: '取走白戏服', zone: 1 },
  { box: figures, bit: 16, label: '给纸人换戏服', zone: 1 },
  { box: winch, bit: 32, label: '拉起水闸', zone: 2 },
  { box: contract, bit: 64, label: '烧掉婚书', zone: 2 },
  { box: boat, bit: 128, label: '登上乌篷船', zone: 2 },
  ...cabinets.map(box => ({
    box, bit: 0, label: '躲进衣柜', zone: box.x < 12 ? 0 : box.x < 36 ? 1 : 2,
  })),
]

export const jobs = [
  '到花轿后取绣花鞋', '将绣花鞋放进花轿',
  '找齐红白两件戏服', '给台后的纸人换戏服',
  '拉起沉灯渡的水闸', '回到渡口，登上乌篷船',
]
export const notes: Record<number, string> = {
  1: '鞋底绣着一行小字。「别让她看见你进衣柜。」',
  2: '轿帘里伸出三双脚。远处有人喊，第三声梆子响了就别动。',
  4: '红衣袖口缝着戏单。三姐妹轮着演新娘，今晚该轮到谁了？',
  8: '白衣里藏着一封信。「小妹，咱们明明都上了船，怎么还在台上？」',
  16: '纸人齐声叫出你的名字。渡口开了，纸灰落在哪边，就绕另一边走。',
  32: '水闸升起，船底传来叩门声。「烧了白事铺的婚书，我们才能下船。」',
  64: '火苗舔过你的名字。三双湿脚印从船边一直延伸到岸上。',
}
