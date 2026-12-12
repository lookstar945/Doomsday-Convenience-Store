import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../src/rules.ts'
import * as C from '../src/episodes.ts'
import * as S from '../src/street.ts'
import { Table, type Wire } from '../server/room.ts'

const open = (seed: number) => S.startStreet(R.fresh(seed))
function run(s: R.State, type: string, i?: number, j?: number) {
  const n = R.apply(s, { type, i, j })
  assert(n, 'Rejected ' + type + ' on ' + s.day)
  return n
}
function tomorrow(s: R.State) {
  const n = run(s, 'night')
  return n.mode === 'perk' ? run(n, 'perk', R.options(n)[0]) : n
}
function stocked(seed: number) {
  return { ...open(seed), bag: [1000, 1000, 1000], cash: 9000, levels: [0, 0, 0, 0, 3], district: 6 }
}
function journey(day: number, seed = 8) {
  let s = stocked(seed)
  while (s.day < day) s = tomorrow(s)
  return s
}
test('twenty customers, ten stories, forty letters, fifteen products, thirty perks and eight skies are reachable', () => {
  assert.deepEqual(
    [
      R.people.length,
      R.lines.length,
      C.episodes.length + 1,
      R.allLetters.length,
      R.goods.length,
      R.talents.length,
      R.weather.length,
    ],
    [20, 20, 10, 40, 15, 30, 8],
  )
  const customers = new Set(),
    weather = new Set(),
    goods = new Set(),
    draws = new Set(),
    routes = new Set(),
    learned = new Set<number>()
  for (let seed = 0; seed < 8; seed++) {
    let s = stocked(seed)
    const letters: string[] = []
    for (let d = 1; d <= 100; d++) {
      assert.equal(s.mode, 'open')
      assert.equal(s.day, d)
      weather.add(R.sky(s))
      const ids = new Set<number>()
      const start = R.offer(s)
      for (let i = 0; i < s.total; i++) {
        const o = R.offer({ ...s, step: i })
        assert(o.item < s.bag.length)
        assert(!ids.has(o.who))
        ids.add(o.who)
        customers.add(o.who)
        goods.add(o.item)
      }
      if (S.hasLetter(s)) s = run(s, 'reply', 2, s.day)
      else if (C.invitation(s)) {
        const p = C.invitation(s)!
        routes.add(p.id)
        assert(!ids.has(p.who))
        s = run(s, 'chapter', 0, s.day)
        s = run(s, 'trip', p.place, 0)
      } else {
        letters.push(R.story(s)[0])
        if (d % 2 === 0) s = run(s, 'event')
      }
      assert.equal(R.offer(s).who, start.who)
      if (C.guest(s)) {
        assert.equal(R.offer(s).who, C.guest(s)!.who)
        assert(C.isDone(s, C.guest(s)!.id))
      }
      assert.equal(s.bag.length, R.unlocked(s))
      assert.equal(R.sky(s) === 5, d % 7 === 0)
      s = tomorrow(s)
    }
    assert.equal(s.mode, 'won')
    assert.equal(s.perks.length, 15)
    s.perks.forEach((id) => learned.add(id))
    assert.equal(new Set(letters.slice(0, 40)).size, 40)
    assert.equal(new Set(letters.slice(40, 80)).size, 40)
    assert.notDeepEqual(letters.slice(0, 40), letters.slice(40, 80))
    for (const turn of [40, 80]) assert.equal(new Set(letters.slice(turn - 5, turn + 5)).size, 10)
    draws.add(letters[0])
    assert.equal(run(s, 'endless').day, 101)
  }
  assert.deepEqual([customers.size, weather.size, goods.size, routes.size], [20, 8, 15, 9])
  assert.equal(learned.size, 30)
  assert(draws.size > 1)
})
test('specialists keep distinct builds through day 100 and endless play', () => {
  let s = stocked(5)
  const picked: number[] = []
  for (let i = 2; i <= 109; i++) {
    s = run(s, 'night')
    if (s.mode === 'won') s = run(s, 'endless')
    assert.equal(s.day, i)
    if (s.mode === 'perk') {
      picked.push(i)
      s = run(s, 'perk', R.options(s)[0])
    }
  }
  assert.deepEqual(picked, [3, 6, 9, 12, 15, 18, 27, 36, 45, 54, 63, 72, 81, 90, 99])
  assert.equal(R.nextPerkDay(s), undefined)
  const classic = { ...stocked(5), street: undefined, day: 20 }
  assert.equal(run(classic, 'night').mode, 'perk')
  const prior = { ...stocked(5), day: 26, perks: Array.from({ length: 16 }, (_, i) => i) }
  const preserved = run(prior, 'night')
  assert.equal(preserved.mode, 'open')
  assert.deepEqual(preserved.perks, prior.perks)
})
test('every follow-up has a route, a small exchange, a free path and an outcome for a missed errand', () => {
  for (const p of C.episodes) {
    const s = journey(p.day)
    assert.equal(C.invitation(s)?.id, p.id)
    assert.equal(R.apply(s, { type: 'event' }), null)
    assert.equal(R.apply(s, { type: 'chapter', i: 0, j: s.day - 1 }), null)
    assert.equal(R.apply(s, { type: 'chapter', i: 3, j: s.day }), null)
    const poor = { ...s, bag: s.bag.map(() => 0), shelf: s.shelf.map(() => 0), cash: 0 }
    assert.equal(R.apply(poor, { type: 'chapter', i: 0, j: s.day }), null)
    assert.equal(R.apply(poor, { type: 'chapter', i: 1, j: s.day }), null)
    assert(run(poor, 'chapter', 2, s.day))
    for (const pick of [0, 1, 2, 3]) {
      const index = pick === 3 ? 0 : pick
      const a = run(s, 'chapter', index, s.day)
      assert.equal(R.apply(a, { type: 'chapter', i: 0, j: s.day }), null)
      const b = tomorrow(a)
      const done = tomorrow(pick === 0 ? run(b, 'trip', p.place, 0) : b)
      assert.equal(R.offer(done).who, p.who)
      assert.equal(C.result(done, p).line, pick === 3 ? p.missed.line : p.choices[index].end.line)
      assert.equal(C.isDone(done, p.id), pick === 0)
      assert.deepEqual(S.startStreet(JSON.parse(JSON.stringify(done))), done)
      assert.equal(C.guest(tomorrow(done)), undefined)
    }
    const first = run(s, 'trip', p.place, 0)
    const n = run(first, 'chapter', 0, s.day)
    assert(C.record(n, p.id)!.found)
    assert.equal(C.errands(n).length, 0)
  }
})
test('street choices change storm survival, the cat, garden deliveries, station income and exploration', () => {
  let s = run(stocked(7), 'reply', 2, 1)
  for (const p of C.episodes.slice(0, 4)) {
    s = tomorrow(s)
    s = run(run(s, 'chapter', 0, s.day), 'trip', p.place, 0)
  }
  const d6 = tomorrow(s)
  const d7 = tomorrow(d6)
  assert.match(d7.report, /阿禾捎来罐头/)
  assert.match(d7.report, /阿弦托小齐送来零件/)
  assert.equal(R.threat({ ...d7, levels: [0, 0, 0, 0, 0], district: 0, perks: [] }), 1)
  assert(C.isDone(d7, 'kitten'))
  const noStory = { ...d7, street: undefined }
  assert.equal(R.trip(noStory, 0).risk - R.trip(d7, 0).risk, 10)
  assert.equal(R.trip(d7, 0).cash - R.trip(noStory, 0).cash, 3)
  assert.equal(run(d7, 'cat').rep - run(noStory, 'cat').rep, 1)
  assert.equal(C.invitation(d7)?.id, 'storm')
})
test('late favors affect the correct day and persist only where promised', () => {
  for (const p of C.episodes.slice(4)) {
    const start = journey(p.day)
    const picked = run(start, 'chapter', 0, start.day)
    const done = tomorrow(tomorrow(run(picked, 'trip', p.place, 0)))
    const declined = tomorrow(tomorrow(run(start, 'chapter', 2, start.day)))
    const next = tomorrow(done),
      other = tomorrow(declined)
    if (p.id === 'storm') {
      const at14 = { ...done, levels: [0, 0, 0, 0, 0], district: 0, perks: [], day: 14 }
      assert.equal(R.threat(at14), 1)
      assert.equal(R.threat({ ...at14, day: 21 }), 2)
    }
    if (p.id === 'bus') {
      assert.equal(done.energy, declined.energy + 1)
      assert.equal(next.energy, other.energy)
    }
    if (p.id === 'radio' || p.id === 'lantern') {
      assert.equal(done.total, declined.total + 1)
      assert.equal(next.total, other.total + Number(p.id === 'lantern'))
    }
    if (p.id === 'coat') {
      assert.equal(R.trip(next, 3).amount, R.trip(other, 3).amount + 1)
    }
  }
})
test('snow boosts warm goods, sand costs water and a safer route offsets the risk', () => {
  const base = { ...journey(11), step: 1, perks: [] as number[] }
  let cold = 0,
    sand = 0
  for (let seed = 0; seed < 500; seed++) {
    const s = { ...base, seed }
    const sky = R.sky(s)
    if (sky === 7) {
      assert.equal(R.need(s)[0], 2)
      assert.equal(R.need({ ...s, perks: [19] })[0], 1)
      const o = R.offer(s)
      const premium = o.item === 6 || o.item === 7
      if (premium) cold++
      assert.equal(o.price, (R.buyPrice(s, o.item) + 2 + 3 + 4 * Number(premium) + 3) * o.qty)
    }
    if (sky === 6) {
      sand++
      assert.equal(R.need(s)[1], 2)
      assert.equal(R.trip(s, 1).risk, 30 + 10 * R.rand(s, 64, 4))
      assert.equal(R.trip({ ...s, perks: [24] }, 1).risk, R.trip(s, 1).risk - 10)
    }
  }
  assert(cold > 0 && sand > 0)
})
test('a featured item can be collected, stocked, bought and sold with separate overnight accounting', () => {
  const locked = journey(3)
  assert.equal(R.apply(locked, { type: 'buy', i: 3 }), null)
  const found = new Set<number>()
  for (const day of [4, 10, 21, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54]) {
    let s = journey(day)
    s = { ...s, perks: [], hired: [false, false, false] }
    const f = R.featured(s)!
    const i = f.item
    found.add(i)
    assert.equal(R.apply(s, { type: 'hire', i }), null)
    assert.equal(R.apply(s, { type: 'buy', i: s.bag.length }), null)
    const first = run(s, 'trip', f.place, 0)
    assert.equal(first.bag[i], 1)
    assert.equal(R.apply(first, { type: 'trip', i: f.place, j: 0 }), null)
    const n = run(run(run(first, 'buy', i), 'stock', i), 'stock', i)
    const front = run(n, 'deal', 3, 0)
    const o = R.offer(front)
    assert.equal(o.item, i)
    const after = run(front, 'deal', 0, 1)
    assert.equal(after.cash - front.cash, o.price)
    assert.equal(R.count(after, i), 2 - o.qty)
    assert.equal(R.count(tomorrow(after), i), 2 - o.qty)
    assert.equal(after.sold, 1)
  }
  assert.equal(found.size, 12)
})
test('a migrated game preserves pending orders, late saves and old trade rules until tomorrow', () => {
  const state = {
    ...R.fresh(8),
    day: 44,
    rev: 53,
    step: 2,
    bag: [30, 30, 30],
    stock: [3, 2, 0],
    perks: [1, 2, 3],
  }
  const prior = { ...state, street: { firstLetter: 1, neighbors: {}, clock: { choice: 1, day: 42 } } }
  const s = S.startStreet(prior)
  assert.deepEqual(R.offer(s), R.offer(prior))
  assert.deepEqual(R.story(s), R.story(prior))
  assert.equal(s.cash, state.cash)
  const n = tomorrow(s)
  assert.equal(n.bag.length, 15)
  assert(n.bag.slice(3).every((v) => v === 0))
  assert.deepEqual(n.perks.slice(0, 3), state.perks)
})
test('an unanswered clock letter does not displace new errands after a midweek migration', () => {
  const prior = { ...stocked(6), day: 4, rev: 9, street: undefined }
  let s = tomorrow(S.startStreet(prior))
  assert(S.hasLetter(s))
  s = tomorrow(s)
  assert.equal(C.invitation(s)?.id, 'garden')
  while (s.day < 12) s = tomorrow(s)
  assert(S.hasLetter(s))
  s = tomorrow(s)
  assert.equal(C.invitation(s)?.id, 'garden')
})
test('room answers and trips are idempotent for a shared chapter, including after reconnecting', () => {
  const table = new Table()
  table.room.state = journey(2)
  const start = table.room.state
  const add = () => {
    const w: Wire = { send: () => {}, close: () => {} }
    table.enter(w, 'guest', '')
    return w
  }
  const a = add(),
    b = add()
  const m = { rev: start.rev, action: { type: 'chapter', i: 0, j: 2 } }
  assert(table.handle(a, m))
  assert(!table.handle(b, m))
  assert(!table.handle(b, { ...m, rev: start.rev + 1 }))
  const t = { rev: start.rev + 1, action: { type: 'trip', i: 1, j: 0 } }
  assert(table.handle(b, t))
  assert(!table.handle(a, t))
  const restored = new Table(JSON.parse(JSON.stringify(table.room)))
  assert.equal(restored.room.state.energy, start.energy - 1)
  assert(C.isDone(tomorrow(tomorrow(restored.room.state)), 'garden'))
})
