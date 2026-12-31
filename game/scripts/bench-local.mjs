// Run on an existing LAN bundle. Probe files stay under dist, outside the package.
import {resolve} from 'node:path'
import {chromium} from '@playwright/test'
import {spawn} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const report=v=>{
  const a=v.slice().sort((x,y)=>x-y)
  return [.5,.95,.99].map(q=>+(a[Math.floor(a.length*q)]||0).toFixed(3))
}
const cwd=resolve(process.env.BENCH_GAME||'.')
const code=readFileSync(resolve(cwd,'dist/lan-host/server.mjs'),'utf8')
assert.ok(code.includes('tick(s, inputs);'))
const probe=`
import {PerformanceObserver} from 'node:perf_hooks'
let seed=4591
Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
let tickTime=[],jitter=[],broadcast=[],gc=[],prev=0
new PerformanceObserver(l=>{for(const a of l.getEntries())gc.push(a.duration)}).observe({entryTypes:['gc']})
process.on('message',()=>process.send({tickTime,jitter,broadcast,gc}))
function metered(){
  const t=performance.now()
  tick(s,inputs)
  if(s.phase==='loading'||s.phase==='count'){
    for(const p of s.players){
      p.yaw=p.ghost?Math.PI:0
      if(p.ghost)p.hero=7
    }
  }
  if(s.phase!=='play')return
  const u=s.time,h=s.players.find(p=>!p.bot),w=s.players.find(p=>p.ghost)
  // Deterministic camera path and bot positions after simulation; same workload in both builds.
  h.x=0;h.z=10+1.7*Math.sin(Math.max(0,u-4)*1.8);h.yaw=0
  w.hero=7;w.yaw=Math.PI;w.x=-.45;w.z=6;w.still=u>7&&u<11?10:u>4&&u<=7?(u-4)*3:0
  for(const p of s.players)if(p.bot&&!p.ghost){p.x=p.id===3?1.3:-1.3;p.z=5+Math.sin(u);p.moving=true}
  if(u<2){gc.length=0;return}
  tickTime.push(performance.now()-t)
  if(prev)jitter.push(Math.abs(t-prev-25))
  prev=t
}
`
const src=probe+code.replace('tick(s, inputs);','metered();').replace('function publish() {','function publish(){const t=performance.now();emitFrame();if(s.phase==="play"&&s.time>=2)broadcast.push(performance.now()-t)} function emitFrame() {')
writeFileSync('dist/bench-probe.mjs',src)
const child=spawn(process.execPath,[resolve('dist/bench-probe.mjs')],{cwd,windowsHide:true,env:{...process.env,SANTA_PORT:'25133'},stdio:['pipe','pipe','inherit','ipc']})
child.stdin.end()
let out=''
child.stdout.on('data',d=>out+=d)
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--enable-precise-memory-info','--no-proxy-server']})
try{
  for(let n=0;!out.includes('#');n++){if(n>120)throw Error('no server url');await new Promise(r=>setTimeout(r,50))}
  const page=await browser.newPage({viewport:{width:960,height:540}})
  page.on('pageerror',e=>console.error(e))
  await page.addInitScript(off=>{
    if(off)localStorage.setItem('lan-no-tape','1')
    let count=0,cpu=0
    const raf=requestAnimationFrame.bind(window)
    window.requestAnimationFrame=fn=>raf(now=>{
      const start=performance.now()
      fn(now)
      if(fn.name!=='run')cpu+=performance.now()-start
    })
    for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
      const original=WebGL2RenderingContext.prototype[name]
      WebGL2RenderingContext.prototype[name]=function(...args){count++;return original.apply(this,args)}
    }
    window.begin=()=>{
      const rows=[],start=performance.now()
      let last=start,dom=0
      new MutationObserver(q=>{dom+=q.length}).observe(document.querySelector('#screen'),{childList:true,subtree:true})
      return new Promise(resolve=>{
        function run(now){
          if(last!==start)rows.push([now-start,now-last,count,performance.memory.usedJSHeapSize,cpu])
          last=now;count=0;cpu=0
          if(now-start<12000)raf(run)
          else resolve({rows,dom})
        }
        raf(run)
      })
    }
  },process.argv.includes('off'))
  console.log('launching client');await page.goto(out.match(/http:\/\/\[::1\].+/)[0].trim())
  const gl=await page.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})
  await page.fill('#name','基线');await page.click('form button')
  const click=x=>page.locator('[data-op="'+x+'"]').click()
  const bots=process.argv.includes('duo')?1:3
  for(let i=0;i<bots;i++)await click('bot')
  await page.waitForFunction(n=>document.querySelectorAll('.runner.bot').length===n,bots)
  await click('start');await click('react-2');await click('swap-2');await click('hero-2');await click('lock')
  console.log('room ready');await page.waitForSelector('.latency',{timeout:50000})
  console.log('game loaded');const cd=await page.context().newCDPSession(page)
  const events=[]
  cd.on('Tracing.dataCollected',e=>{for(const x of e.value)if(x.name==='MinorGC'||x.name==='MajorGC')events.push(x)})
  await page.waitForTimeout(1800)
  await cd.send('Tracing.start',{categories:'devtools.timeline,v8',transferMode:'ReportEvents'})
  await page.keyboard.down('e')
  const {rows,dom}=await page.evaluate(()=>window.begin())
  const end=new Promise(r=>cd.once('Tracing.tracingComplete',r));await cd.send('Tracing.end');await end
  const data=once(child,'message');child.send('stats')
  const [stats]=await data
  const pauses=events.filter(x=>x.dur).map(x=>x.dur/1000)
  const heap=rows.map(x=>x[3]/1e6)
  const timing=entries=>({raf:report(entries.map(r=>r[4])),interval:report(entries.map(r=>r[1]))})
  console.log(JSON.stringify({gl,bots,cpuMs:report(rows.map(r=>r[4])),idle:timing(rows.filter(r=>r[0]<1700)),air:timing(rows.filter(r=>r[0]>5550&&r[0]<8550)),long:rows.filter(r=>r[1]>50).map(r=>[Math.round(r[0]),Math.round(r[1])]),off:process.argv.includes('off'),frames:rows.length,ms:report(rows.map(x=>x[1])),slow:rows.filter(x=>x[1]>50).length,draws:report(rows.map(x=>x[2])),dom,heapMB:[Math.min(...heap),Math.max(...heap)],gc:pauses.length,gcTotal:pauses.reduce((a,b)=>a+b,0),gcMax:Math.max(0,...pauses),server:Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,[v.length,...report(v)]]))}))
  await page.screenshot({path:'dist/bench-'+(process.argv[2]||'base')+'.png'})
}finally{child.kill();await browser.close()}
