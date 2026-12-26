// Run with node --experimental-strip-types scripts/test-estate.mjs from game/.
import test from 'node:test'
import assert from 'node:assert/strict'
import { boxes, items, jobs, notes } from '../src/estate.ts'
import { distance, flags, open, ready } from '../src/factory.ts'
import { blocked, Floor, Hunt } from '../src/hunt.ts'

const starts = [{ x: 0, z: 7 }, { x: 13.4, z: 0 }, { x: 37.4, z: 0 }]
const free = (x, z, stage) => boxes.every(b => open(b, stage) || distance(x, z, b) >= .34)
const clear = (p, box, stage) => !boxes.some(b => b !== box && !open(b, stage) && blocked(p, box, b, 0))

test('Rooms gate the correct objectives and each reachable item has an unobstructed interaction point', () => {
  assert.equal(jobs.length, flags.length)
  assert.deepEqual(items.filter(i => i.bit).map(i => i.bit), [1, 2, 4, 8, 16, 32, 64, 128])
  for (const i of items.filter(i => i.bit && i.bit !== 128)) assert.ok(notes[i.bit])
  for (const [stage, start] of starts.entries()) {
    const floor = new Floor()
    floor.rebuild(boxes, stage)
    floor.flood(start)
    assert.ok(free(start.x, start.z, stage))
    for (const { box, zone, label } of items) {
      // Require a traversable hand's reach, including for the solid sedan chair.
      let reachable = false
      for (let x = box.x - 3; !reachable && x <= box.x + 3; x += .5) {
        for (let z = box.z - 3; z <= box.z + 3; z += .5) {
          if (free(x, z, stage) && distance(x, z, box) < 1.56 && clear({ x, z }, box, stage)
              && floor.prev[floor.nearest({ x, z })] >= 0) {
            reachable = true
            break
          }
        }
      }
      assert.equal(reachable, stage >= zone, label + ' in stage ' + stage)
    }
  }
})

test('Theatre breaks line of sight and either ash closure leaves a route to the winch and back', () => {
  const floor = new Floor()
  floor.rebuild(boxes, 2)
  const inspector = { x: 32, z: -1 }
  assert.equal(floor.clear(inspector, starts[1]), false)
  assert.equal(floor.clear(inspector, { x: 28, z: 0 }), true)
  for (const z of [-6, 6]) {
    const mark = { x: 48, z }
    assert.ok(free(mark.x, mark.z, 2))
    floor.flood(starts[2], mark)
    assert.ok(floor.canReach({ x: 57, z: 0 }))
    assert.ok(items.some(i => !i.bit && i.zone === 2 && floor.canReach(i.box)))
    floor.flood({ x: 55, z: 0 }, mark)
    assert.ok(floor.canReach({ x: 40, z: 0 }))
  }
})

test('The shoe desk, rear of the stage and the pool each trigger their intended encounter', () => {
  function observe(stage, x, z, seconds) {
    const h = new Hunt(boxes)
    const p = { x, z, moving: false, running: false, hidden: false }
    const actions = new Set()
    let death = ''
    for (let i = 0; i < seconds * 60 && !death; i++) {
      death = h.update(1 / 60, p, stage, [1, 3, 31][stage])
      actions.add(h.girls[stage].action)
    }
    return { actions, death }
  }
  const entry = observe(0, 2.3, -5.7, 8)
  assert.ok(entry.actions.has('warn') && entry.actions.has('chase'))
  assert.match(entry.death, /追上/)
  const theatre = observe(1, 28, 0, 5)
  assert.ok(theatre.actions.has('warn') && theatre.actions.has('check'))
  assert.equal(theatre.death, '')
  const pier = observe(2, 41, 6, 4)
  assert.ok(pier.actions.has('ash') && pier.actions.has('block'))
  assert.equal(pier.death, '')
})

// Hold Shift, keep the original heading and stop at the absolute X/Z below.
// 'e' entries specify the expected target bit; the nearest item still wins.
const route = [
  ['d', 2.3], ['w', -5.7], ['e', 1], ['s', 0], ['e', 2],
  ['d', 20], ['w', -7.1], ['e', 4], ['d', 27.5], ['s', 7.1], ['e', 8],
  ['w', 0], ['d', 32.4], ['e', 16], ['s', 1.53], ['d', 37.4],
  ['s', 7.2], ['d', 48], ['e', 64], ['d', 57], ['w', 1.5], ['e', 32],
  ['s', 7.2], ['a', 40], ['w', 1.8], ['e', 128],
]

function run(burn) {
  const h = new Hunt(boxes)
  const p = { ...starts[0], moving: false, running: true, hidden: false }
  let mask = 0, stage = 0, ticks = 0
  function frame() {
    ticks++
    const death = h.update(1 / 60, p, stage, mask)
    assert.ok(!death, death + ' at ' + JSON.stringify(p) + ' on tick ' + ticks)
    const hunter = h.girls[0]
    if (hunter.visible) assert.ok(boxes.every(b => open(b, stage) || distance(hunter.x, hunter.z, b) >= .26))
  }
  frame()
  for (const [key, value] of route) {
    if (key === 'e') {
      if (!burn && value === 64) continue
      assert.ok(!h.freeze, 'locked at ' + value)
      const cost = i => distance(p.x, p.z, i.box) - (i.bit ? .45 : 0)
        - .68 * (p.z - i.box.z) / (Math.hypot(p.x - i.box.x, p.z - i.box.z) || 1)
      const candidates = items.filter(i => i.zone <= stage && ready(i.bit, mask)
        && distance(p.x, p.z, i.box) < 1.56 && clear(p, i.box, stage))
      candidates.sort((a, b) => cost(a) - cost(b))
      assert.equal(candidates[0]?.bit, value, 'wrong target at ' + JSON.stringify(p))
      mask |= value
      if (value === 2 || value === 16) stage++
      if (value !== 128) for (let i = 0; i < 3; i++) frame()
      continue
    }
    const axis = key === 'd' || key === 'a' ? 'x' : 'z'
    const step = (key === 'd' || key === 's' ? 1 : -1) * 4.6 / 60
    const n = Math.round(Math.abs((value - p[axis]) / step))
    p.moving = true
    for (let i = 0; i < n; i++) {
      p[axis] += step
      assert.ok(free(p.x, p.z, stage), 'obstacle at ' + JSON.stringify(p))
      frame()
    }
    p.moving = false
  }
  assert.equal(mask, burn ? 255 : 191)
  assert.ok(flags.every(bit => (bit & mask) === bit))
}

test('Clean sprint with all three threats active, ordinary ending', () => run(false))
test('Clean sprint with all three threats active, burning the marriage contract', () => run(true))
