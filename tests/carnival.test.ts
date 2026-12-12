import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../src/rules.ts'
import * as F from '../src/carnival.ts'
import * as Q from '../src/rush.ts'
import * as G from '../src/guild.ts'
import * as X from '../src/express.ts'
import * as W from '../src/workshop.ts'
import { Table, type Wire } from '../server/room.ts'

const start = (seed = 9, path = 1) => F.begin(R.fresh(seed), undefined, path)
function prepared(day: number, seed = 9) {
  const s = start(seed)
  s.day = day
  s.district = 6
  s.levels[4] = 3
  s.cash = 20000
  s.bag = Array(15).fill(100)
  s.shelf = Array(15).fill(1)
  s.stock = Array(15).fill(5)
  s.carnival!.stars = 200
  G.morning(s)
  F.morning(s)
  return s
}
function act(s: R.State, type: string, i?: number, j?: number, actor = 0, now = 1000, team = 1) {
  const next = R.apply(s, { type, i, j, at: s.day }, actor, now, team)
  assert(next, `day ${s.day} · ${type}(${i},${j})`)
  assert.equal(next.rev, s.rev + 1)
  return next
}
function refuse(s: R.State, type: string, i?: number, j?: number, actor = 0) {
  const before = structuredClone(s)
  assert.equal(R.apply(s, { type, i, j, at: s.day }, actor), null, type)
  assert.deepEqual(s, before)
}
function input(s: R.State, i = 0, wrong = false): R.Action {
  const t = s.carnival!.rush!.tickets[i]!
  const k = t.items[Q.index(t)]
  return { type: 'mix', at: s.day, i, j: wrong ? (k + 1) % 3 : k, x: t.id, y: t.version }
}
function play(s: R.State, actor = 0, i = 0, wrong = false, now = 2000) {
  const next = R.apply(s, input(s, i, wrong), actor, now)
  assert(next)
  return next
}
function complete(s: R.State) {
  for (let k = 0; k < 110 && s.carnival!.rush; k++) {
    const i = s.carnival!.rush!.tickets.findIndex(Boolean)
    s = play(s, 0, i)
  }
  assert(!s.carnival!.rush)
  return s
}

