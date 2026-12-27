import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader']})
const folder='artifacts/manor/'
mkdirSync(folder,{recursive:true})
try{
 const p=await b.newPage({viewport:{width:844,height:480}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.addInitScript(()=>{
   let cb,t
   window.requestAnimationFrame=f=>{cb=f;return 1}
   window.advance=n=>{
     t??=performance.now()
     while(n>0){const d=Math.min(n,100);t+=d;cb(t);n-=d}
     return document.body.classList.contains('stalked')
   }
 })
 const tick=n=>p.evaluate(n=>window.advance(n),n)
 const walk=async(k,n)=>{await p.keyboard.down(k);await tick(n);await p.keyboard.up(k)}
 const shot=async s=>{await p.waitForTimeout(300);await p.screenshot({path:folder+s+'.png'})}
 await p.goto(new URL('../../无敌恐怖圣诞杀手.html',import.meta.url).href)
 await tick(200)
 await p.evaluate(()=>localStorage.setItem('happy-santa-mvp-v1','2'))
 await p.locator('#chapter').click()
 await p.locator('body.night #go').waitFor()
 await tick(160)
 await p.keyboard.press('Enter')
 await p.keyboard.down('Shift')
 await walk('d',500);await walk('w',2740)
 await p.keyboard.up('Shift')
 await tick(490)
 await walk('ArrowRight',1340)
 for(let i=0;i<4;i++)assert.equal(await tick(850),false,'Doll moved while watched')
 await shot('stare')
 await walk('ArrowLeft',1340)
 let contact=false
 for(let j=0;j<26;j++){
   if(await tick(100)){
     contact=true;await tick(180);await shot('ambush');break
   }
 }
 assert.ok(contact,'Doll never reached player')
 assert.equal(await tick(950),false,'Doll contact persisted')
 await p.keyboard.press('Escape')
 await p.locator('#chapter').click()
 await p.locator('body:not(.night) #go').waitFor()
 await tick(200)
 assert.match(await p.locator('#go').textContent(),/继续夜班/)
 console.log('Stare, contact, recovery, switch and independent saves verified')
 await p.close()
 const m=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1})
 m.on('pageerror',e=>errors.push(e.message))
 await m.goto(new URL('../../纸嫁夜.html',import.meta.url).href)
 for(const [width,height] of [[320,568],[390,844],[568,320],[844,390]]){
   await m.setViewportSize({width,height});await m.waitForTimeout(600)
   await m.screenshot({path:folder+'intro-'+width+'.png'})
   for(const id of ['paper','chapter','go','sound','steady']){
     const r=await m.locator('#'+id).boundingBox()
     assert.ok(r&&r.x>=-2&&r.y>=-2&&r.x+r.width<=width+2&&r.y+r.height<=height+2,id+' overflows '+width+': '+JSON.stringify(r))
   }
 }
 await m.locator('#go').tap()
 await m.locator('#flash').tap()
 assert.equal(await m.locator('#flash').getAttribute('aria-pressed'),'false')
 const note=await m.locator('#list').boundingBox()
 await m.mouse.move(note.x+note.width/2,note.y+note.height/2)
 await m.mouse.down()
 await m.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.shot.lift===1)
 assert.equal(await m.locator('#overlay').isVisible(),false)
 await m.mouse.up()
 await m.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.shot.lift===0)
 await m.locator('#pause').tap()
 assert.equal(await m.locator('#overlay').getAttribute('data-mode'),'pause')
 assert.deepEqual(errors,[])
 console.log('Four screen sizes, touch controls, list and pause verified')
}finally{await b.close()}
