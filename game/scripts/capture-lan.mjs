import {chromium} from '@playwright/test'
import {spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--no-proxy-server']})
const child=spawn(process.execPath,['dist/lan-host/server.mjs'],{windowsHide:true,env:{...process.env,SANTA_PORT:'25257'},stdio:['ignore','pipe','inherit']})
const folder='../实机记录/'
mkdirSync(folder,{recursive:true})
try{
 let out=''
 while(!out.includes('#'))out+=String((await once(child.stdout,'data'))[0])
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 page.on('pageerror',e=>console.log(e.message))
 await page.addInitScript(()=>{
   const connect=AudioNode.prototype.connect
   AudioNode.prototype.connect=function(dest,...rest){
     if(this instanceof GainNode && dest instanceof GainNode && !window.sound){
       const tap=this.context.createMediaStreamDestination()
       connect.call(this,tap);window.sound=tap.stream
     }
     return connect.call(this,dest,...rest)
   }
   const play=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(...args){
     if(this.loop&&this.buffer?.duration>4)this.disconnect()
     return play.apply(this,args)
   }
 })
 await page.goto(out.match(/http:\/\/\[::1\].+/)[0].trim())
 await page.fill('#name','冬青')
 await page.click('form button')
 const op=x=>page.locator('[data-op="'+x+'"]').click({timeout:12000})
 for(let i=0;i<3;i++)await op('bot')
 await op('start');await op('hero-3');await op('lock')
 await page.waitForSelector('.latency',{timeout:30000})
 await page.waitForTimeout(350)
 const frames=[],cdp=await page.context().newCDPSession(page)
 cdp.on('Page.screencastFrame',f=>{
   cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})
   frames.push({t:f.metadata.timestamp,data:f.data})
 })
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,maxWidth:1280,maxHeight:720,everyNthFrame:1})
 const start=await page.evaluate(()=>{
   const rec=new MediaRecorder(window.sound,{mimeType:'audio/webm;codecs=opus'}),chunks=[]
   rec.ondataavailable=e=>chunks.push(e.data)
   window.finish=()=>new Promise(res=>{rec.onstop=async()=>{const r=new FileReader();r.onload=()=>res(r.result);r.readAsDataURL(new Blob(chunks))};rec.stop()})
   rec.start();return Date.now()/1000
 })
 const wait=ms=>page.waitForTimeout(ms)
 await page.keyboard.down('w')
 await wait(1200)
 await page.keyboard.press('q')
 await wait(1250)
 await page.mouse.click(610,324)
 await wait(1270)
 await page.keyboard.up('w')
 await page.mouse.down({button:'right'})
 await page.mouse.move(920,335,{steps:55})
 await page.mouse.up({button:'right'})
 await page.keyboard.down('w')
 await wait(1350)
 await page.mouse.click(920,335)
 await wait(1780);await page.keyboard.up('w')
 await wait(400)
 await cdp.send('Page.stopScreencast')
 const audio=await page.evaluate(()=>window.finish())
 writeFileSync('dist/live.webm',Buffer.from(audio.split(',')[1],'base64'))
 console.log('capture',frames.length,frames[0].t-start,frames.at(-1).t-start,audio.length)
 const enc=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-i','dist/live.webm','-pix_fmt','yuv420p','-c:v','libx264','-threads','4','-crf','16','-c:a','aac','-b:a','192k','-af','alimiter=limit=0.92:level=0','-movflags','+faststart',folder+'01-Jane实机.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(enc,'exit')
 let k=0
 for(let i=0;i<(frames.at(-1).t-start)*30;i++){
   while(k<frames.length-1&&frames[k+1].t<=start+i/30)k++
   const b=Buffer.from(frames[k].data,'base64')
   if(i%30===17)writeFileSync('dist/live'+Math.floor(i/30)+'.jpg',b)
   if(!enc.stdin.write(b))await once(enc.stdin,'drain')
 }
 enc.stdin.end();assert.equal((await done)[0],0)
}finally{child.kill();await browser.close()}