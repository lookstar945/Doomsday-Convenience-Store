import type { Action, State } from './rules.ts'
import * as S from './seasons.ts'
import type { Album } from './lanes.ts'
import { enable } from './express.ts'

type Pair = [number, number]
type Recipe = { name: string; parts: Pair[]; price: number; skies: number[]; client: number; line: string }
export const recipes: Recipe[] = [
  {
    name: '番茄浓汤',
    parts: [
      [0, 1],
      [1, 1],
    ],
    price: 14,
    skies: [1, 4, 7],
    client: 2,
    line: '菜园收工晚，给大伙儿留口热的。',
  },
  {
    name: '手摇提灯',
    parts: [[2, 2]],
    price: 17,
    skies: [3, 5, 6],
    client: 4,
    line: '巷尾还没通电，得有人带路。',
  },
  {
    name: '烤三明治',
    parts: [
      [3, 1],
      [0, 1],
    ],
    price: 15,
    skies: [0, 2],
    client: 1,
    line: '明早出车，路上顾不上吃饭。',
  },
  {
    name: '旅行皂盒',
    parts: [
      [5, 1],
      [2, 1],
    ],
    price: 14,
    skies: [2, 6],
    client: 5,
    line: '跑一趟长途，总想带点家里的香味。',
  },
  {
    name: '热咖啡',
    parts: [
      [6, 1],
      [1, 1],
    ],
    price: 17,
    skies: [4, 7],
    client: 11,
    line: '听众还没睡，我也得打起精神。',
  },
  {
    name: '蜂蜡烛',
    parts: [
      [9, 1],
      [8, 1],
    ],
    price: 19,
    skies: [3, 5],
    client: 19,
    line: '停电也要给街坊过生日。',
  },
  {
    name: '茶点礼盒',
    parts: [
      [12, 1],
      [3, 1],
      [9, 1],
    ],
    price: 34,
    skies: [0, 1],
    client: 13,
    line: '老校友要回来，咱们好好聚聚。',
  },
  {
    name: '暮色相框',
    parts: [
      [13, 1],
      [2, 1],
    ],
    price: 25,
    skies: [0, 7],
    client: 15,
    line: '照片洗好了，给这条街留个纪念。',
  },
]
export const routes = [
  ['赶集商人', '每天前两件散卖各多赚 5 币。开市后可付费叫车补货。', '看准行情，错峰出货'],
  ['手作匠人', '每天多加工 1 次，首次加工返还首种材料 1 份。', '节省原料，多做一批'],
  ['邻里互助', '每次交单额外增加 2 口碑，恢复 1 点店况。', '接下委托，照料街坊'],
]
export const improvements = [
  { name: '双层工作台', done: 3, cost: 80, desc: '每天加工次数 +1' },
  { name: '行商补给车', done: 10, cost: 300, desc: '三种过夜物资每天各可多进 1 件' },
]
export type Ticket = { kind: number; due: number; needs: Pair[]; coins: number; rep: number }
export type Workshop = {
  stock: number[]
  today: number[]
  used: number
  route: number
  switchDay: number
  ticket?: Ticket
  last: number
  filled: number
  missed: number
  crafted: number
  sold: number
  earned: number
  revenue: number
  stamps: number
  level: number
  firstMarket: number
  rushed: boolean
  freeUsed?: boolean
}
export function begin(s: State, album?: Album): State {
  if (s.workshop || s.rail?.daily) return s
  const empty = () => recipes.map(() => 0)
  return {
    ...enable(s, album),
    workshop: {
      stock: empty(),
      today: empty(),
      used: 0,
      route: -1,
      switchDay: 1,
      last: 0,
      filled: 0,
      missed: 0,
      crafted: 0,
      sold: 0,
      earned: 0,
      revenue: 0,
      stamps: 0,
      level: 0,
      rushed: false,
      firstMarket: s.day + Number(s.rev > 0 || !!s.street),
    },
  }
}
export const unlocked = (s: State, i: number) =>
  !!recipes[i] && recipes[i].parts.every(([k]) => k < s.bag.length)
