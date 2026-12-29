// Exercise the real audio graph without changing a user profile or uploading audio.
import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const vite=await createServer({server:{host:'127.0.0.1',port:25145},logLevel:'error'})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--no-proxy-server']})
try{
  await vite.listen()
  const page=await browser.newPage()
  await page.goto(vite.resolvedUrls.local[0])
  await page.evaluate(async()=>{
    const {Foley}=await import('/src/foley.ts')
    const {mixer}=await import('/src/mixer.ts')
    document.querySelector('#audio-edit')?.remove()
    const audio=new Foley()
    const m=window.bank=mixer(audio,false,true)
    audio.start();m.start()
  })
  await page.waitForFunction(()=>window.bank.stats().loaded)
  const result=await page.evaluate(()=>{
    const bank=window.bank
    const steps=[]
    for(const [x,z] of [[0,13],[-10,-21],[-28,2]]){
      const group=[]
      for(let i=0;i<18;i++){
        const before=bank.stats().plays
        bank.footstep({x,z},0)
        const after=bank.stats().plays
        group.push(Object.keys(after).find(k=>after[k]!==before[k]))
      }
      steps.push(group)
    }
    bank.chase(true);bank.chase(true);bank.chase(false)
    return {steps,count:bank.stats().plays.pursuit}
  })
  assert.equal(result.count,1)
  result.steps.forEach((group,i)=>{
    assert.ok(group.every((key,j)=>key!==group[j-1]&&[/^(hard|walk)/,/^wood/,/^soft/][i].test(key)))
  })
  await page.evaluate(()=>window.bank.edit())
  const file=page.locator('[data-track="chant"]')
  await page.locator('#banks button').last().click()
  await file.locator('input').setInputFiles('audio/soft1.wav')
  await file.getByText('soft1.wav').waitFor()
  const loops=await page.evaluate(()=>{
    const proto=AudioBufferSourceNode.prototype,oldStart=proto.start,oldStop=proto.stop
    let start=0,stop=0
    proto.start=function(...a){if(this.loop)start++;return oldStart.apply(this,a)}
    proto.stop=function(...a){if(this.loop)stop++;return oldStop.apply(this,a)}
    window.bank.prayer(1,.5,.9);window.bank.prayer(1,.8,-.5);window.bank.prayer(1,0,0)
    return {start,stop}
  })
  assert.deepEqual(loops,{start:1,stop:1})
  console.log('Three floor families, no immediate repeats, chase loop and directional uploaded prayer loop OK')
}finally{await browser.close();await vite.close()}
