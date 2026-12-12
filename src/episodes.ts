import type { State } from './rules'

export type ChapterLog = {
  start: number
  oldDay: number
  draws: number
  records: Record<string, { day: number; pick: number; found: boolean }>
}
type Resource = '罐头' | '净水' | '零件' | '钱币' | '口碑' | '店况'
type Amounts = Partial<Record<Resource, number>>
type Ending = { line: string; gain: Amounts; effect?: string }
type Choice = { label: string; pay: Amounts; end: Ending }
export type Episode = {
  id: string
  day: number
  who: number
  nick: string
  title: string
  ask: string
  place: number
  task: string
  missed: Ending
  choices: Choice[]
}
const ending = (line: string, gain: Amounts, effect?: string): Ending => ({ line, gain, effect })
const choice = (label: string, pay: Amounts, end: Ending): Choice => ({ label, pay, end })
export const episodes: Episode[] = [
  {
    id: 'garden',
    day: 2,
    who: 2,
    nick: '阿禾',
    title: '屋顶那抹绿',
    ask: '我把最后七粒番茄籽种在搪瓷盆里了。要是能给它们撑起遮阳布，往后咱们就有菜吃。',
    place: 1,
    task: '把遮阳布系在菜架上',
    choices: [
      choice(
        '救下菜苗',
        { 净水: 1 },
        ending(
          '七粒，全冒芽了！隔三天我就送一篮菜来，第一篮我先给你装好了。',
          { 罐头: 2 },
          '此后每 3 天送来 1 份罐头',
        ),
      ),
      choice('换一篮存粮', { 钱币: 7 }, ending('我把去年的番茄酱全装好了，空瓶子记得还我。', { 罐头: 3 })),
      choice('借她窗台', {}, ending('窗台上居然也活了一棵。这是第一颗，留给你。', { 罐头: 1 })),
    ],
    missed: ending('布没赶上，幸好墙角阴凉，还剩两株能往屋里搬。', { 口碑: 1 }),
  },
  {
    id: 'mail',
    day: 3,
    who: 7,
    nick: '小齐',
    title: '查无此人',
    ask: '这封信寄给「末班车上唱歌的人」。站牌都拆了，只有车站的旧排班表还认得他。',
    place: 0,
    task: '翻找盖着蓝章的排班表',
    choices: [
      choice(
        '替他寻人',
        { 罐头: 1 },
        ending(
          '找着了！他叫阿弦，搬到河对岸了。车站说，愿意帮我们留一格寄存柜。',
          { 钱币: 8 },
          '以后探索旧车站多得 3 币，下场暴雨当天收到 2 枚零件',
        ),
      ),
      choice(
        '登寻人启事',
        { 钱币: 5 },
        ending('整条街都在哼那首歌，还没找到人，倒有三家人来帮我送信。', { 口碑: 4, 零件: 1 }),
      ),
      choice('寄存在柜台', {}, ending('我刻了枚小木章，盖个「等」字吧。有些信得慢慢送。', { 零件: 1 })),
    ],
    missed: ending('末班车已经开走了。我把信封压平了，留给下趟车。', { 口碑: 1 }),
  },
  {
    id: 'merchant',
    day: 4,
    who: 8,
    nick: '沈墨',
    title: '紫呢帽的客人',
    ask: '箱子里是一盏老矿灯，能不能亮就看修车厂还有没有那一圈铜线。我有两只箱子，你挑。',
    place: 3,
    task: '在工具柜里找铜线',
    choices: [
      choice(
        '押一盏旧灯',
        { 钱币: 12 },
        ending(
          '你看，转一下手柄就有光！以后摸黑翻箱子，心里也有底了。',
          { 零件: 2 },
          '获得手摇灯，深入探索风险降低 10 个百分点',
        ),
      ),
      choice(
        '要密封补给箱',
        { 钱币: 12 },
        ending('箱子开得费劲吧？好东西得封得牢。', { 罐头: 2, 净水: 2 }),
      ),
      choice('只听路上的事', {}, ending('天要变了。记住，窗户最响的地方不一定漏雨。', { 口碑: 1 })),
    ],
    missed: ending('线没找到，灯就拆开当零件吧。下回买之前，先看看自己有没有空。', { 零件: 1 }),
  },
  {
    id: 'kitten',
    day: 5,
    who: 6,
    nick: '陈姨',
    title: '橘子带路',
    ask: '橘子叼着我的毛线往水塔跑，管子里头有小猫在叫。那小家伙跟一块煤球似的。',
    place: 2,
    task: '跟着毛线把煤球抱出来',
    choices: [
      choice(
        '接它回店',
        { 罐头: 1 },
        ending(
          '听，两个呼噜声！煤球喜欢睡在橘子旁边，你就让它留下吧。',
          { 口碑: 2 },
          '煤球住进店里，以后喂猫额外获得 1 点口碑',
        ),
      ),
      choice(
        '给陈姨做猫窝',
        { 零件: 1 },
        ending('它住我家了，那块旧毛毯成了它的床。空出来的纸箱给你。', { 罐头: 2, 口碑: 2 }),
      ),
      choice('请邻居一起找', {}, ending('卖面的小铺先找到它了，一见面就冲着人家打喷嚏。', { 口碑: 1 })),
    ],
    missed: ending('没等到你，不过水塔师傅已把小家伙送去面馆了。这罐吃的还给你。', { 罐头: 1 }),
  },
  {
    id: 'storm',
    day: 7,
    who: 4,
    nick: '阿宁',
    title: '雨夜的一盏灯',
    ask: '巷子里的灯全灭了。外头有人找不到家，咱们是点亮水塔那盏灯，还是在店里搭个避雨角？',
    place: 2,
    task: '把指路灯挂在水塔入口',
    choices: [
      choice(
        '点亮指路灯',
        { 零件: 1 },
        ending(
          '我沿着光送大家回了家。你瞧，街坊把店门口的积水沟也清了。',
          { 口碑: 4, 店况: 1 },
          '下场暴雨冲击 −1',
        ),
      ),
      choice(
        '借出避雨角',
        { 罐头: 1, 净水: 1 },
        ending('没一个人淋着雨。大伙留下这盒钉子，说要帮你把屋顶补好。', { 零件: 3, 店况: 2 }),
      ),
      choice('先守住小店', {}, ending('门缝里那点光就够了，我记住了回来的路。', { 净水: 1 })),
    ],
    missed: ending('指路灯没挂成。我把铜丝拆下来还你，街坊们已经结伴回去了。', { 零件: 1 }),
  },
  {
    id: 'bus',
    day: 12,
    who: 10,
    nick: '岚姐',
    title: '末班车的座位',
    ask: '公交车后排还留着一个空位。是带腿脚不便的老人去看女儿，还是替店里多带一袋东西？',
    place: 0,
    task: '陪老人上车，记下返程站名',
    choices: [
      choice(
        '把座位留给人',
        { 净水: 2 },
        ending(
          '老人终于见到了女儿。我替你留了张月票，趁天亮多跑一趟。',
          { 口碑: 3 },
          '回访当天额外获得 1 次探索',
        ),
      ),
      choice('托运材料', { 钱币: 15 }, ending('一路上叮当响，原来托运的是整整一箱螺母。', { 零件: 4 })),
      choice('留给下一站', {}, ending('下一站上来个提着水壶的孩子，给全车人唱了一路歌。', { 口碑: 1 })),
    ],
    missed: ending('没赶上最后一班，老人改搭了明天的顺风车。水放在站里了。', { 净水: 1 }),
  },
  {
    id: 'radio',
    day: 19,
    who: 11,
    nick: '圆圆',
    title: '失真的点歌台',
    ask: '今晚想播一首歌。把天线架上屋顶，河对岸也能听见。万一不行，我们就守着收音机唱。',
    place: 1,
    task: '把天线接到屋顶的旧支架',
    choices: [
      choice(
        '接通两岸',
        { 零件: 2 },
        ending(
          '你听，是那首末班车上的歌！播完之后，整条街都在问小店几点开门。',
          { 口碑: 3 },
          '回访当天额外招来 1 位客人',
        ),
      ),
      choice(
        '录一段店铺广告',
        { 钱币: 9 },
        ending('你紧张得连店名都念了两遍。倒好，听众都记住了。', { 钱币: 16, 口碑: 1 }),
      ),
      choice('把歌留给夜班', {}, ending('那天晚上每个值班室都亮着一盏小灯。', { 口碑: 1 })),
    ],
    missed: ending('只有沙沙声。我们干脆拆了旧天线，留一段线给你。', { 零件: 1 }),
  },
  {
    id: 'coat',
    day: 32,
    who: 14,
    nick: '秦姨',
    title: '补丁里的地图',
    ask: '我在一件旧外套夹层里摸到半张地图，另一半好像缝进了汽修厂的工装。你敢信？',
    place: 3,
    task: '在更衣柜里对上两半地图',
    choices: [
      choice(
        '把图拼起来',
        { 钱币: 14 },
        ending(
          '图上画的原来是个小仓库。扳手还在原来的架子上，一把都没少。',
          { 零件: 3 },
          '以后探索修车厂多得 1 枚零件',
        ),
      ),
      choice(
        '改成防雨斗篷',
        { 零件: 2 },
        ending('斗篷一抖就干，剩下的布正够补上店里的窗缝。', { 店况: 3, 口碑: 2 }),
      ),
      choice('先找衣服主人', {}, ending('主人认出了袖口上那颗扣子，托我给你捎点谢礼。', { 钱币: 5 })),
    ],
    missed: ending('图纸泡皱了。幸好这布料还能裁一副袖套。', { 口碑: 1 }),
  },
  {
    id: 'lantern',
    day: 52,
    who: 19,
    nick: '许伯',
    title: '留一盏给晚归的人',
    ask: '灯笼写什么字呢？有人说写「福」，我想写「家」。车站的长椅下还藏着从前那盏灯的骨架。',
    place: 0,
    task: '取回老街第一盏灯的竹骨',
    choices: [
      choice(
        '点亮归家路',
        { 零件: 3, 钱币: 12 },
        ending(
          '一盏接着一盏，河对岸也亮起来了。你看，晚归的人正沿着光往这儿走。',
          { 口碑: 5 },
          '此后每天多来 1 位顾客',
        ),
      ),
      choice(
        '摆一桌团圆饭',
        { 罐头: 3 },
        ending('我们从夜里一直吃到天亮，这些份子钱留给你买明天的粮。', { 钱币: 38, 店况: 2 }),
      ),
      choice('写一个家字', {}, ending('挂在门口就好，经过的人都会抬头看一眼。', { 口碑: 2 })),
    ],
    missed: ending('竹骨没找到，咱们就用纸折一只小船，把心愿放进河里。', { 口碑: 2 }),
  },
]

