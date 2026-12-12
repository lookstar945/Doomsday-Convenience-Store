import {
  apply,
  fresh,
  count,
  trip,
  need,
  fees,
  buildCost,
  offer,
  options,
  repairCost,
  buyPrice,
  sky,
} from '../src/rules.ts'
import { startStreet, hasLetter } from '../src/street.ts'
import { invitation, errands, record, episodes } from '../src/episodes.ts'
import assert from 'node:assert/strict'
import { begin, crisis, has, packSize } from '../src/lanes.ts'
import * as X from '../src/express.ts'
import * as W from '../src/workshop.ts'
import * as V from '../src/voyage.ts'
import * as G from '../src/guild.ts'
const daily = process.argv.includes('--daily')
import * as F from '../src/carnival.ts'
import * as Q from '../src/rush.ts'
import * as Y from '../src/year.ts'
const release = !daily && process.argv.includes('--release')
const carnival = release || (!daily && process.argv.includes('--carnival'))
const opening = Number(process.env.OPENING || 0)
const guild = carnival || (!daily && process.argv.includes('--guild'))
const attend = guild && !process.argv.includes('--skip-fair')
const voyage = guild || (!daily && process.argv.includes('--voyage'))
const travel = voyage && process.argv.includes('--travel')
const workshop = voyage || (!daily && process.argv.includes('--workshop'))
const runShop = workshop && !process.argv.includes('--no-craft')
const rail = workshop || daily || process.argv.includes('--express')
const dispatch = rail && !process.argv.includes('--ignore')
const active = rail || process.argv.includes('--active')
const lanes = active || process.argv.includes('--lanes')
const policies = {
  trade: [12, 14, 13, 0, 16, 8, 7, 17, 15],
  neighbors: [1, 9, 6, 2, 18, 26, 23, 21, 4],
  explorer: [9, 24, 1, 29, 25, 6, 23, 21, 18],
}
function play(seed: number, policy: keyof typeof policies) {
  let s = release
    ? Y.begin(fresh(seed), undefined, opening)
    : carnival
      ? F.begin(fresh(seed), undefined, opening)
      : guild
        ? G.begin(fresh(seed))
        : voyage
          ? V.begin(fresh(seed))
          : workshop
            ? W.begin(fresh(seed))
            : daily
              ? X.challenge(fresh(seed))
              : rail
                ? X.enable(fresh(seed))
                : lanes
                  ? begin(fresh(seed))
                  : startStreet(fresh(seed))
  const start = s.day
  let survived7 = false,
    visits = 0
  function act(type: string, i?: number, j?: number) {
    if (active && type === 'trip' && policy === 'explorer') {
      type = 'forage'
      j = 1 | 2 | (packSize(s, 0) === 3 ? 8 : 0)
    }
    const n = apply(s, { type, i, j, at: s.day })
    if (!n) return false
    s = n
    return true
  }
  // Keep enough material for tonight. Price a complete shopping list before promising a rush order.
  function operateShop() {
    const w = s.workshop!
    const canMake = (id: number) => {
      const reserve = need(s)
      let cost = 0
      for (const [k, n] of W.recipes[id].parts) {
        const missing = Math.max(0, n + (reserve[k] ?? 0) - count(s, k))
        if (s.stock[k] < missing) return false
        for (let j = 0; j < missing; j++) cost += buyPrice(s, k, j)
      }
      return cost + 12 <= s.cash
    }
    const make = (id: number) => {
      if (!canMake(id)) return false
      for (const [k, n] of W.recipes[id].parts) {
        while (count(s, k) < n + (need(s)[k] ?? 0)) assert(act('buy', k))
      }
      return act('craft', id)
    }
    const rush = W.board(s)[0]
    const [id, n] = rush.needs[0]
    if (policy !== 'trade') {
      while (s.workshop!.stock[id] < n && make(id)) {}
      if (s.workshop!.stock[id] >= n) {
        assert(act('acceptOrder', 0))
        assert(act('deliver', 0))
      }
      const u = W.improvements[s.workshop!.level]
      if (u && s.cash > u.cost + 100 && s.workshop!.filled >= u.done)
        assert(act('bench', s.workshop!.level))
    }
    if (policy !== 'neighbors') {
      for (let j = 0; j < (policy === 'trade' ? 2 : 1); j++) {
        if (s.workshop!.used >= W.limit(s.workshop!)) break
        const rates = W.recipes
          .map((r, i) => ({
            i,
            profit:
              W.quote(s, i, sky(s)).pay -
              r.parts.reduce(
                (total, [k, qty]) =>
                  total +
                  Array.from({ length: qty }, (_, j) => buyPrice(s, k, j)).reduce((a, b) => a + b, 0),
                0,
              ),
          }))
          .filter(({ i, profit }) => profit >= 3 && W.unlocked(s, i) && canMake(i))
          .sort((a, b) => b.profit - a.profit)
        if (!rates.length) break
        const best = rates[0].i
        assert(make(best))
        assert(act('retail', best))
      }
    }
    if (!process.argv.includes('--no-freight') && W.truck(s) && s.cash > W.freight(s) + 60) {
      const low = [0, 1, 2]
        .map((i) => ({ i, extra: count(s, i) - need(s)[i] }))
        .sort((a, b) => a.extra - b.extra)[0]
      if (low.extra < 3 && act('freight', low.i)) truckDays++
    }
    if (s.workshop!.filled > w.filled) delivered += n
    const after = s.workshop!
    assert.equal(after.crafted, after.stock.reduce((a, b) => a + b, 0) + after.sold + delivered + displayed)
  }
  let displayed = 0
  function playFair() {
    const h = G.hazard(s)
    if (h && G.urgent(s)) {
      if (count(s, h.item) >= need(s)[h.item] + h.n + 4) assert(act('guildAid', h.street, 0))
      else if (s.cash >= h.cash + 100) assert(act('guildAid', h.street, 1))
    }
    // Seek two narrow leads. On the last night use the cheapest move that wins.
    const g = s.guild!,
      w = s.workshop!,
      foe = G.projected(g)
    const last = G.turn(s.day) === 5
    if (last && G.leads(g.ours, foe) >= 2) return
    const moves = G.streets
      .flatMap((_, i) => {
        const p = G.costs(s, i, need(s), fees(s))
        return p.choices.map((m, j) => {
          const gap = foe[i] - g.ours[i]
          const charge = [0, p.n * 5, p.coins, p.units * 18][j]
          const missing = Math.max(0, p.units - p.stock)
          const canExhibit =
            j === 3 &&
            !g.exhibited &&
            missing + w.used <= W.limit(w) &&
            W.recipes[p.ware].parts.every(([k, n]) => count(s, k) >= (need(s)[k] ?? 0) + n * missing + 2)
          const usable =
            (m.ok || canExhibit) && (j !== 2 || s.cash >= p.coins + 140) && (j !== 1 || p.spare >= p.n + 2)
          let value = (gap >= 0 ? 15 : 0) + Number(gap >= 0 && m.points > gap) * 12 - Math.abs(gap - 1)
          value += last ? -charge / 100 : m.points * 1.8 - (j === 2 ? 0.6 : 0)
          return { i, j, value, usable, ware: p.ware, missing, units: p.units }
        })
      })
      .filter((m) => m.usable)
      .sort((a, b) => b.value - a.value)
    const m = moves[0]
    if (!m) return
    if (m.j === 3) {
      for (let k = 0; k < m.missing; k++) assert(act('craft', m.ware))
      displayed += m.units
    }
    assert(act('compete', m.i, m.j))
  }
  function celebrate() {
    if (Q.scheduled(s.day)) {
      const q = Q.parade(s, need(s), fees(s))
      const sponsor =
        process.argv.includes('--parade') && q.ready && s.carnival!.stars >= q.stars + 6
          ? q.donate && [0, 1, 2].every((k) => count(s, k) - need(s)[k] >= q.qty + 16)
            ? 2
            : q.pay && s.cash >= q.cash + 600
              ? 1
              : 0
          : 0
      assert(act('openFete', 0, sponsor))
      while (s.carnival!.rush) {
        const r = s.carnival!.rush!,
          i = r.tickets.findIndex((t) => t !== null),
          t = r.tickets[i]!
        const next = apply(s, { type: 'mix', at: s.day, i, j: t.items[Q.index(t)], x: t.id, y: t.version })
        assert(next)
        s = next
      }
    }
    const f = s.carnival!
    if (f.offers.length) {
      const pick = (
        policy === 'trade' ? [0, 1, 4, 3, 2] : policy === 'neighbors' ? [3, 2, 1, 0, 4] : [4, 2, 0, 1, 3]
      ).find((i) => f.offers.includes(i))
      assert(act('talent', pick, f.trained))
    }
    if (F.visiting(s)) {
      const id = F.visitor(s)!.id
      const bid = Number(policy === 'trade' && s.cash > 160)
      if (!act('visitCart', id, bid)) act('visitCart', id, 1 - bid)
    }
    if (!s.carnival!.guards && s.carnival!.stars >= F.guardCost && (s.hp < 4 || s.carnival!.stars >= 14))
      assert(act('relight'))
  }
  function expand() {
    for (const i of policy === 'trade' ? [0, 1, 2] : [2, 1, 0]) {
      const b = F.build(s, i, need(s), fees(s))
      if (!b.reason && s.cash > b.p.price + 300 && b.spare >= b.p.qty + 5) assert(act('extend', i, b.l))
    }
  }
  let delivered = 0,
    truckDays = 0
  for (let day = start; day <= 100; day++) {
    if (s.mode === 'lost') break
    if (s.mode === 'perk') {
      const choices = options(s)
      act('perk', policies[policy].find((i) => choices.includes(i)) ?? choices[0])
    }
    assert.equal(s.day, day)
    if (release && day === 31 && process.argv.includes('--aid')) assert(act('dispatchAid', 1, 0))
    if (release && process.argv.includes('--book')) {
      const p = s.year!.page!
      if (Y.available(s) && p.branch < 0) assert(act('chapterPath', p.id, Number(policy === 'explorer')))
      if (Y.surprise(s)) assert(act('findRare', s.year!.rareId, seed % 2))
      if (Y.finale(s)) assert(act('publish', p.block, seed % 2))
    }
    if (carnival) celebrate()
    if (runShop && day === start)
      assert(act('route', policy === 'trade' ? 0 : policy === 'neighbors' ? 2 : 1))
    if (active) {
      if (day === start) act('job', policy === 'trade' ? 0 : policy === 'neighbors' ? 3 : 1)
      if (policy === 'neighbors') act('source', 2)
    }
    if (hasLetter(s)) act('reply', policy === 'neighbors' ? 2 : 0, day)
    const letter = invitation(s)
    if (letter) {
      const answer = policy === 'trade' ? 1 : 0
      if (!act('chapter', answer, day)) act('chapter', 2, day)
    }
    if (policy !== 'trade') for (const p of errands(s)) act('trip', p.place, 0)
    const c = crisis(s)
    if (active && c && !c.done) {
      if (policy === 'trade') act('relief', c.start)
      else for (const i of c.paths) if (!has(c.found, i)) act('trip', i, 0)
    }
    const plan =
      dispatch && X.openTrack(s)
        ? X.board(s.seed, s.rail!.start).find((t) => t.homes === 3 && X.reachable(s.rail!.path, t.id))
        : undefined
    if (plan && plan.task < 4 && policy !== 'trade') act('trip', plan.task, 0)
    if (plan?.task === 5 && count(s, 0) > need(s)[0]) act('cat')
    if (travel && (day === 1 || day === 8 || day === 18 || day % 5 === 0)) {
      // Try new destinations first, then cover tonight's most urgent supply.
      const routes = V.places
        .map((p, k) => ({
          i: k + 4,
          priority: need(s)[p.item] - count(s, p.item) + (V.found(s, k) ? 0 : 100),
        }))
        .filter((r) => V.available(s, r.i))
        .sort((a, b) => b.priority - a.priority)
      if (routes.length) {
        assert(act('journey', routes[0].i, 9))
        const id = s.voyage!.pending!.card,
          c = V.tales[id]
        const spare =
          c.item < 0 ? s.cash > c.cost + 75 : count(s, c.item) - c.cost >= (need(s)[c.item] ?? 0) + 2
        assert(act('respondRoad', id, policy === 'neighbors' && spare ? 0 : 1))
        if (V.secret(s.voyage!)) assert(act('signal', policy === 'explorer' ? 1 : 0))
      }
    }
    const priority = need(s).map((n, i) => ({ i: i + 1, value: n - count(s, i) }))
    if (policy === 'explorer') for (const p of priority) if (trip(s, p.i).bonusGoods) p.value += 2
    priority.sort((a, b) => b.value - a.value)
    if (policy === 'trade' && priority[0].value <= 0) act('trip', 0, 0)
    for (const { i } of priority) {
      const risk = trip(s, i).risk
      act('trip', i, policy === 'explorer' && s.hp >= 5 && risk <= 30 ? 1 : 0)
    }
    if (s.energy) act('trip', 0, 0)
    if (!s.hp) break
    for (let i = 0; i < s.total; i++) {
      const o = offer(s)
      while (s.shelf[o.item] < o.qty) {
        if (!s.bag[o.item] && !act('buy', o.item)) break
        if (!act('stock', o.item)) break
      }
      const bid = plan?.task === 4 && !s.rail?.gifted ? 2 : policy === 'trade' && o.odds >= 80 ? 1 : 0
      const scarce = o.item < 3 && count(s, o.item) - o.qty < need(s)[o.item] && !s.stock[o.item]
      if (scarce || !act('deal', bid, i)) assert(act('deal', 3, i))
    }
    if (dispatch && X.openTrack(s)) {
      const r = s.rail!
      const stops = X.board(s.seed, r.start)
      const choices = stops
        .filter((t) => X.reachable(r.path, t.id))
        .map((t) => {
          const q = X.quote(s, t.id)!
          const max = X.ceiling(stops, [...r.path, t.id])
          const short = Math.max(0, t.qty + need(s)[t.cargo] - q.owned)
          const deficit = Math.max(0, short - s.stock[t.cargo])
          const value =
            100 * Math.min(max, X.target(r.start)) + t.homes * 5 - q.fee - short * 4 - deficit * 12
          return { t, q, value }
        })
        .sort((a, b) => b.value - a.value)
      for (const { t, q } of choices) {
        if (!X.stamp(s, t) || q.fee > s.cash || q.owned + s.stock[t.cargo] < t.qty) continue
        while (count(s, t.cargo) < t.qty && act('buy', t.cargo)) {}
        if (act('ride', t.id)) break
      }
    }
    if (s.hp < 5) act('fix')
    if (!daily)
      for (const i of [2, 0, 1, 4, 3]) {
        const b = buildCost(s, i)
        if (s.cash >= b.cash + 16 && count(s, 2) >= need(s)[2] + b.parts) act('build', i)
      }
    for (let i = 0; i < 3; i++) while (count(s, i) < need(s)[i] && act('buy', i)) {}
    if (s.hp < 6 && count(s, 2) >= repairCost(s) + need(s)[2]) act('fix')
    if (s.cash > 100 && !s.hired[1]) act('hire', 1)
    if (!daily && s.cash > 125 && count(s, 2) > need(s)[2] + 6) act('district')
    if (runShop) operateShop()
    if (attend) playFair()
    if (carnival) expand()
    assert(act('night'))
    assert(
      [...s.bag, ...s.shelf, s.cash, s.rep, s.energy, s.hp].every((x) => Number.isSafeInteger(x) && x >= 0),
    )
    if (day === 7 && s.record === 7) survived7 = true
  }
  visits = episodes.filter((p) => {
    const r = record(s, p.id)
    return r && s.day >= r.day + 2
  }).length
  return {
    guild: s.guild,
    year: s.year,
    carnival: s.carnival,
    trips: s.voyage?.visits.reduce((a, b) => a + b, 0) ?? 0,
    finished: s.voyage && s.voyage.signal >= 0,
    workshop: s.workshop,
    truckDays,
    days: s.record,
    won: s.mode === 'won',
    trains: s.rail ? X.totalWins(s.rail) : 0,
    rescued: s.rail ? X.passengers(s.rail) : 0,
    hp: s.hp,
    cash: s.cash,
    stock: s.bag.slice(0, 3),
    survived7,
    sales: s.sales,
    visits,
    district: s.district,
    solved: s.lanes?.solved ?? 0,
  }
}
for (const strategy of Object.keys(policies) as (keyof typeof policies)[]) {
  if (process.env.POLICY && strategy !== process.env.POLICY) continue
  const runs = Array.from({ length: daily ? 100 : 24 }, (_, seed) =>
    play(daily ? X.today(new Date(Date.UTC(2026, 0, seed + 1))) : seed, strategy),
  )
  const avg = (v: number[]) => Math.round((10 * v.reduce((a, b) => a + b, 0)) / v.length) / 10
  console.log(
    strategy,
    JSON.stringify({
      year: release
        ? {
            deliveries: [0, 1, 2].map((i) => avg(runs.map((r) => r.year!.supply[i]))),
            books: avg(runs.map((r) => r.year!.complete)),
            endings: runs.filter((r) => r.year!.ending >= 0).length,
            rare: avg(runs.map((r) => r.year!.encounters)),
          }
        : undefined,
      carnival: carnival
        ? {
            opening,
            floats: avg(runs.map((r) => r.carnival!.floats?.reduce((a, b) => a + b, 0) ?? 0)),
            complete: runs.filter((r) => r.carnival!.floats?.every((n) => n > 0)).length,
            saved: avg(runs.map((r) => r.carnival!.saved)),
            visitors: avg(runs.map((r) => r.carnival!.resolved)),
            fullyBuilt: runs.filter((r) => r.carnival!.levels.every((n) => n === 3)).length,
            spent: avg(runs.map((r) => r.carnival!.spent)),
            stars: avg(runs.map((r) => r.carnival!.stars)),
          }
        : undefined,
      guild: guild
        ? {
            wins: avg(runs.map((r) => G.wins(r.guild!))),
            cashSpent: avg(runs.map((r) => r.guild!.paid)),
            shows: avg(runs.map((r) => r.guild!.exhibits)),
            helped: avg(runs.map((r) => r.guild!.rescues)),
            endings: [0, 1, 2].map(
              (i) => runs.filter((r) => r.won && G.progress(r.guild!)[i] >= G.endings[i].goal).length,
            ),
            complete: runs.filter((r) => r.guild!.pins === 511).length,
          }
        : undefined,
      voyage: voyage
        ? { trips: avg(runs.map((r) => r.trips)), endings: runs.filter((r) => r.finished).length }
        : undefined,
      workshop: workshop
        ? {
            truckDays: avg(runs.map((r) => r.truckDays)),
            sold: avg(runs.map((r) => r.workshop!.sold)),
            orders: avg(runs.map((r) => r.workshop!.filled)),
            crafted: avg(runs.map((r) => r.workshop!.crafted)),
            gross: avg(runs.map((r) => r.workshop!.earned)),
            nightMarket: runs.filter((r) => W.festival(r.workshop!)).length,
          }
        : undefined,
      solved: lanes ? avg(runs.map((r) => r.solved)) : undefined,
      firstWeek: runs.filter((r) => r.survived7).length,
      win: runs.filter((r) => r.won).length,
      rail: rail
        ? {
            trains: avg(runs.map((r) => r.trains)),
            rescued: avg(runs.map((r) => r.rescued)),
            hp: avg(runs.map((r) => r.hp)),
            cash: avg(runs.map((r) => r.cash)),
            stock: [0, 1, 2].map((i) => avg(runs.map((r) => r.stock[i]))),
          }
        : undefined,
      days: avg(runs.map((r) => r.days)),
      sales: avg(runs.map((r) => r.sales)),
      chapters: avg(runs.map((r) => r.visits)),
      district: avg(runs.map((r) => r.district)),
      all: daily ? undefined : runs.map((r) => r.days),
    }),
  )
}
