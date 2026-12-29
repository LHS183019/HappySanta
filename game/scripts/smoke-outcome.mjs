import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--no-proxy-server']})
try{
  const page=await browser.newPage({viewport:{width:960,height:540}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='warning'&&m.text().includes('音效'))errors.push(m.text())})
  await page.goto(pathToFileURL('../index.html').href)
  await page.waitForSelector('#go')
  await page.click('#tapes')
  for(const id of ['light','lightOff','door','shut','walk','hard2','hard3','soft3','wood3'])await page.waitForSelector('[data-track="'+id+'"]',{state:'attached'})
  await page.getByRole('button',{name:'多人模式'}).click()
  await page.waitForSelector('[data-track="wrap"]',{state:'attached'})
  await page.getByRole('button',{name:'终战',exact:true}).click()
  assert.equal(await page.locator('[data-track="gate"],[data-track="paper"]').count(),0)
  await page.getByRole('button',{name:'角色语音'}).click()
  const chant=page.locator('[data-track="chant"]')
  await chant.locator('input').setInputFiles('audio/soft1.wav')
  await chant.getByText('soft1.wav').waitFor()
  await page.reload();await page.click('#tapes')
  await page.getByRole('button',{name:'角色语音'}).click()
  await chant.getByText('soft1.wav').waitFor()
  await chant.getByText('还原').click()
  await chant.getByText('上传').waitFor()
  await page.keyboard.press('Escape')
  for(const button of ['title-screen','go']){
    await page.keyboard.press('Shift+F2')
    await page.keyboard.press('8')
    await page.waitForSelector('#overlay[data-mode="won"]:visible',{timeout:90000})
    await page.waitForTimeout(600)
    assert.equal(await page.locator('#go').isVisible(),false)
    await page.waitForTimeout(5200)
    assert.equal(await page.locator('#go').textContent(),'重来一次')
    await page.screenshot({path:'dist/outcome.png'})
    await page.click('#'+button)
    if(button==='go')await page.waitForSelector('#overlay',{state:'hidden'})
    else await page.waitForSelector('#overlay[data-mode="intro"]')
  }
  assert.deepEqual(errors,[])
  console.log('Offline closing, fade, captions, both menu paths and sound bank OK')
}finally{await browser.close()}
