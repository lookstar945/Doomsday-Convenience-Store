import type { Action, State } from './rules.ts'
import type { Album } from './lanes.ts'
import { begin as carnival, roll, shuffled } from './carnival.ts'

// Only persistent flags travel between shops. Money, progress and deadlines belong to one run.
export type Archive = { medals: number; pages: number; rare: number; finales: number; paths: number }
export const blank = (): Archive => ({ medals: 0, pages: 0, rare: 0, finales: 0, paths: 0 })
export const bit = (n: number) => 1 << n
export const has = (mask: number, n: number) => !!(mask & bit(n))
export function merge(x?: Partial<Archive>, y?: Partial<Archive>): Archive {
  const join = (k: keyof Archive, mask: number) => ((x?.[k] ?? 0) | (y?.[k] ?? 0)) & mask
  return {
    medals: join('medals', 65535),
    pages: join('pages', 255),
    rare: join('rare', 15),
    finales: join('finales', 3),
    paths: join('paths', 15),
  }
}
export function size(n: number) {
  let count = 0
  for (let b = n >>> 0; b; b &= b - 1) count++
  return count
}
export type Page = {
  block: number
  id: number
  open: number
  due: number
  branch: number
  progress: number
  done: boolean
}
export type Year = {
  start: number
  archive: Archive
  page?: Page
  complete: number
  seals: number
  ending: number
  rareDay: number
  rareId: number
  rareChoice: number
  encounters: number
  supply: number[]
  auto: number
}
type Job = 'sale' | 'craft' | 'trip' | 'visit'
type Path = {
  title: string
  job: Job
  goal: number
  story: string
  reward: 'oil' | 'stars' | 'energy' | 'cash'
  pic: string
}
type Book = { name: string; person: number; scene: string; start: string; paths: [Path, Path] }
export const books: Book[] = [
  {
    name: '没有船票的渡口',
    person: 18,
    scene: 'ferry',
    start: '阿澜捞起一只装满船票的铁盒。票上没写日期，背面却留着街坊们的旧地址。',
    paths: [
      {
        title: '把船票当作饭票',
        job: 'sale',
        goal: 8,
        pic: 'ware0',
        reward: 'stars',
        story: '最后一位客人把空碗摞好，往盒里放了一张新票。背面写着，明天我掌勺。',
      },
      {
        title: '沿岸寻找旧门牌',
        job: 'trip',
        goal: 4,
        pic: 'stock7',
        reward: 'oil',
        story: '在桥墩下，你们认出了最后一块蓝门牌。阿澜把它钉在渡口的小屋上。这里又有人家了。',
      },
    ],
  },
  {
    name: '茶坡最后一节课',
    person: 13,
    scene: 'teaestate',
    start: '林老师展开一张被雨泡过的课表。孩子们还想上最后一堂课，山下那间教室却已经长满了草。',
    paths: [
      {
        title: '做一套开课礼物',
        job: 'craft',
        goal: 4,
        pic: 'ware6',
        reward: 'cash',
        story: '每个盒子里都藏着半支铅笔。孩子们用它画下校门，又在门口添了一家小卖部。',
      },
      {
        title: '请街坊当老师',
        job: 'visit',
        goal: 2,
        pic: 'book',
        reward: 'stars',
        story: '第一节课教补伞，第二节课教辨认星座。放学铃响过两回，最后一排的大人还在记笔记。',
      },
    ],
  },
  {
    name: '零点的点歌台',
    person: 17,
    scene: 'stardome',
    start: '阿弦在旧唱片的空白处听见四声敲击。入夜后，街上每一台收音机都在等第五声。',
    paths: [
      {
        title: '去街区找声源',
        job: 'trip',
        goal: 6,
        pic: 'stock8',
        reward: 'energy',
        story: '声音来自山顶一枚风铃。第五阵风终于到了，阿弦把那一瞬的安静也录了下来。',
      },
      {
        title: '做一批伴奏道具',
        job: 'craft',
        goal: 6,
        pic: 'stock11',
        reward: 'oil',
        story: '饼干罐打鼓，玻璃瓶吹起口哨。凌晨，远方一个陌生频道跟上了你们的节拍。',
      },
    ],
  },
  {
    name: '一盏没寄出的灯',
    person: 1,
    scene: 'express',
    start: '小孟的邮包只剩一盏纸灯。收件人一栏写着「等我回去的人」。站台上的雪越来越厚。',
    paths: [
      {
        title: '向来客打听失主',
        job: 'visit',
        goal: 2,
        pic: 'mail',
        reward: 'energy',
        story: '有人认出灯上的指印。小孟把灯送到了站台尽头，两个白发老人一人握住一边。',
      },
      {
        title: '让每位顾客签名',
        job: 'sale',
        goal: 15,
        pic: 'pin1',
        reward: 'cash',
        story: '签名绕灯一周，露出最早写下的两个字，小孟。他愣了好一会儿，笑着把灯拎回家了。',
      },
    ],
  },
]
export const jobs: Record<Job, string> = {
  sale: '在柜台成交',
  craft: '在工坊加工',
  trip: '完成街区探索',
  visit: '回应庆典来客',
}
export const rewards = {
  oil: '守夜灯 1 盏，已有则换 6 灯花',
  stars: '灯花 +5',
  energy: '今日探索 +1，灯花 +3',
  cash: '钱币 +120，口碑 +3',
}
export const secret = [
  [
    '灯塔的回信',
    '把四段故事编成电报码，发给海的另一边。',
    '海面尽头亮起四个光点。过了一会儿，又亮起第五个。远方有人也开始记录自己的街道。',
    'stardome',
  ],
  [
    '长街的家书',
    '将四段故事印成小报，夹进明早的报纸。',
    '小报传到街尾又回到柜台。背面写满新邻居的名字，第一行留给了你和橘子。',
    'town',
  ],
]
export const wonders = [
  [
    '屋脊上的纸鲸',
    '一只鲸鱼风筝缠住了天线，尾巴上系着一小包茶叶。',
    '把它放飞',
    '灯花 +3',
    '收好茶包',
    '罐头 +3',
    'pin8',
  ],
  [
    '橘子的百宝箱',
    '橘子从柜台下拖出旧饼干盒，里面有一张存单和一把钥匙。',
    '打开钱匣',
    '钱币 +65',
    '试试这把钥匙',
    '今日探索 +1',
    'cat',
  ],
  [
    '一分钟的春天',
    '旧温室突然开满白花。玻璃上的水珠，像一排没来得及落下的雨点。',
    '留下种子',
    '口碑 +6',
    '收集露水',
    '净水 +5',
    'pin6',
  ],
  [
    '消失的第七码头',
    '浓雾里多了一段木栈桥。一盏提灯下，有人在等你挥手。',
    '举灯回应',
    '店况 +2，满值部分换灯花',
    '带回工具箱',
    '零件 +4',
    'lamp',
  ],
]
export const projects = [
  ['百家食堂', 'ware0', '热粥重新冒起白气。', '每一桌都能加菜。', '百家宴摆到了街尾。'],
  ['山泉水站', 'water', '第一股清泉流进水缸。', '山坡也装上了水龙头。', '水车又在河边转了起来。'],
  ['夜行驿站', 'pin5', '站台重新挂上时刻表。', '最后一班车开到山顶。', '灯火街有了通宵的班车。'],
]
export const milestones = [30, 110, 260]
export const floors = [0, 24, 60]
export const tier = (n: number) => milestones.filter((k) => n >= k).length
export const limit = (s: State) => 260 + Math.floor((s.day - 1) / 100) * 260
export const medals = [
  ['第一盏灯', '任意庆典达标一次', 'pin1'],
  ['掌柜手记', '学会 8 次庆典本领', 'book'],
  ['满街生意', '同一局完成 200 笔交易', 'coin'],
  ['守夜人', '守夜灯救店一次', 'lamp'],
  ['百味人家', '同一局工坊加工 50 次', 'ware6'],
  ['山海之间', '三处远行地都到过', 'bag'],
  ['邻里冠军', '同一局赢下 5 轮商会', 'pin2'],
  ['灯火满城', '同一局点亮三款巡游花车', 'pin5'],
  ['雨后的信', '收下第一篇故事结局', 'mail'],
  ['意外来客', '回应一次稀有奇遇', 'cat'],
  ['暖灯初上', '让三处共建都达到一级', 'food'],
  ['万家灯火', '让三处共建全部达到三级', 'shop'],
  ['四季成书', '同一百日集齐四章', 'pin6'],
  ['灯下重逢', '解锁隐藏终章', 'pin8'],
  ['百日长明', '完成百日经营', 'sun'],
  ['长夜有光', '以长夜求生开局完成百日', 'moon'],
]
export const awards = [
  ['团圆灯', 'pin1', 0],
  ['祈福猫', 'pin2', 3],
  ['归乡车', 'pin5', 7],
  ['月下兔', 'pin8', 12],
] as const
export function begin(s: State, album?: Album, path = 0) {
  if (s.year || s.rail?.daily !== undefined) return s
  const imported = !!s.street || s.day > 1 || !!s.rev
  const shop = carnival(s, album, path)
  const y: Year = {
    start: s.day + Number(imported),
    archive: blank(),
    complete: 0,
    seals: 0,
    ending: -1,
    rareDay: 0,
    rareId: -1,
    rareChoice: -1,
    encounters: 0,
    supply: [0, 0, 0],
    auto: 0,
  }
  const result = { ...shop, year: y }
  if (!imported) morning(result)
  award(result)
  return result as State
}
export const active = (s: State) => !!s.year && s.day >= s.year.start && s.rail?.daily === undefined
export const block = (d: number) => Math.floor((d - 1) / 25)
export const seasonStart = (d: number) => block(d) * 25 + 1
export const lastWeek = (d: number) => (d - 1) % 100 >= 92
export function morning(s: State) {
  if (!active(s)) return
  const y = s.year!,
    b = block(s.day),
    base = seasonStart(s.day)
  if (y.page?.block === b) return
  if (b % 4 === 0) {
    y.seals = 0
    y.ending = -1
  }
  const id = shuffled(s.seed, Math.floor(b / 4), 1902, 4)[b % 4]
  const open = base + 3 + roll(s.seed, b, 1910, 4)
  y.page = { id, open, due: base + 20, block: b, branch: -1, progress: 0, done: false }
  y.rareDay = roll(s.seed, b, 1920, 3) === 0 ? base + 9 + roll(s.seed, b, 1921, 9) : 0
  y.rareId = shuffled(s.seed, Math.floor(b / 4), 1922, 4)[b % 4]
  y.rareChoice = -1
}
export const surprise = (s: State) =>
  active(s) &&
  !!s.year!.rareDay &&
  s.year!.rareChoice < 0 &&
  s.day >= s.year!.rareDay &&
  s.day < s.year!.rareDay + 3
