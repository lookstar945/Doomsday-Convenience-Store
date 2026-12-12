import { apply, fresh, count, trip, need, buildCost, offer, options, repairCost } from '../src/rules.ts'
import { startStreet, hasLetter } from '../src/street.ts'
import { invitation, errands, record, episodes } from '../src/episodes.ts'
import assert from 'node:assert/strict'
import { begin, crisis, has, packSize } from '../src/lanes.ts'
import * as X from '../src/express.ts'
const daily = process.argv.includes('--daily')
const rail = daily || process.argv.includes('--express')
const dispatch = rail && !process.argv.includes('--ignore')
const active = rail || process.argv.includes('--active')
const lanes = active || process.argv.includes('--lanes')
const policies = {
  trade: [12, 14, 13, 0, 16, 8, 7, 17, 15],
  neighbors: [1, 9, 6, 2, 18, 26, 23, 21, 4],
  explorer: [9, 24, 1, 29, 25, 6, 23, 21, 18],
}
function play(seed: number, policy: keyof typeof policies) {
  let s = daily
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
  for (let day = start; day <= 100; day++) {
    if (s.mode === 'lost') break
    if (s.mode === 'perk') {
      const choices = options(s)
      act('perk', policies[policy].find((i) => choices.includes(i)) ?? choices[0])
    }
    assert.equal(s.day, day)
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
  const runs = Array.from({ length: daily ? 100 : 24 }, (_, seed) =>
    play(daily ? X.today(new Date(Date.UTC(2026, 0, seed + 1))) : seed, strategy),
  )
  const avg = (v: number[]) => Math.round((10 * v.reduce((a, b) => a + b, 0)) / v.length) / 10
  console.log(
    strategy,
    JSON.stringify({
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
