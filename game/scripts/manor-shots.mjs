import {chromium} from '@playwright/test'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader']})
const dir='../纸嫁夜预览/'
mkdirSync(dir,{recursive:true})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>{console.log(e);errors.push(String(e))})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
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
 const file=new URL('../../纸嫁夜.html',import.meta.url).href
 const key=k=>p.keyboard.press(k)
 const wait=n=>p.evaluate(ms=>window.sim(ms),n)
 const walk=async(k,ms)=>{await p.keyboard.down(k);await wait(ms);await p.keyboard.up(k)}
 const shot=async(name)=>{
   await p.waitForTimeout(380)
   await p.screenshot({path:dir+name+'.png',animations:'disabled'})
   const state=await p.evaluate(()=>[window.__THREE_GAME_DIAGNOSTICS__.renderer,document.querySelector('#cue').textContent,document.querySelector('#prompt').textContent])
   console.log(name,...state)
 }
 await p.goto(file);await wait(100);await shot('invite')
 await key('Enter');await wait(500);await shot('hall')
 await walk('w',700);await shot('veil')
 if(process.argv.includes('--intro'))process.exitCode=0
 else{
 await p.keyboard.down('Shift')
 await walk('d',500);await walk('w',2360)
 await walk('ArrowLeft',442);await walk('ArrowDown',110)
 await shot('shoes')
 await key('e')
 await walk('ArrowLeft',480)
 await wait(2860);await shot('hunt')
 await wait(4600);await shot('lost')
 await p.keyboard.up('Shift')
 for(const stage of [1,2]){
  await p.evaluate(i=>localStorage.setItem('happy-santa-manor-v1',String(i)),stage)
  await p.reload()
  await wait(200);await key('Enter');await wait(850)
  await shot(stage===1?'opera':'pier')
  if(stage===1){
    await p.keyboard.down('Shift');await walk('w',1440);await walk('a',1390);await p.keyboard.up('Shift')
    await walk('ArrowLeft',669);await shot('robe')
  }else{
    await p.keyboard.down('Shift');await walk('a',1380);await p.keyboard.up('Shift')
    await wait(6700);await shot('money')
  }
 }
 await p.goto(new URL('../../无敌恐怖圣诞杀手.html',import.meta.url).href)
 await wait(200);await key('Enter');await wait(720);await shot('factory')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
