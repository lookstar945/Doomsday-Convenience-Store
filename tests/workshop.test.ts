import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../src/rules.ts'
import * as X from '../src/express.ts'
import * as W from '../src/workshop.ts'
import { Table, type Wire } from '../server/room.ts'

const start = (seed = 1) => W.begin(R.fresh(seed))
function run(s: R.State, type: string, i?: number, actor = 0) {
  const next = R.apply(s, { type, i, at: s.day }, actor)
  assert(next, 'Invalid ' + type + ' on day ' + s.day + ' at ' + i)
  return next
}
function night(s: R.State) {
  const n = run(s, 'night')
  return n.mode === 'perk' ? run(n, 'perk', R.options(n)[0]) : n
}
function established(day: number, seed = 2) {
  const s = start(seed)
  s.day = day
  s.stock = Array.from({ length: R.unlocked(s) }, (_, i) => R.quota(i))
  s.bag = s.stock.map(() => 50)
  s.shelf = s.stock.map(() => 1)
  s.cash = 600
  X.openDay(s)
  return s
}
test('The express challenge stays fixed and importing a campaign only appends the workshop', () => {
  const daily = X.challenge(R.fresh(20261212))
  assert.equal(W.begin(daily), daily)
  const prev = run(X.enable(R.fresh(17)), 'buy', 2)
  const copy = structuredClone(prev)
  const next = W.begin(prev)
  const { workshop, ...fields } = next
  assert(workshop)
  assert.equal(W.begin(next), next)
  assert.deepEqual(fields, copy)
  assert.deepEqual(R.offer(prev), R.offer(next))
  assert.deepEqual(W.promoted(next), undefined)
  assert(W.promoted(night(next)))
  assert.deepEqual(prev, copy)
  for (const s of [prev, daily, R.fresh(2)])
    assert.equal(R.apply(s, { type: 'craft', i: 0, at: s.day }), null)
})
test('Quotes reflect both ingredient discounts and paid orders, including multi-unit preparation', () => {
  for (let seed = 0; seed < 32; seed++) {
    const s = start(seed)
    const old = X.enable(R.fresh(seed)),
      p = W.promoted(s)!
    assert.notEqual(p.cheap, p.wanted)
    assert.equal(R.offer(s).price, R.offer(old).price + 3 * Number(p.wanted === 0))
    for (let k = 0; k < 3; k++)
      assert.equal(R.buyPrice(s, k), R.buyPrice(old, k) - 2 * Number(k === p.cheap))
    s.perks = [7, 14]
    const k = p.cheap
    assert.equal(R.buyPrice(s, k), Math.max(1, R.buyPrice(old, k) - 5))
    const n = run(s, 'buy', k)
    assert.equal(R.buyPrice(n, k), R.buyPrice(s, k, 1))
    assert(R.buyPrice(s, k) > 0)
  }
  const s = established(42)
  s.perks = [14, 7]
  const o = R.offer(s)
  s.bag[o.item] = s.shelf[o.item] = 0
  const plan = R.orderPlan(s)!
  const prepared = R.apply(s, { type: 'prepare', i: s.step, j: plan.cost, at: s.day })!
  assert.equal(prepared.cash, s.cash - plan.cost)
  assert.equal(prepared.shelf[o.item], o.qty)
  assert.equal(plan.cost, R.buyPrice(s, o.item) + (o.qty === 2 ? R.buyPrice(s, o.item, 1) : 0))
})
test('Recipes unlock on the correct shipment and never corrupt the shop stock', () => {
  for (const [day, num] of [
    [1, 2],
    [4, 4],
    [10, 5],
    [21, 6],
    [42, 8],
  ]) {
    const s = established(day)
    for (const [i, r] of W.recipes.entries()) {
      const a = R.apply(s, { type: 'craft', i, at: day })
      assert.equal(!!a, i < num)
      if (!a) continue
      assert.equal(a.workshop!.stock[i], 1)
      assert.deepEqual(a.shelf, s.shelf)
      assert.equal(a.bag.length, s.bag.length)
      for (const [k, n] of r.parts) assert.equal(a.bag[k], s.bag[k] - n)
    }
  }
  const s = start()
  s.bag[0] = 0
  const copy = structuredClone(s),
    a = run(s, 'craft', 0)
  assert.deepEqual(s, copy)
  assert.equal(a.shelf[0], 0)
  for (const action of [
    { i: 0, at: 1 },
    { i: 0, at: 2 },
    { i: 1, at: 0 },
    { i: 2, at: 1 },
    { i: -1, at: 1 },
    { i: 0.5, at: 1 },
    { i: 1 },
  ])
    assert.equal(R.apply(a, { type: 'craft', ...action }), null)
  const b = run(run(start(), 'craft', 0), 'craft', 0)
  assert.equal(R.apply(b, { type: 'craft', i: 1, at: 1 }), null)
  assert.equal(W.possible(b, W.board(b)[1]), true)
})
test('Every posted order has distinct, unlocked products, stable terms and a reachable deadline', () => {
  for (let seed = 0; seed < 40; seed++)
    for (let day = 1; day <= 100; day++) {
      const s = established(day, seed),
        w = s.workshop!
      if (day >= 42) w.stamps = 255
      const list = W.board(s)
      assert.equal(list.length, 1 + Number(day < 100) + Number(day >= 42 && day <= 98))
      for (const t of list) {
        assert.equal(new Set(t.needs.map(([i]) => i)).size, t.needs.length)
        assert(t.needs.every(([i, n]) => W.unlocked(s, i) && n > 0))
        assert(t.due <= 100 && W.possible(s, t))
      }
      if (day === 1)
        assert.deepEqual(list[1].needs, [
          [1, 1],
          [0, 1],
        ])
      assert.deepEqual(W.board({ ...s, cash: 0, rev: 100, step: 3 }), list)
    }
})
test('Accepting reserves only the promised units, then pays once without advancing trains or customers', () => {
  let s = run(start(), 'acceptOrder', 0)
  const t = s.workshop!.ticket!
  assert.equal(R.apply(s, { type: 'deliver', i: 0, at: 1 }), null)
  assert.equal(R.apply(s, { type: 'acceptOrder', i: 1, at: 1 }), null)
  s = run(s, 'craft', 0, 2)
  assert(W.ready(s.workshop!))
  assert.equal(R.apply(s, { type: 'retail', i: 0, at: 1 }, 3), null)
  s = run(run(s, 'craft', 0), 'retail', 0)
  const paid = run(s, 'deliver', 0, 1)
  assert.equal(paid.cash, s.cash + t.coins)
  assert.equal(paid.workshop!.stock[0], 0)
  assert.equal(paid.workshop!.filled, 1)
  assert.equal(paid.workshop!.earned, paid.income)
  assert.equal(paid.step + paid.sales + paid.sold, 0)
  assert.equal(W.board(paid).length, 0)
  assert.equal(R.apply(paid, { type: 'deliver', i: 0, at: 1 }), null)
  assert(W.marked(paid.workshop!, 0))
})
test('A missed deadline releases reserved goods with no double penalty, even after save and reload', () => {
  let s = run(start(), 'acceptOrder', 1)
  s.rep = 6
  s = run(s, 'craft', 1)
  const t = structuredClone(s.workshop!.ticket)
  s = night(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(s.workshop!.ticket, t)
  assert.equal(s.workshop!.used, 0)
  assert.equal(R.apply(s, { type: 'retail', i: 1, at: 2 }), null)
  const ok = run(run(s, 'craft', 0), 'deliver', 1)
  assert.equal(ok.workshop!.earned, t!.coins)
  const missed = night(s)
  assert.equal(missed.workshop!.missed, 1)
  assert.equal(missed.rep, 4)
  assert.equal(missed.workshop!.ticket, undefined)
  assert.match(missed.report, /到期未交/)
  assert.equal(run(missed, 'retail', 1).workshop!.stock[1], 0)
  assert.equal(night(missed).rep, 4)
})
test('Tomorrow is the actual next opening price, including snow and a reset of merchant bonuses', () => {
  for (const d of [1, 2, 6, 11, 14, 18, 42, 70, 95, 99]) {
    let s = run(established(d), 'route', 0)
    s.workshop!.stock[0] = 4
    const opening = W.quote(s, 0, R.sky(s))
    assert.equal(opening.bonus, 5)
    for (const difference of [0, 4, 13, 13]) {
      const a = run(s, 'retail', 0)
      assert.equal(a.cash - s.cash, opening.pay - difference)
      s = a
    }
    const next = night(s)
    assert.equal(s.workshop!.today[0], 4)
    for (let i = 0; i < 8; i++) {
      const prediction = W.quote(s, i, R.tomorrow(s), true)
      assert.deepEqual(W.quote(next, i, R.sky(next)), prediction)
    }
  }
})
test('Merchant delivery is a paid, shared, once per day option after selling, independent of the quota', () => {
  let s = run(start(), 'route', 0)
  const call = (v: R.State, k = 2) => R.apply(v, { type: 'freight', i: k, at: v.day })
  assert.equal(call(s), null)
  s = run(run(s, 'craft', 0), 'retail', 0)
  assert(W.truck(s))
  assert.equal(call({ ...s, cash: 23 }), null)
  assert.equal(call(s, 3), null)
  const a = run(s, 'freight', 2, 1)
  assert.equal(a.bag[2], s.bag[2] + 2)
  assert.equal(a.cash, s.cash - 24)
  assert.deepEqual(a.stock, s.stock)
  assert.equal(call(a), null)
  assert.equal(W.truck(night(a)), false)
})
test('Routes are distinct, kitchen returns one unit only, no consecutive changes before day eight', () => {
  let s = run(start(), 'route', 1)
  const first = run(s, 'craft', 0, 1)
  assert.deepEqual(first.bag, [2, 1, 2])
  const second = run(first, 'craft', 0, 3)
  assert.deepEqual(second.bag, [1, 0, 2])
  assert.equal(run(second, 'craft', 1).workshop!.used, 3)
  assert.equal(R.apply({ ...s, day: 7 }, { type: 'route', i: 2, at: 7 }), null)
  assert.equal(R.apply({ ...second, day: 8 }, { type: 'route', i: 2, at: 8 }), null)
  s = run({ ...s, day: 8, hp: 4 }, 'route', 2)
  const t = W.board(s)[0]
  s = run(s, 'acceptOrder', 0)
  s.workshop!.stock[t.needs[0][0]] = 1
  const paid = run(s, 'deliver', 0)
  assert.equal(paid.hp, 5)
  assert.equal(paid.rep, 3)
  assert.equal(paid.workshop!.switchDay, 15)
})
test('Eight real deliveries open the night market, six units delivered over three days and two workshop upgrades', () => {
  // Stock the workshop between the day 43 and 57 train deadlines. Keep storms off the test bench.
  let s = established(48)
  s.bag.fill(200)
  s.levels[4] = 3
  s.district = 6
  assert.equal(R.apply(s, { type: 'bench', i: 0, at: 48 }), null)
  for (let i = 0; i < 8; i++) {
    s = run(s, 'acceptOrder', 0)
    const id = s.workshop!.ticket!.needs[0][0]
    s = run(run(run(s, 'craft', id), 'craft', id), 'deliver', 0)
    if (i === 2) {
      const a = run(s, 'bench', 0)
      assert.equal(W.limit(a.workshop!), 3)
      assert.equal(a.cash, s.cash - 80)
      s = a
    }
    s = night(s)
  }
  assert(W.festival(s.workshop!))
  s = run(s, 'acceptOrder', 2)
  const t = s.workshop!.ticket!
  for (const [i, n] of t.needs) {
    for (let k = 0; k < n; k++) s = run(s, 'craft', i)
    if (s.day < t.due) s = night(s)
  }
  assert(W.ready(s.workshop!))
  s = night(run(s, 'deliver', 2))
  s = run(s, 'acceptOrder', 0)
  const i = s.workshop!.ticket!.needs[0][0]
  s = run(run(run(s, 'craft', i), 'craft', i), 'deliver', 0)
  s = run(s, 'bench', 1)
  assert.equal(s.stock[2], 4)
  assert.equal(night(s).stock[2], 4)
  assert.equal(R.apply(s, { type: 'bench', i: 2, at: s.day }), null)
})
test('Day 100 settles the last commitment and endless play continues to offer new ones', () => {
  const s = established(100)
  s.rep = 30
  s.workshop!.stamps = 255
  const won = run(run(s, 'acceptOrder', 0), 'night')
  assert.equal(won.mode, 'won')
  assert.equal(won.rep, 28)
  const after = run(won, 'endless')
  assert.equal(after.day, 101)
  assert.equal(W.board(after).length, 3)
  assert.equal(after.workshop!.missed, 1)
})
test('Only the host can bind the shop and simultaneous attempts never double spend, sell or pay', () => {
  const table = new Table()
  table.room.state = start()
  const players = Array.from({ length: 4 }, (): Wire => ({ send: () => {}, close: () => {} }))
  players.forEach((ws, k) => table.enter(ws, '玩家' + k, ''))
  const execute = (actor: number, type: string, i: number, rev = table.room.state.rev) =>
    table.handle(players[actor], { rev, action: { type, i, at: 1 } })
  for (const action of ['route', 'acceptOrder', 'bench']) {
    assert(!execute(1, action, 0))
    assert.equal(R.apply(table.room.state, { type: action, i: 0, at: 1 }, 1), null)
  }
  assert(execute(0, 'route', 0))
  assert(execute(0, 'acceptOrder', 0))
  assert(execute(2, 'craft', 0))
  assert(!execute(3, 'craft', 0, 2))
  assert(!execute(1, 'retail', 0))
  assert(execute(1, 'deliver', 0))
  assert(!execute(3, 'deliver', 0, 3))
  assert.equal(table.room.state.cash, 39)
  assert(execute(3, 'craft', 1))
  assert(execute(1, 'retail', 1))
  assert(!execute(2, 'retail', 1, 5))
  const before = table.room.state.cash
  assert(execute(2, 'freight', 2))
  assert(!execute(3, 'freight', 2, 6))
  assert.equal(table.room.state.cash, before - 24)
  assert.equal(table.room.state.bag[2], 2)
  assert.equal(table.room.state.rev, 7)
})
