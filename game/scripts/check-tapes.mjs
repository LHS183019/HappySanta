import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true})
 p.setDefaultTimeout(12000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
   window.Audio=class extends Audio{
     constructor(...args){super(...args);this.addEventListener('playing',()=>window.audible=true)}
   }
   const start=AudioBufferSourceNode.prototype.start
   window.level=[]
   AudioBufferSourceNode.prototype.start=function(...args){
     const a=this.buffer.getChannelData(0)
     const rms=Math.sqrt(a.reduce((s,n)=>s+n*n,0)/a.length)
     window.level.push({seconds:this.buffer.duration,rms})
     return start.apply(this,args)
   }
 })
 await p.goto(new URL('../../纸嫁夜.html',import.meta.url).href)
 const row=p.locator('[data-track=laugh]')
 await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__?.shot.lift===1)
 await p.waitForTimeout(450)
 await p.screenshot({path:'../夜班预览/manor-phone.png'})
 await p.click('#tapes')
 await p.getByRole('button',{name:'角色语音'}).click()
 assert.ok(await p.locator('[data-track]').count()>=10)
 await row.locator('button').first().click()
 await p.waitForFunction(()=>window.audible)
 await row.locator('input').setInputFiles('audio/three.wav')
 await p.getByText(/待应用/).waitFor()
 await p.click('#apply-bank')
 await p.getByText('已应用为本机默认音频').waitFor()
 await p.reload()
 await p.click('#tapes')
 await p.getByRole('button',{name:'角色语音'}).click()
 assert.equal(await row.locator('button').nth(1).textContent(),'three.wav')
 await row.locator('button').last().click()
 await p.getByText(/待应用/).waitFor()
 await p.click('#apply-bank')
 await p.getByText('已应用为本机默认音频').waitFor()
 await p.click('#audio-edit form button')
 await p.click('#go')
 await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__?.mix.loaded)
 await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__?.shot.lift===0)
 await p.screenshot({path:'../夜班预览/manor-hall.png'})
 const sources=await p.evaluate(()=>window.level)
 console.log('bank 10, preview / persist / restore OK. decoded',sources.slice(0,4))
 assert.ok(sources.some(s=>s.seconds>40&&s.rms>.001))
 assert.deepEqual(errors,[])
}finally{await b.close()}
