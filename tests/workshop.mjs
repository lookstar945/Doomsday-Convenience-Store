import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
const guild = process.argv.includes('--guild')
const voyage = guild || process.argv.includes('--voyage')
const output = guild
  ? 'test-results/guild-shop-'
  : voyage
    ? 'test-results/voyage-shop-'
    : 'test-results/workshop-'
const prefix = guild ? 'dhs8:' : voyage ? 'dhs7:' : 'dhs6:'
const url = guild ? 'http://127.0.0.1:4184/' : voyage ? 'http://127.0.0.1:4182/' : 'http://127.0.0.1:4180/'
const desktop = { width: 1360, height: 768 },
  phone = { width: 375, height: 812 },
  wide = { width: 844, height: 390 }
const offline = pathToFileURL(
  guild
    ? '末日小卖部-长街商会试玩.html'
    : voyage
      ? '末日小卖部-四季远行试玩.html'
      : '末日小卖部-灯火工坊试玩.html',
).href
const browser = await chromium.launch(),
  errors = []
mkdirSync('test-results', { recursive: true })
const open = async (where = url, viewport = desktop) => {
  const page = await browser.newPage({ viewport, hasTouch: true })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  page.setDefaultTimeout(12000)
  if (where.startsWith('file:')) await page.context().setOffline(true)
  await page.goto(where)
  await page.locator('#title').waitFor()
  return page
}
const el = (p, id, root = '') => p.locator(root + ' [data-a="' + id + '"]').first()
const go = (p, id, root) => el(p, id, root).click()
const key = (p, id = 'auto') => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), prefix + id)
const close = (p) => go(p, 'close', '#panels')
async function snap(p, name) {
  await p.waitForTimeout(250)
  await p.screenshot({ path: output + name + '.jpg', quality: 94 })
  const problem = await p
    .locator(
      '.mill .content,.formula,.ticket,.mill-grid,.mill-card,.mill-studio,.mill-actions,.duty-tags,.menu,.stats,.goalbar,.content .tabs',
    )
    .evaluateAll((list) =>
      list
        .filter((e) => {
          const b = e.getBoundingClientRect()
          return (
            b.width > 0 && (e.scrollWidth > e.clientWidth + 3 || b.left < -1 || b.right > innerWidth + 1)
          )
        })
        .map((e) => [e.className, e.scrollWidth, e.clientWidth]),
    )
  assert.deepEqual(problem, [], name + JSON.stringify(problem))
}

async function layout() {
  const p = await open()
  await snap(p, 'title')
  await go(p, 'new')
  await snap(p, 'day1')
  await p.keyboard.press('b')
  await snap(p, 'bench')
  await go(p, 'tab:1')
  await snap(p, 'orders')
  await go(p, 'tab:3')
  await snap(p, 'routes')
  for (const v of [phone, wide, { width: 320, height: 568 }, { width: 390, height: 700 }]) {
    await p.setViewportSize(v)
    await close(p)
    await snap(p, 'hud' + v.width)
    await go(p, 'workshop', '#hud')
    await snap(p, 'bench' + v.width)
    for (const k of [1, 2, 3]) {
      await go(p, 'tab:' + k)
      await snap(p, 'tab' + k + '-' + v.width)
    }
  }
  await p.setViewportSize(desktop)
  await go(p, 'route:1')
  await go(p, 'tab:1')
  await go(p, 'acceptOrder:0')
  await go(p, 'recipe:0')
  await go(p, 'craft:0')
  assert(await el(p, 'retail:0').isDisabled())
  await snap(p, 'packed')
  const previous = await key(p)
  await close(p)
  await snap(p, 'display')
  await p.mouse.click((1360 * 584) / 1600, (768 * 221) / 900)
  await el(p, 'craft:0', '#panels').waitFor()
  await p.reload()
  await go(p, 'continue')
  assert.deepEqual(await key(p), previous)
  await go(p, 'night', '#hud')
  await snap(p, 'due')
  await go(p, 'workshop:1', '#panels')
  await go(p, 'deliver:0')
  const now = await key(p)
  assert.equal(now.workshop.filled, 1)
  assert.equal(now.cash, 39)
  await go(p, 'tab:0')
  await go(p, 'recipe:1')
  await go(p, 'craft:1')
  const want = Number((await p.locator('.mill-pay span').first().innerText()).match(/\d+/)[0])
  await go(p, 'retail:1')
  assert.equal((await key(p)).cash, 39 + want)
  assert(await el(p, 'craft:1').isDisabled())
  await go(p, 'buy:2')
  await go(p, 'buy:2')
  await go(p, 'craft:1')
  await go(p, 'tab:2')
  await snap(p, 'market')
  await close(p)
  await go(p, 'night', '#hud')
  await go(p, 'night:0')
  await snap(p, 'report')
  assert.equal((await key(p)).workshop.stock[1], 1)
  await p.close()
  console.log('Campaign layout, production, order, reload, restock and night OK')
}

