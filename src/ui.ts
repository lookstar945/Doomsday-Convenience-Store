import * as R from './rules'
import * as L from './lanes'
import type { Draft } from './world'
import type { Expedition } from './field'
import * as X from './express'
import * as Rail from './dispatch'
import * as Bazaar from './bazaar'
import * as V from './voyage'
import * as S from './seasons'
import * as Atlas from './atlas'
import * as Fair from './fair'
import * as Festival from './festival'
import * as F from './carnival'
import { carnivalMode, releaseMode } from './art'
import * as Y from './year'
import * as Book from './yearbook'
import { premium } from './workshop'
import { box, btn, icon, square } from './controls'
export { btn, icon } from './controls'
const lanesMode = expressMode || import.meta.env.MODE === 'lanes'
const streetMode = lanesMode || import.meta.env.MODE === 'stories'
import * as street from './street'
import * as C from './episodes'
import { muted } from './sound'
import type { Peer } from './world'
import { slots } from './decor'
import {
  art,
  expressMode,
  workshopMode,
  voyageMode,
  guildMode,
  rank,
  rankNames,
  thresholds,
  points,
  portrait,
  staff,
  customer,
} from './art'
export type View = {
  archive: Y.Archive
  training: boolean
  charm: number
  s?: R.State
  modal: string
  fromGuild?: boolean
  sponsor?: number
  counter?: number
  offset: number
  zone: number
  pins: number
  recipe?: number
  tab: number
  where: number
  code: string
  id: number
  peers: Peer[]
  seats: { id: number; name: string }[]
  daily?: R.State
  best: number
  saved?: R.State
  manual?: R.State
  connected: boolean
  lastRoom: string
  name: string
  storage: boolean
  placing: number
  tip: string
  online: boolean
  album: L.Album
  outing?: Expedition
  draft?: Draft
  legacy?: R.State
}
const sound = () => square('sound', muted ? 'mute' : 'audio', muted ? '开启声音' : '关闭声音')
const tools = () => `<div class="tools">${sound()}${square('fullscreen', 'expand', '全屏')}</div>`
const clock = (s: R.State) =>
  String(8 + Math.floor((12 * s.step) / s.total)).padStart(2, '0') +
  ':' +
  String(Math.floor((720 * s.step) / s.total) % 60).padStart(2, '0')
const day = (d: number) => `第 ${d} 天`
const amount = (i: number, n: number | string) =>
  `<b class="amount">${icon(i === 3 ? 'coin' : R.icons[i])}${n}</b>`
const resource = (pic: string, val: string | number, name: string) =>
  `<span title="${name}">${icon(pic)}<small>${name}</small><b>${val}</b></span>`
const isHost = (v: View) => !v.code || v.id === 0

const weatherIcon = (s: R.State) => ['sun', 'rain', 'sun', 'wind', 'snow', 'rain', 'wind', 'snow'][R.sky(s)]
export function title(v: View) {
  return `<div class="shade"></div><div class="title-tools">${releaseMode ? Book.badge(v) : ''}${tools()}</div>
 <main id="title"><div class="eyebrow"><i></i>${releaseMode ? '灯 火 街　·　万 家 灯 火' : carnivalMode ? '灯 火 街　·　灯 火 狂 欢 节' : guildMode ? '灯 火 街　·　长 街 商 会' : voyageMode ? '灯 火 街　·　四 季 远 行' : workshopMode ? '灯 火 街　·　灯 火 工 坊' : expressMode ? '灯 火 街　·　雪 夜 专 列' : '灯 火 街 生 存 手 记'}<i></i></div>
 <h1>末日<em>小卖部</em></h1><p>${releaseMode ? '从一间小店，到一条不熄灯的街。' : carnivalMode ? '今晚开摊，给整条街添一盏灯。' : guildMode ? '三条街，五个夜晚，谁家最热闹？' : voyageMode ? '渡过桃溪，去山顶听一封信。' : workshopMode ? '灶上留一碗汤，街上多一盏灯。' : expressMode ? '留一盏灯，等最后一班车。' : '世界已经停摆，我的小店依然营业。'}</p>
 <div class="menu">
 ${v.saved ? btn('continue', `继续营业 <small>第 ${v.saved.day} 天</small>`, 'play', 'gold') : ''}
 ${btn(v.saved ? 'confirmNew' : 'new', v.saved ? '新开一家店' : '开始营业', v.saved ? 'plus' : 'play', v.saved ? '' : 'gold')}
 ${expressMode ? btn('dailyMenu', '雪夜专列 <small>每日挑战</small>', 'train', 'winter') : ''}
 ${btn('lobby', '好友联机 <small>2–4 人</small>', 'users')}
 ${btn('help', '店主手册', 'book')}
 ${lanesMode && v.legacy && !v.saved ? btn('importStory', '复制 ' + (v.legacy.carnival ? '0.9' : v.legacy.guild ? '0.8' : v.legacy.voyage ? '0.7' : v.legacy.workshop ? '0.6' : v.legacy.rail ? '0.5' : v.legacy.lanes ? '0.4' : '0.3') + ' 进度 <small>第 ' + v.legacy.day + ' 天</small>', 'save') : ''}
 </div></main><footer><span>${icon('save')} ${v.storage ? '本地存档' : '临时模式 · 无法保存'}</span><span>灯火街　/　${releaseMode ? '万家灯火 1.0' : carnivalMode ? '灯火狂欢节 0.9 先行版' : guildMode ? '长街商会 0.8 先行版' : voyageMode ? '四季远行 0.7 先行版' : workshopMode ? '灯火工坊 0.6 先行版' : expressMode ? '雪夜专列 0.5 先行版' : lanesMode ? '街巷寻宝 0.4 先行版' : streetMode ? '人情冷暖 0.3 先行版' : '试玩版 0.2'}</span></footer>`
}
export function hud(v: View) {
  const s = v.s!
  const dest = R.offer(s),
    ready = s.step < s.total
  const warn = R.damage(s) > 0
  const primary = ready ? 'deal' : s.energy ? 'map' : 'night'
  const inStock = s.shelf[dest.item] >= dest.qty
  const canSell = inStock && R.count(s, dest.item) - dest.qty >= (R.need(s)[dest.item] ?? 0)
  const quick = street.atCounter(s)
    ? ''
    : ready && (canSell || (!inStock && s.bag[dest.item] > 0))
      ? btn('quick', canSell ? '直接成交' : '补货 1 件', canSell ? 'coin' : 'plus', 'quick')
      : ''
  const hint = street.atCounter(s)
    ? returningName(s) + '回来了，去柜台听听'
    : ready
      ? `${R.people[dest.who]}想买 ${R.goods[dest.item]} × ${dest.qty}`
      : s.energy
        ? '客人走完了，还能去街区找物资。'
        : '今天辛苦了，检查过夜物资吧。'
  return `<header><div class="clock panel">${icon(weatherIcon(s))}<div><strong>${s.voyage ? '<i class="season-mini" style="color:' + S.season(s.day).color + '">' + S.season(s.day).name + '</i> ' : ''}${day(s.day)}</strong><small>${clock(s)}　${R.weather[R.sky(s)]}</small></div></div>
 <div class="stats panel">${resource('coin', s.cash, '钱币')}${R.goods
   .slice(0, 3)
   .map((g, i) => resource(R.icons[i], R.count(s, i), g))
   .join('')}${resource('heart', s.hp + '/6', '店况')}${resource('star', s.rep, '口碑')}</div>
 <div class="tools">${s.year ? Book.badge(v) : ''}${v.code ? btn('seats', v.peers.length + '/4', 'users', 'online') : ''}${sound()}${square('pause', 'pause', '暂停与存档')}</div></header>
 <div class="goalbar">${btn('journal', `<span>${rankNames[rank(s) - 1]}<small>店铺等级 ${rank(s)} / 5</small></span>`, 'lamp', 'mini shop-rank')}${Festival.badge(s)}${Fair.badge(s)}${s.workshop ? Bazaar.badge(s) : btn('help', '手册', 'book', 'mini')}${Atlas.badge(s)}${storyButton(s)}${s.lanes ? btn('interior', '装修', 'furn1', 'mini decorate') + btn('album:0', '收藏', 'star', 'mini scrapbook') : ''}</div>
 ${s.lanes ? streetNotice(v) : ''}${s.year ? Book.tip(v) : ''}
 <div class="foot">
 <div class="ribbon">${btn(primary, `<span>${s.step}/${s.total}</span> ${hint}${icon('right')}`, '', 'hint')}
 ${quick}${btn(
   'night',
   `今晚 ${R.need(s)
     .map((n, i) => (n ? amount(i, n) : ''))
     .join('')}${warn ? '　店况 −' + R.damage(s) : ''}`,
   '',
   warn ? 'hint danger' : 'hint',
 )}</div>
 <nav>${[
   ['deal', '接待', 'shop'],
   ['stock', '货架', 'box'],
   ['map', '探索', 'map'],
   ['build', '建设', 'hammer'],
   ['crew', '伙伴', 'users'],
   ['journal', '日志', 'book'],
   ['night', '收摊', 'moon'],
 ]
   .map(([id, name, pic], i) =>
     btn(
       id,
       `<span>${name}</span>${id === 'map' ? '<small>' + s.energy + '</small>' : ''}<kbd>${i === 0 ? 'E' : i}</kbd>`,
       pic,
       (primary === id ? 'gold ' : '') + (id === 'night' ? 'closing' : ''),
     ),
   )
   .join('')}</nav>
 </div>`
}
function mark(id: string, x: number, y: number, label: string, pic: string, cls = '') {
  return `<div class="mark ${cls}" style="left:${x / 16}%;top:${y / 9}%">${btn(id, label, pic)}</div>`
}
export function marks(v: View) {
  const s = v.s!,
    o = R.offer(s)
  if (v.placing >= 0)
    return slots
      .map(([x, y], i) => (L.blocks(s, i) ? '' : mark('place:' + i, x, y, '', 'plus', 'socket')))
      .join('')
  const sale = s.step < s.total
  return (
    mark('stock', 448, 247, '货架', 'box') +
    mark('build', 1260, 212, '工作台', 'hammer') +
    (!s.eventDone ? mark('event', 809, 195, street.letterTitle(s), 'mail', 'event') : '') +
    (sale
      ? mark(
          'deal',
          1018,
          405,
          street.atCounter(s)
            ? '<b>' + returningName(s) + '回来了</b>'
            : `<b>${R.goods[o.item]} ×${o.qty}</b><span>${icon('coin')}${o.price + (L.working(s, v.id, 0) ? 5 : 0)}</span>`,
          street.atCounter(s) ? 'mail' : R.icons[o.item],
          'sale',
        )
      : mark('night', 1150, 502, '今日打烊', 'moon')) +
    mark('map', 520, 635, '出门探索', 'map', 'exit')
  )
}
export function mapView(v: View) {
  const s = v.s!
  const xy = [
    [24, 25],
    [73, 22],
    [23, 71],
    [77, 71],
  ]
  return (
    `<div class="maphead panel">${btn('close', '回店', 'back')}<b>灯火街</b><span>${icon('bolt')} 探索 ${s.energy} / ${R.energy(s)}</span></div><div class="paths"><svg viewBox="0 0 1000 562" preserveAspectRatio="none">${xy.map(([x, y], i) => `<path class="${s.visited.includes(i) ? 'walked' : ''}" d="M 500 330 Q ${x * 10} 318 ${x * 10} ${y * 5.62}"/>`).join('')}</svg>` +
    xy
      .map(([x, y], i) => {
        const t = R.trip(s, i),
          seen = s.visited.includes(i),
          crisis = L.crisis(s),
          there = v.peers.some((p) => p.id !== v.id && p.away === i)
        return `<div class="pin" style="left:${x}%;top:${y}%">${btn('visit:' + i, `<span>${C.errands(s, i).length ? '<b class="quest-flag">委托</b>' : crisis && !crisis.done && crisis.paths.includes(i) && !L.has(crisis.found, i) ? '<b class="quest-flag">求助</b>' : ''}${R.places[i]}<small>${seen ? '已搜过' : there ? '队友搜索中' : R.goods[t.item] + ' ×' + t.amount + (i === 0 ? ' ＋' + t.cash + ' 币' : '')}</small></span>`, seen ? 'check' : R.icons[t.item], seen ? '' : 'gold', seen || !s.energy)}</div>`
      })
      .join('') +
    Atlas.mapLink(s) +
    `</div><div class="mapfoot">${!s.energy ? '今天走累了，明天再来吧。' : C.errands(s).length ? '标有委托的地点能顺路办事。' : R.featured(s) ? R.places[R.featured(s)!.place] + '有热销品 · ' + R.goods[R.featured(s)!.item] : '选一个地点探索，每次消耗 1 次机会。'}</div>`
  )
}
const row = (lead: string, end = '', cls = '') => `<div class="row ${cls}"><div>${lead}</div>${end}</div>`
const desc = (name: string, text: string) => `<strong>${name}</strong><small>${text}</small>`
const note = (html: string, cls = '') => `<p class="note ${cls}">${html}</p>`
const actions = (...btns: string[]) => `<div class="actions">${btns.join('')}</div>`
const tabs = (n: number, names: string[]) =>
  `<div class="tabs">${names.map((t, i) => btn('tab:' + i, t, '', n === i ? 'active' : '')).join('')}</div>`
