// Run from game. Use BENCH_GAME to compare archived LAN builds.
import {chromium} from '@playwright/test'
import {resolve} from 'node:path'
import {spawn} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const cwd=resolve(process.env.BENCH_GAME||'.')
const file=resolve('dist/qte-probe.mjs')
const src=readFileSync(resolve(cwd,'dist/lan-host/server.mjs'),'utf8')
assert.ok(src.includes('tick(s, inputs);'))
writeFileSync(file,src.replace('tick(s, inputs);',`
  if(s.phase==='play'){
    const p=s.players.find(p=>!p.bot),g=s.players.find(p=>p.ghost)
    Object.assign(g,{x:65,z:3,stuck:1})
    Object.assign(p,{x:tree.x,z:tree.z+tree.d/2+.6,untilCheck:Math.min(.65,p.untilCheck)})
    s.tree=5;s.installed=3;s.loot=[]
  }
  tick(s, inputs);`))
const child=spawn(process.execPath,[file],{cwd,windowsHide:true,env:{...process.env,SANTA_PORT:'25139'},stdio:['ignore','pipe','inherit']})
let out=''
child.stdout.on('data',d=>out+=d)
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--no-proxy-server']})
const errors=[]
try{
  for(let i=0;!out.includes('#');i++){assert.ok(i<120);await new Promise(r=>setTimeout(r,50))}
  const page=await browser.newPage({viewport:{width:960,height:540}})
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    const send=window.fetch,wait=ms=>new Promise(r=>setTimeout(r,ms))
    let result=0
    window.outcomes=[];window.taps=[];window.delayed=false
    const Source=window.EventSource
    window.EventSource=class extends Source{
      constructor(...args){
        super(...args)
        this.addEventListener('message',e=>{
          const m=JSON.parse(e.data)
          for(const p of m.changes||[])if(p.feedback)window.outcomes.push([p.feedback,result=p.result??result,Math.round(performance.now())])
        })
      }
    }
    window.fetch=async(url,init)=>{
      if(window.delayed&&url==='/control'){
        const msg=JSON.parse(init.body)
        if(msg.op==='calibrate'||msg.op==='input'){
          await wait(105)
          const response=await send(url,init)
          await wait(35)
          return response
        }
      }
      return send(url,init)
    }
  })
  await page.goto(out.match(/http:\/\/\[::1\].+/)[0].trim())
  const click=x=>page.locator('[data-op="'+x+'"]').click()
  await page.fill('#name','校准测试');await page.click('form button')
  await click('bot');await click('start');await click('react-2');await click('swap-2');await click('hero-2');await click('lock')
  await page.waitForSelector('.latency',{timeout:50000})
  await page.waitForTimeout(500)
  await page.evaluate(old=>{window.archived=old;window.delayed=true},!!process.env.BENCH_GAME)
  await page.keyboard.press('e')
  const data=await page.evaluate(async()=>{
    const next=()=>new Promise(r=>requestAnimationFrame(r))
    const start=performance.now()
    let current=null,stage=0
    while(performance.now()-start<32000&&outcomes.length<12){
      await next()
      const bar=document.querySelector('.check i')
      if(!bar)continue
      if(current!==bar){
        current=bar;stage=0
        const marker=getComputedStyle(bar.querySelector('em'))
        if(!window.archived&&(getComputedStyle(bar).overflowX!=='hidden'||marker.backgroundColor!=='rgba(0, 0, 0, 0)'))
          throw Error('QTE marker inherits the full-width progress fill or track does not clip it')
      }
      if(stage>1||stage===1&&!bar.classList.contains('passed'))continue
      const rect=bar.getBoundingClientRect()
      const pos=(bar.querySelector('em').getBoundingClientRect().left-rect.left)/rect.width
      const zone=parseFloat(bar.style.getPropertyValue(stage?'--second':'--zone'))/100
      // Aim just inside the trailing edge, with the same visual trigger in both releases.
      if(pos<zone+.112)continue
      const stamp=performance.now()
      if(stage===0){
        dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))
        dispatchEvent(new KeyboardEvent('keyup',{code:'Space'}))
      }else{
        document.querySelector('canvas').dispatchEvent(new MouseEvent('mousedown',{button:0,bubbles:true,view:window}))
        dispatchEvent(new MouseEvent('mouseup',{button:0,bubbles:true,view:window}))
      }
      const tap=bar.querySelector('.tap')
      taps.push({stage,pos,zone,local:tap?.getAnimations().length?performance.now()-stamp:null,time:Math.round(stamp)})
      stage++
    }
    return {outcomes,taps}
  })
  assert.deepEqual(errors,[])
  assert.equal(data.outcomes.length,12)
  if(!process.env.BENCH_GAME)assert.ok(data.outcomes.every(([,r])=>r>0)&&data.taps.every(t=>t.local!==null))
  console.log(JSON.stringify(data))
}finally{child.kill();await browser.close()}
