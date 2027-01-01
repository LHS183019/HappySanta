import {appeals} from './closing.ts'

// Keep gameplay and audio independent of the text chosen for the result screen.
export const cause={
  locker:'她看见你进柜了。先绕过实心障碍，再藏身。',
  chase:'Jane追上了你。直跑甩不掉她，绕过障碍再藏起来。',
  freeze:'第三拍后你还在走。听到「通过」再动。',
  circle:'灰圈已经闭合。换另一条路，或等她离开。',
  follow:'轮到青蒸了。让她留在视野里，她就走不动。',
  gift:'那只礼盒在哼歌。盒盖打开前，离它远一点。'
}
export const scenes=[
  ['factory','工厂','freeze','青蒸 · 木头人',cause.freeze],
  ['factory','工厂','follow','青蒸 · 尾随',cause.follow],
  ['factory','工厂','chase','Jane · 追击',cause.chase],
  ['factory','工厂','locker','Jane · 发现躲藏',cause.locker],
  ['factory','工厂','gift','老周 · 礼盒',cause.gift],
  ['duel','终战','duel1','周静怡 · 第一阶段','红圈收满前闪避，或靠近后用奶啸断魂打断她。'],
  ['duel','终战','duel2','周静怡 · 第二阶段','全场坠击落地前闪避。她在空中时用奶弹或召唤援军，落地后再近攻。'],
  ['manor','纸嫁夜','bride','新娘 · 追击',cause.chase.replace('Jane','新娘')],
  ['manor','纸嫁夜','cabinet','新娘 · 发现躲藏',cause.locker],
  ['manor','纸嫁夜','stop','木头人',cause.freeze],
  ['manor','纸嫁夜','circle','灰圈合拢',cause.circle]
] as const
const subtitles:[string,string,string[]][]=[
  ['wake','醒来与操作',[
    '我在哪里？',
    '这是什么...好孩子任务清单?',
    '有人吗？',
    '[ Space ]  按住查看清单',
    '[ F ]  开关手电筒',
    '[ 1 ]  喝能力饮料',
    '按 C 蹲下，让她更难发现你。',
    '按住左上角纸签查看清单',
    '轻触手电图标开关手电筒',
    '轻触饮料罐，喝能力饮料',
    '轻触「蹲」蹲下，让她更难发现你。',
    '好暗啊...四周会有什么照明工具吗？'
  ]],
  ['sisters','三姐妹',[
    '老天爷，那是什么东西...',
    '轮到你喽',
    '轮到我啦',
    '三',
    '二',
    '一',
    '停步'
  ]],
  ['stock','补给与提示',[
    '装入电池，手电重新亮了。',
    '备用电池 +1',
    '能力饮料 +1',
    '能力饮料用完了。找找侧室里的红罐。',
    '已自动换电　·　备用电池 {n}',
    '手电没电了。去侧室找电池。',
    '门口被挡住了，退开一步再关。',
    '电量耗尽，去侧室找电池。',
    '下一区已开放',
    '最后一区已开放'
  ]],
  ['ride','雪橇与入场',[
    '快走！',
    '她们要追上来了！',
    '前面是悬崖！',
    '推动摇杆，走进灯笼下的门',
    'WASD　走进灯笼下的门'
  ]],
  ['fight','终战',[
    '唉，又是类魂',
    '哎，天要亡我大宋...',
    '哈哈哈哈，战至最后一刻！',
    '现在闪避！',
    '全场坠击　·　落地前闪避'
  ]],
  ['appeal','返校 · 说服',[...appeals]],
  ['school','返校 · 后续',[
    '周静怡　我认错了人……我去把他们放出来。',
    '北京一〇一中学　·　新学期',
    '周静怡　今天谁去食堂占座？'
  ]],
  ['end','结局',[
    '最后一张存根',
    '派送完成',
    '新学期第一天。周静怡和老许、老王、老潘一起走进了北京一〇一中学。',
    '只有你上了岸',
    '船里多了一双鞋',
    '婚书化成灰。天亮后，河面漂过三件空嫁衣。',
    '上岸时，脚下响了两声铃。你低下头，绣花鞋已经穿在了自己脚上。',
    '地图预览完成',
    '已完成所有区域的任务。本次预览没有改动存档。'
  ]],
  ['verb','互动',[
    '开门',
    '关门',
    '离开藏柜',
    '拾取能力饮料',
    '拾取手电筒',
    '拾取电池',
    '查看{title}'
  ]],
  ['factoryNote','工厂任务',[
    '精灵便笺　「先绕过箱子，别让她看见你躲进柜里。」',
    '库门开启　·　青蒸开始查验，听到第三拍就停步。',
    '旧名册　「三姐妹从前的名字，也都写在品名栏。」',
    '去年的运单　「地址是家，可为什么每年都寄回这里？」',
    '品名　1225 号　·　是你。装车站已开，小心会哼歌的礼盒！',
    '雪橇已放行　·　维修间有把剪票钳，能剪去明年的存根。',
    '存根已剪　·　明年，他们找不到你了。'
  ]],
  ['factoryUse','工厂互动',[
    '取走星灯',
    '点亮圣诞树',
    '取姓名联',
    '取住址联',
    '压印礼签',
    '拉下放行闸',
    '剪掉明年存根',
    '登上雪橇',
    '躲进柜子'
  ]],
  ['estateNote','纸嫁夜任务',[
    '鞋底绣着一行小字。「别让她看见你进衣柜。」',
    '轿帘里伸出三双脚。远处有人喊，第三声梆子响了就别动。',
    '红衣袖口缝着戏单。三姐妹轮着演新娘，今晚该轮到谁了？',
    '白衣里藏着一封信。「小妹，咱们明明都上了船，怎么还在台上？」',
    '纸人齐声叫出你的名字。渡口开了，纸灰落在哪边，就绕另一边走。',
    '水闸升起，船底传来叩门声。「烧了白事铺的婚书，我们才能下船。」',
    '火苗舔过你的名字。三双湿脚印从船边一直延伸到岸上。'
  ]],
  ['estateUse','纸嫁夜互动',[
    '取走绣花鞋',
    '将绣花鞋放进花轿',
    '取走红戏服',
    '取走白戏服',
    '给纸人换戏服',
    '拉起水闸',
    '烧掉婚书',
    '登上乌篷船',
    '躲进衣柜'
  ]]
]
// Original school.0–4 contained the superseded monologues. Preserve school.5–7
// for the epilogue so old saves never put a different speaker's text on screen.
export const captions=subtitles.flatMap(([part,label,values])=>values.map((source,i)=>
  [part,label,'sub.'+part+'.'+(part==='school'?i+5:i),source.length>13?source.slice(0,12)+'…':source,source] as const))
