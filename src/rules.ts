// Fictional rules shared by the offline game and the authoritative room.
import {
  atCounter,
  awning,
  extraWater,
  favor,
  hasLetter,
  remember,
  replies,
  reserved,
  visitMorning,
  type Street,
} from './street.ts'
export const goods = ['罐头', '净水', '零件']
export const icons = ['food', 'water', 'gear']
export const weather = ['晴朗', '阵雨', '酷暑', '大雾', '寒潮', '暴雨']
export const people = [
  '修表匠老周',
  '快递员小孟',
  '园丁阿禾',
  '木工鲁叔',
  '电工阿宁',
  '货车司机严姐',
  '街坊陈姨',
  '邮差小齐',
]
export const lines = [
  '钟修好了，街坊们又能准点来啦。',
  '天黑前还得跑最后一趟。',
  '天台的番茄，就差一场雨。',
  '隔壁的门窗都钉牢了。',
  '等灯亮了，来我家吃饭。',
  '桥通车了，我给你捎点东西。',
  '闻见没？巷口又有炊烟了。',
  '有人还在给这条街写信。',
]
export const places = ['旧车站', '屋顶菜园', '水塔', '修车厂']
export const facilities = [
  ['集雨桶', 'water', '每晚收集净水，雨天多 1 瓶'],
  ['小菜圃', 'food', '每晚收获罐头，每级 1 份'],
  ['拆解台', 'gear', '每晚回收零件，每级 1 枚'],
  ['霓虹招牌', 'sun', '每单多赚钱，招揽更多客人'],
  ['街区灯塔', 'lamp', '点亮整条街。每级抵御 1 点灾害损伤'],
]
export const crew = [
  ['小雨', '理货员', '仓库有货时自动上架，每晚 4 币'],
  ['老林', '向导', '每天多一次探索，每晚 6 币'],
  ['阿满', '会计', '议价成功率 +25%，每晚 3 币'],
]
export const talents = [
  ['老街熟客', '每单多赚 2 币'],
  ['顺路捎带', '探索多带 1 份主物资'],
  ['防潮改造', '每晚少用 1 个零件'],
  ['猫咪外交', '投喂额外获得 2 点口碑'],
  ['能工巧匠', '每次建造少花 5 币'],
  ['一呼百应', '每日多一名顾客'],
  ['节水习惯', '每晚少用 1 瓶水'],
  ['精打细算', '进货单价降低 1 币'],
  ['察言观色', '议价成功率 +15%'],
  ['结实背包', '每天多一次探索'],
  ['传家手艺', '每次修理多回 1 点店况'],
  ['邻里互助', '赠送商品时获得 2 个零件'],
]
// Opening each neighbourhood route changes an existing supply or sales rule.
export const projects = [
  {
    name: '重开公交线',
    at: 3,
    cost: [2, 2, 4, 28],
    pic: 'map',
    desc: '车站的末班车回来了。探索车站额外得到 8 币。',
  },
  {
    name: '接通老水塔',
    at: 7,
    cost: [4, 1, 8, 56],
    pic: 'water',
    desc: '水管伸到了街角，每次去水塔多带 2 瓶水。',
  },
  {
    name: '屋顶温室',
    at: 15,
    cost: [3, 8, 12, 90],
    pic: 'food',
    desc: '屋顶种起了番茄，每次去菜园多收 2 份食物。',
  },
  {
    name: '翻新汽修厂',
    at: 30,
    cost: [12, 9, 10, 104],
    pic: 'gear',
    desc: '老师傅回来带徒弟了。修车厂每次多回收 2 个零件。',
  },
  {
    name: '夜间市集',
    at: 55,
    cost: [16, 16, 15, 200],
    pic: 'shop',
    desc: '整条街都摆起了摊，所有商品的单价上涨 3 币。',
  },
  {
    name: '街坊避雨站',
    at: 80,
    cost: [24, 24, 25, 280],
    pic: 'lamp',
    desc: '大家有地方避雨了。每场暴雨额外减免 3 点店况损伤。',
  },
]
export type State = {
  version: 1
  street?: Street
  rev: number
  seed: number
  day: number
  step: number
  total: number
  cash: number
  bag: number[]
  shelf: number[]
  hp: number
  rep: number
  energy: number
  visited: number[]
  stock: number[]
  levels: number[]
  slots: number[]
  hired: boolean[]
  perks: number[]
  eventDone: boolean
  cat: boolean
  mode: 'open' | 'perk' | 'lost' | 'won'
  endless: boolean
  district: number
  sales: number
  income: number
  sold: number
  log: string[]
  report: string
  record: number
}
export type Action = { type: string; i?: number; j?: number }
export function rand(s: State, salt: number, limit: number) {
  let v = (s.seed ^ Math.imul(s.day, 0x9e3779b9) ^ Math.imul(salt, 0x45d9f3b)) >>> 0
  v = Math.imul(v ^ (v >>> 16), 0x7feb352d)
  v = Math.imul(v ^ (v >>> 15), 0x846ca68b)
  return ((v ^ (v >>> 16)) >>> 0) % limit
}
export const perk = (s: State, n: number) => Number(s.perks.includes(n))
export const sky = (s: State) => (s.day === 1 ? 0 : s.day % 7 === 0 ? 5 : rand(s, 4, 5))
export const energy = (s: State) => 2 + Number(s.hired[1]) + perk(s, 9)
export const capacity = (s: State) => 3 + s.levels[3]
export const count = (s: State, i: number) => s.bag[i] + s.shelf[i]
export const fees = (s: State) => s.hired.reduce((a, h, i) => a + (h ? [4, 6, 3][i] : 0), 0)
export const need = (s: State) => {
  const w = sky(s),
    tier = Math.min(3, Math.floor(s.day / 14))
  return [
    1 + Number(w === 4) + tier,
    Math.max(0, 1 + Number(w === 2) + tier - perk(s, 6)),
    Math.max(0, (w === 5 ? 3 : w === 4 || w === 1 ? 1 : 0) + tier - perk(s, 2)),
  ]
}
export const threat = (s: State) =>
  Math.max(
    0,
    (sky(s) === 5 ? 2 + Math.floor(Math.min(s.day, 100) / 28) : 0) -
      s.levels[4] -
      3 * Number(s.district >= 6) -
      awning(s),
  )
