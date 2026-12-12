import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
const guild = process.argv.includes('--guild')
const voyage = guild || process.argv.includes('--voyage')
const workshop = voyage || process.argv.includes('--workshop')
const url = guild
  ? 'http://127.0.0.1:4184/'
  : voyage
    ? 'http://127.0.0.1:4182/'
    : workshop
      ? 'http://127.0.0.1:4180/'
      : 'http://127.0.0.1:4178/'
const output = guild
  ? 'test-results/guild-train-'
  : voyage
    ? 'test-results/voyage-train-'
    : workshop
      ? 'test-results/workshop-train-'
      : 'test-results/express-'
const lastKey = guild ? 'dhs7:auto' : voyage ? 'dhs6:auto' : workshop ? 'dhs5:auto' : 'dhs4:auto'
const desktop = { width: 1360, height: 768 },
  phone = { width: 375, height: 812 },
  wide = { width: 844, height: 390 }
const old = pathToFileURL(
  guild
    ? '末日小卖部-四季远行试玩.html'
    : voyage
      ? '末日小卖部-灯火工坊试玩.html'
      : workshop
        ? '末日小卖部-雪夜专列试玩.html'
        : '末日小卖部-街巷寻宝试玩.html',
).href
const offline = pathToFileURL(
  guild
    ? '末日小卖部-长街商会试玩.html'
    : voyage
      ? '末日小卖部-四季远行试玩.html'
      : workshop
        ? '末日小卖部-灯火工坊试玩.html'
        : '末日小卖部-雪夜专列试玩.html',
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
const key = (p, id = 'daily') =>
  p.evaluate(
    (k) => JSON.parse(localStorage.getItem(k)),
    (guild ? 'dhs8:' : voyage ? 'dhs7:' : workshop ? 'dhs6:' : 'dhs5:') + id,
  )
const close = (p) => go(p, 'close', '#panels')
async function snap(p, name) {
  await p.waitForTimeout(250)
  await p.screenshot({ path: output + name + '.jpg', quality: 94 })
  const problem = await p
    .locator(
      '.manifest,.rail-panel .content,.duty-tags,.halt,.menu,.dispatch-buttons,.stats,.goalbar,.rail-intro .content',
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
  await go(p, 'journal', '#hud')
  await go(p, 'express', '#panels')
  await snap(p, 'schedule')
  await close(p)
  await go(p, 'pause')
  await go(p, 'save')
  await go(p, 'main', '#panels')
  const original = await key(p, 'auto')
  await go(p, 'dailyMenu')
  await snap(p, 'intro')
  await go(p, 'dailyNew')
  await snap(p, 'map')
  for (const v of [phone, wide, { width: 320, height: 568 }]) {
    await p.setViewportSize(v)
    await el(p, 'station:0').tap()
    await snap(p, 'route' + v.width)
    await close(p)
    await snap(p, 'shop' + v.width)
    await go(p, 'express', '#hud')
  }
  await p.setViewportSize(desktop)
  await go(p, 'station:1')
  await snap(p, 'choice')
  const station = p.locator('.now').filter({ hasText: '1户' }).first()
  await station.click()
  await p.locator('[data-a^="ride:"]').click()
  await snap(p, 'first')
  const state = await key(p)
  assert.equal(state.rail.boarded, 1)
  await p.reload()
  await go(p, 'dailyMenu')
  await go(p, 'replaceDaily')
  await go(p, 'dailyMenu', '#panels')
  await go(p, 'dailyResume')
  assert.deepEqual(await key(p), state)
  assert.deepEqual(await key(p, 'auto'), original)
  assert.deepEqual(await key(p, 'manual'), original)
  await p.close()
  console.log('Title, train routes, touch, campaign isolation and resume OK')
}

async function journey() {
  const p = await open(old)
  await go(p, 'new')
  await go(p, 'jobs', '#hud')
  await go(p, 'job:3')
  await close(p)
  const previous = await p.evaluate((k) => localStorage.getItem(k), lastKey)
  assert(previous)
  await p.clock.setFixedTime(new Date('2026-12-12T04:00:00Z'))
  await p.goto(offline)
  await p.locator('#title').waitFor()
  if (!(await el(p, 'importStory').count())) {
    await p.evaluate(([k, data]) => localStorage.setItem(k, data), [lastKey, previous])
    await p.reload()
  }
  await go(p, 'importStory')
  const imported = await key(p, 'auto')
  const base = structuredClone(imported)
  const added = guild ? 'guild' : voyage ? 'voyage' : workshop ? 'workshop' : 'rail'
  assert(base[added])
  delete base[added]
  assert.deepEqual(base, JSON.parse(previous))
  await go(p, 'pause')
  await go(p, 'main', '#panels')
  await go(p, 'dailyMenu')
  await go(p, 'dailyNew')
  await snap(p, 'today')
  await close(p)
  const hud = (id) => go(p, id, '#hud'),
    panel = (id) => go(p, id, '#panels')
  for (let k = 0; k < 5; k++) {
    assert.equal((await key(p)).day, 96 + k)
    assert.equal((await key(p)).workshop, undefined)
    assert.equal((await key(p)).voyage, undefined)
    assert.equal((await key(p)).guild, undefined)
    await hud('jobs')
    if (!k) await panel('job:3')
    await panel('source:' + [0, 2, 0, 2, 0][k])
    await close(p)
    for (const place of [1, 2, 3]) {
      await hud('map')
      await hud('visit:' + place)
      await panel('trip:0')
    }
    if (k === 1) {
      await hud('crew')
      await panel('cat')
      await panel('cat:0')
    }
    for (let t = 0; t < [3, 2, 2, 4, 0][k]; t++) {
      await hud('deal')
      if (await el(p, 'prepare', '#panels').count()) {
        if (!k) await snap(p, 'prepare')
        await panel('prepare')
      }
      await panel('deal:' + (k === 2 && !t ? 2 : 0))
    }
    if (k < 4) {
      const id = [1, 4, 7, 11][k]
      await hud('express')
      await panel('station:' + id)
      assert(await el(p, 'ride:' + id).isEnabled())
      if (k === 2) await snap(p, 'connect')
      await panel('ride:' + id)
      assert.equal((await key(p)).rail.boarded, (k + 1) * 3)
      if (k === 3) await snap(p, 'arrived')
      await close(p)
    }
    if (k === 2) {
      await hud('stock')
      await panel('tab:0')
      for (const id of [0, 0, 0, 0, 0, 2]) await panel('buy:' + id)
      await close(p)
    }
    await hud('night')
    if (k === 2) await snap(p, 'storm')
    await panel('night:0')
    if ((await key(p)).mode === 'perk') await p.locator('#panels [data-a^="perk:"]').first().click()
    if (k < 4) await close(p)
  }
  const s = await key(p)
  assert.equal(s.mode, 'won')
  assert.equal(s.hp, 4)
  assert.deepEqual(s.rail.path, [1, 4, 7, 11])
  assert.equal(await key(p, 'best-20261212'), 2450)
  assert.match(await p.locator('#panels').innerText(), /满载而归/)
  await snap(p, 'victory')
  await p.setViewportSize(phone)
  await snap(p, 'victory-phone')
  await panel('dailyAgain')
  assert.equal((await key(p)).rail.boarded, 0)
  assert.equal((await key(p)).seed, s.seed)
  assert.deepEqual(await key(p, 'auto'), imported)
  assert.equal(await p.evaluate((k) => localStorage.getItem(k), lastKey), previous)
  await close(p)
  for (let k = 0; k < 3; k++) {
    await hud('night')
    await panel('night:0')
    if ((await key(p)).mode === 'lost') break
    await close(p)
  }
  assert.equal((await key(p)).mode, 'lost')
  assert.equal(await key(p, 'best-20261212'), 2450)
  await snap(p, 'lost')
  await p.close()
  console.log(
    'Offline, previous edition copy, days 96–100 via controls, 12 families, score, replay and loss OK',
  )
}

async function team() {
  const host = await open(),
    ps = [host]
  await go(host, 'lobby')
  await host.fill('#nick', '车长')
  await go(host, 'createDaily')
  await el(host, 'copy').waitFor()
  const code = (await host.locator('h2').innerText()).match(/[0-9]{6}/)[0]
  await close(host)
  const others = await Promise.all(
    ['小林', '小江', '阿春'].map(async (name, i) => {
      const p = await open(url, i === 1 ? phone : desktop)
      await go(p, 'lobby')
      await p.fill('#nick', name)
      await p.fill('#joincode', code)
      await go(p, 'join')
      await el(p, 'copy').waitFor()
      await close(p)
      return p
    }),
  )
  ps.push(...others)
  const [clerk, buyer, guest] = others
  await Promise.all(
    ps.map(async (p) => {
      assert.match(await p.locator('.clock strong').innerText(), /第 96 天/)
      await go(p, 'express', '#hud')
      await p.locator('.now').filter({ hasText: '2户' }).first().click()
    }),
  )
  const quote = await host.locator('.manifest').innerText()
  const route = await host.locator('.halt.focus').getAttribute('data-a')
  const i = route.split(':')[1]
  for (let k = 0; k < others.length; k++) {
    const p = others[k]
    assert.equal(await p.locator('[data-a^="ride:"]').count(), 0)
    await go(p, 'suggest:' + i)
    await host
      .locator('.halt.focus b')
      .filter({ hasText: k + 1 + '票' })
      .waitFor()
  }
  await snap(host, 'team')
  await snap(buyer, 'team-phone')
  assert.match(quote, /车费 24 币/)
  await go(host, 'ride:' + i)
  await Promise.all(
    ps.map(async (p) => {
      await p.locator('.train-art').filter({ hasText: '今日已发车' }).waitFor()
      assert.equal(await p.locator('.halt.taken').count(), 1)
      assert.equal(await p.locator('.halt b').count(), 0)
      await close(p)
      assert.equal(await p.locator('.stats b').first().innerText(), '24')
    }),
  )
  await guest.reload()
  await go(guest, 'lobby')
  await go(guest, 'join')
  await el(guest, 'copy').waitFor()
  await close(guest)
  assert.equal(await el(guest, 'express', '#hud').innerText(), '专列 1/4')
  await go(clerk, 'deal', '#hud')
  await go(clerk, 'deal:0', '#panels')
  await host.locator('.ribbon').filter({ hasText: '1/7' }).waitFor()
  await go(clerk, 'deal', '#hud')
  if (
    (await el(clerk, 'prepare', '#panels').count()) &&
    (await el(clerk, 'prepare', '#panels').isEnabled())
  ) {
    await go(clerk, 'prepare', '#panels')
    await el(clerk, 'deal:0', '#panels').filter({ visible: true }).waitFor()
    await go(clerk, 'deal:0', '#panels')
    await host.locator('.ribbon').filter({ hasText: '2/7' }).waitFor()
  }
  await go(buyer, 'night', '#hud')
  assert(await el(buyer, 'night:0').isDisabled())
  await go(host, 'night', '#hud')
  await go(host, 'night:0')
  await Promise.all(
    ps.map(async (p) => {
      await p.locator('.clock strong').filter({ hasText: '第 97 天' }).waitFor()
      assert.equal(await key(p), null)
      await p.close()
    }),
  )
  console.log('Four-player suggestions, host dispatch, shared orders, reconnect and night OK')
}
try {
  if (!process.env.ONLY || process.env.ONLY === 'team') await team()
  if (!process.env.ONLY || process.env.ONLY === 'layout') await layout()
  if (!process.env.ONLY || process.env.ONLY === 'journey') await journey()
  assert.deepEqual(errors, [])
} catch (e) {
  for (const [i, c] of browser.contexts().entries())
    await c.pages()[0]?.screenshot({ path: output + 'error' + i + '.jpg' })
  throw e
} finally {
  await browser.close()
}
