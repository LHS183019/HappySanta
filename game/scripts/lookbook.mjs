import {chromium} from '@playwright/test'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {PNG} from 'pngjs'
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader']})
const path=process.argv[2]||'artifacts/lookbook'
mkdirSync(path,{recursive:true})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.text().includes('无法加载音效'))console.warn(m.text())})
 await p.addInitScript(()=>{
   let callback,now
   window.requestAnimationFrame=cb=>{callback=cb;return 1}
   window.sim=ms=>{
     now??=performance.now()
     while(ms>.001){
       const dt=Math.min(ms,100)
       now+=dt;callback(now);ms-=dt
     }
   }
 })
 const file=new URL('../../无敌恐怖圣诞杀手.html',import.meta.url).href
 const key=k=>p.keyboard.press(k)
 const wait=n=>p.evaluate(ms=>window.sim(ms),n)
 const diag=()=>p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
 const walk=async(k,ms)=>{await p.keyboard.down(k);await wait(ms);await p.keyboard.up(k)}
 const shot=async(name)=>{
   await p.waitForTimeout(440)
   await p.screenshot({path:path+'/'+name+'.png'})
   const {shot,mix}=await diag()
   console.log(name,shot.mode,shot.inclination.toFixed(2),shot.lift,shot.pressure.toFixed(2),JSON.stringify(mix.plays))
   assert.equal(await p.isVisible('#cue'),false)
   assert.equal(await p.isVisible('#prompt'),false)
 }
 await p.goto(file)
 if(!process.argv.includes('--inspection')){
 await wait(1300)
 await shot('intro')
 assert.ok((await diag()).shot.inclination< -1.4)
 await key('Enter')
 // Decoding runs on the browser clock, outside simulated animation frames.
 for(let i=0;i<40&&!(await diag()).mix.loaded;i++){
   await p.waitForTimeout(100);await wait(16)
 }
 await wait(900)
 await shot('hall')
 assert.equal((await diag()).mix.loaded,true)
 const brightness=async()=>{
   const {data}=PNG.sync.read(await p.screenshot())
   let sum=0
   for(let y=220;y<500;y++)for(let x=500;x<780;x++)sum+=data[4*(y*1280+x)+1]
   return sum/78400
 }
 const on=await brightness()
 await p.keyboard.down('Space');await wait(275);await shot('reaching')
 await wait(350);await shot('list')
 assert.equal((await diag()).shot.lift,1)
 await p.keyboard.up('Space');await wait(500)
 await key('f');await wait(100);await shot('unlit')
 const off=await brightness()
 console.log({on,off})
 assert.ok(on>off+3)
 await key('f');await p.keyboard.down('Shift')
 await walk('d',1000)
 await key('e');await wait(200)
 assert.equal(await p.locator('#slats').isVisible(),true)
 assert.equal(await p.locator('#flash').isDisabled(),true)
 assert.match(await p.locator('#prompt').textContent(),/离开藏柜/)
 await shot('locker')
 const hidden=(await diag()).shot
 for(const [k,mode] of [['Space','active'],['Escape','pause'],['Escape','active']]){
    await key(k);await wait(600)
    const {shot:s}=await diag()
    assert.equal(s.mode,mode)
    assert.equal(s.hidden,true)
    assert.equal(s.lift,0)
    assert.equal(s.inclination,hidden.inclination)
    if(mode==='pause')await shot('locker-pause')
 }
 await key('e');await wait(100)
 assert.equal(await p.locator('#slats').isVisible(),false)
 assert.equal(await p.locator('#flash').isDisabled(),false)
 await p.keyboard.up('Shift');await p.reload()
 await wait(100);await key('Enter');await wait(130);await p.keyboard.down('Shift')
 await walk('d',500);await walk('w',3040)
 await walk('a',830);await walk('w',1670)
 await walk('ArrowRight',365)
 await shot('star')
 const star=PNG.sync.read(await p.screenshot())
 let gold=0
 for(let y=260;y<445;y++)for(let x=545;x<735;x++){
   const i=4*(y*star.width+x)
   if(star.data[i]>215 && star.data[i+1]>162 && star.data[i+2]<145)gold++
 }
 console.log('Gold pixels',gold)
 assert.ok(gold>350,'Missing golden lamp on desk: '+gold+' gold pixels')
 await key('e')
 await walk('ArrowLeft',1020)
 await wait(7970)
 await shot('pursuit')
 await wait(4600)
 await shot('lost')
 await p.keyboard.up('Shift')
 }
 for(const stage of process.argv.includes('--inspection')?[1]:[1,2]){
  await p.evaluate(i=>localStorage.setItem('happy-santa-mvp-v1',String(i)),stage)
  await p.reload()
  await wait(200);await key('Enter');await wait(650)
  await shot(stage===1?'warehouse':'dispatch')
  if(stage===1){
    await p.keyboard.down('Shift')
    await walk('w',2300);await walk('a',1520);await walk('w',1920);await walk('d',1520)
    await p.keyboard.up('Shift')
    console.log((await diag()).player)
    await wait(1300);await shot('inspection')
    await wait(1350);await shot('freeze')
    const {mix}=await diag()
    for(const id of ['three','two','one','freeze'])assert.ok(mix.plays[id],id)
  }else{
    await p.keyboard.down('Shift');await walk('a',2170);await p.keyboard.up('Shift')
    await wait(7800);await shot('ash')
  }
 }
 // Check the other collectibles from the unlocked checkpoints with motion off.
 if(!process.argv.includes('--inspection'))for(const stage of [1,2]){
   await p.evaluate(i=>{
     localStorage.setItem('happy-santa-mvp-v1',String(i))
     localStorage.setItem('santa-motion','off')
   },stage)
   await p.reload();await wait(200);await key('Enter');await wait(150)
   await p.keyboard.down('Shift')
   if(stage===1){
     await walk('w',2300);await walk('a',2670);await walk('ArrowLeft',670)
   }else{
     await walk('d',2670);await walk('w',4040);await walk('ArrowRight',670)
   }
   await p.keyboard.up('Shift')
   await shot(stage===1?'letter':'shears')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
