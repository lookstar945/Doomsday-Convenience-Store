import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../src/rules.ts'
import * as L from '../src/lanes.ts'
import * as C from '../src/episodes.ts'
import { startStreet } from '../src/street.ts'
import { Table, type Wire } from '../server/room.ts'

const start = (seed = 1) => L.begin(R.fresh(seed))
function act(s: R.State, type: string, i?: number, j?: number, id = 0, coords = {}) {
  const n = R.apply(s, { type, i, j, at: s.day, ...coords }, id)
  assert(n, type + ' on ' + s.day + ' (' + i + ',' + j + ')')
  return n
}
function advance(s: R.State) {
  const n = act(s, 'night')
  return n.mode === 'perk' ? act(n, 'perk', R.options(n)[0]) : n
}
function place(s: R.State, i: number, x: number, y: number) {
  return act(s, 'furnish', i, 0, 0, { x, y })
}
function supply(day = 1) {
  let s = { ...start(), cash: 4000, district: 6, levels: [1, 1, 1, 0, 3], bag: [1000, 1000, 1000] }
  while (s.day < day) s = advance(s)
  return s
}
test('old games stay separate and migration leaves the current business intact', () => {
  const s = act(startStreet(R.fresh(7)), 'reply', 1, 1)
  const copy = structuredClone(s)
  const n = L.begin(s)
  assert.deepEqual(s, copy)
  assert.deepEqual({ ...n, lanes: undefined }, { ...s, lanes: undefined })
  assert.deepEqual(R.offer(n), R.offer(s))
  assert.deepEqual(L.begin(n), n)
  for (const type of ['forage', 'job', 'relief', 'storePiece', 'source', 'mend', 'leaveJob', 'furnish'])
    assert.equal(R.apply(s, { type, i: 0, j: 1, at: 1, x: 651, y: 461 }), null)
})
test('placing, rotating, storing, moving the stand and buying once preserve all inventory', () => {
  const s = start()
  const put = (i: number, x: number, y: number) => R.apply(s, { type: 'furnish', i, j: 0, x, y })
  for (const [i, x, y] of [
    [4, 711, 547],
    [0, 780, 701],
    [0, 1010, 525],
    [1, 519, 586],
    [1, 891, NaN],
    [2, 700, 422.4],
    [8, 1400, 480],
    [99, 800, 421],
  ])
    assert.equal(put(i, x, y), null)
  const tree = place(s, 2, 897, 474)
  assert.equal(tree.cash, s.cash - 10)
  assert.equal(R.apply(tree, { type: 'furnish', i: 1, j: 0, x: 902, y: 470 }), null)
  const rug = place(tree, 3, 897, 474)
  const reset = act(rug, 'storePiece', 2)
  const n = act(reset, 'furnish', 2, 1, 0, { x: 631, y: 430 })
  assert(n.lanes!.layout[2]!.flip)
  assert.equal(n.cash, tree.cash)
  const moved = place(n, 8, 850, 583)
  assert.deepEqual(moved.bag, s.bag)
  assert.deepEqual(moved.shelf, s.shelf)
  assert.equal(R.apply(moved, { type: 'storePiece', i: 8 }), null)
  assert(L.has(moved.lanes!.badges, 0))
  assert.deepEqual(s.lanes!.layout[8], { x: 519, y: 588, flip: false })
  const obstructed = place({ ...s, cash: 500, bag: [10, 10, 10] }, 1, 794, 382)
  const built = act(obstructed, 'build', 2)
  assert.notEqual(built.slots[2], 2)
  assert.equal(new Set(built.slots).size, 5)
  assert.equal(R.apply(built, { type: 'place', i: 2, j: 2 }), null)
})
test('field trips are atomic, reject wrong days and invalid packs, and complete errands once', () => {
  const s = act(advance(start()), 'chapter', 0, 2)
  for (const mask of [-1, 0, 7, 32, 1.5, 123456])
    assert.equal(R.apply(s, { type: 'forage', i: 1, j: mask, at: 2 }), null)
  assert.equal(R.apply(s, { type: 'forage', i: 1, j: 3, at: 1 }), null)
  const normal = act(s, 'trip', 1, 0)
  const special = act(s, 'forage', 1, 9)
  assert.equal(special.energy, s.energy - 1)
  assert.equal(special.bag[0], normal.bag[0] + 1)
  assert.equal(special.lanes!.trips, 1)
  assert(L.canOwn(special, 4))
  assert.equal(R.apply(special, { type: 'trip', i: 1, j: 0 }), null)
  assert.equal(R.apply(special, { type: 'forage', i: 1, j: 2, at: 2 }), null)
  assert(C.isDone(advance(advance(special)), 'garden'))
  for (let seed = 0; seed < 25; seed++) {
    for (let i = 0; i < 4; i++) {
      const p = start(seed)
      const deep = act(p, 'trip', i, 1),
        manual = act(p, 'forage', i, 16)
      assert.deepEqual(manual.bag, deep.bag)
      assert.equal(manual.cash, deep.cash)
      assert.equal(manual.hp, deep.hp)
      assert.deepEqual(L.spots(p, i), L.spots(structuredClone(p), i))
    }
  }
})
test('all 12 keepsakes unlock four decorations once, extra finds earn reputation and albums carry forward', () => {
  let s = supply()
  for (let j = 0; j < 4; j++) {
    for (let k = 0; k < 3; k++) {
      s = act(s, 'forage', j, 8)
      assert.equal(L.size(s.lanes!.keepsakes), j * 3 + k + 1)
      s = advance(s)
    }
    assert.equal(L.trinket(s, j), -1)
    const more = act(s, 'forage', j, 8)
    assert.equal(more.rep, s.rep + 2)
    assert(L.canOwn(s, L.unlocks[j]))
  }
  assert(L.has(s.lanes!.badges, 4))
  const next = L.begin(R.fresh(44), s.lanes)
  assert.equal(next.lanes!.keepsakes, 4095)
  assert.equal(next.lanes!.trips, 0)
  assert.equal(next.cash, 18)
})
test('one job per seat, one charge per skill, refresh overnight and allow handoff before use', () => {
  let s = start()
  for (let i = 0; i < 4; i++) s = act(s, 'job', i, undefined, i)
  assert.equal(R.apply(s, { type: 'job', i: 1 }, 0), null)
  assert.equal(R.apply(s, { type: 'mend' }, 2), null)
  const unassigned = act(s, 'leaveJob', 1, undefined, 1)
  assert.equal(unassigned.lanes!.jobs[1], -1)
  assert.equal(R.apply(unassigned, { type: 'forage', i: 2, j: 7, at: 1 }, 1), null)
  const order = R.offer(s)
  const sold = act(s, 'deal', 0, 0)
  assert.equal(sold.cash, s.cash + order.price + 5)
  assert.equal(R.apply(sold, { type: 'leaveJob', i: 0 }), null)
  const pack = act(sold, 'forage', 2, 7, 1)
  assert.equal(L.packSize(pack, 1), 2)
  assert.equal(R.apply(pack, { type: 'forage', i: 3, j: 7, at: 1 }, 1), null)
  const fixed = act({ ...pack, hp: 3 }, 'mend', 0, undefined, 2)
  assert.equal(fixed.hp, 5)
  assert.equal(R.apply(fixed, { type: 'mend' }, 2), null)
  const stock = act(fixed, 'source', 2, undefined, 3)
  assert.equal(stock.stock[2], fixed.stock[2] + 2)
  assert.equal(stock.bag[2], fixed.bag[2] + 1)
  assert.equal(stock.lanes!.used, 15)
  const n = advance(stock)
  assert.equal(n.lanes!.used, 0)
  assert.deepEqual(n.lanes!.jobs, [0, 1, 2, 3])
})
test('three two-day crises affect supplies and can end early by travel or payment', () => {
  const day = supply(10)
  assert.equal(L.crisis(day, 9), undefined)
  assert.equal(L.crisis(day, 12), undefined)
  assert.equal(L.crisis(day, 31)!.index, 0)
  const dark = advance(day)
  const on = advance(act(day, 'relief', 10))
  assert.equal(on.bag[0] - dark.bag[0], 1 + R.perk(day, 23))
  assert.equal(R.apply(on, { type: 'relief', i: 10 }), null)
  const first = act(day, 'trip', 0, 0)
  const both = act(advance(first), 'forage', 3, 8)
  assert.equal(L.crisis(both)?.done, true)
  assert.equal(both.lanes!.solved, 1)
  assert.equal(both.rep, day.rep + 3)
  assert.equal(L.affected(both, 0), false)
  const blocked = supply(17),
    fixed = act(blocked, 'relief', 17)
  assert.equal(blocked.cash - fixed.cash, 18)
  assert.equal(R.buyPrice(blocked, 0) - R.buyPrice(fixed, 0), 4)
  assert.equal(R.buyPrice(blocked, 4), R.buyPrice(fixed, 4))
  const pipe = supply(24),
    water = act(pipe, 'relief', 24)
  assert.equal(R.need(pipe)[1], R.need(water)[1] + 2)
  assert.equal(R.count(pipe, 1) - R.count(water, 1), 3)
  assert.equal(R.apply({ ...blocked, cash: 17 }, { type: 'relief', i: 17 }), null)
  assert.equal(R.apply(pipe, { type: 'relief', i: 17 }), null)
})
test('a shared room authorizes jobs by seat and never awards the same trip twice', () => {
  const t = new Table()
  t.room.state = start()
  const enter = () => {
    const w: Wire = { send: () => {}, close: () => {} }
    t.enter(w, 'a', '')
    return w
  }
  const owner = enter(),
    guest = enter()
  const message = (type: string, i: number, j = 0) => ({
    action: { type, i, j, actor: 1, at: 1 },
    rev: t.room.state.rev,
  })
  assert(t.handle(guest, message('job', 1)))
  assert(!t.handle(owner, message('forage', 0, 7)))
  const request = message('forage', 0, 7)
  assert(!t.handle(guest, { away: 0, day: 1 }))
  assert.equal(t.roster()[1].away, 0)
  assert.equal(t.room.state.rev, request.rev)
  assert(t.handle(guest, request))
  assert.equal(t.roster()[1].away, undefined)
  assert(!t.handle(guest, { away: 0, day: 1 }))
  assert.equal(t.roster()[1].away, undefined)
  assert(!t.handle(owner, request))
  assert(!t.handle(owner, message('forage', 0, 3)))
  const clone = new Table(structuredClone(t.room))
  assert.equal(clone.room.state.lanes!.trips, 1)
  assert.equal(clone.room.state.energy, 1)
  assert(t.handle(owner, { remove: 1 }))
  assert.equal(t.room.state.lanes!.jobs[1], -1)
  assert(!t.handle(owner, message('job', 1)))
})
test('a hundred days and endless play still award late milestones after repeated crises', () => {
  let s = supply()
  for (let i = 1; i <= 100; i++) {
    const c = L.crisis(s)
    if (c && !c.done) s = act(s, 'relief', c.start)
    s = advance(s)
  }
  assert.equal(s.mode, 'won')
  assert.equal(s.lanes!.solved, 13)
  for (const id of [5, 6, 10, 11]) assert(L.has(s.lanes!.badges, id))
  assert.equal(act(s, 'endless').day, 101)
})
