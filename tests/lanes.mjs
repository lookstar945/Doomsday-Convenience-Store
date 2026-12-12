import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
const guild = process.argv.includes('--guild')
const voyage = guild || process.argv.includes('--voyage')
const workshop = voyage || process.argv.includes('--workshop')
const express = workshop || process.argv.includes('--express')
const url = guild
  ? 'http://127.0.0.1:4184/'
  : voyage
    ? 'http://127.0.0.1:4182/'
    : workshop
      ? 'http://127.0.0.1:4180/'
      : express
        ? 'http://127.0.0.1:4178/'
        : 'http://127.0.0.1:4176/'
const output = guild
  ? 'test-results/guild-lanes-'
  : voyage
    ? 'test-results/voyage-lanes-'
    : workshop
      ? 'test-results/workshop-lanes-'
      : express
        ? 'test-results/express-lanes-'
        : 'test-results/lanes-'
const b = await chromium.launch(),
  errors = []
const desktop = { width: 1360, height: 768 },
  phone = { width: 375, height: 812 },
  wide = { width: 844, height: 390 }
mkdirSync('test-results', { recursive: true })
const open = async (where = url, viewport = desktop) => {
  const p = await b.newPage({ viewport, hasTouch: true })
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  p.setDefaultTimeout(12000)
  if (where.startsWith('file:')) await p.context().setOffline(true)
  await p.goto(where)
  await p.locator('#hud [data-a="new"],#hud [data-a="continue"]').first().waitFor()
  return p
}
const el = (p, id, base = '') => p.locator(base + ' [data-a="' + id + '"]').first()
const click = (p, id, base) => el(p, id, base).click()
const snap = async (p, n, d = 200) => {
  await p.waitForTimeout(d)
  await p.screenshot({ path: output + n + '.jpg', quality: 92 })
  const spills = await p
    .locator('.content,.lane-dock,.lane-controls,.find-mark,.duty-tags,.furnish-grid,.goalbar,.medals')
    .evaluateAll((els) =>
      els
        .filter(
          (o) =>
            o.scrollWidth > o.clientWidth + 3 ||
            o.getBoundingClientRect().left < -1 ||
            o.getBoundingClientRect().right > window.innerWidth + 1,
        )
        .map((o) => [o.className, o.scrollWidth, o.clientWidth, o.getBoundingClientRect().x]),
    )
  assert.deepEqual(spills, [], n + ' ' + JSON.stringify(spills))
}
const read = (p) =>
  p.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)),
    guild
      ? 'dhs8:auto'
      : voyage
        ? 'dhs7:auto'
        : workshop
          ? 'dhs6:auto'
          : express
            ? 'dhs5:auto'
            : 'dhs4:auto',
  )
const sceneClick = async (p, x, y) => {
  const box = await p.locator('canvas').boundingBox()
  await p.mouse.click(box.x + (box.width * x) / 1600, box.y + (box.height * y) / 900)
}
const pick = async (p, k) => {
  await click(p, 'reach:' + k)
  await el(p, 'drop:' + k).waitFor()
}

