// Run with node --experimental-strip-types scripts/test-hunt.mjs from game/.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Floor, Hunt } from '../src/hunt.ts'
import { boxes, distance, items, open } from '../src/factory.ts'

const dt = 1 / 60
test('Compass leads around the tree to a reachable side of the star desk', () => {
  const floor = new Floor()
  floor.rebuild(boxes, 0)
  const desk = items.find(i => i.bit === 1).box
  let current = {x:0, z:7}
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
  for(const z of [-6,6]){
    let current = {x:42, z:0}
    for(let n=0;n<16 && distance(current.x,current.z,lever)>.95;n++){
      const next = floor.bearing(current,lever,{x:48,z})
      assert.ok(floor.clear(current,next,.33))
      if(current.x<48 && next.x>=48)assert.ok(next.z*z<0)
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
  const s = scene(0, 0, -5.5)
  s.wait(36, 0)
  assert.equal(s.hunter.visible, false)
  s.until(() => s.hunter.action === 'warn')
  assert.match(s.h.warning, /双铃/)
  const warning = s.until(() => s.hunter.action === 'chase')
  assert.ok(Math.abs(warning - 1.2) < .04)
  s.fatal(/追上/, 3)
})

test('Unseen locker entry is safe indefinitely. Witnessed entry allows a timed exit', () => {
  const safe = scene(0, -2, -5.5)
  safe.p.hidden = true
  safe.wait(30)
  for (const leave of [true, false]) {
    const s = scene(0, -2, -5.5)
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

test('Checkpoint patrols restart one room back, safely separated for six seconds', () => {
  for (const stage of [1, 2]) {
    const s = scene(stage, 24 * stage - 10, 0)
    s.wait(5.9)
    assert.equal(s.h.warning, '')
    const d = Math.hypot(s.hunter.x - s.p.x, s.hunter.z - s.p.z)
    assert.ok(d > 8 && d < 16)
    assert.equal(s.hunter.action, 'idle')
  }
})

test('B demo warns only. Release restores locomotion and a stationary player is pursued', () => {
  const s = scene(1, 14, 0)
  s.until(() => s.inspector.action === 'warn')
  const duration = s.until(() => s.h.freeze)
  assert.ok(Math.abs(duration - 2.4) < .04)
  s.p.moving = true
  for (let i = 0; i < 40; i++) { s.p.x += .035; assert.equal(s.step(), '') }
  assert.match(s.h.warning, /警告/)
  s.p.moving = false
  s.until(() => !s.h.freeze)
  assert.match(s.h.warning, /通过/)
  s.wait(.9)
  s.until(() => s.hunter.action === 'warn')
  s.fatal(/追上/, 6)
})

test('Live inspection ignores initial braking and motion without intent, then punishes walking', () => {
  const s = scene(2, 38, 0)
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
    const s = scene(2, 41, -6)
    s.until(() => s.chimney.action === 'ash')
    assert.equal(s.chimney.visible, true)
    if (crossEarly) s.p.x = 44.5
    s.wait(1.9)
    assert.equal(s.chimney.action, 'ash')
    s.wait(.2)
    if (crossEarly) {
      assert.equal(s.chimney.visible, false)
    } else {
      assert.equal(s.chimney.action, 'block')
      s.p.x = 45
      assert.match(s.step(), /灰圈/)
    }
  }
})

test('No closure if the other lane is sealed or the station has no locker', () => {
  const barrier = { kind: 'wall', x: 48, z: 6, w: 1, d: 8 }
  for (const layout of [[...boxes, barrier], boxes.filter(b => b.kind !== 'locker' || b.x < 36)]) {
    const s = scene(2, 41, -6, layout)
    s.wait(.5)
    assert.equal(s.chimney.visible, false)
  }
})

test('Navigation reaches required stations, respects gates and survives either C closure', () => {
  // White-box query of the exact flood grid used by the game.
  for (const stage of [0, 1, 2]) {
    const start = [{ x: 0, z: 7 }, { x: 14, z: 0 }, { x: 38, z: 0 }][stage]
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
    for (const z of [-6, 6]) {
      floor.flood(start, { x: 48, z })
      assert.ok(floor.canReach({ x: 57, z: 0 }))
      assert.ok(boxes.some(b => b.kind === 'locker' && b.x > 36 && floor.canReach(b)))
      floor.flood({ x: 55, z: 0 }, { x: 48, z })
      assert.ok(floor.canReach({ x: 40, z: 0 }))
    }
  }
})
