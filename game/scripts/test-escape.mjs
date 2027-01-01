import {createServer} from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({server:{middlewareMode:true,hmr:false},logLevel:'error'})
const rand=Math.random
try{
  const {initial,member,prepare,tick,idle,powered}=await server.ssrLoadModule('/src/lan-rules.ts')
  const {thresholds,obstaclePools,pileStart,exits,keySites,clear,free,syncDoors,lockers,hall,lever}=await server.ssrLoadModule('/src/lan-map.ts')
  const {baseline,delta,merge}=await server.ssrLoadModule('/src/lan-delta.ts')
  let seed=44
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
  function setup(two=false){
    const s=initial(),p=member(2,'player',false),g=member(1,'hunter',true),a=idle(),b=idle()
    p.hero=0;g.hero=3
    s.players=[g,p]
    if(two)s.players.push(member(3,'ally',false))
    prepare(s);s.phase='play'
    Object.assign(g,hall[0])
    const inputs=new Map([[1,a],[2,b]])
    const run=n=>{for(let i=0;i<n;i++)tick(s,inputs)}
    return {s,g,p,a,b,run}
  }
  const {interactionSound}=await server.ssrLoadModule('/src/lan-interaction-sound.ts')
  function listen(){
    const events=[]
    const audio=interactionSound({play(id){events.push(id);return {stop(){events.push('stop:'+id)}}}},()=>0)
    return {audio,events}
  }
  {
    const {s,p,b,g,a,run}=setup(true)
    const {audio,events}=listen()
    const record=()=>{
      const prev=baseline(s)
      run(1)
      audio.actor(prev.players[1],p,0,1)
      audio.actor(prev.players[0],g,0,1)
    }
    b.drink=true;record()
    p.boost=5;record()
    assert.deepEqual(events,[])
    p.drinks=1;b.drink=true;record();record()
    assert.deepEqual(events,['sip'])
    g.hero=5;Object.assign(g,hall[1]);Object.assign(p,hall[5]);Object.assign(s.players[2],hall[2])
    for(const id of ['giftPut','giftLift']){
      const n=events.length
      a.skill=true
      for(let t=0;t<39;t++)record()
      assert.equal(events.length,n)
      record();assert.equal(events[n],id)
      for(let t=0;t<38;t++)record()
      assert.equal(events.length,n+1)
    }
    assert.ok(s.gifts.every(g=>!g))
    console.log('Drinking, gift placement and retrieval each trigger once, no cue from a free boost')
  }
  {
    const {s,p,b,g,a,run}=setup(true)
    const {audio,events}=listen()
    const t=thresholds[0]
    s.doors=thresholds.map((_,i)=>i===0?0:-1)
    Object.assign(g,{x:t.x,z:t.z-1})
    Object.assign(p,{x:t.x,z:t.z+1.9})
    const record=()=>{
      const prev=baseline(s)
      run(1);audio.scenery(prev,s,p)
    }
    b.yaw=Math.PI;b.tap=true;record();assert.equal(s.doors[0],0)
    p.z=t.z+.14;b.tap=true;record();assert.equal(s.doors[0],0)
    p.z=t.z+1;b.f=1;b.run=b.tap=true;record()
    assert.ok(p.z>t.z+1&&p.run);assert.equal(s.doors[0],1)
    a.yaw=0;a.tap=true;record();assert.equal(g.channel,'')
    b.tap=true;record();assert.equal(s.doors[0],0)
    assert.deepEqual(events,['latchDoor','swingDoor'])
    console.log('Running away: door toggles behind survivor only, radius and occupancy enforced')
  }
  const sites=new Set(),doors=new Set()
  for(let i=0;i<150;i++){
    const {s,run}=setup(true)
    sites.add(s.exit)
    for(const {main,extra} of obstaclePools){
      const selected=i=>s.doors[i]===0
      assert.equal(main.filter(selected).length,3)
      assert.equal(extra.filter(selected).length,2)
    }
    assert.equal(s.doors.filter(v=>v===0).length,15)
    s.doors.forEach((v,i)=>{if(v===0)doors.add(i)})
    run(1);assert.equal(s.escape,0)
    s.players[2].life='dead'
    const base=baseline(s)
    run(2)
    const remote=merge(base,delta(base,s))
    assert.equal(remote.escape,1)
    const keys=remote.loot.filter(a=>a.kind===8)
    assert.equal(keys.length,2)
    assert.notDeepEqual(keys[0],keys[1])
    assert.ok(keys.every(k=>keySites.some(a=>a.x===k.x&&a.z===k.z)))
  }
  assert.equal(sites.size,6);assert.equal(doors.size,30)
  assert.ok(!lockers.some(b=>b.x===-4&&b.z===3))
  syncDoors([])
  // Flood fill at the walking grid resolution, with the sled present.
  const visited=new Set(),queue=[hall[0]]
  const id=(x,z)=>Math.round(x*2)*256+Math.round(z*2)
  for(let i=0;i<queue.length;i++){
    const {x,z}=queue[i]
    for(const [a,b] of [[x+.5,z],[x-.5,z],[x,z+.5],[x,z-.5]]){
      if(!visited.has(id(a,b))&&free(a,b,false,true,.33)){visited.add(id(a,b));queue.push({x:a,z:b})}
    }
  }
  for(let x=-4.6;x<=1.6;x+=.1){
    assert.ok(free(x,-19.15,false,true,.32),'connecting passage at '+x)
  }
  const fronts=exits.map(h=>({x:h.x+Math.sin(h.yaw),z:h.z+Math.cos(h.yaw)}))
  for(const p of [...fronts,...keySites,...thresholds.slice(pileStart),{x:-1,z:-19}]){
    assert.ok(queue.some(a=>Math.hypot(a.x-p.x,a.z-p.z)<.66&&clear(a,p)),JSON.stringify(p))
  }
  console.log('150 layouts, all 30 obstacle slots, 6 exits and 4 keys reachable')
  for(const conditions of [[true,40,0],[false,40,40],[true,40,40]]){
    const {s,run}=setup()
    s.launched=conditions[0];s.print[0]=conditions[1];s.cut[0]=conditions[2]
    run(1);assert.equal(s.escape,0)
  }
  for(let i=0;i<6;i++){
    const {s,p,b,run}=setup()
    s.exit=i
    run(1)
    const {audio,events}=listen()
    const check=n=>{
      for(let j=0;j<n;j++){
        const prev=baseline(s)
        run(1);audio.scenery(prev,s,p)
      }
    }
    const keys=s.loot.filter(a=>a.kind===8)
    for(const k of keys){
      p.x=k.x;p.z=k.z;b.tap=true;run(1)
      assert.ok(p.has&256,p.hint)
    }
    assert.equal(s.loot.filter(a=>a.kind===8&&a.taken).length,1)
    Object.assign(p,fronts[i])
    b.yaw=exits[i].yaw;b.tap=b.use=true;check(65)
    assert.equal(p.action,'开启备用通道',i+': '+p.hint)
    b.use=false;check(1);assert.equal(p.progress,0)
    assert.deepEqual(events,['hatchKey','stop:hatchKey'])
    b.use=true;check(119);assert.equal(s.escape,1)
    check(3);assert.deepEqual(events,['hatchKey','stop:hatchKey','hatchKey','stop:hatchKey','hatchOpen'])
    assert.equal(s.escape,2);assert.equal(s.phase,'play')
    b.use=false;run(1);b.tap=true;run(1);assert.equal(s.win,true);assert.match(s.reason,/备用通道/)
  }
  console.log('Last survivor quota, single key, interrupted 3s unlock, distinct E to escape OK')
  {
    const {s,p,run,g}=setup(true)
    Object.assign(g,{x:-14,z:20})
    Object.assign(p,{...hall[1],bot:true,yaw:Math.PI})
    s.loot=[];s.print[0]=10
    s.players[2].x=60;s.players[2].z=11
    run(40*85)
    assert.equal(s.cut[0],18,'Travel to unseen ticket cutter')
    console.log('Bot travelled from zone 1 to cut a ticket without seeing the station first')
  }
  for(let i=0;i<6;i++){
    const {s,p,g,run}=setup()
    s.exit=i
    Object.assign(g,{x:-29,z:2})
    run(1)
    const k=s.loot.find(a=>a.kind===8)
    Object.assign(p,{x:k.x,z:k.z,bot:true})
    for(let j=0;j<4800&&s.phase==='play';j++)run(1)
    assert.ok(s.win,'Last bot at exit '+i+' '+[p.x,p.z,p.action,p.hint,p.has,s.escape])
  }
  console.log('Lone bot picked a key, unlocked and escaped via each of six hatches')
  for(let i=pileStart;i<thresholds.length;i++){
    const {s,g,p,a,b,run}=setup(true)
    s.doors=thresholds.map((_,j)=>i===j?0:-1)
    const t=thresholds[i],side=t.w>t.d
    const at=(obj,sign)=>Object.assign(obj,{x:t.x+(side?0:sign),z:t.z+(side?sign:0)})
    at(p,1);at(g,-1);b.yaw=side?0:-Math.PI/2;a.yaw=b.yaw+Math.PI
    const {audio,events}=listen(),prev=baseline(s)
    b.yaw=a.yaw;b.tap=true;b.f=1;b.run=true
    run(1);assert.equal(s.doors[i],1,i+' '+p.hint)
    b.f=0
    audio.scenery(prev,s,p);audio.scenery(s,s,p)
    assert.deepEqual(events,['pileFall'])
    assert.ok(!free(t.x,t.z,false,false))
    b.tap=true;run(1);assert.equal(s.doors[i],1)
    a.tap=true;run(30);assert.equal(s.doors[i],2,i+' '+g.hint)
    run(32);assert.equal(s.doors[i],3);run(58);assert.equal(s.doors[i],4)
    assert.ok(free(t.x,t.z,false,false))
    b.tap=true;run(1);assert.equal(s.doors[i],4)
  }
  for(let i=pileStart;i<thresholds.length;i++){
    for(const mode of ['attack','execute','bag','door','miss']){
      const {s,p,g,b,a,run}=setup(true),t=thresholds[i],ally=s.players[2]
      s.doors=thresholds.map((_,j)=>i===j?0:-1)
      const at=(obj,v)=>Object.assign(obj,{x:t.x+(t.d>t.w?v:0),z:t.z+(t.d>t.w?0:v)})
      at(p,1.15);at(g,mode==='miss'?-.65:0);at(ally,-1.1)
      if(mode==='attack'){g.recover=1.575;a.yaw=t.d>t.w?Math.PI/2:Math.PI}
      if(mode==='execute'||mode==='bag'){
        Object.assign(ally,{hp:0,life:'down',bagged:mode==='execute',execution:mode==='execute'?.999:0,wrap:mode==='bag'?.999:0})
        Object.assign(g,{pack:ally.id,action:mode==='execute'?'处决':'装入麻袋',progress:.999})
      }
      if(mode==='door')Object.assign(g,{channel:'破坏房门',target:1,charge:2.99})
      b.tap=true;run(1)
      assert.equal(s.doors[i],1);assert.equal(g.stuck,mode==='miss'?0:3)
      assert.ok(free(g.x,g.z,false,false),'placement '+i+' '+mode)
      assert.ok(!g.recover&&!g.channel&&g.pack===-1&&!ally.wrap&&!ally.execution&&p.hp===2)
      if(mode==='execute')assert.ok(ally.life==='free'&&ally.hp===1)
      if(mode==='bag')assert.ok(ally.life==='down')
      if(mode==='attack'){run(119);assert.ok(g.stuck);run(1);assert.equal(g.stuck,0)}
    }
  }
  console.log('All pile sites: hit, miss, 3s, displacement, swing, last-tick execution, sack and breach interrupts OK')
  console.log('9 barricades: drop only once, block, 3 strikes, permanent clearance OK')
  {
    const {s,p,b,run}=setup(true)
    s.installed=16;s.loot=[]
    Object.assign(p,{x:lever.x-1.25,z:lever.z,untilCheck:100})
    b.tap=true;run(2400);assert.equal(s.wire,60);assert.ok(!powered(s))
    run(399);assert.ok(!powered(s))
    run(1);assert.equal(s.wire,70);assert.ok(powered(s))
    console.log('70 seconds to connect without bonuses')
  }
}finally{Math.random=rand;await server.close()}
