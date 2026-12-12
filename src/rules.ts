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
import * as chapter from './episodes.ts'
import * as L from './lanes.ts'
import * as X from './express.ts'
import * as W from './workshop.ts'
import * as V from './voyage.ts'
import * as G from './guild.ts'
import * as F from './carnival.ts'
import * as Y from './year.ts'
import * as S from './seasons.ts'
import { drawIndex, extraLetters } from './letters.ts'
export const goods = [
  '罐头',
  '净水',
  '零件',
  '面包',
  '电池',
  '肥皂',
  '咖啡',
  '毛线',
  '蜡烛',
  '蜂蜜',
  '雨伞',
  '收音机',
  '茶叶',
  '胶卷',
  '八音盒',
]
export const unlocks = [1, 4, 10, 21, 42]
export const shelfTab = (i: number) => (i < 3 ? 0 : i < 9 ? 1 : 2)
export const unlockDay = (i: number) => unlocks[Math.floor(i / 3)]
export const icons = ['food', 'water', 'gear', ...goods.slice(3).map((_, i) => 'stock' + i)]
export const weather = ['晴朗', '阵雨', '酷暑', '大雾', '寒潮', '暴雨', '沙尘', '飘雪']
export const people = [
  '修表匠老周',
  '快递员小孟',
  '园丁阿禾',
  '木工鲁叔',
  '电工阿宁',
  '货车司机严姐',
  '街坊陈姨',
  '邮差小齐',
  '行商沈墨',
  '面包师苏酥',
  '乘务员岚姐',
  '播音员圆圆',
  '渔民老洪',
  '林老师',
  '裁缝秦姨',
  '摄影师阿树',
  '面馆罗师傅',
  '乐手阿弦',
  '摆渡人阿澜',
  '灯匠许伯',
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
  '有些东西，得走到桥那头才知道值多少。',
  '第一炉面包刚出炉，你猜是谁先闻到的？',
  '我还记得每一站的名字。要听吗？',
  '今晚九点，记得把收音机拧到最左边。',
  '别只看鱼篓，我还带回来一兜河风。',
  '今天让孩子们画家，十张里有七张画了你的店。',
  '别把旧布扔了，给猫做个垫子多好。',
  '站在灯下别动。好，这张洗出来送你。',
  '明天有空来吃面，我给你多卧个蛋。',
  '找张小板凳，我给橘子唱支歌。',
  '河对岸的枇杷熟了，下回给你兜两颗。',
  '我那盏灯骨架结实，最不怕风吹。',
]
export const places = ['旧车站', '屋顶菜园', '水塔', '修车厂', ...V.places.map((p) => p.name)]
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
  ['开门红', '每天首笔付费订单多收 4 币'],
  ['百货行家', '每件日用、珍品多卖 3 币'],
  ['批发熟客', '每天每种商品首次进货便宜 2 币'],
  ['熟客捧场', '好感至少 2 的顾客每件多付 2 币'],
  ['高层货架', '每类商品多上架 2 件'],
  ['雪中送炭', '店况不高于 3 时每单多收 5 币'],
  ['稳固地基', '每场暴雨的冲击减少 1 点'],
  ['保温饭盒', '寒潮或飘雪时少用 1 份罐头'],
  ['旧料翻新', '每次修理少用 1 枚零件'],
  ['屋檐集水', '阵雨或暴雨夜额外收集 2 瓶净水'],
  ['晴日工场', '晴天或酷暑夜额外获得 1 枚零件'],
  ['立体种植', '建成菜圃后每晚多收 1 份罐头'],
  ['熟门熟路', '深入探索风险降低 10 个百分点'],
  ['车站摊位', '每次探索旧车站多赚 6 币'],
  ['橘子寻宝', '每天喂猫额外带回 1 份随机过夜物资'],
  ['轮班安排', '每晚总工资减免 2 币，最低为 0'],
  ['和气生财', '抬价成功也能增加 1 点口碑'],
  ['顺风车', '去当日指定地点多带回 1 件热销商品'],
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
  lanes?: L.Lanes
  rail?: X.Railway
  workshop?: W.Workshop
  voyage?: V.Voyage
  guild?: G.Guild
  carnival?: F.Carnival
  year?: Y.Year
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
export type Action = { type: string; i?: number; j?: number; at?: number; x?: number; y?: number }
export function rand(s: State, salt: number, limit: number) {
  let v = (s.seed ^ Math.imul(s.day, 0x9e3779b9) ^ Math.imul(salt, 0x45d9f3b)) >>> 0
  v = Math.imul(v ^ (v >>> 16), 0x7feb352d)
  v = Math.imul(v ^ (v >>> 15), 0x846ca68b)
  return ((v ^ (v >>> 16)) >>> 0) % limit
}
export const perk = (s: State, n: number) => Number(s.perks.includes(n))
export function sky(s: State) {
  if (s.day === 1) return 0
  if (s.day % 7 === 0) return 5
  if (X.active(s) && (s.day === s.rail!.start || X.deadline(s))) return 7
  if (chapter.legacyDay(s) || s.day <= 7) return rand(s, 4, 5)
  if (S.active(s)) return S.weather(s, rand(s, 4, 8))
  const w = rand(s, 4, 7)
  return w >= 5 ? w + 1 : w
}
export function tomorrow(s: State) {
  const copy = { ...s, day: s.day + 1, rail: s.rail && { ...s.rail, votes: [...s.rail.votes] } }
  X.openDay(copy)
  return sky(copy)
}
export const forecast = [
  '晴天适合出门。',
  '屋顶菜园多收 1 份，今晚多用 1 枚零件。',
  '今晚多用 1 瓶净水。',
  '深入探索风险增加 20 个百分点。',
  '今晚多用 1 份罐头和 1 枚零件。',
  '今晚多用 3 枚零件，注意暴雨冲击。',
  '今晚多用 1 瓶净水，深入探索风险增加 10 个百分点。',
  '今晚多用 1 份罐头，咖啡和毛线每件多卖 4 币。',
]
export const repairCost = (s: State) => 2 - perk(s, 20)
export const unlocked = (s: State) =>
  chapter.legacyDay(s) ? 3 : unlocks.filter((n) => s.day >= n).length * 3
