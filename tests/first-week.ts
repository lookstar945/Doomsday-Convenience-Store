// Deterministic stress case for the first week, not a prediction of human play.
// Match the seed and missed actions across openings. Skip all optional systems.
import assert from 'node:assert/strict'
import * as R from '../src/rules.ts'
import * as F from '../src/carnival.ts'
function week(seed: number, path: number) {
  let s = F.begin(R.fresh(seed), undefined, path)
  function take(type: string, i?: number, j?: number) {
    const n = R.apply(s, { type, i, j, at: s.day })
    if (n) s = n
    return !!n
  }
  for (let d = 1; d <= 7; d++) {
    if (s.mode === 'perk') assert(take('perk', R.options(s)[0]))
    assert.equal(s.day, d)
    // One safe trip, then serve only the first two or three. Never plan a purchase ahead.
    assert(take('trip', F.roll(seed, d, 3001, 4), 0))
    const limit = 2 + F.roll(seed, d, 3002, 2)
    for (let n = 0; n < limit; n++) {
      const plan = R.orderPlan(s)
      if (plan) take('prepare', s.step, plan.cost)
      if (!take('deal', 0, n)) assert(take('deal', 3, n))
    }
    // Forget the evening restock half the time. Otherwise buy at most one unit of each short item.
    if (F.roll(seed, d, 3003, 2)) {
      for (const [i, n] of R.need(s).entries()) if (R.count(s, i) < n) take('buy', i)
    }
    if (s.hp <= 3) take('fix')
    assert(take('night'))
    if (s.mode === 'lost') break
  }
  return { survived: s.record >= 7, rescued: s.carnival!.saved > 0 }
}
const seeds = 120
const cohorts = F.starts.map(([name], path) => {
  const trials = Array.from({ length: seeds }, (_, seed) => week(seed, path))
  return {
    name,
    seeds,
    survived: trials.filter((t) => t.survived).length,
    lamps: trials.filter((t) => t.rescued).length,
  }
})
console.table(cohorts)
assert(cohorts[0].survived > cohorts[1].survived)
assert(cohorts[3].survived < cohorts[1].survived)
