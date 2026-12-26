// Run with node --experimental-strip-types scripts/test-hunt.mjs from game/.
import test from 'node:test'
import assert from 'node:assert/strict'
import { blocked, Floor, Hunt } from '../src/hunt.ts'
import { boxes, distance, items, open, ready, spawns } from '../src/factory.ts'

const dt = 1 / 60
test('Compass leads around the tree to a reachable side of the star desk', () => {
  const floor = new Floor()
  floor.rebuild(boxes, 0)
  const desk = items.find(i => i.bit === 1).box
  let current = spawns[0]
  for(let n=0;n<12 && distance(current.x,current.z,desk)>.95;n++){
    const next = floor.bearing(current,desk)
    assert.ok(floor.clear(current,next,.33))
    if(n===0)assert.ok(Math.abs(next.x)>1.6)
    current=next
  }
  assert.ok(distance(current.x,current.z,desk)<=.95)
})
test('Compass switches to the clear lane for either chimney closure', () => {
  const floor = new Floor()
  floor.rebuild(boxes, 2)
  const lever = items.find(i => i.bit===32).box
  for(const z of [-10,10]){
    let current = {x:68, z:0}
    for(let n=0;n<16 && distance(current.x,current.z,lever)>.95;n++){
      const next = floor.bearing(current,lever,{x:80,z})
      assert.ok(floor.clear(current,next,.33))
      if(current.x<80 && next.x>=80)assert.ok(next.z*z<0)
      current=next
    }
    assert.ok(distance(current.x,current.z,lever)<=.95)
  }
})
function scene(stage, x, z, obstacles = boxes) {
  const h = new Hunt(obstacles)
  const p = { x, z, moving: false, running: false, hidden: false }
  const [hunter, inspector, chimney] = h.girls
  const mask = [1, 3, 31][stage]
  function step(bits = mask) {
    const cause = h.update(dt, p, stage, bits)
    const threats = [hunter.action === 'warn' || hunter.action === 'chase',
      inspector.action === 'warn' || inspector.action === 'check', chimney.visible]
    assert.ok(threats.filter(Boolean).length <= 1, 'incompatible threats overlapped')
    if (hunter.visible) {
      assert.ok(obstacles.every(b => open(b, stage) || distance(hunter.x, hunter.z, b) > .26),
        'hunter cut through a wall, rack or gate')
    }
    return cause
  }
  function wait(seconds, bits = mask) {
    for (let i = 0; i < Math.round(seconds / dt); i++) assert.equal(step(bits), '')
  }
  function until(done, seconds = 10) {
    for (let i = 0; i < Math.round(seconds / dt); i++) {
      if (done()) return i * dt
      assert.equal(step(), '')
    }
    assert.fail('Timed out waiting for ' + done + ', warning: ' + h.warning)
  }
  function fatal(pattern, seconds) {
    for (let i = 0; i < Math.round(seconds / dt); i++) {
      const cause = step()
      if (cause) { assert.match(cause, pattern); return }
    }
    assert.fail('Missing expected death: ' + pattern)
  }
  return { h, p, hunter, inspector, chimney, step, wait, until, fatal }
}

test('The star unlocks pursuit. Warning precedes contact and crates block shortcuts', () => {
  const s = scene(0, -1.5, -11.7)
  s.wait(36, 0)
  assert.equal(s.hunter.visible, false)
  assert.ok(s.until(() => s.hunter.action === 'warn') > 7)
  assert.match(s.h.warning, /双铃/)
  const warning = s.until(() => s.hunter.action === 'chase')
  assert.ok(Math.abs(warning - 1.2) < .04)
  s.fatal(/追上/, 3)
})

