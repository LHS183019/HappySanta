import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const vite=await createServer({server:{host:'127.0.0.1',port:25129},logLevel:'error'})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--no-proxy-server']})
try{
  await vite.listen()
  const page=await browser.newPage({viewport:{width:800,height:450}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text())})
  await page.goto(vite.resolvedUrls.local[0]+'lan.html')
  await page.evaluate(async()=>{
    const [{stage},{initial,member},{shrines}]=await Promise.all([import('/src/lan-art.ts'),import('/src/lan-rules.ts'),import('/src/lan-map.ts')])
    const c=document.createElement('canvas')
    document.body.replaceChildren(c)
    c.style='width:100vw;height:100vh'
    const world=stage(c)
    window.renderSkill=(id,self=false,still=0,recover=0,hit=false)=>{
      const s=initial(),p=member(1,'A',false),g=member(2,'B',true)
      Object.assign(p,{hero:2,x:0,z:10})
      Object.assign(g,{hero:id,x:0,z:6.7,yaw:Math.PI,still,recover,hit})
      if(id===3)g.active=10
      if(id===4&&!self){
        Object.assign(g,{active:12,homeYaw:Math.PI,homeX:-1,homeZ:6,x:.4,z:8})
        s.neck=[{x:-1,z:6}]
      }
      if(id===5&&!self){
        s.gifts=[{x:-.7,z:8},null]
        g.warp=0;g.warpLeft=.41
      }
      if(id===6&&!self){g.channel='破坏设备';g.progress=.5}
      if(id===8){p.action='祈祷';Object.assign(p,shrines[0]);p.z+=1.25}
      s.players=[p,g];s.phase='play'
      world.build(s)
      world.draw(s,self?g:p,id,self?Math.PI:0,id===8&&!self?.49:.18,3,.5)
    }
    window.eggView=(id,self,eggTime,stuck)=>{
      const s=initial(),p=member(1,'奶蛋',false),g=member(2,'追捕者',true)
      Object.assign(p,{hero:9,x:0,z:10,eggTime,eggUsed:1,eggX:0,eggZ:10,eggY:1.32,eggToX:0,eggToY:1.5,eggToZ:7.8})
      Object.assign(g,{hero:id,x:0,z:7.8,yaw:Math.PI,stuck})
      s.players=[p,g];s.phase='play'
      world.build(s)
      world.draw(s,self?g:p,id,self?Math.PI:0,.15,3,.5)
    }
    window.renderSkill(7)
  })
  await page.waitForTimeout(1100)
  for(const args of [[3,false,.58,0],[3,true,0,0],[3,true,0,3],[3,false,0,3],[6,false,.26,4.81],[8,false,0,3]]){
    await page.evaluate(a=>window.eggView(...a),args)
    await page.screenshot({path:'dist/egg-'+args.join('-')+'.png'})
  }
  for(const arg of [[7],[7,false,6],[7,false,10],[7],[3],[4],[5],[6],[8],[8,true],[5,true],[6,true],[7,true],[3,true],[4,true],[4,true,0,2.5,true],[4,true,0,1.1,true],[4,true,0,.1,true],[4,true,0,1],[4,true,0,.5]]){
    await page.evaluate(a=>window.renderSkill(...a),arg)
    await page.screenshot({path:'dist/skill-'+arg.join('-')+'.png'})
  }
  // Identical camera, time and factory draw. Only the tape input differs.
  const pair=await page.evaluate(async()=>{
    const [T,{tape},{createWorld},{boxes},{defaults}]=await Promise.all([
      import('/node_modules/three/build/three.module.js'),import('/src/tape.ts'),
      import('/src/world.ts'),import('/src/lan-map.ts'),import('/src/grade.ts')])
    const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true})
    renderer.setSize(900,506)
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,900/506,.041,65)
    scene.background=new T.Color(0x141b20)
    scene.add(new T.HemisphereLight(0xffe5ce,0x61758b,.95))
    camera.position.set(0,1.32,10)
    camera.lookAt(0,1,0)
    createWorld(scene,boxes,true)(3,2,0)
    const feed=tape(renderer,defaults)
    const png=[]
    for(const h of [{girls:[{visible:false},{},{visible:false}],beats:0,freeze:false},0]){
      feed(scene,camera,3,0,h,0,0,false)
      png.push(renderer.domElement.toDataURL())
    }
    renderer.dispose()
    return png
  })
  for(const [i,name] of ['single','lan'].entries())writeFileSync('dist/filter-'+name+'.png',Buffer.from(pair[i].split(',')[1],'base64'))
  assert.ok(pair[0]===pair[1],'Neutral filter output mismatch')
  assert.deepEqual(errors,[])
  console.log('Skill poses and cloak shader rendered in Chromium OK')
}finally{await browser.close();await vite.close()}
