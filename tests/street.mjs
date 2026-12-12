import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
mkdirSync('test-results', { recursive: true })
const base = 'http://127.0.0.1:4175/'
const b = await chromium.launch(),
  errors = []
const find = (p, a, scope = '#panels') => p.locator(scope + ' [data-a="' + a + '"]').first()
const click = (p, a, scope) => find(p, a, scope).click()
const hud = (p, a) => click(p, a, '#hud')
const state = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('dhs1:auto')))
const snap = async (p, name) => {
  await p.waitForTimeout(240)
  assert(await p.locator('.content').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  await p.screenshot({ path: 'test-results/' + name + '.jpg', quality: 91 })
}
const open = async (url = base) => {
  const p = await b.newPage({ viewport: { width: 1360, height: 768 } })
  p.setDefaultTimeout(18000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  if (url.startsWith('file:')) await p.context().setOffline(true)
  await p.goto(url)
  await find(p, 'new', '#hud').waitFor()
  return p
}
const endDay = async (p) => {
  await hud(p, 'night')
  await click(p, 'night:0')
}
try {
  const p = await open(pathToFileURL('末日小卖部-人情冷暖试玩.html').href)
  await hud(p, 'new')
  await click(p, 'event', '#marks')
  await snap(p, 'zhou-letter')
  await p.setViewportSize({ width: 375, height: 812 })
  await snap(p, 'zhou-letter-phone')
  await click(p, 'reply:1')
  assert.equal((await state(p)).bag[1], 1)
  await hud(p, 'journal')
  await click(p, 'tab:3')
  await snap(p, 'zhou-book')
  await click(p, 'close')
  await endDay(p)
  await click(p, 'close')
  await p.reload()
  await hud(p, 'continue')
  assert.equal((await state(p)).street.clock.choice, 1)
  await endDay(p)
  await p.locator('[data-a^="perk:"]').first().click()
  await click(p, 'close')
  assert.equal((await state(p)).cash, 30)
  await p.reload()
  await hud(p, 'continue')
  await p.keyboard.press('Space')
  await find(p, 'deal:3').waitFor()
  await snap(p, 'zhou-return-phone')
  await p.setViewportSize({ width: 1360, height: 768 })
  await p.waitForTimeout(2600)
  await snap(p, 'zhou-return')
  assert.match(await p.locator('.quote').textContent(), /工钱发了/)
  assert.equal((await state(p)).cash, 30)
  await click(p, 'deal:3')
  assert.equal((await state(p)).cash, 30)
  await p.close()
  console.log('Offline story, journal, phone, reload before and after repayment OK')
  const a = await open(),
    g = await open()
  await hud(a, 'lobby')
  await click(a, 'create')
  await find(a, 'copy').waitFor()
  const code = (await a.locator('h2').innerText()).match(/\d{6}/)[0]
  await click(a, 'close')
  await hud(g, 'lobby')
  await g.fill('#joincode', code)
  await click(g, 'join')
  await find(g, 'copy').waitFor()
  await click(g, 'close')
  for (const u of [a, g]) await click(u, 'event', '#marks')
  await click(g, 'reply:1')
  for (const u of [a, g]) {
    await find(u, 'reply:1').waitFor({ state: 'hidden' })
    assert.equal(await u.locator('.stats b').nth(2).textContent(), '2')
  }
  await endDay(a)
  for (const u of [a, g]) await click(u, 'close')
  await endDay(a)
  await a.locator('[data-a^="perk:"]').first().click()
  for (const u of [a, g]) {
    await click(u, 'close')
    assert.equal(await u.locator('.stats b').first().textContent(), '30')
    await hud(u, 'deal')
    assert.match(await u.locator('.quote').textContent(), /工钱发了/)
  }
  await g.reload()
  await hud(g, 'lobby')
  await click(g, 'join')
  await find(g, 'copy').waitFor()
  assert.equal(await g.locator('.stats b').first().textContent(), '30')
  assert.deepEqual(errors, [])
  console.log('Two connected browsers saw the same reply, day 3 visit and one payment after rejoining')
} finally {
  await b.close()
}
