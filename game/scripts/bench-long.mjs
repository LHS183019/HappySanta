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
const diag=process.argv.includes('diag')
const duration=Number(process.env.BENCH_SECONDS||120)*1000
const silent=process.argv.includes('silent'),bare=process.argv.includes('bare'),trace=!process.argv.includes('notrace')
const cwd=resolve(process.env.BENCH_GAME||'.')
const code=readFileSync(resolve(cwd,'dist/lan-host/server.mjs'),'utf8')
assert.ok(code.includes('tick(s, inputs);'))
const probe=`
import {PerformanceObserver} from 'node:perf_hooks'
let seed=4591
Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
const stress=process.env.STRESS==='1'
let party,slots=[],tickTime=[],jitter=[],broadcast=[],gc=[],prev=0
new PerformanceObserver(l=>{for(const a of l.getEntries())gc.push(a.duration)}).observe({entryTypes:['gc']})
process.on('message',()=>process.send({party,slots,tickTime,jitter,broadcast,gc}))
function metered(){
  const t=performance.now()
  if(stress&&s.phase==='play'){
    const h=s.players.find(p=>!p.bot)
    const frame=Math.round(s.time*40)%80
    if(!frame){
      h.grace=.01;h.has=1
      const source=s.loot.find(x=>x.kind===0&&!x.taken)
      if(source)s.loot[s.loot.indexOf(source)]={...source,taken:true}
    }else if(frame===2){h.life='free';h.hp=2}
  }
  tick(s,inputs)
  if(s.phase==='loading'||s.phase==='count'){
    for(const p of s.players){
      p.yaw=p.ghost?Math.PI:0
      if(p.ghost)p.hero=7
    }
  }
  if(s.phase!=='play')return
  const u=s.time%12,h=s.players.find(p=>!p.bot),w=s.players.find(p=>p.ghost)
  // Deterministic camera path and bot positions after simulation; same workload in both builds.
  h.x=0;h.z=10+1.7*Math.sin(Math.max(0,u-4)*1.8);h.yaw=0
  w.hero=7;w.yaw=Math.PI;w.x=-.45;w.z=6;w.still=u>7&&u<11?10:u>4&&u<=7?(u-4)*3:0
  for(const p of s.players)if(p.bot&&!p.ghost){p.x=p.id===3?1.3:-1.3;p.z=5+Math.sin(u);p.moving=true}
  if(s.time<2){gc.length=0;return}
  party??=s.players.map(p=>p.hero)
  slots.push(s.loot.length)
  if(stress&&u%2>1){
    h.action='祈祷';h.progress=u%1
  }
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
  // V13 diagnostic only. Intercept the archived bundle in memory. Never edit the package.
  const page=await browser.newPage(process.env.BENCH_HD?{viewport:{width:1920,height:1080},deviceScaleFactor:1.5}:{viewport:{width:960,height:540}})
  if(process.env.QUALITY)await page.addInitScript(q=>localStorage.setItem('lan-quality',q),process.env.QUALITY)
  if(process.argv.includes('hide')||process.argv.includes('inspect')){
    await page.route('**/assets/*.js',async route=>{
      const res=await route.fetch(),original=await res.text()
      let body=original
      if(process.env.QUALITY)await page.addInitScript(q=>localStorage.setItem('lan-quality',q),process.env.QUALITY)
  if(process.argv.includes('hide'))body=body.replace('l.visible=o!==t&&(o.locker<0||!!m)','l.visible=false')
      if(process.argv.includes('inspect'))body=body.replace('for(let e of r.children)e.visible&&e.updateMatrixWorld();let A=N.get(7)',`
        if(!globalThis.inspected&&e.phase==='play'){
          globalThis.inspected=true
          const roots=new Map()
          for(const [hero,actors] of N) for(const a of actors) if(a)roots.set(a.root,hero)
          const summarize=()=>r.children.map((obj,i)=>{
            let total=0,visible=0,meshes=0
            obj.traverse(o=>total++)
            obj.traverseVisible(o=>{visible++;if(o.isMesh)meshes++})
            return [roots.get(obj)??obj.type+i,total,visible,meshes]
          })
          const before=summarize()
          const callback=r.onAfterRender
          r.onAfterRender=function(){
            r.onAfterRender=callback
            console.log('scene',JSON.stringify([before.filter(o=>o[1]>40),t.info.render,t.info.memory]))
          }
        }
        for(let e of r.children)e.visible&&e.updateMatrixWorld();let A=N.get(7)`)
      assert.notEqual(body,original,'V13-only probe did not match')
      await route.fulfill({response:res,body})
    })
    page.on('console',m=>{if(m.text().startsWith('scene '))console.log(m.text())})
  }
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'&&/WebGL|shader/i.test(m.text()))errors.push(m.text().slice(0,500))})
  page.on('response',r=>{if(r.status()>=400)console.warn('HTTP',r.status(),new URL(r.url()).pathname)})
  await page.addInitScript(({off,diag,duration,silent,bare})=>{
    let decoded=0,decodeMB=0,started=0,lastDecode=0
    if(diag){
      const decode=AudioContext.prototype.decodeAudioData,play=AudioBufferSourceNode.prototype.start
      AudioContext.prototype.decodeAudioData=async function(...args){
        if(silent)return this.createBuffer(1,16,24000)
        const b=await decode.apply(this,args)
        decoded++;decodeMB+=b.length*b.numberOfChannels*4/1e6;lastDecode=performance.now()
        return b
      }
      AudioBufferSourceNode.prototype.start=function(...args){
        if(silent)this.disconnect()
        else started++
        return play.apply(this,args)
      }
      if(silent)HTMLMediaElement.prototype.play=async()=>{}
    }
    if(off)localStorage.setItem('lan-no-tape','1')
    let count=0,cpu=0,tri=0,uploads=0
    const glp=WebGL2RenderingContext.prototype
    const upload=glp.texSubImage2D
    glp.texSubImage2D=function(...args){uploads++;return upload.apply(this,args)}
    const pending=[]
    let timer,ctx
    const raf=requestAnimationFrame.bind(window)
    window.requestAnimationFrame=fn=>raf(now=>{
      const start=performance.now()
      if(timer&&pending.length<6){
        const query=ctx.createQuery()
        ctx.beginQuery(timer.TIME_ELAPSED_EXT,query)
        fn(now)
        ctx.endQuery(timer.TIME_ELAPSED_EXT)
        pending.push(query)
      }else fn(now)
      if(fn.name!=='run')cpu+=performance.now()-start
    })
    for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
      const original=WebGL2RenderingContext.prototype[name]
      WebGL2RenderingContext.prototype[name]=function(...args){count++;tri+=args[name.startsWith('drawElements')?1:2]*(name.endsWith('Instanced')?args.at(-1):1)/3;if(bare)return;return original.apply(this,args)}
    }
    window.begin=()=>{
      ctx=document.querySelector('canvas').getContext('webgl2')
      timer=diag&&ctx.getExtension('EXT_disjoint_timer_query_webgl2')
      const rows=[],start=performance.now()
      let last=start,dom=0
      if(diag)performance.mark('bench-start')
      const initial={decoded,started}
      new MutationObserver(q=>{dom+=q.length}).observe(document.querySelector('#screen'),{childList:true,subtree:true})
      return new Promise(resolve=>{
        function run(now){
          let gpu=-1
          if(timer&&pending.length>1&&ctx.getQueryParameter(pending[0],ctx.QUERY_RESULT_AVAILABLE)){
            const q=pending.shift()
            if(!ctx.getParameter(timer.GPU_DISJOINT_EXT))gpu=ctx.getQueryParameter(q,ctx.QUERY_RESULT)/1e6
            ctx.deleteQuery(q)
          }
          if(last!==start)rows.push([now-start,now-last,count,performance.memory.usedJSHeapSize,cpu,performance.now()-start,tri,uploads,gpu])
          tri=uploads=0
          last=now;count=0;cpu=0
          if(now-start<duration)raf(run)
          else {
            timer=null
            for(const q of pending)ctx.deleteQuery(q)
            resolve({rows,dom,start:performance.timeOrigin+start,sound:{decoded,decodeMB,started,lastDecode:lastDecode-start,initial},canvas:[innerWidth,innerHeight,devicePixelRatio,...Array.from(document.querySelectorAll('canvas'),c=>[c.width,c.height])]})}
        }
        raf(run)
      })
    }
  },{off:process.argv.includes('off'),diag,duration,silent,bare})
  console.log('launching client');await page.goto(out.match(/http:\/\/\[::1\].+/)[0].trim())
  const gl=await page.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})
  await page.fill('#name','基线');await page.click('form button')
  const click=x=>page.locator('[data-op="'+x+'"]').click()
  const bots=process.argv.includes('duo')?1:3
  for(let i=0;i<bots;i++)await click('bot')
  await page.waitForFunction(n=>document.querySelectorAll('.runner.bot').length===n,bots)
  await click('start');await page.waitForSelector('[data-op="lock"]');await click('react-2');await click('swap-2');await click('hero-2');await click('lock')
  console.log('room ready');await page.waitForSelector('.latency',{timeout:50000})
  console.log('game loaded');const cd=await page.context().newCDPSession(page)
  const events=[]
  cd.on('Tracing.dataCollected',e=>{for(const x of e.value)if(x.name==='MinorGC'||x.name==='MajorGC'||x.name==='bench-start')events.push(x)})
  await page.waitForTimeout(1800)
  if(trace)await cd.send('Tracing.start',{categories:'devtools.timeline,v8,blink.user_timing',transferMode:'ReportEvents'})
  await page.keyboard.down('e')
  await cd.send('Performance.enable')
  const samples=[]
  async function sample(){
    const {metrics}=await cd.send('Performance.getMetrics')
    samples.push(Object.fromEntries(metrics.filter(x=>['Nodes','JSEventListeners','JSHeapUsedSize'].includes(x.name)).map(x=>[x.name,x.value])))
  }
  await sample()
  const timer=setInterval(sample,30000)
  const gaps=[]
  let lastWall=Date.now()
  const monitor=diag?setInterval(()=>{
    const now=Date.now()
    if(now-lastWall>24)gaps.push([lastWall,now])
    lastWall=now
  },8):null
  const {rows,dom,start,sound,canvas}=await page.evaluate(()=>window.begin())
  if(monitor)clearInterval(monitor)
  clearInterval(timer)
  await sample()
  await cd.send('HeapProfiler.collectGarbage')
  await sample()
  if(trace){const end=new Promise(r=>cd.once('Tracing.tracingComplete',r));await cd.send('Tracing.end');await end}
  const data=once(child,'message');child.send('stats')
  const [stats]=await data
  console.log('loot slots',stats.slots[0],stats.slots.at(-1));delete stats.slots
  assert.deepEqual([...new Set(errors)],[])
  const party=stats.party;delete stats.party
  const stamp=events.find(x=>x.name==='bench-start')?.ts
  if(diag){
    const gc=events.filter(e=>e.dur&&e.ts>=stamp&&(e.ts-stamp)/1000<rows.at(-1)[5]).map(e=>[(e.ts-stamp)/1000,(e.ts+e.dur-stamp)/1000])
    const late=rows.filter(r=>r[1]>50)
    const overlap=(l,ranges)=>l.filter(([t,d])=>ranges.some(([a,b])=>Math.min(b,t)-Math.max(a,t-d)>8)).length
    const stalls=gaps.map(([a,b])=>[a-start,b-start])
    console.log('diagnostic',JSON.stringify({silent,bare,trace,duration,canvas,party,sound,traceStart:!!stamp,slow:late.length,slowDuringGC:overlap(late,gc),slowDuringStall:overlap(late,stalls),gcOver20:gc.filter(([a,b])=>b-a>20).length,stalls:stalls.length,over100:late.filter(r=>r[1]>100).length,realGaps:rows.filter((r,i)=>i&&r[5]-rows[i-1][5]>50).length}))
    writeFileSync('dist/timeline-'+process.argv[2]+'.json',JSON.stringify({rows,gc,stalls}))
  }
  const pauses=events.filter(x=>x.dur).map(x=>x.dur/1000)
  const heap=rows.map(x=>x[3]/1e6)
  const timing=entries=>({raf:report(entries.map(r=>r[4])),interval:report(entries.map(r=>r[1]))})
  console.log(JSON.stringify({gl,bots,gpuMs:report(rows.map(r=>r[8]).filter(v=>v>=0)),triangles:report(rows.map(r=>r[6])),uploads:report(rows.map(r=>r[7])),cpuMs:report(rows.map(r=>r[4])),samples,sections:[0,30,60,90].map(t=>{const a=rows.filter(r=>r[0]>=t*1000&&r[0]<(t+30)*1000);return {t,frames:a.length,slow:a.filter(x=>x[1]>50).length,...timing(a)}}),off:process.argv.includes('off'),frames:rows.length,ms:report(rows.map(x=>x[1])),slow:rows.filter(x=>x[1]>50).length,draws:report(rows.map(x=>x[2])),dom,heapMB:[Math.min(...heap),Math.max(...heap)],gc:pauses.length,gcTotal:pauses.reduce((a,b)=>a+b,0),gcMax:Math.max(0,...pauses),server:Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,[v.length,...report(v)]]))}))
  await page.screenshot({path:'dist/bench-'+(process.argv[2]||'base')+'.png'})
}finally{child.kill();await browser.close()}
