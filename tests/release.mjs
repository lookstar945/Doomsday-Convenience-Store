import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('test-results', { recursive: true })
const desktop = { width: 1360, height: 768 },
  tiny = { width: 320, height: 568 },
  phone = { width: 375, height: 812 },
  wide = { width: 844, height: 390 }
const sizes = [
  desktop,
  phone,
  tiny,
  wide,
  { width: 390, height: 700 },
  { width: 720, height: 390 },
  { width: 1024, height: 768 },
]
const browser = await chromium.launch()
const p = await browser.newPage({ viewport: desktop, hasTouch: true })
const errors = [],
  images = []
p.setDefaultTimeout(11000)
p.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e)
})
p.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url())
  if (r.url().endsWith('.png')) images.push(r.url())
})
const button = (key, root = '') => p.locator(root + ' [data-a="' + key + '"]').first()
const go = async (k, root) => button(k, root).click()
const close = () => go('close', '#panels')
const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('dhs10:auto')))
async function load(s) {
  await p.evaluate((s) => localStorage.setItem('dhs10:auto', JSON.stringify(s)), s)
  await p.reload()
  await go('continue')
}
async function snap(label) {
  await p.waitForTimeout(265)
  await p.screenshot({ path: 'test-results/v10-' + label + '.jpg', quality: 93 })
  const issue = await p
    .locator(
      '.tools,.yb-key,.yb-coach,.yb-medals,.yb-tale,.yb-seals,.yb-trinkets,.yb-service,.yb-progress,.yb-schedule,.yb-pair,.yb-pair button,.yearbook .content,.yb-scene,.yb-item,.yb-line,.yearbook .tabs',
    )
    .evaluateAll((list) =>
      list
        .filter((e) => {
          const b = e.getBoundingClientRect()
          return (
            b.width > 0 &&
            (e.scrollWidth > e.clientWidth + 3 ||
              b.left < -2 ||
              b.right > innerWidth + 2 ||
              (b.top < -2 && !e.closest('.content')))
          )
        })
        .map((e) => [e.className, e.clientWidth, e.scrollWidth]),
    )
  assert.deepEqual(issue, [], label + JSON.stringify(issue))
}
async function tour() {
  const start = Date.now()
  await p.goto('http://127.0.0.1:4188/')
  await p.locator('#title').waitFor()
  console.log('Main menu ready in', Date.now() - start, 'ms with', images.length, 'PNG requests')
  assert(!images.some((url) => url.endsWith('fete.png')))
  for (const vp of [desktop, tiny, phone, wide]) {
    await p.setViewportSize(vp)
    await snap('title' + vp.width)
  }
  await p.setViewportSize(desktop)
  await go('yearbook')
  await snap('cover')
  await close()
  await go('new')
  await go('startStore:0')
  const initial = await saved()
  assert(initial.year)
  for (const vp of sizes) {
    await p.setViewportSize(vp)
    await snap('first' + vp.width)
    const covers = await p.evaluate(() => {
      const b = document.querySelector('.yb-coach').getBoundingClientRect()
      return Array.from(document.querySelectorAll('#marks [data-a],.foot button,.duty-tags button'))
        .filter((el) => {
          const r = el.getBoundingClientRect()
          return (
            r.width &&
            Math.min(b.right, r.right) - Math.max(b.left, r.left) > 3 &&
            Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top) > 3
          )
        })
        .map((el) => el.dataset.a)
    })
    assert.deepEqual(covers, [], 'Coach occludes ' + covers + ' at ' + vp.width)
    await go('yearbook')
    for (let k = 0; k < 4; k++) {
      if (k) await go('tab:' + k)
      if (k === 3) await p.locator('.yb-tale summary').first().click()
      await snap('page' + k + '-' + vp.width)
    }
    await close()
  }
  await p.setViewportSize(desktop)
  await go('skipTips')
  assert.equal(await p.locator('.yb-coach').count(), 0)
  await go('pause')
  await go('firstNight')
  await snap('guide')
  await go('showTips')
  await go('quick')
  assert.match(await p.locator('.yb-coach').innerText(), /出门补物资/)
  await go('map', '.yb-coach')
  await go('visit:1')
  await go('trip:0')
  assert.match(await p.locator('.yb-coach').innerText(), /免费开摊/)
  await go('night', '#hud')
  await go('night:0', '#panels')
  await close()
  assert.equal((await saved()).day, 2)
  assert.equal(await p.locator('.yb-coach').count(), 0)
  console.log('Seven sizes, two guide entry points, actual sale, trip and first night OK')
  const s = structuredClone(initial)
  Object.assign(s, {
    day: 8,
    cash: 5120,
    bag: Array(6).fill(90),
    shelf: Array(6).fill(1),
    stock: Array(6).fill(3),
  })
  Object.assign(s.year, {
    page: { block: 0, id: 0, open: 6, due: 21, branch: -1, progress: 0, done: false },
    rareId: 1,
    rareDay: 8,
  })
  await load(s)
  await p.keyboard.press('j')
  await snap('letter')
  await go('findRare:0')
  assert.equal((await saved()).cash, 5185)
  await go('chapterPath:1')
  await snap('task')
  await go('map', '.yb-progress')
  await go('visit:1')
  await go('trip:0')
  const progress = await saved()
  assert.equal(progress.year.page.progress, 1)
  await p.reload()
  await go('continue')
  assert.deepEqual(await saved(), progress)
  progress.year.page.progress = 3
  await load(progress)
  await go('map', '#hud')
  await go('visit:2')
  await go('trip:0')
  assert((await saved()).year.page.done)
  await go('yearbook')
  await snap('done')
  await close()
  const late = await saved()
  late.day = 96
  Object.assign(late.year, { seals: 15, supply: [20, 82, 170], auto: 0 })
  await load(late)
  await go('yearbook')
  await snap('epilogue')
  await go('publish:1')
  assert.equal((await saved()).year.ending, 1)
  await go('tab:1')
  await go('contribute:0')
  await go('fund:1')
  await go('dispatchAid:1')
  const supplies = await saved()
  assert.deepEqual(supplies.year.supply, [60, 102, 170])
  for (const vp of [desktop, phone, wide, tiny]) {
    await p.setViewportSize(vp)
    await snap('aid' + vp.width)
  }
  await p.setViewportSize(desktop)
  await go('tab:2')
  await go('charm:1')
  await snap('medals')
  await close()
  await go('pause')
  await go('save')
  await go('main')
  await go('confirmNew')
  await go('new', '#panels')
  await go('startStore:1')
  const fresh = await saved()
  assert.deepEqual(fresh.year.archive, supplies.year.archive)
  assert.equal(fresh.cash, 18)
  assert.deepEqual(fresh.year.supply, [0, 0, 0])
  await go('yearbook')
  await go('tab:3')
  await p.locator('summary').first().click()
  assert.match(await p.locator('.yb-tale').first().innerText(), /桥墩下/)
  await snap('archive')
  await close()
  await p.reload()
  await go('continue')
  assert.deepEqual(await saved(), fresh)
  assert.equal(await p.evaluate(() => localStorage.getItem('dhs10:charm')), '1')
  console.log(
    'Branch, rare encounter, saved progress, outcome, finale, logistics and persistent collection OK',
  )
}
try {
  await tour()
  assert.deepEqual(errors, [])
} catch (e) {
  await p.screenshot({ path: 'test-results/v10-failed.jpg' })
  throw e
} finally {
  await browser.close()
}
