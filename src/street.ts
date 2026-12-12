import type { State } from './rules'
import { episodes, guest, invitation, type ChapterLog } from './episodes.ts'

type Encounter = 'sale' | 'bargain' | 'gift' | 'tooDear' | 'pass' | 'water' | 'errand'
type Memory = { trust: number; day: number; kind: Encounter; item: number; qty: number }
export type Street = {
  firstLetter: number
  neighbors: Record<number, Memory>
  clock?: { day: number; choice: number }
  book?: ChapterLog
}

// Only the story preview opts in. Keep the original save and its current order intact.
export function startStreet(s: State): State {
  if (s.street?.book) return s
  const oldDay = s.rev || s.street ? s.day : 0
  const street = s.street ?? { firstLetter: oldDay ? oldDay + 1 : 1, neighbors: {} }
  // Reserve Zhou's weekday when a classic save is opened midweek.
  const start = street.firstLetter + 7 * Math.max(0, Math.ceil((oldDay - street.firstLetter) / 7))
  return { ...s, street: { ...street, book: { oldDay, start, draws: 0, records: {} } } }
}

export const trust = (s: State, who: number) => s.street?.neighbors[who]?.trust ?? 0
export const favor = (s: State, who: number) => 3 * trust(s, who)
export function remember(s: State, who: number, kind: Encounter, item: number, qty: number, delta: number) {
  if (!s.street) return
  s.street.neighbors[who] = {
    kind,
    day: s.day,
    item,
    qty,
    trust: Math.max(-3, Math.min(5, trust(s, who) + delta)),
  }
}
export function recollection(s: State, who: number, goods: string[]) {
  const last = s.street?.neighbors[who]
  if (!last) return ''
  const name = goods[last.item]
  const detail = {
    sale: '原价买了' + name + ' ×' + last.qty,
    bargain: '加价买了' + name + ' ×' + last.qty,
    gift: '收下了你送的' + name + ' ×' + last.qty,
    tooDear: '嫌' + name + '太贵，空手而归',
    pass: '你婉拒了这笔' + name + '订单',
    errand: '回信 · ' + (episodes.find((p) => p.who === who)?.title || '街坊来信'),
    water: '钟楼借水 · ' + (replies[s.street?.clock?.choice ?? 0]?.label ?? ''),
  }
  return '第 ' + last.day + ' 天 · ' + detail[last.kind]
}

export const replies = [
  {
    label: '拿零件换',
    cost: 1,
    trust: 0,
    rep: 1,
    hint: '现在拿到 3 枚零件，口碑 +1',
    line: '那几枚小齿轮没丢吧？你听，街钟又走了。',
    outcome: '借水那天已收下 3 枚零件。',
  },
  {
    label: '先记账',
    cost: 1,
    trust: 1,
    rep: 0,
    hint: '后天收回 12 币，好感 +1',
    line: '工钱发了，十二枚，一枚都没少。多谢你信我。',
    outcome: '老周结清了水钱，钱币 +12。',
  },
  {
    label: '送他一瓶',
    cost: 1,
    trust: 2,
    rep: 3,
    hint: '口碑 +3，好感 +2，加固雨棚',
    line: '水钱你不肯收，我就把你门口松动的雨棚紧了紧。',
    outcome: '老周加固了雨棚，下场暴雨冲击 −1。',
  },
  {
    label: '留着过夜',
    cost: 0,
    trust: 0,
    rep: 0,
    hint: '不消耗净水，老周会另想办法',
    line: '我在水塔后头找到了个新水口。带个空瓶去，今天还接得着。',
    outcome: '老周指了条路，今天探索水塔多得 1 瓶净水。',
  },
] as const
export const hasLetter = (s: State) =>
  !!s.street &&
  !s.street.clock &&
  !s.eventDone &&
  s.day >= s.street.firstLetter &&
  (s.day - s.street.firstLetter) % 7 === 0
export const letterTitle = (s: State) => (hasLetter(s) ? '老周借水' : (invitation(s)?.title ?? '街坊来信'))
export function returnDay(s: State) {
  const story = s.street?.clock
  return story ? story.day + 2 : undefined
}
export function visit(s: State) {
  const story = s.street?.clock
  return story && s.day === returnDay(s) ? replies[story.choice] : undefined
}
export const atCounter = (s: State) => s.step === 0 && !!(visit(s) || guest(s))
// Keep Zhou away from ordinary orders during his trip, even if the player closes
// the letter or changes inventory before responding. Leave the other orders unchanged.
export function reserved(s: State) {
  return hasLetter(s) || (s.street?.clock !== undefined && s.day <= returnDay(s)!)
}
export const extraWater = (s: State) => Number(s.street?.clock?.choice === 3 && !!visit(s))
export const awning = (s: State) =>
  Number(s.street?.clock?.choice === 2 && s.day === Math.ceil(returnDay(s)! / 7) * 7)

// Run exclusively on the transition into the new day, never during rendering or resume.
export function visitMorning(s: State) {
  if (visit(s) && s.street?.clock?.choice === 1) s.cash += 12
}
export function diary(s: State) {
  const clock = s.street?.clock
  if (!clock) return hasLetter(s) ? '老周在等你回信。今天没回信，他会在一周后再来问。' : ''
  const due = clock.day + 2
  const decision = '第 ' + clock.day + ' 天 · ' + replies[clock.choice].label
  if (s.day < due) return decision + '。老周约好第 ' + due + ' 天开门时再来。'
  const storm = Math.ceil(due / 7) * 7
  const outcome = [
    '齿轮换了水，街钟恢复了报时。',
    '已收回水钱 12 币。',
    '加固了雨棚，第 ' + storm + ' 天暴雨冲击 −1。',
    '指出了新水口，回访当天探索水塔多得 1 瓶净水。',
  ][clock.choice]
  return decision + '。第 ' + due + ' 天回访，' + outcome
}
