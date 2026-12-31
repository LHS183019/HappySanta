// Exercise actual leave, reconnection and room reuse on one page without reloading it.
import {chromium} from '@playwright/test'
import {resolve} from 'node:path'
import {spawn} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const cwd=resolve(process.env.BENCH_GAME||'.')
const path=resolve('dist/room-probe.mjs')
writeFileSync(path,readFileSync(resolve(cwd,'dist/lan-host/server.mjs'),'utf8')+`
process.on('message',op=>{
  if(op==='cut')for(const c of clients.values())c.out?.destroy()
  if(op==='sample'){
    global.gc()
    process.send({peers:clients.size,inputs:inputs.size,players:s.players.length,heap:process.memoryUsage().heapUsed})
  }
})`)
const server=spawn(process.execPath,['--expose-gc',path],{cwd,windowsHide:true,env:{...process.env,SANTA_PORT:'25140'},stdio:['ignore','pipe','inherit','ipc']})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--no-proxy-server']})
try{
  let text=''
  while(!text.includes('#'))text+=String((await once(server.stdout,'data'))[0])
  const page=await browser.newPage({viewport:{width:960,height:540}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    window.opens=window.closes=0
    window.EventSource=class extends EventSource{
      constructor(...args){super(...args);this.addEventListener('open',()=>window.opens++)}
      close(){if(this.readyState!==2)window.closes++;super.close()}
    }
  })
  await page.goto(text.match(/http:\/\/\[::1\].+/)[0].trim())
  const cd=await page.context().newCDPSession(page)
  await cd.send('Performance.enable')
  const click=op=>page.locator('[data-op="'+op+'"]').click({timeout:12000})
  const samples=[]
  for(let i=1;i<=6;i++){
    await page.fill('#name','复测')
    await page.click('form button')
    await click('bot')
    await click('start')
    await click('hero-3')
    await click('lock')
    await page.locator('.latency').waitFor({timeout:45000})
    if(i===3){
      await cd.send('HeapProfiler.startSampling',{samplingInterval:16384,includeObjectsCollectedByMinorGC:true,includeObjectsCollectedByMajorGC:true})
      await page.waitForTimeout(5000)
      const {profile}=await cd.send('HeapProfiler.stopSampling')
      const totals=new Map()
      function walk(node){
        const frame=node.callFrame
        const key=frame.functionName+'@'+frame.lineNumber+':'+frame.columnNumber
        totals.set(key,(totals.get(key)||0)+node.selfSize)
        node.children.forEach(walk)
      }
      walk(profile.head)
      console.log('sampled allocations (estimated bytes)',JSON.stringify([...totals].sort((a,b)=>b[1]-a[1]).slice(0,12)))
    }
    const before=await page.evaluate(()=>opens)
    server.send('cut')
    await (await page.waitForFunction(n=>opens>n,before,{timeout:12000})).dispose()
    await page.waitForTimeout(500)
    await page.keyboard.press('Escape')
    await click('leave')
    await page.locator('#name').waitFor()
    await page.waitForTimeout(450)
    await cd.send('HeapProfiler.collectGarbage')
    const {metrics}=await cd.send('Performance.getMetrics')
    const result=once(server,'message')
    server.send('sample')
    const [host]=await result
    const room=await page.evaluate(()=>({opens,closes,sessions:Object.keys(sessionStorage).filter(k=>k.startsWith('santa-')).length}))
    const sample={i,...room,host,...Object.fromEntries(metrics.filter(x=>['Nodes','JSEventListeners','JSHeapUsedSize'].includes(x.name)).map(x=>[x.name,x.value]))}
    console.log(JSON.stringify(sample))
    samples.push(sample)
    assert.equal(room.sessions+host.peers+host.inputs+host.players,0)
    assert.equal(room.opens,i*2);assert.equal(room.closes,i)
  }
  assert.deepEqual(errors,[])
  assert.ok(samples.at(-1).Nodes<=samples[2].Nodes+10)
  assert.ok(samples.at(-1).JSEventListeners<=samples[2].JSEventListeners+5)
}finally{server.kill();await browser.close()}
