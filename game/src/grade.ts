import custom from './HappySanta-grade.json'
// Both the match and the preview start with a slight ripple in the corners.
export function penanceStrength(remaining:number){
  // Hold the final keyframe for the entire last second.
  return remaining>0?1-.82*Math.max(0,Math.min(1,(remaining-1)/59)):0
}
// The fourth column is the original baseline used to author the presets.
export const effects={
  exposure:['曝光',-100,100,0],contrast:['对比度',-60,80,0],sat:['饱和度',0,170,89],warm:['冷暖',-100,100,0],
  edge:['暗角',0,100,35],curve:['屏幕曲率',0,100,24],lines:['CRT 扫描线',0,100,24],
  moire:['摩尔纹',0,100,15],grain:['胶片颗粒',0,100,20],split:['色差',0,100,8],
  shake:['磁带抖动',0,100,2],ghost:['残影',0,100,0],pixel:['像素块',0,100,0],paperPixel:['清单像素块',0,100,0],paperStyle:['清单风格强度',0,100,100],
  poster:['色阶压缩',0,100,0],dither:['抖色',0,100,0],ink:['墨线描边',0,100,0],hatch:['阴影排线',0,100,0],
  glow:['高光晕染',0,100,0],risk:['追逐干扰',0,150,100],
  warp:['赎罪扭曲',0,100,62],spread:['侵入范围',0,100,70],pulse:['波动速度',0,100,40]
} as const
export type Key=keyof typeof effects
export type Grade=Record<Key,number>
export const keys=Object.keys(effects) as Key[]
export const original=Object.fromEntries(keys.map(k=>[k,effects[k][3]])) as Grade
export const defaults:Grade={...original,...custom.effects}
export const defaultName='游戏默认 · 冬夜'
export const preset:Record<string,Partial<Grade>>={
  [defaultName]:defaults,
  '夜班原版':{},
  '旧电视':{curve:76,lines:73,moire:48,grain:30,split:38,glow:44,edge:54,sat:74,contrast:9},
  '失真录像':{ghost:59,shake:46,grain:62,split:69,lines:30,moire:5,edge:50,warm:-22,sat:52,glow:54},
  '莫比斯线稿':{exposure:72,contrast:-22,poster:72,ink:78,hatch:62,grain:8,split:0,lines:0,moire:0,curve:0,sat:124,warm:17,edge:13},
  '低色深主机':{pixel:44,dither:57,poster:87,contrast:8,grain:6,lines:15,curve:0,moire:0,shake:0,split:0,exposure:14},
  '银盐黑白':{sat:0,contrast:34,grain:56,edge:67,glow:50,curve:0,moire:0,lines:0,split:0,exposure:33},
  '褪色相纸':{sat:52,contrast:-20,grain:40,edge:52,warm:57,glow:35,curve:0,lines:0,moire:0},
  '干净镜头':{sat:100,edge:0,curve:0,lines:0,moire:0,grain:0,split:0,shake:0}
}
export function parseGrade(raw:string){
  const obj=JSON.parse(raw)
  if(obj?.format!=='HappySanta.grade.1')throw Error()
  const grade={...defaults}
  for(const k of keys){
    const v=obj.effects[k], [,lo,hi]=effects[k]
    if(v===undefined&&['paperPixel','paperStyle','warp','spread','pulse'].includes(k))continue
    if(!Number.isFinite(v)||v<lo||v>hi)throw Error()
    grade[k]=v
  }
  return grade
}
// Migrate old automatic values only on first load. Later imports and manual
// changes (including a deliberate 60) keep their chosen mix.
export function savedGrade(raw:string,legacy:boolean){
  const grade=parseGrade(raw)
  if(legacy&&[35,36,60].includes(grade.paperStyle))grade.paperStyle=defaults.paperStyle
  return grade
}
export const encodeGrade=(effects:Grade)=>JSON.stringify({format:'HappySanta.grade.1',effects},null,2)
