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
export type Lines=Record<string,string>
export const original:Lines={factory:'你没能离开工厂',duel:'你倒在了周静怡的剑下',manor:'你成了第四个纸人',
  retry:'重来一次',home:'返回标题',...Object.fromEntries(scenes.map(s=>[s[2],s[4]]))}
export const limit=(id:string)=>id==='retry'||id==='home'?8:['factory','manor','duel'].includes(id)?20:96
const format='HappySanta.failures.1'
export function encode(lines:Lines){return JSON.stringify({format,lines},null,2)}
export function decode(raw:string){
  const data=JSON.parse(raw)
  if(data?.format!==format||!data.lines)throw Error('无法识别文案文件')
  const copy={...original}
  for(const key of Object.keys(copy)){
    const value=data.lines[key]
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