async function festival() {
  // Fixture only. Check the fully stocked shop with a train and neighbourhood crisis at the same time.
  const p = await open(offline)
  await go(p, 'new')
  const s = await key(p)
  s.day = 45
  s.cash = 23074
  s.rep = 678
  s.bag = Array(15).fill(142)
  s.stock = Array(15).fill(2)
  s.shelf = Array(15).fill(2)
  s.rail.start = 43
  s.workshop.stamps = 255
  s.workshop.filled = 19
  s.workshop.stock = [1, 1, 0, 0, 0, 0, 0, 0]
  s.workshop.crafted = 30
  s.workshop.level = 2
  s.levels = [2, 2, 2, 2, 3]
  s.district = 6
  await p.evaluate(([k, data]) => localStorage.setItem(k, JSON.stringify(data)), [prefix + 'auto', s])
  await p.reload()
  await go(p, 'continue')
  await snap(p, 'late')
  for (const v of [desktop, phone, wide, { width: 320, height: 568 }]) {
    await p.setViewportSize(v)
    await snap(p, 'late' + v.width)
    await go(p, 'workshop', '#hud')
    await go(p, 'recipe:6')
    await snap(p, 'tea' + v.width)
    await go(p, 'tab:2')
    await snap(p, 'quotes' + v.width)
    await go(p, 'tab:1')
    await snap(p, 'festival' + v.width)
    await close(p)
  }
  await p.setViewportSize(desktop)
  await go(p, 'workshop', '#hud')
  await go(p, 'tab:3')
  await go(p, 'route:1')
  await go(p, 'tab:1')
  await go(p, 'acceptOrder:2')
  const ticket = (await key(p)).workshop.ticket
  assert.equal(ticket.needs.length, 3)
  for (const [i, n] of ticket.needs) {
    await go(p, 'tab:0')
    await go(p, 'recipe:' + i)
    while ((await key(p)).workshop.stock[i] < n) {
      if (await el(p, 'craft:' + i).isDisabled()) {
        await close(p)
        await go(p, 'night', '#hud')
        await go(p, 'night:0', '#panels')
        if ((await key(p)).mode === 'perk') await p.locator('#panels [data-a^="perk:"]').first().click()
        await close(p)
        await go(p, 'workshop:1', '#hud')
        await go(p, 'recipe:' + i)
      }
      await go(p, 'craft:' + i)
    }
  }
  await go(p, 'deliver:2')
  const next = await key(p)
  assert.equal(next.cash, s.cash + ticket.coins)
  assert.equal(next.workshop.filled, 20)
  await p.reload()
  await go(p, 'continue')
  assert.deepEqual(await key(p), next)
  await p.close()
  console.log('Offline fixture, all 8 goods, crisis/rail HUD, night market and autosave OK')
}

async function team() {
  const host = await open()
  await go(host, 'lobby')
  await host.fill('#nick', '店主')
  await go(host, 'create')
  await el(host, 'copy').waitFor()
  const code = (await host.locator('h2').innerText()).match(/[0-9]{6}/)[0]
  await close(host)
  const [maker, seller, driver] = await Promise.all(
    ['手作', '销售', '货车'].map(async (name, k) => {
      const p = await open(url, k === 1 ? phone : desktop)
      await go(p, 'lobby')
      await p.fill('#nick', name)
      await p.fill('#joincode', code)
      await go(p, 'join')
      await el(p, 'copy').waitFor()
      await close(p)
      return p
    }),
  )
  const pages = [host, maker, seller, driver]
  await Promise.all(
    pages.map(async (p) => {
      await go(p, 'workshop', '#hud')
      await go(p, 'tab:3')
      assert.equal(await el(p, 'route:0').isEnabled(), p === host)
    }),
  )
  await go(host, 'route:0')
  await Promise.all(
    pages.map(async (p) => {
      await p.locator('.route-short').filter({ hasText: '赶集商人' }).waitFor()
      await go(p, 'tab:1')
      assert.equal(await el(p, 'acceptOrder:0').isEnabled(), p === host)
    }),
  )
  await go(host, 'acceptOrder:0')
  await Promise.all(pages.map((p) => p.locator('.mill-due').filter({ hasText: '已锁价' }).waitFor()))
  await go(maker, 'recipe:0')
  await go(maker, 'craft:0')
  await el(seller, 'deliver:0').waitFor()
  await snap(seller, 'team-order')
  await go(seller, 'deliver:0')
  await host.locator('.mill-complete').waitFor()
  await driver.reload()
  await go(driver, 'lobby')
  await go(driver, 'join')
  await el(driver, 'copy').waitFor()
  await close(driver)
  await go(driver, 'workshop', '#hud')
  await driver.locator('.mill-banner').filter({ hasText: '39 币' }).waitFor()
  await go(maker, 'recipe:1')
  await go(maker, 'craft:1')
  await go(seller, 'tab:0')
  await go(seller, 'recipe:1')
  await go(seller, 'retail:1')
  await el(driver, 'freight:2').waitFor()
  await snap(seller, 'team-freight')
  const before = Number(await driver.locator('.stats b').first().innerText())
  await go(driver, 'freight:2')
  await Promise.all(
    pages.map(async (p) => {
      await p
        .locator('.stats b')
        .first()
        .filter({ hasText: String(before - 24) })
        .waitFor()
      assert.equal(await p.locator('.stats b').nth(3).innerText(), '2')
      await close(p)
      await go(p, 'night', '#hud')
      assert.equal(await el(p, 'night:0').isEnabled(), p === host)
    }),
  )
  await go(host, 'night:0')
  await Promise.all(
    pages.map(async (p) => {
      await p.locator('.clock strong').filter({ hasText: '第 2 天' }).waitFor()
      assert.equal(await key(p), null)
      await p.close()
    }),
  )
  console.log('Four-player contract, crafting, delivery, shared freight, rejoin, next day OK')
}
try {
  if (!process.env.ONLY || process.env.ONLY === 'festival') await festival()
  if (!process.env.ONLY || process.env.ONLY === 'team') await team()
  if (!process.env.ONLY || process.env.ONLY === 'layout') await layout()
  assert.deepEqual(errors, [])
} catch (e) {
  for (const [i, c] of browser.contexts().entries())
    await c.pages()[0]?.screenshot({ path: output + 'error' + i + '.jpg' })
  throw e
} finally {
  await browser.close()
}