export const shortage = (s: State) => need(s).reduce((a, n, i) => a + Math.max(0, n - count(s, i)), 0)
export const damage = (s: State) => shortage(s) + threat(s) + Number(s.cash < fees(s))
export const buyPrice = (s: State, i: number) =>
  [6, 5, 7][i] + rand(s, i + 91, 3) + Number(need(s)[i] > 1) - perk(s, 7)
export const buildCost = (s: State, i: number) => {
  const level = s.levels[i],
    beacon = i === 4
  return {
    cash: (beacon ? 35 : 18) + level * (beacon ? 30 : 22) - 5 * perk(s, 4),
    parts: (beacon ? 5 : 3) + level * 3,
    rep: beacon ? [6, 20, 45][level] : level * 5,
    max: beacon ? 3 : 2,
  }
}
export const offer = (s: State) => {
  const t = s.step * 13 + 200,
    candidate = rand(s, t, people.length)
  const who = atCounter(s)
    ? 0
    : candidate === 0 && reserved(s)
      ? 1 + rand(s, t + 5, people.length - 1)
      : candidate
  const item = s.day === 1 && s.step < 2 ? s.step : rand(s, t + 1, 3)
  const qty = s.day > 2 && rand(s, t + 2, 100) < Math.min(65, 20 + s.day * 2) ? 2 : 1
  const price =
    (buyPrice(s, item) +
      perk(s, 7) +
      2 +
      s.levels[3] +
      2 * perk(s, 0) +
      Number(s.rep >= 15) +
      3 * Number(s.district >= 5)) *
    qty
  const odds = Math.min(
    95,
    40 + rand(s, t + 3, 5) * 10 + 25 * Number(s.hired[2]) + 15 * perk(s, 8) + favor(s, who),
  )
  return { who, item, qty, price, odds, accept: rand(s, t + 4, 100) < odds, extra: 5 * qty }
}
export const trip = (s: State, i: number) => {
  const item = [rand(s, 90, 3), 0, 1, 2][i]
  const amount =
    (i === 0 ? 2 : 3) +
    rand(s, 51 + i, 2) +
    perk(s, 1) +
    Number(i === 1 && sky(s) === 1) +
    (i === 2 ? extraWater(s) : 0) +
    2 * Number(i > 0 && s.district >= [0, 3, 2, 4][i])
  const risk = 20 + rand(s, i + 63, 4) * 10 + Number(sky(s) === 3) * 20
  return {
    item,
    amount,
    risk,
    cash: i === 0 ? (s.district ? 13 : 5) : 0,
    bad: rand(s, i + 72, 100) < risk,
    bonus: i === 0 ? 10 : 2,
  }
}
export const events = [
  ['窗外的敲门声', '楼上的婆婆拿一盒旧螺丝来换一瓶净水。', '净水 −1，零件 +3，口碑 +1', 1, 1, 2, 3, 1],
  ['晚班车', '司机想带两罐食物给路上的同伴。', '罐头 −2，钱币 +20，口碑 +1', 0, 2, 3, 20, 1],
  ['熄灭的路灯', '街坊要修路灯，还差两枚零件。', '零件 −2，店况 +2，口碑 +3', 2, 2, 4, 2, 3],
  ['失物招领', '送信人想借你的零钱买一条新车胎。', '钱币 −6，罐头 +2，口碑 +2', 3, 6, 0, 2, 2],
  ['临时水站', '街口排起长队，邻居来借水桶。', '零件 −1，净水 +3，口碑 +1', 2, 1, 1, 3, 1],
  ['一张全家福', '小齐想借一罐食物，换取寄回照片的邮资。', '罐头 −1，口碑 +4', 0, 1, 3, 0, 4],
  ['倔强的花匠', '阿禾想救下屋顶那一排小苗。', '净水 −2，罐头 +4，口碑 +2', 1, 2, 0, 4, 2],
  ['修屋顶', '鲁叔愿意替你修好漏水的屋顶。', '钱币 −8，店况 +3', 3, 8, 4, 3, 0],
] as const
export const story = (s: State) => events[s.day === 1 ? 0 : rand(s, 131, events.length)]
export const options = (s: State) =>
  talents
    .map((_, i) => i)
    .filter((i) => !s.perks.includes(i))
    .sort((a, b) => rand(s, a + 101, 1000) - rand(s, b + 101, 1000))
    .slice(0, 3)
