import {chromium} from '@playwright/test'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync,writeFileSync} from 'node:fs'
// Fix only spawn positions and stop forward input near the guest. Use the real
// client, server tick, collision, attack resolution, packets and renderer.
const code=readFileSync('dist/lan-host/server.mjs','utf8')
assert.ok(code.includes('tick(s, inputs);'))
writeFileSync('dist/reach-fixture.mjs',code.replace('tick(s, inputs);',`
  if(s.phase==='play'){
    const [g]=s.players
    if(g.active&&g.z>8.15&&inputs.has(g.id))inputs.get(g.id).f=0
  }
  tick(s,inputs);
  if(s.phase==='count'||s.phase==='loading'){
    Object.assign(s.players[0],{x:-2.55,z:6.85,yaw:Math.atan2(4,-2.7)})
    Object.assign(s.players[1],{x:0,z:10,yaw:0})
  }
`)+`
process.on('message',op=>{
  const p=s.players[1]
  if(op==='supplies'){
    Object.assign(p,{x:0,z:10})
    for(const [i,kind] of [0,2,6,5,7].entries())s.loot.push({x:(i-2)*.72,z:8.55-.12*Math.abs(i-2),kind,taken:false})
    return
  }
  if(op==='work'){
    Object.assign(p,{x:tree.x,z:tree.z+tree.d/2+.6,untilCheck:.2})
    s.installed=3
    return
  }
  for(const [i,b] of lockers.entries()){
    if(lockerFront[i]!==-1)continue
    if(!free(b.x,b.z-b.d/2-.6,false,false))continue
    Object.assign(s.players[1],{x:b.x,z:b.z-b.d/2-.6,stuck:0})
    break
  }
})
`)
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--no-proxy-server']})
const child=spawn(process.execPath,['dist/reach-fixture.mjs'],{windowsHide:true,env:{...process.env,SANTA_PORT:'25134'},stdio:['ignore','pipe','inherit','ipc']})
const errors=[]

try{
  let out=''
  while(!out.includes('#'))out+=String((await once(child.stdout,'data'))[0])
  const page=await browser.newPage({viewport:{width:960,height:540}})
  page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  page.on('response',r=>{if(r.status()>=400)errors.push('HTTP '+r.status()+' '+r.request().resourceType())})
  await page.goto(out.match(/http:\/\/\[::1\].+/)[0].trim())
  await page.fill('#name','测试员')
  await page.click('form button')
  const op=x=>page.locator('[data-op="'+x+'"]').click({timeout:12000})
  await page.waitForSelector('[data-op="bot"]')
  const invite=new URL(page.url());invite.hash=''
  const guest=await browser.newPage({viewport:{width:960,height:540}})
  guest.on('pageerror',e=>errors.push(e.message))
  await guest.addInitScript(()=>{
    const Stream=window.EventSource
    window.EventSource=class extends Stream{
      constructor(...args){
        super(...args)
        this.addEventListener('message',ev=>{
          const msg=JSON.parse(ev.data)
          if(msg.players)window.team=msg.players
          else msg.changes.forEach((diff,i)=>Object.assign(window.team[i],diff))
        })
      }
    }
  })
  await guest.goto(invite.href)
  await guest.fill('#name','访客')
  await guest.click('form button')
  await guest.waitForSelector('li:nth-child(2) b')
  await op('start');await op('hero-4');await op('lock')
  await guest.click('[data-op="lock"]')
  await guest.waitForSelector('.latency',{timeout:30000})
  await page.waitForSelector('.latency',{timeout:30000})
  await page.keyboard.press('q')
  await guest.waitForFunction(()=>window.team[0].active>0)
  await page.keyboard.down('w')
  await guest.waitForFunction(()=>window.team[0].z>8.15)
  await page.keyboard.up('w')
  await guest.waitForTimeout(500)
  const length=await guest.evaluate(()=>{const g=window.team[0];return Math.hypot(g.x-g.homeX,g.z-g.homeZ)})
  assert.ok(length>2)
  await guest.screenshot({path:'dist/guest-neck.png'})
  await page.keyboard.press('Space')
  await guest.waitForFunction(()=>window.team[1].stuck>0)
  const [g,p]=await guest.evaluate(()=>window.team)
  assert.equal(g.recover,0);assert.equal(g.active,0);assert.equal(g.x,g.homeX);assert.equal(g.z,g.homeZ)
  assert.ok(p.stuck<=5&&p.stuck>3)
  console.log('Observer SSE verified',length,'m, recovery',g.recover,'immobilized',p.stuck)
  child.send('locker')
  await guest.waitForFunction(()=>window.team[1].hint.includes('躲进'))
  await guest.keyboard.press('e')
  await guest.waitForSelector('#slats:visible')
  await guest.keyboard.press('e')
  await guest.waitForFunction(()=>window.team[1].exitCD===0)
  assert.equal(await guest.locator('#slats').isVisible(),true)
  await guest.screenshot({path:'dist/locker.png'})
  await guest.keyboard.press('e')
  await guest.waitForSelector('#slats',{state:'hidden'})
  child.send('supplies')
  await guest.waitForFunction(()=>window.team[1].hint.includes('拾取'))
  await guest.waitForTimeout(450)
  await guest.screenshot({path:'dist/supplies.png'})
  await guest.keyboard.press('e')
  await guest.waitForSelector('[aria-label="饮料 ×1"]')
  child.send('work')
  await guest.waitForFunction(()=>window.team[1].hint.includes('装饰'))
  await guest.keyboard.down('e')
  await guest.waitForSelector('.check')
  await guest.waitForSelector('#prompt i em')
  await guest.screenshot({path:'dist/qte.png'})
  assert.doesNotMatch(await guest.locator('#match').innerText(),/\d+%/)
  await guest.keyboard.up('e')
  assert.deepEqual(errors,[])
}finally{await browser.close();child.kill()}
