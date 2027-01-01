// Current factory regression checks. Run with node --experimental-strip-types.
import {Hunt,Floor} from '../src/hunt.ts'
import {boxes} from '../src/factory.ts'
import {parcelsAt} from '../src/setting.ts'
import assert from 'node:assert/strict'
const dt=1/60
const player={x:0,z:0,hidden:false,moving:true,running:false}
for(const tempo of [.7,1,1.55]){
  const h=new Hunt(boxes),p={...player,x:h.girls[1].x,z:h.girls[1].z}
  h.tempo=tempo;h.count=4
  while(h.count>1.6){
    h.inspect(dt,p,0)
    assert.equal(h.reaching,h.freeze)
  }
  assert.equal(h.reaching,true)
  p.moving=false
  while(h.count>0)h.steam(dt,p,0,()=>false)
  assert.equal(h.reaching,false)
  assert.equal(h.freeze,false)
  assert.ok(h.wait>=10&&h.wait<=30)
}
console.log('three countdown speeds, reveal only on freeze, interval reset OK')
for(const fps of [30,60,120]){
  const h=new Hunt(boxes),p={...player,x:h.girls[1].x,z:h.girls[1].z}
  const rand=Math.random,events=[]
  h.demo=false;h.wait=0
  try{
    const picks=[.9,.2]
    Math.random=()=>picks.shift()??.5
    for(let frame=0;frame<fps*1.3;frame++){
      const result=h.steam(1/fps,p,.13,()=>false)
      const beat=result?5:h.freeze?4:h.beats
      if(beat!==events.length)events.push(frame/fps)
      if(result)break
    }
  }finally{Math.random=rand}
  assert.equal(h.countVoice,3)
  assert.equal(events.length,5)
  for(const [i,t] of [0,.45,.74,.932,1.182].entries())assert.ok(Math.abs(events[i]-t)<1/fps+.0001,events.join(','))
}
console.log('Ultra countdown, continuous last phrase, freeze marker and grace period OK')
for(const bell of [true,false]){
  const h=new Hunt(boxes),p={...player,...parcelsAt[0]}
  h.occupied=parcelsAt.slice(0,6);h.shuffle=30;h.chimneyWait=0;h.humDuration=7.33
  const rng=Math.random
  try{Math.random=()=>bell?.2:.8;h.gifts(dt,p)}finally{Math.random=rng}
  assert.equal(h.giftBell,bell)
  assert.equal(h.giftWait,bell?2:7.33)
  while(h.giftWait>dt){
    assert.equal(h.gifts(dt,p),'')
    assert.equal(h.giftTime,0)
  }
  h.gifts(dt,p)
  assert.ok(h.giftTime>=.55)
  for(let frame=0;frame<24;frame++)h.gifts(dt,{...p,hidden:true})
  assert.equal(h.girls[2].action,'block')
}
const h=new Hunt(boxes)
h.occupied=parcelsAt.slice(0,6)
h.shuffle=30;h.chimneyWait=0
const near={...player,...parcelsAt[0]}
h.gifts(dt,{...near,hidden:true})
assert.equal(h.girls[2].visible,false)
h.gifts(dt,near)
assert.equal(h.girls[2].visible,true)
assert.equal(h.occupied.includes(parcelsAt[0]),false)
assert.equal(new Set(h.occupied).size,6)
assert.ok(h.occupied.every(a=>parcelsAt.includes(a)))
for(let i=0;i<400;i++)assert.equal(h.gifts(dt,{...near,hidden:true}),'')
console.log('replacement without duplicates, hidden during gift attack OK')

const table={x:0,z:0,w:2,d:1,kind:'desk'}
const floor=new Floor()
floor.rebuild([table],0)
assert.equal(floor.clearSight({x:0,z:2},{x:0,z:-2,crouching:false}),true)
assert.equal(floor.clearSight({x:0,z:2},{x:0,z:-2,crouching:true}),false)
assert.equal(floor.clear({x:0,z:2},{x:0,z:-2}),false)
const testDoor={x:0,z:0,w:2,d:.2,kind:'door'}
const patrol=new Hunt([...boxes,testDoor])
const wait={...player,x:0,z:-3,hidden:true}
patrol.update(dt,wait,1,0)
assert.deepEqual(patrol.route,patrol.patrol.slice(0,2).flat())
patrol.update(dt,wait,2,0)
assert.deepEqual(patrol.route,patrol.patrol.slice(1,3).flat())
let opened=0
patrol.openDoor=b=>{b.kind='opened';opened++;return true}
for(const girl of patrol.girls){
  testDoor.kind='door'
  Object.assign(girl,{x:0,z:1})
  assert.ok(patrol.atDoor(girl,wait))
  for(let i=0;i<15;i++)patrol.update(dt,wait,2,0)
  assert.equal(testDoor.kind,'door')
  for(let i=0;i<5;i++)patrol.update(dt,wait,2,0)
  assert.equal(testDoor.kind,'opened')
  assert.ok(girl.latch)
  for(let i=0;i<35;i++)patrol.update(dt,wait,2,0)
  assert.ok(!girl.latch)
}
assert.equal(opened,3)
console.log('Standing and crouched sight, patrol zones and door stop/open/resume OK')