test('Four openings change starting resources, rescue, freight and daily shortages independently', () => {
  const [aid, basic, trade, dark] = [0, 1, 2, 3].map((k) => start(74, k))
  assert.deepEqual(aid.bag.slice(0, 3), [3, 3, 2])
  assert.equal(aid.carnival!.guards, 1)
  assert.equal(basic.cash, 18)
  assert.equal(trade.cash, 90)
  assert.equal(R.buyPrice(trade, 1), R.buyPrice(basic, 1) + 2)
  assert.equal(dark.hp, 4)
  const seen = new Set()
  for (let day = 1; day <= 100; day++) {
    basic.day = dark.day = day
    const k = F.hardship(dark)
    seen.add(k)
    assert.deepEqual(
      R.need(dark),
      R.need(basic).map((n, i) => n + Number(i === k)),
    )
  }
  assert.equal(seen.size, 3)
})
test('Old shops keep the current day intact. Daily express keeps its original rules', () => {
  const old = act(G.begin(R.fresh(6)), 'cat')
  const imported = F.begin(structuredClone(old))
  const { carnival, ...rest } = imported
  assert.deepEqual(rest, old)
  assert.equal(carnival!.start, 2)
  refuse(imported, 'openFete', 0)
  assert.equal(F.active(act(imported, 'night')), true)
  const daily = X.challenge(R.fresh(20261212))
  assert.equal(F.begin(daily), daily)
  assert(!daily.carnival)
  refuse(daily, 'openFete', 0)
})
test('Guard triggers exactly once at night and can be purchased only with enough stars', () => {
  let s = start(1, 0)
  s.hp = 1
  s.bag.fill(0)
  s.shelf.fill(0)
  refuse(s, 'relight')
  s = act(s, 'night')
  assert.equal(s.hp, 2)
  assert.equal(s.carnival!.saved, 1)
  assert.equal(s.carnival!.guards, 0)
  assert.equal(act(s, 'night').mode, 'lost')
  s.carnival!.stars = 5
  refuse(s, 'relight')
  s.carnival!.stars++
  const lit = act(s, 'relight')
  assert.equal(lit.carnival!.stars, 0)
  lit.carnival!.stars = 100
  refuse(lit, 'relight')
  assert.equal(act(lit, 'night').carnival!.saved, 2)
})
test('An accident on the road can spend a lamp immediately', () => {
  const s = start(2, 0)
  while (!R.trip(s, 0).bad) s.seed++
  s.hp = 1
  const safe = act(s, 'trip', 0, 1)
  assert.equal(safe.hp, 2)
  assert.equal(safe.mode, 'open')
  assert.equal(safe.carnival!.saved, 1)
  assert.equal(safe.day, s.day)
})
test('Seeded calendars give one visitor per five days, no repeats for a full deck, and a year-end festival', () => {
  const decks = new Set<string>()
  for (let seed = 0; seed < 24; seed++) {
    const s = start(seed)
    const ids: number[] = []
    for (s.day = 1; s.day <= 150; s.day++) {
      const e = F.visitor(s)!
      assert.deepEqual(e, F.visitor(structuredClone(s)))
      if (F.visiting(s)) {
        assert.equal(Math.floor((s.day - 1) / 5), ids.length)
        assert.notEqual(e.id, ids.at(-1))
        ids.push(e.id)
      }
    }
    assert.equal(new Set(ids.slice(0, 15)).size, 15)
    assert.equal(new Set(ids.slice(15)).size, 15)
    decks.add(ids.join(','))
    assert.equal(new Set([1, 10, 20].map((d) => Q.theme(seed, d))).size, 3)
    assert.equal(Q.theme(seed, 100), 3)
    assert.equal(Q.theme(seed, 200), 3)
  }
  assert.equal(decks.size, 24)
})
test('All 30 choices work once per visit. Consignments settle after two mornings without a reroll', () => {
  const possible = new Set()
  for (let d = 1; d <= 75; d++) {
    const s = prepared(d)
    if (!F.visiting(s)) continue
    const e = F.visitor(s)!
    refuse(s, 'visitCart', e.id, 2)
    refuse(s, 'visitCart', e.id, 1, 2)
    for (let j = 0; j < 2; j++) {
      let next = act(s, 'visitCart', e.id, j)
      possible.add(e.id + '-' + j)
      refuse(next, 'visitCart', e.id, 1 - j)
      assert.equal(next.carnival!.resolved, 1)
      const parcel = next.carnival!.parcel
      if (!parcel) continue
      assert.deepEqual(parcel, act(structuredClone(s), 'visitCart', e.id, j).carnival!.parcel)
      const before = next.cash
      next.day++
      F.morning(next)
      assert.equal(next.cash, before)
      next.day++
      F.morning(next)
      assert.equal(next.cash, before + (parcel.good ? parcel.value : Math.floor(parcel.value / 4)))
      assert.equal(next.carnival!.parcel, undefined)
      const balance = next.cash
      F.morning(next)
      assert.equal(next.cash, balance)
    }
  }
  assert.equal(possible.size, 30)
})
test('Visitors cannot spend the night reserve or payroll', () => {
  let checked = 0
  for (let d = 1; d <= 75; d++) {
    const s = prepared(d)
    if (!F.visiting(s)) continue
    const e = F.visitor(s)!
    s.hired.fill(true)
    s.shelf.fill(0)
    s.bag.splice(0, 3, ...R.need(s))
    F.choices(s, R.goods, R.need(s), R.fees(s)).forEach((o, j) => {
      if (o.cost) s.cash = o.cost
      if (o.cost || o.take !== undefined) {
        refuse(s, 'visitCart', e.id, j)
        checked++
      }
    })
  }
  assert(checked >= 15)
})
test('Eight trainings at most, each limited to the current offer, paid redraw once per draw', () => {
  let s = start()
  const initial = s.carnival!.offers
  refuse(s, 'redraw', 0)
  s.carnival!.stars = 1
  s = act(s, 'redraw', 0)
  assert.equal(s.carnival!.stars, 0)
  assert(s.carnival!.offers.some((k) => !initial.includes(k)))
  s.carnival!.stars = 4
  refuse(s, 'redraw', 0)
  refuse(s, 'talent', 5, 0)
  const k = s.carnival!.offers[0]
  s = act(s, 'talent', k, 0)
  refuse(s, 'talent', k, 0)
  assert.equal(s.carnival!.offers.length, 0)
  s.day = 11
  F.morning(s)
  assert.equal(s.carnival!.offers.length, 3)
  s.day = 150
  F.morning(s)
  for (let n = 1; n < 8; n++) {
    const f = s.carnival!
    assert(f.offers.length && f.offers.every((i) => f.talents[i] < 3))
    s = act(s, 'talent', f.offers[0], n)
  }
  assert.equal(s.carnival!.trained, 8)
  assert(Math.max(...s.carnival!.talents) <= 3)
  assert.deepEqual(s.carnival!.offers, [])
  refuse(s, 'talent', 0, 8)
})
test('First sale bonus, first-unit pricing and fifth-order star are applied only on qualifying sales', () => {
  const base = prepared(1)
  base.shelf.fill(6)
  const s = structuredClone(base)
  s.carnival!.talents[0] = 3
  assert.equal(R.buyPrice(s, 0), R.buyPrice(base, 0) - 1)
  assert.equal(R.buyPrice(s, 0, 1), R.buyPrice(base, 0))
  assert.equal(R.buyPrice(act(s, 'buy', 0), 0), R.buyPrice(base, 0))
  assert.equal(act(s, 'deal', 0, 0).cash, act(base, 'deal', 0, 0).cash + 6)
  s.sold = 4
  assert.equal(act(s, 'deal', 3, 0).carnival!.stars, s.carnival!.stars)
  assert.equal(act(s, 'deal', 0, 0).carnival!.stars, s.carnival!.stars + 1)
})
test('Free first craft keeps the artisan refund once and resets overnight', () => {
  let s = prepared(1)
  s.workshop!.route = 1
  s.carnival!.talents[1] = 2
  const first = W.recipes[0].parts[0]
  const before = R.count(s, first[0])
  s = act(s, 'craft', 0)
  assert.equal(s.cash, 20003)
  assert.equal(s.workshop!.used, 0)
  assert.equal(W.refund(s.workshop!), false)
  assert.equal(W.canChange(s), false)
  assert.match(act(s, 'night').report, /工坊加工 1 次/)
  s = act(s, 'craft', 0)
  assert.equal(s.workshop!.used, 1)
  assert.equal(R.count(s, first[0]), before - 2 * first[1] + 1)
  s = act(s, 'night')
  assert(W.refund(s.workshop!))
  assert.equal(s.carnival!.firstCraft, true)
})
test('Self-supply, cat care, wage reduction and station exploration affect real shop actions', () => {
  const s = prepared(1)
  s.hp = 4
  s.hired.fill(true)
  const prev = structuredClone(s)
  const normal = act(prev, 'night')
  s.carnival!.talents = [0, 0, 3, 2, 3]
  assert.equal(R.fees(s), R.fees(prev) - 2)
  assert.equal(act(s, 'cat').hp, 5)
  assert.equal(R.trip(s, 0).risk, R.trip(prev, 0).risk - 15)
  assert.equal(R.trip(s, 0).amount, R.trip(prev, 0).amount + 1)
  const trip = act(s, 'trip', 0, 0)
  assert.equal(trip.energy, s.energy)
  refuse(trip, 'trip', 0, 0)
  const stocked = act(s, 'night')
  for (let i = 0; i < 3; i++) assert.equal(R.count(stocked, i), R.count(normal, i) + 1)
})
test('All nine expansions charge exact costs, obey unlock days and preserve the payroll and parts reserve', () => {
  const early = prepared(1)
  refuse(early, 'extend', 0, 0)
  const cash = prepared(3)
  cash.hired.fill(true)
  cash.cash = 110
  refuse(cash, 'extend', 1, 0)
  cash.cash = 200
  cash.bag[2] = R.need(cash)[2]
  refuse(cash, 'extend', 2, 0)
  let s = prepared(60)
  const before = structuredClone(s)
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      refuse(s, 'extend', i, j, 1)
      s = act(s, 'extend', i, j)
      refuse(s, 'extend', i, j)
    }
    refuse(s, 'extend', i, 3)
  }
  assert.equal(s.cash, 20000 - 10170)
  assert.equal(s.carnival!.stars, 149)
  assert.equal(s.bag[2], 10)
  assert.equal(R.capacity(s), R.capacity(before) + 1)
  assert.equal(Q.schedule(s, 1).seconds, 56)
  assert.equal(Q.schedule(s, 1).slots, 3)
  assert.equal(Q.schedule(s, 4).slots, 4)
  s.hp = 4
  const next = act(s, 'night')
  assert.equal(next.hp, 5)
  assert.equal(next.total, act(before, 'night').total + 1)
})
test('Expired, duplicate, wrong slot and cross-day inputs are refused even after reload', () => {
  const s = act(start(), 'openFete', 1)
  const r = s.carnival!.rush!,
    a = input(s)
  assert.equal(r.deadline, 46000)
  refuse(s, 'openFete', 0)
  for (const fields of [
    { at: 2 },
    { i: 7 },
    { j: 3 },
    { j: -1 },
    { j: NaN },
    { x: 1 },
    { y: -1 },
    { y: undefined },
  ]) {
    assert.equal(R.apply(s, { ...a, ...fields }, 0, 2000), null)
  }
  assert(R.apply(s, a, 0, 45999))
  assert.equal(R.apply(JSON.parse(JSON.stringify(s)), a, 0, 46000), null)
  const next = play(s)
  assert.equal(R.apply(next, a, 0, 2000), null)
  const saved = play(next, 0, 0, true)
  assert.equal(saved.carnival!.rush!.tickets[0]!.pos, 0)
  assert.equal(saved.carnival!.rush!.errors, 1)
  assert.equal(R.apply(saved, a, 0, 2000), null)
  const closed = act(saved, 'cashFete', undefined, undefined, 0, 46000)
  refuse(closed, 'cashFete')
  refuse(closed, 'openFete', 0)
  assert.equal(closed.carnival!.last!.won, false)
})
test('All themes pay once, keep ingredients separate from store inventory and record scores', () => {
  for (const day of [1, 10, 20, 100]) {
    const s = prepared(day)
    s.hp = 3
    const open = act(s, 'openFete', 1)
    const theme = Q.theme(s.seed, day)
    if (day === 100) {
      const t = open.carnival!.rush!.tickets[1]!
      assert(t.reverse)
      assert.equal(Q.index(t), t.items.length - 1)
    }
    const end = complete(open)
    const f = end.carnival!,
      m = f.last!
    assert.equal(m.theme, theme)
    assert.equal(m.served, m.limit)
    assert.equal(m.speed, day === 1 ? 44 : 49)
    assert.equal(m.streak, m.served)
    assert.deepEqual(s.bag, end.bag)
    assert.deepEqual(s.shelf, end.shelf)
    assert.equal(end.cash, s.cash + m.coins)
    assert.equal(end.rep, s.rep + 2)
    assert.equal(end.hp, s.hp + Number(theme === 1))
    assert.equal(f.stars, s.carnival!.stars + m.stars)
    assert.equal(f.best[theme], m.points)
    assert.equal(f.history.length, 1)
    refuse(end, 'openFete', 0)
  }
})
test('Finish partially at night. Seventy percent rounds up and extra rewards require a timely completion', () => {
  const s = start()
  const r = act(s, 'openFete', 0)
  let p = r
  while (p.carnival!.rush!.served < 3) p = play(p)
  const short = act(p, 'night')
  assert.equal(short.carnival!.last!.served, 3)
  assert.equal(short.carnival!.last!.won, false)
  assert.equal(short.carnival!.last!.coins, 6)
  assert.equal(short.carnival!.rush, undefined)
  while (p.carnival!.rush!.served < 4) p = play(p)
  const n = act(p, 'night')
  assert(n.carnival!.last!.won)
  assert.equal(n.carnival!.last!.speed, 0)
  assert.equal(n.carnival!.played, 1)
  refuse(n, 'openFete', 0)
})
test('Parade is opt-in. The server checks lamps, all three reserves, payroll and a single charge per day', () => {
  refuse(prepared(10), 'openFete', 0, 1)
  const s = prepared(20),
    p = Q.parade(s, R.need(s), R.fees(s))
  const regular = act(s, 'openFete', 0)
  assert.equal(regular.carnival!.rush!.float, -1)
  assert.deepEqual(regular.bag, s.bag)
  assert.equal(regular.cash, s.cash)
  refuse(s, 'openFete', 0, 3)
  const cash = act(s, 'openFete', 1, 1)
  assert.equal(cash.cash, s.cash - p.cash)
  assert.equal(cash.carnival!.stars, s.carnival!.stars - p.stars)
  refuse(cash, 'openFete', 0, 1)
  const goods = act(s, 'openFete', 0, 2)
  assert.deepEqual(
    goods.bag.slice(0, 3),
    s.bag.slice(0, 3).map((n) => n - p.qty),
  )
  assert.equal(goods.cash, s.cash)
  s.hired.fill(true)
  s.cash = p.cash
  refuse(s, 'openFete', 0, 1)
  s.bag[0] = R.need(s)[0] + p.qty - 2
  refuse(s, 'openFete', 0, 2)
  s.cash = 20000
  s.carnival!.stars = p.stars - 1
  refuse(s, 'openFete', 0, 1)
})
test('A fourth ingredient, a full set of three stamps and the one-error threshold', () => {
  let s = prepared(20)
  for (const day of [20, 30, 40]) {
    s.day = day
    s = act(s, 'openFete', 0, 1)
    const r = s.carnival!.rush!
    for (const t of r.tickets) assert(t!.items.includes(3) && t!.items.length <= 5)
    if (r.float === 1) assert(r.tickets[1]!.reverse)
    const off = complete(play(play(s, 0, 0, true), 0, 0, true))
    assert.equal(off.carnival!.last!.earned, false)
    s = complete(play(s, 0, 0, true))
    assert.equal(s.carnival!.last!.earned, true)
    assert.equal(s.carnival!.last!.points, off.carnival!.last!.points + 100)
  }
  assert.deepEqual(Q.stamps(s), [1, 1, 1])
})
test('Team service accepts simultaneous different tickets, rejects stale input on the same one, and credits a relay', () => {
  const table = new Table({ state: start(3), seats: [], updated: 0 })
  const wire = (): Wire => ({ send() {}, close() {} })
  const players = Array.from({ length: 4 }, wire)
  players.forEach((p, k) => table.enter(p, '店员' + k, ''))
  const state = () => table.room.state
  const send = (k: number, action: R.Action, rev = state().rev) => table.handle(players[k], { action, rev })
  const open = { type: 'openFete', at: 1, i: 0 }
  assert.equal(send(3, open), false)
  assert.equal(send(0, open), true)
  const s = state()
  assert.equal(s.carnival!.rush!.team, 4)
  assert.equal(s.carnival!.rush!.tickets.length, 4)
  assert.equal(send(0, input(s)), true)
  assert.equal(send(1, input(s), s.rev), false)
  assert.equal(send(2, input(s, 2), s.rev), true)
  assert.equal(send(3, { ...input(s, 3), at: 2 }, s.rev), false)
  assert.equal(send(1, input(state())), true)
  const r = state().carnival!.rush!
  assert.equal(r.relay, 1)
  const solo = play(play(s))
  assert.equal(r.points, solo.carnival!.rush!.points + 6)
  assert.deepEqual(r.contributors, [1, 1, 1, 0])
  assert.equal(send(0, input(s), s.rev), false)
  assert.equal(send(2, { type: 'cashFete', at: 1 }), false)
  assert.equal(send(0, { type: 'cashFete', at: 1 }), true)
  assert.equal(state().carnival!.last!.served, 1)
})
test('Day 100 keeps the score, and crossing into endless play rotates themes with a bounded history', () => {
  let s = prepared(100)
  s = complete(act(s, 'openFete', 0))
  const won = act(s, 'night')
  assert.equal(won.mode, 'won')
  s = act(won, 'endless')
  assert.equal(s.day, 101)
  assert.equal(s.carnival!.wins, 1)
  for (let d = 110; d <= 200; d += 10) {
    s.day = d
    s.mode = 'open'
    s = complete(act(s, 'openFete', 0))
  }
  const f = s.carnival!
  assert.equal(f.history.length, 6)
  assert.equal(f.played, 11)
  assert.equal(f.history[0].day, 200)
  assert.equal(f.history[0].theme, 3)
  assert.equal(f.history[5].day, 150)
  assert(f.points > f.history.reduce((a, m) => a + m.points, 0))
})
test('Parade bonuses stack with theme rewards and only the fee and receipt are added to the shop log', () => {
  const day = 20
  let s = prepared(day, 0)
  for (let seed = 1; seed <= 128; seed++) {
    if (Q.theme(s.seed, day) === 2 && Q.parade(s, R.need(s), R.fees(s)).k === 1) break
    s = prepared(day, seed)
  }
  s.log = ['旧店进货']
  s = act(s, 'openFete', 0, 1)
  assert.match(s.log[0], /小专列巡游，灯花 −4，钱币 −240/)
  const ticket = s.carnival!.rush!.tickets[1]!
  assert(ticket.reverse)
  assert.equal(s.carnival!.rush!.theme, 2)
  for (let i = 0; i < ticket.items.length; i++) s = play(s, 0, 1)
  assert.equal(s.carnival!.rush!.points, 10 + 10 + 6)
  assert.equal(s.log.length, 2)
  s = complete(s)
  assert.match(s.log[0], /点亮小专列/)
  assert.equal(s.log[2], '旧店进货')
})
test('The short introductory recipes vary across counters and across seeds', () => {
  const sequences = new Set()
  for (let i = 0; i < 24; i++) {
    const s = act(start(i), 'openFete', 0, 0, 0, 1000, 4)
    const recipes = s.carnival!.rush!.tickets.map((t) => t!.items.join(''))
    assert.equal(new Set(recipes).size, 4)
    assert.deepEqual(
      recipes,
      act(start(i), 'openFete', 1, 0, 0, 1000, 4).carnival!.rush!.tickets.map((t) => t!.items.join('')),
    )
    sequences.add(recipes.join('-'))
  }
  assert(sequences.size > 12)
})