export const limit = (w: Workshop) => 2 + Number(w.route === 1) + Number(w.level > 0)
export const refund = (w: Workshop) => w.route === 1 && !w.used && !w.freeUsed
export const orderNames = ['今日急单', '街坊拼单', '灯火夜市']
export const festival = (w: Workshop) => w.stamps === (1 << recipes.length) - 1
export const marked = (w: Workshop, i: number) => !!(w.stamps & (1 << i))
export const reserved = (w: Workshop, i: number) => w.ticket?.needs.find(([k]) => i === k)?.[1] ?? 0
export const ready = (w: Workshop, t = w.ticket) => !!t?.needs.every(([i, n]) => w.stock[i] >= n)
export const canChange = (s: State) =>
  s.day >= s.workshop!.switchDay &&
  (s.workshop!.route < 0 ||
    (!s.workshop!.used && !s.workshop!.freeUsed && !s.workshop!.revenue && !s.workshop!.ticket))
export function promoted(s: State) {
  if (!s.workshop || s.day < s.workshop.firstMarket) return
  const count = s.bag.length
  const cheap = ((s.seed >>> 0) + s.day) % count
  // The local demand boost and supplier discount never overlap.
  return { cheap, wanted: (cheap + 1 + (((s.seed >>> 8) + s.day) % (count - 1))) % count }
}
export const discount = (s: State, i: number) => (promoted(s)?.cheap === i ? 2 : 0)
export const premium = (s: State, i: number) => (promoted(s)?.wanted === i ? 3 : 0)

// Date and weather alone determine the posted price. A bought-out market resets at dawn.
export function quote(s: State, i: number, sky: number, ahead = false) {
  const w = s.workshop!,
    r = recipes[i],
    day = s.day + Number(ahead)
  const wave = [-2, 1, 5, 2, -1][((s.seed >>> 0) + day * (1 + (i % 4)) + 3 * i) % 5]
  const weather = r.skies.includes(sky) ? 3 : 0
  const seasonal = S.premium(s, i, day)
  const base = r.price + wave + weather + seasonal
  const bonus = w.route === 0 && (ahead || w.today.reduce((a, b) => a + b, 0) < 2) ? 5 : 0
  const drop = ahead ? 0 : Math.min(8, 4 * w.today[i])
  return { base, weather, seasonal, bonus, drop, pay: base + bonus - drop }
}
export function board(s: State): Ticket[] {
  const w = s.workshop!
  if (w.ticket || w.last === s.day) return []
  const pool = recipes.map((_, i) => i).filter((i) => unlocked(s, i))
  const seed = s.seed >>> 0,
    d = s.day
  const pick = (offset: number) => pool[(seed + d + offset) % pool.length]
  const rush = d === 1 ? 0 : pick(0)
  const first = d === 1 ? 1 : pick(1)
  const second = d === 1 ? 0 : pick(2 + (((seed >>> 5) + d) % Math.max(1, pool.length - 1)))
  const make = (kind: number, days: number, needs: Pair[], extra: number, rep: number): Ticket => ({
    kind,
    due: d + days,
    needs,
    rep,
    coins: needs.reduce((sum, [i, n]) => sum + (recipes[i].price + extra) * n, 0),
  })
  const out = [make(0, 0, [[rush, d >= 21 ? 2 : 1]], 7, 1)]
  // Don't offer a commitment which would require entering endless mode.
  if (s.endless || d < 100)
    out.push(
      make(
        1,
        1,
        [
          [first, d >= 10 ? 2 : 1],
          [second, d >= 42 ? 2 : 1],
        ],
        4,
        3,
      ),
    )
  if (festival(w) && (s.endless || d <= 98))
    out.push(
      make(
        2,
        2,
        [
          [pick(2), 2],
          [pick(4), 2],
          [pick(6), 2],
        ],
        8,
        6,
      ),
    )
  return out
}
export const possible = (s: State, t: Ticket) => {
  const w = s.workshop!
  const work = t.needs.reduce((n, [i, q]) => n + Math.max(0, q - w.stock[i]), 0)
  return work <= limit(w) * (t.due - s.day + 1) - w.used
}
export function closeDay(s: State) {
  const w = s.workshop
  if (!w) return ''
  const crafted = w.used + Number(!!w.freeUsed)
  let report = crafted || w.revenue ? ` 工坊加工 ${crafted} 次，收入 ${w.revenue} 币（已计入总收入）。` : ''
  if (w.ticket && w.ticket.due <= s.day) {
    const loss = Math.min(2, s.rep)
    s.rep -= loss
    w.missed++
    delete w.ticket
    report += ` 委托到期未交，口碑 −${loss}，成品已解除预留。`
  } else if (w.ticket) report += ` 工坊委托须在第 ${w.ticket.due} 天收摊前交付。`
  return report
}
function supply(s: State) {
  for (let i = 0; i < 3; i++) s.stock[i]++
}
export function morning(s: State) {
  const w = s.workshop
  if (!w) return
  w.used = w.revenue = 0
  w.today.fill(0)
  w.rushed = false
  delete w.freeUsed
  if (w.level >= 2) supply(s)
}
function pay(s: State, n: number) {
  s.cash += n
  s.income += n
  s.workshop!.earned += n
  s.workshop!.revenue += n
}
export const freight = (s: State) => 24 + 8 * Math.min(8, Math.floor(s.day / 14))
export const truck = (s: State) =>
  s.workshop?.route === 0 && !s.workshop.rushed && s.workshop.today.some(Boolean)