const ids=new Map(captions.map(row=>[row[4],row[2]]))
export function subtitle(lines:Lines,source:string){
  const id=ids.get(source)
  return id?lines[id]:source
}
export type Lines=Record<string,string>
export const original:Lines={factory:'你没能离开工厂',duel:'你倒在了周静怡的剑下',manor:'你成了第四个纸人',
  retry:'重来一次',home:'返回标题',...Object.fromEntries([...scenes,...captions].map(s=>[s[2],s[4]])),
  freeze:'没玩过木头人吗？',follow:'没玩过木头人吗？',chase:'她曾是女子组长跑冠军',locker:'她不是瞎子',
  gift:'喜欢这个圣诞礼物吗？',duel1:'周大将军风韵犹存、宝刀未老',duel2:'提示：善用闪避',
  "sub.wake.5":"[ 1 ]  消耗能力饮料（获得短暂加速）",
  "sub.wake.6":"[ C ] 蹲下（更难被发现）",
  "sub.wake.9":"轻触饮料罐可消耗能力饮料获得加速",
  "sub.sisters.6":"木头人",
  "sub.stock.0":"装入电池，手电重新亮了",
  "sub.stock.3":"能力饮料用完了...",
  "sub.stock.5":"没有电池了...",
  "sub.stock.7":"电量耗尽...",
  "sub.school.5":"周静怡　终究是做错了...我去把小奶娃都放回家吧",
  "sub.school.7":"周静怡　是啊，今天吃什么？",
  "sub.factoryNote.0":"谁留下的纸条...?",
  "sub.factoryNote.1":"有什么打开了...",
  "sub.factoryNote.2":"这是...三胞胎?",
  "sub.factoryNote.3":"写满了地址",
  "sub.factoryNote.4":"工人留下的吗",
  "sub.factoryNote.5":"雪橇已放行",
  "sub.factoryNote.6":"存根已剪，可以登上雪橇了"
}
export const limit=(id:string)=>id==='retry'||id==='home'?8:['factory','manor','duel'].includes(id)?20:96
const format='HappySanta.failures.1'
export function encode(lines:Lines){return JSON.stringify({format,lines},null,2)}
export function decode(raw:string){
  const data=JSON.parse(raw)
  if(data?.format!==format||!data.lines)throw Error('无法识别文案文件')
  const copy={...original}
  for(const key of Object.keys(copy)){
    const value=data.lines[key]
    if(key.startsWith('sub.')&&value===undefined)continue
    if(typeof value!=='string'||!value.trim()||value.length>limit(key))throw Error('请检查空白或过长的文案')
    copy[key]=value
  }
  return copy
}
export function readLines(key:string){
  try{return decode(localStorage.getItem(key)??'')}catch{return {...original}}
}
export function failure(lines:Lines,reason:string,night:boolean,duel:boolean,second:boolean){
  const section=duel?'duel':night?'manor':'factory'
  const source=night?reason.replace('Jane','新娘'):reason
  const id=duel?(second?'duel2':'duel1'):scenes.find(s=>s[0]===section&&s[4]===source)?.[2]
  return {title:lines[section],hint:id?lines[id]:source}
}
