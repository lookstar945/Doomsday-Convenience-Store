import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../src/rules.ts'
import * as V from '../src/voyage.ts'
import * as G from '../src/guild.ts'
import * as X from '../src/express.ts'
import * as W from '../src/workshop.ts'
import { Table, type Wire } from '../server/room.ts'

const start = (seed = 9) => G.begin(R.fresh(seed))
const cost = (s: R.State, k: number) => G.costs(s, k, R.need(s), R.fees(s))
function prepared(day: number, seed = 9) {
  const s = start(seed)
  s.day = day
  s.cash = 4000
  s.district = 6
  s.levels[4] = 3
  s.stock = Array.from({ length: R.unlocked(s) }, (_, i) => R.quota(i))
  s.bag = s.stock.map(() => 100)
  s.shelf = s.stock.map(() => 1)
  G.morning(s)
  return s
}
function run(s: R.State, type: string, i?: number, j?: number, actor = 0) {
  const n = R.apply(s, { type, i, j, at: s.day }, actor)
  assert(n, `day ${s.day}, ${type}(${i}, ${j})`)
  assert.equal(n.rev, s.rev + 1)
  return n
}
function refuse(s: R.State, type: string, i?: number, j?: number, actor = 0, at = s.day) {
  const copy = structuredClone(s)
  assert.equal(R.apply(s, { type, i, j, at }, actor), null, type)
  assert.deepEqual(s, copy)
}
function night(s: R.State) {
  const n = run(s, 'night')
  return n.mode === 'perk' ? run(n, 'perk', R.options(n)[0]) : n
}

