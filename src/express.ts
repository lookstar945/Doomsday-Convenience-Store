import type { State } from './rules.ts'
import { begin, type Album } from './lanes.ts'

export type Receipt = { start: number; boarded: number; reached: boolean }
export type Railway = {
  daily?: number
  start: number
  path: number[]
  boarded: number
  last: number
  votes: number[]
  gifted: boolean
  bought: number
  history: Receipt[]
}

// The schedule and every switch on the map depend only on the run seed, not the day of viewing.
export const timetable = [15, 29, 43, 57, 71, 85, 96]
export const nextStart = (day: number) =>
  timetable.find((d) => d >= day) ?? 110 + 14 * Math.max(0, Math.ceil((day - 110) / 14))
export const target = (start: number) => (start < 43 ? 8 : start < 71 ? 9 : 10)
export const tier = (start: number) => target(start) - 8
export const active = (s: State) => !!s.rail?.start && s.day >= s.rail.start && s.day < s.rail.start + 5
export const arrived = (s: State) => s.rail?.path.length === 4
export const met = (s: State) => arrived(s) && s.rail!.boarded >= target(s.rail!.start)
export const deadline = (s: State) => active(s) && s.day === s.rail!.start + 4
export const lateDamage = (s: State) =>
  deadline(s) && !met(s)
    ? 2 + tier(s.rail!.start) + (s.rail!.start >= 71 ? Math.min(2, 4 - s.rail!.path.length) : 0)
    : 0
export const openTrack = (s: State) => active(s) && !arrived(s) && s.rail!.last !== s.day
export const onTime = (s: State) =>
  active(s) && 4 - s.rail!.path.length <= s.rail!.start + 4 - s.day + Number(openTrack(s))
export const success = (r: Receipt) => r.reached && r.boarded >= target(r.start)
export const totalWins = (r: Railway) => r.history.filter(success).length
export const passengers = (r: Railway) =>
  r.history.reduce((sum, run) => sum + (run.reached ? run.boarded : 0), 0)

export function openDay(s: State) {
  const r = s.rail
  if (!r) return
  r.votes.fill(-1)
  r.gifted = false
  r.bought = 0
  if (nextStart(s.day) === s.day) {
    r.start = s.day
    r.path = []
    r.boarded = 0
    r.last = 0
  }
}
export function enable(s: State, album?: Album): State {
  if (s.rail) return s
  const state = begin(s, album)
  // Upgrades made midway through a service wait for the next full five-day window.
  const next = {
    ...state,
    rail: {
      start: 0,
      path: [],
      boarded: 0,
      last: 0,
      gifted: false,
      bought: 0,
      votes: [-1, -1, -1, -1],
      history: [],
    },
  }
  openDay(next)
  // Imported mid-day stock below quota has already consumed the first-purchase rebate.
  next.rail.bought = s.stock.reduce((mask, n, i) => (n < (i < 3 ? 3 : 2) ? mask | (1 << i) : mask), 0)
  return next
}
export function today(date = new Date()) {
  return Number(new Date(date.getTime() + 8 * 3600_000).toISOString().slice(0, 10).replaceAll('-', ''))
}
export function dateLabel(seed: number) {
  const d = String(seed)
  return d.slice(0, 4) + '.' + d.slice(4, 6) + '.' + d.slice(6)
}

// Only this one-shot scenario starts with a stocked shop. No campaign or album bonuses.
export function challenge(base: State) {
  const s = enable(base)
  s.day = 96
  s.rail!.daily = s.seed
  s.bag = [5, 5, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0]
  s.shelf = [2, 2, 2, ...Array(12).fill(0)]
  s.stock = s.bag.map((_, i) => (i < 3 ? 3 : 2))
  s.rep = 24
  s.cash = 48
  s.district = 2
  s.levels = [2, 2, 1, 1, 2]
  s.hired = [true, false, false]
  s.perks = [1, 6, 7, 9, 18, 20]
  s.total = 7
  s.energy = 3
  s.street = { ...s.street!, firstLetter: 101 }
  s.log = ['岚姐发来电报。五天走过四站，第 100 夜前，接回至少十户街坊。']
  openDay(s)
  return s
}

const stations = [
  ['松林哨', '守林人把松枝摆成了箭头，指向雪里那段旧道。'],
  ['白桦村', '阿婆裹好了自己的被子，还给邻居留了一床。'],
  ['鹿鸣坡', '来送行的那头小鹿，一路跑到坡顶才停下。'],
  ['石桥湾', '桥边的渔家早早把一排风灯点亮了。'],
  ['云岭镇', '最后一班轮渡刚靠岸，船夫也要搭车。'],
  ['雾凇湖', '湖面冻住了，孩子们在冰上画了一辆长长的车。'],
  ['风车谷', '磨坊主留了半袋面粉，说要到店里给大家做面条。'],
  ['旧书院', '林老师把大家的名字都写进了点名册。'],
  ['灯塔岬', '守塔人等了三十年，今晚头一回有人来接班。'],
  ['星河港', '风吹起蓝色的布帘，能听见码头上的口琴声。'],
  ['银杏街', '阿姨们抱着一筐热红薯，车厢里香极了。'],
  ['月台巷', '窗台的猫认出了车灯，叼着小猫跑下楼。'],
] as const

