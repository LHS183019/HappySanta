// Cinematic time, independent of the recording length. The camera, acting and
// subtitles all sample this timeline, including when a player replaces a take.
export const speeches=['persuade','persuadeWang','persuadeXu'] as const
export const closingLines=[...speeches,'regret','releaseFrogs','schoolLunch'] as const
// Jingyi's reply has two takes under one caption. The last exchange is at school.
const cues=[[1.5,5.1],[5.1,8.7],[8.7,12.3],[12.3,13.75],[13.75,16.6],[19,22.6]] as const
export function closingVoice(t:number){
  return cues.findIndex(([start,end])=>t+1e-8>=start&&t+1e-8<end)
}
// Indices in the character wardrobe. Stage each speaker in shot order.
export const castOrder=[2,1,0] as const
export const appeals=[
  '老潘　我不会让奶蛙死在你手上',
  '老潘　你把奶蛙逐出一〇一中学',
  '老潘　一〇一中学也不会因此变得更好',
  '老王　停止杀戮吧',
  '老王　防下屠刀，立地成佛',
  '老许　静怡',
  '老许　现在已经不用守城了',
  '老许　我们一起生活吧'
] as const
// Sentence starts (seconds) in the three uninterrupted recordings. Map their
// pauses into the same 3.6-second shot as closingStep, including its tail.
const shots=[
  {start:1.5,length:10.601,first:0,breaks:[4.0,6.95]},
  {start:5.1,length:6.506,first:3,breaks:[2.34]},
  {start:8.7,length:5.567,first:5,breaks:[1.24,3.60]}
]
const shotSpan=3.6,tail=.22
export function speaker(t:number){
  // Do not let roundoff at a cut consume a full real-time frame in the next shot.
  const time=t+1e-8
  return time<1.5||time>=12.3?-1:time<5.1?0:time<8.7?1:2
}
export function appeal(t:number){
  const shot=shots[speaker(t)]
  if(!shot)return ''
  const elapsed=(t-shot.start)*(shot.length+tail)/shotSpan
  let line=shot.first
  for(const at of shot.breaks)if(elapsed>=at)line++
  return appeals[line]
}
export function closingStep(t:number,dt:number,duration:number){
  const cue=cues[closingVoice(t)]
  if(!cue)return t<1.5?Math.min(dt,1.5-t):t<19?Math.min(dt,19-t):dt
  const span=cue[1]-cue[0]
  return Math.min(cue[1]-t,dt*span/Math.max(span,duration+tail))
}
