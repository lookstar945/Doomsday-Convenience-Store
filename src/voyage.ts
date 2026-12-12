import type { Action, State } from './rules.ts'
import * as W from './workshop.ts'
import * as L from './lanes.ts'
import { built, gifts, quarter, season } from './seasons.ts'

export const places = [
  {
    name: '桃溪渡口',
    scene: 'ferry',
    day: 1,
    item: 1,
    fee: 0,
    find: '半张船票',
    icon: 'mail',
    code: '往返票背面写着「最后一班船，留个位子给送信的人」。票角画了一片茶叶。',
    line: '渡船拴在桃树下。岸边的旧邮筒里，好像还有没寄出的信。',
    goods: [3, 5, 8, 10, 13],
  },
  {
    name: '云岭茶场',
    scene: 'teaestate',
    day: 8,
    item: 0,
    fee: 6,
    find: '铜邮戳',
    icon: 'stock9',
    code: '印泥干了，戳柄上刻着「山顶收，灯火街转」。日期是全城熄灯的前一天。',
    line: '竹篓里藏着旧邮路的痕迹。沿石阶走到晒场，能望见山顶的圆屋。',
    goods: [3, 6, 9, 12],
  },
  {
    name: '雾海观星台',
    scene: 'stardome',
    day: 18,
    item: 2,
    fee: 12,
    find: '手绘星图',
    icon: 'star',
    code: '三颗星的位置正是渡口、茶场和观星台。把图纸叠在船票上，浮出一串电台频率。',
    line: '山风吹过铜穹顶。圆盘上的刻痕和一张失踪多年的星图相合。',
    goods: [4, 7, 11, 13, 14],
  },
]
export type Passage = {
  day: number
  place: number
  card: number
  actor: number
  clue: boolean
  summary: string
}
type ReturnGift = { day: number; card: number }
export type Voyage = {
  start: number
  last: number
  visits: number[]
  clues: number
  stamps: number
  lights: number
  helped: number
  traded: number
  signal: number
  pending?: Passage
  post: ReturnGift[]
  decisions: number[]
  drawn: number[]
}
export function begin(s: State, album?: L.Album): State {
  if (s.rail?.daily !== undefined || s.voyage) return s
  return {
    ...W.begin(s, album),
    voyage: {
      start: s.day + Number(!!s.street || s.rev > 0),
      last: 0,
      visits: [0, 0, 0],
      clues: 0,
      stamps: 0,
      lights: 0,
      helped: 0,
      traded: 0,
      signal: -1,
      post: [],
      decisions: Array(tales.length).fill(-1),
      drawn: [0, 0, 0],
    },
  }
}
// Encounter rewards arrive from named neighbours. A shared log keeps the last decision for each card.
type Tale = {
  who: number
  title: string
  ask: string
  give: string
  item: number
  cost: number
  result: string
  returnItem: number
  qty: number
  trade: string
  pay: number
}
export const tales: Tale[] = [
  {
    who: 18,
    title: '最晚一班船',
    ask: '岸边有个孩子在等接夜班的妈妈。阿澜想给他留一点热乎的吃食。',
    give: '分一份晚饭',
    item: 0,
    cost: 1,
    result: '母子俩在船头朝你挥手。阿澜捎来一壶刚烧开的水。',
    returnItem: 1,
    qty: 4,
    trade: '替她卖返程票',
    pay: 9,
  },
  {
    who: 12,
    title: '渔网里的瓶子',
    ask: '老洪捞起一只塞满纸条的玻璃瓶。他缺个小钩子，没法把纸条取出来。',
    give: '做个小钩子',
    item: 2,
    cost: 1,
    result: '纸条是菜园失落的种植日记。老洪把晒好的鱼装成了罐头。',
    returnItem: 0,
    qty: 4,
    trade: '帮他摆渡渔获',
    pay: 11,
  },
  {
    who: 7,
    title: '洇开的地址',
    ask: '一袋信件淋湿了。小齐想请小店出点钱，租下今晚的烘房。',
    give: '租下烘房',
    item: -1,
    cost: 8,
    result: '最后一个模糊的门牌号也认出来了。你收到旧烘炉上拆下的零件。',
    returnItem: 2,
    qty: 4,
    trade: '替邮局送包裹',
    pay: 10,
  },
  {
    who: 16,
    title: '空着的两张桌',
    ask: '罗师傅给赶船人煮面，水缸见了底。门外排队的人正伸长脖子望着锅。',
    give: '匀些净水',
    item: 1,
    cost: 1,
    result: '码头面摊又开火了。罗师傅顺手熬了一锅高汤罐头。',
    returnItem: 0,
    qty: 4,
    trade: '帮忙收摊',
    pay: 12,
  },
  {
    who: 2,
    title: '迟来的春芽',
    ask: '山背后一小块茶地刚冒新芽。阿禾想用两瓶干净水试着救活它。',
    give: '浇灌新芽',
    item: 1,
    cost: 2,
    result: '阿禾从山上带来第一筐新芽，还送了你几罐山野菜。',
    returnItem: 0,
    qty: 6,
    trade: '替茶农过秤',
    pay: 17,
  },
  {
    who: 13,
    title: '一张长课桌',
    ask: '林老师在树荫下开了间小教室，孩子们只能趴在竹筐上写字。',
    give: '凑齐桌脚配件',
    item: 2,
    cost: 2,
    result: '孩子们把第一张字帖送给你。茶场的师傅捎了一篮刚烤好的面包。',
    returnItem: 3,
    qty: 6,
    trade: '去晒场分拣茶叶',
    pay: 19,
  },
  {
    who: 9,
    title: '炉边试吃会',
    ask: '苏酥在试做茶香面包。路过的采茶人都停下了，她想让大伙儿都尝一块。',
    give: '赞助这一炉',
    item: -1,
    cost: 18,
    result: '新口味在茶山卖光了。她把一半收入换成了小店急需的零件。',
    returnItem: 2,
    qty: 6,
    trade: '带两篮去镇上卖',
    pay: 22,
  },
  {
    who: 14,
    title: '茶篓上的蓝布',
    ask: '秦姨给背篓缝了防雨罩，缝纫机却卡住了。屋檐外已经开始起风。',
    give: '换上新线轴',
    item: 2,
    cost: 1,
    result: '蓝布下的茶叶全保住了。秦姨把雨棚里收集的净水装好送下山。',
    returnItem: 1,
    qty: 5,
    trade: '带一批布料下山',
    pay: 16,
  },
  {
    who: 15,
    title: '长曝光',
    ask: '阿树想拍下通电后的第一条星轨。他还缺一枚电池，快门线已经捏热了。',
    give: '借他一枚电池',
    item: 4,
    cost: 1,
    result: '照片里有一条从小卖部蜿蜒到山顶的光带。相纸背后夹着备用电池。',
    returnItem: 4,
    qty: 4,
    trade: '替他送冲印件',
    pay: 23,
  },
  {
    who: 11,
    title: '静电里的歌',
    ask: '圆圆听到一段陌生的旋律。要让整条街听清它，得换掉老旧的接头。',
    give: '重新接线',
    item: 2,
    cost: 2,
    result: '杂音消失了，是山下传来的口琴声。工程车送回一箱零件。',
    returnItem: 2,
    qty: 7,
    trade: '为商队播一则消息',
    pay: 26,
  },
  {
    who: 17,
    title: '给星星的安可',
    ask: '阿弦想在山上演奏到天亮。风太凉了，他的手指冻得打颤。',
    give: '泡一杯咖啡',
    item: 6,
    cost: 1,
    result: '琴弦又响了起来。乐手的行李里还剩几盒咖啡，都寄到了店里。',
    returnItem: 6,
    qty: 4,
    trade: '给演出卖票',
    pay: 24,
  },
  {
    who: 19,
    title: '半盏月亮',
    ask: '许伯要把裂成两半的月亮灯挂回穹顶。还差一笔钱去山下买玻璃。',
    give: '垫付玻璃钱',
    item: -1,
    cost: 25,
    result: '新月亮照亮了整条山路。许伯留下几束手制的蜡烛。',
    returnItem: 8,
    qty: 6,
    trade: '帮忙搬灯架',
    pay: 28,
  },
]
export const endings = [
  {
    name: '全城晚安',
    act: '把录音播给全城',
    effect: '每天第一次街区探索多带回 1 份主物资',
    line: '圆圆把旋钮拧到那个频率。杂音中响起无数句「晚安」。原来停电前，电台给每一户都录了音。如今街坊沿着声音找回来，每天轮流帮忙送货。',
  },
  {
    name: '一人一封',
    act: '把录音逐户寄回',
    effect: '每次远行带回 1 份额外特产',
    line: '阿澜把每一句「晚安」刻进一张明信片。第一封写给在柜台睡着的你。次日，渡口多了一只装满山货的邮袋。',
  },
]
export const distant = (i: number) => i >= 4 && i < 4 + places.length
export const open = (s: State, i: number) => !!s.voyage && distant(i) && s.day >= places[i - 4].day
export const fee = (s: State, i: number) => Math.max(0, places[i - 4].fee - 4 * Number(built(s, 0)))
export function available(s: State, i: number) {
  return (
    open(s, i) &&
    s.mode === 'open' &&
    s.voyage!.last !== s.day &&
    !!s.energy &&
    !s.visited.includes(i) &&
    s.cash >= fee(s, i)
  )
}
export const found = (s: State, k: number) => L.has(s.voyage!.clues, k)
export const complete = (v: Voyage) => v.clues === 7
export const secret = (v: Voyage) => complete(v) && v.signal < 0
function roll(s: State, i: number, salt: number, n: number) {
  let x = (s.seed ^ Math.imul(s.day, 0x9e3779b9) ^ Math.imul(i * 10 + salt, 0x41c64e6d)) >>> 0
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) % n
}
export function preview(s: State, i: number, sky: number) {
  const p = places[i - 4]
  const options = p.goods.filter((k) => k < s.bag.length)
  const other = options.length
    ? options[roll(s, i, 1, options.length)]
    : (p.item + 1 + roll(s, i, 1, 2)) % 3
  const risk =
    20 + roll(s, i, 2, 3) * 10 + ([3, 5, 6].includes(sky) ? 15 : 0) - (s.perks.includes(24) ? 10 : 0)
  return {
    item: p.item,
    amount: 3 + roll(s, i, 3, 2) + Number(built(s, 1)) + Number(s.perks.includes(1)),
    other,
    qty: 1 + Number(built(s, 2)),
    cash: 6 + (i - 4) * 4,
    bonus: 2,
    risk,
    bad: roll(s, i, 4, 100) < risk,
    fee: fee(s, i),
    extra: Number(s.voyage!.signal === 1),
    bonusGoods: undefined,
  }
}
function draw(s: State, k: number) {
  const v = s.voyage!
  if (v.drawn[k] === 15) v.drawn[k] = 0
  const deck = [0, 1, 2, 3].filter((n) => !L.has(v.drawn[k], n))
  const pick = deck[roll(s, k, 5, deck.length)]
  v.drawn[k] |= 1 << pick
  return 4 * k + pick
}
export const canAnswer = (s: State, actor: number) =>
  !!s.voyage?.pending && (actor === 0 || actor === s.voyage.pending.actor)
