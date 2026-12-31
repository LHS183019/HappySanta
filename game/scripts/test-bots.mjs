import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false},logLevel:'error'})
const random=Math.random
try{
  const {initial,member,tick,idle,prepare,cutDone}=await vite.ssrLoadModule('/src/lan-rules.ts')
  const {hall,rooms,free,clear,thresholds,cutters,ticketSites,docks,gap,inSight}=await vite.ssrLoadModule('/src/lan-map.ts')
  const {fetchTarget}=await vite.ssrLoadModule('/src/lan-bots.ts')
  let seed=57
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32)
  function setup(){
    const s=initial(),inputs=new Map()
    const ghost={...member(1,'ghost',true),hero:3,...rooms.at(-1)}
    const p={...member(2,'bot',false),bot:true,hero:0,...hall[1]}
    const ally={...member(3,'ally',false),hero:1,...hall[5]}
    Object.assign(s,{players:[ghost,p,ally],phase:'play',print:[0,0],cut:[0,0],doors:thresholds.map(()=>0)})
    function run(n){for(let i=0;i<n;i++)tick(s,inputs)}
    return {s,p,ally,run,inputs}
  }
  const zone=a=>ticketSites.findIndex(row=>row.some(b=>b.x===a.x&&b.z===a.z))
  for(let n=0;n<120;n++){
    const {s,p,inputs,run}=setup()
    p.bot=false
    prepare(s)
    const tickets=s.loot.filter(a=>a.kind===2||a.kind===3)
    assert.equal(tickets.length,4)
    assert.equal(new Set(tickets.map(zone)).size,3)
    assert.ok(zone(s.loot.find(a=>a.kind===4))>0)
    assert.equal(new Set(s.loot.map(a=>[a.x,a.z].join())).size,s.loot.length)
    s.phase='play'
    for(const kind of [2,3]){
      const copies=tickets.filter(a=>a.kind===kind)
      assert.equal(new Set(copies.map(zone)).size,2)
      for(const a of copies)assert.ok(zone(a)>=0&&free(a.x,a.z,false,true))
      const {x,z}=copies[n%2]
      Object.assign(p,{x,z})
      inputs.set(p.id,{...idle(),tap:true});run(1)
      assert.ok(s.installed&(1<<kind))
      assert.ok(s.loot.filter(a=>a.kind===kind).every(a=>a.taken))
      assert.ok(copies.every(a=>!a.taken),'previous snapshot changed')
    }
  }
  console.log('120 layouts: 2 + 2 shared tickets, unique sites, all zones, either copy works')
  for(const behind of [true,false]){
    const {s,p,run}=setup()
    const item={x:p.x,z:p.z-2,kind:2,taken:false}
    assert.ok(clear(p,item)&&free(item.x,item.z,false,false))
    s.loot=[{...item,z:p.z-.4,kind:5},item]
    p.yaw=behind?Math.PI:0
    run(1)
    assert.equal(fetchTarget(p)===item,!behind)
    if(!behind){run(45);assert.equal(s.installed,4);assert.equal(p.med,0);assert.ok(!s.loot[0].taken)}
  }
  {
    const {s,p,run}=setup(),door=thresholds[0]
    s.doors[0]=1
    Object.assign(p,{x:door.x,z:door.z+1})
    s.loot=[{x:door.x,z:door.z-1,kind:1,taken:false}]
    run(1);assert.notEqual(fetchTarget(p),s.loot[0])
    run(160);assert.equal(s.doors[0],1)
  }
  {
    const {s,p,run}=setup()
    Object.assign(p,docks[0])
    s.loot=[{...docks[0],kind:1,taken:false}]
    run(1);assert.equal(p.has,2);assert.equal(p.ride,0)
    run(1450);assert.ok(s.installed&2);assert.equal(s.cableCD,0)
  }
  {
    const {p,ally,run}=setup()
    Object.assign(ally,{x:p.x,z:p.z-1.3,hp:1});p.med=1
    run(130);assert.equal(ally.hp,2);assert.equal(p.med,0)
    Object.assign(ally,{...hall[3],life:'bag',ttl:30,bagged:true})
    run(850);assert.equal(ally.life,'free');assert.equal(ally.hp,1)
  }
  for(const behind of [true,false]){
    const {s,p,run}=setup(),b=cutters[0]
    Object.assign(p,{x:b.x,z:b.z+b.d/2+.58,yaw:behind?Math.PI:0,untilCheck:100})
    s.print[0]=10
    run(1)
    if(behind){assert.equal(s.cut[0],0);assert.notEqual(fetchTarget(p),b);continue}
    run(399);assert.equal(s.cut[0],10);assert.equal(cutDone(s),0)
    run(319);assert.equal(cutDone(s),0)
    run(1);assert.equal(s.cut[0],18);assert.equal(cutDone(s),1)
  }
  console.log('Visibility, supplies, closed door, delivery, no lift, heal, rescue and 720-tick cutting OK')
  for(const hidden of ['behind','invisible','door','visible']){
    const {s,p,run}=setup(),g=s.players[0]
    Object.assign(g,{x:p.x,z:p.z-4})
    if(hidden==='behind')p.yaw=Math.PI
    if(hidden==='invisible')Object.assign(g,{hero:7,still:10})
    if(hidden==='door'){
      const door=thresholds[0]
      Object.assign(p,{x:door.x,z:door.z+1})
      Object.assign(g,{x:door.x,z:door.z-1})
      s.doors[0]=1
    }
    run(1)
    assert.equal(p.run,hidden==='visible',hidden)
    if(hidden!=='visible')continue
    run(39)
    assert.ok(gap(p,g)>6&&p.run,'gain distance after spotting the hunter')
    Object.assign(g,rooms.at(-1))
    run(35);assert.ok(p.run,'keep running after the hunter leaves')
    run(90);assert.ok(!p.run,'resume exploration')
  }
  for(const mode of ['heal','rescue','work']){
    const {s,p,ally,run}=setup(),g=s.players[0]
    if(mode==='work'){
      const b=cutters[0]
      Object.assign(p,{x:b.x,z:b.z+b.d/2+1.05,untilCheck:100})
      s.print[0]=10
    }else{
      Object.assign(ally,{x:p.x,z:p.z-1.3,hp:1})
      if(mode==='heal')p.med=1
      else Object.assign(ally,{life:'bag',ttl:30,bagged:true})
    }
    run(18)
    assert.ok(mode==='work'?p.working:mode==='heal'?p.heal:p.action.includes('营救'))
    Object.assign(g,mode==='work'?{x:84.5,z:-19.7}:{x:p.x,z:p.z-4})
    assert.ok(inSight(p,g,false))
    run(6)
    assert.ok(p.run&&!p.working&&!p.heal&&!p.autoUse&&!p.action.includes('营救'),mode)
    const saved=s.cut[0]
    run(20)
    assert.equal(s.cut[0],saved)
    if(mode==='heal')assert.equal(p.med,1)
    if(mode==='rescue')assert.equal(ally.life,'bag')
  }
  {
    const {s,p,run,inputs}=setup(),g=s.players[0],chase=idle()
    Object.assign(g,{x:p.x,z:p.z-5})
    inputs.set(g.id,chase)
    chase.f=1
    let running=0
    for(let i=0;i<4*40;i++){
      chase.yaw=Math.atan2(p.x-g.x,g.z-p.z)
      run(1)
      if(p.run&&p.moving)running++
      if(i===39)assert.ok(gap(p,g)>4,'run away before turning sideways')
    }
    assert.ok(running>120,'do not stop when the hunter follows')
  }
  console.log('Pursuit, sight, cover, invisibility, disengagement, work/heal/rescue interrupts OK')
  for(const hero of [3,4,5,6,7,8]){
    const {s,p,run}=setup(),g=s.players[0]
    p.bot=false
    Object.assign(g,{x:p.x,z:p.z-4,yaw:Math.PI,bot:true,hero})
    let firstHit=0
    for(let n=1;n<=900&&p.life!=='bag';n++){
      run(1)
      if(!firstHit&&p.hp<2){firstHit=n;assert.equal(p.hp,hero===4?1.5:1)}
    }
    assert.ok(firstHit>0&&firstHit<120)
    assert.equal(p.life,'bag','hunter '+hero+' did not bag target')
    Object.assign(p,{life:'down',hp:0,ttl:0,bagged:true})
    run(200);assert.equal(p.life,'dead');assert.ok(!p.deadBag)
  }
  console.log('Six hunters pursue, hit, pack and execute OK')
  seed=57
  for(let n=0;n<4;n++){
    const s=initial(),inputs=new Map()
    s.players=[{...member(1,'ghost',true),hero:3}]
    for(let i=0;i<4;i++)s.players.push({...member(i+2,'bot'+i,false),bot:true,hero:i%3})
    prepare(s);s.phase='play'
    for(let i=0;i<40*600&&s.phase==='play';i++){
      tick(s,inputs)
      for(const p of s.players)assert.ok(!p.ride&&!p.drinks&&!p.tool)
    }
    assert.ok(s.win)
    console.log('Four survivors boarded with a stationary hunter in',Math.round(s.time),'seconds')
  }
}finally{Math.random=random;await vite.close()}