export const quota = (i: number) => (i < 3 ? 3 : 2)
export function featured(s: State) {
  const n = s.bag.length - 3
  if (n <= 0) return undefined
  // Rotate the featured supply every day, including the first day of each new tier.
  const batch = n / 3
  const first = unlocks[batch]
  const item = 3 + (s.day === first ? n - 3 + rand(s, 703, 3) : (s.day - first + (s.seed >>> 0)) % n)
  const place = [1, 3, 2, 0, 1, 3, 1, 2, 3, 1, 0, 0][item - 3]
  return { item, place, qty: 1 + perk(s, 29) }
}
export const energy = (s: State) =>
  2 + Number(s.hired[1]) + perk(s, 9) + Number(chapter.routeBonus(s, 'bus'))
export const capacity = (s: State) => 3 + s.levels[3] + 2 * perk(s, 16) + Number(F.wing(s, 1) > 0)
export const count = (s: State, i: number) => s.bag[i] + s.shelf[i]
export const fees = (s: State) =>
  Math.max(
    0,
    s.hired.reduce((a, h, i) => a + (h ? [4, 6, 3][i] : 0), 0) -
      2 * perk(s, 27) -
      2 * Number(F.level(s, 3) >= 2),
  )
export const need = (s: State) => {
  const w = sky(s),
    tier = Math.min(3, Math.floor(s.day / 14)),
    heat = X.heating(s)
  const hard = F.hardship(s)
  if (hard >= 0) heat[hard]++
  return [
    1 + Number(w === 4 || w === 7) * (1 - perk(s, 19)) + tier + heat[0],
    Math.max(0, 1 + Number(w === 2 || w === 6) + tier - perk(s, 6) + 2 * Number(L.affected(s, 2))) +
      heat[1],
    Math.max(0, (w === 5 ? 3 : w === 4 || w === 1 ? 1 : 0) + tier - perk(s, 2)) + heat[2],
  ]
}
export const threat = (s: State) =>
  Math.max(
    0,
    (sky(s) === 5 ? 2 + Math.floor(Math.min(s.day, 100) / 28) : 0) -
      s.levels[4] -
      3 * Number(s.district >= 6) -
      awning(s) -
      chapter.stormGuard(s) -
      perk(s, 18) -
      Number(S.built(s, 3)) -
      Number(F.wing(s, 2) >= 2),
  )
