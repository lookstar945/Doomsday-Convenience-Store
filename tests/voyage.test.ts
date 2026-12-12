import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../src/rules.ts'
import * as V from '../src/voyage.ts'
import * as S from '../src/seasons.ts'
import * as L from '../src/lanes.ts'
import * as X from '../src/express.ts'
import * as W from '../src/workshop.ts'
import { Table, type Wire } from '../server/room.ts'

const start = (seed = 9) => V.begin(R.fresh(seed))
function prepared(day: number, seed = 9) {
  const s = start(seed)
  s.day = day
  s.cash = 3000
  s.stock = Array.from({ length: R.unlocked(s) }, (_, i) => R.quota(i))
  s.bag = s.stock.map(() => 100)
  s.shelf = s.stock.map(() => 1)
  X.openDay(s)
  return s
}
function run(s: R.State, type: string, i?: number, j?: number, actor = 0) {
  const n = R.apply(s, { type, i, j, at: s.day }, actor)
  assert(n, `${type} (${i}, ${j}) on day ${s.day}`)
  assert.equal(n.rev, s.rev + 1)
  return n
}
function refuse(s: R.State, type: string, i?: number, j?: number, actor = 0, at = s.day) {
  const copy = structuredClone(s)
  assert.equal(R.apply(s, { type, i, j, at }, actor), null, type + ' should be rejected')
  assert.deepEqual(s, copy)
}
function night(s: R.State) {
  const n = run(s, 'night')
  return n.mode === 'perk' ? run(n, 'perk', R.options(n)[0]) : n
}
test('Voyage is optional, preserves the current edition on import and never changes daily trains', () => {
  const old = W.begin(R.fresh(25))
  const prev = run(old, 'craft', 0)
  const fresh = V.begin(prev)
  assert.equal(fresh.voyage!.start, 2)
  const { voyage, ...rest } = fresh
  assert.deepEqual(rest, prev)
  assert.equal(V.begin(fresh), fresh)
  assert.deepEqual(R.trip(fresh, 1), R.trip(prev, 1))
  assert.deepEqual(W.quote(fresh, 0, R.sky(fresh)), W.quote(prev, 0, R.sky(prev)))
  assert.equal(W.quote(night(fresh), 0, R.tomorrow(fresh)).seasonal, 3)
  assert.equal(prev.voyage, undefined)
  refuse(prev, 'journey', 4, 1)
  const daily = X.challenge(R.fresh(20261212))
  assert.equal(V.begin(daily), daily)
  for (const action of ['journey', 'respondRoad', 'signal', 'lightRoad']) refuse(daily, action, 4, 1)
})

