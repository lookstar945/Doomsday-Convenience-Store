import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
mkdirSync('test-results', { recursive: true })
const server = process.env.GAME_URL || 'http://127.0.0.1:4173/'
const b = await chromium.launch(),
  errors = []
const page = async (url = server, phone = false) => {
  const p = await b.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 720 },
    isMobile: phone,
    hasTouch: phone,
  })
  p.setDefaultTimeout(6500)
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()])
  })
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(e)
  })
  if (url.startsWith('file:')) await p.context().setOffline(true)
  await p.goto(url)
  await p.locator('[data-a="new"]').waitFor()
  return p
}
const click = (p, a, base = '#panels') =>
  p
    .locator(base + ' [data-a="' + a + '"]')
    .first()
    .click()
const h = (p, a) => click(p, a, '#hud')
const close = (p) => click(p, 'close')
const snap = async (p, name) => {
  await p.waitForTimeout(240)
  await p.screenshot({ path: 'test-results/' + name + '.jpg', quality: 90 })
}
const state = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('dhs1:auto')))
const number = async (p, i) => Number(await p.locator('.stats b').nth(i).textContent())
const waitNumber = (p, i, value) =>
  p.waitForFunction(
    ([n, v]) => document.querySelectorAll('.stats b')[n]?.textContent === String(v),
    [i, value],
  )
try {
  const p = await page(pathToFileURL('末日小卖部-单机版.html').href)
  await h(p, 'new')
  await p.waitForTimeout(3050)
  await click(p, 'deal', '#marks')
  const price = Number((await p.locator('.demand .amount').textContent()).trim())
  await click(p, 'deal:0')
  assert.equal((await state(p)).cash, 18 + price)
  await h(p, 'pause')
  await click(p, 'save')
  await close(p)
  await h(p, 'map')
  await h(p, 'visit:3')
  await click(p, 'trip:0')
  assert.equal((await state(p)).energy, 1)
  await h(p, 'build')
  await click(p, 'build:1')
  await click(p, 'move:1')
  await click(p, 'place:5', '#marks')
  assert.equal((await state(p)).slots[1], 5)
  await h(p, 'night')
  await click(p, 'night:0')
  await close(p)
  assert.equal((await state(p)).day, 2)
  await p.reload()
  await h(p, 'continue')
  await p.locator('.clock').waitFor()
  assert.match(await p.locator('.clock').innerText(), /第 2 天/)
  await h(p, 'night')
  await click(p, 'night:0')
  await p.locator('[data-a^="perk:"]').first().click()
  await close(p)
  assert.equal((await state(p)).perks.length, 1)
  await h(p, 'pause')
  await click(p, 'restore')
  await click(p, 'load')
  assert.equal((await state(p)).day, 1)
  await p.keyboard.press('Space')
  await p.waitForTimeout(90)
  assert.equal((await state(p)).sales, 2)
  await h(p, 'pause')
  await click(p, 'main')
  await h(p, 'confirmNew')
  await click(p, 'new')
  for (let i = 0; i < 10; i++) {
    const s = await state(p)
    if (s.mode === 'lost') break
    await h(p, 'night')
    await click(p, 'night:0')
    if ((await state(p)).mode === 'perk') await p.locator('[data-a^="perk:"]').first().click()
    if ((await state(p)).mode === 'open') await close(p)
  }
  assert.equal((await state(p)).mode, 'lost')
  await snap(p, 'ending')
  await click(p, 'new')
  assert.equal((await state(p)).day, 1)
  await p.close()
  console.log('offline file + sale + explore + construction + save + reload + perk + restore OK')
  const phone = await page(server, true)
  await snap(phone, 'phone-title')
  await phone.locator('[data-a="new"]').tap()
  await phone.waitForTimeout(2700)
  await snap(phone, 'phone2')
  await phone.locator('nav [data-a="deal"]').tap()
  await phone.locator('[data-a="deal:0"]').tap()
  assert.equal((await state(phone)).sales, 1)
  await phone.close()
  console.log('touch OK')
  const a = await page()
  await h(a, 'lobby')
  await a.fill('#nick', '店长')
  await click(a, 'create')
  await a.locator('[data-a="copy"]').waitFor()
  const code = (await a.locator('h2').innerText()).match(/\d{6}/)[0]
  await close(a)
  const guests = await Promise.all(
    [1, 2, 3].map(async (i) => {
      const g = await page()
      await h(g, 'lobby')
      await g.fill('#nick', '店员' + i)
      await g.fill('#joincode', code)
      await click(g, 'join')
      await g.locator('[data-a="copy"]').waitFor()
      await close(g)
      return g
    }),
  )
  const g = guests[0]
  assert.equal(await a.locator('[data-a="seats"]').textContent(), '4/4')
  await g.keyboard.down('ArrowLeft')
  await g.waitForTimeout(340)
  await g.keyboard.up('ArrowLeft')
  await a.waitForTimeout(2800)
  await snap(a, 'coop')
  await Promise.all([h(a, 'deal'), h(g, 'deal')])
  const value = Number((await a.locator('.demand .amount').textContent()).trim())
  await click(g, 'deal:0')
  await Promise.all([a, ...guests].map((k) => waitNumber(k, 0, value + 18)))
  await h(g, 'night')
  assert(await g.locator('[data-a="night:0"]').isDisabled())
  await close(g)
  await g.reload()
  await h(g, 'lobby')
  await click(g, 'join')
  await g.locator('[data-a="copy"]').waitFor()
  assert.equal(await number(g, 0), value + 18)
  await close(g)
  await h(a, 'night')
  await click(a, 'night:0')
  await Promise.all(
    [a, ...guests].map((k) =>
      k
        .locator('.clock strong')
        .getByText('第 2 天')
        .or(k.locator('.clock strong').filter({ hasText: '第 2 天' }))
        .first()
        .waitFor(),
    ),
  )
  console.log('4 players + shared order + role check + rejoin + shared night OK')
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
