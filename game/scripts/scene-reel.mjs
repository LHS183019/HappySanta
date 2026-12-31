import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const vite=await createServer({server:{host:'127.0.0.1',port:25344},plugins:[{name:'qa',configureServer(v){v.middlewares.use('/shoot.html',(_req,res)=>{res.setHeader('Content-Type','text/html');res.end('<body style="margin:0"><canvas></canvas></body>')})}}],logLevel:'error'})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--no-proxy-server']})
const out='../实机记录/'
mkdirSync(out,{recursive:true})
try{
 await vite.listen()
 const page=await browser.newPage({viewport:{width:1152,height:648}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(vite.resolvedUrls.local[0]+'shoot.html')
 await page.evaluate(async()=>{
   const [{stage},{initial,member},{sleds,thresholds}]=await Promise.all([import('/src/lan-art.ts'),import('/src/lan-rules.ts'),import('/src/lan-map.ts')])
   const canvas=document.querySelector('canvas'),world=stage(canvas)
   const plate=document.createElement('canvas');plate.width=1152;plate.height=648
   const ctx=plate.getContext('2d')
   const s=initial(),g=member(1,'王',true),v=member(2,'奶蛙',false),p=member(3,'牛来',false),a=member(4,'奶格玛',false)
   Object.assign(s,{phase:'play',players:[v,g,p,a],doors:thresholds.map(()=>-1),print:[10,10,10],cut:[18,18,18]})
   Object.assign(p,{hero:1,x:0,z:10})
   Object.assign(g,{hero:6,x:0,z:6.8,yaw:Math.PI})
   Object.assign(v,{hero:2,x:0,z:7.85,yaw:0})
   Object.assign(a,{hero:0,x:9,z:-7})
   world.build(s)
   let last=''
   window.shot=(name,f,title='')=>{
     let actor=p,yaw=0,pitch=.12
     s.launched=false
     Object.assign(g,{x:0,z:6.8,yaw:Math.PI,pack:-1,action:'',progress:0,recover:0,moving:false})
     Object.assign(p,{x:0,z:10})
     Object.assign(v,{life:'free',x:0,z:7.85,yaw:0,execution:0,deadBag:false,moving:false,run:false})
     Object.assign(a,{life:'free',x:9,z:-7,deadBag:false,moving:false,run:false})
     if(name.startsWith('execute')){
       Object.assign(g,{action:'处决',progress:f,pack:2})
       Object.assign(v,{life:'down',execution:f})
       if(name==='execute-fp'){actor=g;yaw=Math.PI}
       if(name==='execute-side'){p.x=2.2;p.z=9.2;yaw=-.85}
     }else if(name==='remains'){
       Object.assign(v,{life:'dead',x:-.62,z:8.9});Object.assign(a,{life:'dead',x:.69,z:8.6,deadBag:true})
       g.x=14;p.z=11.5;pitch=.38
     }else if(name==='sled'){
       const sled=sleds[1];s.launched=true;s.tree=40
       Object.assign(v,{life:'aboard',seat:1,bench:0});Object.assign(a,{life:'aboard',seat:1,bench:3})
       Object.assign(p,{x:sled.x+2.55,z:sled.z+2.98})
       yaw=-.68+.32*(f-.5);pitch=.04
     }else if(name==='run'){
       Object.assign(p,{z:10+2*f})
       Object.assign(v,{x:-.61,z:7+2*f,yaw:Math.PI,moving:true,run:true})
       Object.assign(a,{x:.64,z:6.92+2*f,yaw:Math.PI,moving:true,run:true})
       Object.assign(g,{z:4.6+2.5*f,moving:true})
       pitch=.08
     }else if(name==='attack'){
       Object.assign(v,{x:14,z:8})
       Object.assign(g,{z:5.4+2.85*Math.min(f/.72,1),moving:f<.72,recover:f>.56?2-(f-.56)*2.95:0})
       yaw=.07*Math.sin(f*5)
       pitch=.01
     }
     const dt=1/24
     if(last!==name)for(let n=0;n<4;n++)world.draw(s,actor,actor.hero,yaw,pitch,2+f*(name.startsWith('execute')?3.6:3),.4)
     last=name
     world.draw(s,actor,actor.hero,yaw,pitch,2+f*(name.startsWith('execute')?3.6:3),dt)
     ctx.drawImage(canvas,0,0)
     const fade=Math.max(0,1-12*Math.min(f,1-f))
     if(title&&fade>0){ctx.fillStyle='rgba(0,0,0,'+fade+')';ctx.fillRect(0,0,1152,648)}
     return plate.toDataURL('image/jpeg',.94).split(',')[1]
   }
 },null)
 await page.waitForTimeout(950)
 const shot=async(...args)=>Buffer.from(await page.evaluate(a=>window.shot(...a),args),'base64')
 for(const id of ['execute-fp','execute-side','remains','sled','run','attack']){
   for(const f of id.includes('execute')?[.25,.59,.729,.95]:[.55])writeFileSync('dist/'+id+Math.round(f*100)+'.jpg',await shot(id,f))
 }
 if(process.argv.includes('movie')){
   // Controlled replays. Foley on the same event markers as lan-combat.
   const cues=[]
   for(let i=0;i<10;i++)cues.push(['soft'+(i%3+1)+'.wav',.08+i*.31,.44])
   for(let i=0;i<6;i++)cues.push(['boots'+(i%3+1)+'.mp3',3.08+i*.37,.28+i*.08])
   cues.push(['slash.mp3',3+.56*3+.45,.8],['impact.mp3',3+.56*3+.68,.78],
     ['soft3.wav',6.13,.46],['slash.mp3',6+.64*3.6,.76],['impact.mp3',6+.705*3.6,.78],
     ['thud.mp3',6+.92*3.6,.54],['boat.wav',9.72,.8])
   const inputs=cues.flatMap(([id])=>['-i','audio/'+id])
   const effects=cues.map(([,time,level],i)=>'['+(i+1)+':a]aresample=48000,volume='+level+',adelay='+Math.round(1000*time)+':all=1[s'+i+']')
   effects.push(cues.map((_,i)=>'[s'+i+']').join('')+'amix=inputs='+cues.length+':normalize=0,apad,atrim=duration=12.583,afade=t=out:st=12:d=0.55,alimiter=limit=0.9:level=0[mix]')
   const encoder=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','24','-c:v','mjpeg','-i','-',...inputs,'-filter_complex',effects.join(';'),'-map','0:v','-map','[mix]','-c:a','aac','-b:a','192k','-pix_fmt','yuv420p','-c:v','libx264','-threads','3','-crf','17','-movflags','+faststart',out+'02-追击与登车-引擎分镜.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']})
   const done=once(encoder,'exit')
   for(const [name,count] of [['run',72],['attack',72],['execute-fp',86],['sled',72]]){
     for(let i=0;i<count;i++){
       if(!encoder.stdin.write(await shot(name,i/(count-1),'fade')))await once(encoder.stdin,'drain')
     }
   }
   encoder.stdin.end();assert.equal((await done)[0],0)
 }
 assert.deepEqual(errors,[])
 console.log('Scene playback OK')
}finally{await browser.close();await vite.close()}
