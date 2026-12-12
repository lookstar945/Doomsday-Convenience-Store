import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
const release = process.argv.includes('--release')
const prefix = release ? 'dhs10:' : 'dhs9:'
const url = release ? 'http://127.0.0.1:4188/' : 'http://127.0.0.1:4186/'
const desktop = { width: 1360, height: 768 },
  phone = { width: 375, height: 812 },
  wide = { width: 844, height: 390 }
const offline = pathToFileURL(
  release ? '末日小卖部-万家灯火1.0.html' : '末日小卖部-灯火狂欢节试玩.html',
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
  page.setDefaultTimeout(21000)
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
  await p.screenshot({
    path: (release ? 'test-results/v10-fete-' : 'test-results/carnival-') + name + '.jpg',
    quality: 94,
  })
  const problem = await p
    .locator(
      '.content,.festival,.fe-key,.fe-medals,.fe-parade,.fe-race,.fe-items,.fe-ticket,.fe-paths,.fe-queue,.fe-bar,.fe-wing,.fe-price,.fe-prize,.fe-school,.fe-streak,.fe-summary,.duty-tags,.menu,.stats,.goalbar,.content .tabs,.find-mark,.lane-dock,.destination,.encounter-choices',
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

const hud = (p, id) => go(p, id, '#hud')
const panel = (p, id) => go(p, id, '#panels')
const tiny = { width: 320, height: 568 }
async function night(p) {
  await hud(p, 'night')
  await panel(p, 'night:0')
  if ((await key(p)).mode === 'perk') await p.locator('#panels [data-a^="perk:"]').first().click()
}
async function loadCampaign(p, s) {
  await p.evaluate(([s, name]) => localStorage.setItem(name, JSON.stringify(s)), [s, prefix + 'auto'])
  await p.reload()
  await go(p, 'continue')
}
async function layout() {
  const p = await open()
  await snap(p, 'title')
  await go(p, 'help')
  await panel(p, 'tab:9')
  await snap(p, 'guide')
  await close(p)
  await go(p, 'new')
  await snap(p, 'modes')
  for (const vp of [tiny, wide, phone]) {
    await p.setViewportSize(vp)
    await snap(p, 'modes' + vp.width)
  }
  await panel(p, 'startStore:0')
  for (const vp of [
    desktop,
    tiny,
    wide,
    phone,
    { width: 390, height: 700 },
    { width: 720, height: 390 },
    { width: 1024, height: 768 },
  ]) {
    await p.setViewportSize(vp)
    await snap(p, 'day' + vp.width)
    await p.keyboard.press('f')
    for (let i = 0; i < 5; i++) {
      if (i) await panel(p, 'tab:' + i)
      await snap(p, 'tab' + i + '-' + vp.width)
    }
    await close(p)
  }
  await p.setViewportSize(desktop)
  await hud(p, 'festival')
  await panel(p, 'openFete:0')
  for (const vp of [desktop, phone, tiny, wide]) {
    await p.setViewportSize(vp)
    await snap(p, 'rush' + vp.width)
  }
  await p.close()
  console.log(
    'Title, opening choices, guide, HUD and five tabs in seven viewport sizes, counter layouts OK',
  )
}
async function ingredient(p) {
  const n = Number(await p.locator('.fe-ticket.chosen .next em').innerText())
  assert.ok(n >= 1 && n <= 4)
  return n - 1
}
async function complete(p) {
  for (let k = 0; k < 120 && (await key(p)).carnival.rush; k++) {
    const i = await ingredient(p)
    if (k % 2) await p.keyboard.press('Digit' + (i + 1))
    else await el(p, 'mix:' + i).tap()
  }
  const s = await key(p)
  assert.equal(s.carnival.rush, undefined)
  assert.equal(s.carnival.last.served, s.carnival.last.limit)
  assert.equal(s.carnival.last.won, true)
  return s
}
async function first() {
  const p = await open()
  await go(p, 'new')
  await panel(p, 'startStore:0')
  const initial = await key(p)
  assert.equal(initial.carnival.guards, 1)
  await hud(p, 'festival')
  await panel(p, 'openFete:0')
  const wrong = ((await ingredient(p)) + 1) % 3
  await panel(p, 'mix:' + wrong)
  assert.equal((await key(p)).carnival.rush.errors, 1)
  await panel(p, 'counter:1')
  await p.keyboard.press('Digit' + (1 + (await ingredient(p))))
  const partial = await key(p)
  assert.equal(partial.carnival.rush.tickets[1].pos, 1)
  await p.reload()
  await go(p, 'continue')
  assert.deepEqual(await key(p), partial)
  await hud(p, 'festival')
  const done = await complete(p)
  assert.equal(done.carnival.last.errors, 1)
  assert.deepEqual(done.shelf, initial.shelf)
  assert.deepEqual(done.bag, initial.bag)
  await snap(p, 'reward')
  await panel(p, 'tab:2')
  await panel(p, 'redraw')
  const newOffer = (await key(p)).carnival.offers
  assert(newOffer.some((k) => !initial.carnival.offers.includes(k)))
  await panel(p, 'talent:' + newOffer[0])
  assert.equal((await key(p)).carnival.trained, 1)
  await panel(p, 'tab:1')
  const d = Number((await p.locator('.fe-guest small').innerText()).match(/第 (\d+) 天/)[1])
  await close(p)
  for (let j = 1; j < d; j++) {
    for (const i of [
      [1, 2],
      [3, 1],
      [2, 3],
    ][j - 1]) {
      await hud(p, 'map')
      await hud(p, 'visit:' + i)
      await panel(p, 'trip:0')
    }
    await night(p)
    await close(p)
  }
  await hud(p, 'festival')
  await snap(p, 'visitor')
  await p.locator('.fe-choices button:not(:disabled)').first().click()
  const choice = await key(p)
  assert.equal(choice.carnival.resolved, 1)
  await close(p)
  await p.reload()
  await go(p, 'continue')
  assert.deepEqual(await key(p), choice)
  await p.close()
  console.log(
    'First festival via keyboard and taps, mistake, resume midway, reward, redraw, train, guest and save OK',
  )
}

async function late() {
  const p = await open(offline)
  await go(p, 'new')
  await panel(p, 'startStore:3')
  const base = await key(p)
  assert.equal(base.hp, 4)
  const s = structuredClone(base)
  Object.assign(s, {
    day: 100,
    record: 99,
    bag: Array(15).fill(100),
    shelf: Array(15).fill(1),
    stock: Array(15).fill(3),
    cash: 20000,
    district: 6,
    hp: 6,
  })
  s.levels[4] = 3
  s.carnival.stars = 200
  await loadCampaign(p, s)
  await hud(p, 'festival')
  await panel(p, 'tab:3')
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) await panel(p, 'extend:' + i)
  const built = await key(p)
  assert.deepEqual(built.carnival.levels, [3, 3, 3])
  assert.equal(built.cash, 20000 - 3 * (110 + 800 + 2480))
  assert.equal(built.bag[2], 10)
  await snap(p, 'built')
  await panel(p, 'tab:4')
  await panel(p, 'relight')
  assert.equal((await key(p)).carnival.guards, 1)
  await panel(p, 'tab:0')
  await panel(p, 'openFete:1')
  const timed = await key(p),
    r = timed.carnival.rush
  assert.equal(r.seconds, 56)
  assert.equal(r.theme, 3)
  for (const vp of [desktop, tiny, wide]) {
    await p.setViewportSize(vp)
    await snap(p, 'final-' + vp.width)
  }
  await p.setViewportSize(desktop)
  await p.clock.setFixedTime(new Date(r.deadline + 1000))
  await p.locator('.fe-timeup').waitFor()
  await panel(p, 'cashFete')
  assert.equal((await key(p)).carnival.last.served, 0)
  await snap(p, 'timeout')
  await loadCampaign(p, built)
  await hud(p, 'festival')
  await panel(p, 'sponsor:1')
  for (const vp of [desktop, tiny, wide, phone]) {
    await p.setViewportSize(vp)
    await snap(p, 'parade' + vp.width)
  }
  await p.setViewportSize(desktop)
  await panel(p, 'openFete:0')
  await panel(p, 'counter:1')
  assert.equal(await p.locator('.fe-key').count(), 4)
  assert.equal((await key(p)).cash, built.cash - 960)
  for (const vp of [tiny, wide, phone]) {
    await p.setViewportSize(vp)
    await snap(p, 'reverse' + vp.width)
  }
  await p.setViewportSize(desktop)
  await snap(p, 'reverse')
  const done = await complete(p)
  assert.equal(done.carnival.last.errors, 0)
  assert.equal(done.carnival.last.earned, true)
  assert.equal(done.carnival.floats[done.carnival.last.float], 1)
  await panel(p, 'tab:4')
  await snap(p, 'record')
  await close(p)
  await night(p)
  assert.equal((await key(p)).mode, 'won')
  assert.match(await p.locator('#panels').innerText(), /灯火狂欢节/)
  await panel(p, 'endless')
  const more = await key(p)
  assert.equal(more.day, 101)
  assert.deepEqual(more.carnival.floats, done.carnival.floats)
  assert.equal(more.carnival.played, 1)
  await p.reload()
  await go(p, 'continue')
  assert.deepEqual(await key(p), more)
  await p.close()
  console.log(
    'Offline late-game fixtures, all wings, lantern, timed expiry, backwards orders, day 100 and endless save OK',
  )
}
async function legacy() {
  const old = pathToFileURL(
    release ? '末日小卖部-灯火狂欢节试玩.html' : '末日小卖部-长街商会试玩.html',
  ).href
  const oldKey = release ? 'dhs9:auto' : 'dhs8:auto'
  const p = await open(old)
  await go(p, 'new')
  if (release) await panel(p, 'startStore:1')
  const original = await p.evaluate((k) => localStorage.getItem(k), oldKey)
  assert.ok(original)
  await p.goto(offline)
  await p.locator('#title').waitFor()
  if (!(await el(p, 'importStory').count())) {
    await p.evaluate(([data, k]) => localStorage.setItem(k, data), [original, oldKey])
    await p.reload()
  }
  await go(p, 'importStory')
  const imported = await key(p)
  const { [release ? 'year' : 'carnival']: added, ...base } = imported
  assert.equal(added.start, 2)
  assert.deepEqual(base, JSON.parse(original))
  assert.equal(await p.evaluate((k) => localStorage.getItem(k), oldKey), original)
  await go(p, 'pause')
  await panel(p, 'main')
  await go(p, 'dailyMenu')
  await go(p, 'dailyNew')
  const daily = await key(p, 'daily')
  assert(daily.rail.daily)
  assert.equal(daily.carnival, undefined)
  assert.deepEqual(await key(p), imported)
  await p.close()
  console.log('Offline legacy shop copied unchanged, delayed activation and independent daily save OK')
}
async function team() {
  const host = await open()
  await go(host, 'lobby')
  await host.fill('#nick', '掌柜')
  await go(host, 'create')
  await panel(host, 'hostStore:1')
  await el(host, 'copy').waitFor()
  const code = (await host.locator('h2').innerText()).match(/[0-9]{6}/)[0]
  await close(host)
  const [helper, scout, baker] = await Promise.all(
    ['帮工', '远行', '烘焙'].map(async (name, i) => {
      const p = await open(url, [tiny, wide, phone][i])
      await go(p, 'lobby')
      await p.fill('#nick', name)
      await p.fill('#joincode', code)
      await go(p, 'join')
      await el(p, 'copy').waitFor()
      await close(p)
      return p
    }),
  )
  const players = [host, helper, scout, baker]
  if (release)
    await Promise.all(
      players.map(async (p) => {
        await hud(p, 'yearbook')
        await panel(p, 'tab:1')
        assert(await el(p, 'dispatchAid:1').isDisabled())
        await close(p)
      }),
    )
  await Promise.all(
    players.map(async (p) => {
      await hud(p, 'festival')
      assert.equal(await el(p, 'openFete:0').isEnabled(), p === host)
    }),
  )
  await panel(host, 'openFete:0')
  await Promise.all(
    players.map(async (p, i) => {
      await p.locator('.q4 .fe-ticket').first().waitFor()
      assert.equal(await p.locator('.q4 .fe-ticket').count(), 4)
      await p.waitForTimeout(950)
      await snap(p, 'team' + i)
    }),
  )
  await panel(helper, 'counter:0')
  await panel(host, 'mix:' + (await ingredient(host)))
  await helper.locator('.fe-ticket.chosen .picked').waitFor()
  await panel(helper, 'mix:' + (await ingredient(helper)))
  const relay = (p) => p.locator('.fe-streak').filter({ hasText: '接力 1' }).waitFor()
  await Promise.all(players.map(relay))
  await scout.reload()
  await go(scout, 'lobby')
  await go(scout, 'join')
  await el(scout, 'copy').waitFor()
  await close(scout)
  await hud(scout, 'festival')
  await relay(scout)
  await Promise.all(players.map((p) => close(p)))
  await hud(host, 'night')
  await panel(host, 'night:0')
  await host.locator('#panels').filter({ hasText: '灯花' }).waitFor()
  for (const p of players) assert.equal(await key(p), null)
  await Promise.all(players.map((p) => p.close()))
  console.log(
    'Four live clients, host permissions, shared order relay, reconnect, night settlement and save isolation OK',
  )
}
try {
  const tasks = { first, late, team, legacy, layout }
  for (const [name, play] of Object.entries(tasks))
    if (!process.env.ONLY || name === process.env.ONLY) await play()
  assert.deepEqual(errors, [])
} catch (e) {
  for (const [i, c] of browser.contexts().entries())
    await c
      .pages()[0]
      ?.screenshot({
        path: (release ? 'test-results/v10-error' : 'test-results/carnival-error') + i + '.jpg',
      })
  throw e
} finally {
  await browser.close()
}
