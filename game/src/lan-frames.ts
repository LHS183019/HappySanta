// Bounded local telemetry. No event payloads, player names, addresses or keys.
// Use actual callback arrival times as well as the animation clock: a JS task
// delayed by the OS can make the two disagree even within a single frame.
const slots=16384,stride=11
const headings=['timeMs','rafGapMs','callbackGapMs','previousUiMs','previousSceneMs','stateAgeMs',
  'maxDeliveryGapMs','maxSimulationStepMs','smoothedRttMs','qte','zone']
export function frameLog(){
  const ring=new Float32Array(slots*stride)
  let count=0,start=0,prev=0,stamp=0,stateAt=0,maxGap=0,maxStep=0,ui=0,scene=0
  function reset(){
    count=start=prev=stamp=stateAt=maxGap=maxStep=ui=scene=0
  }
  function packet(dt:number,now=performance.now()){
    if(stateAt)maxGap=Math.max(maxGap,now-stateAt)
    maxStep=Math.max(maxStep,1000*dt)
    stateAt=now
  }
  function frame(clock:number,now:number,rtt:number,qte:boolean,x:number){
    if(prev){
      const i=(count++%slots)*stride
      ring[i]=now-start;ring[i+1]=clock-stamp;ring[i+2]=now-prev
      ring[i+3]=ui;ring[i+4]=scene;ring[i+5]=stateAt?now-stateAt:0
      ring[i+6]=maxGap;ring[i+7]=maxStep;ring[i+8]=rtt
      ring[i+9]=Number(qte);ring[i+10]=x<20?1:x<60?2:3
    }else start=now
    prev=now;stamp=clock;maxGap=maxStep=0
  }
  function cost(draw:number,stop:number){ui=draw-prev;scene=stop-draw}
  function report(){
    const rows:number[][]=[]
    for(let n=Math.max(0,count-slots);n<count;n++){
      const i=n%slots*stride
      if(ring[i]<prev-start-60000)continue
      const row=[]
      for(let j=0;j<stride;j++)row.push(Math.round(ring[i+j]*10)/10)
      rows.push(row)
    }
    return {columns:headings,rows}
  }
  return {reset,packet,frame,cost,report}
}

export function exportFrames(log:ReturnType<typeof frameLog>,mode:string,look:string,canvas:HTMLCanvasElement){
  const sample=log.report()
  if(!sample.rows.length)return false
  const data={format:'HappySanta.frames.1',mode,look,canvas:[canvas.width,canvas.height],
    viewport:[innerWidth,innerHeight,devicePixelRatio],...sample}
  const a=document.createElement('a')
  a.download='HappySanta-frames.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  return true
}
