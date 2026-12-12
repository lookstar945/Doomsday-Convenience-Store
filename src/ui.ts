import * as R from './rules'
import * as street from './street'
import * as C from './episodes'
import { muted } from './sound'
import type { Peer } from './world'
import { slots } from './decor'
import { art, symbol, rank, rankNames, thresholds, points, portrait, staff, customer } from './art'
export type View = {
  s?: R.State
  modal: string
  tab: number
  where: number
  code: string
  id: number
  peers: Peer[]
  seats: { id: number; name: string }[]
  saved?: R.State
  manual?: R.State
  connected: boolean
  lastRoom: string
  name: string
  storage: boolean
  placing: number
  tip: string
  online: boolean
}
const pict: Record<string, string> = {
  coin: '<path fill="#ee962a" d="M8 2h8v2h4v4h2v9h-3v3h-3v2H8v-2H5v-3H2V8h2V4h4z"/><path fill="#ffda60" d="M8 4h8v2h2v9h-2v3H7v-2H5V7h3z"/><path fill="#a6522b" d="M10 8h5v6h-5z"/>',
  food: '<path fill="#d44436" d="M5 4h14v16H5z"/><path fill="#ffdf9c" d="M5 10h14v5H5z"/><path fill="#c2d0c3" d="M4 2h16v4H4zm0 16h16v4H4z"/><path fill="#9c4033" d="M10 11h4v3h-4z"/>',
  water:
    '<path fill="#75d7fc" d="M9 4h6v3l4 4v10H5V11l4-4z"/><path fill="#2781d5" d="M8 1h8v4H8zM5 13h14v5H5z"/><path fill="white" d="M8 10h2v5H8z"/>',
  gear: '<path fill="#a7bcc9" fill-rule="evenodd" d="M9 2h6v3l2 1 3-1 2 5-3 2 1 2 2 2-3 4-3-1-2 1v3H9v-3l-2-1-3 1-3-5 3-2v-2l-3-2 3-5 3 2 2-1zM9 10v5h6v-5z"/>',
  heart:
    '<path fill="#f36a58" d="M2 6h2V4h6v2h4V4h6v2h2v8h-3v3h-3v2h-3v3h-2v-3H8v-2H5v-3H2z"/><path fill="#ffd7ab" d="M5 7h4v3H5z"/>',
  star: '<path fill="#ffcf56" d="M10 2h4v4h2v2h6v4h-3v3h-2v6h-3v-2h-4v2H6v-7H4v-2H2V8h6V6h2z"/>',
  bolt: '<path fill="#ffd95c" d="M12 1h7l-5 8h6L8 23l2-9H4z"/>',
  sun: '<path fill="#ffcb58" d="M7 7h10v10H7zM11 1h2v4h-2zm0 18h2v4h-2zM1 11h4v2H1zm18 0h4v2h-4zM4 4h2v2H4zm14 0h2v2h-2zM4 18h2v2H4zm14 0h2v2h-2z"/>',
  lamp: '<path fill="#ffbe58" d="M8 4h8v3h4v13H4V7h4z"/><path fill="#e15839" d="M4 6h16v3H4zm0 11h16v4H4z"/><path fill="#fff5cd" d="M10 10h4v6h-4z"/>',
  play: '<path fill="currentColor" d="M6 3v18l14-9z"/>',
  pause: '<path fill="currentColor" d="M5 4h5v16H5zm9 0h5v16h-5z"/>',
}
const paths: Record<string, string> = {
  snow: 'M12 2v20M4 7l16 10M20 7L4 17M9 4l3 3 3-3M9 20l3-3 3 3M4 11l4-2V5M20 11l-4-2V5M4 13l4 2v4M20 13l-4 2v4',
  wind: 'M2 8h11c5-1 1-8-2-4M3 12h16c5 0 3-8-1-5M4 16h9c5 0 4 7-1 4',
  users: 'M3 20v-3q0-4 6-4t6 4v3M9 4a3 3 0 1 0 .01 0 M16 4a3 3 0 0 1 0 6m1 3q5 0 5 5v2',
  book: 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
  bag: 'M5 21V9l3-4h8l3 4v12zM9 5V2h6v3m-6 9h6v4H9zM2 13v6m20-6v6',
  map: 'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6 3V6',
  hammer: 'M3 21l-1-2L13 8l-3-3 3-3 8 4 1 4-4 4-3-3z',
  moon: 'M20 15A9 9 0 1 1 9 3Q6 17 20 15Z M17 2v6m-3-3h6',
  close: 'M5 5l14 14M5 19 19 5',
  right: 'M8 5l7 7-7 7',
  back: 'M20 12H4l7-7M4 12l7 7',
  audio: 'M2 9h5l5-5v16l-5-5H2zM16 8q4 4 0 8m3-11q7 7 0 14',
  mute: 'M2 9h5l5-5v16l-5-5H2zM16 9l6 6m0-6-6 6',
  save: 'M3 3h14l4 4v14H3zM7 3v6h9V3M8 21v-7h8v7',
  shop: 'M2 10l2-7h16l2 7-3 2-4-2-3 2-4-2-3 2zM5 12v9h14v-9m-9 9v-6h4v6',
  box: 'M2 7l10-5 10 5v10l-10 5-10-5zM2 7l10 5 10-5m-10 5v10M7 5l10 5',
  mail: 'M2 5h20v14H2zM3 6l9 7 9-7',
  rain: 'M6 15H5A4 4 0 0 1 5 7a6 6 0 0 1 12 0 4 4 0 0 1 1 8h-1M9 15l-2 5m7-5-2 5',
  check: 'M3 12l6 6L21 5',
  plus: 'M12 4v16M4 12h16',
  minus: 'M4 12h16',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
  cat: 'M4 8V3l6 4h4l6-4v8q4 10-8 10T4 8M8 12v1m8-1v1m-5 3h2',
  flag: 'M5 22V3l14 2-3 4 3 5-14-2',
}
export function icon(k: string) {
  if (!k) return ''
  const graphic = symbol(k)
  if (graphic) return graphic
  return `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">${pict[k] || `<path d="${paths[k]}" stroke="currentColor" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`}</svg>`
}
export function btn(id: string, label: string, pic = '', cls = '', disabled = false, title = '') {
  return `<button data-a="${id}" class="${cls}" ${disabled ? 'disabled' : ''} ${title ? 'title="' + title + '" aria-label="' + title + '"' : ''}>${icon(pic)}${label}</button>`
}
const square = (id: string, pic: string, title: string) => btn(id, '', pic, 'square', false, title)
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
  return `<div class="shade"></div><div class="title-tools">${tools()}</div>
 <main id="title"><div class="eyebrow"><i></i>灯 火 街 生 存 手 记<i></i></div>
 <h1>末日<em>小卖部</em></h1><p>世界已经停摆，我的小店依然营业。</p>
 <div class="menu">
 ${v.saved ? btn('continue', `继续营业 <small>第 ${v.saved.day} 天</small>`, 'play', 'gold') : ''}
 ${btn(v.saved ? 'confirmNew' : 'new', v.saved ? '新开一家店' : '开始营业', v.saved ? 'plus' : 'play', v.saved ? '' : 'gold')}
 ${btn('lobby', '好友联机 <small>2–4 人</small>', 'users')}
 ${btn('help', '店主手册', 'book')}
 </div></main><footer><span>${icon('save')} ${v.storage ? '本地存档' : '临时模式 · 无法保存'}</span><span>灯火街　/　${import.meta.env.MODE === 'stories' ? '人情冷暖 0.3 先行版' : '试玩版 0.2'}</span></footer>`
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
  return `<header><div class="clock panel">${icon(weatherIcon(s))}<div><strong>${day(s.day)}</strong><small>${clock(s)}　${R.weather[R.sky(s)]}</small></div></div>
 <div class="stats panel">${resource('coin', s.cash, '钱币')}${R.goods
   .slice(0, 3)
   .map((g, i) => resource(R.icons[i], R.count(s, i), g))
   .join('')}${resource('heart', s.hp + '/6', '店况')}${resource('star', s.rep, '口碑')}</div>
 <div class="tools">${v.code ? btn('seats', v.peers.length + '/4', 'users', 'online') : ''}${sound()}${square('pause', 'pause', '暂停与存档')}</div></header>
 <div class="goalbar">${btn('journal', `<span>${rankNames[rank(s) - 1]}<small>店铺等级 ${rank(s)} / 5</small></span>`, 'lamp', 'mini shop-rank')}${btn('help', '手册', 'book', 'mini')}${storyButton(s)}</div>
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
    return slots.map(([x, y], i) => mark('place:' + i, x, y, '', 'plus', 'socket')).join('')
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
            : `<b>${R.goods[o.item]} ×${o.qty}</b><span>${icon('coin')}${o.price}</span>`,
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
          seen = s.visited.includes(i)
        return `<div class="pin" style="left:${x}%;top:${y}%">${btn('visit:' + i, `<span>${C.errands(s, i).length ? '<b class="quest-flag">委托</b>' : ''}${R.places[i]}<small>${seen ? '已搜过' : R.goods[t.item] + ' ×' + t.amount + (i === 0 ? ' ＋' + t.cash + ' 币' : '')}</small></span>`, seen ? 'check' : R.icons[t.item], seen ? '' : 'gold', seen || !s.energy)}</div>`
      })
      .join('') +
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
function box(title: string, pic: string, body: string, close = true, cls = '') {
  return `<div class="overlay"><section class="panel popup ${cls}" role="dialog" aria-label="${title}">
 <div class="head">${icon(pic)}<h2>${title}</h2>${close ? square('close', 'close', '关闭') : ''}</div>
 <div class="content">${body}</div></section></div>`
}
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
  const w = R.sky({ ...s, day: s.day + days })
  return s.street
    ? `<div class="forecast"><b>${days ? '明日' : '今日'} · ${R.weather[w]}</b> ${R.forecast[w]}</div>`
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
  if (p === 'lobby')
    return box(
      '好友联机',
      'users',
      !v.online
        ? note(
            import.meta.env.MODE === 'stories'
              ? '单机文件仅供离线试玩。人情冷暖联机测试请打开本机的 4175 端口试玩页。'
              : '当前为离线文件。请双击项目中的「启动游戏.cmd」，从本地网页进入联机。',
          )
        : person +
            actions(btn('create', '创建新房间', 'plus', 'gold')) +
            `<label>六位邀请码<input id="joincode" maxlength="6" autocomplete="off" inputmode="numeric" placeholder="输入房主的邀请码" value="${v.lastRoom}"></label>` +
            actions(btn('join', v.lastRoom ? '加入 / 重返房间' : '加入房间', 'users')) +
            note(
              '同一服务内可联机，最多 4 人。共享店铺、物资和资金，由房主收摊。联机进度单独保存在房间。',
            ) +
            note('本机服务默认仅此电脑可用。局域网需按项目说明开启，未接入公网。'),
    )
  if (p === 'help') {
    return box(
      '店主手册',
      'book',
      tabs(v.tab, ['开张', '过夜', '成长', '操作']) +
        [
          note('停电后第一个清晨。你和橘猫守着灯火街上最后一家小卖部。') +
            (import.meta.env.MODE === 'stories'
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
            row(desc('第 7 天有暴雨', '每逢第 7 天会有暴雨，额外损伤可用灯塔抵御。店况归零即结束。')) +
            row(desc('建设和修理', '先消耗过夜物资，再收取设施产出。可在工作台用零件修复店面。')),
          note('攒足 35 币、5 个零件和 6 点口碑，修好第一层灯塔。守住 100 天后可以继续无尽模式。') +
            row(
              desc(
                import.meta.env.MODE === 'stories' ? '每局最多学 15 项专长' : '每 3 天选择专长',
                import.meta.env.MODE === 'stories'
                  ? '前 18 天每 3 天选一次，之后每 9 天选一次。第 6 天起可抽到全部 30 项中的任意一项。'
                  : '最多三选一，共 12 项。用省水、贸易、改造等能力发展店铺。',
              ),
            ) +
            row(
              desc('社区和伙伴', '处理来信和喂猫都能改变口碑。雇人后每晚发薪，欠薪会失去伙计和 1 点店况。'),
            ) +
            (import.meta.env.MODE === 'stories'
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
            row(desc('快捷键', '1 货架　2 探索　3 建设　4 伙伴　5 日志　6 收摊。Esc 返回或暂停。')) +
            row(desc('存档', '每次操作后自动保存。暂停菜单可另存一份单机备份。联机房间与单机互相独立。')) +
            row(desc('好友合作', '共享物资和进度。房主选专长、解雇和收摊。点击顶栏人数查看邀请码。')),
        ][v.tab] +
        actions(btn('close', v.s ? '回到店里' : '知道了', 'check', 'gold')),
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
    const win = s.mode === 'won'
    return box(
      win ? '第一百个清晨以后' : '灯火暂熄',
      win ? 'lamp' : 'moon',
      `<img class="ending" src="${art(win ? 'town' : 'title')}" alt="灯火街">` +
        note(
          win
            ? s.district === 6 && s.levels[4] === 3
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
          (v.code
            ? actions(btn('seats', '房间 ' + v.code, 'users'))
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
                  v.peers.some((a) => a.id === q.id) ? '在线' : '离线',
                ),
                host && q.id !== 0 ? btn('remove:' + q.id, '移除') : '',
              ),
            )
            .join('') +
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
        have = s.shelf[i] >= qty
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
            amount(3, o.price),
            'demand',
          ) +
          (have
            ? ''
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
          row(desc('原价成交', '口碑 +1'), btn('deal:0', '收 ' + o.price + ' 币', 'coin', 'gold', !have)) +
          row(
            desc('试着抬价', o.odds + '% 成交，失败口碑 −1' + (R.perk(s, 28) ? '，成功 +1' : '')),
            btn('deal:1', '要 ' + (o.price + o.extra) + ' 币', 'coin', '', !have),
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
        (t.bonusGoods
          ? storySlip('热销补货', '额外带回 ' + R.goods[t.bonusGoods.item] + ' × ' + t.bonusGoods.qty)
          : '') +
          C.errands(s, id)
            .map((p) => storySlip(p.title, p.task + '。两种探索方式都可以办妥。'))
            .join('') +
          note(
            [
              '翻翻候车厅的储物柜，最后一班车已经开走了。',
              '沿着旧楼梯往上，玻璃房里一片新绿。',
              '泵站又能用了，带好空瓶子。',
              '在废弃的修车棚里搜集拆下来的零件。',
            ][id],
          ) +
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
                  '守住 100 天　' + s.record + '/100',
                  '累计成交 ' + s.sales + ' 单，今天收入 ' + s.income + ' 币。',
                ),
              ) +
              row(
                desc(
                  '下次暴雨 · 第 ' + Math.ceil(s.day / 7) * 7 + ' 天',
                  '明日天气 · ' + R.weather[R.sky({ ...s, day: s.day + 1 })],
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
          weatherNote(s, 1) +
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
              ? '店况将归零，这次经营会结束。'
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
              host ? (damage >= s.hp ? '确认结束' : '确认过夜') : '等待房主',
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
          weatherNote(s, 0) +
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
