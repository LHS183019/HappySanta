import { chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(pathToFileURL(resolve('../docs/wiki-preview.html')).href)
  await page.evaluate(() => Promise.all([...document.images].map(img => img.decode())))
  const pages = await page.locator('article').evaluateAll(nodes => nodes.map(n => n.id))
  const broken = await page.locator('a[href^="#"]').evaluateAll(nodes =>
    nodes.filter(n => !document.getElementById(n.hash.slice(1))).map(n => n.href))
  assert.deepEqual(broken, [])
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 810 })
    for (const id of pages) {
      await page.evaluate(slug => location.hash = slug, id)
      await page.waitForSelector('article.current#' + id, { timeout: 2000 })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, id)
      if (['Egg','Cast','Home'].includes(id)) {
        await page.screenshot({path: 'dist/wiki-' + id + width + '.jpg', fullPage: true})
      }
    }
    if (width < 760) await page.locator('summary').click()
    await page.locator((width < 760 ? 'details' : 'aside') + ' [href="#Egg"]').click()
    await page.waitForSelector('article.current#Egg')
    console.log(width, pages.length, 'articles, no overflow or broken links')
  }
  assert.deepEqual(errors, [])
} finally { await browser.close() }
