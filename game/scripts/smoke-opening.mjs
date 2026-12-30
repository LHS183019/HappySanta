import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const vite=await createServer({server:{host:'127.0.0.1',port:25172},logLevel:'error',plugins:[{
  name:'opening-fixture',
  transform(code,id){
    if (!id.endsWith('/src/main.ts'))return
    return code+`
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
      window.guide=()=>({hintLeft,hint})
    `
  }
}]})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--no-proxy-server']})
try{
  await vite.listen()
  const page=await browser.newPage({viewport:{width:920,height:520}})
  page.on('pageerror',e=>console.error(e.message))
  await page.goto(vite.resolvedUrls.local[0])
  await page.click('#go')
  await page.waitForFunction(()=>window.guide().hintLeft>0,null,{timeout:65000})
  const {hintLeft,hint}=await page.evaluate(()=>window.guide())
  assert.ok(hintLeft>4.3&&hintLeft<=4.7)
  assert.match(hint,/查看清单/)
  assert.ok(await page.evaluate(()=>window.faceDoor()))
  await page.keyboard.press('e')
  await page.waitForTimeout(540)
  await page.waitForSelector('#toast:visible',{timeout:5000})
  assert.match(await page.locator('#toast').textContent(),/按 C 蹲下/)
  await page.screenshot({path:'dist/open-door.png'})
  console.log('Opening guide, first door and immediate crouch subtitle OK')
}finally{await browser.close();await vite.close()}