const back = () => btn('close', '返回', 'back')
const signed = (n: number) => (n > 0 ? '+' + n : String(n))
const bond = (s: R.State, who: number) => '好感 ' + signed(street.trust(s, who))
function marketBanner(s: R.State) {
  const f = R.featured(s)
  if (!f) return ''
  const daypart = s.step < 2 ? '第二位客人会买' : '本日热销'
  const track = s.visited.includes(f.place)
    ? '已从' + R.places[f.place] + '带回 ' + f.qty + ' 件'
    : '去' + R.places[f.place] + '可带回 ' + f.qty + ' 件'
  return `<div class="market-banner">${icon(R.icons[f.item])}<div><b>${R.goods[f.item]} · 每件多卖 3 币</b><small>${daypart}，${track}</small></div></div>`
}
function supply(s: R.State, tab: number) {
  const f = R.featured(s)
  const o = R.offer(s)
  const unlocked = s.bag.length
  const next = R.unlockDay(unlocked)
  const hint = next
    ? '第 ' + next + ' 天解锁' + R.goods.slice(unlocked, unlocked + 3).join('、')
    : '全部 15 种商品已到货'
  const entries = R.goods.map((name, i) => ({ name, i })).filter((row) => R.shelfTab(row.i) === tab)
  entries.sort(
    (a, b) =>
      (s.step < s.total ? Number(b.i === o.item) - Number(a.i === o.item) : 0) ||
      Number(b.i === f?.item) - Number(a.i === f?.item),
  )
  return (
    tabs(tab, ['过夜物资', '日用品', '珍品']) +
    Bazaar.news(s) +
    (tab === 0 ? Fair.stock(s) + Bazaar.freight(s) : '') +
    (X.active(s) && tab === 0
      ? note(
          s.sold >= 4
            ? '专列加单已到账 · 今日每种过夜物资多 2 份进货额度。'
            : '专列加单 · 再成交 ' + (4 - s.sold) + ' 单，今日每种过夜物资可多进 2 份。',
        )
      : '') +
    (f ? marketBanner(s) : note('每种可上架 ' + R.capacity(s) + ' 件。进货先入库，上架后才可出售。')) +
    entries
      .filter(({ i }) => i < unlocked)
      .map(({ i, name }) => {
        const n = s.shelf[i],
          max = R.capacity(s),
          cost = R.buyPrice(s, i)
        const active = s.step < s.total && i === o.item
        const info = active ? '本单 ×' + o.qty : i === f?.item ? '热销' : '可进 ' + s.stock[i]
        return `<div class="ware${active ? ' ordered' : ''}"><div class="ware-label">${icon(R.icons[i])}<b>${name}</b><span>${info}</span><small>仓 ${s.bag[i]}　架 ${n}/${max}</small></div>${actions(
          btn('take:' + i, '下架', 'minus', '', !n),
          btn('stock:' + i, '上架', 'plus', '', !s.bag[i] || n >= max),
          btn(
            'buy:' + i,
            s.stock[i] ? '进货 ' + cost + ' 币' : '已售罄',
            'coin',
            'gold',
            !s.stock[i] || s.cash < cost,
          ),
        )}</div>`
      })
      .join('') +
    (entries.some(({ i }) => i >= unlocked)
      ? '<div class="new-goods">' +
        entries
          .filter(({ i }) => i >= unlocked)
          .map(
            ({ i, name }) =>
              `<span>${icon(R.icons[i])}${name}<small>第 ${R.unlockDay(i)} 天</small></span>`,
          )
          .join('') +
        '</div>'
      : '') +
    note(hint) +
    actions(btn('deal', '返回接待', 'shop', '', s.step >= s.total), btn('close', '完成', 'check', 'gold'))
  )
}
function weatherNote(s: R.State, days: number) {
  const w = days ? R.tomorrow(s) : R.sky(s)
  return s.street
    ? `<div class="forecast"><b>${days ? '明日' : '今日'} · ${R.weather[w]}</b> ${days ? R.forecast[w].replace('今晚', '明晚') : R.forecast[w]}</div>`
    : ''
}

