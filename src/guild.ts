import type { State, Action } from './rules.ts'
import type { Album } from './lanes.ts'
import { begin as voyage } from './voyage.ts'
import * as W from './workshop.ts'

// The districts are ordered as illustrated on shops.png. Market prices are indexed by raw material.
export const streets = [
  {
    name: '谷仓街',
    item: 0,
    wares: [0, 2, 6],
    hazard: '粮仓进水',
    story: '连夜涨潮，仓库底层的粮袋浸了水。街坊正在把干粮搬到楼上。',
  },
  {
    name: '钟楼巷',
    item: 2,
    wares: [1, 5, 7],
    hazard: '钟楼停摆',
    story: '落雷烧坏了钟楼的供电箱。修表匠在找能接上备用线的零件。',
  },
  {
    name: '茶花里',
    item: 1,
    wares: [0, 3, 4, 6],
    hazard: '水管爆裂',
    story: '茶坊背后的水管裂了。排队的人把水桶从井口一直摆到街角。',
  },
]
export const rivals = [
  { name: '丰禾粮行', strategy: '先守谷仓街，站稳后转攻邻街。', pins: ['金麦穗', '团圆灯', '招财橘'] },
  { name: '蓝钟工社', strategy: '盯住分差最小的街，擅长反超。', pins: ['蓝心轮', '晨鸣钟', '小专列'] },
  { name: '月兔茶庄', strategy: '前两天分头招客，最后两天集中发力。', pins: ['春芽', '玉花壶', '月中兔'] },
]
export const methods = ['揽客', '调货', '包场', '联展']
export const pinGoals = [1, 3, 5]
export type Match = {
  day: number
  rival: number
  ours: number[]
  theirs: number[]
  won: boolean
  pin: number
  prize: number
}
export type Guild = {
  start: number
  ours: number[]
  theirs: number[]
  move?: { street: number; method: number; points: number }
  plan: { street: number; points: number }
  votes: number[]
  booths: number
  exhibited: boolean
  heat: number[]
  sales: number[]
  shortage: number
  aided: boolean
  victories: number[]
  pins: number
  fairs: number
  rescues: number
  exhibits: number
  paid: number
  future: number
  sealed?: number
  archive: Match[]
}
export const round = (day: number) => Math.floor((day - 1) / 5)
export const turn = (day: number) => ((day - 1) % 5) + 1
export const tier = (s: State) => (s.day <= 5 ? 0 : s.day <= 25 ? 1 : s.day <= 50 ? 2 : s.day <= 75 ? 3 : 4)
export const active = (s: State) => !!s.guild && s.day >= s.guild.start && s.rail?.daily === undefined
const zero = () => [0, 0, 0]
function roll(seed: number, n: number, salt: number, limit: number) {
  let x = (seed ^ Math.imul(n, 0x9e3779b9) ^ Math.imul(0x7feb352d, salt)) >>> 0
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
  return ((x ^ (x >>> 16)) >>> 0) % limit
}
// Each three matches cycle through all three shops. The second and third can swap.
export function opponent(seed: number, day: number) {
  const n = round(day),
    block = Math.floor(n / 3)
  const first = block === 0 ? 0 : roll(seed, block, 12, 3)
  return (first + (n % 3) * (1 + roll(seed, block, 13, 2))) % 3
}
export const wins = (g: Guild) => g.victories.reduce((a, b) => a + b, 0)
export const leads = (our: number[], their: number[]) => our.filter((a, k) => a > their[k]).length
export const projected = (g: Guild) => g.theirs.map((n, i) => n + (g.plan.street === i ? g.plan.points : 0))
export const prize = (s: State) => [18, 38, 75, 120, 200][tier(s)]
export function begin(s: State, album?: Album): State {
  if (s.rail?.daily !== undefined || s.guild) return s
  const state = voyage(s, album)
  // Do not change a day already in progress or drop an old shop into a half-finished match.
  const start = s.street || s.rev ? Math.ceil(s.day / 5) * 5 + 1 : s.day
  const g: Guild = {
    start,
    ours: zero(),
    theirs: zero(),
    plan: { street: 0, points: 0 },
    votes: [-1, -1, -1, -1],
    booths: 0,
    exhibited: false,
    heat: zero(),
    sales: zero(),
    shortage: -1,
    aided: false,
    victories: zero(),
    pins: 0,
    fairs: 0,
    rescues: 0,
    exhibits: 0,
    paid: 0,
    future: -1,
    archive: [],
  }
  const next = { ...state, guild: g }
  if (active(next)) morning(next)
  return next
}