export const available = (s: State) =>
  active(s) &&
  !!s.year!.page &&
  s.day >= s.year!.page!.open &&
  s.day <= s.year!.page!.due &&
  !s.year!.page!.done
export const finale = (s: State) =>
  active(s) && lastWeek(s.day) && s.year!.seals === 15 && s.year!.ending < 0
export const crowded = (s: State, i: number) => active(s) && s.day >= 31 && s.bag[i] + s.shelf[i] >= 60

export function quota(s: State, i: number, reserve: number[], fees: number) {
  const y = s.year!,
    left = limit(s) - y.supply[i]
  const goods = Math.min(40, left, Math.max(0, s.bag[i] - reserve[i] - 12))
  const purchase = Math.max(0, Math.min(20, left, Math.floor((s.cash - fees - 100) / 18)))
  return { goods, purchase, price: purchase * 18 }
}
function deliver(s: State, i: number, n: number) {
  const y = s.year!,
    was = tier(y.supply[i])
  y.supply[i] += n
  const to = tier(y.supply[i])
  if (to === was) return ''
  s.rep += 15 * (to - was)
  s.carnival!.stars += 3 * (to - was)
  return (
    ' ' +
    projects[i][0] +
    ' · ' +
    projects[i][to + 1] +
    ' 口碑 +' +
    15 * (to - was) +
    '，灯花 +' +
    3 * (to - was) +
    '。'
  )
}
export function closeDay(s: State) {
  if (!active(s) || !s.hp) return ''
  const y = s.year!,
    p = y.page!
  let report = ''
  if (!p.done && s.day === p.due) report += ' 《' + books[p.id].name + '》已经落幕。'
  if (!y.auto || s.day < 31) return report
  const batch = y.supply.map((n, i) => Math.max(0, Math.min(8, limit(s) - n, s.bag[i] - floors[y.auto])))
  if (!batch.some(Boolean)) return report
  report += ' 共建配送 ' + batch.join(' / ') + '（食・水・件）。'
  batch.forEach((n, i) => {
    s.bag[i] -= n
    report += deliver(s, i, n)
  })
  return report
}
export function act(s: State, a: Action, actor: number, reserve: number[], fees: number) {
  if (!active(s) || actor !== 0 || s.day !== a.at) return
  const y = s.year!,
    p = y.page!,
    i = a.i ?? -1,
    j = a.j ?? -1
  if (
    a.type === 'contribute' &&
    s.day >= 31 &&
    i >= 0 &&
    i <= 2 &&
    (j === 0 || j === 1) &&
    a.x === y.supply[i]
  ) {
    const q = quota(s, i, reserve, fees),
      n = j ? q.purchase : q.goods
    if (!n || a.y !== n) return
    if (j) s.cash -= q.price
    else s.bag[i] -= n
    return projects[i][0] + ' · ' + (j ? '钱币 −' + q.price : '捐出 ' + n + ' 件') + deliver(s, i, n)
  }
  if (
    a.type === 'dispatchAid' &&
    s.day >= 31 &&
    i >= 0 &&
    i < floors.length &&
    i !== y.auto &&
    j === y.auto
  ) {
    y.auto = i
    return i ? '过夜结算后配送，每种至少留 ' + floors[i] + ' 件' : '已关闭定期配送'
  }
  if (j !== 0 && j !== 1) return
  if (a.type === 'chapterPath' && available(s) && p.branch < 0 && i === p.id) {
    p.branch = j
    return books[i].name + ' · ' + books[i].paths[j].title
  }
  if (a.type === 'findRare' && surprise(s) && i === y.rareId) {
    y.rareChoice = j
    y.encounters++
    y.archive.rare |= bit(i)
    if (i === 0) {
      if (j) s.bag[0] += 3
      else s.carnival!.stars += 3
    }
    if (i === 1) {
      if (j) s.energy++
      else s.cash += 65
    }
    if (i === 2) {
      if (j) s.bag[1] += 5
      else s.rep += 6
    }
    if (i === 3) {
      if (j) s.bag[2] += 4
      else {
        s.carnival!.stars += Math.max(0, s.hp - 4)
        s.hp = Math.min(6, s.hp + 2)
      }
    }
    return wonders[i][0] + ' · ' + wonders[i][3 + 2 * j]
  }
  if (a.type === 'publish' && finale(s) && i === p.block) {
    y.ending = j
    y.archive.finales |= bit(j)
    s.rep += 20
    return secret[j][0] + ' · 口碑 +20'
  }
}

