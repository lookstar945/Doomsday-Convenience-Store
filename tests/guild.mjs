import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
const release = process.argv.includes('--release')
const carnival = release || process.argv.includes('--carnival')
const url = release
  ? 'http://127.0.0.1:4188/'
  : carnival
    ? 'http://127.0.0.1:4186/'
    : 'http://127.0.0.1:4184/'
const prefix = release ? 'dhs10:' : carnival ? 'dhs9:' : 'dhs8:'
const desktop = { width: 1360, height: 768 },
  phone = { width: 375, height: 812 },
  wide = { width: 844, height: 390 }
const offline = pathToFileURL(
  release
    ? '末日小卖部-万家灯火1.0.html'
    : carnival
      ? '末日小卖部-灯火狂欢节试玩.html'
      : '末日小卖部-长街商会试玩.html',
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
const go = async (p, id, root) => {
  await el(p, id, root).click()
  if (carnival && id === 'new') await el(p, 'startStore:1').click()
  if (carnival && id === 'create') await el(p, 'hostStore:1').click()
}
const key = (p, id = 'auto') => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), prefix + id)
const close = (p) => go(p, 'close', '#panels')
async function snap(p, name) {
  await p.waitForTimeout(250)
  await p.screenshot({
    path:
      (release
        ? 'test-results/v10-guild-'
        : carnival
          ? 'test-results/carnival-guild-'
          : 'test-results/guild-') +
      name +
      '.jpg',
    quality: 94,
  })
  const problem = await p
    .locator(
      '.content,.g-duel,.g-price,.guild-panel,.g-duels,.g-moves,.g-play,.g-wish,.g-history,.g-rule,.g-marquee,.g-aid,.duty-tags,.menu,.stats,.goalbar,.content .tabs,.find-mark,.lane-dock,.destination,.encounter-choices',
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
  await panel(p, 'tab:8')
  await snap(p, 'guide')
  await close(p)
  await go(p, 'new')
  await snap(p, 'opening')
  await p.keyboard.press('h')
  await snap(p, 'board')
  for (const t of [1, 2, 3]) {
    await panel(p, 'tab:' + t)
    await snap(p, 'tab' + t)
  }
  await close(p)
  for (const vp of [
    phone,
    wide,
    tiny,
    { width: 390, height: 700 },
    { width: 720, height: 390 },
    { width: 1024, height: 768 },
  ]) {
    await p.setViewportSize(vp)
    await snap(p, 'hud' + vp.width)
    await hud(p, 'guild')
    for (const t of [0, 1, 2, 3]) {
      if (t) await panel(p, 'tab:' + t)
      await snap(p, 'tab' + t + '-' + vp.width)
    }
    await close(p)
  }
  await p.close()
  console.log('Seven viewport sizes, four tabs, hotkey, guide OK')
}

async function first() {
  const p = await open()
  await go(p, 'new')
  await hud(p, 'quick')
  await hud(p, 'quick')
  assert.equal((await key(p)).sold, 2)
  for (let d = 1; d <= 5; d++) {
    for (const i of [
      [1, 2],
      [3, 1],
      [2, 3],
      [1, 2],
      [3, 1],
    ][d - 1]) {
      await hud(p, 'map')
      await hud(p, 'visit:' + i)
      await panel(p, 'trip:0')
    }
    await hud(p, 'guild')
    let street = d % 2 ? 1 : 2
    if (d === 5) {
      // Factor in the rival's announced move, including its stronger fifth-night push.
      const g = (await key(p)).guild
      const missing = g.theirs.map(
        (score, k) => score + (k === g.plan.street ? g.plan.points : 0) - g.ours[k],
      )
      street = [1, 2, 0].find((k) => missing[k] >= 0 && missing[k] < 3)
      assert.notEqual(street, undefined)
    }
    await panel(p, 'districtPick:' + street)
    if (d === 1) {
      await panel(p, 'recipe:1')
      await panel(p, 'guild:0')
      assert.match(await el(p, 'districtPick:1').getAttribute('class'), /chosen/)
    }
    if (d === 5) {
      assert.match(await el(p, 'compete:1').innerText(), /可赢下本轮/)
      await snap(p, 'final-round')
    }
    await panel(p, 'compete:' + (d === 1 ? 0 : 1))
    const s = await key(p)
    assert.equal(s.day, d)
    assert.equal(s.guild.move.street, street)
    assert.equal(s.guild.move.points, d === 1 ? 2 : 3)
    await snap(p, 'moved' + d)
    if (d === 1) {
      await panel(p, 'tab:1')
      await snap(p, 'prices')
      await p.reload()
      await go(p, 'continue')
      assert.deepEqual(await key(p), s)
    } else await close(p)
    await night(p)
    if (d === 5) await snap(p, 'result')
    await close(p)
  }
  const n = await key(p)
  assert.equal(n.guild.fairs, 1)
  assert.equal(n.guild.pins, 1)
  assert.equal(n.guild.victories[0], 1)
  assert.equal(await key(p, 'pins'), 1)
  await hud(p, 'guild')
  await panel(p, 'tab:2')
  await snap(p, 'earned')
  await close(p)
  await go(p, 'pause')
  await panel(p, 'main')
  await go(p, 'confirmNew')
  await panel(p, 'new')
  assert.equal((await key(p)).guild.pins, 0)
  await hud(p, 'guild')
  await panel(p, 'tab:2')
  await p.locator('.g-pin.acquired').filter({ hasText: '往期珍藏' }).waitFor()
  await p.close()
  console.log(
    'First five days, supplies, free move, forecast, reload, settlement, medal and cabinet in new game OK',
  )
}
async function team() {
  const host = await open()
  await go(host, 'lobby')
  await host.fill('#nick', '掌柜')
  await go(host, 'create')
  await el(host, 'copy').waitFor()
  const code = (await host.locator('h2').innerText()).match(/[0-9]{6}/)[0]
  await close(host)
  const [baker, helper, scout] = await Promise.all(
    ['烘焙', '帮工', '学徒'].map(async (name, i) => {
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
  const players = [host, baker, helper, scout]
  await Promise.all(
    players.map(async (p) => {
      await hud(p, 'guild')
      assert.equal(await el(p, 'compete:1').isEnabled(), p === host)
    }),
  )
  await panel(helper, 'districtPick:2')
  await panel(helper, 'guildVote:2')
  await host.locator('.g-votes').filter({ hasText: '帮工选茶花里' }).waitFor()
  await snap(helper, 'guest')
  await panel(host, 'districtPick:2')
  await close(baker)
  await hud(baker, 'workshop')
  await panel(baker, 'recipe:0')
  await panel(baker, 'craft:0')
  await host.locator('.g-play:not(:disabled)').filter({ hasText: '联展' }).waitFor()
  await panel(host, 'compete:3')
  await close(baker)
  await hud(baker, 'guild')
  await Promise.all(players.map((p) => p.locator('.g-confirm').filter({ hasText: '联展' }).waitFor()))
  await scout.reload()
  await go(scout, 'lobby')
  await go(scout, 'join')
  await el(scout, 'copy').waitFor()
  await close(scout)
  await hud(scout, 'guild')
  await scout.locator('.g-confirm').filter({ hasText: '茶花里' }).waitFor()
  await snap(scout, 'rejoined')
  await Promise.all(players.map((p) => close(p)))
  await hud(host, 'night')
  await panel(host, 'night:0')
  await Promise.all(
    players.map(async (p) => {
      await p.locator('.clock strong').filter({ hasText: '第 2 天' }).waitFor()
      await close(p)
      await hud(p, 'guild')
      await el(p, 'districtPick:2').filter({ hasText: '领先 5' }).waitFor()
      assert.equal(await key(p), null)
      assert.equal(await key(p, 'pins'), null)
      await p.close()
    }),
  )
  console.log(
    'Four sessions, host authorization, suggestion, shared production and exhibit, reconnect and scores OK',
  )
}
async function late() {
  const p = await open(offline)
  await go(p, 'new')
  const initial = await key(p)
  const fill = (s, day, length) => {
    Object.assign(s, {
      day,
      record: day - 1,
      bag: Array(length).fill(100),
      shelf: Array(length).fill(1),
      stock: Array(length).fill(2),
      hp: 6,
      cash: 4000,
      rep: 10,
      district: 6,
    })
    s.levels[4] = 3
  }
  fill(initial, 11, 9)
  await loadCampaign(p, initial)
  for (let d = 11; d <= 13; d++) {
    await night(p)
    await close(p)
    if ((await el(p, 'guild', '#hud').innerText()).includes('救急')) break
  }
  const urgent = await key(p)
  assert.ok(urgent.day >= 12 && urgent.day <= 14)
  await hud(p, 'guild')
  await p.locator('.g-alert.urgent').waitFor()
  for (const vp of [desktop, phone, tiny]) {
    await p.setViewportSize(vp)
    await snap(p, 'urgent-' + vp.width)
  }
  await panel(p, 'guildAid:1')
  const aided = await key(p)
  assert.equal(aided.guild.aided, true)
  assert.equal(aided.guild.rescues, 1)
  assert.equal(aided.cash, urgent.cash - 40)
  assert.equal(aided.rep, urgent.rep + 3)
  assert.equal(aided.guild.move, undefined)
  await panel(p, 'tab:0')
  await panel(p, 'compete:2')
  await snap(p, 'relief')
  const s = await key(p)
  assert.equal(s.guild.move.method, 2)
  fill(s, 100, 15)
  Object.assign(s.guild, {
    ours: [14, 10, 13],
    theirs: [9, 10, 12],
    plan: { street: 0, points: 5 },
    victories: [6, 6, 6],
    pins: 511,
    fairs: 19,
    exhibits: 8,
    rescues: 10,
    booths: 0,
    exhibited: false,
    aided: false,
  })
  delete s.guild.move
  await loadCampaign(p, s)
  await hud(p, 'guild')
  await snap(p, 'late-small')
  assert.match(await el(p, 'districtPick:0').innerText(), /将被追平/)
  assert.match(await el(p, 'compete:2').innerText(), /可赢下本轮/)
  await panel(p, 'districtPick:2')
  assert.match(await el(p, 'compete:2').innerText(), /还差 1 条街/)
  await p.setViewportSize(desktop)
  await snap(p, 'late')
  await panel(p, 'tab:2')
  await snap(p, 'cabinet')
  await panel(p, 'tab:3')
  await panel(p, 'future:0')
  assert.equal((await key(p)).guild.future, 0)
  await panel(p, 'future:2')
  await snap(p, 'wishes')
  await close(p)
  await night(p)
  const end = await key(p)
  assert.equal(end.mode, 'won')
  assert.equal(end.guild.sealed, 2)
  assert.match(await p.locator('.g-end').innerText(), /百工灯会/)
  await snap(p, 'ending')
  await go(p, 'endless')
  const more = await key(p)
  assert.equal(more.day, 101)
  assert.equal(more.guild.fairs, 20)
  assert.equal(more.guild.sealed, 2)
  await p.reload()
  await go(p, 'continue')
  assert.deepEqual(await key(p), more)
  const last = structuredClone(s)
  Object.assign(last.guild, { victories: [4, 4, 3], pins: 219, ours: [15, 10, 13], future: -1 })
  await loadCampaign(p, last)
  await hud(p, 'night')
  assert.match(await p.locator('#panels').innerText(), /百日心愿 · 三街掌柜/)
  await panel(p, 'night:0')
  assert.equal((await key(p)).guild.sealed, 0)
  await p.close()
  console.log(
    'Offline fixtures, emergency, independent action, fifth night tie forecast, cabinet, chosen ending and endless save OK',
  )
}
try {
  const tasks = { first, team, layout, late }
  for (const [name, doIt] of Object.entries(tasks))
    if (!process.env.ONLY || process.env.ONLY === name) await doIt()
  assert.deepEqual(errors, [])
} catch (e) {
  for (const [i, c] of browser.contexts().entries())
    await c.pages()[0]?.screenshot({ path: 'test-results/guild-error' + i + '.jpg' })
  throw e
} finally {
  await browser.close()
}
