import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as X from '../src/express.ts'
import * as R from '../src/rules.ts'
import * as L from '../src/lanes.ts'
import { Table, type Wire } from '../server/room.ts'
const daily = (seed = 20261212) => X.challenge(R.fresh(seed))
const run = (s: R.State, type: string, i?: number, j?: number, actor = 0) => {
  const next = R.apply(s, { type, i, j, at: s.day }, actor)
  assert(next, [s.day, type, i, j].join('/'))
  return next
}
function night(s: R.State) {
  const n = run(s, 'night')
  return n.mode === 'perk' ? run(n, 'perk', R.options(n)[0]) : n
}
const stations = (s: R.State) => X.board(s.seed, s.rail!.start)
const first = (s: R.State, n: number) =>
  stations(s)
    .slice(0, 3)
    .find((a) => a.homes === n)!
test('Shanghai daily turnover, fixed seed and full business start', () => {
  assert.equal(X.today(new Date('2026-12-31T15:59:59Z')), 20261231)
  assert.equal(X.today(new Date('2026-12-31T16:00:00Z')), 20270101)
  const s = daily()
  assert.deepEqual(daily(), s)
  assert.equal(s.day, 96)
  assert.deepEqual(
    s.stock,
    s.bag.map((_, i) => R.quota(i)),
  )
  assert.equal(s.total, 7)
  assert.equal(s.energy, R.energy(s))
  assert.equal(s.bag.length, R.unlocked(s))
  assert(X.openTrack(s))
  assert.equal(s.rail!.history.length, 0)
  assert.equal(s.lanes!.badges, 0)
})
test('Every timetable has a viable path with distinct stops, provisions, three-household tasks and stable forks', () => {
  for (const start of [...X.timetable, 110, 124]) {
    for (let seed = 0; seed < 180; seed++) {
      const grid = X.board(seed, start)
      assert.equal(new Set(grid.map((n) => n.name)).size, 12)
      assert(X.ceiling(grid, []) >= X.target(start))
      assert.equal(new Set(grid.filter((n) => n.homes === 3).map((n) => n.task)).size, 4)
      for (let i = 0; i < 4; i++) {
        const col = grid.slice(3 * i, 3 * i + 3)
        assert.deepEqual(col.map((n) => n.homes).sort(), [1, 2, 3])
        assert.deepEqual(col.map((n) => n.cargo).sort(), [0, 1, 2])
      }
    }
  }
  assert.deepEqual(X.board(42, 43), X.board(42, 43))
  assert.notDeepEqual(X.board(42, 43), X.board(43, 43))
  assert(!X.reachable([0], 5))
  assert(!X.reachable([2], 3))
  assert(X.reachable([0], 4))
  assert(!X.reachable([0], 1))
  assert(!X.reachable([], 1.5))
})
test('Older campaigns are isolated, a mid-service upgrade gets a complete window next time', () => {
  let old = L.begin(R.fresh(13))
  old.bag.fill(500)
  old.levels[4] = 3
  for (let i = 1; i < 17; i++) old = night(old)
  const snapshot = structuredClone(old)
  let s = X.enable(old)
  assert.deepEqual(old, snapshot)
  assert.deepEqual(R.offer(s), R.offer(old))
  assert(!X.active(s))
  assert.equal(R.apply(old, { type: 'ride', i: 0, at: 17 }), null)
  assert.equal(R.apply(s, { type: 'ride', i: 0, at: 17 }), null)
  while (s.day < 28) s = night(s)
  const before = structuredClone(s)
  assert.equal(R.tomorrow(s), 7)
  assert.deepEqual(s, before)
  s = night(s)
  assert.equal(s.rail!.start, 29)
  assert(X.openTrack(s))
  assert.deepEqual(X.enable(s), s)
})
test('Station quote, current fare and a single atomic trip take bag before shelf, ignoring spoofed payment', () => {
  const s = daily()
  const small = first(s, 1)
  s.bag[small.cargo] = 0
  const before = structuredClone(s)
  const q = X.quote(s, small.id)!
  assert.equal(q.fee, 12)
  const n = run(s, 'ride', small.id, 999)
  assert.deepEqual(s, before)
  assert.equal(n.cash, 36)
  assert.equal(n.shelf[small.cargo], 1)
  assert.equal(n.bag[small.gift], s.bag[small.gift] + 3)
  assert.equal(n.rail!.boarded, 1)
  assert.equal(R.apply(n, { type: 'ride', i: small.id, at: s.day }), null)
  assert.equal(R.apply(n, { type: 'ride', i: 4, at: s.day }), null)
  assert.equal(R.apply(s, { type: 'ride', i: small.id, at: 95 }), null)
  assert.equal(R.apply(s, { type: 'ride', i: small.id, at: 96 }, 3), null)
  assert.equal(R.apply({ ...s, cash: 11 }, { type: 'ride', i: small.id, at: 96 }), null)
  const low = structuredClone(s)
  low.shelf[small.cargo] = 0
  assert.equal(R.apply(low, { type: 'ride', i: small.id, at: 96 }), null)
  assert.equal(X.quote(run(s, 'deal', 0, 0), small.id)!.fee, 0)
  assert.equal(X.quote(run(s, 'deal', 2, 0), small.id)!.fee, 12)
  assert.deepEqual(stations(night(n)), stations(n))
})
test('All four large-stop stamps reset at dawn. Buying, rejecting or clicking a station cannot replace the stamp', () => {
  const seen = new Set<number>()
  for (let i = 0; i < 128; i++) {
    let s = daily(500 + i)
    const n = first(s, 3)
    if (seen.has(n.task)) continue
    seen.add(n.task)
    assert(!X.stamp(s, n))
    assert.equal(R.apply(s, { type: 'ride', i: n.id, at: 96 }), null)
    assert(!X.stamp(run(s, 'deal', 3, 0), n))
    if (n.task === 4) s = run(s, 'deal', 2, 0)
    else if (n.task === 5) s = run(s, 'cat')
    else if (n.task === 6) s.sold = 4
    else s = run(s, 'trip', n.task, 0)
    assert(X.stamp(s, n))
    assert(X.quote(s, n.id)?.can)
    assert(!X.stamp(night(s), n))
  }
  assert.equal(seen.size, 7)
})
test('Preparing an order uses the warehouse, current quota and first wholesale rebate without making the sale', () => {
  let s = daily()
  s.perks.push(14)
  const o = R.offer(s)
  assert.equal(o.qty, 2)
  const i = o.item
  s.shelf[i] = 0
  s.bag[i] = 0
  const quote = R.orderPlan(s)!
  assert.equal(quote.cost, R.buyPrice(s, i) * 2 + 2)
  const next = run(s, 'prepare', 0, quote.cost)
  const manual = run(run(run(run(s, 'buy', i), 'buy', i), 'stock', i), 'stock', i)
  for (const k of ['cash', 'stock', 'shelf', 'bag', 'sales', 'step'] as const)
    assert.deepEqual(next[k], manual[k])
  assert(!R.orderPlan(next))
  assert.equal(R.apply(s, { type: 'prepare', i: 0, j: quote.cost - 1, at: 96 }), null)
  assert.equal(R.apply(s, { type: 'prepare', i: 1, j: quote.cost, at: 96 }), null)
  assert.equal(R.apply({ ...s, cash: 1 }, { type: 'prepare', i: 0, j: quote.cost, at: 96 }), null)
  s.bag[i] = 1
  assert.equal(R.orderPlan(s)?.buy, 1)
  s.stock[i] = 0
  assert(!R.orderPlan(s))
  s.bag[i] = 2
  assert.equal(R.orderPlan(s)?.cost, 0)
})
test('No skipped nights: the deadline charges exactly the announced loss and the daily goal cannot be bypassed', () => {
  let s = daily()
  s.bag.fill(100)
  s.levels[4] = 3
  s.district = 6
  for (let day = 96; day < 100; day++) {
    assert.equal(X.lateDamage(s), 0)
    if (day === 98) assert.equal(X.onTime(s), false)
    s = night(s)
  }
  assert.equal(R.damage(s), 6)
  const missed = run(s, 'night')
  assert.equal(missed.mode, 'lost')
  assert.equal(missed.rail!.history.length, 1)
  s.rail!.path = [0, 3, 6, 9]
  s.rail!.boarded = 7
  const under = run(s, 'night')
  assert.equal(under.hp, 2)
  assert.equal(under.mode, 'lost')
  assert.equal(X.result(under), '未达接站目标')
  assert.equal(R.apply(under, { type: 'endless' }), null)
})
test('Every service up to day 100, seven successful homecomings, heat relief, and the next endless service', () => {
  let s = X.enable(R.fresh(112))
  s.bag.fill(5000)
  s.cash = 1000
  s.district = 6
  s.levels[4] = 3
  const starts: number[] = []
  while (s.day <= 100) {
    if (X.openTrack(s)) {
      s.bag.fill(5000) // Isolate the timetable from daily wholesale limits on new merchandise.
      const r = s.rail!
      if (!r.path.length) starts.push(s.day)
      const stops = stations(s)
      const pick = stops.find(
        (n) =>
          X.reachable(r.path, n.id) && X.ceiling(stops, [...r.path, n.id]) === X.ceiling(stops, r.path),
      )!
      if (pick.task === 4 || pick.task === 6) {
        for (let j = 0; j < (pick.task === 4 ? 1 : 4); j++) {
          const plan = R.orderPlan(s)
          if (plan) s = run(s, 'prepare', s.step, plan.cost)
          s = run(s, 'deal', pick.task === 4 ? 2 : 0, s.step)
        }
      } else if (pick.task === 5) s = run(s, 'cat')
      else if (pick.task >= 0) s = run(s, 'trip', pick.task, 0)
      if (r.path.length === 3) s.hp = 3
      const rep = s.rep
      s = run(s, 'ride', pick.id)
      if (X.arrived(s)) {
        assert(X.met(s))
        assert.deepEqual(X.heating(s), [0, 0, 0])
        assert.equal(s.hp, 5)
        assert.equal(s.rep, rep + s.rail!.boarded)
      }
    }
    s = night(s)
    if (s.mode === 'won') break
    assert.notEqual(s.mode, 'lost')
  }
  assert.deepEqual(starts, X.timetable)
  assert.equal(X.totalWins(s.rail!), 7)
  assert.equal(s.mode, 'won')
  assert.equal(R.apply({ ...s, rail: { ...s.rail!, daily: s.seed } }, { type: 'endless' }), null)
  s = run(s, 'endless')
  assert.equal(s.day, 101)
  while (s.day < 110) s = night(s)
  assert.equal(s.rail!.start, 110)
  assert(X.openTrack(s))
})
test('A suggestion can be changed or revoked. Removing a seat clears it and a racing command cannot dispatch twice', () => {
  const t = new Table()
  t.room.state = daily()
  const make = (): Wire => ({ send: () => {}, close: () => {} })
  const a = make(),
    b = make()
  t.enter(a, '店长', '')
  t.enter(b, '小苏', '')
  const send = (p: Wire, type: string, i: number, rev = t.room.state.rev) =>
    t.handle(p, { action: { type, i, at: 96 }, rev })
  const i = first(t.room.state, 2).id
  assert(!send(b, 'ride', i))
  assert(send(b, 'suggest', i))
  assert.equal(t.room.state.rail!.votes[1], i)
  assert(!send(a, 'ride', i, 0))
  assert(send(b, 'suggest', i))
  assert.equal(t.room.state.rail!.votes[1], -1)
  assert(send(b, 'suggest', i))
  assert(t.handle(a, { remove: 1 }))
  assert.equal(t.room.state.rail!.votes[1], -1)
  assert(send(a, 'ride', i))
  assert(!send(a, 'ride', i))
  assert.equal(t.room.state.cash, 24)
  assert.equal(t.room.state.rail!.boarded, 2)
})
test('Four receipts during a service expand daily quotas once, never resetting the first-purchase rebate', () => {
  let s = daily()
  s.cash = 1000
  s.perks.push(14)
  s.bag.fill(30)
  const price = R.buyPrice(s, 2)
  s = run(run(s, 'buy', 2), 'buy', 2)
  for (let t = 0; t < 5; t++) {
    const p = R.orderPlan(s)
    if (p) s = run(s, 'prepare', s.step, p.cost)
    s = run(s, 'deal', 0, s.step)
    assert.deepEqual(s.stock.slice(0, 3), t < 3 ? [3, 3, 1] : [5, 5, 3])
  }
  assert.equal(R.buyPrice(s, 2), price + 2)
  const next = night(s)
  assert.deepEqual(next.stock.slice(0, 3), [3, 3, 3])
  assert.equal(next.rail!.bought, 0)
  const old = X.enable(R.fresh(8))
  old.sold = 3
  assert.deepEqual(run(old, 'deal', 0, 0).stock, old.stock)
})
