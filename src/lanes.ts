import type { State } from './rules.ts'
import { startStreet } from './street.ts'
import { isDone } from './episodes.ts'

export type Placement = { x: number; y: number; flip: boolean }
export type Album = { keepsakes: number; badges: number }
export type Lanes = Album & {
  layout: (Placement | null)[]
  owned: number
  jobs: number[]
  used: number
  trips: number
  solved: number
  response: { start: number; places: number; done: boolean }
}
export const has = (mask: number, id: number) => !!(mask & (1 << id))
export function size(mask: number) {
  let n = 0
  for (let bits = mask >>> 0; bits; bits >>>= 1) n += bits & 1
  return n
}
export function begin(s: State, album?: Album): State {
  if (s.lanes) return s
  return {
    ...startStreet(s),
    lanes: {
      layout: Array.from({ length: 9 }, (_, i) => (i === 8 ? { x: 519, y: 588, flip: false } : null)),
      owned: (1 << 8) | 1 | 2 | 8,
      jobs: [-1, -1, -1, -1],
      used: 0,
      trips: 0,
      solved: 0,
      response: { start: -1, places: 0, done: false },
      keepsakes: (album?.keepsakes ?? 0) & 4095,
      badges: (album?.badges ?? 0) & 4095,
    },
  }
}

// One position for each piece. Placement is a single purchase-and-move transaction.
export const furniture = [
  { name: '零食架', price: 0, h: 95, w: 127 },
  { name: '暖黄落地灯', price: 0, h: 155, w: 70 },
  { name: '金桔树', price: 10, h: 128, w: 103 },
  { name: '团花地毯', price: 0, h: 92, w: 204 },
  { name: '软垫猫窝', price: 0, h: 67, w: 110 },
  { name: '黄铜留声机', price: 0, h: 114, w: 98 },
  { name: '玻璃鱼缸', price: 0, h: 100, w: 129 },
  { name: '松绿沙发', price: 0, h: 115, w: 168 },
  { name: '主货架', price: 0, h: 164, w: 255 },
]
export const fittings = [
  [482, 428],
  [638, 372],
  [794, 328],
  [963, 376],
  [1121, 416],
  [1226, 464],
  [666, 670],
  [931, 662],
]
export const collections = [
  ['打孔车票', '搪瓷站牌', '列车怀表'],
  ['四叶草', '番茄种子', '压花书签'],
  ['蓝玻璃珠', '铜水阀', '浪花瓷片'],
  ['旧钥匙', '搪瓷车徽', '迷你卡车'],
]
export const unlocks = [5, 4, 6, 7]
export function canOwn(s: State, i: number) {
  const a = s.lanes
  if (!a || !furniture[i]) return false
  const place = unlocks.indexOf(i)
  return has(a.owned, i) || place < 0 || !!((a.keepsakes >> (place * 3)) & 7)
}
export const priceOf = (s: State, i: number) => (has(s.lanes!.owned, i) ? 0 : furniture[i].price)
export function clashes(i: number, a: Placement, j: number, b: Placement) {
  if (i === 3 || j === 3) return false
  const w = (furniture[i].w + (furniture[j]?.w ?? 120)) / 2
  return ((a.x - b.x) / w) ** 2 + ((a.y - b.y) / (i === 8 || j === 8 ? 86 : 55)) ** 2 < 1
}
export function blocks(s: State, slot: number, skip = -1) {
  const [x, y] = fittings[slot]
  return (
    s.lanes?.layout.some((p, k) => p && k !== skip && clashes(k, p, -1, { x, y, flip: false })) ?? false
  )
}
export function placementIssue(s: State, i: number, p: Placement) {
  const a = s.lanes
  if (!a || !canOwn(s, i)) return '先找回对应街区的纪念品'
  if (s.cash < priceOf(s, i)) return '钱币不足'
  const { x, y } = p
  const d = Math.abs(x - 790),
    low = 371 + d * 0.32,
    high = 746 - d * 0.36
  if (
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    x < 394 ||
    x > 1230 ||
    y < low ||
    y > high ||
    (x > 1035 && y > 524) ||
    (x < 530 && y < 480)
  )
    return '请放在店内亮起的地砖上'
  if (i !== 3 && ((Math.abs(x - 790) < 106 && y >= 645) || (x > 940 && x < 1090 && y > 497 && y < 595)))
    return '请留出入口和收银通道'
  if (a.layout.some((q, j) => j !== i && q && clashes(i, p, j, q))) return '离其他家具太近'
  if (
    s.levels.some(
      (n, k) =>
        n > 0 && clashes(i, p, -1, { x: fittings[s.slots[k]][0], y: fittings[s.slots[k]][1], flip: false }),
    )
  )
    return '这里已有店内设施'
  return ''
}
export function preferred(s: State, i: number): Placement {
  const placed = s.lanes!.layout[i]
  if (placed) return { ...placed }
  for (const [x, y] of [
    [648, 439],
    [936, 441],
    [798, 534],
    [1119, 496],
    [670, 637],
    [885, 618],
    [544, 472],
    [813, 383],
    [705, 527],
    [900, 504],
    [607, 550],
    [1010, 460],
  ]) {
    const p = { x, y, flip: false }
    if (!placementIssue(s, i, p)) return p
  }
  return { x: 800, y: 503, flip: false }
}