// The rival commits at dawn. Later purchases, rescues, and player moves cannot change its plan.
function plan(s: State) {
  const g = s.guild!,
    day = turn(s.day),
    id = opponent(s.seed, s.day)
  const order = [0, 1, 2]
    .map((i) => {
      const gap = g.ours[i] - g.theirs[i]
      const noise = roll(s.seed, s.day, 24 + i, 90) / 100
      let score = 0
      if (id === 0) score = gap >= 0 ? (i === 0 ? 4 : 2) - Math.abs(gap) * 0.26 : gap * 0.85
      if (id === 1) score = -Math.abs(gap - 1) * 1.1 + (gap >= 0 ? 1 : 0)
      if (id === 2) score = day <= 2 ? -g.theirs[i] : (gap >= 0 ? 3 : 0) - Math.abs(gap - 1) * 0.43
      return { i, score: score + noise }
    })
    .sort((a, b) => b.score - a.score)
  const base = [2, 2, 3, 3, 4][tier(s)]
  const surge = id === 2 ? (day <= 2 ? -1 : day >= 4 ? 1 : 0) : day === 5 ? 1 : 0
  return { street: order[0].i, points: base + surge }
}
export function morning(s: State) {
  if (!active(s)) return
  const g = s.guild!
  if (turn(s.day) === 1) {
    g.ours = zero()
    g.theirs = zero()
    g.theirs[opponent(s.seed, s.day)] = Math.max(0, tier(s) - 1)
    g.booths = 0
    g.exhibited = false
  }
  if (g.shortage >= 0) s.stock[g.shortage] = Math.max(0, s.stock[g.shortage] - 2)
  g.shortage = -1
  g.sales = zero()
  g.aided = false
  delete g.move
  g.votes.fill(-1)
  g.plan = plan(s)
}

export const shifts = [
  { buy: -1, sell: -2, name: '滞销' },
  { buy: 0, sell: 0, name: '平稳' },
  { buy: 2, sell: 4, name: '抢手' },
]
export function shift(s: State, item: number) {
  return shifts[1 + (active(s) ? (s.guild!.heat[item] ?? 0) : 0)]
}
export function sale(s: State, item: number, qty: number) {
  if (active(s) && item >= 0 && item < 3) s.guild!.sales[item] += qty
}
export function hazard(s: State) {
  if (!active(s) || s.day <= 10) return
  const n = round(s.day),
    k = roll(s.seed, n, 82, 3)
  const day = n * 5 + 2 + roll(s.seed, n, 83, 3)
  return {
    street: k,
    day,
    ...streets[k],
    cash: [0, 40, 125, 235, 370][tier(s)],
    n: [0, 2, 4, 6, 8][tier(s)],
  }
}
export const urgent = (s: State) => hazard(s)?.day === s.day && !s.guild!.aided
export function market(s: State, k: number) {
  const g = s.guild!,
    item = streets[k].item
  const demand = 1 + roll(s.seed, s.day, 100 + k, 3)
  const supplied =
    g.sales[item] + Number(g.plan.street === k) + 2 * Number(g.move?.street === k && g.move.method === 1)
  const shock = urgent(s) && hazard(s)?.street === k
  return { demand, supplied, heat: shock ? 1 : Math.sign(demand - supplied), shock }
}

