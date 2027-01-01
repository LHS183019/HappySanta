import {createServer} from 'vite'
import assert from 'node:assert/strict'
const vite=await createServer({server:{middlewareMode:true,hmr:false},logLevel:'error'})
try{
  const {initial,member,tick,idle,step,calibration}=await vite.ssrLoadModule('/src/lan-rules.ts')
  const {lockers,lockerFront,presses,cutters,tree,lever,free,solids,sled,inVent,ventZ,cableZ,supplies}=await vite.ssrLoadModule('/src/lan-map.ts')
  const {clear,inSight}=await vite.ssrLoadModule('/src/lan-map.ts')
  const {blocked,lowCover}=await vite.ssrLoadModule('/src/hunt.ts')
  const {distance}=await vite.ssrLoadModule('/src/factory.ts')
  const {onPlant}=await vite.ssrLoadModule('/src/plant.ts')
  for(let i=0;i<12000;i++){
    const x=-21+(i*1771%12203)/100,z=-30+(i*3541%5999)/100
    const r=[.12,.31,.58,1.1][i%4],launched=i%3===0,crouch=i%5===0
    const ref=(onPlant(x,z)||x>=-4&&x<=1&&z>=-23&&z<=-17||x>=12&&x<=29&&Math.abs(z-ventZ)<=1-r)&&
      (crouch||!inVent({x,z}))&&!(x>44-r&&x<70+r&&Math.abs(z-cableZ)<1.2)&&
      !solids.some(s=>(launched||s.kind!=='sled')&&distance(x,z,s)<r)
    assert.equal(free(x,z,crouch,launched,r),ref)
    const a={x,z,yaw:i*.25},b={x:x+Math.sin(i)*23,z:z+Math.cos(3*i)*14,crouch}
    assert.equal(clear(a,b),!solids.some(v=>v.kind!=='sled'&&blocked(a,b,v,0)))
    const forward=(b.x-x)*Math.sin(a.yaw)-(b.z-z)*Math.cos(a.yaw)>.45*Math.hypot(b.x-x,b.z-z)
    assert.equal(inSight(a,b,launched),forward&&!solids.some(v=>(launched||v.kind!=='sled')&&(crouch||!lowCover(v))&&blocked(a,b,v,0)))
  }
  for(const {x,z} of supplies.flat())assert.ok(free(x,z,false,true,.37))
  console.log('Collision grid matches full scan at 12000 samples, supplies accessible')
  const {baseline,delta,merge}=await vite.ssrLoadModule('/src/lan-delta.ts')
  const s=initial(),g=member(1,'Jane',true),p=member(2,'牛来',false),q=member(3,'奶蛙',false)
  s.phase='play';s.players=[g,p,q];s.print=[0,0];s.cut=[0,0]
  const a=idle(),b=idle(),c=idle()
  const inputs=new Map([[1,a],[2,b],[3,c]])
  const run=n=>{for(let i=0;i<n;i++)tick(s,inputs)}
  for(const [i,box] of lockers.entries()){
    const side=lockerFront[i]
    for(const d of [1.05,1.45,2.06])assert.ok(free(box.x,box.z+d*side,false,true),'front '+i+' '+d)
    Object.assign(p,{x:box.x,z:box.z-side*1.1})
    b.tap=true;run(1);assert.equal(p.locker,-1)
    Object.assign(p,{x:box.x,z:box.z+side*1.1})
    b.tap=true;run(1);assert.equal(p.locker,i)
    p.locker=-1
  }
  console.log(lockers.length,'one-sided cabinet fronts and backs verified')
  const l=lockers[0],side=lockerFront[0]
  a.yaw=side>0?0:Math.PI
  Object.assign(p,{x:l.x,z:l.z+side*1})
  Object.assign(g,{x:l.x,z:l.z+side*1.5})
  b.tap=true;a.tap=true;run(1);assert.equal(p.locker,0);assert.equal(g.search,0)
  b.tap=true;run(75);assert.equal(g.found,true);assert.equal(p.locker,0);run(2)
  assert.equal(p.locker,-1);assert.equal(p.hp,1)
  run(40);assert.equal(g.search,-1)
  Object.assign(p,{x:l.x,z:l.z+side*1})
  b.tap=true;run(1);b.tap=true;run(1);assert.equal(p.locker,0);run(60)
  Object.assign(g,{x:l.x,z:l.z+side*1.5})
  b.tap=a.tap=true;run(1);assert.equal(p.locker,-1);run(64);assert.equal(g.found,false);run(51);assert.equal(p.hp,1)
  Object.assign(p,{has:19,med:1,drinks:1,tool:7})
  a.swing=true;run(18);assert.equal(p.life,'free');run(1);assert.equal(p.life,'down')
  assert.deepEqual(s.loot.map(a=>a.kind),[0,1,4,5,6,7])
  assert.equal(p.med+p.tool+p.has+p.drinks,0)
  run(160)
  a.tap=true;run(1);a.f=1;a.swing=true;run(198);assert.equal(p.life,'down');run(1)
  assert.equal(p.life,'bag');assert.equal(p.ttl,60)
  a.f=0;Object.assign(q,{x:p.x+.4,z:p.z});c.use=true;run(90);assert.equal(p.ttl,60)
  c.use=false;run(2);assert.ok(p.ttl<60)
  c.use=true;run(119);assert.equal(p.life,'bag');run(1)
  assert.equal(p.life,'free');assert.equal(p.hp,1)
  console.log('Simultaneous cabinet taps, exit CD, forced search, drops, pack and rescue OK')
  Object.assign(p,{x:tree.x,z:tree.z+tree.d/2+.6,tool:20})
  s.installed=3;c.use=false;b.tap=true
  run(1/step)
  assert.equal(s.tree,1.25);assert.ok(Math.abs(p.workYaw)<1e-6);assert.ok(Math.abs(p.tool-19)<1e-7)
  b.f=1;run(1);b.f=0;run(39);assert.ok(Math.abs(p.tool-19)<1e-7)
  b.tap=true;run(120);assert.ok(p.qte>0)
  calibration(p,b,p.challenge-1,false,.2)
  calibration(p,b,p.challenge,true,.2)
  calibration(p,b,p.challenge,false,Infinity)
  assert.equal(b.check,false)
  const oldTree=s.tree
  for(const start of [p.zone,p.second]){
    const target=p.perfect>=start&&p.perfect<start+.15?p.perfect+.01:start+.06
    while(p.qte&&1-p.qte/2<target)run(1)
    const stamp=2-p.qte
    run(4)
    calibration(p,b,p.challenge,p.passed,stamp)
    calibration(p,b,p.challenge,p.passed,0)
    assert.equal(b.checkAt,stamp)
    run(1);assert.equal(p.stall,0)
  }
  assert.equal(p.feedback,2);assert.equal(p.result,3)
  assert.ok(s.tree>=oldTree+3&&p.bonus&&!p.qte)
  p.untilCheck=step;run(1);const amount=s.tree;b.check=true;run(1);assert.ok(p.stall>0);assert.equal(p.result,-1)
  assert.equal(s.tree,Math.max(0,amount-3))
  const work=s.tree;run(12);assert.equal(s.tree,work)
  for(let i=0;i<1600;i++){if(p.qte&&1-p.qte/2>(p.passed?p.second:p.zone)+.055)b.check=true;run(1)}
  assert.equal(p.tool,0);assert.equal(s.tree,40)
  console.log('repair speed and depletion, QTE success and miss, retained progress OK')
  assert.ok(free(39,-23.3,false,false))
  assert.ok(free(39,-24,false,false))
  assert.ok(cutters[0].z< -17&&cutters[0].x>78)
  assert.ok(free(cutters[0].x,cutters[0].z+1.2,false,false))
  for(const [box,job] of [[tree,'tree'],[lever,'wire'],[presses[0],'print'],[cutters[0],'cut']]){
    Object.assign(s,{tree:0,wire:0,print:[job==='cut'?10:0,0],cut:[0,0],installed:31})
    Object.assign(p,{x:box.x,z:box.z+box.d/2+.58,untilCheck:4,stall:0,qte:0,action:'',job:-1})
    const amount=()=>Array.isArray(s[job])?s[job][0]:s[job]
    b.tap=true;run(162)
    assert.ok(p.working&&p.qte>0&&p.progress>0,job)
    const old=amount();b.check=true;run(1)
    assert.ok(Math.abs(amount()-(old-3))<1e-8)
    b.f=1;run(1);b.f=0;assert.equal(p.working,false);assert.ok(Math.abs(amount()-(old-3))<1e-8)
  }
  console.log('Door clearance, cutter access, all four progress / cancel / penalty paths OK')
  const first=structuredClone(s)
  p.x+=2;s.loot.push({x:1,z:2,kind:3,taken:false});s.time++
  const patch=JSON.parse(JSON.stringify(delta(first,s)))
  assert.deepEqual(merge(first,patch),s)
  assert.deepEqual(delta(undefined,s),s)
  s.phase='end';assert.deepEqual(delta(first,s),s)
  const base=baseline(s)
  let mirror=structuredClone(s)
  for(let i=0;i<1000;i++){
    s.time+=.025;p.x+=.00079;s.doors[0]=i%5
    if(i%7===0)s.loot[0]={...s.loot[0],taken:!s.loot[0].taken}
    if(i===80)s.loot.pop()
    const diff=delta(base,s,true)
    mirror=merge(mirror,JSON.parse(JSON.stringify(diff)))
    assert.deepEqual(base,s)
    assert.deepEqual(mirror.doors,s.doors);assert.deepEqual(mirror.loot,s.loot)
    assert.ok(Math.abs(mirror.players.find(v=>v.id===p.id).x-p.x)<=.000501)
    if(i===50)mirror=structuredClone(s)
  }
  s.players.reverse();assert.equal(delta(base,s,true),s)
  console.log('ordered updates, resync and phase keyframes OK')
}finally{await vite.close()}