export function canHelp(s: State, c: Tale) {
  return c.item < 0 ? s.cash >= c.cost : s.bag[c.item] + s.shelf[c.item] >= c.cost
}
export function canBuild(s: State, k: number) {
  const w = s.workshop,
    g = gifts[k],
    v = s.voyage
  return (
    !!g &&
    !!v &&
    !!w &&
    quarter(s.day) === k &&
    !built(s, k) &&
    v.stamps >= g.stamps &&
    s.cash >= g.cash &&
    w.stock[g.ware] - W.reserved(w, g.ware) >= g.n
  )
}
export function act(
  s: State,
  a: Action,
  actor: number,
  sky: number,
  goods: string[],
  use: (k: number, n: number) => void,
) {
  const v = s.voyage,
    i = a.i ?? -1,
    j = a.j ?? -1
  if (!v || !s.lanes || s.rail?.daily || a.at !== s.day) return
  switch (a.type) {
    case 'journey': {
      if (!available(s, i) || !L.validPack(s, actor, j)) return
      const k = i - 4,
        p = places[k],
        t = preview(s, i, sky)
      if (L.size(j) > 2) L.activate(s, actor, 1)
      s.energy--
      s.visited.push(i)
      s.lanes.trips++
      v.visits[k]++
      v.last = s.day
      const main = t.amount + 2 * Number(L.has(j, 0)),
        risky = L.has(j, 4)
      const extra = t.qty * Number(L.has(j, 1)) + t.extra + (risky && !t.bad ? t.bonus : 0)
      const money = t.cash * Number(L.has(j, 2)) - t.fee
      s.bag[t.item] += main
      s.bag[t.other] += extra
      s.cash += money
      const bits = [goods[t.item] + ' +' + main]
      if (extra) bits.push(goods[t.other] + ' +' + extra)
      if (t.fee) bits.push('路费 −' + t.fee)
      if (L.has(j, 2)) bits.push('钱币 +' + t.cash)
      const clue = L.has(j, 3) && !found(s, k)
      if (L.has(j, 3)) {
        v.stamps++
        v.clues |= 1 << k
        bits.push((clue ? p.find + ' · ' : '') + '邮票 +1')
      }
      if (risky && t.bad) {
        s.hp--
        bits.push('赶路遇险，店况 −1')
        if (!s.hp) s.mode = 'lost'
      }
      const summary = bits.join('，')
      if (s.hp) v.pending = { actor, day: s.day, place: i, card: draw(s, k), summary, clue }
      return p.name + ' · ' + summary
    }
    case 'respondRoad': {
      const e = v.pending
      if (!e || e.day !== s.day || i !== e.card || !canAnswer(s, actor) || ![0, 1, 2].includes(j)) return
      const story = tales[i]
      let msg = '留待下次相遇'
      if (j === 0) {
        if (!canHelp(s, story)) return
        if (story.item < 0) s.cash -= story.cost
        else use(story.item, story.cost)
        s.rep += 2
        v.helped++
        v.post.push({ day: s.day + 2, card: i })
        msg = story.give + '，口碑 +2 · 第 ' + (s.day + 2) + ' 天收回礼'
      } else if (j === 1) {
        s.cash += story.pay
        v.traded++
        msg = story.trade + '，钱币 +' + story.pay
      }
      v.decisions[i] = j
      delete v.pending
      return story.title + ' · ' + msg
    }
    case 'signal': {
      if (actor || !secret(v) || !endings[i]) return
      v.signal = i
      return endings[i].name + ' · ' + endings[i].effect
    }
    case 'lightRoad': {
      if (actor || !canBuild(s, i)) return
      const g = gifts[i]
      s.cash -= g.cash
      s.workshop!.stock[g.ware] -= g.n
      v.stamps -= g.stamps
      v.lights |= 1 << i
      return g.name + '已建成 · ' + g.perk
    }
  }
}
export function closeDay(s: State) {
  if (!s.voyage?.pending) return ''
  const { card } = s.voyage.pending
  delete s.voyage.pending
  s.voyage.decisions[card] = 2
  return ' 路过「' + tales[card].title + '」，留待下次相遇。'
}
export function morning(s: State, goods: string[]) {
  const v = s.voyage
  if (!v) return
  if ((s.day - 1) % 25 === 0 || s.day === v.start) {
    s.report += ' ' + season(s.day).name + '季 · ' + season(s.day).text
  }
  for (const p of places) if (s.day === p.day) s.report += ' 远行新地点 · ' + p.name + '已经开放。'
  for (const letter of v.post.filter((r) => r.day <= s.day)) {
    const c = tales[letter.card]
    s.bag[c.returnItem] += c.qty
    s.report += ' ' + c.result + goods[c.returnItem] + ' +' + c.qty + '。'
  }
  v.post = v.post.filter((r) => r.day > s.day)
}
