// Current factory regression checks. Run with node --experimental-strip-types.
import {Hunt} from '../src/hunt.ts'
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
  assert.ok(h.wait>=10&&h.wait<=45)
}
console.log('three countdown speeds, reveal only on freeze, interval reset OK')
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
