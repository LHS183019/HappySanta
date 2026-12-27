import { expect, test } from '@playwright/test';
import { PNG } from 'pngjs';

type CanvasSample = {
  ok: boolean;
  reason: string;
  variance?: number;
  colorBuckets?: number;
};

async function sampleCanvas(page: import('@playwright/test').Page): Promise<CanvasSample> {
  const canvas = page.locator('#game-canvas');
  const box = await canvas.boundingBox();
  if (!box || box.width < 32 || box.height < 32) {
    return { ok: false, reason: 'canvas-too-small' };
  }

  const buffer = await canvas.screenshot();
  const png = PNG.sync.read(buffer);
  let min = 255;
  let max = 0;
  let alphaPixels = 0;
  const buckets = new Set<string>();
  const stride = Math.max(1, Math.floor((png.width * png.height) / 4096));

  for (let pixel = 0; pixel < png.width * png.height; pixel += stride) {
    const offset = pixel * 4;
    const r = png.data[offset];
    const g = png.data[offset + 1];
    const b = png.data[offset + 2];
    const a = png.data[offset + 3];
    min = Math.min(min, r, g, b);
    max = Math.max(max, r, g, b);
    if (a > 0) alphaPixels += 1;
    buckets.add(`${r >> 4},${g >> 4},${b >> 4},${a >> 6}`);
  }

  const variance = max - min;
  return {
    ok: alphaPixels > 256 && (variance > 8 || buckets.size > 3),
    reason: 'sampled',
    variance,
    colorBuckets: buckets.size,
  };
}

test('renders a nonblank interactive game canvas', async ({ page }, testInfo) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto(new URL('../../无敌恐怖圣诞杀手.html',import.meta.url).href);
  await expect(page.locator('#game-canvas')).toBeVisible();
  await expect(page.locator('.row')).toHaveCount(6);
  await page.waitForTimeout(550);
  await page.screenshot({path:'artifacts/'+testInfo.project.name+'-intro.png'});
  await page.locator('#go').click();
  await page.waitForFunction(() => (window.__THREE_GAME_DIAGNOSTICS__?.frame ?? 0) > 10);

  const sample = await sampleCanvas(page);
  expect(sample, JSON.stringify(sample)).toMatchObject({ ok: true });

  const before = await page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__?.player.position.z ?? 0);

  if (testInfo.project.name.includes('mobile')) {
    const stick = page.locator('#touch-stick');
    await expect(stick).toBeVisible();
    const box = await stick.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.05, { steps: 6 });
      await page.waitForTimeout(850);
      await page.mouse.up();
    }
  } else {
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(850);
    await page.keyboard.up('KeyW');
  }

  await expect
    .poll(async () => page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__?.player.position.z ?? 0))
    .toBeLessThan(before - 0.3);

  const screenshot = await page.screenshot({ fullPage: true });
  await testInfo.attach(`${testInfo.project.name}-game`, {
    body: screenshot,
    contentType: 'image/png',
  });

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
  const clock = await page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__!.elapsed);
  await page.keyboard.down('Space');
  await page.waitForFunction(() => window.__THREE_GAME_DIAGNOSTICS__?.shot.lift === 1);
  await expect(page.locator('#overlay')).toBeHidden();
  expect(await page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__!.elapsed)).toBeGreaterThan(clock);
  await page.keyboard.up('Space');
  await page.waitForFunction(() => window.__THREE_GAME_DIAGNOSTICS__?.shot.lift === 0);
  await expect(page.locator('#hud')).toBeVisible();
  const mobile=testInfo.project.name.includes('mobile');
  if(mobile) await page.locator('#flash').tap();
  else await page.keyboard.press('f');
  await expect(page.locator('#flash')).toHaveAttribute('aria-pressed','false');
  if(mobile) await page.locator('#pause').tap();
  else await page.keyboard.press('Escape');
  await expect(page.locator('#overlay')).toHaveAttribute('data-mode','pause');
  await expect(page.locator('#paper')).toBeHidden();
  await page.locator('#sound').click();
  await page.locator('#steady').click();
  await page.reload();
  await expect(page.locator('#sound')).toHaveText('声音 关');
  await expect(page.locator('#steady')).toHaveText('动态 关');
  if(mobile) for(const [width,height] of [[390,844],[320,568],[568,320]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(200);
    for(const id of ['#paper','#go','#sound','#steady']){
      const rect=await page.locator(id).boundingBox();
      expect(rect, id).toBeTruthy();
      expect(rect!.x, id).toBeGreaterThanOrEqual(-1);
      expect(rect!.y, id).toBeGreaterThanOrEqual(-1);
      expect(rect!.x+rect!.width, id).toBeLessThanOrEqual(width+1);
      expect(rect!.y+rect!.height, id).toBeLessThanOrEqual(height+1);
    }
    await page.screenshot({path:'artifacts/fit-'+width+'.png'});
  }
  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});
