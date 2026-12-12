import assert from 'node:assert/strict'
import test from 'node:test'
import * as R from '../src/rules.ts'
import * as Y from '../src/year.ts'
import * as X from '../src/express.ts'
import * as F from '../src/carnival.ts'
import * as Q from '../src/rush.ts'
import * as G from '../src/guild.ts'
import { Table, type Wire } from '../server/room.ts'

const start = (seed = 9, path = 1) => Y.begin(R.fresh(seed), undefined, path)
function at(day: number, seed = 9) {
  const s = start(seed)
  s.day = day
  s.district = 6
  s.levels[4] = 3
  s.cash = 5500
  s.bag = Array(15).fill(120)
  s.shelf = Array(15).fill(4)
  s.stock = Array(15).fill(5)
  G.morning(s)
  F.morning(s)
  Y.morning(s)
  return s
}
function act(s: R.State, type: string, i?: number, j?: number, actor = 0) {
  const n = R.apply(s, { type, at: s.day, i, j }, actor)
  assert(n, type + ' ' + i + ' ' + j)
  assert.equal(n.rev, s.rev + 1)
  return n
}
function reject(s: R.State, type: string, i?: number, j?: number, actor = 0, day = s.day) {
  const before = structuredClone(s)
  assert.equal(R.apply(s, { type, at: day, i, j }, actor), null, type)
  assert.deepEqual(s, before)
}
function send(s: R.State, i: number, j = 0) {
  const q = Y.quota(s, i, R.need(s), R.fees(s))
  return { type: 'contribute', at: s.day, i, j, x: s.year!.supply[i], y: j ? q.purchase : q.goods }
}

