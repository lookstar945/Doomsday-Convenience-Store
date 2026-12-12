// Shared campaign state. Only the clock for an explicitly timed counter uses wall time.
import type { Action, State } from './rules.ts'
import type { Album } from './lanes.ts'
import { begin as guild } from './guild.ts'
import * as Rush from './rush.ts'

export const starts = [
  ['街坊互助', '轻松', '开张多 1 份罐头和净水。店况首次归零时，街坊替你修到 2 点。', 'heart'],
  ['白手起家', '标准', '18 币、6 点店况，按原有条件从街角旧铺起步。', 'shop'],
  ['行商车队', '挑战', '带 90 币开张，但每件进货都要多付 2 币运费。', 'coin'],
  ['长夜求生', '困难', '只有 4 点初始店况，每晚随机一种基础物资多消耗 1 件。', 'moon'],
]
export const schools = [
  {
    name: '商业大亨',
    pic: 'coin',
    perks: ['每天首单成交多赚 6 币', '每种货物每天首件进价减 1 币', '每天第 5 单成交，额外获得 1 灯花'],
  },
  {
    name: '制造大师',
    pic: 'hammer',
    perks: ['每次加工补贴 3 币', '每天首次加工不占次数', '每交付一份工坊委托多得 1 灯花'],
  },
  { name: '自给自足', pic: 'pin6', perks: ['每晚多收 1 份罐头', '每晚多收 1 瓶净水', '每晚多收 1 枚零件'] },
  {
    name: '社区领袖',
    pic: 'heart',
    perks: ['每天喂猫额外修复 1 点店况', '每晚伙计总工资减 2 币', '商会救急后，街坊额外捐赠一份守夜灯油'],
  },
  {
    name: '冒险商人',
    pic: 'bag',
    perks: [
      '街区探索基础收获加 1',
      '深入探索的失手概率降低 15 个百分点',
      '每天首次去旧车站，多得 1 次探索机会',
    ],
  },
]
export const wings = [
  {
    name: '临街柜台',
    pic: 'shop',
    benefit: [
      '明早起每天多 1 名顾客',
      '庆典多 1 个接待位，最多 4 个，限时场加 6 秒',
      '每天前 3 单各多赚 3 币',
    ],
  },
  {
    name: '连廊货仓',
    pic: 'box',
    benefit: [
      '每种商品货架容量加 1',
      '每天三种基础物资进货额度各加 1',
      '每天早晨仓库补入 1 份当前最稀缺的基础物资',
    ],
  },
  {
    name: '屋顶暖房',
    pic: 'pin6',
    benefit: ['每晚收获 1 瓶净水', '暴雨冲击降低 1 点', '每晚修复 1 点已有损伤，无法挽救归零的店况'],
  },
]
export const plans = [
  { d: 3, price: 110, stars: 2, qty: 2 },
  { d: 20, price: 800, stars: 5, qty: 8 },
  { d: 48, price: 2480, stars: 10, qty: 20 },
]
export type Carnival = {
  start: number
  path: number
  guards: number
  saved: number
  stars: number
  levels: number[]
  spent: number
  talents: number[]
  offers: number[]
  rerolled: boolean
  trained: number
  firstCraft: boolean
  choice?: { id: number; option: number }
  parcel?: { due: number; id: number; good: boolean; value: number }
  resolved: number
  wins: number
  played: number
  points: number
  best: number[]
  floats?: number[]
  relay: number
  totalServed: number
  rush?: Rush.Round
  last?: Rush.Receipt
  history: Rush.Receipt[]
}
export const active = (s: State) => !!s.carnival && s.day >= s.carnival.start && s.rail?.daily === undefined
export const level = (s: State, id: number) => (active(s) ? s.carnival!.talents[id] : 0)
export const wing = (s: State, id: number) => (active(s) ? s.carnival!.levels[id] : 0)
export const path = (s: State) => (active(s) ? s.carnival!.path : 1)
export const canRescue = (s: State) => active(s) && s.carnival!.guards > 0
export const guardCost = 6
export const hardship = (s: State) => (path(s) === 3 ? roll(s.seed, s.day, 762, 3) : -1)
// Namespace the rolls so that viewing a page or reloading can never change a draw.
export function roll(seed: number, n: number, salt: number, limit: number) {
  let x = seed ^ Math.imul(n, 0x9e3779b9) ^ Math.imul(salt, 0x45d9f3b)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) % limit
}
export function shuffled(seed: number, n: number, tag: number, count: number) {
  const out = Array.from({ length: count }, (_, k) => k)
  for (let i = count - 1; i > 0; i--) {
    const j = roll(seed, n, tag + i, i + 1)
    const item = out[j]
    out[j] = out[i]
    out[i] = item
  }
  return out
}
export function begin(s: State, album?: Album, kind = 0): State {
  if (s.carnival || s.rail?.daily !== undefined) return s
  const imported = !!s.street || s.rev > 0 || s.day > 1
  const path = imported ? 1 : Number.isInteger(kind) && kind >= 0 && kind < starts.length ? kind : 0
  const state = guild(s, album)
  const f: Carnival = {
    start: s.day + Number(imported),
    path,
    guards: Number(path === 0),
    saved: 0,
    stars: 0,
    spent: 0,
    levels: [0, 0, 0],
    talents: [0, 0, 0, 0, 0],
    offers: [],
    rerolled: false,
    trained: 0,
    firstCraft: true,
    resolved: 0,
    wins: 0,
    played: 0,
    points: 0,
    best: [0, 0, 0, 0],
    relay: 0,
    totalServed: 0,
    history: [],
  }
  const next = { ...state, carnival: f }
  if (!imported) {
    if (path === 0) next.bag = state.bag.map((n, i) => n + Number(i < 2))
    if (path === 2) next.cash = 90
    if (path === 3) next.hp = 4
    draw(next)
  }
  return next
}
export function rescue(s: State) {
  if (s.hp > 0 || !canRescue(s)) return ''
  const f = s.carnival!
  f.guards--
  f.saved++
  s.hp = 2
  s.mode = 'open'
  return ' 守夜灯亮了，街坊紧急抢修，店况恢复到 2。'
}
export function credits(s: State) {
  const f = s.carnival!
  return Math.min(8, 1 + Math.floor((s.day - f.start) / 10)) - f.trained
}
function draw(s: State) {
  const f = s.carnival!
  if (credits(s) <= 0) {
    f.offers = []
    return
  }
  const pool = shuffled(s.seed, f.trained, 800 + Number(f.rerolled) * 10, 5).filter((k) => f.talents[k] < 3)
  if (f.rerolled) pool.sort((a, b) => Number(f.offers.includes(a)) - Number(f.offers.includes(b)))
  f.offers = pool.slice(0, 3)
}
export function build(s: State, k: number, reserve: number[], wage: number) {
  const f = s.carnival!,
    l = f.levels[k],
    p = plans[l]
  const spare = s.bag[2] + s.shelf[2] - reserve[2]
  const reason = !p
    ? '已满级'
    : s.day < p.d
      ? '第 ' + p.d + ' 天开放'
      : f.stars < p.stars
        ? '灯花不足'
        : spare < p.qty
          ? '零件余量不足'
          : s.cash < p.price
            ? '资金不足'
            : s.cash - wage < p.price
              ? '需留足工资'
              : ''
  return { p, l, spare, reason }
}
export function morning(s: State) {
  if (!active(s)) return
  const f = s.carnival!
  delete f.rush
  delete f.choice
  f.firstCraft = true
  if (!f.offers.length) draw(s)
  if (wing(s, 1) >= 2) for (let i = 0; i < 3; i++) s.stock[i]++
  if (wing(s, 1) >= 3) {
    const i = [0, 1, 2].sort((a, b) => s.bag[a] + s.shelf[a] - s.bag[b] - s.shelf[b])[0]
    s.bag[i]++
  }
  const p = f.parcel
  if (p && s.day >= p.due) {
    const total = p.good ? p.value : Math.floor(p.value / 4)
    s.cash += total
    if (p.good) f.stars += 2
    s.report +=
      ' ' +
      events[p.id][0] +
      (p.good ? ' · 如约回款，灯花 +2' : ' · 行情不佳，收回余款') +
      '，钱币 +' +
      total +
      '。'
    delete f.parcel
  }
}
export function after(s: State, a: Action, prev: State) {
  if (!active(s)) return ''
  const f = s.carnival!
  let text = ''
  if (a.type === 'craft') {
    if (level(s, 1) >= 1) {
      s.cash += 3
      text += ' · 返 3 币'
    }
    if (level(s, 1) >= 2 && f.firstCraft) {
      s.workshop!.used--
      s.workshop!.freeUsed = true
      text += ' · 免次数'
    }
    f.firstCraft = false
  }
  if (
    (a.type === 'deliver' && level(s, 1) >= 3) ||
    (a.type === 'deal' && s.sold > prev.sold && s.sold === 5 && level(s, 0) >= 3)
  ) {
    f.stars++
    text += ' · 灯花 +1'
  }
  if (a.type === 'cat' && level(s, 3) > 0 && s.hp < 6) {
    s.hp++
    text += ' · 店况 +1'
  }
  if (a.type === 'guildAid' && level(s, 3) >= 3 && f.guards < 1) {
    f.guards++
    text += ' · 获得守夜灯油'
  }
  if ((a.type === 'trip' || a.type === 'forage') && a.i === 0 && level(s, 4) >= 3) {
    s.energy++
    text += ' · 探索 +1'
  }
  return text
}
export function closeDay(s: State, now: number) {
  if (!active(s)) return ''
  const f = s.carnival!
  let text = f.rush ? ' ' + Rush.finish(s, now) : ''
  if (wing(s, 2) >= 3 && s.hp > 0 && s.hp < 6) {
    s.hp++
    text += ' 暖房休整，店况 +1。'
  }
  if (s.hp > 0 && (s.day - f.start + 1) % 10 === 0 && s.day - f.start < 70) text += ' 明天可研习新本领。'
  return text
}
// Visitors form a shuffled deck. Each block of five days has a single visit.
export const events = [
  ['失联的船队', '阿澜找到一艘能开的渡船。雾还没散，要搭一批货去对岸吗？', 18, 0, 0],
  ['断电的冰窖', '冰窖只剩最后一点凉气。阿宁想拆下电机，也有人排队等冰水。', 4, 1, 2],
  ['橘子的藏身处', '橘子在菜筐里捡到一只淋湿的幼猫。你听见微弱的呼噜声。', 6, 2, 0],
  ['半价货车', '严姐从旧货场抢运了一车物资，车厢里只剩几格空位。', 5, 3, 1],
  ['临时夜班', '小孟接到加急的包裹，想借用店门口的手推车跑一趟。', 1, 4, 2],
  ['神秘行商', '沈墨带来上锁的木匣，愿意把它捎去夜市寄卖，成交后分钱。', 8, 0, 2],
  ['屋顶的蜂箱', '阿禾的蜂箱裂了。她可以带你摘下蜂巢，或把蜜蜂迁往远郊。', 2, 1, 0],
  ['旧钟的报时声', '老周拧紧最后一枚发条，钟楼第一次敲响。今晚想让谁听见？', 0, 2, 2],
  ['断供的水站', '水车停在了半路。鲁叔找到了绕过塌桥的小路，还缺一点路费。', 3, 3, 1],
  ['夜校开课', '林老师招呼你给第一节夜课送些材料，孩子们想学做纸灯。', 13, 4, 0],
  ['北线急件', '岚姐愿意代运一箱物资，下一列车能否按点进站还很难说。', 10, 0, 1],
  ['雨中的面摊', '罗师傅支起了小摊，汤底快用完了，旁边的修车铺也在找帮手。', 16, 1, 1],
  ['一卷旧胶片', '阿树洗出街区停电前的照片，想在你门口办一晚小小的展览。', 15, 2, 1],
  ['散场的乐队', '阿弦收起琴盒。乐队留下的巡演物资，可以折价卖给小店。', 17, 3, 2],
  ['最后一炉面包', '苏酥在找能装下新面包的货架。要跟她合办一场义卖吗？', 9, 4, 0],
] as const
export function visitor(s: State) {
  if (!active(s)) return
  const block = Math.floor((s.day - 1) / 5)
  const day = block * 5 + 2 + roll(s.seed, block, 942, 3)
  if (day < s.carnival!.start) return
  const n = events.length
  const cycle = Math.floor(block / n)
  const order = shuffled(s.seed, cycle, 913, n)
  if (cycle && order[0] === shuffled(s.seed, cycle - 1, 913, n)[n - 1])
    [order[0], order[1]] = [order[1], order[0]]
  const id = order[block % n]
  const [name, line, who, kind, item] = events[id]
  return { day, id, name, line, who, kind, item }
}
export const visiting = (s: State) => !!s.carnival && !s.carnival.choice && visitor(s)?.day === s.day
type Offer = {
  label: string
  cost?: number
  take?: number
  qty?: number
  give?: number
  count?: number
  coins?: number
  stars?: number
  rep?: number
  heal?: number
  trip?: number
  odds?: number
}
export function choices(s: State, goods: string[], reserve: number[], wage: number) {
  const e = visitor(s)!
  const i = e.item,
    qty = 1 + Math.min(4, Math.floor(s.day / 20))
  const price = [12, 42, 100, 180, 300][qty - 1],
    t = (i + 1) % 3
  const offers: Offer[][] = [
    [
      { label: '帮忙装车', give: i, count: qty + 1, stars: 1 },
      { label: '合伙寄售', cost: price, odds: 50 + 5 * (e.id % 4) },
    ],
    [
      { label: '交换物资', take: i, qty, give: t, count: qty + 3, stars: 2 },
      { label: '帮忙收摊', coins: price, rep: 1 },
    ],
    [
      { label: '留一盏灯', take: i, qty, heal: 2, rep: 3, stars: 2 },
      { label: '跟去看看', trip: 1, give: t, count: 1 },
    ],
    [
      { label: '购买整箱', cost: price, give: i, count: 3 + 2 * qty, stars: 1 },
      { label: '借出零件', take: 2, qty, rep: 4, stars: 3 },
    ],
    [
      { label: '帮街坊跑腿', trip: 1, stars: 1 },
      { label: '资助活动', cost: price, stars: 4, rep: 4 },
    ],
  ]
  return offers[e.kind].map((o) => {
    const n = o.cost ?? 0,
      missing = o.take !== undefined && s.bag[o.take] + s.shelf[o.take] - reserve[o.take] < o.qty!
    const reason = missing
      ? '需留足过夜物资'
      : s.cash < n
        ? '资金不足'
        : n && s.cash - wage < n
          ? '需留足工资'
          : ''
    const desc = [
      n ? '支付 ' + n + ' 币' : '',
      o.take !== undefined ? goods[o.take] + ' −' + o.qty : '',
      o.give !== undefined ? goods[o.give] + ' +' + o.count : '',
      o.odds
        ? '两天后 ' + o.odds + '% 收回 ' + n * 2 + ' 币和 2 灯花，否则只收回 ' + Math.floor(n / 2) + ' 币'
        : '',
      o.coins ? '钱币 +' + o.coins : '',
      o.stars ? '灯花 +' + o.stars : '',
      o.heal ? '店况 +' + o.heal : '',
      o.rep ? '口碑 +' + o.rep : '',
      o.trip ? '今天探索 +1' : '',
    ]
      .filter(Boolean)
      .join('，')
    return { ...o, desc, reason }
  })
}
export function act(
  s: State,
  a: Action,
  actor: number,
  reserve: number[],
  wage: number,
  use: (i: number, n: number) => void,
  goods: string[],
  now: number,
  players: number,
) {
  if (!active(s) || a.at !== s.day) return
  const f = s.carnival!,
    i = a.i ?? -1,
    j = a.j ?? -1
  if (a.type === 'mix') return Rush.mix(s, a, actor, now)
  if (actor !== 0) return
  if (a.type === 'openFete') return Rush.open(s, i, now, players, a.j ?? 0, reserve, wage, use)
  if (a.type === 'cashFete' && f.rush) return Rush.finish(s, now)
  if (a.type === 'visitCart') {
    const e = visitor(s)
    if (!e || !visiting(s) || i !== e.id || j < 0 || j > 1) return
    const o = choices(s, goods, reserve, wage)[j]
    if (o.reason || (o.odds && f.parcel)) return
    if (o.take !== undefined) use(o.take, o.qty!)
    if (o.give !== undefined) s.bag[o.give] += o.count!
    s.cash += (o.coins ?? 0) - (o.cost ?? 0)
    s.energy += o.trip ?? 0
    s.rep += o.rep ?? 0
    s.hp = Math.min(6, s.hp + (o.heal ?? 0))
    f.stars += o.stars ?? 0
    if (o.odds)
      f.parcel = { id: i, due: s.day + 2, good: roll(s.seed, s.day, 992, 100) < o.odds, value: o.cost! * 2 }
    f.choice = { id: i, option: j }
    f.resolved++
    return e.name + ' · ' + o.label + '，' + o.desc
  }
  if (a.type === 'talent') {
    if (!f.offers.includes(i) || f.trained !== j || credits(s) <= 0 || f.talents[i] >= 3) return
    f.talents[i]++
    f.trained++
    f.rerolled = false
    draw(s)
    return schools[i].name + ' · ' + schools[i].perks[f.talents[i] - 1]
  }
  if (a.type === 'redraw') {
    if (
      f.rerolled ||
      i !== f.trained ||
      !f.offers.length ||
      f.stars < 1 ||
      f.talents.filter((n) => n < 3).length <= 3
    )
      return
    f.stars--
    f.rerolled = true
    draw(s)
    return '重新抽取本领 · 灯花 −1'
  }
  if (a.type === 'relight') {
    if (f.guards > 0 || f.stars < guardCost) return
    f.guards = 1
    f.stars -= guardCost
    return '守夜灯备好 · 店况归零时自动恢复到 2 点'
  }
  if (a.type === 'extend') {
    if (!wings[i] || f.levels[i] !== j) return
    const b = build(s, i, reserve, wage)
    if (!b.p || b.reason) return
    use(2, b.p.qty)
    s.cash -= b.p.price
    f.spent += b.p.price
    f.stars -= b.p.stars
    f.levels[i]++
    return wings[i].name + '升至 ' + (j + 1) + ' 级 · ' + wings[i].benefit[j]
  }
}
