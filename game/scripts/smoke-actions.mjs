import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const vite=await createServer({server:{host:'127.0.0.1',port:25142},logLevel:'error'})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--no-proxy-server']})
try{
  await vite.listen()
  const page=await browser.newPage({viewport:{width:800,height:450}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text())})
  await page.goto(vite.resolvedUrls.local[0]+'lan.html')
  await page.evaluate(async()=>{
    const [{stage},{initial,member,searchDuration,tick,idle,step},{lockers,lockerFront,free,sled,tree,thresholds}]=await Promise.all([import('/src/lan-art.ts'),import('/src/lan-rules.ts'),import('/src/lan-map.ts')])
    const c=document.createElement('canvas')
    document.body.replaceChildren(c)
    c.style='width:100vw;height:100vh'
    const world=stage(c)
    const s=initial(),p=member(1,'A',false),g=member(2,'B',true)
    s.players=[p,g];s.phase='play'
    Object.assign(p,{hero:1,x:0,z:8.72})
    Object.assign(g,{hero:3,x:0,z:10})
    world.build(s)
    const locker=lockers.findIndex((b,i)=>lockerFront[i]===1&&free(b.x,b.z+2,false,false))
    window.cabinet=(occupied)=>{
      const b=lockers[locker]
      Object.assign(g,{x:b.x,z:b.z+2.37})
      Object.assign(p,{x:b.x,z:b.z+1.1,life:occupied?'free':'dead',locker:occupied?locker:-1})
      world.draw(s,g,g.hero,0,.18,4,0)
    }
    window.show=(name,f)=>{
      const t=5+5*f
      const b=lockers[locker]
      Object.assign(p,{wrap:0,life:'free',working:false,x:0,z:8.72,locker:-1})
      Object.assign(g,{x:0,z:10,pack:-1,search:-1,searchTime:0,found:false,channel:'',action:'',progress:f})
      let self=g
      if(name==='door'){
        Object.assign(g,{x:b.x,z:b.z+1.5})
        Object.assign(p,{x:b.x,z:b.z+1.1,hp:2,boost:0,hurt:0})
        const a=idle(),u=idle()
        const inputs=new Map([[g.id,a],[p.id,u]])
        a.tap=u.tap=true
        for(let j=0;j<=Math.ceil(searchDuration*f/step);j++)tick(s,inputs)
        if(g.search!==locker||((p.locker===locker)!==(f<.67)))throw Error('Invalid search state '+f)
      }
      if(['stab','lash','wipe'].includes(name)){
        Object.assign(g,{hero:name==='stab'?6:name==='lash'?7:3,recover:4-f,hit:true})
      }
      if(name==='breach'){
        const index=thresholds.findIndex(v=>v.d<v.w&&free(v.x,v.z+1.28,false,false))
        const b=thresholds[index]
        s.doors[index]=f>=.9?4:f>=.513?3:f>=.243?2:1
        Object.assign(g,{hero:6,recover:0,channel:'破坏房门',x:b.x,z:b.z+1.28})
      }
      if(name==='bag'){
        Object.assign(g,{pack:p.id,action:'装入麻袋'})
        Object.assign(p,{yaw:Math.PI,life:'down',hp:0,wrap:f})
      }
      if(name==='gift')Object.assign(g,{hero:5,channel:'放置礼盒',focusX:0,focusZ:9.12,target:0})
      if(name==='smash')Object.assign(g,{hero:6,channel:'破坏设备',x:tree.x,z:tree.z+tree.d/2+.69})
      if(name==='work'){self=p;Object.assign(p,{x:tree.x,z:tree.z+tree.d/2+.7,working:true,action:'装饰圣诞树'})}
      if(name==='sled'){self=p;p.life='aboard';s.launched=true}
      for(let j=0;j<5;j++)world.draw(s,self,g.hero,0,.18,t+j/60,.05)
    }
    window.cabinet(false)
  })
  await page.waitForTimeout(600)
  await page.evaluate(()=>window.cabinet(false))
  const empty=await page.screenshot({path:'dist/locker-front.png'})
  await page.evaluate(()=>window.cabinet(true))
  assert.ok(empty.equals(await page.screenshot()),'Hiding must not change any exterior pixels')
  console.log('Closed locker is pixel-identical with and without a survivor')
  for(const [name,times] of Object.entries({door:[.24,.39,.57,.67,.87],bag:[.2,.39,.6,.76,.93],gift:[.4,.66],smash:[.8,.91],work:[.36,.43],sled:[1],stab:[.33,.68,3.33,3.58],lash:[.33,.55,.71,3.28,3.5],wipe:[1.62,2.31,3.21,3.42,3.73],breach:[.1,.35,.61,.93]})){
    for(const f of times){
      await page.evaluate(([n,v])=>window.show(n,v),[name,f])
      await page.screenshot({path:'dist/'+name+f+'.png'})
    }
  }
  assert.deepEqual(errors,[])
  console.log('Action samples rendered')
}finally{await browser.close();await vite.close()}
