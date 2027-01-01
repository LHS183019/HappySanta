// Drive the built client with a deterministic local host. No changes to release files.
import {chromium} from '@playwright/test'
import {resolve} from 'node:path'
import {spawn} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const file=resolve('dist/barricade-probe.mjs')
const src=readFileSync('dist/lan-host/server.mjs','utf8')
assert.ok(src.includes('tick(s, inputs);'))
writeFileSync(file,`let shot=0;process.on('message',i=>shot=i);\n`+src.replace('tick(s, inputs);',`
  tick(s, inputs);
  if(s.phase==='loading'||s.phase==='count'||s.phase==='play'){
    const p=s.players.find(p=>!p.bot),g=s.players.find(p=>p.ghost)
    Object.assign(g,{x:65,z:3,stuck:1})
    const t=thresholds[24]
    if(shot<=4){
      Object.assign(p,{x:t.x,z:t.z+2.35,yaw:0})
      s.doors[24]=shot
    }else if(shot===5){
      Object.assign(p,{x:56.35,z:-14,yaw:0,has:256})
      s.exit=2;s.escape=1
    }else{
      Object.assign(p,{x:tree.x,z:tree.z+tree.d/2+.6,yaw:0,untilCheck:Math.min(.4,p.untilCheck)})
      s.tree=5;s.installed=3
      if(p.qte){p.qte=1.6;p.zone=.17;p.second=.65;p.perfect=.245}
    }
  }`))
const child=spawn(process.execPath,[file],{windowsHide:true,env:{...process.env,SANTA_PORT:'25144'},stdio:['ignore','pipe','inherit','ipc']})
let out=''
child.stdout.on('data',d=>out+=d)
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--no-proxy-server']})
const errors=[]
try{
  for(let i=0;!out.includes('#');i++){assert.ok(i<120);await new Promise(r=>setTimeout(r,50))}
  const page=await browser.newPage({viewport:{width:960,height:540}})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(out.match(/http:\/\/\[::1\].+/)[0].trim())
  const click=x=>page.locator('[data-op="'+x+'"]').click()
  await page.fill('#name','箱堆测试');await page.click('form button')
  await click('bot');await click('start');await click('react-2');await click('swap-2');await click('hero-2');await click('lock')
  await page.waitForSelector('.latency',{timeout:50000})
  for(let i=0;i<=6;i++){
    child.send(i)
    await page.waitForTimeout(710)
    if(i===6){
      await page.keyboard.press('e')
      await page.waitForSelector('.check em',{timeout:7000})
      await page.locator('.check em').evaluate(em=>{
        const sweep=em.getAnimations()[0]
        sweep.pause();sweep.currentTime=1500
      })
    }
    await page.screenshot({path:'dist/obstacle-'+i+'.jpg'})
  }
  assert.deepEqual(errors,[])
  console.log('Barricade, hatch and QTE captures saved under dist/obstacle-*.jpg')
}finally{child.kill();await browser.close()}
