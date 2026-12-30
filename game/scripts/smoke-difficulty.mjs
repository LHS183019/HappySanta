import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--no-proxy-server']})
try{
  const page=await browser.newPage({viewport:{width:1180,height:760}})
  const errors=[]
  page.on('pageerror',e=>{console.log(e.stack?.slice(0,950));errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,450));errors.push(m.text().slice(0,450))}})
  await page.goto(pathToFileURL('../index.html').href)
  const b=page.locator('#sisters button')
  const states=()=>b.evaluateAll(list=>list.map(el=>el.getAttribute('aria-pressed')))
  await page.waitForFunction(()=>document.querySelectorAll('#sisters button').length===3)
  await page.keyboard.press('Shift+F2')
  await b.nth(0).click();await b.nth(2).click()
  await page.screenshot({path:'dist/difficulty.png'})
  assert.deepEqual(await states(),['false','true','false'])
  await page.keyboard.press('2')
  await page.waitForSelector('#overlay',{state:'hidden'})
  await page.keyboard.press('Shift+F2')
  await b.first().waitFor()
  assert.deepEqual(await states(),['false','true','false'])
  await page.click('#enable-sisters')
  assert.deepEqual(await states(),['true','true','true'])
  console.log('Difficulty, jump, restore OK')
  await page.goto(pathToFileURL('../画面调节器.html').href)
  await page.click('#freeze')
  const shot=async()=>{
    await page.waitForTimeout(600)
    return (await page.locator('canvas').first().screenshot()).toString('base64')
  }
  const base=await shot()
  await page.click('#atonement')
  await page.locator('#elapsed').fill('0')
  const early=await shot()
  const opacity=()=>page.locator('#aim').evaluate(el=>Number(getComputedStyle(el).opacity))
  assert.equal(await opacity(),1)
  await page.locator('#elapsed').fill('55')
  await page.waitForFunction(()=>{const a=Number(document.getElementById('aim').style.opacity);return a>0&&a<1})
  await page.screenshot({path:'dist/warp-5.png'})
  await page.locator('#elapsed').fill('59')
  const late=await shot()
  assert.equal(await opacity(),0)
  assert.equal(await page.textContent('#remaining'),'剩余 1 秒')
  await page.screenshot({path:'dist/warp.png'})
  const delta=await page.evaluate(async frames=>{
    const pix=await Promise.all(frames.map(async f=>{
      const img=new Image()
      img.src='data:image/png;base64,'+f
      await img.decode()
      const c=document.createElement('canvas'),ctx=c.getContext('2d')
      c.width=c.height=200
      ctx.drawImage(img,0,0,200,200)
      return ctx.getImageData(0,0,200,200).data
    }))
    return pix.slice(1).map(data=>{
      let edge=0,mid=0
      for(let i=0;i<data.length;i+=4){
        const x=Math.abs((i/4)%200-100),y=Math.abs(Math.floor(i/800)-100)
        const d=Math.abs(data[i]-pix[0][i])
        if(x>65&&y>65)edge+=d
        if(x<20&&y<20)mid+=d
      }
      return {edge,mid}
    })
  },[base,early,late])
  console.log(delta)
  assert.ok(delta[1].edge>delta[0].edge&&delta[1].mid>delta[0].mid+100)
  await page.locator('#r-warp').fill('0')
  await page.waitForFunction(()=>getComputedStyle(document.getElementById('aim')).opacity==='1')
  await page.locator('#r-warp').fill('25')
  await page.evaluate(()=>{
    HTMLAnchorElement.prototype.click=function(){
      window.gradeDownload=fetch(this.href).then(r=>r.json())
    }
  })
  await page.click('#export')
  const file=await page.evaluate(()=>window.gradeDownload)
  assert.equal(file.effects.warp,25)
  await page.setInputFiles('#file','src/HappySanta-grade.json')
  await page.waitForFunction(()=>document.querySelector('#r-warp').value==='62')
  assert.deepEqual(errors,[])
  console.log('Penance mask, export and earlier JSON OK')
}finally{await browser.close()}