// A chapter is offered on its date and gets two weekly retries. New chapters
// take precedence over a retry. Everyone returns exactly two mornings later.
export const legacyDay = (s: State) => !s.street?.book || s.day <= s.street.book.oldDay
export function invitation(s: State) {
  const book = s.street?.book
  if (!book || legacyDay(s) || s.eventDone) return
  if (!s.street?.clock && s.day >= s.street!.firstLetter && (s.day - s.street!.firstLetter) % 7 === 0)
    return
  for (const wait of [0, 7, 14]) {
    const p = episodes.find((p) => s.day === book.start + p.day - 1 + wait && !book.records[p.id])
    if (p) return p
  }
}
export const record = (s: State, id: string) => s.street?.book?.records[id]
export function isDone(s: State, id: string) {
  const r = record(s, id)
  return !!r && r.pick === 0 && r.found && s.day >= r.day + 2
}
export function pending(s: State) {
  return episodes.filter((p) => {
    const r = record(s, p.id)
    return r && s.day < r.day + 2
  })
}
export function errands(s: State, place?: number) {
  return pending(s).filter((p) => {
    const r = record(s, p.id)!
    return r.pick === 0 && !r.found && (place === undefined || place === p.place)
  })
}
export function taskVisit(s: State, place: number) {
  const tasks = errands(s, place)
  for (const p of tasks) record(s, p.id)!.found = true
  return tasks.length ? ' · 办妥了' + tasks.map((p) => '「' + p.title + '」').join('、') : ''
}
export function result(s: State, p: Episode) {
  const r = record(s, p.id)!
  return r.pick === 0 && !r.found ? p.missed : p.choices[r.pick].end
}
export function guest(s: State) {
  return episodes.find((p) => record(s, p.id)?.day === s.day - 2)
}
export function reservedGuests(s: State) {
  const away = new Set<number>()
  const today = invitation(s)
  if (today) away.add(today.who)
  for (const p of episodes) {
    const r = record(s, p.id)
    if (r && s.day <= r.day + 2) away.add(p.who)
  }
  return away
}
export function chapterHint(s: State, p: Episode) {
  const r = record(s, p.id)!
  const action = p.choices[r.pick].label
  if (r.day + 2 <= s.day) return action + ' · ' + outcome(result(s, p))
  const when = '第 ' + (r.day + 2) + ' 天回访'
  return action + ' · ' + (r.pick !== 0 ? '' : r.found ? '差事已办妥，' : '还要去一趟，') + when
}
export const textOf = (a: Amounts, minus = false) =>
  Object.entries(a)
    .map(([key, n]) => key + (minus ? ' −' : ' +') + n + (key === '店况' ? '（上限 6）' : ''))
    .join('，')
