// Run from game after bench-long.mjs with diag. Prefixes name individual serial runs.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=path=>{
  const bytes=readFileSync('dist/'+path)
  return bytes.toString(bytes[0]===255&&bytes[1]===254?'utf16le':'utf8').replace(/^\uFEFF/,'')
}
const report=[]
for(const tag of process.argv.slice(2)){
  const log=read(tag+'.log').trim().split(/\r?\n/)
  const meta=JSON.parse(log.find(x=>x.startsWith('diagnostic ')).slice(11))
  const stats=JSON.parse(log.at(-1))
  const {rows,gc,stalls}=JSON.parse(read('timeline-'+tag+'.json'))
  assert.equal(rows.length,stats.frames)
  assert.deepEqual(meta.party,[7,2,9,0])
  assert.deepEqual(meta.canvas,[960,540,1,[960,540]])
  assert.ok(meta.traceStart)
  const late=rows.filter(r=>r[1]>50)
  // Difference between actual overlap and a control with the same timer gaps,
  // shifted circularly by 1..19 seconds. This tests temporal association only.
  const overlap=(ranges,shift=0)=>late.reduce((n,[t,dt])=>{
    const end=(t+shift)%meta.duration
    return n+Number(ranges.some(([a,b])=>Math.min(b,end)-Math.max(a,end-dt)>8))
  },0)
  const control=Array.from({length:19},(_,i)=>overlap(stalls,1000*(i+1)))
  const activeGC=gc.map(([a,b])=>b-a)
  const r={tag,...meta,frames:stats.frames,interval:stats.ms,callback:stats.cpuMs,draws:stats.draws,
    per30s:stats.sections.filter(s=>s.frames>1).map(s=>s.slow),
    engineGCms:+activeGC.reduce((sum,t)=>sum+t,0).toFixed(2),gcLongest:+Math.max(0,...activeGC).toFixed(2),
    heapMB:+(stats.samples.at(-1).JSHeapUsedSize/1e6).toFixed(2),
    stallControl:+(control.reduce((a,b)=>a+b)/control.length).toFixed(1),
    stallMs:Math.round(stalls.reduce((s,[a,b])=>s+b-a,0)),host:stats.server,
    gl:stats.gl,scene:log.find(s=>s.startsWith('scene '))?.slice(6)}
  console.log(tag,r.frames,r.slow,r.per30s.join('/'),r.slowDuringStall,r.stallControl,r.slowDuringGC,r.realGaps,r.interval,r.callback,r.draws,r.engineGCms,r.heapMB,r.sound.decodeMB)
  report.push(r)
}
if(process.env.BENCH_REPORT)writeFileSync(process.env.BENCH_REPORT,JSON.stringify(report,null,2)+'\n')
