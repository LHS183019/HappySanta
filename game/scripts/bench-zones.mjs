// Repeat with the same built LAN client, before and after prewarming.
import {resolve} from 'node:path'
import {chromium} from '@playwright/test'
import {spawn} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const cwd=resolve(process.env.BENCH_GAME||'.')
const code=readFileSync(resolve(cwd,'dist/lan-host/server.mjs'),'utf8')
assert.ok(code.includes('tick(s, inputs);'))
const src=`
let seed=4591,lastZone=-1
Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
function cross(){
  tick(s,inputs)
  if(!['play','loading','count'].includes(s.phase))return
  const n=s.phase==='play'?Math.floor(s.time/3):0
  for(const p of s.players){
    p.x=[0,40,80][n%3]+(p.bot?(p.id-2)*1.5:0);p.z=p.bot?5:10;p.yaw=0
    if(p.ghost){p.hero=7;p.stuck=2}
  }
  if(s.phase==='play'&&lastZone!==n){lastZone=n; process.send(Date.now())}
}
`+code.replace('tick(s, inputs);','cross();')
writeFileSync('dist/bench-zones-host.mjs',src)
const child=spawn(process.execPath,[resolve('dist/bench-zones-host.mjs')],{cwd,windowsHide:true,env:{...process.env,SANTA_PORT:'25138'},stdio:['pipe','pipe','inherit','ipc']})
child.stdin.end()
let out=''
const times=[]
child.on('message',t=>times.push(t))
child.stdout.on('data',d=>out+=d)
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--no-proxy-server']})
try{
  for(let n=0;!out.includes('#');n++){if(n>120)throw Error('no server url');await new Promise(r=>setTimeout(r,50))}
  const page=await browser.newPage({viewport:{width:960,height:540}})
  page.on('pageerror',e=>console.error(e.message))
  await page.addInitScript(()=>{
    let stats=[0,0,0,0],last=0
    const gl=WebGL2RenderingContext.prototype
    for(const [i,k] of ['bufferData','texImage2D','texSubImage2D','createProgram'].entries()){
      const orig=gl[k]
      gl[k]=function(...a){stats[i]++;return orig.apply(this,a)}
    }
    window.framesSeen=[]
    function frame(t){
      framesSeen.push([Date.now(),t-last,...stats]);stats=[0,0,0,0];last=t;requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  })
  // A/B on one identical bundle. Only bypass the six camera submissions.
  let probes=0
  const cold=process.argv.includes('cold')
  await page.route('**/assets/*.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace(/phase===.count.&&[\w$]+<6&&/g,match=>{
      probes++
      return cold?match.replace('<6','<0'):match
    })
    await route.fulfill({response,body})
  })
  if(process.env.ZONE_TRACE){
    const c=await page.context().newCDPSession(page),events=[]
    c.on('Tracing.dataCollected',e=>events.push(...e.value))
    await c.send('Tracing.start',{categories:'devtools.timeline,v8,blink.user_timing,disabled-by-default-devtools.timeline,disabled-by-default-v8.cpu_profiler',transferMode:'ReportEvents'})
    page.on('console',m=>console.log(m.text().slice(0,100)))
    await page.addInitScript(()=>{
      const s=window.EventSource
      window.EventSource=class extends s{constructor(...args){super(...args);const f=e=>{if(e.data.includes('"play"')){performance.mark('first-play');this.removeEventListener('message',f)}};this.addEventListener('message',f)}}
    })
    globalThis.finishTrace=async()=>{
      const done=new Promise(r=>c.once('Tracing.tracingComplete',r))
      await c.send('Tracing.end');await done
      const m=events.find(e=>e.name==='first-play')
      if(m){
        const slice=events.filter(e=>e.tid===m.tid&&e.ts>m.ts-300000&&e.ts<m.ts+400000)
        console.log(slice.filter(e=>e.dur>6500).map(e=>[e.name,Math.round((e.ts-m.ts)/1000),Math.round(e.dur/1000),e.args.data?.functionName]))
        writeFileSync('dist/zone-trace.json',JSON.stringify(slice))
      }
    }
  }
  await page.goto(out.match(/http:\/\/\[::1\].+/)[0].trim())
  const gl=await page.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})
  await page.fill('#name','基线');await page.click('form button')
  const click=x=>page.locator('[data-op="'+x+'"]').click()
  for(let i=0;i<3;i++)await click('bot')
  await page.waitForFunction(()=>document.querySelectorAll('.runner.bot').length===3)
  await click('start')
  await page.waitForSelector('[data-op="lock"]')
  await click('react-2');await click('swap-2');await click('hero-2');await click('lock')
  await page.waitForSelector('.latency',{timeout:50000})
  if(globalThis.finishTrace){await page.waitForTimeout(700);await finishTrace()}
  for(let i=0;times.length<6&&i<210;i++)await page.waitForTimeout(100)
  assert.ok(times.length>=6)
  await page.waitForTimeout(1200)
  const rows=await page.evaluate(()=>window.framesSeen)
  const result=times.slice(0,6).map(t=>{
    const f=rows.filter(r=>r[0]>=t&&r[0]<t+1000)
    return [f.length,+Math.max(...f.map(r=>r[1])).toFixed(1),f.filter(r=>r[1]>50).length,...[2,3,4,5].map(i=>f.reduce((a,r)=>a+r[i],0))]
  })
  assert.equal(probes,1)
  console.log(JSON.stringify({gl,cold,result}))
}finally{child.kill();await browser.close()}
