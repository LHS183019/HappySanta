// Sentence windows in the supplied 奶龙经 take, including breath and room tails.
// Keep the voices at the prayer site so the sound still gives away its direction.
const lines=[
  [1.85,3.38],[3.52,6.16],[6.29,7.96],[8.07,10.84],[10.91,12.81],
  [12.91,14.47],[14.65,17.73],[17.88,20.02],[20.32,23.06],[23.24,26.79],
  [27.03,30.94],[31.2,33.77],[33.92,36.14],[37.9,39.92],[40.12,41.98],
  [42.13,44.82],[44.91,47.58],[47.72,49.03],[49.18,51.55],[52.16,54.71],
  [54.99,58.07],[58.87,61.52],[61.65,64.86],[65.23,67.22],[67.42,70.32],
  [71.28,74.47],[75.07,78.75],[79,80.5],[80.66,83.04],[83.29,86.57],
  [86.7,89.71],[89.91,92.67],[93.39,95.88],[96.2,99.59],[99.91,103.22]
]
const clamp=(x:number)=>Math.max(-1,Math.min(1,x))

export function chorus(c:BaseAudioContext,out:AudioNode,clip:AudioBuffer,original:boolean,start=Math.floor(Math.random()*lines.length)){
  const master=c.createGain()
  master.gain.value=0;master.connect(out)
  const sources=new Set<AudioBufferSourceNode>()
  const voices=[0,.62,1.36].map((delay,i)=>{
    const pan=c.createStereoPanner()
    pan.connect(master)
    return {pan,next:c.currentTime+delay,index:(start+lines.length-i)%lines.length}
  })
  let stopped=false
  function schedule(until:number){
    if(stopped)return
    for(const [i,v] of voices.entries()){
      // On resuming after a stall, never burst-play the missed lines.
      if(v.next<c.currentTime-.25)v.next=c.currentTime+i*.12
      while(v.next<=until){
        const [from,to]=lines[v.index]
        const offset=original?from:clip.duration*(v.index/lines.length)*.84
        const duration=original?to-from:Math.min(clip.duration-offset,2.9)
        const at=Math.max(c.currentTime,v.next),end=at+duration
        const s=c.createBufferSource(),env=c.createGain()
        s.buffer=clip
        const level=[.7,.49,.38][i]
        env.gain.setValueAtTime(0,at)
        env.gain.linearRampToValueAtTime(level,at+Math.min(.14,duration*.22))
        env.gain.setValueAtTime(level,end-Math.min(.43,duration*.38))
        env.gain.linearRampToValueAtTime(0,end)
        s.connect(env).connect(v.pan)
        sources.add(s)
        s.onended=()=>{
          sources.delete(s);s.disconnect();env.disconnect()
          if(stopped&&!sources.size)master.disconnect()
        }
        s.start(at,offset,duration)
        v.next=end+.43+.19*i+.12*(v.index%5)
        v.index=(v.index+1)%lines.length
      }
    }
  }
  function update(level:number,pan:number){
    master.gain.setTargetAtTime(level,c.currentTime,.045)
    voices.forEach((v,i)=>v.pan.pan.setTargetAtTime(clamp(pan+[0,-.16,.16][i]*(1-Math.abs(clamp(pan)))),c.currentTime,.045))
    schedule(c.currentTime+.32)
  }
  function stop(){
    if(stopped)return
    stopped=true
    master.gain.setTargetAtTime(0,c.currentTime,.022)
    for(const s of sources)s.stop(c.currentTime+.12)
    if(!sources.size)master.disconnect()
  }
  return {update,stop,schedule}
}
