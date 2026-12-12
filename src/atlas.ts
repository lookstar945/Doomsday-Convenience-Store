import type { View } from './ui'
import * as R from './rules'
import * as V from './voyage'
import * as S from './seasons'
import * as W from './workshop'
import { size, packSize } from './lanes'
import { art, customer, portrait } from './art'
import { btn, box, icon } from './controls'
import { muted } from './sound'

const count = (w: V.Voyage) => w.visits.reduce((a, b) => a + b, 0)
const dates = (d: number) => '第 ' + d + ' 天'
const price = (n: number) => (n ? '路费 ' + n + ' 币' : '免路费')
const seasonal = (s: R.State) =>
  S.season(s.day)
    .picks.map((i) => W.recipes[i].name)
    .join('、')
export function badge(s: R.State) {
  const w = s.voyage
  if (!w) return ''
  const pending = w.pending,
    clue = V.secret(w)
  return btn(
    pending ? 'roadEvent' : clue ? 'voyage:2' : 'voyage',
    pending ? '回信' : clue ? '谜底' : '远行',
    pending ? 'mail' : 'map',
    'mini far-btn ' + (pending || clue ? 'gold' : 'jade'),
    false,
    pending ? '回信（G）' : clue ? '查看谜底（G）' : '四季远行（G）',
  )
}
export const mapLink = (s: R.State) =>
  s.voyage ? `<div class="beyond">${btn('voyage', '四季远行', 'map', 'jade')}</div>` : ''
export function guide() {
  return `<p class="note">百日经营和无尽模式可远行。点「远行」、地图中央的路牌或按 G，迎着四季去找那封信。</p>
  <div class="row"><div><strong>每天一趟 · 共用 1 次探索</strong><small>第 1、8、18 天陆续开放三个地点。点地上的物品走近拾取，带回时结算路费。全店每天只结算一趟，先返回的人负责答复，房主也可以代答。</small></div></div>
  <div class="row"><div><strong>青绿色标记的行李箱</strong><small>首次带回可得到当地的线索和一枚邮票。重访可继续集邮。路上的人会请你帮忙，愿意帮忙就能在两天后收到回礼，也可挣零工钱。收摊时未答复的请求会结束。</small></div></div>
  <div class="row"><div><strong>每季 25 天</strong><small>天气、探索加成和工坊热卖品跟随季节改变。每季可用邮票、工坊成品和钱币建一处驿站，效果一直保留。错过可以在无尽模式等来年。</small></div></div>`
}
export function result(s: R.State) {
  const w = s.voyage
  return w
    ? `<div class="trail-result"><strong>${w.signal < 0 ? '四季远行' : V.endings[w.signal].name} · 远行 ${count(w)} 次</strong><small>线索 ${size(w.clues)} / 3　驿站 ${size(w.lights)} / 4　帮助街坊 ${w.helped} 次</small></div>`
    : ''
}
export function summary(s: R.State) {
  const w = s.voyage!
  return `<div class="story-slip"><div><b>四季远行 · ${S.season(s.day).name}季</b><small>线索 ${size(w.clues)}/3　邮票 ${w.stamps} 枚　驿站 ${size(w.lights)}/4</small></div>${btn('voyage', '出发', 'map', 'jade')}</div>`
}
export function news(s: R.State) {
  if (!s.voyage) return ''
  const m = S.season(s.day)
  if ((s.day - 1) % 25 === 0 || s.day === s.voyage.start)
    return `<div class="story-slip"><div><b>${m.name} · ${m.title}</b><small>${seasonal(s)}，街市每件加 3 币。</small></div>${btn('voyage:1', '看驿站', 'map', 'jade')}</div>`
  if (V.places.some((p) => p.day === s.day)) return summary(s)
  if (V.secret(s.voyage))
    return `<div class="story-slip"><b>星图上的频率接通了。</b>${btn('voyage:2', '收听', 'stock8', 'gold')}</div>`
  if (S.until(s.day) <= 3 && !S.built(s, S.quarter(s.day)))
    return `<div class="story-slip"><b>本季还剩 ${S.until(s.day)} 天</b>${btn('voyage:1', '查看驿站', 'map')}</div>`
  return ''
}
export function warn(s: R.State) {
  const pending = s.voyage?.pending
  const note = pending
    ? `<div class="story-slip"><div><strong>${V.tales[pending.card].title}</strong><small>收摊后请求会结束，带回的物资和线索保留。</small></div>${btn('roadEvent', '回信', 'mail', 'gold')}</div>`
    : ''
  return (
    note +
    (s.voyage && S.until(s.day) === 1
      ? `<div class="story-slip"><div><strong>明天入${S.season(s.day + 1).name}</strong><small>${S.season(s.day + 1).text}</small></div>${btn('voyage:1', '季末驿站', 'map')}</div>`
      : '')
  )
}