test('A 0.9 shop in mid-festival retains all inputs and gets its first letter on the following day', () => {
  const s = act(F.begin(R.fresh(54)), 'openFete', 0)
  const ticket = s.carnival!.rush!.tickets[0]!
  const old = R.apply(s, {
    type: 'mix',
    at: 1,
    i: 0,
    j: ticket.items[Q.index(ticket)],
    x: ticket.id,
    y: 0,
  })!
  const imported = Y.begin(structuredClone(old))
  const { year, ...rest } = imported
  assert.deepEqual(rest, old)
  assert.equal(year!.start, 2)
  assert.equal(Y.active(imported), false)
  reject(imported, 'chapterPath', 1, 0)
  const n = act(imported, 'night')
  assert(Y.active(n))
  assert(n.year!.page)
  assert.equal(n.carnival!.last!.day, 1)
  assert.equal(Y.begin(n), n)
})
test('Daily campaigns and older modes do not get yearbook rules', () => {
  for (const s of [X.challenge(R.fresh(20261212)), G.begin(R.fresh(10)), F.begin(R.fresh(12))]) {
    if (s.rail!.daily) assert.equal(Y.begin(s), s)
    reject(s, 'publish', 0, 0)
    reject(s, 'findRare', 0, 0)
    reject(s, 'dispatchAid', 1, 0)
    assert.equal(s.year, undefined)
  }
})
test('Forty seeds repeat after reload, with four unique letters in each hundred days', () => {
  const combinations = new Set<string>(),
    wonders = new Set<number>()
  for (let seed = 0; seed < 40; seed++) {
    const s = start(seed)
    for (let year = 0; year < 3; year++) {
      const ids = new Set<number>()
      for (let b = 0; b < 4; b++) {
        s.day = 1 + 100 * year + b * 25
        Y.morning(s)
        const p = s.year!.page!
        assert(p.open >= s.day + 3 && p.open <= s.day + 6)
        assert.equal(p.due, s.day + 20)
        ids.add(p.id)
        const copy = JSON.parse(JSON.stringify(s))
        Y.morning(copy)
        assert.deepEqual(copy.year, s.year)
        if (s.year!.rareDay) wonders.add(s.year!.rareId)
      }
      assert.equal(ids.size, 4)
      combinations.add([...ids].join('-'))
    }
  }
  assert(combinations.size >= 15)
  assert.equal(wonders.size, 4)
})
test('Letter cannot be selected before its opening, after expiration, twice, by a guest or with a stale day', () => {
  const s = at(1),
    p = s.year!.page!
  reject(s, 'chapterPath', p.id, 0)
  s.day = p.open
  reject(s, 'chapterPath', p.id, 0, 3)
  reject(s, 'chapterPath', (p.id + 1) % 4, 1)
  reject(s, 'chapterPath', p.id, 2)
  reject(s, 'chapterPath', p.id, 0, 0, s.day - 1)
  const signed = act(s, 'chapterPath', p.id, 0)
  reject(signed, 'chapterPath', p.id, 1)
  s.day = p.due + 1
  reject(s, 'chapterPath', p.id, 1)
  signed.day = p.due + 1
  assert.equal(Y.available(signed), false)
})
test('All eight endings resolve through real actions, count teammate activity, and pay only once', () => {
  const chapters = new Set<number>()
  for (const id of [0, 1, 2, 3])
    for (const branch of [0, 1]) {
      const path = Y.books[id].paths[branch]
      let s = at(9)
      s.year!.page!.id = id
      s = act(s, 'chapterPath', id, branch)
      s = act(s, 'deal', 3, s.step)
      assert.equal(s.year!.page!.progress, 0)
      for (let n = 0; n < path.goal; n++) {
        if (path.job === 'sale') {
          s.total = 20
          s.shelf.fill(4)
          s = act(s, 'deal', 0, s.step, 2)
        } else if (path.job === 'craft') {
          s.workshop!.used = 0
          s = act(s, 'craft', 0, 2)
        } else if (path.job === 'trip') {
          s.visited = []
          s.energy = 2
          s = act(s, 'trip', 0, 0, 2)
        } else {
          s.day = 10 + 5 * n
          s.day = F.visitor(s)!.day
          delete s.carnival!.choice
          s = act(s, 'visitCart', F.visitor(s)!.id, 0)
        }
        assert.equal(s.year!.page!.progress, n + 1)
        assert.equal(s.year!.page!.done, n === path.goal - 1)
      }
      const y = s.year!,
        key = id * 2 + branch
      assert.equal(y.archive.pages, 1 << key)
      assert.equal(y.seals, 1 << id)
      assert.equal(y.complete, 1)
      assert(Y.has(y.archive.medals, 8))
      chapters.add(key)
      reject(s, 'chapterPath', id, 1 - branch)
      const copy = structuredClone(s)
      assert.equal(Y.advance(s, { type: 'craft' }, copy), '')
      assert.deepEqual(s, copy)
    }
  assert.equal(chapters.size, 8)
})