export function advance(s: State, a: Action, prev: State) {
  if (!available(s) || s.mode !== 'open') return ''
  const y = s.year!,
    p = y.page!
  if (p.branch < 0) return ''
  const book = books[p.id],
    path = book.paths[p.branch]
  const match =
    path.job === 'sale'
      ? a.type === 'deal' && prev.sold < s.sold
      : path.job === 'craft'
        ? a.type === 'craft'
        : path.job === 'trip'
          ? a.type === 'trip' || a.type === 'forage'
          : a.type === 'visitCart'
  if (!match) return ''
  p.progress++
  if (p.progress < path.goal) return ' · ' + book.name + ' ' + p.progress + '/' + path.goal
  p.done = true
  y.complete++
  y.seals |= bit(p.id)
  y.archive.pages |= bit(2 * p.id + p.branch)
  const f = s.carnival!
  let reward = rewards[path.reward]
  if (path.reward === 'cash') {
    s.cash += 120
    s.rep += 3
  }
  if (path.reward === 'energy') {
    s.energy++
    f.stars += 3
  }
  if (path.reward === 'stars') f.stars += 5
  if (path.reward === 'oil') {
    if (f.guards) {
      reward = '灯花 +6'
      f.stars += 6
    } else {
      reward = '守夜灯 +1'
      f.guards = 1
    }
  }
  return ' · 收录《' + book.name + '》，' + reward
}
export function award(s: State) {
  if (!s.year) return
  const y = s.year,
    f = s.carnival!
  const goals = [
    f.wins > 0,
    f.trained >= 8,
    s.sales >= 200,
    f.saved > 0,
    s.workshop!.crafted >= 50,
    s.voyage!.visits.every((n) => n > 0),
    s.guild!.victories.reduce((a, b) => a + b, 0) >= 5,
    f.floats?.every((n) => n > 0),
    y.complete > 0,
    y.encounters > 0,
    y.supply.every((n) => tier(n) >= 1),
    y.supply.every((n) => tier(n) >= 3),
    y.seals === 15,
    y.ending >= 0,
    s.record >= 100,
    s.record >= 100 && f.path === 3,
  ]
  goals.forEach((yes, i) => {
    if (yes) y.archive.medals |= bit(i)
  })
  if (s.record >= 100) y.archive.paths |= bit(f.path)
}