export function finds(v: View) {
  const run = v.outing!,
    s = v.s!,
    p = V.places[run.place - 4],
    t = V.preview(s, run.place, R.sky(s))
  const repeat = V.found(s, run.place - 4)
  return {
    run,
    s,
    t,
    finds: [
      [R.goods[t.item] + ' +2', R.icons[t.item]],
      [R.goods[t.other] + ' +' + t.qty, R.icons[t.other]],
      ['钱币 +' + t.cash, 'coin'],
      [repeat ? '邮票 +1' : p.find, repeat ? 'mail' : p.icon],
      [R.goods[t.other] + ' +' + t.bonus, 'bolt'],
    ],
  }
}
export function cargo(s: R.State, i: number) {
  const t = V.preview(s, i, R.sky(s))
  return (t.extra ? R.goods[t.other] + ' ×1、' : '') + price(t.fee)
}

function routes(v: View) {
  const s = v.s!,
    w = s.voyage!
  const busy = v.peers.some((p) => p.id !== v.id && p.away !== undefined && V.distant(p.away))
  const status =
    w.last === s.day
      ? '今日已远行，明天再出发。'
      : busy
        ? '队友正在远行。每天只能结算一趟，以最先带回的背包为准。'
        : '每天一趟，占用 1 次探索。带回时扣路费，背包可装 ' + packSize(s, v.id) + ' 件。'
  const cards = V.places
    .map((p, k) => {
      const i = k + 4,
        t = V.preview(s, i, R.sky(s)),
        locked = !V.open(s, i),
        done = V.found(s, k)
      const reason = locked
        ? dates(p.day) + ' 开放'
        : w.last === s.day
          ? '明日再来'
          : !s.energy
            ? '没有体力'
            : s.cash < t.fee
              ? '路费不足'
              : '前往搜索'
      const stock = icon(R.icons[t.item]) + R.goods[t.item] + ' ×' + t.amount
      const tag = done ? '已找回 · ' + p.find : locked ? '未踏足' : '寻找 · ' + p.find
      return `<article class="destination ${locked ? 'shut' : ''}"><div class="scenery" style="background-image:url('${art(p.scene)}')"><span>${price(t.fee)}</span><b>${p.name}</b></div>
      <div class="dest-copy"><p>${p.line}</p><div class="route-loot"><b>${stock}</b>${locked ? '' : `<span>${icon(R.icons[t.other])}${R.goods[t.other]} ×${t.qty}可拾</span>`}</div>
      <div class="ink-tag ${done ? 'signed' : ''}">${icon(done ? 'check' : p.icon)}${tag}</div>
      ${btn('depart:' + i, reason, locked ? 'moon' : 'right', locked ? '' : 'gold', !V.available(s, i))}</div></article>`
    })
    .join('')
  return `<div class="journey-notice">${w.pending ? btn('roadEvent', '答复 · ' + V.tales[w.pending.card].title, 'mail', 'gold') : V.secret(w) ? btn('tab:2', '三条线索齐了 · 去听录音', 'stock8', 'gold') : status}</div>
  <div class="destinations">${cards}</div>
  <div class="route-tip">${icon('bag')}${w.clues === 7 ? '每次带回邮票都能积攒驿站材料。' : '先找青绿色标记，带回线索和邮票。'}${btn('map', '街区地图', 'map')}</div>`
}
function stations(v: View) {
  const s = v.s!,
    w = s.voyage!,
    q = S.quarter(s.day)
  const g = S.gifts[q],
    r = W.recipes[g.ware],
    now = S.built(s, q)
  const spare = Math.max(0, s.workshop!.stock[g.ware] - W.reserved(s.workshop!, g.ware))
  const costs = [
    ['mail', '邮票', w.stamps, g.stamps],
    ['ware' + g.ware, r.name, spare, g.n],
    ['coin', '钱币', s.cash, g.cash],
  ] as const
  const yearStart = Math.floor((s.day - 1) / 100) * 100
  const list = S.gifts
    .map(
      (item, k) =>
        `<div class="month ${k === q ? 'active' : ''}"><strong>${S.calendar[k].name} · ${item.name}</strong><small>${S.built(s, k) ? '已建成' : k === q ? '本季开放' : '第 ' + (yearStart + k * 25 + 1) + '–' + (yearStart + k * 25 + 25) + ' 天'}</small></div>`,
    )
    .join('')
  return `<div class="season-strip">${list}</div>
  <div class="station-paper"><div class="station-head">${icon('ware' + g.ware)}<div><strong>${g.name}</strong><small>${g.perk}</small></div></div>
  ${now ? `<p>${g.line}</p>` : `<div class="road-bill">${costs.map(([pic, name, n, cost]) => `<span class="${n < cost ? 'danger' : ''}">${icon(pic)}${name}<b>${n} / ${cost}</b></span>`).join('')}</div><small>所需成品只统计未给订单预留的份数。错过本季，无尽模式来年再建。</small>`}
  <div class="route-actions">${btn('recipe:' + g.ware, '去加工', 'hammer')}${btn('lightRoad:' + q, now ? '已建成' : v.id ? '由房主建造' : '建造驿站', 'lamp', 'gold', !!v.id || !V.canBuild(s, q))}</div></div>
  <div class="season-note"><b>${S.season(s.day).text}</b><small>${S.active(s) ? '当季热卖 · ' + seasonal(s) + '每件多卖 3 币。' : '导入当天保留原报价，明早开始计算季节加成。'} 驿站建成后跨季生效。</small></div>`
}
function notebook(v: View) {
  const s = v.s!,
    w = s.voyage!
  const clues = V.places
    .map((p, k) => {
      const has = V.found(s, k)
      return `<div class="postmark ${has ? 'known' : ''}">${icon(has ? p.icon : 'mail')}<div><strong>${p.name} · ${has ? p.find : '未找到'}</strong><small>${has ? p.code : '第 ' + p.day + ' 天起，找到青绿色标记，把行李箱带回来。'}</small></div></div>`
    })
    .join('')
  const ending = V.endings[w.signal]
  const radio = V.complete(w)
    ? btn('radio', muted ? '已静音' : '听电台曲', muted ? 'mute' : 'audio', 'radio-btn jade', muted)
    : ''
  const choice = ending
    ? `<div class="signal-text"><strong>${ending.name}</strong><p>${ending.line}</p><small>${ending.effect}</small></div>`
    : V.complete(w)
      ? `<div class="signal-text"><strong>第零号信件</strong><p>「灯火街，听到请回答。」熟悉的电台曲又响了。邮差小齐把最后一卷录音带放在柜台上。那个夜晚的声音，要送给谁听？</p><small>${v.id ? '等房主选择。' : '本局只能选一次。'}</small>
  <div class="route-actions">${V.endings.map((e, i) => btn('signal:' + i, `<span>${e.act}<small>${e.effect}</small></span>`, '', i ? '' : 'gold', !!v.id)).join('')}</div></div>`
      : `<div class="season-note">${icon('stock8')} 集齐三条线索，收听一段被遗忘的录音。</div>`
  return `<div class="post-book"><div class="route-subhead">${icon('mail')}无地址的信 ${radio}<span>线索 ${size(w.clues)} / 3</span></div>${clues}${choice}</div>`
}
function memories(s: R.State) {
  const w = s.voyage!
  const gifts = w.post
    .map((p) => {
      const c = V.tales[p.card]
      return `<div class="postmark known">${icon(R.icons[c.returnItem])}<div><strong>第 ${p.day} 天 · ${R.goods[c.returnItem]} +${c.qty}</strong><small>${R.people[c.who]}会给你寄回礼物。</small></div></div>`
    })
    .join('')
  return `<div class="route-subhead"><b>遇见 ${V.tales.filter((_, i) => w.decisions[i] != null && w.decisions[i] >= 0).length} / 12</b><span>相助 ${w.helped} 次　零工 ${w.traded} 次</span></div>${gifts}
  ${V.places
    .map(
      (p, k) =>
        `<div class="memo-place"><strong>${p.name} · 到访 ${w.visits[k]} 次</strong><div class="memo-pieces">${V.tales
          .slice(k * 4, k * 4 + 4)
          .map((c, index) => {
            const d = w.decisions[k * 4 + index]
            return d == null || d < 0
              ? '<div class="unknown">' + icon('mail') + '未相遇</div>'
              : `<div>${portrait(customer(c.who))}<b>${c.title}</b><small>${[c.give, c.trade, '擦肩而过'][d]}</small></div>`
          })
          .join('')}</div></div>`,
    )
    .join('')}`
}