export function costs(s: State, k: number, reserve: number[], wage: number) {
  const g = s.guild!,
    w = s.workshop!,
    street = streets[k],
    t = tier(s)
  const item = street.item
  const warePool = street.wares.filter((id) => W.unlocked(s, id))
  const ware = warePool[roll(s.seed, round(s.day), 55 + k, warePool.length)]
  const n = [1, 2, 4, 7, 10][t],
    coins = [10, 38, 125, 310, 560][t]
  const units = t >= 3 ? 2 : 1
  const stock = w.stock[ware] - W.reserved(w, ware)
  const spare = s.bag[item] + s.shelf[item] - reserve[item]
  const customers = [2, 3, 4, 5, 5][t]
  const money = s.cash - wage
  const choices = [
    { points: 2, ok: s.sold >= customers, reason: '需成交 ' + customers + ' 单' },
    { points: 3, ok: spare >= n, reason: '留足过夜物资' },
    {
      points: 4,
      ok: g.booths < 2 && money >= coins,
      reason: g.booths >= 2 ? '本轮已用完' : '钱币或工资不足',
    },
    { points: 5, ok: !g.exhibited && stock >= units, reason: g.exhibited ? '本轮已参展' : '需未预留成品' },
  ]
  return { choices, n, coins, units, customers, ware, item, spare, stock }
}
export const endings = [
  {
    name: '三街掌柜',
    goal: 12,
    unit: '轮胜利',
    line: '三条街的灯笼同时亮起。第一块新招牌挂在了小卖部门口，下面写着你的名字。',
    pin: 2,
  },
  {
    name: '长街守望',
    goal: 8,
    unit: '次救急',
    line: '街坊凑了一把刻有百家姓的铜钥匙。哪天小店要歇一歇，整条街都能替你看店。',
    pin: 8,
  },
  {
    name: '百工灯会',
    goal: 8,
    unit: '次联展',
    line: '孩子们把旧零件做成了会走的小火车。它沿着柜台绕了一圈，满载每家店的灯。',
    pin: 5,
  },
  {
    name: '初升的灯',
    goal: 0,
    unit: '',
    line: '街口又开了几家小铺。明天清早，橘子还会来敲你的门。',
    pin: 1,
  },
]
export const progress = (g: Guild) => [wins(g), g.rescues, g.exhibits]
export function ending(g: Guild, pendingWin = false) {
  if (g.sealed !== undefined) return g.sealed
  if (g.future >= 0) return g.future
  const totals = progress(g)
  totals[0] += Number(pendingWin)
  const index = totals.findIndex((n, i) => n >= endings[i].goal)
  return index < 0 ? 3 : index
}
export function act(
  s: State,
  a: Action,
  actor: number,
  reserve: number[],
  wage: number,
  use: (i: number, n: number) => void,
  goods: string[],
) {
  if (!active(s) || a.at !== s.day) return
  const g = s.guild!,
    i = a.i ?? -1,
    j = a.j ?? -1
  if (a.type === 'future') {
    if (actor || s.day > 100 || i < 0 || i >= 3 || g.future === i || progress(g)[i] < endings[i].goal)
      return
    g.future = i
    return '百日心愿 · ' + endings[i].name
  }
  if (!streets[i]) return
  if (a.type === 'guildAid') {
    const h = hazard(s)
    if (!h || h.street !== i || !urgent(s) || ![0, 1].includes(j)) return
    if (!j) {
      if (s.bag[h.item] + s.shelf[h.item] - reserve[h.item] < h.n) return
      use(h.item, h.n)
    } else {
      if (s.cash - wage < h.cash) return
      s.cash -= h.cash
      g.paid += h.cash
    }
    g.rescues++
    g.aided = true
    g.ours[i]++
    s.rep += 3
    return (
      h.hazard +
      '已化解 · ' +
      (!j ? goods[h.item] + ' −' + h.n : '钱币 −' + h.cash) +
      '，口碑 +3，' +
      h.name +
      '客流 +1'
    )
  }
  if (g.move) return
  if (a.type === 'guildVote') {
    if (!actor) return
    g.votes[actor] = g.votes[actor] === i ? -1 : i
    return g.votes[actor] < 0 ? '已收回商会建议' : '建议争取' + streets[i].name
  }
  if (actor || a.type !== 'compete') return
  const p = costs(s, i, reserve, wage),
    m = p.choices[j]
  if (!m?.ok) return
  if (j === 1) use(p.item, p.n)
  if (j === 2) {
    g.booths++
    g.paid += p.coins
    s.cash -= p.coins
  }
  if (j === 3) {
    g.exhibited = true
    g.exhibits++
    s.workshop!.stock[p.ware] -= p.units
  }
  g.move = { street: i, method: j, points: m.points }
  g.votes.fill(-1)
  g.ours[i] += m.points
  const cost = [
    '',
    goods[p.item] + ' −' + p.n,
    '钱币 −' + p.coins,
    W.recipes[p.ware].name + ' −' + p.units,
  ][j]
  return streets[i].name + ' · ' + methods[j] + '，' + (cost ? cost + '，' : '') + '客流 +' + m.points
}

export function closeDay(s: State, goods: string[]) {
  if (!active(s)) return ''
  const g = s.guild!,
    h = hazard(s)
  let text = ''
  g.heat = zero()
  for (const [k, p] of streets.entries()) g.heat[p.item] = market(s, k).heat
  if (h && urgent(s)) {
    g.shortage = h.item
    const loss = Math.min(2, s.rep)
    s.rep -= loss
    text += ' ' + h.hazard + '，口碑 −' + loss + '，明日' + goods[h.item] + '进货额度 −2。'
  }
  g.theirs = projected(g)
  if (turn(s.day) !== 5) return text
  const rival = opponent(s.seed, s.day),
    shop = rivals[rival],
    n = leads(g.ours, g.theirs)
  const won = n >= 2
  let pin = -1,
    bonus = 0
  if (won) {
    g.victories[rival]++
    s.rep += 3
    bonus = prize(s)
    s.cash += bonus
    const index = pinGoals.indexOf(g.victories[rival])
    if (index >= 0) {
      pin = rival * 3 + index
      g.pins |= 1 << pin
    }
  }
  g.fairs++
  if (s.day === 100) g.sealed = ending(g)
  g.archive.unshift({ day: s.day, rival, ours: [...g.ours], theirs: [...g.theirs], won, pin, prize: bonus })
  g.archive.length = Math.min(5, g.archive.length)
  text +=
    ' 商会对阵' +
    shop.name +
    '，领先 ' +
    n +
    ' 条街。' +
    (won ? '赢得 ' + bonus + ' 币、口碑 +3。' : '本轮未胜。')
  if (pin >= 0) text += ' 获得珍藏「' + shop.pins[pin % 3] + '」。'
  return text
}
