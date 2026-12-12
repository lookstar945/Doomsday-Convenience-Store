import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { existsSync, mkdirSync } from 'node:fs'
const b = await chromium.launch()
const url = process.env.GAME_URL || 'http://127.0.0.1:4173/'
const prev = 'art/V01-离线留档.html'
const errors = []
try {
  const p = await b.newPage({ viewport: { width: 1360, height: 768 } })
  p.setDefaultTimeout(12000)
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(e)
  })
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  mkdirSync('test-results', { recursive: true })
  const snap = async (name) => {
    await p.waitForTimeout(330)
    await p.screenshot({ path: 'test-results/' + name + '.jpg', quality: 93 })
  }
  const click = async (a, base = '#panels') =>
    p
      .locator(base + ' [data-a="' + a + '"]')
      .first()
      .click()
  const hud = (a) => click(a, '#hud')
  const close = () => click('close')
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('dhs1:auto')))
  const has = existsSync(prev)
  await p.goto(has ? pathToFileURL(prev).href : url)
  await hud('new')
  await hud('deal')
  await click('deal:0')
  await hud('map')
  await hud('visit:3')
  await click('trip:0')
  await hud('build')
  await click('build:1')
  await close()
  const saved = await read()
  await p.goto(url)
  const load = async (s) => {
    await p.evaluate((v) => localStorage.setItem('dhs1:auto', JSON.stringify(v)), s)
    await p.reload()
    await hud('continue')
    assert.deepEqual(await read(), s)
    await p.waitForTimeout(2670)
  }
  await load(saved)
  if (has) console.log('Original 0.1 save intact after 0.2 resume')
  await snap('level2')
  await hud('build')
  await snap('workshop')
  await close()
  await hud('crew')
  await snap('crew')
  await close()
  await hud('journal')
  await snap('journal')
  await close()
  const demo = {
    ...saved,
    seed: 23,
    day: 85,
    step: 3,
    total: 9,
    hired: [true, true, true],
    bag: [8, 13, 7],
    shelf: [4, 3, 2],
    levels: [2, 2, 2, 2, 3],
    district: 6,
    cash: 1218,
    rep: 172,
    record: 84,
  }
  await load(demo)
  await snap('festival')
  await hud('stock')
  await snap('fullgoods')
  await close()
  await p.setViewportSize({ width: 375, height: 812 })
  await snap('late-mobile')
  await hud('stock')
  await snap('fullgoods-mobile')
  await close()
  await hud('map')
  await snap('map-mobile')
  await hud('close')
  await p.setViewportSize({ width: 1360, height: 768 })
  await load({
    ...demo,
    day: 28,
    step: 8,
    levels: [1, 1, 1, 0, 1],
    district: 3,
    hired: [false, true, false],
  })
  await snap('storm')
  await hud('deal')
  await snap('customer')
  await close()
  assert.deepEqual(errors, [])
  console.log('Progression screens, inventory, portraits and weather rendered without browser errors')
} finally {
  await b.close()
}