export const outcome = (end: Ending) => textOf(end.gain) + (end.effect ? '。' + end.effect : '')
export function enough(s: State, pay: Amounts) {
  return (
    s.cash >= (pay.钱币 || 0) &&
    [pay.罐头, pay.净水, pay.零件].every((n, i) => s.shelf[i] + s.bag[i] >= (n || 0))
  )
}
export function accept(s: State, p: Episode, pick: number, consume: (i: number, n: number) => void) {
  const choice = p.choices[pick]
  if (!s.street?.book || !choice || !enough(s, choice.pay)) return false
  const pay = choice.pay
  s.cash -= pay.钱币 || 0
  ;[pay.罐头, pay.净水, pay.零件].forEach((n, i) => {
    if (n) consume(i, n)
  })
  s.street.book.records[p.id] = { day: s.day, pick, found: pick === 0 && s.visited.includes(p.place) }
  s.eventDone = true
  return true
}
export function routeBonus(s: State, id: string) {
  return isDone(s, id) && record(s, id)!.day + 2 === s.day
}
export function extraCustomer(s: State) {
  return Number(isDone(s, 'lantern')) + Number(routeBonus(s, 'radio'))
}
export function stormGuard(s: State) {
  const r = record(s, 'storm')
  return Number((r && isDone(s, 'storm') && s.day === Math.ceil((r.day + 2) / 7) * 7) || false)
}
export function morningGifts(s: State) {
  const p = guest(s)
  const receipts: string[] = []
  if (p) {
    const end = result(s, p)
    const g = end.gain
    s.cash += g.钱币 || 0
    s.hp = Math.min(6, s.hp + (g.店况 || 0))
    s.rep += g.口碑 || 0
    s.bag[0] += g.罐头 || 0
    s.bag[1] += g.净水 || 0
    s.bag[2] += g.零件 || 0
    receipts.push(p.nick + '回访 · ' + outcome(end))
  }
  const harvest = record(s, 'garden')
  if (harvest && isDone(s, 'garden') && s.day > harvest.day + 2 && (s.day - harvest.day - 2) % 3 === 0) {
    s.bag[0]++
    receipts.push('阿禾捎来罐头 +1')
  }
  const lost = record(s, 'mail')
  if (lost && isDone(s, 'mail') && s.day === Math.ceil((lost.day + 2) / 7) * 7) {
    s.bag[2] += 2
    receipts.push('阿弦托小齐送来零件 +2')
  }
  for (const text of receipts) s.log.unshift('第 ' + s.day + ' 天 · ' + text)
  return receipts.slice(p ? 1 : 0)
}