export function act(s: State, a: Action, actor: number, sky: number, use: (i: number, n: number) => void) {
  const w = s.workshop,
    i = a.i ?? -1
  if (!w || s.rail?.daily || a.at !== s.day || !Number.isInteger(i)) return
  switch (a.type) {
    case 'route':
      if (actor || !routes[i] || i === w.route || !canChange(s)) return
      w.route = i
      w.switchDay = s.day + 7
      return '经营路线 · ' + routes[i][0] + '，第 ' + w.switchDay + ' 天起可改选'
    case 'bench': {
      const u = improvements[w.level]
      if (actor || !u || i !== w.level || s.cash < u.cost || w.filled < u.done) return
      s.cash -= u.cost
      w.level++
      if (w.level === 2) supply(s)
      return u.name + '已建成 · ' + u.desc
    }
    case 'craft': {
      if (!unlocked(s, i) || w.used >= limit(w)) return
      const { parts, name } = recipes[i]
      if (parts.some(([k, n]) => s.bag[k] + s.shelf[k] < n)) return
      const back = refund(w)
      for (const [k, n] of parts) use(k, n)
      if (back) s.bag[parts[0][0]]++
      w.stock[i]++
      w.used++
      w.crafted++
      return name + ' +1' + (back ? ' · 匠人返还首种材料 1 份' : '') + (ready(w) ? ' · 委托可以交付了' : '')
    }
    case 'retail': {
      if (!unlocked(s, i) || w.stock[i] <= reserved(w, i)) return
      const price = quote(s, i, sky).pay
      w.stock[i]--
      w.today[i]++
      w.sold++
      pay(s, price)
      return '街市售出' + recipes[i].name + ' · 钱币 +' + price
    }
    case 'freight': {
      const cost = freight(s)
      if (!truck(s) || i < 0 || i > 2 || s.cash < cost) return
      w.rushed = true
      s.bag[i] += 2
      s.cash -= cost
      return '商人加急送达 · ' + ['罐头', '净水', '零件'][i] + ' +2，钱币 −' + cost
    }
    case 'acceptOrder': {
      if (actor) return
      const ticket = board(s)[i]
      if (!ticket || !possible(s, ticket)) return
      w.ticket = ticket
      return '接下' + orderNames[i] + ' · 第 ' + ticket.due + ' 天收摊前交付'
    }
    case 'deliver': {
      const t = w.ticket
      if (!t || t.kind !== i || t.due < s.day || !ready(w)) return
      const was = festival(w)
      for (const [k, n] of t.needs) {
        w.stock[k] -= n
        w.stamps |= 1 << k
      }
      const rep = t.rep + (w.route === 2 ? 2 : 0),
        fix = Number(w.route === 2 && s.hp < 6)
      s.hp += fix
      s.rep += rep
      pay(s, t.coins)
      w.filled++
      w.last = s.day
      delete w.ticket
      return (
        `交付${orderNames[i]} · 钱币 +${t.coins}，口碑 +${rep}` +
        (fix ? '，店况 +1' : '') +
        (!was && festival(w) ? ' · 解锁灯火夜市！' : '')
      )
    }
  }
}