function chapterLetter(s: R.State, p: C.Episode) {
  const visited = s.visited.includes(p.place)
  const destination = R.places[p.place]
  return box(
    p.title,
    'mail',
    quote(p.who, p.ask) +
      `<div class="chapter-banner">${p.nick}的委托 <b>第 ${s.day + 2} 天回访</b></div>` +
      p.choices
        .map((c, i) => {
          const can = C.enough(s, c.pay)
          const cost = C.textOf(c.pay, true) || '不消耗物资'
          const goal =
            i === 0
              ? visited
                ? '已到过' + destination + '，接下就能完成'
                : '明晚收摊前去' + destination + '，' + p.task
              : ''
          const risk = R.need(s).some((n, k) => {
            const cost = [c.pay.罐头, c.pay.净水, c.pay.零件][k] || 0
            return cost > 0 && R.count(s, k) - cost < n
          })
          const trade = C.outcome(c.end)
          return row(
            desc(c.label, cost + (goal ? ' · ' + goal : '')) +
              `<small class="prize">${i === 0 ? '办妥后' : '回访时'} · ${trade}</small>` +
              (!can || risk
                ? `<small class="danger">${can ? '会动用今晚的物资' : '物资不足'}</small>`
                : ''),
            btn(
              'chapter:' + i,
              ['接下', '交换', '回应'][i],
              i === 0 ? 'map' : '',
              i === 0 ? 'gold' : '',
              !can,
              c.label,
            ),
            'letter-option chapter-option',
          )
        })
        .join('') +
      note('每天只能答复一封信。同房店员共用这次选择。'),
  )
}
function tasks(s: R.State, urgent = false) {
  return C.errands(s)
    .filter((p) => !urgent || s.day > C.record(s, p.id)!.day)
    .map((p) => {
      const today = s.day > C.record(s, p.id)!.day
      return storySlip(
        p.nick + ' · ' + R.places[p.place],
        (today ? '今晚收摊前' : '明晚收摊前') + '，' + p.task + '。',
        btn('visit:' + p.place, s.energy ? '前往' : '已用完', 'map', 'gold', !s.energy),
      )
    })
    .join('')
}
function chapterBook(s: R.State) {
  const book = s.street!.book!
  const now = C.invitation(s)
  const clock = street.diary(s)
  const roster = C.episodes
    .filter((p) => C.record(s, p.id))
    .sort((a, b) => C.record(s, b.id)!.day - C.record(s, a.id)!.day)
  const total =
    roster.filter((p) => C.record(s, p.id)!.day + 2 <= s.day).length +
    Number((street.returnDay(s) ?? Infinity) <= s.day)
  const storyNames = roster
    .map((p) => {
      const rec = C.record(s, p.id)!
      const done = s.day >= rec.day + 2
      const state = done
        ? rec.pick === 0 && !rec.found
          ? '未赶上'
          : '已回访'
        : rec.pick === 0 && !rec.found
          ? '待出门'
          : '等回访'
      return `<article class="chapter-card"><header>${portrait(customer(p.who))}<div><strong>${p.title}</strong><small>${p.nick} · 第 ${rec.day} 天</small></div><b class="stamp ${done ? 'done' : ''}">${state}</b></header>
     ${done ? '<p>“' + C.result(s, p).line + '”</p>' : ''}
     <small>${C.chapterHint(s, p)}</small></article>`
    })
    .join('')
  return (
    `<div class="chapter-banner">灯火街手记 <b>已回访 ${total} / 10</b></div>` +
    (now ? storySlip(now.title, now.nick + '在等你答复。', btn('event', '回信', 'mail', 'gold')) : '') +
    tasks(s) +
    storyNames +
    (clock
      ? storySlip('钟楼上的水壶', clock, street.hasLetter(s) ? btn('event', '回信', 'mail', 'gold') : '')
      : '') +
    note('答应差事后，去标记的地点探索即可。第 3 天起，记得看回到柜台的熟人。')
  )
}
function storyButton(s: R.State) {
  if (!s.street?.book) return ''
  const count = C.errands(s).length
  return btn(
    'chapters',
    count ? '差事 ' + count : '故事',
    count ? 'flag' : 'mail',
    'mini story-toggle' + (count ? ' gold' : ''),
  )
}
function returningName(s: R.State) {
  return C.guest(s)?.nick ?? '老周'
}
function morningNews(s: R.State) {
  const p = C.guest(s)
  const news = p ? storySlip(p.nick + '回来了', C.outcome(C.result(s, p))) : ''
  const letter = C.invitation(s)
  return (
    news +
    (letter ? storySlip('今日来信 · ' + letter.title, letter.nick + '有事找你，开门后点信封查看。') : '') +
    tasks(s, true)
  )
}

function neighborBook(s: R.State) {
  const letter = street.diary(s)
  return (
    (letter
      ? storySlip('钟楼上的水壶', letter, street.hasLetter(s) ? btn('event', '回信', 'mail', 'gold') : '')
      : '') +
    note(
      '原价成交好感 +1，赠送 +2，抬价失败 −1。每点好感让这位街坊的议价成功率变化 3 个百分点，最高 95%。',
    ) +
    R.people
      .map((name, who) => {
        const last = street.recollection(s, who, R.goods)
        return row(
          portrait(customer(who)) + desc(name, last || '还没有往来'),
          '<b class="affinity">' + bond(s, who) + '</b>',
        )
      })
      .join('')
  )
}
function storySlip(title: string, detail: string, button = '') {
  return `<div class="story-slip"><div><strong>${icon('mail')}${title}</strong><small>${detail}</small></div>${button}</div>`
}
const quote = (who: number, line: string) =>
  `<div class="quote">${portrait(customer(who))}<p>“${line}”</p></div>`