test('Weather, tomorrow, local harvest and shop quotes cross all seasons, including endless', () => {
  for (const day of [1, 7, 8, 14, 15, 19, 24, 25, 26, 50, 51, 75, 76, 99, 100, 101, 125, 176]) {
    const s = prepared(day)
    s.endless = true
    s.levels[4] = 3
    s.district = 6
    const calendar = S.calendar[Math.floor((day - 1) / 25) % 4]
    assert.equal(S.season(day), calendar)
    assert.equal(S.until(day), 25 - ((day - 1) % 25))
    if (day % 7 === 0) assert.equal(R.sky(s), 5)
    else if (X.active(s)) assert.equal(R.sky(s), 7)
    else if (day > 7) assert(calendar.weather.includes(R.sky(s)))
    const base = { ...s, voyage: undefined }
    for (let i = 0; i < 4; i++) {
      const v = R.trip(s, i)
      const u = R.trip(base, i)
      const weatherChange = i === 1 ? Number(R.sky(s) === 1) - Number(R.sky(base) === 1) : 0
      assert.equal(v.amount - u.amount, Number(calendar.local === i) + weatherChange)
    }
    const forecast = R.tomorrow(s)
    const n = night(s)
    assert.equal(n.day, day + 1)
    assert.equal(R.sky(n), forecast)
    for (let i = 0; i < W.recipes.length; i++) {
      assert.equal(W.quote(s, i, R.sky(s)).seasonal, calendar.picks.includes(i) ? 3 : 0)
      assert.deepEqual(W.quote(s, i, forecast, true), W.quote(n, i, forecast))
    }
  }
})
test('Opening dates, fees, invalid packs, old commands and remaining exploration are enforced', () => {
  for (const [k, place] of V.places.entries()) {
    const i = k + 4,
      s = prepared(place.day)
    if (k) refuse(prepared(place.day - 1), 'journey', i, 1)
    if (place.fee) refuse({ ...s, cash: place.fee - 1 }, 'journey', i, 4)
    for (const mask of [0, -1, 7, 15, 32, 33, 1.5]) refuse(s, 'journey', i, mask)
    refuse(s, 'journey', i, 1, 0, s.day - 1)
    refuse(s, 'journey', i, 1, 0, s.day + 1)
    refuse(s, 'trip', i, 1)
    refuse(s, 'forage', i, 1)
    const t = V.preview(s, i, R.sky(s))
    const n = run(s, 'journey', i, 9)
    assert.equal(n.cash, s.cash - place.fee)
    assert.equal(n.bag[t.item], s.bag[t.item] + t.amount + 2)
    assert.equal(n.energy, s.energy - 1)
    assert.equal(n.voyage!.visits[k], 1)
    assert.equal(n.voyage!.clues, 1 << k)
    assert.equal(n.voyage!.stamps, 1)
    assert.equal(n.voyage!.pending!.clue, true)
    assert.deepEqual(n.visited, [i])
    for (const dest of [4, 5, 6]) refuse(n, 'journey', dest, 2)
    const local = run(n, 'trip', 0, 0)
    assert.equal(local.energy, 0)
  }
  for (const dest of [-1, 0, 3, 7, 99]) refuse(prepared(43), 'journey', dest, 4)
  refuse({ ...start(), energy: 0 }, 'journey', 4, 1)
  assert.equal(R.apply(start(), { type: 'journey', i: 4, j: 1 }), null)
})
test('Scouts use their third slot once, the dated pack and event match after reconnect', () => {
  const s = run(start(), 'job', 1, undefined, 2)
  assert.equal(L.packSize(s, 2), 3)
  refuse(s, 'journey', 4, 14, 1)
  const n = run(s, 'journey', 4, 14, 2)
  const t = V.preview(s, 4, R.sky(s))
  assert.deepEqual(n, run(JSON.parse(JSON.stringify(s)), 'journey', 4, 14, 2))
  assert.equal(n.cash, s.cash + t.cash)
  assert.equal(n.bag[t.other], s.bag[t.other] + t.qty)
  assert.equal(L.packSize(n, 2), 2)
  refuse(n, 'forage', 1, 14, 2)
  assert.equal(L.packSize(night(n), 2), 3)
})
test('Risk changes only the specified reward or shop condition and a loss cannot be answered', () => {
  const outcomes = new Set<boolean>()
  for (let seed = 0; seed < 60; seed++) {
    const s = start(seed),
      t = V.preview(s, 4, R.sky(s))
    outcomes.add(t.bad)
    s.hp = 1
    const n = run(s, 'journey', 4, 16)
    assert.equal(n.voyage!.stamps, 0)
    assert.equal(n.voyage!.clues, 0)
    assert.equal(n.bag[t.other] - s.bag[t.other], t.bad ? 0 : t.bonus)
    assert.equal(n.hp, t.bad ? 0 : 1)
    assert.equal(n.mode, t.bad ? 'lost' : 'open')
    assert.equal(!!n.voyage!.pending, !t.bad)
    if (t.bad) refuse(n, 'respondRoad', 0, 1)
  }
  assert.equal(outcomes.size, 2)
})
test('Every destination draws four different tales per deck and repeat clues yield stamps', () => {
  for (const [k, p] of V.places.entries()) {
    let s = prepared(p.day)
    s.district = 6
    for (let cycle = 0; cycle < 2; cycle++) {
      const cards = new Set<number>()
      for (let j = 0; j < 4; j++) {
        s = run(s, 'journey', k + 4, 8)
        const e = s.voyage!.pending!
        assert.equal(e.clue, !cycle && !j)
        assert.equal(Math.floor(e.card / 4), k)
        cards.add(e.card)
        s = run(s, 'respondRoad', e.card, 1)
        assert.deepEqual(JSON.parse(JSON.stringify(s.voyage)), s.voyage)
        s = night(s)
      }
      assert.equal(cards.size, 4)
    }
    assert.equal(s.voyage!.stamps, 8)
    assert.equal(s.voyage!.clues, 1 << k)
    assert.equal(s.voyage!.traded, 8)
  }
})
test('All 12 encounters have affordable supplies, immediate pay, skip and exactly one delayed gift', () => {
  const cards = new Set<number>()
  for (let seed = 0; seed < 80; seed++)
    for (const [k, p] of V.places.entries()) {
      const s = run(prepared(p.day, seed), 'journey', k + 4, 8, 2),
        e = s.voyage!.pending!,
        i = e.card,
        c = V.tales[i]
      if (cards.has(i)) continue
      cards.add(i)
      assert(c.item < s.bag.length && c.returnItem < s.bag.length)
      refuse(s, 'respondRoad', i, 1, 1)
      refuse(s, 'respondRoad', i, 1, 3)
      refuse(s, 'respondRoad', i + 1, 1, 2)
      refuse(s, 'respondRoad', i, 3, 2)
      refuse(s, 'respondRoad', i, 0, 2, e.day - 1)
      const short = structuredClone(s)
      if (c.item < 0) short.cash = c.cost - 1
      else {
        short.bag[c.item] = 0
        short.shelf[c.item] = c.cost - 1
      }
      refuse(short, 'respondRoad', i, 0, 2)
      const declined = run(s, 'respondRoad', i, 2, 2)
      assert.equal(declined.cash, s.cash)
      assert.deepEqual(declined.bag, s.bag)
      const trade = run(s, 'respondRoad', i, 1, 2)
      assert.equal(trade.cash, s.cash + c.pay)
      assert.equal(trade.voyage!.traded, 1)
      assert.equal(trade.voyage!.post.length, 0)
      refuse(trade, 'respondRoad', i, 1, 2)
      const helped = run(s, 'respondRoad', i, 0)
      if (c.item < 0) assert.equal(helped.cash, s.cash - c.cost)
      else assert.equal(R.count(helped, c.item), R.count(s, c.item) - c.cost)
      assert.equal(helped.rep, s.rep + 2)
      assert.equal(helped.voyage!.helped, 1)
      const next = night(helped)
      assert.deepEqual(next.voyage!.post, [{ day: p.day + 2, card: i }])
      const baseline = structuredClone(next)
      baseline.voyage!.post = []
      const delivered = night(JSON.parse(JSON.stringify(next)))
      assert.equal(delivered.voyage!.post.length, 0)
      assert.equal(R.count(delivered, c.returnItem) - R.count(night(baseline), c.returnItem), c.qty)
      assert(delivered.report.includes(c.result))
      assert(!night(delivered).report.includes(c.result))
    }
  assert.equal(cards.size, 12)
})
test('Unanswered letters close without debt or erasing the find, and cannot be answered tomorrow', () => {
  const s = run(start(), 'journey', 4, 8)
  const card = s.voyage!.pending!.card
  const n = night(s)
  assert.equal(n.voyage!.pending, undefined)
  assert.equal(n.voyage!.decisions[card], 2)
  assert.equal(n.voyage!.clues, 1)
  assert.equal(n.voyage!.stamps, 1)
  assert(n.report.includes(V.tales[card].title))
  refuse(n, 'respondRoad', card, 0)
})
test('Both one-time endings give their stated bonus, and only a host may choose', () => {
  let s = prepared(22)
  for (const dest of [4, 5, 6]) {
    refuse(s, 'signal', 1)
    const next = run(s, 'journey', dest, 8)
    s = night(run(next, 'respondRoad', next.voyage!.pending!.card, 2))
  }
  assert(V.secret(s.voyage!))
  refuse(s, 'signal', 1, undefined, 2)
  refuse(s, 'signal', 2)
  const local = run(s, 'signal', 0),
    far = run(s, 'signal', 1)
  refuse(local, 'signal', 1)
  refuse(far, 'signal', 0)
  const t = V.preview(s, 4, R.sky(s))
  const a = run(local, 'journey', 4, 8),
    b = run(far, 'journey', 4, 8)
  assert.equal(b.bag[t.other], a.bag[t.other] + 1)
  assert.equal(R.trip(a, 1).amount, R.trip(b, 1).amount + 1)
  assert.equal(R.trip(run(a, 'trip', 1, 0), 2).amount, R.trip(run(b, 'trip', 1, 0), 2).amount)
  assert.equal(R.trip(night(a), 1).amount, R.trip(night(b), 1).amount + 1)
})
test('Station building respects the calendar, host, postage, money and reserved workshop stock', () => {
  for (const [k, g] of S.gifts.entries()) {
    const s = prepared(1 + 25 * k),
      w = s.workshop!,
      v = s.voyage!
    for (let i = 0; i < 4; i++) if (i !== k) refuse(s, 'lightRoad', i)
    assert(W.unlocked(s, g.ware))
    w.stock[g.ware] = g.n
    refuse(s, 'lightRoad', k)
    v.stamps = g.stamps
    refuse({ ...s, cash: g.cash - 1 }, 'lightRoad', k)
    refuse(s, 'lightRoad', k, undefined, 1)
    refuse(s, 'lightRoad', k, undefined, 0, s.day - 1)
    w.ticket = { kind: 1, due: s.day + 1, needs: [[g.ware, 1]], coins: 10, rep: 1 }
    refuse(s, 'lightRoad', k)
    w.stock[g.ware]++
    const n = run(s, 'lightRoad', k)
    assert.equal(n.cash, s.cash - g.cash)
    assert.equal(n.voyage!.stamps, 0)
    assert.equal(n.workshop!.stock[g.ware], 1)
    assert(W.ready(n.workshop!))
    assert(S.built(n, k))
    n.voyage!.stamps = 30
    n.workshop!.stock[g.ware] = 30
    refuse(n, 'lightRoad', k)
    const a = V.preview(s, 6, R.sky(s)),
      b = V.preview(n, 6, R.sky(n))
    assert.equal(b.fee, a.fee - 4 * Number(k === 0))
    assert.equal(V.fee(n, 4), 0)
    assert.equal(b.amount, a.amount + Number(k === 1))
    assert.equal(b.qty, a.qty + Number(k === 2))
    const storm = (x: R.State) => R.threat({ ...x, day: 84 })
    assert.equal(storm(n), storm(s) - Number(k === 3))
  }
})
test('A letter due after day 100 survives victory and the first station reopens in endless', () => {
  const s = run(prepared(99), 'journey', 4, 8)
  const id = s.voyage!.pending!.card
  const a = night(run(s, 'respondRoad', id, 0))
  assert.equal(a.day, 100)
  const b = night(a)
  assert.equal(b.mode, 'won')
  assert.equal(b.voyage!.post[0].day, 101)
  const n = run(b, 'endless')
  assert.equal(n.day, 101)
  assert.equal(S.quarter(n.day), 0)
  assert(n.report.includes(V.tales[id].result))
  const made = run(n, 'craft', 1)
  assert(S.built(run(made, 'lightRoad', 0), 0))
})
test('A room settles just one return even when two players search different regions', () => {
  const table = new Table()
  table.room.state = prepared(21)
  const seats: Wire[] = Array.from({ length: 4 }, () => ({ send() {}, close() {} }))
  seats.forEach((w, i) => table.enter(w, '玩家' + i, ''))
  const send = (who: number, type: string, i: number, j: number, rev = table.room.state.rev) =>
    table.handle(seats[who], { action: { type, i, j, at: 21 }, rev })
  table.handle(seats[1], { away: 4, day: 21 })
  table.handle(seats[2], { away: 6, day: 21 })
  table.handle(seats[3], { away: 1, day: 21 })
  assert.deepEqual(
    table.roster().map((p) => p.away),
    [undefined, 4, 6, 1],
  )
  assert(send(2, 'journey', 6, 9))
  assert.deepEqual(
    table.roster().map((p) => p.away),
    [undefined, undefined, undefined, 1],
  )
  assert(!send(1, 'journey', 4, 9, 0))
  assert(!send(1, 'journey', 4, 9))
  assert.equal(table.room.state.energy, 1)
  const card = table.room.state.voyage!.pending!.card
  assert(!send(1, 'respondRoad', card, 1))
  const token = table.room.seats[2].token
  table.leave(seats[2])
  table.enter(seats[2], '玩家2', token)
  assert(V.canAnswer(table.room.state, 2))
  assert(table.handle(seats[0], { remove: 2 }))
  table.enter(seats[2], '新玩家', '')
  assert.equal(table.room.state.rev, 2)
  assert(!send(2, 'respondRoad', card, 1))
  assert(send(0, 'respondRoad', card, 1))
  assert(!send(0, 'respondRoad', card, 1))
  assert.equal(table.room.state.voyage!.traded, 1)
})
test('Seeded routes never offer unavailable goods or out-of-range risks across 100 days', () => {
  for (let day = 1; day <= 100; day++)
    for (let seed = 0; seed < 24; seed++) {
      const s = prepared(day, seed)
      for (const [k, p] of V.places.entries()) {
        const i = k + 4
        assert.equal(V.available(s, i), day >= p.day)
        const t = V.preview(s, i, R.sky(s))
        assert(t.risk >= 0 && t.risk <= 100)
        assert(t.item !== t.other && t.other >= 0 && t.other < s.bag.length)
        if (!V.open(s, i)) continue
        const result = run(s, 'journey', i, 10)
        assert.equal(result.bag.length, s.bag.length)
        assert(result.bag.every(Number.isSafeInteger))
        assert.equal(result.bag[t.other], s.bag[t.other] + t.qty)
      }
    }
})
