export const limits={
  sight:[12,3,40,'Jane · 发现'],track:[16,4,50,'Jane · 追踪'],hear:[7,1,25,'Jane · 听跑步'],grab:[.85,.5,3,'Jane · 抓取'],
  stripe:[26,5,48,'青蒸 · 木头人'],stalk:[35,5,60,'青蒸 · 靠近'],touch:[1.12,.5,3,'青蒸 · 抓取'],
  alert:[6.2,2,14,'老周 · 惊动'],trap:[3,1,7,'老周 · 抓取']
} as const
export type RangeKey=keyof typeof limits
export const rangeKeys=Object.keys(limits) as RangeKey[]
export const radii=Object.fromEntries(rangeKeys.map(k=>[k,limits[k][0]])) as Record<RangeKey,number>
export const parcelsAt=[
 [62,-12],[66,-6],[68,-2],[73,-9],[75,-15],[77,-7.65],[83,-8.3],[88,-2],[94,-2],
 [62,10],[65,5.6],[70,2],[73,8.7],[76,12.7],[82,7.9],[87,3],[92,2],[98,6.8]
].map(([x,z])=>({x,z}))
export type Entry={title:string,date:string,text:string,back?:string,image:string}
export const pages:Entry[]=[
 ['夹在柜门里的纸条','','我还以为她来带路，那个戴眼镜的姑娘是疯子。救命。她明明已经跟丢我了，为什么……'],
 ['一家人','','Jane　　青蒸　　老周'],
 ['港口晚报剪报','1989 年 12 月 27 日','人与奶龙合办的第一家玩具厂开工\n礼物车队昨夜抵达港口。奶蛙工人将和人类司机共同值班。\n我永远不会忘记！'],
 ['青蒸的值班日记','24 DEC 1998','有人说分拣机坏了，嘻嘻，是大姐把奶蛙的签都送进了封口机。\n\n穿上圣诞老人的衣服，这样谁都会开门~'],
 ['故障重复发生','20 DEC 1998','12.20　分拣机卡签，清理导轨，复位。\n12.21　分拣机再度停转，换传动带。\n12.22　分拣机错投，礼签落入封口机。\n12.23　分拣机故障复现，申请停机。'],
 ['《奶龙群众的灵魂：漫长的人权斗争》','','作者：雪莉·安妮·克劳西斯']
].map(([title,date,text])=>({title,date,text,back:'',image:''}))
export const defaults=()=>({story:pages.map(p=>({...p})),ranges:{...radii}})
export function readExtras(v:{story?:Entry[],ranges?:typeof radii}){
  const result=defaults()
  for(const k of rangeKeys){
    const n=v.ranges?.[k], [,min,max]=limits[k]
    if(typeof n==='number'&&n>=min&&n<=max)result.ranges[k]=n
  }
  result.story.forEach((p,i)=>{
    const o=v.story?.[i]
    if(!o||/^\s*to[：:\s]*agent/i.test(o.text))return
    for(const k of ['title','date','text'] as const)if(typeof o[k]==='string')p[k]=o[k].slice(0,k==='text'?1800:80)
    if(typeof o.back==='string')p.back=o.back.slice(0,300)
    if(typeof o.image==='string'&&/^data:image\/(jpeg|png|webp);base64,/.test(o.image))p.image=o.image
  })
  return result
}