export const jobs = [
  ['掌柜', 'coin', '每日首笔亲手收款多赚 5 币'],
  ['探路员', 'map', '每日有一次机会带回 3 件物品，装满后生效'],
  ['修理工', 'hammer', '每天可免费修复 2 点店况'],
  ['采购员', 'box', '每天任选一种过夜物资，入库 1 份并补充 2 份进货额度'],
] as const
export function working(s: State, id: number, job: number) {
  const a = s.lanes
  return !!a && a.jobs[id] === job && !has(a.used, job)
}
export function canChoose(a: Lanes, actor: number, job: number) {
  return (
    !!jobs[job] &&
    !has(a.used, job) &&
    !a.jobs.includes(job) &&
    (a.jobs[actor] < 0 || !has(a.used, a.jobs[actor]))
  )
}
export function activate(s: State, actor: number, job: number) {
  if (!working(s, actor, job)) return false
  s.lanes!.used |= 1 << job
  return true
}

export const issues = [
  {
    name: '整街停电',
    icon: 'lamp',
    effect: '夜间设施和专长暂停产出',
    paths: [3, 0],
    pay: 2,
    amount: 3,
    story: '修车厂里有备用电缆，车站值班室还有一台旧发电机。',
  },
  {
    name: '货车停运',
    icon: 'box',
    effect: '过夜物资进货每件贵 4 币',
    paths: [0, 1],
    pay: 3,
    amount: 18,
    story: '绕道车站联系司机，再去菜园装上新一批补给。',
  },
  {
    name: '水管破裂',
    icon: 'water',
    effect: '每晚额外消耗 2 瓶净水',
    paths: [2, 3],
    pay: 1,
    amount: 3,
    story: '去水塔和修车厂看看。邻居们在等一把合适的扳手。',
  },
]
export function crisis(s: State, day = s.day) {
  if (!s.lanes || day < 10 || (day - 10) % 7 > 1) return
  const cycle = Math.floor((day - 10) / 7),
    start = 10 + 7 * cycle
  const index = cycle % issues.length
  const progress = s.lanes.response
  return {
    ...issues[index],
    index,
    start,
    found: progress.start === start ? progress.places : 0,
    done: progress.start === start && progress.done,
  }
}
export function affected(s: State, index: number) {
  const c = crisis(s)
  return c?.index === index && !c.done
}
export function respond(s: State, place?: number) {
  const c = crisis(s)
  if (!s.lanes || !c || c.done || (place !== undefined && !c.paths.includes(place))) return ''
  const places = c.found | (place === undefined ? 0 : 1 << place)
  const done = place === undefined || c.paths.every((p) => has(places, p))
  s.lanes.response = { start: c.start, places, done }
  if (!done) return '已找到一处线索'
  s.lanes.solved++
  s.rep += 3
  return c.name + '已解决，口碑 +3'
}

export const routes = ['platform', 'terrace', 'cistern', 'garage'] as const
export const fieldSpots = [
  [352, 520],
  [584, 671],
  [814, 445],
  [1028, 675],
  [1244, 512],
]
export function spots(s: State, place: number) {
  // The map and the object choices are deterministic on reconnect.
  let n = (s.seed ^ Math.imul(s.day, 0x16a55) ^ Math.imul(place, 0x13ccf5)) >>> 0
  const random = (count: number) => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return (n >>> 9) % count
  }
  const sites = [...fieldSpots]
  for (let i = sites.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[sites[i], sites[j]] = [sites[j], sites[i]]
  }
  return sites.map(([x, y]) => ({ x: x + random(51) - 25, y: y + random(51) - 25 }))
}
export function trinket(s: State, place: number) {
  const first = ((s.seed >>> 0) + s.day + place) % 3
  for (let k = 0; k < 3; k++) {
    const i = 3 * place + ((first + k) % 3)
    if (!has(s.lanes!.keepsakes, i)) return i
  }
  return -1
}
export const packSize = (s: State, actor: number) => (working(s, actor, 1) ? 3 : 2)
export const extraItem = (s: State, place: number, main: number) =>
  (main + 1 + (((s.seed >>> 0) + s.day + place) % 2)) % 3
export function validPack(s: State, actor: number, mask: number) {
  return Number.isInteger(mask) && mask > 0 && mask < 32 && size(mask) <= packSize(s, actor)
}

export const medals = [
  ['第一件家具', 'furn0', '在店里摆好一件新家具'],
  ['布置能手', 'furn1', '同时摆放四件新家具'],
  ['街角拾荒', 'bag', '亲自带回一趟物资'],
  ['一城拾光', 'map', '每个地点都找回至少一件纪念品'],
  ['旧物收藏家', 'star', '收齐十二件纪念品'],
  ['同舟共济', 'users', '解决一次街区危机'],
  ['灯火不熄', 'lamp', '解决三次街区危机'],
  ['各显身手', 'hammer', '使用一次职业能力'],
  ['双份呼噜', 'cat', '把煤球接回店里'],
  ['人间烟火', 'shop', '累计完成 50 笔交易'],
  ['第一场雨', 'rain', '守过第 7 天'],
  ['百日店长', 'moon', '守过第 100 天'],
] as const
export function award(s: State) {
  const a = s.lanes
  if (!a) return
  const n = a.layout.slice(0, 8).filter(Boolean).length
  const won = [
    n >= 1,
    n >= 4,
    a.trips >= 1,
    collections.every((_, i) => (a.keepsakes & (7 << (i * 3))) !== 0),
    a.keepsakes === 4095,
    a.solved >= 1,
    a.solved >= 3,
    a.used !== 0,
    isDone(s, 'kitten'),
    s.sales >= 50,
    s.record >= 7,
    s.record >= 100,
  ]
  won.forEach((yes, i) => {
    if (yes) a.badges |= 1 << i
  })
}