export function event(v: View) {
  const s = v.s!,
    w = s.voyage!,
    e = w.pending!,
    c = V.tales[e.card],
    p = V.places[e.place - 4]
  const cost = c.item < 0 ? c.cost + ' 币' : R.goods[c.item] + ' ×' + c.cost
  const can = V.canAnswer(s, v.id),
    enough = V.canHelp(s, c)
  const risk = c.item >= 0 && R.count(s, c.item) - c.cost < (R.need(s)[c.item] ?? 0)
  const reply = `<div class="encounter-scene" style="background-image:linear-gradient(0deg,#101225df,transparent 85%),url('${art(p.scene)}')">${portrait(customer(c.who))}<div><small>${p.name} · ${R.people[c.who]}</small><strong>${c.title}</strong></div></div>
  <div class="road-payout"><b>带回</b>${e.summary}</div>
  ${e.clue ? `<div class="clue-line">${icon(p.icon)}<span>${p.code}</span></div>` : ''}
  <p>${c.ask}</p>
  <div class="encounter-choices">
  ${btn('respondRoad:0', `<span>${c.give} · ${cost}<small>口碑 +2，第 ${s.day + 2} 天收到${R.goods[c.returnItem]} ×${c.qty}</small></span>`, c.item < 0 ? 'coin' : R.icons[c.item], 'gold', !can || !enough)}
  ${btn('respondRoad:1', `<span>${c.trade}<small>立即获得 ${c.pay} 币</small></span>`, 'coin', 'jade', !can)}
  </div>
  <small class="reply-tip ${can && (risk || !enough) ? 'danger' : ''}">${!can ? '由出发的队友或房主答复。' : !enough ? '材料不足，可先回店补货，收摊前再答复。' : risk ? '相助后今晚的' + R.goods[c.item] + '会不够。' : '可先回店，收摊前点「回信」再决定。'}</small>
  <div class="route-actions">${btn('close', '先回店', 'back')}${can ? btn('respondRoad:2', '婉拒', 'right') : ''}</div>`
  return box('途中相遇', 'mail', reply, true, 'road-dialog encounter')
}
export function panel(v: View) {
  const s = v.s!,
    w = s.voyage!,
    q = S.season(s.day)
  const hero = `<div class="valley" style="background-image:linear-gradient(90deg,#101126f7 0%,#10132796 38%,transparent 72%),url('${art('voyage')}')">
    <div><b style="color:${q.color}">${q.name} · ${q.title}</b><span>第 ${s.day} 天　${R.weather[R.sky(s)]}</span></div>
    <strong>本季剩 ${S.until(s.day)} 天</strong>
    <div>${icon('bolt')}探索 ${s.energy} / ${R.energy(s)}　${icon('mail')}邮票 ${w.stamps}　${icon('coin')}${s.cash} 币</div></div>`
  const tabs = ['出发', '四季驿站', '无址信', '见闻簿']
    .map((label, i) =>
      btn('tab:' + i, label + (i === 2 && V.secret(w) ? ' ●' : ''), '', i === v.tab ? 'active' : ''),
    )
    .join('')
  const section =
    v.tab === 0 ? routes(v) : v.tab === 1 ? stations(v) : v.tab === 2 ? notebook(v) : memories(s)
  return box(
    '四季远行',
    'map',
    hero + '<div class="tabs">' + tabs + '</div>' + section,
    true,
    'road-dialog',
  )
}