test('Rare encounters expire after three days and only pay out once', () => {
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 2; j++) {
      const s = at(10)
      Object.assign(s.year!, { rareId: i, rareDay: 11 })
      reject(s, 'findRare', i, j)
      s.day = 13
      reject(s, 'findRare', i, j, 1)
      const n = act(s, 'findRare', i, j)
      assert.equal(n.year!.archive.rare, 1 << i)
      assert.equal(n.year!.encounters, 1)
      assert.deepEqual(n, act(JSON.parse(JSON.stringify(s)), 'findRare', i, j))
      if (i === 3 && j === 0) assert.equal(n.carnival!.stars, 2)
      reject(n, 'findRare', i, 1 - j)
      s.day++
      reject(s, 'findRare', i, j)
    }
})
test('Only one hidden ending with four seals. Endless play starts a fresh set of chapters', () => {
  for (let j = 0; j < 2; j++) {
    const s = at(92)
    reject(s, 'publish', 3, j)
    s.year!.seals = 15
    reject(s, 'publish', 3, j)
    s.day = 93
    reject(s, 'publish', 3, j, 1)
    const n = act(s, 'publish', 3, j)
    assert.equal(n.year!.archive.finales, 1 << j)
    assert.equal(n.rep, s.rep + 20)
    reject(n, 'publish', 3, 1 - j)
    n.day = 100
    const won = act(n, 'night')
    assert.equal(won.mode, 'won')
    assert.equal(won.year!.archive.paths, 2)
    const more = act(won, 'endless')
    assert.equal(more.day, 101)
    assert.equal(more.year!.seals, 0)
    assert.equal(more.year!.ending, -1)
    assert.equal(more.year!.archive.finales, 1 << j)
    assert.equal(Y.limit(more), 520)
  }
})
test('Trip preview and yield match at the day and inventory thresholds', () => {
  const s = at(30)
  assert(R.trip(s, 1).amount > 1)
  s.day = 31
  assert.equal(R.trip(s, 1).amount, 1)
  assert.equal(act(s, 'trip', 1, 0).bag[0], s.bag[0] + 1)
  s.bag[0] = 59 - s.shelf[0]
  assert(R.trip(s, 1).amount > 1)
  s.bag[0]++
  assert.equal(R.trip(s, 1).amount, 1)
})
test('Gifts guard against duplicate charges, illegal inputs, guests and depletion', () => {
  const s = at(31)
  const a = send(s, 0)
  assert.equal(a.y, 40)
  for (const change of [{ i: 7 }, { i: -1 }, { j: 3 }, { x: 43 }, { y: 100 }, { at: 30 }, { i: 1.5 }])
    assert.equal(R.apply(s, { ...a, ...change }), null)
  assert.equal(R.apply(s, a, 1), null)
  const gift = R.apply(s, a)!
  assert.equal(gift.bag[0], 80)
  assert.deepEqual(gift.shelf, s.shelf)
  assert.equal(gift.year!.supply[0], 40)
  assert.equal(gift.carnival!.stars, 3)
  assert.equal(gift.rep, s.rep + 15)
  assert.equal(R.apply(gift, a), null)
  s.bag[0] = 12 + R.need(s)[0]
  assert.equal(R.apply(s, send(s, 0)), null)
  s.hired.fill(true)
  s.cash = R.fees(s) + 117
  assert.equal(R.apply(s, send(s, 1, 1)), null)
  s.cash++
  const pay = R.apply(s, send(s, 1, 1))!
  assert.equal(pay.cash, R.fees(s) + 100)
  assert.equal(pay.year!.supply[1], 1)
  assert.deepEqual(pay.bag, s.bag)
  s.day = 30
  assert.equal(R.apply(s, send(s, 1)), null)
})
test('Automatic distribution is opt-in and observes both floors after the night bill', () => {
  const a = at(31)
  a.bag.splice(0, 3, 30, 72, 10)
  a.year!.supply[1] = 258
  const off = act(a, 'night')
  assert.deepEqual(off.year!.supply, [0, 258, 0])
  for (let pref = 1; pref < 3; pref++) {
    const s = act(a, 'dispatchAid', pref, 0)
    reject(s, 'dispatchAid', pref, 0)
    reject(s, 'dispatchAid', 0, pref, 2)
    const n = act(s, 'night')
    assert.equal(n.bag[2], off.bag[2])
    assert.equal(n.bag[0], Math.min(Y.floors[pref], off.bag[0]))
    assert.equal(n.bag[1], off.bag[1] - 2)
    assert.equal(n.year!.supply[1], 260)
    assert.equal(R.apply(n, send(n, 1)), null)
    const stop = act(s, 'dispatchAid', 0, pref)
    assert.deepEqual(act(stop, 'night').bag, off.bag)
  }
})
test('Collection union only transfers flags across shops', () => {
  const a = Y.merge(
    { pages: 3, medals: 2, rare: 1, finales: 2, paths: 8 },
    { pages: 4, medals: 32, rare: 2, paths: 1 },
  )
  assert.deepEqual(a, { pages: 7, medals: 34, rare: 3, finales: 2, paths: 9 })
  assert.deepEqual(Y.merge(a, a), a)
  assert.equal(Y.merge({ paths: 0xffff }).paths, 15)
  const s = start()
  s.year!.archive = a
  assert.equal(s.year!.seals, 0)
  assert.equal(s.year!.complete, 0)
  assert.equal(s.cash, 18)
  assert.deepEqual(s.year!.supply, [0, 0, 0])
})
test('Room accepts only host gifts and sends one update to all four seats', () => {
  const s = at(31),
    table = new Table({ state: s, seats: [], updated: 0 })
  const updates: number[] = []
  const players: Wire[] = Array.from({ length: 4 }, (_, k) => ({
    send(raw) {
      const m = JSON.parse(raw)
      if (m.state?.year?.supply[1] === 40 && m.action === 'contribute') updates.push(k)
    },
    close() {},
  }))
  players.forEach((w, k) => table.enter(w, '邻居' + k, ''))
  const m = { action: send(s, 1), rev: s.rev }
  for (const w of players.slice(1)) assert.equal(table.handle(w, m), false)
  assert.equal(table.handle(players[0], m), true)
  assert.deepEqual(updates, [0, 1, 2, 3])
  assert.equal(table.handle(players[0], m), false)
  assert.equal(table.room.state.year!.supply[1], 40)
  assert.equal(table.room.state.bag[1], 80)
})
test('A turn, new seat and departure are on disk before any client sees them', () => {
  const s = at(31)
  let disk = ''
  const table = new Table({ state: s, updated: 0, seats: [] }, (next) => {
    disk = JSON.stringify(next)
  })
  let observed = 0
  const player = (): Wire => ({
    send(text) {
      const msg = JSON.parse(text)
      const saved = JSON.parse(disk)
      if (msg.welcome) assert.equal(saved.seats[msg.welcome.id].token, msg.welcome.token)
      if (msg.seats)
        assert.deepEqual(
          saved.seats.map((p: { id: number }) => p.id),
          msg.seats.map((p: { id: number }) => p.id),
        )
      if (msg.state) {
        assert.deepEqual(msg.state, saved.state)
        observed++
      }
    },
    close() {},
  })
  const a = player(),
    b = player()
  table.enter(a, '掌柜', '')
  table.enter(b, '店员', '')
  assert(table.handle(a, { action: send(s, 1), rev: s.rev }))
  assert(table.handle(a, { remove: 1 }))
  assert.equal(observed, 4)
  const restored = new Table(JSON.parse(disk))
  assert.equal(restored.room.state.year!.supply[1], 40)
  assert.equal(restored.room.seats.length, 1)
})
test('A failed write cannot leak a seat or an uncommitted purchase to other players', () => {
  const s = at(31)
  let failed = false
  const table = new Table({ state: s, updated: 0, seats: [] }, () => {
    if (failed) throw Error('disk full')
  })
  const notes: string[] = []
  const player = (): Wire => ({
    send(raw) {
      notes.push(raw)
    },
    close() {
      notes.push('close')
    },
  })
  const a = player(),
    b = player(),
    c = player()
  table.enter(a, '掌柜', '')
  table.enter(b, '店员', '')
  const before = structuredClone(table.room)
  notes.length = 0
  failed = true
  const message = { rev: s.rev, action: send(s, 1) }
  assert.throws(() => table.handle(a, message), /disk full/)
  assert.throws(() => table.handle(a, { remove: 1 }), /disk full/)
  assert.throws(() => table.enter(c, '队友', ''), /disk full/)
  assert.deepEqual(table.room, before)
  assert.equal(table.online.size, 2)
  assert(table.online.has(b))
  assert(!table.online.has(c))
  assert.deepEqual(notes, [])
  failed = false
  assert(table.handle(a, message))
  assert.equal(table.room.state.year!.supply[1], 40)
  assert.equal(table.room.state.bag[1], 80)
})