function conversation(s: R.State, who: number) {
  const current = C.guest(s)
  const returning = street.atCounter(s)
    ? current
      ? { line: C.result(s, current).line, outcome: C.outcome(C.result(s, current)) }
      : street.visit(s)
    : undefined
  const last = s.street?.neighbors[who]
  const line =
    returning?.line ??
    (last?.kind === 'gift'
      ? '上次送我的' + R.goods[last.item] + '，可帮了大忙。'
      : last?.kind === 'tooDear'
        ? '今天能给个实在价吗？'
        : who === 0 && s.street && !s.street.clock
          ? '那座街钟有年头了，得有人去瞧瞧。'
          : R.lines[who])
  return (
    quote(who, line) +
    (returning ? storySlip((current?.title ?? '钟楼上的水壶') + ' · 回访', returning.outcome) : '') +
    (s.street
      ? `<div class="last-visit"><b>${bond(s, who)}</b><span>${street.recollection(s, who, R.goods) || '初次见面'}</span></div>`
      : '')
  )
}
function clockLetter(s: R.State) {
  const have = R.count(s, 1),
    need = R.need(s)[1]
  const warning =
    have === 0
      ? '没有净水了。可以先去水塔，再回来答复。'
      : have <= need
        ? '给出这瓶水，今晚的净水就不够了。'
        : ''
  return box(
    '老周借水',
    'mail',
    quote(0, '停电后，街钟就没响过。我得背着工具爬九层楼，能匀我一瓶水吗？后天发工钱。') +
      `<div class="water-ledger">${icon('water')}现有 ${have} 瓶 <span>今晚要留 ${need} 瓶</span></div>` +
      (warning ? note(warning, 'danger') : '') +
      street.replies
        .map((r, i) =>
          row(
            desc(r.label, r.hint),
            btn(
              'reply:' + i,
              ['换零件', '记账', '赠送', '婉拒'][i],
              r.cost ? 'water' : 'right',
              i === 1 ? 'gold' : '',
              have < r.cost,
              r.label,
            ),
            'letter-option',
          ),
        )
        .join('') +
      note('第 ' + (s.day + 2) + ' 天，老周会回来。关掉信件可以稍后再决定。'),
  )
}
export function modal(v: View): string {
  const s = v.s!,
    p = v.modal,
    id = v.where,
    host = isHost(v)
  const end = btn('main', '返回主菜单', 'back')
  const person = `<label>店员昵称<input id="nick" maxlength="7" autocomplete="off" placeholder="最多 7 个字" value="${v.name}"></label>`
  if (carnivalMode && (p === 'opening' || p === 'hostOpening')) return Festival.opening(p === 'hostOpening')
  if (expressMode && p === 'dailyMenu') return Rail.intro(v)
  if (expressMode && p === 'replaceDaily') return Rail.confirm()
  if (releaseMode && p === 'yearbook' && (!s || s.year)) return Book.panel(v)
  if (releaseMode && p === 'firstNight') return Book.guide(v)
  if (p === 'album' && lanesMode) return albumPanel(v)
  if (p === 'lobby')
    return box(
      '好友联机',
      'users',
      !v.online
        ? note(
            carnivalMode
              ? releaseMode
                ? '单机版可以离线游玩。联机请在 1.0 联机包里运行「局域网开店.cmd」，同一网络的好友使用窗口列出的地址进入。'
                : '本机网页请运行「灯火狂欢节-启动游戏.cmd」。同网好友联机请运行「灯火狂欢节-局域网开店.cmd」。'
              : guildMode
                ? '本机网页请运行「长街商会-启动游戏.cmd」。同网好友联机请运行「长街商会-局域网开店.cmd」。'
                : voyageMode
                  ? '请运行「四季远行-启动游戏.cmd」打开本机网页。同网好友联机请运行「四季远行-局域网开店.cmd」。'
                  : workshopMode
                    ? '这是离线单机版。请从「灯火工坊」网页开房，跨设备游玩请运行「灯火工坊-局域网开店.cmd」。'
                    : expressMode
                      ? '这是离线单机版。请从「雪夜专列」网页开房，跨设备游玩请运行「雪夜专列-局域网开店.cmd」。'
                      : lanesMode
                        ? '这是离线单机版。好友联机请打开街巷寻宝的 4176 端口试玩页。'
                        : streetMode
                          ? '单机文件仅供离线试玩。人情冷暖联机测试请打开本机的 4175 端口试玩页。'
                          : '当前为离线文件。请双击项目中的「启动游戏.cmd」，从本地网页进入联机。',
          )
        : person +
            actions(
              btn('create', expressMode ? '百日开店' : '创建新房间', 'plus', 'gold'),
              expressMode ? btn('createDaily', '合作专列', 'train', 'winter') : '',
            ) +
            `<label>六位邀请码<input id="joincode" maxlength="6" autocomplete="off" inputmode="numeric" placeholder="输入房主的邀请码" value="${v.lastRoom}"></label>` +
            actions(btn('join', v.lastRoom ? '加入 / 重返房间' : '加入房间', 'users')) +
            note(
              '同一服务内可联机，最多 4 人。共享店铺、物资和资金，由房主收摊。联机进度单独保存在房间。',
            ) +
            (carnivalMode ? note('庆典 · 房主开摊，全员可以分台配单或接力。') : '') +
            (guildMode ? note('商会 · 队友可以推荐街区、参与救急。房主决定每天的招式和百日心愿。') : '') +
            (workshopMode
              ? note('百日开店 · 房主决定工坊路线、扩建与接单，所有店员可一起备货交单。')
              : '') +
            (voyageMode
              ? note('全店每天远行一趟。谁先带回背包，谁就能回信。房主也能代答，并决定驿站和故事结局。')
              : '') +
            (expressMode ? note('合作专列从第 96 天开始，沿用今日挑战，队友可建议路线，房主发车。') : '') +
            note('本机服务默认仅此电脑可用。局域网需按项目说明开启，未接入公网。'),
    )
  if (p === 'help') {
    return box(
      '店主手册',
      'book',
      tabs(
        v.tab,
        workshopMode
          ? [
              '开张',
              '过夜',
              '成长',
              '操作',
              '街巷',
              '专列',
              '工坊',
              ...(voyageMode ? ['远行'] : []),
              ...(guildMode ? ['商会'] : []),
              ...(carnivalMode ? ['庆典'] : []),
            ]
          : expressMode
            ? ['开张', '过夜', '成长', '操作', '街巷', '专列']
            : lanesMode
              ? ['开张', '过夜', '成长', '操作', '街巷']
              : ['开张', '过夜', '成长', '操作'],
      ) +
        [
          note('停电后第一个清晨。你和橘猫守着灯火街上最后一家小卖部。') +
            (streetMode
              ? row(
                  desc(
                    '老周借水',
                    '点店里的「老周借水」回信，两天后等他回店。到「日志」里的「街坊」查看约定和好感。',
                  ),
                )
              : '') +
            row(
              desc('① 接待第一位顾客', '点顾客头顶的订单或「接待」。直接成交赚口碑，抬价有可能被拒绝。'),
            ) +
            row(desc('② 给货架补货', '客人只买架上的货。顶栏显示仓库与货架总量，缺货时可从货架页进货。')) +
            row(desc('③ 趁天亮出门', '每天至少两次探索机会。地点每天刷新，消耗不会自动补回。')),
          note('交易后时钟才前进。你可以随时提前收摊，剩下的生意和探索次数会作废。') +
            row(
              desc(
                '留出今晚所需',
                '每少一份必需品扣 1 店况，先扣仓库再扣货架。物资消耗每 14 天增加一档，最多增加 3 档。',
              ),
            ) +
            row(
              desc(
                '第 7 天有暴雨',
                '每逢第 7 天会有暴雨，额外损伤可用灯塔抵御。没有守夜灯时，店况归零即结束。',
              ),
            ) +
            row(desc('建设和修理', '先消耗过夜物资，再收取设施产出。可在工作台用零件修复店面。')),
          note('攒足 35 币、5 个零件和 6 点口碑，修好第一层灯塔。守住 100 天后可以继续无尽模式。') +
            row(
              desc(
                streetMode ? '每局最多学 15 项专长' : '每 3 天选择专长',
                streetMode
                  ? '前 18 天每 3 天选一次，之后每 9 天选一次。第 6 天起可抽到全部 30 项中的任意一项。'
                  : '最多三选一，共 12 项。用省水、贸易、改造等能力发展店铺。',
              ),
            ) +
            row(
              desc('社区和伙伴', '处理来信和喂猫都能改变口碑。雇人后每晚发薪，欠薪会失去伙计和 1 点店况。'),
            ) +
            (streetMode
              ? row(
                  desc('日用品与珍品', '第 4、10、21、42 天陆续上新。热销品有额外利润，可去指定地点找货。'),
                )
              : '') +
            row(desc('不同开局', '新店有全新的天气、价格、街坊来信和探索机遇。')),
          row(
            desc(
              '移动与互动',
              '点地面移动，点设施或气泡互动。也能用方向键、WASD 移动，按 E 接待。空格可快速补货或按原价成交，动用口粮时会先打开订单。',
            ),
          ) +
            row(
              desc(
                '快捷键',
                '1 货架　2 探索　3 建设　4 伙伴　5 日志　6 收摊。Esc 返回或暂停。' +
                  (expressMode ? 'T 查看专列。' : '') +
                  (workshopMode ? 'B 打开工坊。' : '') +
                  (voyageMode ? 'G 查看远行、待回信件或谜底。' : '') +
                  (guildMode ? 'H 打开商会。' : '') +
                  (carnivalMode ? 'F 打开庆典。' : ''),
              ),
            ) +
            row(desc('存档', '每次操作后自动保存。暂停菜单可另存一份单机备份。联机房间与单机互相独立。')) +
            row(desc('好友合作', '共享物资和进度。房主选专长、解雇和收摊。点击顶栏人数查看邀请码。')),
          row(
            desc(
              '亲自搜索',
              '探索 → 选择地点 → 亲自搜索。点物品走近拾取，点背包放回。带回店里才消耗 1 次机会，并自动办理当地的差事。',
            ),
          ) +
            row(
              desc(
                '街巷收藏',
                '青绿色标记是纪念品。四个地点各有三件，每处收集首件就能解锁一件家具。红色标记有损坏店铺的风险。',
              ),
            ) +
            row(
              desc(
                '装修',
                '选家具后点地板试摆，转向或微调，再确认。地毯可铺在家具下。主货架能搬动，不能收起。',
              ),
            ) +
            row(desc('今日分工', '在伙伴页选职业。每天每种能力最多用一次，单机也可以选。')) +
            row(
              desc(
                '街区求助',
                '第 10 天起，每七天遇到一次持续两天的危机。去两个地点找线索或直接交付物资，提前恢复正常。',
              ),
            ),
          Rail.guide(),
          Bazaar.guide(),
          Atlas.guide(),
          Fair.guide(),
          Festival.guide(),
        ][v.tab] +
        actions(
          ...(releaseMode ? [btn('firstNight', '首日指引', 'pin2')] : []),
          btn('close', v.s ? '回到店里' : '知道了', 'check', 'gold'),
        ),
    )
  }
  if (p === 'confirmNew')
    return box(
      '开一家新店？',
      'shop',
      note('新游戏会替换单机自动存档，手动备份会保留。') +
        actions(back(), btn('new', '确认开店', 'play', 'gold')),
    )
  if (p === 'restore')
    return box(
      '读取备份？',
      'save',
      note('此操作会用手动备份替换当前单机自动存档。') +
        actions(btn('pause', '取消'), btn('load', '确认读取', 'save', 'gold')),
    )
  if (p === 'connecting')
    return box(
      v.code ? '正在重新连接' : '正在连接房间',
      'users',
      note('稍等片刻，正在同步灯火街的最新进度。') + actions(end),
      false,
    )
  if (!s) return ''
  const o = R.offer(s),
    project = R.projects[s.district]
  if (s.mode === 'perk')
    return box(
      '第 ' + s.day + ' 天 · 选择一项专长',
      'star',
      note(
        host
          ? s.street?.book
            ? '本局第 ' + (s.perks.length + 1) + ' / ' + R.storyPerkLimit + ' 项，选定后一直有效。'
            : '选择后本局一直有效。'
          : '等待房主选择本次专长。',
      ) +
        R.options(s)
          .map((i) =>
            row(desc(R.talents[i][0], R.talents[i][1]), btn('perk:' + i, '学习', 'plus', 'gold', !host)),
          )
          .join('') +
        actions(end),
      false,
    )
  if (s.mode === 'won' || s.mode === 'lost') {
    if (s.rail?.daily) return Rail.result(v)
    const win = s.mode === 'won'
    return box(
      win ? '第一百个清晨以后' : '灯火暂熄',
      win ? 'lamp' : 'moon',
      `<img class="ending" src="${art(win ? 'town' : 'title')}" alt="灯火街">` +
        note(
          win
            ? s.rail && X.totalWins(s.rail) === 7
              ? '七盏归灯 · 七趟专列全都按约抵达。车站挂起七盏红灯，橘子在最后一盏下面等你。'
              : s.district === 6 && s.levels[4] === 3
                ? '街区重生 · 灯塔照亮了温室、车站，也照亮每一扇等人回家的窗。'
                : s.levels[4] === 3
                  ? '长明灯 · 灯塔把邻里都聚到了一起。'
                  : '守店人 · 百日已过，小店还在营业。'
            : '店况归零，街坊帮你关上了最后一扇窗。',
        ) +
        row(
          desc(
            '守住 ' + s.record + ' 天 · 总成交 ' + s.sales + ' 单',
            '口碑 ' + s.rep + '　灯塔 ' + s.levels[4] + '/3　' + s.log[0],
          ),
        ) +
        Book.result(s) +
        Festival.result(s) +
        Fair.result(s) +
        Atlas.result(s) +
        Bazaar.history(s) +
        (s.rail ? Rail.stats(s.rail) : '') +
        actions(
          end,
          win
            ? btn('endless', '继续无尽经营', 'play', 'gold', !host)
            : v.code
              ? ''
              : btn('new', '再开一家店', 'play', 'gold'),
        ),
      false,
    )
  }
  switch (p) {
    case 'festival':
      return s.carnival ? Festival.panel(v) : ''
    case 'guild':
      return s.guild ? Fair.panel(v) : ''
    case 'voyage':
      return s.voyage ? Atlas.panel(v) : ''
    case 'roadEvent':
      return s.voyage?.pending ? Atlas.event(v) : ''
    case 'workshop':
      return s.workshop ? Bazaar.panel(v) : ''
    case 'express':
      return Rail.panel(v)
    case 'interior':
      return workshop(s)
    case 'jobs':
      return jobsPanel(v)
    case 'crisis':
      return crisisPanel(s)
    case 'pause':
      return box(
        v.code ? '联机菜单' : '暂歇片刻',
        'pause',
        note(
          day(s.day) +
            '　' +
            clock(s) +
            '　 · 　' +
            (v.code ? '其他玩家仍可操作' : v.storage ? '已自动存档' : '浏览器禁止保存'),
        ) +
          actions(btn('close', '继续经营', 'play', 'gold'), btn('help', '手册', 'book')) +
          (s.year
            ? actions(btn('firstNight', '首日指引', 'pin2'), btn('yearbook', '灯火年鉴', 'pin1'))
            : '') +
          (s.workshop
            ? actions(btn('workshop', '灯火工坊', 'ware11'), btn('workshop:3', '经营路线', 'ware9'))
            : '') +
          (s.lanes ? actions(btn('album:1', '成就', 'star'), btn('jobs', '今日分工', 'users')) : '') +
          (v.code
            ? actions(btn('seats', '房间 ' + v.code, 'users'))
            : s.rail?.daily
              ? note('挑战使用独立存档。回到主菜单，从「雪夜专列」继续。')
              : actions(
                  btn('save', '手动备份', 'save', '', !v.storage),
                  btn(
                    'restore',
                    v.manual ? '读取第 ' + v.manual.day + ' 天' : '暂无备份',
                    'book',
                    '',
                    !v.manual,
                  ),
                )) +
          actions(
            btn('sound', muted ? '开启声音' : '关闭声音', muted ? 'mute' : 'audio'),
            btn('fullscreen', '全屏切换', 'expand'),
          ) +
          actions(end),
      )
    case 'seats':
      return box(
        '房间 ' + v.code,
        'users',
        note('同一服务内输入六位邀请码即可加入。离线席位为原玩家保留。') +
          v.seats
            .map((q) =>
              row(
                desc(
                  q.name + (q.id === 0 ? ' · 房主' : '') + (q.id === v.id ? '（我）' : ''),
                  (v.peers.some((a) => a.id === q.id)
                    ? (R.places[v.peers.find((a) => a.id === q.id)?.away ?? -1] ?? '在线')
                    : '离线') + (s.lanes ? ' · ' + (L.jobs[s.lanes.jobs[q.id]]?.[0] ?? '待分工') : ''),
                ),
                host && q.id !== 0 ? btn('remove:' + q.id, '移除') : '',
              ),
            )
            .join('') +
          (s.lanes ? actions(btn('jobs', '选择职业', 'users')) : '') +
          actions(btn('copy', '复制邀请码', 'mail'), btn('close', '回到店里', 'check', 'gold')),
      )
    case 'stock':
      if (s.street?.book) return box('货架与仓库', 'box', supply(s, v.tab))
      return box(
        '货架与仓库',
        'box',
        note(`顾客只买架上的货物。每种可上架 ${R.capacity(s)} 件，进货直接入库。`) +
          R.goods
            .slice(0, 3)
            .map((g, i) => {
              const cost = R.buyPrice(s, i)
              return `<div class="goods"><div>${icon(R.icons[i])}<b>${g}</b><small>仓库 ${s.bag[i]}</small><div class="rack" title="已上架 ${s.shelf[i]} 件">${Array.from({ length: R.capacity(s) }, (_, j) => `<i>${s.shelf[i] > j ? icon(R.icons[i]) : ''}</i>`).join('')}</div><b>${s.shelf[i]}/${R.capacity(s)}</b></div>${actions(btn('take:' + i, '下架', 'minus', '', !s.shelf[i]), btn('stock:' + i, '上架', 'plus', '', !s.bag[i] || s.shelf[i] >= R.capacity(s)), btn('buy:' + i, s.stock[i] ? '进货 ' + cost + ' 币' : '售罄', 'coin', 'gold', !s.stock[i] || s.cash < cost))}</div>`
            })
            .join('') +
          actions(
            btn('deal', '返回接待', 'shop', '', s.step >= s.total),
            btn('close', '完成', 'check', 'gold'),
          ),
      )
    case 'deal': {
      if (s.step >= s.total)
        return box(
          '今天没有顾客了',
          'shop',
          note('趁天还没黑，可以出门搜寻物资或修整店面。') +
            actions(btn('map', '出门探索', 'map', '', !s.energy), btn('night', '准备收摊', 'moon', 'gold')),
        )
      const i = o.item,
        qty = o.qty,
        have = s.shelf[i] >= qty,
        plan = R.orderPlan(s)
      return box(
        R.people[o.who],
        'shop',
        conversation(s, o.who) +
          row(
            desc(
              icon(R.icons[i]) + R.goods[i] + ' × ' + qty,
              '货架 ' +
                s.shelf[i] +
                '　仓库 ' +
                s.bag[i] +
                (i < 3 ? '　今晚需 ' + R.need(s)[i] : '　不作口粮'),
            ),
            amount(3, o.price + (L.working(s, v.id, 0) ? 5 : 0)),
            'demand',
          ) +
          (have
            ? ''
            : plan
              ? actions(
                  btn(
                    'prepare',
                    plan.buy
                      ? '配齐上架 · 买 ' + plan.buy + ' 件，花 ' + plan.cost + ' 币'
                      : '配齐上架 · 用仓库现货',
                    'box',
                    'gold',
                    plan.cost > s.cash,
                  ),
                  btn('stock', '货架', 'right'),
                ) +
                (plan.cost > s.cash
                  ? note('钱币不足，还差 ' + (plan.cost - s.cash) + ' 币。', 'danger')
                  : '')
              : note(
                  s.bag[i] ? '货架上的数量不够，先从仓库补货。' : '没有足够库存，可以进货、探索或谢绝。',
                  'danger',
                ) +
                actions(
                  s.bag[i] ? btn('stock:' + i, '上架 1 件', 'plus', 'gold') : '',
                  btn('stock', '进货', 'box'),
                  btn('map', '探索', 'map', '', !s.energy),
                )) +
          (have && R.count(s, i) - qty < (R.need(s)[i] ?? 0)
            ? note('卖出后，今晚的' + R.goods[i] + '会不够。', 'danger')
            : '') +
          row(
            desc(
              '原价成交',
              '口碑 +1' +
                Fair.receipt(s, i, qty) +
                (premium(s, i) ? ' · 已含行情加价 ' + premium(s, i) * qty + ' 币' : '') +
                (L.working(s, v.id, 0) ? ' · 已含掌柜奖励 5 币' : ''),
            ),
            btn(
              'deal:0',
              '收 ' + (o.price + (L.working(s, v.id, 0) ? 5 : 0)) + ' 币',
              'coin',
              'gold',
              !have,
            ),
          ) +
          row(
            desc('试着抬价', o.odds + '% 成交，失败口碑 −1' + (R.perk(s, 28) ? '，成功 +1' : '')),
            btn(
              'deal:1',
              '要 ' + (o.price + o.extra + (L.working(s, v.id, 0) ? 5 : 0)) + ' 币',
              'coin',
              '',
              !have,
            ),
          ) +
          actions(btn('deal:2', '赠送 · 口碑 +3', 'heart', '', !have), btn('deal:3', '谢绝', 'right')),
      )
    }
    case 'event': {
      if (street.hasLetter(s)) return clockLetter(s)
      const quest = C.invitation(s)
      if (quest) return chapterLetter(s, quest)
      const [name, text, result, from, cost] = R.story(s)
      const enough = from === 3 ? s.cash >= cost : R.count(s, from) >= cost
      return box(
        '街坊来信 · ' + name,
        'mail',
        note(text) +
          row(desc('帮忙的结果', result)) +
          (!enough ? note('物资不足，今天收摊前都能回来处理。', 'danger') : '') +
          actions(
            btn('close', '稍后再说'),
            btn('event:0', '答应请求', 'check', 'gold', !enough || s.eventDone),
          ),
      )
    }
    case 'cat':
      return box(
        '橘子',
        'cat',
        portrait(-1) +
          (C.isDone(s, 'kitten') ? portrait(-2) + note('煤球搬进店里了，两只猫分一份罐头。') : '') +
          note(s.cat ? '它把脑袋埋进爪子，眯着眼晒着灯光。' : '它歪着脑袋，用尾巴拍了拍空饭碗。') +
          actions(
            back(),
            btn(
              'cat:0',
              '投喂罐头 · 口碑 +' + (2 + R.perk(s, 3) + Number(C.isDone(s, 'kitten'))),
              'food',
              'gold',
              s.cat || !R.count(s, 0),
            ),
          ),
      )
    case 'visit': {
      const t = R.trip(s, id)
      return box(
        R.places[id],
        'map',
        (v.peers.some((p) => p.id !== v.id && p.away === id)
          ? note('队友正在这里搜索。先带回物资的人完成本次探索，其他人的背包将清空。', 'danger')
          : '') +
          (Y.crowded(s, t.item)
            ? note('这类物资已有 60 件以上，基础收获为 1 件。可以在年鉴里共建街区。')
            : '') +
          (t.bonusGoods
            ? storySlip('热销补货', '额外带回 ' + R.goods[t.bonusGoods.item] + ' × ' + t.bonusGoods.qty)
            : '') +
          C.errands(s, id)
            .map((p) => storySlip(p.title, p.task + '。探索后即可办妥。'))
            .join('') +
          note(
            [
              '翻翻候车厅的储物柜，最后一班车已经开走了。',
              '沿着旧楼梯往上，玻璃房里一片新绿。',
              '泵站又能用了，带好空瓶子。',
              '在废弃的修车棚里搜集拆下来的零件。',
            ][id],
          ) +
          (s.lanes
            ? `<div class="expedition-card"><img src="${art(L.routes[id])}" alt="${R.places[id]}"><div><strong>自由走动 · 挑选收获</strong><small>基础收获外，可带回 ${L.packSize(s, v.id)} 件物品</small></div>${btn('explore', '亲自搜索', 'map', 'gold')}</div>`
            : '') +
          row(
            desc(
              '带上就走',
              R.goods[t.item] + ' +' + t.amount + (id === 0 ? '，钱币 +' + t.cash : '') + '，无风险',
            ),
            btn('trip:0', '稳妥返回', 'check', 'gold'),
          ) +
          row(
            desc(
              '再找一会',
              `除基础收获外，${100 - t.risk}% 额外获得${id ? R.goods[t.item] : '钱币'} +${t.bonus}，否则店况 −1`,
            ),
            btn('trip:1', '深入探索', 'bolt'),
          ) +
          note('消耗 1 次探索机会。离开太久，店铺可能受损。') +
          actions(btn('map', '重新选择', 'back')),
      )
    }
    case 'build':
      return box(
        '工作台',
        'hammer',
        (s.lanes ? actions(btn('interior', '自由装修 · 货架与家具', 'furn1')) : '') +
          tabs(v.tab, ['店内设施', '街区灯塔', '修理']) +
          (v.tab === 2
            ? row(
                desc(
                  '修理店面　' + s.hp + ' / 6',
                  '消耗 ' + R.repairCost(s) + ' 零件，店况 +' + (2 + R.perk(s, 10)),
                ),
                btn('fix:0', '修理', 'gear', 'gold', R.count(s, 2) < R.repairCost(s) || s.hp === 6),
              )
            : R.facilities
                .map(([g, pic, d], i) => {
                  if ((i === 4) !== (v.tab === 1)) return ''
                  const c = R.buildCost(s, i),
                    max = s.levels[i] === c.max
                  return row(
                    desc(icon('prop' + i) + g + '　' + s.levels[i] + '/' + c.max, d) +
                      (max
                        ? ''
                        : `<small>${amount(3, c.cash)}　${amount(2, c.parts)}　${c.rep ? '需口碑 ' + c.rep : ''}</small>`),
                    `<div class="pair">${s.levels[i] ? btn('move:' + i, '摆放') : ''}${max ? '' : btn('build:' + i, s.levels[i] ? '升级' : '建造', '', 'gold', s.cash < c.cash || R.count(s, 2) < c.parts || s.rep < c.rep)}</div>`,
                  )
                })
                .join('')) +
          note('每晚先消耗，再产出。口碑只作门槛，不扣除。'),
      )
    case 'crew':
      return box(
        '小店伙伴',
        'users',
        (s.lanes
          ? row(
              desc(
                '今日分工 · ' + (L.jobs[s.lanes.jobs[v.id]]?.[0] ?? '待选择'),
                '四种职业，单人和多人均可用',
              ),
              btn('jobs', '选择职业', 'users', 'gold'),
            )
          : '') +
          note('招募需要 5 口碑，支付 12 币。伙计当天上岗，晚上发薪。') +
          R.crew
            .map(([n, job, role], i) =>
              row(
                desc(portrait(staff[i]) + n + ' · ' + job, role),
                s.hired[i]
                  ? btn('fire:' + i, '辞退', '', '', !host)
                  : btn('hire:' + i, '招募', '', 'gold', s.cash < 12 || s.rep < 5),
              ),
            )
            .join('') +
          row(
            desc(
              C.isDone(s, 'kitten') ? '橘子和煤球' : '橘子 · 看店猫',
              s.cat ? '今天吃饱了' : '用 1 罐头换来好心情',
            ),
            btn('cat', '摸摸', 'cat'),
          ),
      )
    case 'journal':
      return box(
        '店主日志',
        'book',
        tabs(v.tab, s.street?.book ? ['目标', '流水', '专长', '街坊', '故事'] : ['目标', '流水', '专长']) +
          [
            `<div class="rankNote">${icon('lamp')}<b>${rankNames[rank(s) - 1]} · ${rank(s)} 级</b>
            <small>${rank(s) < 5 ? '再建造、升级设施或完成街区工程 ' + (thresholds[rank(s)] - points(s)) + ' 次，升级为「' + rankNames[rank(s)] + '」。' : '所有店面装饰已解锁。'}</small></div>` +
              (s.lanes
                ? actions(
                    btn('album:1', '成就 ' + L.size(s.lanes.badges) + '/12', 'star'),
                    btn('album:0', '街巷收藏', 'book'),
                  )
                : '') +
              Fair.journal(s) +
              (s.voyage ? Atlas.summary(s) : '') +
              (s.workshop ? Bazaar.history(s) + actions(btn('workshop', '前往工坊', 'ware11')) : '') +
              (s.rail ? Rail.entry(s) : '') +
              row(
                desc('点亮街区灯塔　' + s.levels[4] + '/3', '灯塔能减轻每 7 天一次的暴雨损伤。'),
                btn('beacon', '查看', 'lamp', 'gold'),
              ) +
              (project
                ? row(
                    desc('街区重建 ' + s.district + '/6 · ' + project.name, project.desc) +
                      `<small>${project.cost.map((n, i) => amount(i, n)).join('　')}</small>`,
                    btn(
                      'district:0',
                      s.day < project.at ? '第 ' + project.at + ' 天' : '出资',
                      '',
                      'gold',
                      s.day < project.at ||
                        project.cost.some((n, i) => n > (i === 3 ? s.cash : R.count(s, i))),
                    ),
                  )
                : note('街区已全面复兴，六项工程全部竣工。')) +
              row(
                desc(
                  s.rail?.daily
                    ? '五日挑战 · 第 ' + (s.day - 95) + ' 天'
                    : '守住 100 天　' + s.record + '/100',
                  '累计成交 ' + s.sales + ' 单，今天收入 ' + s.income + ' 币。',
                ),
              ) +
              row(
                desc(
                  '下次暴雨 · 第 ' + Math.ceil(s.day / 7) * 7 + ' 天',
                  '明日天气 · ' + R.weather[R.tomorrow(s)],
                ),
              ) +
              (s.eventDone ? '' : actions(btn('event', street.letterTitle(s), 'mail'))) +
              note(s.report || '今天是你接手小店的第一天。'),
            s.log.map((t) => row(t)).join(''),
            (s.street?.book
              ? note(
                  '已学 ' +
                    s.perks.length +
                    ' / ' +
                    R.storyPerkLimit +
                    ' 项 · ' +
                    (R.nextPerkDay(s) ? '下次选择在第 ' + R.nextPerkDay(s) + ' 天' : '本局专长已选满'),
                )
              : '') + s.perks.map((i) => row(desc(R.talents[i][0], R.talents[i][1]))).join('') ||
              note('每 3 天可以学习一项专长。'),
            s.street && v.tab === 3 ? neighborBook(s) : '',
            s.street?.book && v.tab === 4 ? chapterBook(s) : '',
          ][v.tab],
      )
    case 'night': {
      const damage = R.damage(s)
      return box(
        day(s.day) + ' · 收摊过夜',
        'moon',
        note(
          '今日成交 ' +
            s.sold +
            ' 单，收入 ' +
            s.income +
            ' 币。' +
            (s.step < s.total ? '还有 ' + (s.total - s.step) + ' 位客人未接待。' : '已接待所有客人。'),
        ) +
          R.need(s)
            .map((n, i) =>
              row(
                icon(R.icons[i]) + R.goods[i] + '　现有 ' + R.count(s, i),
                `<b>今晚 −${n}</b>`,
                n > R.count(s, i) ? 'danger' : '',
              ),
            )
            .join('') +
          (R.fees(s) ? row('伙计工资', amount(3, R.fees(s)), s.cash < R.fees(s) ? 'danger' : '') : '') +
          Book.teaser(s, true) +
          Festival.notice(s, true) +
          Fair.notice(s, true) +
          Atlas.warn(s) +
          Bazaar.deadline(s) +
          Bazaar.freight(s) +
          Rail.notice(s, true) +
          weatherNote(s, 1) +
          crisisNote(s) +
          crisisNote(s, true) +
          tasks(s, true) +
          (C.stormGuard(s) ? row(desc('水塔的指路灯', '水塔入口的灯照亮了回家路。'), '冲击 −1') : '') +
          (street.awning(s) ? row(desc('老周加固的雨棚', '已计入今晚的暴雨减免。'), '冲击 −1') : '') +
          (R.threat(s) ? row('暴雨冲击', '−' + R.threat(s) + ' 店况', 'danger') : '') +
          (street.hasLetter(s)
            ? storySlip('老周还在等答复', '今天没回信，他会在一周后再来问。', btn('event', '回信', 'mail'))
            : C.invitation(s)
              ? storySlip(street.letterTitle(s), '今晚还有一封委托没回。', btn('event', '回信', 'mail'))
              : '') +
          note(
            (damage >= s.hp
              ? F.canRescue(s)
                ? '守夜灯将自动消耗一次，保住小店。'
                : '店况将归零，这次经营会结束。'
              : damage
                ? '今晚店况 −' + damage + '，还可返回补充物资或修理。'
                : '物资足够，今晚可以安心休息。') +
              (s.cash < R.fees(s) ? '欠薪会让伙计离开。' : '') +
              ' 设施在消耗后产出。',
            damage ? 'danger' : '',
          ) +
          actions(
            back(),
            btn(
              'night:0',
              host ? (damage >= s.hp && !F.canRescue(s) ? '确认结束' : '确认过夜') : '等待房主',
              'moon',
              'gold',
              !host,
            ),
          ),
      )
    }
    case 'report':
      return box(
        day(s.day) + ' · ' + R.weather[R.sky(s)],
        weatherIcon(s),
        note(s.report) +
          Book.teaser(s) +
          Festival.notice(s, false) +
          Fair.notice(s, false) +
          Atlas.news(s) +
          Bazaar.news(s) +
          Rail.notice(s, false) +
          weatherNote(s, 0) +
          crisisNote(s) +
          morningNews(s) +
          marketBanner(s) +
          (street.visit(s)
            ? storySlip('老周在门口等你', street.visit(s)!.outcome)
            : street.returnDay(s) === s.day + 1
              ? storySlip('钟楼上的水壶', '明天一开门，老周就会回来。')
              : '') +
          row(
            desc(
              '今早的便笺',
              '今天有 ' +
                s.total +
                ' 位客人，' +
                s.energy +
                ' 次出门机会。' +
                (R.threat(s) ? '暴雨来临，检查灯塔和店况。' : ''),
            ),
          ) +
          actions(btn('close', '开门迎客', 'play', 'gold')),
      )
  }
  return ''
}