test('Breaking sight at the packing crates buys time to cross the hall', () => {
  const s = scene(0, -1.5, -11.7)
  s.until(() => s.hunter.action === 'warn')
  s.p.moving = s.p.running = true
  for (let i=0; i<240; i++) {
    if (i<124) s.p.x += 4.6*dt
    else if(i<218) s.p.z += 4.6*dt
    else s.p.x -= 4.6*dt
    assert.ok(boxes.every(b=>distance(s.p.x,s.p.z,b)>=.34))
    assert.equal(s.step(), '')
  }
  assert.ok(boxes.some(b=>b.kind==='locker' && distance(s.p.x,s.p.z,b)<1.56 &&
    !boxes.some(obstacle=>obstacle!==b && blocked(s.p,b,obstacle,0))))
  s.p.hidden = true
  s.p.moving = s.p.running = false
  s.until(() => s.hunter.action === 'idle')
  s.wait(10)
  assert.equal(s.hunter.action, 'walk')
  assert.equal(s.h.warning, '')
})

test('Unseen locker entry is safe indefinitely. Witnessed entry allows a timed exit', () => {
  const safe = scene(0, -2.5, -13)
  safe.p.hidden = true
  safe.wait(30)
  for (const leave of [true, false]) {
    const s = scene(0, -2.5, -13)
    s.until(() => s.hunter.action === 'warn')
    s.p.hidden = true
    s.wait(1.35)
    assert.match(s.h.warning, /进柜/)
    if (leave) {
      s.p.hidden = false
      s.wait(.35)
      assert.doesNotMatch(s.h.warning, /进柜/)
    } else {
      s.fatal(/进柜/, .3)
    }
  }
})

test('Checkpoint patrols restart one room back, safely separated for eight seconds', () => {
  for (const stage of [1, 2]) {
    const s = scene(stage, spawns[stage].x, 0)
    s.wait(7.9)
    assert.equal(s.h.warning, '')
    const d = Math.hypot(s.hunter.x - s.p.x, s.hunter.z - s.p.z)
    assert.ok(d > 15 && d < 20)
    assert.equal(s.hunter.action, 'idle')
  }
})

test('B demo warns only. Three beats precede inspection and a seven-second recovery', () => {
  const s = scene(1, 41, 0)
  s.until(() => s.inspector.action === 'warn')
  for (const [n,text] of ['三','二','一'].entries()) {
    assert.equal(s.h.beats,n+1)
    assert.match(s.h.warning,new RegExp(text))
    s.wait(.8)
  }
  assert.ok(s.h.freeze)
  s.p.moving = true
  for (let i = 0; i < 40; i++) { s.p.x += .035; assert.equal(s.step(), '') }
  assert.match(s.h.warning, /警告/)
  s.p.moving = false
  s.until(() => !s.h.freeze)
  assert.match(s.h.warning, /通过/)
  s.wait(6.9)
  assert.equal(s.h.warning,'')
  assert.equal(s.h.beats,0)
})

test('Live inspection ignores initial braking and motion without intent, then punishes walking', () => {
  const s = scene(2, 41, 0)
  s.until(() => s.h.freeze)
  s.p.moving = true
  for (let i = 0; i < 10; i++) { s.p.z += .025; assert.equal(s.step(), '') }
  s.p.moving = false
  for (let i = 0; i < 20; i++) { s.p.z -= .025; assert.equal(s.step(), '') }
  s.p.moving = true
  s.p.z += .08
  assert.equal(s.step(), '')
  s.p.z += .08
  assert.match(s.step(), /第三拍/)
})

test('Chimney warns for two seconds, blocks contact, and cancels an unsafe landing', () => {
  for (const crossEarly of [true, false]) {
    const s = scene(2, 70, -10)
    s.until(() => s.chimney.action === 'ash')
    assert.equal(s.chimney.visible, true)
    if (crossEarly) s.p.x = 75
    s.wait(1.9)
    assert.equal(s.chimney.action, 'ash')
    s.wait(.2)
    if (crossEarly) {
      assert.equal(s.chimney.visible, false)
    } else {
      assert.equal(s.chimney.action, 'block')
      s.p.x = 77
      assert.match(s.step(), /灰圈/)
    }
  }
})

test('No closure if the other lane is sealed or the station has no locker', () => {
  const barrier = { kind: 'wall', x: 80, z: 10, w: 1, d: 14 }
  for (const layout of [[...boxes, barrier], boxes.filter(b => b.kind !== 'locker' || b.x < 60)]) {
    const s = scene(2, 70, -10, layout)
    s.wait(.5)
    assert.equal(s.chimney.visible, false)
  }
})

