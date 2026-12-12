import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Table, type Wire } from '../server/room.ts'
import { apply, count, fresh, offer, options, threat, trip, type State } from '../src/rules.ts'
import { startStreet, hasLetter, diary, trust, visit, atCounter, remember } from '../src/street.ts'
const reply = (s: State, i: number) => apply(s, { type: 'reply', i, j: s.day })
function advance(s: State) {
  const next = apply(s, { type: 'night' })!
  return next.mode === 'perk' ? apply(next, { type: 'perk', i: options(next)[0] })! : next
}
test('original mode keeps the old letter and a copied mid-run save never loses orders or rewards', () => {
  const old = fresh(20)
  assert.equal(reply(old, 1), null)
  const day = apply({ ...old, day: 12, step: 2, cash: 80, bag: [9, 9, 9] }, { type: 'event' })!
  const migrated = startStreet(day)
  assert.equal(hasLetter(migrated), false)
  assert.equal(reply(migrated, 1), null)
  assert.deepEqual(offer(migrated), offer(day))
  assert.deepEqual({ ...migrated, street: undefined }, { ...day, street: undefined })
  assert.equal(hasLetter(advance(migrated)), true)
  const first = startStreet(old)
  assert.equal(apply(first, { type: 'event' }), null)
  assert.equal(hasLetter(advance(first)), false)
  assert.equal(hasLetter({ ...first, day: 8 }), true)
  assert.equal(old.street, undefined)
})
test('water choices pay once and schedule the first customer, even over a perk day', () => {
  const s = startStreet(fresh(9))
  for (const i of [0, 1, 2, 3]) {
    const choice = reply(s, i)!
    assert.equal(count(choice, 1), i === 3 ? 3 : 2)
    assert.equal(count(choice, 2), i === 0 ? 5 : 2)
    assert.equal(trust(choice, 0), [0, 1, 2, 0][i])
    assert.equal(choice.rep, [1, 0, 3, 0][i])
    assert.equal(reply(choice, 3), null)
    assert.equal(apply(choice, { type: 'event' }), null)
    const tomorrow = advance(choice)
    assert.equal(tomorrow.cash, 18)
    assert.match(diary(tomorrow), /第 3 天/)
    const day = advance(startStreet(JSON.parse(JSON.stringify(tomorrow))))
    assert.equal(day.cash, i === 1 ? 30 : 18)
    assert.equal(offer(day).who, 0)
    assert(atCounter(day))
    assert(visit(day))
    const baseline = { ...day, street: undefined }
    assert.equal(trip(day, 2).amount - trip(baseline, 2).amount, Number(i === 3))
    assert.equal(threat({ ...day, day: 7 }), i === 2 ? 1 : 2)
    assert.equal(threat({ ...day, day: 14 }), 2)
    const resume = startStreet(JSON.parse(JSON.stringify(day)))
    const order = apply(resume, { type: 'deal', i: 3, j: 0 })!
    assert.equal(atCounter(order), false)
    const later = advance(order)
    assert.equal(visit(later), undefined)
    assert.equal(later.cash, day.cash)
    assert.equal(trip(later, 2).amount, trip({ ...later, street: undefined }, 2).amount)
  }
})
test('no water, wrong dates and invalid choices do not charge or lock out later answers', () => {
  const s = startStreet({ ...fresh(8), bag: [2, 0, 2], shelf: [1, 0, 0] })
  for (const i of [-1, 0, 1, 2, 4, 1.1]) assert.equal(reply(s, i), null)
  assert.equal(apply(s, { type: 'reply', i: 3, j: 2 }), null)
  assert.equal(hasLetter(s), true)
  assert.equal(count(reply(s, 3)!, 1), 0)
  const shelfOnly = { ...s, shelf: [1, 1, 0] }
  assert.equal(count(reply(shelfOnly, 1)!, 1), 0)
  assert.equal(shelfOnly.shelf[1], 1)
})
test('Zhou is away on the first two days and returns only once on the third', () => {
  for (let seed = 0; seed < 80; seed++) {
    const first = startStreet(fresh(seed))
    const answered = reply(first, 1)!
    const away = advance(answered)
    const back = advance(away)
    for (let step = 0; step < first.total; step++) {
      assert.equal(offer({ ...first, step }).who, offer({ ...answered, step }).who)
      assert.notEqual(offer({ ...answered, step }).who, 0)
      assert.notEqual(offer({ ...away, step }).who, 0)
      assert.equal(offer({ ...back, step }).who === 0, step === 0)
    }
  }
})
test('trust is per customer, affects negotiation and stays bounded', () => {
  const s = startStreet(fresh(52))
  const o = offer(s)
  const gift = apply(s, { type: 'deal', i: 2, j: 0 })!
  assert.equal(trust(gift, o.who), 2)
  assert.equal(trust(gift, (o.who + 1) % 8), 0)
  assert.equal(offer({ ...gift, step: 0 }).odds, o.odds + 6)
  assert.equal(trust(s, o.who), 0)
  for (let k = 0; k < 10; k++) remember(s, o.who, 'gift', 0, 1, 2)
  assert.equal(trust(s, o.who), 5)
  for (let k = 0; k < 10; k++) remember(s, o.who, 'tooDear', 0, 1, -1)
  assert.equal(trust(s, o.who), -3)
  assert.equal(offer(s).odds, o.odds - 9)
})
test('two replies racing in one room consume a single bottle and keep one outcome after a restart', () => {
  const t = new Table()
  t.room.state = startStreet(fresh(8))
  const join = () => {
    const w: Wire = { send: () => {}, close: () => {} }
    t.enter(w, 'A', '')
    return w
  }
  const a = join(),
    b = join()
  const answer = { rev: 0, action: { type: 'reply', i: 1, j: 1 } }
  assert(t.handle(a, answer))
  assert(!t.handle(b, { rev: 0, action: { ...answer.action, i: 2 } }))
  assert(!t.handle(b, { ...answer, rev: 1 }))
  const saved = new Table(JSON.parse(JSON.stringify(t.room)))
  assert.equal(count(saved.room.state, 1), 2)
  assert.equal(saved.room.state.street?.clock?.choice, 1)
  assert.equal(advance(advance(saved.room.state)).cash, 30)
})