function dice(seed: number, start: number) {
  let x = (seed ^ Math.imul(start, 0x9e3779b9)) >>> 0
  return (n: number) => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0
    return (x >>> 10) % n
  }
}
export const connects = (a: number, b: number) => Math.abs((a % 3) - (b % 3)) <= 1
export type Stop = {
  id: number
  name: string
  tale: string
  homes: number
  cargo: number
  qty: number
  gift: number
  task: number
}
export function board(seed: number, start: number): Stop[] {
  const roll = dice(seed, start)
  const out: Stop[] = []
  const order = [0, 1, 2]
  const tasks = [roll(4), 4, 5, 6]
  for (let k = 3; k > 0; k--) {
    const j = roll(k + 1)
    ;[tasks[k], tasks[j]] = [tasks[j], tasks[k]]
  }
  let last = 1
  for (let col = 0; col < 4; col++) {
    // A ten-household route always exists, even if the train rolls two difficult switches.
    const best = col === 2 || last === 1 ? roll(3) : last === 0 ? roll(2) : 1 + roll(2)
    const second = (best + 1 + roll(2)) % 3
    last = best
    const offset = roll(3)
    const n = roll(3)
    ;[order[0], order[n]] = [order[n], order[0]]
    for (let row = 0; row < 3; row++) {
      const id = col * 3 + row
      const [name, tale] = stations[col * 3 + order[row]]
      const homes = row === best ? 3 : row === second ? 2 : 1
      const cargo = (offset + row) % 3
      const qty = homes === 1 ? 1 : homes + tier(start) + Number(homes === 3)
      out.push({
        id,
        name,
        tale,
        homes,
        cargo,
        qty,
        task: homes === 3 ? tasks[col] : -1,
        gift: (cargo + 1 + roll(2)) % 3,
      })
    }
  }
  return out
}
export function reachable(path: number[], id: number) {
  return (
    Number.isInteger(id) &&
    id >= 0 &&
    id < 12 &&
    Math.floor(id / 3) === path.length &&
    (!path.length || connects(path[path.length - 1], id))
  )
}
export function ceiling(stops: Stop[], path: number[]): number {
  const total = path.reduce((a, id) => a + stops[id].homes, 0)
  return path.length === 4
    ? total
    : Math.max(...stops.filter((n) => reachable(path, n.id)).map((n) => ceiling(stops, [...path, n.id])))
}
export function stamp(s: State, stop: Stop) {
  switch (stop.task) {
    case -1:
      return true
    case 4:
      return !!s.rail?.gifted
    case 5:
      return s.cat
    case 6:
      return s.sold >= 4
    default:
      return s.visited.includes(stop.task)
  }
}
export function quote(s: State, id: number) {
  const r = s.rail
  if (!r || !openTrack(s) || !reachable(r.path, id)) return
  const stop = board(s.seed, r.start)[id]
  const { cargo, qty, homes } = stop
  const owned = s.bag[cargo] + s.shelf[cargo]
  const rate = 6 + tier(r.start) * 3
  const fee = Math.max(0, homes - s.sold) * rate
  const gift = homes === 1 ? 3 : homes === 2 ? 1 : 0
  return { stop, owned, fee, rate, gift, can: owned >= qty && s.cash >= fee && stamp(s, stop) }
}
export function ride(s: State, id: number, consume: (i: number, n: number) => void, goods: string[]) {
  const q = quote(s, id)
  if (!q?.can) return
  const r = s.rail!
  const { name, cargo, qty, homes, gift } = q.stop
  consume(cargo, qty)
  s.cash -= q.fee
  s.bag[gift] += q.gift
  r.boarded += homes
  r.last = s.day
  r.path.push(id)
  r.votes.fill(-1)
  let msg =
    name +
    ' · 接到 ' +
    homes +
    ' 户，' +
    goods[cargo] +
    ' −' +
    qty +
    (q.fee ? '，车费 −' + q.fee + ' 币' : '，免车费') +
    (q.gift ? '，' + goods[gift] + ' +' + q.gift : '')
  if (met(s)) {
    s.rep += r.boarded
    s.hp = Math.min(6, s.hp + 2)
    msg += '。抵达灯火街，口碑 +' + r.boarded + '，修复 2 点店况（上限 6）'
  }
  return msg
}

export function heating(s: State) {
  if (!active(s) || met(s)) return [0, 0, 0]
  const tierNow = tier(s.rail!.start)
  const extra = s.rail!.daily ? [1, 1, 0] : [0, 1, 0]
  extra[(((s.day + s.seed) % 3) + 3) % 3] += tierNow
  if (tierNow === 2 && s.rail!.daily) extra[2]++
  return extra
}
export function closeDay(s: State) {
  const r = s.rail
  if (!r || !deadline(s)) return ''
  const loss = lateDamage(s)
  r.history.push({ start: r.start, boarded: r.boarded, reached: arrived(s) })
  return (
    ' 专列' +
    (arrived(s) ? '接回 ' + r.boarded + ' 户' : '未到站') +
    (loss ? '，安置街坊消耗 ' + loss + ' 点店况。' : '，全员安顿。')
  )
}

export function score(s: State) {
  const r = s.rail!
  const cleared = s.mode === 'won' && met(s)
  return (
    (cleared ? 1000 : 0) +
    (arrived(s) ? r.boarded * 100 : r.boarded * 25) +
    s.hp * 25 +
    s.sales * 5 +
    (cleared && r.last === r.start + 3 ? 100 : 0)
  )
}
export function result(s: State) {
  const r = s.rail!
  if (!s.hp) return '炉火熄灭'
  if (!arrived(s)) return '风雪滞留'
  if (!met(s)) return '未达接站目标'
  if (r.boarded === 12) return '满载而归'
  if (r.last === r.start + 3) return '踏雪先归'
  return '平安到站'
}
