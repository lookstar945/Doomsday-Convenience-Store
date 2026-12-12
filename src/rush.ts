import type { State, Action } from './rules.ts'
import { active, roll, shuffled, wing } from './carnival.ts'

export const themes = [
  {
    name: '长街美食节',
    tag: '招牌菜',
    note: '从左到右配好餐。每三连单，另加 12 分。',
    items: [
      ['ware0', '浓汤'],
      ['stock0', '面包'],
      ['ware4', '咖啡'],
    ],
  },
  {
    name: '暴雨避难夜',
    tag: '紧急包',
    note: '从左到右发物资。标有「急」的短单加 8 分，达标修复 1 点店况。',
    items: [
      ['water', '净水'],
      ['stock4', '毛线'],
      ['stock7', '雨伞'],
    ],
  },
  {
    name: '神秘黑市',
    tag: '暗号单',
    note: '逐件揭开暗号，每单多 6 分。全对加送 2 灯花。',
    items: [
      ['stock8', '收音机'],
      ['stock3', '咖啡'],
      ['stock11', '八音盒'],
    ],
  },
  {
    name: '跨年狂欢夜',
    tag: '压轴场',
    note: '遇到回头箭头，从右往左配单。逆序单多 10 分。',
    items: [
      ['pin1', '灯笼'],
      ['ware6', '礼盒'],
      ['pin8', '玉兔'],
    ],
  },
]
export const floats = [
  ['pin2', '招财猫', '留意招财猫的位置'],
  ['pin5', '小专列', '逆序单多 10 分，注意箭头'],
  ['pin6', '青芽灯', '只亮出当前材料'],
]
export const stamps = (s: State) => s.carnival?.floats ?? [0, 0, 0]
export function parade(s: State, reserve: number[], wage: number) {
  const f = s.carnival!
  const n = Math.floor(s.day / 10) - 2,
    k = shuffled(s.seed, Math.floor(n / 3), 1530, 3)[(n + 3) % 3]
  const stage = Math.min(2, Math.max(0, Math.floor(n / 3)))
  const stars = [4, 8, 12][stage],
    cash = [240, 560, 960][stage],
    qty = [6, 14, 25][stage]
  const ready = active(s) && s.day >= 20 && scheduled(s.day) && !f.rush && f.last?.day !== s.day
  const can = ready && f.stars >= stars
  return {
    k,
    ready,
    cash,
    qty,
    stars,
    pay: can && s.cash - wage >= cash,
    donate: can && reserve.every((r, i) => s.bag[i] + s.shelf[i] - r >= qty),
  }
}
export type Ticket = {
  id: number
  who: number
  items: number[]
  pos: number
  version: number
  actor: number
  assisted: boolean
  urgent: boolean
  reverse: boolean
}
export type Round = {
  day: number
  theme: number
  float: number
  deadline: number
  seconds: number
  target: number
  limit: number
  team: number
  tickets: (Ticket | null)[]
  next: number
  served: number
  points: number
  streak: number
  best: number
  errors: number
  relay: number
  contributors: number[]
  last: number
  flash?: { text: string; bad: boolean }
}
export type Receipt = {
  day: number
  theme: number
  float: number
  earned: boolean
  timed: boolean
  served: number
  limit: number
  target: number
  streak: number
  errors: number
  relay: number
  points: number
  stars: number
  coins: number
  won: boolean
  speed: number
  heal: number
}
export const scheduled = (d: number) => d === 1 || d % 10 === 0
export function nextDate(s: State) {
  const n = Math.max(s.carnival!.start, s.day)
  return n === 1 ? 1 : Math.ceil(n / 10) * 10
}
export function theme(seed: number, d: number) {
  if (d % 100 === 0) return 3
  const n = Math.floor(d / 10)
  // Shuffle a trio, then rotate its head if it would repeat the previous trio's last theme.
  const b = Math.floor(n / 3),
    deck = shuffled(seed, b, 1040, 3)
  if (b && deck[0] === shuffled(seed, b - 1, 1040, 3)[2]) [deck[0], deck[1]] = [deck[1], deck[0]]
  return deck[n % 3]
}
export function schedule(s: State, players: number, day = nextDate(s)) {
  const id = theme(s.seed, day),
    stage = Math.min(4, Math.floor(day / 25))
  const team = Math.max(1, Math.min(4, players))
  const slots = Math.min(4, Math.max(2, team) + Number(wing(s, 0) >= 2))
  const limit = (day === 1 ? 5 : 7 + stage) + (team - 1) * (day === 1 ? 2 : 3)
  const target = Math.ceil(limit * 0.7)
  const seconds = (day === 1 ? 45 : 50) + Number(wing(s, 0) >= 2) * 6
  return { id, team, limit, target, seconds, slots }
}
export const expired = (r: Round, now: number) => r.deadline > 0 && now >= r.deadline
export const index = (t: Ticket) => (t.reverse ? t.items.length - 1 - t.pos : t.pos)
function customer(s: State, r: Round): Ticket | null {
  if (r.next >= r.limit) return null
  const id = r.next++,
    urgent = r.theme === 1 && id % 3 === 0,
    reverse = (r.theme === 3 || r.float === 1) && id % 2 === 1
  const len = (s.day === 1 ? 2 : s.day < 50 ? 3 : 4) + Number(id % 3 === 2) - Number(urgent && s.day > 1)
  const items = Array.from({ length: len }, (_, i) => roll(s.seed, s.day, 1190 + id * 8 + i, 3))
  if (s.day === 1 && len === 2) {
    // Every third ticket is longer. Deal the short introductory pairs without replacement.
    const pairIndex = id - Math.floor(id / 3)
    const pair = shuffled(s.seed, Math.floor(pairIndex / 6), 1290, 6)[pairIndex % 6]
    items[0] = pair % 3
    items[1] = (items[0] + 1 + Math.floor(pair / 3)) % 3
  } else if (items.every((x) => x === items[0])) items[len - 1] = (items[0] + 1) % 3
  if (r.float >= 0) {
    const pos = roll(s.seed, s.day, 1450 + id, len + 1)
    items.splice(pos, 0, 3)
    if (items.length > 5) items.splice(pos === 0 ? 1 : 0, 1)
  }
  const who = shuffled(s.seed, s.day, 1110, 20)[id % 20]
  return { id, who, items, pos: 0, version: 0, actor: -1, urgent, reverse, assisted: false }
}
export function open(
  s: State,
  mode: number,
  now: number,
  players: number,
  sponsor: number,
  reserve: number[],
  wage: number,
  use: (i: number, n: number) => void,
) {
  const f = s.carnival!
  if (!active(s) || !scheduled(s.day) || f.rush || f.last?.day === s.day || ![0, 1].includes(mode)) return
  const { id, team, limit, seconds, target, slots } = schedule(s, players)
  let fee = ''
  let float = -1
  if (sponsor !== 0) {
    const p = parade(s, reserve, wage)
    if (sponsor === 1 && p.pay) s.cash -= p.cash
    else if (sponsor === 2 && p.donate) for (let k = 0; k < 3; k++) use(k, p.qty)
    else return
    f.stars -= p.stars
    float = p.k
    fee =
      ' · ' +
      floats[p.k][1] +
      '巡游，灯花 −' +
      p.stars +
      (sponsor === 1 ? '，钱币 −' + p.cash : '，罐头、净水、零件各 −' + p.qty)
  }
  const r: Round = {
    day: s.day,
    theme: id,
    float,
    team,
    limit,
    target,
    seconds,
    deadline: mode ? now + seconds * 1000 : 0,
    tickets: [],
    served: 0,
    next: 0,
    points: 0,
    streak: 0,
    best: 0,
    errors: 0,
    relay: 0,
    contributors: [0, 0, 0, 0],
    last: -1,
  }
  for (let k = 0; k < slots; k++) r.tickets.push(customer(s, r))
  f.rush = r
  return themes[id].name + ' · ' + (mode ? seconds + ' 秒限时场' : '悠闲场') + fee
}
// Each ticket has its own monotonic version. Different counters can progress concurrently.
export function mix(s: State, a: Action, actor: number, now: number) {
  const r = s.carnival!.rush,
    slot = a.i ?? -1,
    input = a.j ?? -1,
    t = r?.tickets[slot]
  if (
    !r ||
    !t ||
    input < 0 ||
    input > (r.float >= 0 ? 3 : 2) ||
    a.x !== t.id ||
    a.y !== t.version ||
    expired(r, now)
  )
    return
  t.version++
  if (input !== t.items[index(t)]) {
    r.errors++
    r.streak = 0
    t.pos = 0
    t.actor = -1
    t.assisted = false
    r.flash = { text: '顺序错了，这一单重来', bad: true }
    return r.flash.text
  }
  t.pos++
  if (t.actor >= 0 && t.actor !== actor) t.assisted = true
  t.actor = actor
  r.contributors[actor]++
  if (t.pos < t.items.length) {
    r.flash = { text: '第 ' + (slot + 1) + ' 台 · 已配 ' + t.pos + ' / ' + t.items.length, bad: false }
    return r.flash.text
  }
  const relay = t.assisted || (r.last >= 0 && actor !== r.last)
  r.last = actor
  r.relay += Number(relay)
  r.streak++
  r.served++
  r.best = Math.max(r.best, r.streak)
  const bonus =
    10 +
    Math.min(5, r.streak - 1) * 2 +
    (relay ? 6 : 0) +
    (t.urgent ? 8 : 0) +
    (t.reverse ? 10 : 0) +
    (r.theme === 2 ? 6 : r.theme === 0 && r.streak % 3 === 0 ? 12 : 0)
  r.points += bonus
  r.flash = { text: (relay ? '接力成功 · ' : '') + r.streak + ' 连单　+' + bonus + ' 分', bad: false }
  r.tickets[slot] = customer(s, r)
  return r.served === r.limit ? finish(s, now) : r.flash.text
}
export function finish(s: State, now: number) {
  const f = s.carnival!,
    r = f.rush!
  const { day, theme, served, limit, target, errors, relay } = r
  const timed = !!r.deadline,
    won = served >= target,
    perfect = !errors && served === limit
  const speed =
    timed && served === limit ? Math.max(0, Math.min(r.seconds, Math.floor((r.deadline - now) / 1000))) : 0
  const stars =
    (won
      ? 3 +
        Number(timed) * 2 +
        Number(perfect) * (theme === 2 ? 3 : 1) +
        Number(relay >= 2) +
        Number(theme === 3) * 2
      : 0) + Math.floor(served / 3)
  const coins = served * (day === 1 ? 2 : 4) + (won ? Math.min(100, day) : 0)
  const heal = Number(won && theme === 1 && s.hp < 6 && s.hp > 0)
  const earned = r.float >= 0 && served === limit && errors <= 1
  const points = r.points + speed + Number(earned) * 100
  if (earned) {
    const medals = (f.floats ??= [0, 0, 0])
    medals[r.float]++
  }
  const receipt = {
    day,
    theme,
    float: r.float ?? -1,
    earned,
    timed,
    served,
    limit,
    target,
    streak: r.best,
    errors,
    relay,
    points,
    coins,
    stars,
    won,
    speed,
    heal,
  }
  f.last = receipt
  f.history.unshift(receipt)
  f.history.length = Math.min(6, f.history.length)
  f.played++
  f.wins += Number(won)
  f.stars += stars
  f.totalServed += served
  f.relay += relay
  f.points += points
  f.best[theme] = Math.max(f.best[theme], points)
  s.cash += coins
  s.rep += won ? 2 : 0
  s.hp += heal
  delete f.rush
  return (
    (earned ? '点亮' + floats[r.float][1] + '！' : '') +
    themes[theme].name +
    ' · ' +
    served +
    '/' +
    limit +
    ' 单，' +
    points +
    ' 分，灯花 +' +
    stars +
    '，钱币 +' +
    coins +
    (won ? '，口碑 +2' : '') +
    (heal ? '，店况 +1' : '') +
    '。'
  )
}
