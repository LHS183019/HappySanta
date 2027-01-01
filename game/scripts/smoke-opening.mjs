import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const vite=await createServer({server:{host:'127.0.0.1',port:25172},logLevel:'error',plugins:[{
  name:'opening-fixture',enforce:'pre',
  transform(code,id){
    if (!id.endsWith('/src/main.ts'))return
    assert.ok(code.includes("teach('list')"))
    return code.replace("teach('list')","teach('list');window.firstHint=hintLeft")+`
      window.faceDoor=()=>{
        for(const b of sideDoors){
          if(b.kind!=='door')continue
          for(const dir of [1,-1]){
            p.x=b.x+(b.d>b.w?dir:0);p.z=b.z+(b.d>b.w?0:dir)
            yaw=Math.atan2(b.x-p.x,p.z-b.z)
            if(focusItem()?.box===b)return true
          }
        }
        return false
      }
      window.jumpToCall=()=>{clock=opening.call-.1}
      window.guide=()=>({hintLeft:window.firstHint,hint})
      window.testHints=()=>{
        const prompts=[]
        const sample=()=>{
          updateUI()
          prompts.push([prompt.textContent,getComputedStyle(prompt).display])
        }
        const face=(b,check)=>{
          for(let i=0;i<16;i++){
            const a=i*Math.PI/8
            p.x=b.x+Math.cos(a)*(.5+b.w/2);p.z=b.z+Math.sin(a)*(.5+b.d/2)
            yaw=Math.atan2(b.x-p.x,p.z-b.z)
            if(check(focusItem())){sample();return true}
          }
          return false
        }
        spawn(0,true)
        const star=items.find(a=>a.bit===1)
        if(!face(star.box,i=>i?.bit===1))throw Error('star missing')
        if(!items.filter(a=>!a.bit&&a.zone===0).some(a=>face(a.box,i=>i?.bit===0)))throw Error('locker missing')
        p.hidden=true;sample();p.hidden=false
        const lamp=pack.active.find(m=>m.kind==='lamp')
        if(!face(lamp.box,i=>i?.mark===lamp))throw Error('lamp missing')
        if(!pack.active.filter(a=>a.zone===0&&a.label.startsWith('查看')).some(a=>face(a.box,i=>i?.mark===a)))throw Error('note missing')
        for(const at of [1,2]){
          spawn(at,true)
          if(!window.faceDoor())throw Error('no door')
          sample();interact()
          if(toastTime>0||!hunt.met)throw Error('replayed first encounter')
        }
        return prompts
      }
    `
  }
}]})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--no-proxy-server']})
try{
  await vite.listen()
  const page=await browser.newPage({viewport:{width:920,height:520}})
  page.on('pageerror',e=>console.error(e.message))
  await page.goto(vite.resolvedUrls.local[0],{timeout:90000})
  await page.click('#go')
  await page.evaluate(()=>window.jumpToCall())
  await page.waitForFunction(()=>window.guide().hintLeft>0,null,{timeout:18000})
  const {hintLeft,hint}=await page.evaluate(()=>window.guide())
  assert.ok(hintLeft>4.3&&hintLeft<=4.7)
  assert.match(hint,/查看清单/)
  await page.waitForFunction(()=>document.querySelector('#memory').textContent.includes('照明工具'),null,{timeout:15000})
  assert.ok(await page.evaluate(()=>window.faceDoor()))
  await page.keyboard.press('e')
  await page.waitForTimeout(540)
  await page.waitForSelector('#toast:visible',{timeout:5000})
  assert.match(await page.locator('#toast').textContent(),/(?:按 C|\[ C \]) 蹲下/)
  await page.screenshot({path:'dist/open-door.png'})
  const hints=await page.evaluate(()=>window.testHints())
  assert.ok(hints.every(([t,d])=>t&&d!=='none'&&!/\[\s*E\s*\]/.test(t)),JSON.stringify(hints))
  assert.match(hints[2][0],/离开/)
  console.log('Opening, dark hint, door, checkpoint silence and normal HUD OK',JSON.stringify(hints))
}finally{await browser.close();await vite.close()}
