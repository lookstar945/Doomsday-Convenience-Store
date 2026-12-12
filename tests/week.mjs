import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { existsSync, mkdirSync } from 'node:fs'
const url = 'http://127.0.0.1:4175/'
const b = await chromium.launch(),
  errors = []
const desktop = { width: 1360, height: 768 },
  phone = { width: 375, height: 812 }
const p = await b.newPage({ viewport: desktop })
p.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url())
})
p.on('pageerror', (e) => {
  console.error(e)
  errors.push(e.message)
})
p.setDefaultTimeout(11000)
mkdirSync('test-results', { recursive: true })
const read = () =>
  p.evaluate(() => JSON.parse(localStorage.getItem('dhs3:auto') || localStorage.getItem('dhs1:auto')))
const find = (a, base = '#panels') => p.locator(base + ' [data-a="' + a + '"]').first()
const click = (a, base) => find(a, base).click()
const hud = (a) => click(a, '#hud')
const close = () => click('close')
const snap = async (name, delay = 140) => {
  await p.waitForTimeout(delay)
  await p.screenshot({ path: 'test-results/' + name + '.jpg', quality: 93 })
  const spills = await p
    .locator('.content,.ware,.chapter-card,.chapter-option,.tabs,.stats,.ribbon,.goalbar')
    .evaluateAll((nodes) =>
      nodes
        .filter((e) => e.scrollWidth > e.clientWidth + 3)
        .map((e) => [e.className, e.scrollWidth, e.clientWidth]),
    )
  assert.deepEqual(spills, [], name + ' ' + JSON.stringify(spills))
}
const trip = async (i) => {
  await hud('map')
  await hud('visit:' + i)
  await click('trip:0')
}
const load = async (s) => {
  await p.evaluate(
    (v) =>
      localStorage.setItem(location.protocol === 'file:' ? 'dhs3:auto' : 'dhs1:auto', JSON.stringify(v)),
    s,
  )
  await p.reload()
  await hud('continue')
}
try {
  const old = 'test-results/V03-before.html'
  if (existsSync(old)) {
    await p.goto(pathToFileURL(old).href)
    await hud('new')
    await click('event', '#marks')
    await click('reply:1')
    const prior = await read()
    await p.goto(url)
    await load(prior)
    const upgraded = await read()
    assert(upgraded.street.book)
    delete upgraded.street.book
    assert.deepEqual(upgraded, prior)
    console.log('Prior 0.3 file save copied and read without changing business state')
  }
  await p.context().setOffline(true)
  await p.goto(pathToFileURL('末日小卖部-人情冷暖试玩.html').href)
  await p.locator('#hud [data-a="new"],#hud [data-a="continue"]').first().waitFor()
  if (await find('continue', '#hud').count()) {
    await hud('continue')
    assert.equal((await read()).street.clock.choice, 1)
  }
  const snapshot = await p.evaluate(() => {
    const game = JSON.parse(localStorage.getItem('dhs1:auto') || '{}')
    delete game.street
    localStorage.removeItem('dhs3:auto')
    localStorage.setItem('dhs1:auto', JSON.stringify(game))
    localStorage.setItem('dhs1:manual', JSON.stringify(game))
    return JSON.stringify(game)
  })
  await p.reload()
  await hud('new')
  await click('event', '#marks')
  await click('reply:2')
  await hud('pause')
  await click('save')
  await close()
  assert.deepEqual(
    await p.evaluate(() => ['auto', 'manual'].map((key) => localStorage.getItem('dhs1:' + key))),
    [snapshot, snapshot],
  )
  console.log('Local-file autosave and backup isolated from 0.2')
  await trip(2)
  await trip(1)
  for (let day = 2; day <= 7; day++) {
    await hud('night')
    await click('night:0')
    if (day % 3 === 0) await p.locator('[data-a^="perk:"]').first().click()
    if (day === 7) await snap('week-rain-report')
    await close()
    assert.equal((await read()).day, day)
    if (day === 2) {
      await click('event', '#marks')
      await snap('week-garden')
      await p.setViewportSize(phone)
      await snap('week-garden-phone')
      await click('chapter:0')
      await hud('chapters')
      await snap('week-pending')
      await click('visit:1')
      await click('trip:0')
      assert((await read()).street.book.records.garden.found)
      await trip(2)
      await p.setViewportSize(desktop)
    } else if (day === 3) {
      await click('event', '#marks')
      await click('chapter:0')
      await hud('map')
      await snap('week-map')
      await hud('visit:0')
      await click('trip:0')
      await trip(1)
    } else if (day === 4) {
      await click('event', '#marks')
      await snap('week-merchant')
      await click('chapter:0')
      await trip(3)
      await trip(2)
      await hud('deal')
      assert.match(await p.locator('.quote').textContent(), /七粒/)
      await click('deal:3')
      await hud('stock')
      await snap('week-market')
      assert(await p.locator('.tabs .active').getByText('日用品').count())
      await close()
    } else if (day === 5) {
      await trip(2)
      await click('event', '#marks')
      await click('chapter:0')
      assert((await read()).street.book.records.kitten.found)
      await trip(1)
    } else if (day === 6) {
      await trip(3)
      await trip(2)
      await snap('week-arrival', 2700)
      await hud('deal')
      await snap('week-lamp')
      await close()
    } else {
      await snap('week-rain', 2850)
      await click('event', '#marks')
      await click('chapter:0')
      await hud('map')
      await p.setViewportSize(phone)
      await snap('week-map-phone')
      await hud('visit:2')
      await click('trip:0')
      await hud('chapters')
      await snap('week-book-phone')
      await p.setViewportSize(desktop)
      await snap('week-book')
      await close()
      await hud('crew')
      await click('cat')
      await snap('week-cats')
      await close()
      await hud('night')
      await snap('week-night')
      await close()
    }
  }
  const saved = await read()
  assert.equal(saved.day, 7)
  assert.equal(saved.bag.length, 6)
  assert.match(saved.report, /阿弦/)
  await p.reload()
  await hud('continue')
  assert.deepEqual(await read(), saved)
  await hud('journal')
  await click('tab:2')
  assert.match(await p.locator('#panels').textContent(), /下次选择在第 9 天/)
  await close()
  await hud('night')
  await click('night:0')
  await close()
  const afterStorm = await read()
  assert.equal(afterStorm.day, 8)
  assert.equal(afterStorm.record, 7)
  assert.equal(afterStorm.hp, saved.hp - (saved.perks.includes(18) ? 0 : 1))
  await hud('night')
  await click('night:0')
  await p.locator('[data-a^="perk:"]').first().click()
  await p.locator('#panels').getByText('阿宁回来了').first().waitFor()
  await close()
  assert.equal((await read()).day, 9)
  console.log(
    'Offline through day 9, both quest orderings, storm gifts, loss, pets, reloading and return OK',
  )
  const late = {
    ...saved,
    seed: 21,
    day: 52,
    step: 1,
    mode: 'open',
    eventDone: false,
    bag: Array(15).fill(1),
    shelf: Array(15).fill(0),
    stock: Array(15).fill(2),
    levels: [2, 2, 2, 2, 3],
    cash: 198,
    hp: 5,
    rep: 90,
    energy: 3,
    visited: [],
    hired: [true, true, true],
  }
  await load(late)
  await click('event', '#marks')
  await snap('week-lantern')
  await close()
  await p.setViewportSize(phone)
  await hud('stock')
  await click('tab:2')
  await snap('week-rare-phone')
  await click('buy:14')
  await click('stock:14')
  assert.equal((await read()).shelf[14], 1)
  await close()
  await snap('week-phone')
  await p.setViewportSize({ width: 844, height: 390 })
  await snap('week-wide')
  await p.setViewportSize(desktop)
  await snap('week-late', 2350)
  await hud('journal')
  await click('tab:3')
  await p.locator('.affinity').nth(10).scrollIntoViewIfNeeded()
  await snap('week-faces')
  assert.deepEqual(errors, [])
  console.log('Staged late inventory, all 20 faces, portrait, landscape, stock and buying OK')
} catch (e) {
  await p.screenshot({ path: 'test-results/week-problem.jpg' })
  throw e
} finally {
  await b.close()
}