{
  const h=new Hunt(boxes),g=h.girls[1],p={...player,x:0,z:6}
  h.round=121
  Object.assign(g,{x:0,z:8})
  h.floor.next=()=>p
  h.floor.clear=()=>true
  h.canSee=()=>true
  h.atDoor=()=>false
  h.steam(dt,p,0,()=>false)
  assert.ok(Math.abs(g.z-(8-1.75*.75*dt))<1e-8)
  const z=g.z
  h.steam(dt,p,0,()=>true);assert.equal(g.z,z)
  p.hidden=true;p.z=z
  assert.equal(h.steam(dt,p,0,()=>false),'')
  h.update(dt,p,1,0)
  h.stage=h.entered=1
  h.count=3;h.round=3;h.freeze=false;h.reaching=false
  h.update(dt,p,1,1)
  assert.ok(h.count>2.9)
  for(let i=0;i<100;i++)assert.equal(h.update(dt,p,1,1),'')
  assert.ok(h.freeze&&h.reaching)
  for(let i=0;i<95;i++)assert.equal(h.update(dt,p,1,1),'')
  assert.equal(h.count,0);assert.equal(h.freeze,false);assert.equal(h.reaching,false)
  p.hidden=false;p.moving=false;h.canSee=()=>false;h.wait=0;h.round=10
  Object.assign(g,{x:p.x+3,z:p.z})
  h.steam(dt,p,0,()=>false)
  assert.ok(h.count>1.6)
  h.count=1.61;h.steam(.03,p,0,()=>false)
  assert.ok(h.freeze&&h.reaching)
  h.count=0;h.freeze=h.reaching=false
  p.hidden=true;h.canSee=()=>true
  const jane=h.girls[0]
  jane.action='warn';h.saw=true;h.hidden=false
  for(let i=0;i<89;i++)assert.equal(h.pursue(dt,p,false),'')
  assert.match(h.pursue(dt+.001,p,false),/进柜/)
  console.log('Qing follows at 75%, hiding preserves countdown and inspection, Jane witnessed entry timeout OK')
}

{
  const bans=new Set()
  const h=new Hunt(boxes,bans),p={...player,x:40,z:1}
  h.update(dt,p,1,3)
  const [jane,qing,zhou]=h.girls
  jane.action='chase';h.caughtHiding=1;h.saw=true
  qing.opening=.27;qing.latch=testDoor
  h.reaching=h.freeze=true;h.count=1;h.reach=1
  h.setDisabled(0,true)
  assert.equal(jane.visible,false);assert.equal(h.caughtHiding,0)
  assert.equal(h.freeze,true)
  h.setDisabled(1,true)
  assert.ok(!h.freeze&&!h.beats&&!h.reach&&!qing.latch&&!qing.visible)
  h.setDisabled(0,false)
  h.update(dt,p,1,3)
  assert.equal(jane.visible,true);assert.equal(qing.visible,false)
  h.setDisabled(1,false)
  h.update(dt,p,1,3);assert.equal(qing.visible,true)
  h.update(dt,near,2,31)
  zhou.visible=true;zhou.action='block';h.giftTime=2;h.smoke=3
  h.setDisabled(2,true)
  assert.equal(h.giftTime,-1);assert.equal(zhou.visible,false)
  for(let i=0;i<3;i++)h.setDisabled(i,true)
  for(let stage=0;stage<3;stage++){
    const again=new Hunt(boxes,bans)
    again.openDoor=()=>assert.fail('disabled sister opened a door')
    for(let j=0;j<100;j++){
      assert.equal(again.update(.05,stage===2?near:p,stage,[1,3,31][stage]),'')
      assert.ok(again.girls.every(g=>!g.visible&&g.action==='idle'))
    }
  }
  for(let mask=0;mask<8;mask++){
    const game=new Hunt(boxes),calls=[]
    for(let i=0;i<3;i++)game.setDisabled(i,!!(mask&(1<<i)))
    game.pursue=()=>{calls.push(0);return ''}
    game.steam=()=>{calls.push(1);return ''}
    game.gifts=()=>{calls.push(2);return ''}
    game.update(dt,p,1,3)
    game.update(dt,{...p,x:82},2,31)
    for(let i=0;i<3;i++)assert.equal(calls.includes(i),!(mask&(1<<i)))
  }
  console.log('All 8 sister combinations, independent interruption, resume and stage reload OK')
}