function streetNotice(v: View) {
  const s = v.s!,
    c = L.crisis(s),
    j = s.lanes!.jobs[v.id]
  return `<aside class="duty-tags">${Rail.badge(s)}${c && !c.done ? btn('crisis', c.name + ' · ' + L.size(c.found) + '/2', 'flag', 'mini gold sos') : ''}${btn('jobs', j < 0 ? '选职业' : L.jobs[j][0] + (L.has(s.lanes!.used, j) ? ' ✓' : ''), j < 0 ? 'users' : L.jobs[j][1], 'mini duty')}</aside>`
}
function furnishingIcon(i: number) {
  return i === 8 ? 'prop5' : 'furn' + i
}
function workshop(s: R.State) {
  const l = s.lanes!
  return box(
    '店铺装修',
    'hammer',
    `<div class="lane-banner">${icon('coin')}<strong>${s.cash} 币</strong><span>新家具 ${l.layout.slice(0, 8).filter(Boolean).length} / 8</span></div>` +
      note('点家具试摆，再点地面选位置。确认后才扣款，搬动和收起都免费。') +
      `<div class="furnish-grid">` +
      [8, 0, 1, 3, 2, 4, 5, 6, 7]
        .map((i) => {
          const f = L.furniture[i],
            locked = !L.canOwn(s, i),
            price = L.priceOf(s, i)
          const owned = L.has(l.owned, i)
          const label = locked
            ? R.places[L.unlocks.indexOf(i)] + ' · 纪念品'
            : l.layout[i]
              ? '已摆放'
              : owned
                ? '已拥有'
                : price
                  ? price + ' 币'
                  : '已解锁'
          return `<div class="furnish-cell ${locked ? 'locked' : ''}">${btn(locked ? 'album:0' : 'design:' + i, '<strong>' + f.name + '</strong><small>' + label + '</small>', furnishingIcon(i), 'swatch', false, (locked ? '查看收集条件' : '试摆') + f.name)}</div>`
        })
        .join('') +
      '</div>' +
      actions(btn('album:0', '纪念品', 'star'), btn('close', '回到店里', 'check', 'gold')),
  )
}
export function designHud(v: View) {
  const s = v.s!,
    p = v.draft!,
    i = p.i
  const cost = L.priceOf(s, i),
    bad = L.placementIssue(s, i, p)
  return `<div class="lane-top panel">${icon(furnishingIcon(i))}<strong>${L.furniture[i].name}</strong><span>${cost ? cost + ' 币' : '免费摆放'}</span>${btn('cancelDesign', '取消', 'close')}</div>
 <div class="lane-dock placement-dock panel"><div class="lane-status ${bad ? 'warn' : ''}">${bad || '点地砖选位置，也可用方向键微调'}</div>
 <div class="lane-controls">${i !== 8 && s.lanes!.layout[i] ? btn('storePiece:' + i, '收起', 'box') : ''}${btn('flip', '转向', 'back')}${btn('arrange', '确认摆放', 'check', 'gold', !!bad)}</div></div>`
}
function jobsPanel(v: View) {
  const s = v.s!,
    l = s.lanes!,
    me = l.jobs[v.id],
    spent = me !== -1 && L.has(l.used, me)
  return box(
    '今日分工',
    'users',
    note(
      (me < 0
        ? '还没选择职业。'
        : '我的职业 · ' + L.jobs[me][0] + (spent ? '，今天的能力已用完。' : '。')) +
        '每人一职，能力每天恢复，使用前可换岗。',
    ) +
      L.jobs
        .map(([job, pic, descText], i) => {
          const id = l.jobs.indexOf(i),
            mine = id === v.id,
            occupied = id !== -1
          const owner = v.seats.find((p) => p.id === id)?.name ?? '同伴'
          const used = L.has(l.used, i)
          let skill = ''
          if (mine && !used && i === 2)
            skill = actions(
              btn('mend:0', s.hp === 6 ? '店况已满' : '免费修理', 'hammer', 'gold', s.hp >= 6),
            )
          if (mine && !used && i === 3)
            skill = actions(
              [0, 1, 2].map((k) => btn('source:' + k, R.goods[k], R.icons[k], 'gold')).join(''),
            )
          return (
            row(
              desc(icon(pic) + job, descText),
              mine
                ? '<b class="on-duty">' + (used ? '已使用' : '我') + '</b>'
                : btn(
                    'job:' + i,
                    occupied ? owner : used ? '已使用' : '接任',
                    '',
                    occupied || used ? '' : 'gold',
                    !L.canChoose(l, v.id, i),
                  ),
            ) + skill
          )
        })
        .join('') +
      (me >= 0 && !spent && v.code ? actions(btn('leaveJob:' + me, '让出岗位', 'back')) : '') +
      note('掌柜的收款奖励和探路员的背包在操作时自动生效。修理工和采购员在这里使用能力。') +
      actions(btn('crew', '查看伙伴', 'users'), btn('close', '完成', 'check', 'gold')),
  )
}
function albumPanel(v: View) {
  const a = v.s?.lanes ?? v.album
  return box(
    '灯火街收藏册',
    'book',
    tabs(v.tab, ['街巷纪念品 ' + L.size(a.keepsakes) + '/12', '成就 ' + L.size(a.badges) + '/12']) +
      (v.tab === 0
        ? L.collections
            .map((list, j) => {
              const n = L.size((a.keepsakes >> (j * 3)) & 7),
                gift = L.unlocks[j]
              return `<div class="album-line"><div>${icon(furnishingIcon(gift))}<strong>${R.places[j]}</strong><small>${n ? '已解锁' : '收集任意一件解锁'} · ${L.furniture[gift].name}</small></div><div>${list.map((name, k) => '<span class="' + (L.has(a.keepsakes, j * 3 + k) ? 'found' : 'missing') + '">' + (L.has(a.keepsakes, j * 3 + k) ? icon('star') : '') + name + '</span>').join('')}</div></div>`
            })
            .join('') +
          note('亲自搜索时，把青绿色标记的旧物带回店。收齐后，重复找到的旧物可以分享给邻居换取口碑。')
        : '<div class="medals">' +
          L.medals
            .map(
              ([name, pic, blurb], i) =>
                `<div class="medal ${L.has(a.badges, i) ? 'earned' : ''}">${icon(pic)}<div><strong>${name}</strong><small>${blurb}</small></div></div>`,
            )
            .join('') +
          '</div>') +
      note(v.code ? '同一房间的所有成员共享这本收藏册。' : '单机收藏会保留到下一家新店，房间另有一本。') +
      (v.s?.mode === 'open'
        ? actions(btn('interior', '去装修', 'hammer'), btn('map', '去探索', 'map', 'gold', !v.s.energy))
        : ''),
  )
}
function crisisNote(s: R.State, tomorrow = false) {
  const c = L.crisis(s, s.day + Number(tomorrow))
  if (!c || c.done) return ''
  if (tomorrow && s.day >= c.start) return ''
  return storySlip(
    (tomorrow ? '明日预警 · ' : '街区求助 · ') + c.name,
    c.effect + '，持续到第 ' + (c.start + 1) + ' 天收摊。',
    tomorrow ? '' : btn('crisis', '查看', 'flag'),
  )
}
function crisisPanel(s: R.State) {
  const c = L.crisis(s)
  if (!c || c.done) return box('街区平安', 'check', note('街坊的难题已解决。'))
  const stock = c.pay === 3 ? s.cash : R.count(s, c.pay)
  const scarce = c.pay !== 3 && stock - c.amount < R.need(s)[c.pay]
  return box(
    c.name,
    c.icon,
    note(c.story) +
      row(desc(c.effect, '第 ' + c.start + ' 至 ' + (c.start + 1) + ' 天。解决后立即恢复正常，口碑 +3。')) +
      note('办法一 · 两天内去过以下两处，先后顺序不限。') +
      c.paths
        .map((p) =>
          row(
            desc(R.places[p], L.has(c.found, p) ? '已找到线索' : '快速探索和亲自搜索均可'),
            btn(
              'visit:' + p,
              L.has(c.found, p) ? '办妥' : '前往',
              'map',
              'gold',
              L.has(c.found, p) || !s.energy || s.visited.includes(p),
            ),
          ),
        )
        .join('') +
      note('办法二 · 直接送去所需物资。') +
      row(
        desc(
          (c.pay === 3 ? '钱币' : R.goods[c.pay]) + ' × ' + c.amount,
          '当前有 ' + stock + (scarce ? '，将动用今晚物资' : ''),
        ),
        btn('relief:' + c.start, '送去', 'bag', '', stock < c.amount),
      ) +
      actions(btn('close', '稍后再说', 'back')),
  )
}
function forageInfo(v: View) {
  if (V.distant(v.outing!.place)) return Atlas.finds(v)
  const s = v.s!,
    run = v.outing!,
    t = R.trip(s, run.place),
    other = L.extraItem(s, run.place, t.item),
    souvenir = L.trinket(s, run.place)
  const finds = [
    [R.goods[t.item] + ' +1', R.icons[t.item]],
    [R.goods[other] + ' +1', R.icons[other]],
    ['钱币 +4', 'coin'],
    [souvenir < 0 ? '口碑 +2' : L.collections[run.place][souvenir % 3], 'star'],
    [(run.place ? R.goods[t.item] : '钱币') + ' +' + t.bonus, 'bolt'],
  ]
  return { s, run, t, finds }
}
export function fieldMarks(v: View) {
  const { s, run, t, finds } = forageInfo(v)
  return L.spots(s, run.place)
    .map(({ x, y }, i) => {
      if (L.has(run.mask, i)) return ''
      const kind = i === 3 ? 'memory' : i === 4 ? 'risk' : ''
      const sub =
        i === 4
          ? '风险 ' + t.risk + '%'
          : i === 3
            ? V.distant(run.place)
              ? V.found(s, run.place - 4)
                ? '集邮'
                : '线索'
              : '纪念品'
            : ''
      return `<div class="find-mark ${kind}" style="left:${x / 16}%;top:${(y - [102, 86, 84, 97, 110][i]) / 9}%">${btn('reach:' + i, '<span>' + finds[i][0] + (sub ? '<small>' + sub + '</small>' : '') + '</span>', finds[i][1], '', false, '拾取' + finds[i][0])}</div>`
    })
    .join('')
}
export function fieldHud(v: View) {
  const { s, run, t, finds } = forageInfo(v)
  const cap = L.packSize(s, v.id),
    selected = finds.map((_, i) => i).filter((i) => L.has(run.mask, i))
  const full = selected.length >= cap
  const sharing = v.peers.some(
    (p) =>
      p.id !== v.id &&
      (p.away === run.place || (V.distant(run.place) && p.away !== undefined && V.distant(p.away))),
  )
  const q = C.errands(s, run.place)[0]
  const bonus = t.bonusGoods
  const prize = [
    R.goods[t.item] + ' ×' + t.amount,
    V.distant(run.place) ? Atlas.cargo(s, run.place) : t.cash ? t.cash + ' 币' : '',
    bonus ? R.goods[bonus.item] + ' ×' + bonus.qty : '',
  ]
    .filter(Boolean)
    .join('、')
  return `<div class="lane-top panel trail">${btn('abandon', '返回', 'back')}<strong>${R.places[run.place]}</strong><span>${icon('bolt')}剩 ${s.energy} 次</span></div>
 <div class="field-base panel"><b>${icon(R.icons[t.item])}基础收获</b> ${prize}${sharing ? '<small>队友在场，只能结算一次</small>' : ''}${q ? '<small>带回时办妥「' + q.title + '」</small>' : ''}</div>
 <div class="lane-dock panel"><div class="lane-status ${L.has(run.mask, 4) ? 'warn' : ''}">${L.has(run.mask, 4) ? '冒险箱有 ' + t.risk + '% 概率落空，店况 −1' + (s.hp === 1 ? (F.canRescue(s) ? '，会消耗守夜灯' : '，可能结束本局') : '，其余收获保留') : full ? '背包已满，点背包里的物品可放回' : '<span class="desktop-hint">点物品走近拾取，或用方向键移动、E 拾取</span><span class="touch-hint">轻点物品拾取，再点背包可放回</span>'}</div>
 <div class="lane-controls"><b>${icon('bag')}背包 ${selected.length}/${cap}</b><div class="pack">${Array.from(
   { length: cap },
   (_, k) => {
     const i = selected[k]
     return i === undefined
       ? '<span class="pack-empty">＋</span>'
       : btn('drop:' + i, finds[i][0], finds[i][1], '', false, '放回' + finds[i][0])
   },
 ).join(
   '',
 )}</div>${btn('bring', V.distant(run.place) && s.cash < V.fee(s, run.place) ? '路费不足' : '带回店里', 'check', 'gold', !selected.length || (V.distant(run.place) && s.cash < V.fee(s, run.place)))}</div></div>`
}
