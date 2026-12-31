import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from '@playwright/test'
import {original,scenes,cause,failure} from '../src/failure-lines.ts'
for(const [group,,id,,text] of scenes){
  const reason=({bride:cause.chase,cabinet:cause.locker,stop:cause.freeze})[id]??text
  assert.equal(failure({...original,[id]:'改'},reason,group==='manor',group==='duel',id==='duel2').hint,'改')
}
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--no-proxy-server']})
try{
  const page=await browser.newPage({viewport:{width:1240,height:910}})
  page.setDefaultTimeout(45000)
  const errors=[]
  page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  await page.goto(pathToFileURL('../失败文案编辑器.html').href)
  await page.waitForSelector('#heading')
  await page.screenshot({path:'dist/failure-editor.png',fullPage:true})
  await page.fill('#heading','测试标题')
  await page.fill('#hint','停住！\n等她转身。')
  await page.fill('#retry','再来')
  await page.fill('#home','回去')
  await page.click('[data-number="02"]')
  assert.equal(await page.inputValue('#heading'),'测试标题')
  await page.click('[data-number="01"]')
  assert.equal(await page.textContent('.stage p'),'停住！\n等她转身。')
  await page.evaluate(()=>{
    HTMLAnchorElement.prototype.click=function(){window.saved=fetch(this.href).then(r=>r.text())}
  })
  await page.click('#sub')
  await page.getByRole('button',{name:'轮到我啦'}).click()
  await page.fill('#hint','现在轮到我啦！')
  await page.click('#save')
  const data=await page.evaluate(()=>window.saved)
  assert.equal(JSON.parse(data).lines.retry,'再来')
  await page.goto(pathToFileURL('../index.html').href)
  const open=async()=>{await page.click('#preferences');if(!await page.isVisible('#edit-failures'))await page.keyboard.press('Shift+F3');await page.click('#edit-failures')}
  await open()
  const input=page.locator('#failure-dialog input[type=file]')
  const upload=s=>input.setInputFiles({name:'custom.json',mimeType:'application/json',buffer:Buffer.from(s)})
  await upload(data)
  await page.getByText(/已载入 custom/).waitFor()
  assert.equal(await page.inputValue('#failure-dialog #heading'),'测试标题')
  await upload('{}')
  await page.getByText(/无法导入，请选择由失败/).waitFor()
  await page.click('#failure-dialog #apply')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#failure-dialog',{state:'hidden'})
  await page.reload()
  await open()
  assert.equal(await page.inputValue('#failure-dialog #hint'),'停住！\n等她转身。')
  await page.click('#failure-dialog #sub')
  await page.getByRole('button',{name:'轮到我啦'}).click()
  assert.equal(await page.inputValue('#failure-dialog #hint'),'现在轮到我啦！')
  assert.deepEqual(errors,[])
  console.log('11 failure mappings, draft, preview, JSON, import, validation, application and reload OK')
}finally{await browser.close()}
