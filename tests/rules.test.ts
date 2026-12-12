import assert from 'node:assert/strict'
import test from 'node:test'
import * as R from '../src/rules.ts'
import { Table, type Wire } from '../server/room.ts'

test('selling, gifting, refusing and overpricing are distinct from the same seed', () => {
  const s = R.fresh(17),
    o = R.offer(s)
  const deal = (i: number) => R.apply(s, { type: 'deal', i, j: 0 })!
  assert.equal(deal(0).cash, 18 + o.price)
  assert.equal(deal(0).rep, 1)
  assert.equal(deal(2).cash, 18)
  assert.equal(deal(2).rep, 3)
  assert.equal(R.count(deal(2), 0), 2)
  assert.equal(R.count(deal(3), 0), 3)
  assert.equal(deal(1).cash, 18 + (o.accept ? o.price + 5 : 0))
  assert.equal(R.apply(deal(0), { type: 'deal', i: 0, j: 0 }), null)
  assert.deepEqual(s, R.fresh(17))
})
test('stock transfer, affordability, salary and weather boundaries', () => {
  const s = R.fresh(44)
  const st = R.apply(s, { type: 'stock', i: 0 })!
  assert.equal(st.bag[0] + st.shelf[0], 3)
  assert.equal(R.apply(st, { type: 'stock', i: 7 }), null)
  const price = R.buyPrice(s, 2)
  assert.equal(R.apply({ ...s, cash: price - 1 }, { type: 'buy', i: 2 }), null)
  assert.equal(R.apply({ ...s, cash: price }, { type: 'buy', i: 2 })!.cash, 0)
  const storm = { ...s, day: 7, cash: 0, hired: [true, true, true] }
  assert.equal(R.damage(storm), 4)
  assert.equal(R.damage({ ...storm, levels: [0, 0, 0, 0, 2] }), 2)
  const next = R.apply(storm, { type: 'night' })!
  assert.equal(next.hp, 2)
  assert.deepEqual(next.hired, [false, false, false])
  assert.equal(next.energy, 2)
})
test('night deducts stock before harvest and cannot revive an exhausted shop', () => {
  const s = { ...R.fresh(5), hp: 1, bag: [0, 0, 0], shelf: [0, 1, 0], levels: [0, 1, 0, 0, 0] }
  const lost = R.apply(s, { type: 'night' })!
  assert.equal(lost.mode, 'lost')
  assert.equal(R.apply(lost, { type: 'buy', i: 0 }), null)
  const safe = R.apply({ ...s, bag: [1, 0, 0] }, { type: 'night' })!
  assert.equal(safe.hp, 1)
  assert.equal(R.count(safe, 0), 1)
})
test('one visit per location, one payout per letter, no funds from repeated hire', () => {
  const s = R.fresh(125)
  const route = { type: 'trip', i: 0, j: 0 }
  const next = R.apply(s, route)!
  assert.equal(R.apply(next, route), null)
  const letter = R.apply(next, { type: 'event' })!
  assert.equal(R.apply(letter, { type: 'event' }), null)
  assert.equal(R.count(letter, 2), R.count(next, 2) + 3)
  const a = R.apply({ ...letter, rep: 12, cash: 100 }, { type: 'hire', i: 1 })!
  const f = R.apply(a, { type: 'fire', i: 1 })!
  assert.equal(R.apply(f, { type: 'hire', i: 1 })!.energy, a.energy)
})
test('simultaneous orders commit once, only the host advances time; remove/rejoin and room capacity', () => {
  const t = new Table()
  function client() {
    const data: any[] = []
    const ws: Wire = { send: (m) => data.push(JSON.parse(m)), close: () => {} }
    t.enter(ws, 'A', '')
    return { ws, data }
  }
  const a = client(),
    b = client()
  client()
  client()
  assert.equal(client().data[0].stop, true)
  const msg = { rev: 0, action: { type: 'deal', i: 0, j: 0 } }
  assert.equal(t.handle(a.ws, msg), true)
  assert.equal(t.handle(b.ws, msg), false)
  assert.equal(t.room.state.sales, 1)
  assert.equal(t.handle(b.ws, { rev: 1, action: { type: 'night' } }), false)
  t.leave(b.ws)
  const re = structuredClone(t.room)
  const restored = new Table(re)
  restored.enter(b.ws, 'B', b.data[0].welcome.token)
  assert.equal(restored.online.get(b.ws)?.id, 1)
  assert.equal(restored.room.state.sales, 1)
  assert.equal(t.handle(a.ws, { remove: 1 }), true)
  assert.equal(client().data[0].welcome.id, 1)
})
test('community works use only available resources and change each supply line', () => {
  let s = { ...R.fresh(82), cash: 1000, bag: [100, 100, 100] }
  assert.equal(R.apply(s, { type: 'district' }), null)
  for (const project of R.projects) {
    s.day = project.at
    const previous = s,
      old = R.offer(s)
    s = R.apply(s, { type: 'district' })!
    assert.equal(previous.cash - s.cash, project.cost[3])
    assert.equal(s.district, previous.district + 1)
    if (s.district === 1) assert.equal(R.trip(s, 0).cash, 13)
    if (s.district === 2) assert.equal(R.trip(s, 2).amount - R.trip(previous, 2).amount, 2)
    if (s.district === 3) assert.equal(R.trip(s, 1).amount - R.trip(previous, 1).amount, 2)
    if (s.district === 4) assert.equal(R.trip(s, 3).amount - R.trip(previous, 3).amount, 2)
    if (s.district === 5) assert.equal(R.offer(s).price - old.price, 3 * old.qty)
    if (s.district === 6) assert.equal(R.threat({ ...previous, day: 84 }) - R.threat({ ...s, day: 84 }), 3)
  }
  assert.equal(R.apply(s, { type: 'district' }), null)
})
test('100 day campaign transitions and endless mode across repeatable supply routes', () => {
  const results = []
  for (let seed = 0; seed < 12; seed++) {
    let s = R.fresh(seed)
    const go = (type: string, i?: number, j?: number) => {
      const n = R.apply(s, { type, i, j })
      if (n) s = n
      return !!n
    }
    for (let d = 1; d <= 100; d++) {
      if (s.mode === 'perk') go('perk', R.options(s)[0])
      if (s.mode === 'lost') break
      if (d === 1) go('event')
      const deficits = R.need(s).map((n, i) => ({ i: i + 1, priority: n - R.count(s, i) }))
      deficits.sort((a, b) => b.priority - a.priority)
      for (const { i } of deficits) go('trip', i, 0)
      go('trip', 0, 0)
      for (let n = 0; n < s.total; n++) {
        const o = R.offer(s)
        for (let k = 0; k < o.qty; k++) {
          if (s.shelf[o.item] >= o.qty) break
          if (!s.bag[o.item]) go('buy', o.item)
          go('stock', o.item)
        }
        if (!go('deal', 0, n)) assert(go('deal', 3, n))
      }
      if (s.hp < 5) go('fix')
      for (const i of [2, 0, 1, 4, 3])
        if (
          R.count(s, 2) >= R.buildCost(s, i).parts + R.need(s)[2] &&
          s.cash >= R.buildCost(s, i).cash + 16
        )
          go('build', i)
      for (let i = 0; i < 3; i++) while (R.count(s, i) < R.need(s)[i] && go('buy', i)) {}
      if (s.hp < 6 && R.count(s, 2) >= 2 + R.need(s)[2]) go('fix')
      if (s.cash > 120) go('hire', 1)
      assert(go('night'))
      assert([...s.bag, ...s.shelf, s.cash, s.rep, s.hp].every((n) => Number.isSafeInteger(n) && n >= 0))
    }
    results.push(s.record)
    if (s.record === 100) {
      assert.equal(s.mode, 'won')
      assert(go('endless'))
      assert.equal(s.day, 101)
    }
  }
  console.log('days survived by a scripted policy', results)
  assert(results.includes(100))
})