async function shopCheck() {
  const p = await open()
  const go = (id, scope) => click(p, id, scope)
  const shot = (n, d) => snap(p, n, d)
  try {
    await shot('title')
    await go('new')
    await shot('open', 1950)
    await p.setViewportSize(phone)
    await shot('shop-phone')
    assert(
      await p
        .locator('.duty-tags')
        .evaluate(
          (n) =>
            n.getBoundingClientRect().bottom < document.querySelector('.foot').getBoundingClientRect().top,
        ),
    )
    await go('interior')
    await shot('decor-phone')
    await p.setViewportSize(desktop)
    await shot('decor')
    await go('design:1')
    await sceneClick(p, 519, 588)
    assert(await el(p, 'arrange').isDisabled())
    assert.match(await p.locator('.lane-status').textContent(), /太近/)
    assert.equal((await read(p)).cash, 18)
    await sceneClick(p, 810, 397)
    await shot('lamp')
    await go('flip')
    await go('arrange')
    const lamp = (await read(p)).lanes.layout[1]
    assert(lamp && lamp.flip && Math.abs(lamp.x - 810) < 3)
    for (const [id, x, y] of [
      [0, 630, 448],
      [3, 772, 588],
      [2, 1080, 479],
    ]) {
      await go('interior')
      await go('design:' + id)
      await sceneClick(p, x, y)
      await go('arrange')
    }
    await shot('furnished', 800)
    const s = await read(p)
    assert.equal(s.cash, 8)
    await go('jobs')
    await shot('jobs')
    await go('job:1')
    await go('close', '#panels')
    await go('map', '#hud')
    for (const i of [0, 2, 3, 1]) {
      await go('visit:' + i, '#hud')
      if (i === 1) await shot('visit')
      await go('explore')
      await shot('field' + i, 420)
      if (i !== 1) {
        await go('abandon')
        await go('map', '#panels')
        assert.equal((await read(p)).energy, 2)
      }
    }
    await p.setViewportSize(phone)
    await shot('field-phone')
    const labelStyles = await p
      .locator('.find-mark button')
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundImage))
    assert.equal(new Set(labelStyles).size, 3)
    await pick(p, 3)
    await shot('picked-phone')
    await p.setViewportSize(wide)
    await shot('field-wide')
    assert(await p.locator('.lane-dock').evaluate((n) => n.getBoundingClientRect().height < 85))
    await pick(p, 0)
    await p.setViewportSize(desktop)
    await pick(p, 2)
    await shot('full')
    await go('drop:2')
    await pick(p, 2)
    await go('bring')
    const once = await read(p)
    assert.equal(once.lanes.trips, 1)
    assert.equal(once.lanes.used, 2)
    assert.equal(once.energy, 1)
    assert.equal(once.cash, 12)
    assert(once.lanes.keepsakes)
    await shot('return')
    await go('album:0')
    await shot('album')
    await go('tab:1')
    await shot('medals')
    await go('close', '#panels')
    await go('interior')
    await go('design:4')
    await sceneClick(p, 687, 640)
    await go('arrange')
    await p.reload()
    await go('continue')
    assert.deepEqual((await read(p)).lanes.layout[1], lamp)
    await shot('cats', 2400)
    await p.setViewportSize(phone)
    await shot('cats-phone')
    await p.setViewportSize(wide)
    await shot('cats-wide')
    assert.deepEqual(errors, [])
    console.log('Decor, four scenes, pack and collection, reload OK')
  } catch (e) {
    await p.screenshot({ path: output + 'error.jpg' })
    throw e
  } finally {
    await p.close()
  }
}
async function roomCheck() {
  const host = await open(),
    players = [host]
  try {
    await click(host, 'lobby')
    await host.fill('#nick', '店长')
    await click(host, 'create')
    await el(host, 'copy').waitFor()
    const code = (await host.locator('h2').innerText()).match(/\d{6}/)[0]
    await click(host, 'close', '#panels')
    const guests = await Promise.all(
      ['阿敏', '小丁', '阿东'].map(async (name, i) => {
        const p = await open(url, i === 2 ? phone : desktop)
        await click(p, 'lobby')
        await p.fill('#nick', name)
        await p.fill('#joincode', code)
        await click(p, 'join')
        await el(p, 'copy').waitFor()
        await click(p, 'close', '#panels')
        return p
      }),
    )
    players.push(...guests)
    const [scout, mechanic, buyer] = guests
    const waitRole = (p, text) => el(p, 'jobs', '#hud').filter({ hasText: text }).waitFor()
    for (const [i, p] of players.entries()) {
      await click(p, 'jobs', '#hud')
      await click(p, 'job:' + i)
      await waitRole(p, ['掌柜', '探路员', '修理工', '采购员'][i])
      await click(p, 'close', '#panels')
    }
    await click(host, 'seats', '#hud')
    await snap(host, 'team')
    await click(host, 'close', '#panels')
    await click(buyer, 'jobs', '#hud')
    await click(buyer, 'source:1')
    await waitRole(buyer, '✓')
    await click(buyer, 'close', '#panels')
    const stat = async (p, k, n) =>
      p.waitForFunction(
        ([i, v]) => Number(document.querySelectorAll('.stats b')[i]?.textContent) === v,
        [k, n],
      )
    await stat(host, 2, 4)
    await click(host, 'deal', '#hud')
    const sale = Number((await host.locator('.demand .amount').textContent()).trim())
    await click(host, 'deal:0')
    await Promise.all(players.map((p) => stat(p, 0, sale + 18)))
    await click(scout, 'map', '#hud')
    await click(scout, 'visit:1', '#hud')
    await click(scout, 'explore')
    await pick(scout, 3)
    await click(mechanic, 'map', '#hud')
    await el(mechanic, 'visit:1', '#hud').filter({ hasText: '队友搜索中' }).waitFor()
    await snap(mechanic, 'tracking')
    await click(mechanic, 'close', '#hud')
    await pick(scout, 2)
    await click(host, 'interior')
    await click(host, 'design:1')
    await click(host, 'arrange')
    await el(host, 'interior', '#hud').waitFor()
    await pick(scout, 0)
    await click(scout, 'bring')
    await Promise.all(players.map((p) => stat(p, 0, sale + 22)))
    await click(buyer, 'interior', '#hud')
    await el(buyer, 'design:4').waitFor()
    await snap(buyer, 'shared-unlock')
    await click(buyer, 'close', '#panels')
    await scout.reload()
    await click(scout, 'lobby')
    await click(scout, 'join')
    await el(scout, 'copy').waitFor()
    await click(scout, 'close', '#panels')
    await waitRole(scout, '✓')
    await click(scout, 'album:0', '#hud')
    assert.match(await scout.locator('.tabs').innerText(), /1.12/)
    await click(scout, 'close', '#panels')
    await click(mechanic, 'night', '#hud')
    assert(await el(mechanic, 'night:0').isDisabled())
    await click(mechanic, 'close', '#panels')
    await Promise.all(
      [host, mechanic].map(async (p) => {
        await click(p, 'map', '#hud')
        await click(p, 'visit:0', '#hud')
        await click(p, 'explore')
        await pick(p, 2)
      }),
    )
    await host.locator('.field-base').filter({ hasText: '队友在场' }).waitFor()
    await click(mechanic, 'bring')
    await Promise.all(players.map((p) => stat(p, 0, sale + 31)))
    await el(host, 'map', '#hud').waitFor()
    assert.equal(await el(host, 'bring').count(), 0)
    await click(host, 'night', '#hud')
    await click(host, 'night:0')
    for (const p of players) {
      await p.locator('.clock strong').filter({ hasText: '第 2 天' }).waitFor()
      await click(p, 'close', '#panels')
      assert.doesNotMatch(await el(p, 'jobs', '#hud').textContent(), /✓/)
    }
    await snap(host, 'coop', 800)
    console.log(
      'Four roles, shared sale, purchase, decor, simultaneous trips, lost race, rejoin and next day OK',
    )
  } catch (e) {
    await host.screenshot({ path: output + 'room-error.jpg' })
    throw e
  } finally {
    for (const p of players) await p.close()
  }
}