export function fresh(seed: number): State {
  return {
    version: 1,
    seed,
    rev: 0,
    day: 1,
    step: 0,
    total: 4,
    cash: 18,
    bag: [2, 2, 2],
    shelf: [1, 1, 0],
    hp: 6,
    rep: 0,
    energy: 2,
    visited: [],
    stock: [3, 3, 3],
    levels: [0, 0, 0, 0, 0],
    slots: [0, 1, 2, 3, 4],
    hired: [false, false, false],
    perks: [],
    eventDone: false,
    cat: false,
    mode: 'open',
    endless: false,
    district: 0,
    sales: 0,
    income: 0,
    sold: 0,
    log: ['停电后的第一天。街口，只剩这家店还亮着灯。'],
    report: '',
    record: 0,
  }
}
function use(s: State, i: number, n: number) {
  const from = Math.min(n, s.bag[i])
  s.bag[i] -= from
  s.shelf[i] -= n - from
}
function fill(s: State) {
  for (let i = 0; i < 3; i++) {
    const n = Math.min(s.bag[i], capacity(s) - s.shelf[i])
    s.bag[i] -= n
    s.shelf[i] += n
  }
}
function morning(s: State) {
  s.day++
  visitMorning(s)
  s.income = s.sold = s.step = 0
  s.eventDone = s.cat = false
  s.visited = []
  s.energy = energy(s)
  s.stock = [3, 3, 3]
  s.total = 4 + s.levels[3] + perk(s, 5) + Number(s.day >= 5) + Number(s.day >= 12)
  s.mode = s.day % 3 === 0 && options(s).length ? 'perk' : 'open'
  if (s.hired[0]) fill(s)
}
function night(s: State) {
  const loss = damage(s),
    broke = s.cash < fees(s),
    w = sky(s)
  const products = [s.levels[1], s.levels[0] + Number(s.levels[0] > 0 && (w === 1 || w === 5)), s.levels[2]]
  need(s).forEach((n, i) => {
    use(s, i, Math.min(n, count(s, i)))
    s.bag[i] += products[i]
  })
  s.hp = Math.max(0, s.hp - loss)
  s.cash = Math.max(0, s.cash - fees(s))
  if (broke) s.hired.fill(false)
  s.report = `第 ${s.day} 天 · 成交 ${s.sold} 单，收入 ${s.income} 币。${loss ? '店况 −' + loss + '。' : '平安过夜。'}${broke ? '欠薪，伙计离开了。' : ''}${products.some(Boolean) ? '设施产出 ' + products.join(' / ') + '（食・水・件）。' : ''}`
  if (!s.hp) {
    s.mode = 'lost'
    return
  }
  s.record = s.day
  if (!s.endless && s.day === 100) {
    s.mode = 'won'
    return
  }
  morning(s)
}
// A failed command leaves the entire input untouched, including the action revision.
export function apply(prev: State, a: Action): State | null {
  const s = structuredClone(prev),
    i = a.i ?? -1,
    j = a.j ?? -1
  if (!Number.isInteger(i) || !Number.isInteger(j)) return null
  const good = i >= 0 && i < 3,
    building = i >= 0 && i < 5
  let msg = ''
  if (s.mode === 'perk') {
    if (a.type !== 'perk' || !options(s).includes(i)) return null
    s.perks.push(i)
    s.mode = 'open'
    if (i === 9) s.energy++
    if (i === 5) s.total++
    msg = '学会了「' + talents[i][0] + '」'
  } else if (s.mode === 'won' && a.type === 'endless') {
    s.endless = true
    morning(s)
    msg = '灯火不熄，继续无尽经营。'
  } else if (s.mode !== 'open') return null
  else
    switch (a.type) {
      case 'stock':
        if (!good || !s.bag[i] || s.shelf[i] >= capacity(s)) return null
        s.bag[i]--
        s.shelf[i]++
        msg = goods[i] + '已上架'
        break
      case 'take':
        if (!good || !s.shelf[i]) return null
        s.bag[i]++
        s.shelf[i]--
        msg = goods[i] + '已入库'
        break
      case 'buy': {
        const price = buyPrice(s, i)
        if (!good || !s.stock[i] || s.cash < price) return null
        s.cash -= price
        s.stock[i]--
        s.bag[i]++
        msg = `进货 · ${goods[i]} +1，钱币 −${price}`
        break
      }
      case 'deal': {
        const o = offer(s),
          { item, qty } = o
        if (s.step >= s.total || i < 0 || i > 3 || j !== s.step) return null
        if (i !== 3 && s.shelf[item] < qty) return null
        if (i === 3) msg = '谢绝了这笔生意，保留物资。'
        else if (i === 1 && !o.accept) {
          s.rep = Math.max(0, s.rep - 1)
          msg = '客人觉得太贵，空手离开。' + (prev.rep ? '口碑 −1' : '')
        } else {
          s.shelf[item] -= qty
          if (i === 2) {
            s.rep += 3
            s.bag[2] += 2 * perk(s, 11)
            msg = '赠给街坊，口碑 +3' + (perk(s, 11) ? '，零件 +2' : '')
          } else {
            const pay = o.price + (i === 1 ? o.extra : 0)
            s.cash += pay
            s.income += pay
            s.sales++
            s.sold++
            if (!i) s.rep++
            msg = `售出 ${goods[item]} × ${qty}，钱币 +${pay}${!i ? '，口碑 +1' : ''}`
          }
        }
        const kind =
          i === 0 ? 'sale' : i === 1 ? (o.accept ? 'bargain' : 'tooDear') : i === 2 ? 'gift' : 'pass'
        const delta = { sale: 1, bargain: 0, tooDear: -1, gift: 2, pass: 0 }[kind]
        remember(s, o.who, kind, item, qty, delta)
        s.step++
        if (s.hired[0]) fill(s)
        break
      }
      case 'trip': {
        if (i < 0 || i > 3 || s.visited.includes(i) || !s.energy || ![0, 1].includes(j)) return null
        const t = trip(s, i)
        s.energy--
        s.visited.push(i)
        const extra = j && !t.bad ? t.bonus : 0,
          loss = j && t.bad
        const n = t.amount + (i ? extra : 0)
        s.bag[t.item] += n
        if (!i) s.cash += t.cash + extra
        if (loss) s.hp--
        msg =
          places[i] +
          ' · ' +
          goods[t.item] +
          ' +' +
          n +
          (!i ? '，钱币 +' + (t.cash + extra) : '') +
          (loss ? '，风雨损坏店面，店况 −1' : '')
        if (!s.hp) s.mode = 'lost'
        break
      }
      case 'reply': {
        const r = replies[i]
        if (!s.street || !hasLetter(s) || !r || j !== s.day || count(s, 1) < r.cost) return null
        use(s, 1, r.cost)
        if (i === 0) s.bag[2] += 3
        s.rep += r.rep
        s.street.clock = { day: s.day, choice: i }
        remember(s, 0, 'water', 1, r.cost, r.trust)
        s.eventDone = true
        msg = '老周借水 · ' + r.label + '。第 ' + (s.day + 2) + ' 天回访。'
        break
      }
      case 'event': {
        if (s.eventDone || hasLetter(s)) return null
        const [, , result, from, cost, to, gain, rep] = story(s)
        if (from === 3 ? s.cash < cost : count(s, from) < cost) return null
        if (from === 3) s.cash -= cost
        else use(s, from, cost)
        if (to === 3) s.cash += gain
        else if (to === 4) s.hp = Math.min(6, s.hp + gain)
        else s.bag[to] += gain
        s.rep += rep
        s.eventDone = true
        msg = result
        break
      }
      case 'district': {
        const project = projects[s.district]
        if (
          !project ||
          s.day < project.at ||
          project.cost.some((n, i) => (i === 3 ? s.cash < n : count(s, i) < n))
        )
          return null
        project.cost.forEach((n, i) => {
          if (i === 3) s.cash -= n
          else use(s, i, n)
        })
        s.district++
        msg = project.name + ' · ' + project.desc
        break
      }
      case 'cat':
        if (s.cat || !count(s, 0)) return null
        use(s, 0, 1)
        s.cat = true
        s.rep += 2 + perk(s, 3)
        msg = '橘子蹭了蹭你，口碑 +' + (2 + perk(s, 3))
        break
      case 'fix':
        if (s.hp >= 6 || count(s, 2) < 2) return null
        use(s, 2, 2)
        s.hp = Math.min(6, s.hp + 2 + perk(s, 10))
        msg = '修好了店面，店况 ' + s.hp + '/6'
        break
      case 'build': {
        if (!building) return null
        const b = buildCost(s, i)
        if (s.levels[i] >= b.max || s.cash < b.cash || count(s, 2) < b.parts || s.rep < b.rep) return null
        s.cash -= b.cash
        use(s, 2, b.parts)
        s.levels[i]++
        msg = facilities[i][0] + ' · 已升至 ' + s.levels[i] + ' 级'
        break
      }
      case 'place': {
        if (!building || !s.levels[i] || j < 0 || j >= 8) return null
        const old = s.slots.indexOf(j)
        if (old !== -1) s.slots[old] = s.slots[i]
        s.slots[i] = j
        msg = '重新布置了' + facilities[i][0]
        break
      }
      case 'hire':
        if (!good || s.hired[i] || s.cash < 12 || s.rep < 5) return null
        s.cash -= 12
        s.hired[i] = true
        if (!i) fill(s)
        if (i === 1) s.energy = Math.max(s.energy, energy(s) - s.visited.length)
        msg = crew[i][0] + '加入了小卖部'
        break
      case 'fire':
        if (!good || !s.hired[i]) return null
        s.hired[i] = false
        if (i === 1) s.energy = Math.max(0, energy(s) - s.visited.length)
        msg = '与' + crew[i][0] + '道别了'
        break
      case 'night':
        night(s)
        msg = s.report
        break
      default:
        return null
    }
  s.log.unshift(msg)
  s.log.length = Math.min(30, s.log.length)
  s.rev++
  return s
}