export const shortage = (s: State) => need(s).reduce((a, n, i) => a + Math.max(0, n - count(s, i)), 0)
export const damage = (s: State) => shortage(s) + threat(s) + Number(s.cash < fees(s)) + X.lateDamage(s)
const basePrices = [6, 5, 7, 6, 8, 5, 9, 7, 5, 11, 12, 17, 14, 15, 23]
const wholesale = (s: State, i: number) =>
  basePrices[i] + rand(s, i + 91, 3) + Number(i < 3 && need(s)[i] > 1)
export const buyPrice = (s: State, i: number, offset = 0) =>
  Math.max(
    1,
    wholesale(s, i) +
      G.shift(s, i).buy +
      2 * Number(F.path(s) === 2) -
      Number(F.level(s, 0) >= 2 && !offset && !L.has(s.rail!.bought, i)) -
      W.discount(s, i) +
      4 * Number(i < 3 && L.affected(s, 1)) -
      perk(s, 7) -
      2 * perk(s, 14) * Number(s.rail ? !offset && !L.has(s.rail.bought, i) : s.stock[i] === quota(i)),
  )

// Prepare exactly the current order. Later units respect changes in the wholesale discount.
export function orderPlan(s: State) {
  if (!s.rail || s.step >= s.total || s.mode !== 'open') return
  const { item, qty } = offer(s)
  const move = qty - s.shelf[item]
  const buy = Math.max(0, move - s.bag[item])
  if (move <= 0 || s.stock[item] < buy || qty > capacity(s)) return
  let cost = 0
  for (let k = 0; k < buy; k++) cost += buyPrice(s, item, k)
  return { item, move, buy, cost }
}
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
function visitor(s: State, t: number) {
  if (atCounter(s)) return chapter.guest(s)?.who ?? 0
  if (chapter.legacyDay(s)) {
    const candidate = rand(s, t, 8)
    return candidate === 0 && reserved(s) ? 1 + rand(s, t + 5, 7) : candidate
  }
  const away = chapter.reservedGuests(s)
  if (reserved(s)) away.add(0)
  const list = people
    .map((_, i) => i)
    .filter((i) => !away.has(i))
    .sort((a, b) => rand(s, 511 + a, 999999) - rand(s, 511 + b, 999999))
  return list[s.step % list.length]
}
export const offer = (s: State) => {
  const t = s.step * 13 + 200
  const who = visitor(s, t)
  const special = featured(s)
  const item =
    special && s.step === 1
      ? special.item
      : special && s.step >= 3 && s.step % 3 === 0
        ? 3 + rand(s, t + 1, s.bag.length - 3)
        : s.day === 1 && s.step < 2
          ? s.step
          : rand(s, t + 1, 3)
  const qty = s.day > 2 && rand(s, t + 2, 100) < Math.min(65, 20 + s.day * 2) ? 2 : 1
  const price =
    (wholesale(s, item) +
      G.shift(s, item).sell +
      W.premium(s, item) +
      Number(special?.item === item) * 3 +
      Number(sky(s) === 7 && (item === 6 || item === 7)) * 4 +
      Number(item >= 3) * 3 * perk(s, 13) +
      Number(favor(s, who) >= 6) * 2 * perk(s, 15) +
      2 +
      s.levels[3] +
      2 * perk(s, 0) +
      Number(s.rep >= 15) +
      3 * Number(s.district >= 5)) *
      qty +
    Number(!s.sold) * (4 * perk(s, 12) + 6 * Number(F.level(s, 0) >= 1)) +
    3 * Number(F.wing(s, 0) >= 3 && s.sold < 3) +
    Number(s.hp <= 3) * 5 * perk(s, 17)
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
    S.boost(s, i) +
    Number(F.level(s, 4) > 0) +
    Number(s.voyage?.signal === 0 && !s.visited.some((k) => k < 4)) +
    rand(s, 51 + i, 2) +
    perk(s, 1) +
    Number(i === 1 && sky(s) === 1) +
    (i === 2 ? extraWater(s) : 0) +
    Number(i === 3 && chapter.isDone(s, 'coat')) +
    2 * Number(i > 0 && s.district >= [0, 3, 2, 4][i])
  const risk = Math.max(
    0,
    20 +
      rand(s, i + 63, 4) * 10 +
      Number(sky(s) === 3) * 20 +
      Number(sky(s) === 6) * 10 -
      10 * Number(chapter.isDone(s, 'merchant')) -
      10 * perk(s, 24) -
      15 * Number(F.level(s, 4) >= 2),
  )
  const special = featured(s)
  return {
    item,
    amount: Y.crowded(s, item) ? 1 : amount,
    risk,
    bonusGoods: special?.place === i ? special : undefined,
    cash: i === 0 ? (s.district ? 13 : 5) + 6 * perk(s, 25) + 3 * Number(chapter.isDone(s, 'mail')) : 0,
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
export const allLetters = [...events, ...extraLetters]
export const story = (s: State) =>
  chapter.legacyDay(s)
    ? events[s.day === 1 ? 0 : rand(s, 131, events.length)]
    : allLetters[drawIndex(s, allLetters.length)]
export const storyPerkLimit = 15
export function nextPerkDay(s: State) {
  if (s.street?.book && s.perks.length >= storyPerkLimit) return undefined
  const gap = s.street?.book && s.day >= 18 ? 9 : 3
  return gap * (1 + Math.floor(s.day / gap))
}
export const options = (s: State) =>
  talents
    .slice(0, chapter.legacyDay(s) || s.day < 6 ? 12 : 30)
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
  for (let i = 0; i < s.bag.length; i++) {
    const n = Math.min(s.bag[i], capacity(s) - s.shelf[i])
    s.bag[i] -= n
    s.shelf[i] += n
  }
}
function morning(s: State) {
  const perkDay = nextPerkDay(s)
  if (s.lanes) s.lanes.used = 0
  const book = s.street?.book
  if (
    book &&
    !chapter.legacyDay(s) &&
    !hasLetter(s) &&
    !chapter.invitation(s) &&
    s.street?.clock?.day !== s.day &&
    !Object.values(book.records).some((r) => r.day === s.day)
  )
    book.draws++
  s.day++
  X.openDay(s)
  visitMorning(s)
  const gifts = chapter.morningGifts(s)
  if (gifts.length) s.report += ' ' + gifts.join('。') + '。'
  s.income = s.sold = s.step = 0
  s.eventDone = s.cat = false
  s.visited = []
  s.energy = energy(s)
  const stockSize = unlocked(s)
  if (s.bag.length < stockSize) {
    s.report += ' 新到货 · ' + goods.slice(s.bag.length, stockSize).join('、') + '。'
    while (s.bag.length < stockSize) {
      s.bag.push(0)
      s.shelf.push(0)
    }
  }
  s.stock = s.bag.map((_, i) => quota(i))
  W.morning(s)
  V.morning(s, goods)
  G.morning(s)
  F.morning(s)
  Y.morning(s)
  s.total =
    4 +
    s.levels[3] +
    perk(s, 5) +
    Number(s.day >= 5) +
    Number(s.day >= 12) +
    chapter.extraCustomer(s) +
    Number(F.wing(s, 0) >= 1)
  s.mode = s.day === perkDay && options(s).length ? 'perk' : 'open'
  if (s.hired[0]) fill(s)
}
function night(s: State, now: number) {
  const loss = damage(s),
    broke = s.cash < fees(s),
    w = sky(s)
  const products = [
    s.levels[1] + Number(s.levels[1] > 0) * perk(s, 23),
    s.levels[0] + Number(w === 1 || w === 5) * (Number(s.levels[0] > 0) + 2 * perk(s, 21)),
    s.levels[2] + Number(w === 0 || w === 2) * perk(s, 22),
  ]
  for (let k = 0; k < 3; k++) products[k] += Number(F.level(s, 2) > k)
  products[1] += Number(F.wing(s, 2) >= 1)
  if (L.affected(s, 0)) products.fill(0)
  need(s).forEach((n, i) => {
    use(s, i, Math.min(n, count(s, i)))
    s.bag[i] += products[i]
  })
  s.hp = Math.max(0, s.hp - loss)
  s.cash = Math.max(0, s.cash - fees(s))
  if (broke) s.hired.fill(false)
  s.report = `第 ${s.day} 天 · 成交 ${s.sold} 单，收入 ${s.income} 币。${loss ? '店况 −' + loss + '。' : '平安过夜。'}${broke ? '欠薪，伙计离开了。' : ''}${products.some(Boolean) ? '夜间产出 ' + products.join(' / ') + '（食・水・件）。' : ''}`
  s.report += X.closeDay(s) + W.closeDay(s) + V.closeDay(s) + F.closeDay(s, now) + F.rescue(s)
  if (!s.hp) {
    s.mode = 'lost'
    return
  }
  s.report += G.closeDay(s, goods)
  s.report += Y.closeDay(s)
  s.record = s.day
  if (!s.endless && s.day === 100) {
    s.mode = s.rail?.daily && !X.met(s) ? 'lost' : 'won'
    return
  }
  morning(s)
}
// A failed command leaves the entire input untouched, including the action revision.
export function apply(prev: State, a: Action, actor = 0, now = Date.now(), players = 1): State | null {
  if (!Number.isInteger(actor) || actor < 0 || actor > 3) return null
  const s = structuredClone(prev),
    i = a.i ?? -1,
    j = a.j ?? -1
  if (!Number.isInteger(i) || !Number.isInteger(j)) return null
  const good = i >= 0 && i < s.bag.length && i < goods.length,
    building = i >= 0 && i < 5
  let msg = ''
  if (s.mode === 'perk') {
    if (a.type !== 'perk' || !options(s).includes(i)) return null
    s.perks.push(i)
    s.mode = 'open'
    if (i === 9) s.energy++
    if (i === 5) s.total++
    msg = '学会了「' + talents[i][0] + '」'
  } else if (s.mode === 'won' && !s.rail?.daily && a.type === 'endless') {
    s.endless = true
    morning(s)
    msg = '灯火不熄，继续无尽经营。'
  } else if (s.mode !== 'open') return null
  else
    switch (a.type) {
      case 'contribute':
      case 'dispatchAid':
      case 'chapterPath':
      case 'findRare':
      case 'publish': {
        const note = Y.act(s, a, actor, need(s), fees(s))
        if (!note) return null
        msg = note
        break
      }
      case 'mix':
      case 'visitCart':
      case 'openFete':
      case 'cashFete':
      case 'talent':
      case 'redraw':
      case 'relight':
      case 'extend': {
        const note = F.act(s, a, actor, need(s), fees(s), (k, n) => use(s, k, n), goods, now, players)
        if (!note) return null
        msg = note
        break
      }
      case 'compete':
      case 'guildVote':
      case 'future':
      case 'guildAid': {
        const text = G.act(s, a, actor, need(s), fees(s), (k, n) => use(s, k, n), goods)
        if (!text) return null
        msg = text
        break
      }
      case 'journey':
      case 'respondRoad':
      case 'signal':
      case 'lightRoad': {
        const text = V.act(s, a, actor, sky(s), goods, (k, n) => use(s, k, n))
        if (!text) return null
        msg = text
        break
      }
      case 'route':
      case 'bench':
      case 'craft':
      case 'retail':
      case 'freight':
      case 'acceptOrder':
      case 'deliver': {
        const text = W.act(s, a, actor, sky(s), (k, n) => use(s, k, n))
        if (!text) return null
        msg = text
        break
      }
      case 'prepare': {
        const plan = orderPlan(s)
        if (!plan || i !== s.step || j !== plan.cost || a.at !== s.day || s.cash < plan.cost) return null
        const { item, buy, move, cost } = plan
        s.cash -= cost
        s.stock[item] -= buy
        if (s.rail && buy) s.rail.bought |= 1 << item
        s.bag[item] += buy - move
        s.shelf[item] += move
        msg =
          '已配齐本单 · ' + goods[item] + '上架 ' + move + ' 件' + (cost ? '，进货 −' + cost + ' 币' : '')
        break
      }
      case 'suggest': {
        if (!s.rail || actor === 0 || a.at !== s.day || !X.quote(s, i)) return null
        const votes = s.rail.votes
        votes[actor] = votes[actor] === i ? -1 : i
        msg = votes[actor] < 0 ? '已收回路线建议' : '建议专列停靠' + X.board(s.seed, s.rail.start)[i].name
        break
      }
      case 'ride': {
        if (actor !== 0 || a.at !== s.day) return null
        const text = X.ride(s, i, (k, n) => use(s, k, n), goods)
        if (!text) return null
        msg = text
        break
      }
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
        if (s.rail) s.rail.bought |= 1 << i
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
            if (s.rail) s.rail.gifted = true
            s.bag[2] += 2 * perk(s, 11)
            msg = '赠给街坊，口碑 +3' + (perk(s, 11) ? '，零件 +2' : '')
          } else {
            const tip = L.activate(s, actor, 0) ? 5 : 0
            const pay = o.price + (i === 1 ? o.extra : 0) + tip
            s.cash += pay
            s.income += pay
            G.sale(s, item, qty)
            s.sales++
            s.sold++
            if (!i || perk(s, 28)) s.rep++
            msg = `售出 ${goods[item]} × ${qty}，钱币 +${pay}${!i || perk(s, 28) ? '，口碑 +1' : ''}`
            if (X.active(s) && s.sold === 4) {
              for (let k = 0; k < 3; k++) s.stock[k] += 2
              msg += ' · 专列加单，三种过夜物资今日各可多进 2 份'
            }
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
      case 'furnish': {
        const l = s.lanes
        if (!l || !L.furniture[i] || ![0, 1].includes(j) || a.x === undefined || a.y === undefined)
          return null
        const p = { x: a.x, y: a.y, flip: !!j }
        if (L.placementIssue(s, i, p)) return null
        const price = L.priceOf(s, i)
        s.cash -= price
        l.owned |= 1 << i
        l.layout[i] = p
        msg = '已摆好' + L.furniture[i].name + (price ? '，钱币 −' + price : '')
        break
      }
      case 'storePiece': {
        if (!s.lanes || i === 8 || !s.lanes.layout[i]) return null
        s.lanes.layout[i] = null
        msg = '已收起' + L.furniture[i].name + '，可免费再摆放'
        break
      }
      case 'job': {
        if (!s.lanes || !L.canChoose(s.lanes, actor, i)) return null
        s.lanes.jobs[actor] = i
        msg = '已接任' + L.jobs[i][0] + ' · ' + L.jobs[i][2]
        break
      }
      case 'leaveJob': {
        if (!s.lanes || i < 0 || !L.working(s, actor, i)) return null
        s.lanes.jobs[actor] = -1
        msg = '已让出' + L.jobs[i][0] + '的岗位'
        break
      }
      case 'mend': {
        if (s.hp >= 6 || !L.activate(s, actor, 2)) return null
        const gain = Math.min(2, 6 - s.hp)
        s.hp += gain
        msg = '修理工出手，店况 +' + gain
        break
      }
      case 'source': {
        if (i < 0 || i > 2 || !L.activate(s, actor, 3)) return null
        s.bag[i]++
        s.stock[i] += 2
        msg = '采购员带回' + goods[i] + ' ×1，今日可多进 2 件'
        break
      }
      case 'relief': {
        const c = L.crisis(s)
        if (!c || c.done || i !== c.start) return null
        if (c.pay === 3) {
          if (s.cash < c.amount) return null
          s.cash -= c.amount
        } else {
          if (count(s, c.pay) < c.amount) return null
          use(s, c.pay, c.amount)
        }
        msg = L.respond(s)
        break
      }
      case 'forage':
      case 'trip': {
        if (i < 0 || i > 3 || s.visited.includes(i) || !s.energy) return null
        const exploring = a.type === 'forage'
        if (exploring ? !s.lanes || a.at !== s.day || !L.validPack(s, actor, j) : ![0, 1].includes(j))
          return null
        const risky = exploring ? L.has(j, 4) : !!j
        const t = trip(s, i)
        s.energy--
        s.visited.push(i)
        const extra = risky && !t.bad ? t.bonus : 0,
          loss = risky && t.bad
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
        if (t.bonusGoods) {
          s.bag[t.bonusGoods.item] += t.bonusGoods.qty
          msg += '，' + goods[t.bonusGoods.item] + ' +' + t.bonusGoods.qty
        }
        if (exploring && s.lanes) {
          if (L.size(j) > 2) L.activate(s, actor, 1)
          s.lanes.trips++
          const other = L.extraItem(s, i, t.item)
          for (const [k, item] of [t.item, other].entries())
            if (L.has(j, k)) {
              s.bag[item]++
              msg += ' · ' + goods[item] + ' +1'
            }
          if (L.has(j, 2)) {
            s.cash += 4
            msg += ' · 钱币 +4'
          }
          if (L.has(j, 3)) {
            const souvenir = L.trinket(s, i)
            if (souvenir === -1) {
              s.rep += 2
              msg += ' · 分享旧物，口碑 +2'
            } else {
              s.lanes.keepsakes |= 1 << souvenir
              msg += ' · 找到' + L.collections[i][souvenir % 3]
            }
          }
        }
        const progress = L.respond(s, i)
        if (progress) msg += ' · ' + progress
        msg += chapter.taskVisit(s, i)
        if (!s.hp) s.mode = 'lost'
        break
      }
      case 'chapter': {
        const p = chapter.invitation(s)
        if (!p || j !== s.day || !chapter.accept(s, p, i, (id, n) => use(s, id, n))) return null
        remember(s, p.who, 'errand', 0, 0, i === 0 ? 2 : i === 1 ? 1 : 0)
        msg =
          p.title +
          ' · ' +
          p.choices[i].label +
          '。' +
          (i === 0 && !chapter.record(s, p.id)!.found
            ? '明晚收摊前去' + places[p.place]
            : '第 ' + (s.day + 2) + ' 天回访')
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
        if (s.eventDone || hasLetter(s) || chapter.invitation(s)) return null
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
        s.rep += 2 + perk(s, 3) + Number(chapter.isDone(s, 'kitten'))
        msg = '橘子蹭了蹭你，口碑 +' + (2 + perk(s, 3) + Number(chapter.isDone(s, 'kitten')))
        if (perk(s, 26)) {
          const find = rand(s, 732, 3)
          s.bag[find]++
          msg += '，' + goods[find] + ' +1'
        }
        break
      case 'fix':
        if (s.hp >= 6 || count(s, 2) < repairCost(s)) return null
        use(s, 2, repairCost(s))
        s.hp = Math.min(6, s.hp + 2 + perk(s, 10))
        msg = '修好了店面，店况 ' + s.hp + '/6'
        break
      case 'build': {
        if (!building) return null
        const b = buildCost(s, i)
        if (!s.levels[i] && L.blocks(s, s.slots[i])) {
          const next = L.fittings.findIndex(
            (_, slot) => !L.blocks(s, slot) && !s.slots.some((v, k) => s.levels[k] && v === slot),
          )
          if (next < 0) return null
          const other = s.slots.indexOf(next)
          if (other >= 0) s.slots[other] = s.slots[i]
          s.slots[i] = next
        }
        if (s.levels[i] >= b.max || s.cash < b.cash || count(s, 2) < b.parts || s.rep < b.rep) return null
        s.cash -= b.cash
        use(s, 2, b.parts)
        s.levels[i]++
        msg = facilities[i][0] + ' · 已升至 ' + s.levels[i] + ' 级'
        break
      }
      case 'place': {
        if (!building || !s.levels[i] || j < 0 || j >= 8) return null
        if (L.blocks(s, j)) return null
        const old = s.slots.indexOf(j)
        if (old !== -1) s.slots[old] = s.slots[i]
        s.slots[i] = j
        msg = '重新布置了' + facilities[i][0]
        break
      }
      case 'hire':
        if (i < 0 || i >= crew.length || s.hired[i] || s.cash < 12 || s.rep < 5) return null
        s.cash -= 12
        s.hired[i] = true
        if (!i) fill(s)
        if (i === 1) s.energy = Math.max(s.energy, energy(s) - s.visited.length)
        msg = crew[i][0] + '加入了小卖部'
        break
      case 'fire':
        if (i < 0 || i >= crew.length || !s.hired[i]) return null
        s.hired[i] = false
        if (i === 1) s.energy = Math.max(0, energy(s) - s.visited.length)
        msg = '与' + crew[i][0] + '道别了'
        break
      case 'night':
        night(s, now)
        msg = s.report
        break
      default:
        return null
    }
  if (a.type !== 'night') msg += F.after(s, a, prev) + F.rescue(s)
  if (s.year) {
    msg += Y.advance(s, a, prev)
    Y.award(s)
  }
  L.award(s)
  // A full round can contain over 90 individual inputs. Keep its opening and receipt in the shop log.
  if (a.type !== 'mix' || !s.carnival?.rush) {
    s.log.unshift(msg)
    s.log.length = Math.min(30, s.log.length)
  }
  s.rev++
  return s
}