async function offlineCheck() {
  const prior = pathToFileURL('末日小卖部-人情冷暖试玩.html').href
  const file = pathToFileURL(
    guild
      ? '末日小卖部-长街商会试玩.html'
      : voyage
        ? '末日小卖部-四季远行试玩.html'
        : workshop
          ? '末日小卖部-灯火工坊试玩.html'
          : express
            ? '末日小卖部-雪夜专列试玩.html'
            : '末日小卖部-街巷寻宝试玩.html',
  ).href
  const p = await open(prior)
  const go = (id, scope) => click(p, id, scope)
  const close = () => go('close', '#panels')
  const travel = async (i) => {
    await go('map', '#hud')
    await go('visit:' + i, '#hud')
    await go('trip:0')
  }
  try {
    await go('new')
    await go('event', '#marks')
    await go('reply:2')
    const old = await p.evaluate(() => localStorage.getItem('dhs3:auto'))
    assert(old)
    await p.goto(file)
    await el(p, 'new', '#hud').waitFor()
    if (!(await el(p, 'importStory').count())) {
      await p.evaluate((v) => localStorage.setItem('dhs3:auto', v), old)
      await p.reload()
    }
    await go('importStory')
    const copied = await read(p)
    if (guild) {
      assert.equal(copied.guild.start, 6)
      delete copied.guild
    }
    if (voyage) {
      assert(copied.voyage)
      delete copied.voyage
    }
    if (workshop) {
      assert(copied.workshop)
      delete copied.workshop
    }
    if (express) {
      assert(copied.rail)
      delete copied.rail
    }
    delete copied.lanes
    assert.deepEqual(copied, JSON.parse(old))
    await go('pause')
    await go('save')
    await close()
    await travel(2)
    await travel(1)
    for (let d = 2; d <= 10; d++) {
      await go('night', '#hud')
      await go('night:0')
      if (d % 3 === 0) await p.locator('#panels [data-a^="perk:"]').first().click()
      if (d === 10) {
        assert.match(await p.locator('#panels').textContent(), /整街停电/)
        await snap(p, 'tenth')
      }
      await close()
      assert.equal((await read(p)).day, d)
      if (d === 2) {
        await go('event', '#marks')
        await go('chapter:0')
        await go('chapters')
        await go('visit:1', '#panels')
        await go('explore')
        await p.keyboard.down('ArrowLeft')
        await p.waitForTimeout(245)
        await p.keyboard.up('ArrowLeft')
        await p.keyboard.press('e')
        await p.locator('[data-a^="drop:"]').first().waitFor()
        if (!(await el(p, 'drop:3').count())) await pick(p, 3)
        await go('bring')
        assert((await read(p)).street.book.records.garden.found)
        await travel(2)
      } else if (d === 3 || d === 6 || d === 9) {
        await travel(3)
        await travel(1)
      } else if (d === 10) {
        await p.setViewportSize(phone)
        await snap(p, 'crisis-phone')
        await go('crisis', '#hud')
        await snap(p, 'crisis')
        await go('visit:3', '#panels')
        await go('trip:0')
        assert.equal((await read(p)).lanes.response.places, 8)
        await go('crisis', '#hud')
        await go('visit:0', '#panels')
        await go('explore')
        await el(p, 'reach:3').tap()
        await el(p, 'drop:3').waitFor()
        await el(p, 'bring').tap()
        assert.equal((await read(p)).lanes.solved, 1)
        await p.setViewportSize(desktop)
      } else {
        if (d === 5 || d === 7) {
          await go('event', '#marks')
          await go('chapter:0')
        }
        await travel(2)
        await travel(d === 4 || d === 8 ? 3 : 1)
      }
    }
    const saved = await read(p)
    assert.equal(saved.street.book.records.kitten.found, true)
    assert.equal(await p.evaluate(() => localStorage.getItem('dhs3:auto')), old)
    await p.reload()
    await go('continue')
    assert.deepEqual(await read(p), saved)
    await go('pause')
    await go('restore')
    await go('load', '#panels')
    const restored = await read(p)
    assert.equal(restored.day, 1)
    assert.equal(restored.lanes.keepsakes, saved.lanes.keepsakes)
    assert.equal(restored.lanes.solved, 0)
    await go('pause')
    await go('main')
    await go('confirmNew')
    await go('new', '#panels')
    const fresh = await read(p)
    assert.equal(fresh.lanes.keepsakes, saved.lanes.keepsakes)
    assert.equal(fresh.lanes.badges, saved.lanes.badges)
    assert.equal(fresh.cash, 18)
    assert.equal(await p.evaluate(() => localStorage.getItem('dhs3:auto')), old)
    console.log(
      'Offline 0.3 copy, new controls, normal days 1–10, shared album, restore and crisis solved OK',
    )
  } catch (e) {
    await p.screenshot({ path: output + 'offline-error.jpg' })
    throw e
  } finally {
    await p.close()
  }
}
try {
  await shopCheck()
  await roomCheck()
  await offlineCheck()
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