test('Existing shops retain the entire day, then join on the next complete round', () => {
  const prev = run(V.begin(R.fresh(42)), 'craft', 0)
  for (const d of [1, 4, 5, 6, 25, 99, 100, 108]) {
    prev.day = d
    const s = G.begin(prev)
    const { guild, ...rest } = s
    assert.deepEqual(rest, prev)
    assert.equal(G.begin(s), s)
    assert.equal(guild!.start, 5 * Math.ceil(d / 5) + 1)
    assert.equal(G.active(s), false)
    assert.deepEqual(R.offer(s), R.offer(prev))
    assert.equal(R.buyPrice(s, 0), R.buyPrice(prev, 0))
    refuse(s, 'compete', 0, 2)
  }
  const s = prepared(5)
  delete s.guild
  const n = night(G.begin(s))
  assert.equal(n.day, 6)
  assert(G.active(n))
  assert.equal(n.guild!.fairs, 0)
  assert(n.guild!.plan.points > 0)
  assert.deepEqual(n.guild!.heat, [0, 0, 0])
})
test('Daily train and previous editions never enable merchant actions or prices', () => {
  const daily = X.challenge(R.fresh(20261212))
  assert.equal(G.begin(daily), daily)
  for (const s of [daily, V.begin(R.fresh(33)), R.fresh(33)]) {
    for (const a of ['guildVote', 'compete', 'future', 'guildAid']) refuse(s, a, 0, 1)
    assert.equal(G.hazard(s), undefined)
    assert.deepEqual(G.shift(s, 0), G.shifts[1])
  }
})
test('Every three rounds rotate all rivals, plans are stable, exhibition recipes are available', () => {
  for (let seed = 0; seed < 24; seed++) {
    assert.equal(G.opponent(seed, 1), 0)
    for (let d = 1; d <= 100; d++) {
      if (d % 15 === 1)
        assert.equal(new Set([d, d + 5, d + 10].map((day) => G.opponent(seed, day))).size, 3)
      assert.equal(G.opponent(seed, d), G.opponent(seed, d - G.turn(d) + 1))
      const s = prepared(d, seed)
      const plan = s.guild!.plan
      assert(G.streets[plan.street] && plan.points > 0 && plan.points <= 5)
      G.morning(s)
      assert.deepEqual(s.guild!.plan, plan)
      for (const k of [0, 1, 2]) {
        const fees = cost(s, k)
        assert(W.unlocked(s, fees.ware))
        assert(G.streets[k].wares.includes(fees.ware))
        assert.equal(G.shift(s, fees.item).buy, 0)
      }
    }
  }
})
test('Malformed, late, duplicate and unauthorized requests preserve the entire state', () => {
  const s = start()
  for (const k of [-1, 3, 1.5, NaN]) refuse(s, 'compete', k, 1)
  for (const m of [-1, 4, 1.5, NaN]) refuse(s, 'compete', 0, m)
  refuse(s, 'compete', 1, 1, 0, 0)
  refuse(s, 'compete', 1, 1, 2)
  refuse(s, 'guildVote', 1)
  refuse(s, 'guildVote', 1, 0, 4)
  assert.equal(R.apply(s, { type: 'compete', i: 0, j: 1 }), null)
  const vote = run(s, 'guildVote', 2, undefined, 1)
  assert.equal(run(vote, 'guildVote', 2, undefined, 1).guild!.votes[1], -1)
  const done = run(vote, 'compete', 2, 1)
  assert.deepEqual(done.guild!.plan, s.guild!.plan)
  assert.deepEqual(done.guild!.votes, [-1, -1, -1, -1])
  assert.equal(done.energy, s.energy)
  refuse(done, 'guildVote', 1, 0, 2)
  refuse(done, 'compete', 2, 2)
  const next = night(done)
  assert.equal(next.guild!.move, undefined)
  assert.deepEqual(next.guild!.theirs, G.projected(s.guild!))
  refuse(next, 'compete', 1, 1, 0, 1)
})
test('Only successful sales add supply, two opening orders can fund a free move', () => {
  const s = start()
  for (const i of [2, 3]) {
    const n = run(s, 'deal', i, 0)
    assert.equal(n.sold, 0)
    assert.deepEqual(n.guild!.sales, [0, 0, 0])
  }
  const accepted = new Set<boolean>()
  for (let seed = 0; seed < 24; seed++) {
    const p = start(seed),
      o = R.offer(p)
    accepted.add(o.accept)
    assert.equal(run(p, 'deal', 1, 0).guild!.sales[0], Number(o.accept))
  }
  assert.equal(accepted.size, 2)
  const sale = run(s, 'deal', 0, 0)
  refuse(sale, 'compete', 1, 0)
  const two = run(sale, 'deal', 0, 1, 3)
  assert.deepEqual(two.guild!.sales, [1, 1, 0])
  const move = run(two, 'compete', 1, 0)
  assert.equal(move.cash, two.cash)
  assert.deepEqual(move.bag, two.bag)
  assert.deepEqual(move.guild!.ours, [0, 2, 0])
  assert.deepEqual(night(move).guild!.sales, [0, 0, 0])
})
test('Dispatch may spend only the combined shelf and bag surplus', () => {
  for (const d of [1, 6, 26, 51, 76, 101]) {
    for (let k = 0; k < 3; k++) {
      const s = prepared(d),
        { item, n } = cost(s, k),
        reserve = R.need(s)[item]
      s.bag[item] = reserve
      s.shelf[item] = n - 1
      refuse(s, 'compete', k, 1)
      s.shelf[item]++
      const next = run(s, 'compete', k, 1)
      assert.equal(R.count(next, item), reserve)
      assert.equal(next.guild!.ours[k], 3)
      assert.equal(G.market(next, k).supplied, G.market(s, k).supplied + 2)
    }
  }
})
test('Booths preserve payroll and stop after two until the next round', () => {
  let s = prepared(3)
  s.hired[1] = true
  const p = cost(s, 0)
  s.cash = p.coins + R.fees(s) - 1
  refuse(s, 'compete', 0, 2)
  s.cash++
  const paid = run(s, 'compete', 0, 2)
  assert.equal(paid.cash, R.fees(s))
  assert.equal(paid.guild!.ours[0], 4)
  s = night(paid)
  assert(s.hired[1])
  s.cash = 800
  s = night(run(s, 'compete', 1, 2))
  assert.equal(s.guild!.paid, p.coins * 2)
  refuse(s, 'compete', 2, 2)
  s = night(s)
  assert.equal(s.guild!.booths, 0)
  assert.equal(run(s, 'compete', 1, 2).guild!.booths, 1)
})
test('Exhibitions never touch reserved quantities, have one slot and scale to two units', () => {
  for (const day of [4, 54]) {
    const s = prepared(day),
      w = s.workshop!,
      c = cost(s, 1)
    w.ticket = { kind: 1, due: day + 3, needs: [[c.ware, 2]], coins: 10, rep: 1 }
    assert.equal(c.units, day === 4 ? 1 : 2)
    w.stock[c.ware] = c.units + 1
    refuse(s, 'compete', 1, 3)
    w.stock[c.ware]++
    const done = run(s, 'compete', 1, 3)
    assert.equal(done.workshop!.stock[c.ware], 2)
    assert(W.ready(done.workshop!))
    assert.equal(done.guild!.ours[1], 5)
    const n = night(done)
    n.workshop!.stock.fill(5)
    refuse(n, 'compete', 2, 3)
    const again = night(n)
    assert.equal(run(again, 'compete', 2, 3).guild!.exhibits, 2)
  }
})
test('Supply forecasts include the rival and dispatch and take effect only the next morning', () => {
  const prices = new Set<number>()
  for (let seed = 1; seed <= 36; seed++) {
    const s = prepared(2, seed),
      k = seed % 3
    const n = run(s, 'compete', k, 1)
    assert.deepEqual(R.offer(n), R.offer(s))
    for (const i of [0, 1, 2]) {
      const m = G.market(n, i)
      assert(m.demand >= 1 && m.demand <= 3)
      assert.equal(m.supplied, Number(n.guild!.plan.street === i) + 2 * Number(k === i))
      assert.equal(m.heat, Math.sign(m.demand - m.supplied))
      prices.add(m.heat)
    }
    const next = night(n)
    for (const [i, p] of G.streets.entries()) assert.equal(next.guild!.heat[p.item], G.market(n, i).heat)
  }
  assert.equal(prices.size, 3)
})
test('Buy, prepare and sale prices agree per unit, other goods and workshop quotes are unaffected', () => {
  for (const change of [-1, 1]) {
    const s = prepared(53)
    const { item, price, qty } = R.offer(s)
    const normal = R.buyPrice(s, item)
    const quote = W.quote(s, 0, R.sky(s))
    const rare = R.buyPrice(s, 4)
    s.guild!.heat.fill(change)
    assert.equal(R.buyPrice(s, item), normal + G.shift(s, item).buy)
    assert.equal(R.offer(s).price, price + G.shift(s, item).sell * qty)
    assert.equal(R.buyPrice(s, 4), rare)
    assert.deepEqual(W.quote(s, 0, R.sky(s)), quote)
    s.bag[item] = s.shelf[item] = 0
    s.perks = [14]
    const p = R.orderPlan(s)!
    const total = Array.from({ length: qty }, (_, i) => R.buyPrice(s, item, i)).reduce((a, b) => a + b)
    assert.equal(p.cost, total)
    const n = run(s, 'prepare', s.step, total)
    assert.equal(n.cash, s.cash - total)
    const o = R.offer(n)
    const sold = run(n, 'deal', 0, n.step)
    assert.equal(sold.cash, n.cash + o.price)
    assert.equal(sold.guild!.sales[item], qty)
    assert(R.offer(sold).item >= 3)
  }
})
function calamity(seed: number, day = 11) {
  const round = prepared(day, seed)
  return prepared(G.hazard(round)!.day, seed)
}
test('All three incidents have one deadline, a skipped response affects only the next quota and price', () => {
  assert.equal(G.hazard(prepared(10)), undefined)
  const types = new Set<number>()
  for (let seed = 0; seed < 24; seed++) {
    const s = calamity(seed),
      h = G.hazard(s)!
    types.add(h.street)
    assert.ok(s.day >= 12 && s.day <= 14)
    refuse({ ...s, day: s.day - 1 }, 'guildAid', h.street, 1)
    s.guild!.sales[h.item] = 6
    s.rep = 5
    s.workshop!.level = 2
    assert(G.market(s, h.street).shock)
    const after = night(s)
    assert.equal(after.hp, s.hp)
    assert.equal(after.rep, 3)
    assert.equal(after.guild!.heat[h.item], 1)
    assert.equal(after.stock[h.item], R.quota(h.item) + 1 - 2)
    refuse(after, 'guildAid', h.street, 1)
    assert.equal(night(after).stock[h.item], R.quota(h.item) + 1)
  }
  assert.equal(types.size, 3)
})
test('Both emergency responses protect reserves, work in either action order and cannot be duplicated', () => {
  for (const start of [11, 26, 51, 76]) {
    for (const j of [0, 1]) {
      const s = calamity(41, start),
        h = G.hazard(s)!
      s.hired[1] = true
      s.shelf[h.item] = 0
      s.bag[h.item] = R.need(s)[h.item] + h.n - 1
      s.cash = R.fees(s) + h.cash - 1
      refuse(s, 'guildAid', h.street, j)
      s.bag[h.item]++
      s.cash++
      s.sold = 5
      s.guild!.sales[h.item] = 8
      refuse(s, 'guildAid', (h.street + 1) % 3, j)
      refuse(s, 'guildAid', h.street, 2)
      const n = j ? run(s, 'compete', h.street, 0) : s
      const done = run(n, 'guildAid', h.street, j, 3)
      refuse(done, 'guildAid', h.street, 1 - j)
      const both = j ? done : run(done, 'compete', h.street, 0)
      assert.equal(both.guild!.ours[h.street], 3)
      assert.equal(both.guild!.rescues, 1)
      assert.equal(both.rep, s.rep + 3)
      assert.equal(both.cash, s.cash - (j ? h.cash : 0))
      assert.equal(both.bag[h.item], s.bag[h.item] - (j ? 0 : h.n))
      const after = night(both)
      assert.equal(after.stock[h.item], R.quota(h.item))
      assert.equal(after.guild!.heat[h.item], -1)
      assert.equal(after.guild!.aided, false)
    }
  }
})
test('Only strict leads after the rival moves win a match, failure to survive cancels the award', () => {
  for (const margin of [3, 4]) {
    const s = prepared(5)
    Object.assign(s.guild!, { ours: [margin, 1, 0], plan: { street: 0, points: 3 } })
    const n = night(s)
    const g = n.guild!,
      won = margin === 4
    assert.deepEqual(g.archive[0].theirs, [3, 0, 0])
    assert.equal(g.archive[0].won, won)
    assert.equal(n.cash - s.cash, won ? 18 : 0)
    assert.equal(n.rep - s.rep, won ? 3 : 0)
    assert.equal(g.pins, won ? 1 : 0)
    assert.deepEqual(g.ours, [0, 0, 0])
    assert.equal(night(n).guild!.fairs, 1)
    s.hp = 1
    s.bag.fill(0)
    s.shelf.fill(0)
    const lost = night(s)
    assert.equal(lost.mode, 'lost')
    assert.equal(lost.guild!.fairs, 0)
    assert.equal(lost.guild!.pins, 0)
  }
})
test('Twenty settlements award nine different pins once each and retain five independent reports', () => {
  let state = prepared(5)
  const awarded: number[] = []
  for (let day = 5; day <= 100; day += 5) {
    const s = prepared(day)
    s.guild = state.guild
    s.guild!.ours = [12, 13, 14]
    s.guild!.theirs = [0, 0, 0]
    const opponent = G.opponent(s.seed, day)
    state = night(s)
    const g = state.guild!,
      m = g.archive[0]
    assert.equal(m.day, day)
    assert.equal(m.prize, G.prize(s))
    assert.equal(m.rival, opponent)
    assert.equal(g.fairs, day / 5)
    const index = G.pinGoals.indexOf(g.victories[opponent])
    assert.equal(m.pin, index < 0 ? -1 : opponent * 3 + index)
    if (m.pin >= 0) awarded.push(m.pin)
  }
  assert.deepEqual(awarded.sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8])
  assert.equal(state.guild!.pins, 511)
  assert.deepEqual(
    state.guild!.archive.map((m) => m.day),
    [100, 95, 90, 85, 80],
  )
  assert.equal(state.guild!.sealed, 0)
})
test('All four stories, host selection, switching, last settlement and endless lock', () => {
  const s = prepared(100)
  refuse(s, 'future', 1)
  assert.equal(night(s).guild!.sealed, 3)
  s.guild!.exhibits = 8
  assert.equal(night(s).guild!.sealed, 2)
  s.guild!.rescues = 8
  assert.equal(night(s).guild!.sealed, 1)
  s.guild!.victories = [4, 4, 3]
  s.guild!.ours = [12, 12, 12]
  assert.equal(G.ending(s.guild!), 1)
  assert.equal(G.ending(s.guild!, true), 0)
  assert.equal(G.wins(s.guild!), 11)
  assert.equal(night(s).guild!.sealed, 0)
  refuse(s, 'future', 0)
  refuse(s, 'future', 2, undefined, 1)
  const signed = run(s, 'future', 1)
  refuse(signed, 'future', 1)
  const win = night(run(signed, 'future', 2))
  assert.equal(win.guild!.sealed, 2)
  const n = run(win, 'endless')
  assert.equal(n.day, 101)
  assert.equal(G.ending(n.guild!), 2)
  assert.equal(n.guild!.fairs, 1)
  refuse(n, 'future', 0)
  assert.equal(run(n, 'compete', 1, 2).guild!.move!.points, 4)
})
test('Four seats share a single move and rescue with stale, vacated and guest commands rejected', () => {
  const t = new Table()
  t.room.state = calamity(24)
  const h = G.hazard(t.room.state)!
  const players: Wire[] = Array.from({ length: 4 }, () => ({ send() {}, close() {} }))
  players.forEach((p, k) => t.enter(p, String(k), ''))
  const act = (k: number, type: string, i: number, j?: number, rev = t.room.state.rev) =>
    t.handle(players[k], { action: { type, i, j, at: h.day }, rev })
  assert(act(1, 'guildVote', 2))
  assert.equal(t.room.state.guild!.votes[1], 2)
  assert(!act(1, 'compete', 1, 2))
  assert(!act(1, 'future', 1))
  const rev = t.room.state.rev
  assert(t.handle(players[0], { remove: 1 }))
  assert.equal(t.room.state.rev, rev + 1)
  assert.equal(t.room.state.guild!.votes[1], -1)
  assert(!act(1, 'guildVote', 1))
  assert(!act(3, 'guildAid', h.street, 1, rev))
  assert(act(3, 'guildAid', h.street, 1))
  assert(!act(2, 'guildAid', h.street, 1))
  assert(act(2, 'guildVote', 0))
  assert(act(0, 'compete', 0, 1))
  assert(!act(0, 'compete', 1, 2))
  assert.deepEqual(t.room.state.guild!.votes, [-1, -1, -1, -1])
  assert.equal(t.room.state.guild!.rescues, 1)
})
test('The first-round walkthrough can earn the first pin without buying anything across 1000 new shops', () => {
  const trips = [
    [1, 2],
    [3, 1],
    [2, 3],
    [1, 2],
    [3, 1],
  ]
  for (let seed = 1; seed <= 1000; seed++) {
    let s = run(run(start(seed), 'deal', 0, 0), 'deal', 0, 1)
    for (let d = 1; d <= 5; d++) {
      for (const place of trips[d - 1]) s = run(s, 'trip', place, 0)
      const g = s.guild!
      const short = G.projected(g).map((n, k) => n - g.ours[k])
      const zone = d === 5 ? [1, 2, 0].find((k) => short[k] >= 0 && short[k] < 3) : d % 2 ? 1 : 2
      assert.notEqual(zone, undefined, 'no route on seed ' + seed)
      s = night(run(s, 'compete', zone, d === 1 ? 0 : 1))
    }
    assert.equal(s.guild!.pins, 1, 'seed ' + seed)
    assert.equal(s.day, 6)
  }
})
