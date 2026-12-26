// Offline keyboard playthrough. Only the animation clock is controlled.
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const normal = process.argv.includes('--normal')
const output = new URL('../artifacts/manor/', import.meta.url)
mkdirSync(output, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } })
  const errors = []
  page.on('pageerror', e => errors.push(String(e)))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('requestfailed', r => errors.push(r.url() + ' ' + r.failure()?.errorText))
  await page.addInitScript(() => {
    let now, nextId = 1
    const callbacks = new Map()
    window.requestAnimationFrame = fn => {
      const id = nextId++
      callbacks.set(id, fn)
      return id
    }
    window.cancelAnimationFrame = id => callbacks.delete(id)
    window.framesFor = ms => {
      now ??= performance.now()
      while (ms > .001) {
        const step = Math.min(ms, 100)
        now += step
        ms -= step
        for (const [id, cb] of [...callbacks]) {
          if (callbacks.delete(id)) cb(now)
        }
      }
      const overlay = document.querySelector('#overlay')
      return {
        game: window.__THREE_GAME_DIAGNOSTICS__,
        hint: document.querySelector('#prompt').textContent,
        warning: document.querySelector('#cue').textContent,
        screen: overlay.hidden ? '' : overlay.dataset.mode,
        heading: document.querySelector('#outcome h2').textContent,
      }
    }
  })
  await page.goto(new URL('../../纸嫁夜.html', import.meta.url).href)
  const tick = ms => page.evaluate(n => window.framesFor(n), ms)
  const shot = async name => {
    await page.evaluate(() => document.fonts.ready.then(() => true))
    await page.screenshot({ path: fileURLToPath(new URL(name + '.png', output)), animations: 'disabled' })
  }
  let state = await tick(200)
  assert.ok(state.game, errors.join('\n') || 'No game diagnostics')
  const stats = { score: [], distance: 0, firstFail: null, softlocks: [], errors }
  const move = async (key, target) => {
    const axis = key === 'w' || key === 's' ? 'z' : 'x'
    const start = state.game.player.position[axis]
    const delta = Math.abs(target - start)
    await page.keyboard.down(key)
    state = await tick(delta / 4.6 * 1000)
    await page.keyboard.up(key)
    const { x, z } = state.game.player.position
    const end = state.game.player.position[axis]
    stats.distance += Math.abs(end - start)
    console.log(key, x.toFixed(2), z.toFixed(2), state.hint, state.warning)
    assert.equal(state.screen, '', state.heading || state.screen)
    if (Math.abs(end - target) > .12) stats.softlocks.push({ key, target, end })
    assert.deepEqual(stats.softlocks, [])
  }
  const use = async label => {
    assert.ok(state.hint.includes(label), 'Expected ' + label + ', got ' + state.hint)
    await page.keyboard.press('e')
    state = await tick(50)
    stats.score.push(state.game.score)
  }
  async function firstPickup() {
    await page.keyboard.press('Enter')
    state = await tick(150)
    assert.equal(state.screen, '')
    assert.equal(state.game.score, 0)
    await page.keyboard.down('Shift')
    await move('d', 2.3)
    await move('w', -5.7)
    await use('绣花鞋')
    assert.equal(state.game.score, 1)
  }

  await firstPickup()
  if (!normal) {
    await page.keyboard.up('Shift')
    // Staying at the desk gives the hunter a clean line of sight.
    state = await tick(6500)
    assert.equal(state.screen, 'lost')
    assert.equal(state.heading, '你成了第四个纸人')
    stats.firstFail = state.game.elapsed
    await shot('failure')
    await firstPickup()
  }
  await move('s', 0)
  await use('花轿')
  await move('d', 20)
  await move('w', -7.1)
  await use('红戏服')
  await move('d', 27.5)
  await move('s', 7.1)
  await use('白戏服')
  await move('w', 0)
  await move('d', 32.4)
  await use('纸人')
  await move('s', 1.53)
  await move('d', 37.4)
  await move('s', 7.2)
  await move('d', 48)
  if (!normal) await use('婚书')
  await move('d', 57)
  await move('w', 1.5)
  await use('水闸')
  await move('s', 7.2)
  await move('a', 40)
  await move('w', 1.8)
  await use('乌篷船')
  await page.keyboard.up('Shift')
  assert.equal(state.screen, 'won')
  assert.equal(state.game.complete, true)
  assert.equal(state.game.score, 6)
  assert.equal(state.heading, normal ? '船里多了一双鞋' : '只有你上了岸')
  await shot(normal ? 'normal' : 'secret')
  console.log(JSON.stringify({ ...stats, frames: state.game.frame, elapsed: state.game.elapsed, ending: state.heading }))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
