// Use real keyboard input with a controlled animation clock. No game state overrides.
import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:800,height:500}})
const errors=[]
page.on('pageerror',e=>errors.push(String(e)))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('requestfailed',r=>errors.push(r.url()+' '+r.failure()?.errorText))
const normal=process.argv.includes('--normal')
await page.addInitScript(()=>{
  let cb,now
  window.requestAnimationFrame=fn=>{cb=fn;return 1}
  window.framesFor=ms=>{
    if(!now)now=performance.now()
    while(ms>.001){
      const step=Math.min(100,ms)
      now+=step
      cb(now)
      ms-=step
    }
    return {game:window.__THREE_GAME_DIAGNOSTICS__,hint:document.querySelector('#prompt').textContent,warning:document.querySelector('#cue').textContent,screen:document.querySelector('#overlay').hidden?'':document.querySelector('#outcome').textContent}
  }
})
mkdirSync('artifacts',{recursive:true})
await page.goto(new URL('../../无敌恐怖圣诞杀手.html',import.meta.url).href)
const tick=ms=>page.evaluate(n=>window.framesFor(n),ms)
const shot=name=>page.screenshot({path:'artifacts/'+name+'.png'})
const press=k=>page.keyboard.press(k)
let s=await tick(200)
await page.waitForTimeout(600)
await shot('start')
const move=async (key,target)=>{
  const axis=['s','w'].includes(key)?'z':'x'
  const meters=Math.abs(target-s.game.player.position[axis])
  await page.keyboard.down(key)
  s=await tick(meters/4.6*1000)
  await page.keyboard.up(key)
  const {x,z}=s.game.player.position
  console.log(key,x.toFixed(1),z.toFixed(1),s.hint,s.warning,s.screen)
  if(s.screen)throw Error(s.screen)
  assert.ok(Math.abs(s.game.player.position[axis]-target)<.12,'obstructed toward '+target)
}
const use=async(label)=>{
  assert.ok(s.hint.includes(label),s.hint+' expected '+label)
  await press('e')
  s=await tick(50)
}
async function first(){
  await press('Enter');s=await tick(150)
  await page.keyboard.down('Shift')
  await move('d',2.3);await move('w',-4)
  await move('a',-1.5);await move('w',-11.7)
  await use('星灯')
  assert.equal(s.game.score,1)
}
if(!normal){
  await first()
  await page.keyboard.up('Shift')
  await page.keyboard.down('ArrowLeft');await tick(650);await page.keyboard.up('ArrowLeft')
  await tick(8270);await shot('chase')
  s=await tick(2100)
  assert.match(s.screen,/退\s*件|没能离开工厂/);await shot('failure')
  console.log('captured at',s.game.elapsed)
}
await first()
await move('s',-4)
await move('d',2.3)
await move('s',0)
await use('圣诞树')
await move('d',8)
await move('s',4)
await move('d',15)
await move('w',0)
await move('d',32)
await move('w',-12.6)
await use('姓名')
await move('s',-7)
await move('d',40)
await move('s',0)
await move('d',48)
await tick(2500)
await move('s',12.6)
await use('住址')
await move('w',0)
await move('d',56)
await move('s',1.5)
await use('压印')
await move('w',0)
await move('d',62)
await move('s',12.6)
await move('d',80)
if(!normal)await use('剪掉')
await move('d',97)
await move('w',1.5)
await use('拉下')
await move('s',12.6)
await move('a',63)
await move('w',1.8)
await move('d',66)
await use('登上')
assert.equal(s.game.complete,true)
assert.equal(s.game.score,6)
assert.match(s.screen,normal?/已送达家门/:/不再投递/)
await shot(normal?'normal':'secret')
assert.deepEqual(errors,[])
console.log('ESCAPED',s.game.score,s.game.elapsed,s.screen)
}finally{await browser.close()}

