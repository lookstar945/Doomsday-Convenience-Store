import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
const guild = process.argv.includes('--guild')
const prefix = guild ? 'dhs8:' : 'dhs7:'
const output = guild ? 'test-results/guild-voyage-' : 'test-results/voyage-'
const url = guild ? 'http://127.0.0.1:4184/' : 'http://127.0.0.1:4182/'
const desktop = { width: 1360, height: 768 },
  phone = { width: 375, height: 812 },
  wide = { width: 844, height: 390 }
const offline = pathToFileURL(guild ? '末日小卖部-长街商会试玩.html' : '末日小卖部-四季远行试玩.html').href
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
  await p.screenshot({ path: output + name + '.jpg', quality: 94 })
  const problem = await p
    .locator(
      '.content,.route-loot,.road-dialog,.duty-tags,.menu,.stats,.goalbar,.content .tabs,.find-mark,.lane-dock,.destination,.encounter-choices',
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
async function pick(p, i) {
  await go(p, 'reach:' + i)
  await el(p, 'drop:' + i).waitFor()
}
async function night(p) {
  await hud(p, 'night')
  await panel(p, 'night:0')
  if ((await key(p)).mode === 'perk') await p.locator('#panels [data-a^="perk:"]').first().click()
}
async function first() {
  const p = await open()
  await snap(p, 'title')
  await go(p, 'new')
  await snap(p, 'opening')
  await p.keyboard.press('g')
  await snap(p, 'map')
  assert(await el(p, 'depart:5').isDisabled())
  assert(await el(p, 'depart:6').isDisabled())
  for (const tab of [1, 2, 3]) {
    await panel(p, 'tab:' + tab)
    await snap(p, 'tab' + tab)
  }
  await panel(p, 'tab:0')
  await panel(p, 'map')
  await snap(p, 'town')
  await hud(p, 'voyage')
  await panel(p, 'depart:4')
  await snap(p, 'ferry')
  await pick(p, 3)
  await go(p, 'abandon')
  assert.equal((await key(p)).energy, 2)
  await panel(p, 'depart:4')
  await pick(p, 3)
  await pick(p, 0)
  await snap(p, 'bag')
  await go(p, 'bring')
  await snap(p, 'meet')
  const s = await key(p)
  assert.equal(s.voyage.clues, 1)
  assert.equal(s.energy, 1)
  assert(s.voyage.pending)
  await close(p)
  await hud(p, 'night')
  await snap(p, 'pending')
  await close(p)
  await p.reload()
  await go(p, 'continue')
  assert.deepEqual(await key(p), s)
  await hud(p, 'roadEvent')
  await panel(p, 'respondRoad:0')
  assert.equal((await key(p)).voyage.post.length, 1)
  await night(p)
  await close(p)
  await night(p)
  await snap(p, 'post')
  assert.equal((await key(p)).voyage.post.length, 0)
  assert.equal((await key(p)).day, 3)
  await close(p)
  assert.equal((await key(p)).voyage.helped, 1)
  await p.close()
  console.log('First day, movement, bag, abandon, encounter, night, save, day three return gift OK')
}
async function responsive() {
  const p = await open()
  await p.setViewportSize(phone)
  await go(p, 'help')
  await panel(p, 'tab:7')
  await snap(p, 'guide375')
  await close(p)
  await go(p, 'new')
  await hud(p, 'jobs')
  await panel(p, 'job:1')
  await close(p)
  for (const vp of [phone, wide, tiny, { width: 390, height: 700 }, { width: 720, height: 390 }]) {
    await p.setViewportSize(vp)
    await snap(p, 'open' + vp.width)
    await hud(p, 'map')
    await snap(p, 'town' + vp.width)
    await hud(p, 'voyage')
    for (const t of [0, 1, 2, 3]) {
      await panel(p, 'tab:' + t)
      await snap(p, 'book' + t + '-' + vp.width)
    }
    await panel(p, 'tab:0')
    await panel(p, 'depart:4')
    await snap(p, 'field' + vp.width)
    await pick(p, 3)
    if (vp === tiny || vp === wide) {
      await pick(p, 0)
      await pick(p, 2)
      await snap(p, 'full' + vp.width)
      await go(p, 'drop:0')
      await el(p, 'reach:0').waitFor()
    }
    await go(p, 'abandon')
    await close(p)
  }
  await p.close()
  console.log('Town, four journal pages, touch walking and collection across five screen sizes OK')
}

async function loadCampaign(p, s) {
  await p.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [prefix + 'auto', s])
  await p.reload()
  await go(p, 'continue')
}
async function later() {
  const p = await open(offline)
  await go(p, 'new')
  const s = await key(p)
  Object.assign(s, {
    day: 24,
    record: 23,
    cash: 1800,
    bag: Array(12).fill(35),
    shelf: Array(12).fill(1),
    stock: Array(12).fill(2),
  })
  await loadCampaign(p, s)
  await hud(p, 'workshop')
  await panel(p, 'recipe:1')
  await panel(p, 'craft:1')
  await close(p)
  for (const i of [4, 5, 6]) {
    await hud(p, 'voyage')
    await panel(p, 'depart:' + i)
    if (i > 4) await snap(p, i === 5 ? 'teaestate' : 'stardome')
    await pick(p, 3)
    await pick(p, 1)
    await go(p, 'bring')
    if (i === 5) {
      await p.setViewportSize(phone)
      await snap(p, 'reply375')
      await p.setViewportSize(desktop)
    }
    await panel(p, 'respondRoad:1')
    if (i === 4) {
      await hud(p, 'voyage')
      await panel(p, 'tab:1')
      await panel(p, 'lightRoad:0')
      await snap(p, 'lit')
      const state = await key(p)
      assert.equal(state.voyage.lights, 1)
      assert.equal(state.voyage.stamps, 0)
      assert.equal(state.workshop.stock[1], 0)
      await close(p)
    }
    if (i < 6) {
      await night(p)
      if (i === 5) {
        assert((await key(p)).report.includes('夏季'))
        await snap(p, 'summer')
      }
      await close(p)
    }
  }
  const all = await key(p)
  assert.equal(all.day, 26)
  assert.equal(all.voyage.clues, 7)
  assert.equal(all.voyage.traded, 3)
  await snap(p, 'choice')
  assert(
    await el(p, 'signal:0').evaluate(
      (e) => e.getBoundingClientRect().bottom <= e.closest('.content').getBoundingClientRect().bottom,
    ),
  )
  await panel(p, 'radio')
  assert.deepEqual(await key(p), all)
  await panel(p, 'signal:0')
  await snap(p, 'ending0')
  assert.equal((await key(p)).voyage.signal, 0)
  await loadCampaign(p, all)
  await p.setViewportSize(phone)
  await hud(p, 'voyage:2')
  await snap(p, 'choice375')
  await panel(p, 'signal:1')
  await snap(p, 'ending1')
  await panel(p, 'tab:3')
  await snap(p, 'memories375')
  const final = await key(p)
  assert.equal(final.voyage.signal, 1)
  await p.reload()
  await go(p, 'continue')
  assert.deepEqual(await key(p), final)
  await p.close()
  console.log('Offline, three destinations, workshop, spring station, summer, both endings and autosave OK')
}
async function team() {
  const host = await open()
  await go(host, 'lobby')
  await host.fill('#nick', '店主')
  await go(host, 'create')
  await el(host, 'copy').waitFor()
  const code = (await host.locator('h2').innerText()).match(/[0-9]{6}/)[0]
  await close(host)
  const [reader, helper, scout] = await Promise.all(
    ['读信', '接待', '探路'].map(async (name, i) => {
      const p = await open(url, i === 0 ? phone : desktop)
      await go(p, 'lobby')
      await p.fill('#nick', name)
      await p.fill('#joincode', code)
      await go(p, 'join')
      await el(p, 'copy').waitFor()
      await close(p)
      return p
    }),
  )
  const group = [host, reader, helper, scout]
  await Promise.all(
    [scout, host].map(async (p) => {
      await hud(p, 'voyage')
      await panel(p, 'depart:4')
      await pick(p, 3)
    }),
  )
  await hud(helper, 'voyage')
  await helper.locator('.journey-notice').filter({ hasText: '队友' }).waitFor()
  await close(helper)
  await go(scout, 'bring')
  await Promise.all(group.map((p) => el(p, 'roadEvent', '#hud').waitFor()))
  assert.equal(await el(host, 'bring').count(), 0)
  await hud(reader, 'roadEvent')
  assert(await el(reader, 'respondRoad:1').isDisabled())
  await snap(reader, 'letter375')
  await hud(host, 'roadEvent')
  assert(await el(host, 'respondRoad:1').isEnabled())
  await scout.reload()
  await go(scout, 'lobby')
  await go(scout, 'join')
  await el(scout, 'copy').waitFor()
  await close(scout)
  await hud(scout, 'roadEvent')
  const pay = Number((await el(scout, 'respondRoad:1').innerText()).match(/\d+/)[0])
  await panel(scout, 'respondRoad:1')
  await Promise.all(
    group.map(async (p) => {
      await p
        .locator('.stats b')
        .first()
        .filter({ hasText: String(18 + pay) })
        .waitFor()
      assert.equal(await el(p, 'roadEvent').count(), 0)
      await hud(p, 'voyage')
      assert(await el(p, 'depart:4').isDisabled())
      await close(p)
    }),
  )
  await hud(host, 'night')
  await panel(host, 'night:0')
  await Promise.all(
    group.map(async (p) => {
      await p.locator('.clock strong').filter({ hasText: '第 2 天' }).waitFor()
      assert.equal(await key(p), null)
      await p.close()
    }),
  )
  console.log(
    'Four players, overlapping trips, presence, letter ownership, reconnect, shared earnings and next day OK',
  )
}
try {
  const tasks = { first, responsive, later, team }
  for (const [name, doIt] of Object.entries(tasks))
    if (!process.env.ONLY || process.env.ONLY === name) await doIt()
  assert.deepEqual(errors, [])
} catch (e) {
  for (const [i, c] of browser.contexts().entries())
    await c.pages()[0]?.screenshot({ path: output + 'error' + i + '.jpg' })
  throw e
} finally {
  await browser.close()
}