test('Navigation reaches required stations, respects gates and survives either C closure', () => {
  // White-box query of the exact flood grid used by the game.
  for (const stage of [0, 1, 2]) {
    const start = spawns[stage]
    const s = scene(stage, start.x, start.z)
    s.step()
    const floor = s.h.floor
    floor.flood(start)
    for (const item of items.filter(i => i.bit)) {
      // Interaction is measured from the box edge, not from its center.
      const reachable = floor.canReach(item.box) ||
        [1, -1].some(sign => floor.canReach({ x: item.box.x + sign * item.box.w / 2, z: item.box.z }))
      assert.equal(reachable, item.zone <= stage, item.label)
    }
    if (stage !== 2) continue
    for (const z of [-10, 10]) {
      floor.flood(start, { x: 80, z })
      assert.ok(floor.canReach({ x: 96, z: 0 }))
      assert.ok(boxes.some(b => b.kind === 'locker' && b.x > 60 && floor.canReach(b)))
      floor.flood({ x: 94, z: 0 }, { x: 80, z })
      assert.ok(floor.canReach({ x: 66, z: 0 }))
    }
  }
})

test('Both warehouse pickup orders have a clear compass route through shelf gaps', () => {
  const floor = new Floor()
  floor.rebuild(boxes,1)
  for (const order of [[4,8,16],[8,4,16]]) {
    let p = spawns[1]
    for (const bit of order) {
      const target = items.find(i=>i.bit === bit).box
      for (let n=0; n<15 && distance(p.x,p.z,target)>.95; n++) {
        const next = floor.bearing(p,target)
        assert.ok(floor.clear(p,next,.33))
        p = next
      }
      assert.ok(distance(p.x,p.z,target)<=.95)
    }
  }
})

for (const secret of [false,true]) test('Escape with optional clipping ' + secret, t => {
  const p = { ...spawns[0], hidden:false, moving:false, running:true }
  const h = new Hunt(boxes)
  let mask=0, stage=0, time=0
  const frame = () => {
    time+=dt
    assert.equal(h.update(dt,p,stage,mask),'','caught at '+JSON.stringify(p))
  }
  const move = (axis,value) => {
    const step=Math.sign(value-p[axis])*4.6*dt
    const n=Math.round(Math.abs((value-p[axis])/step))
    p.moving=true
    for(let i=0;i<n;i++){
      p[axis]+=step
      assert.ok(boxes.every(b=>open(b,stage)||distance(p.x,p.z,b)>=.34),'collision '+JSON.stringify(p))
      frame()
    }
    p.moving=false
  }
  const x = v=>move('x',v), z=v=>move('z',v)
  const use = bit=>{
    const item=items.find(i=>i.bit===bit)
    assert.ok(!h.freeze && ready(bit,mask) && item.zone<=stage)
    assert.ok(distance(p.x,p.z,item.box)<1.56)
    assert.ok(!boxes.some(b=>b!==item.box&&!open(b,stage)&&blocked(p,item.box,b,0)))
    mask|=bit
    if(bit===2||bit===16) stage++
    if(bit!==128) for(let i=0;i<3;i++) frame()
  }
  x(2.3); z(-4); x(-1.5); z(-11.7); use(1)
  z(-4); x(2.3); z(0); use(2)
  x(8); z(4); x(15); z(0); x(32)
  z(-12.6); use(4); z(-7); x(40); z(0); x(48)
  for(let i=0;i<150;i++) frame()
  z(12.6); use(8); z(0); x(56); z(1.5); use(16)
  z(0); x(62); z(12.6); x(80); if(secret)use(64)
  x(97); z(1.5); use(32); z(12.6); x(63); z(1.8); x(66); use(128)
  assert.equal(mask,secret?255:191)
  assert.ok(time>40)
  t.diagnostic('Full route, seconds: ' + time.toFixed(2))
})
