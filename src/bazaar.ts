import * as W from './workshop'
import * as R from './rules'
import { art, customer, portrait } from './art'
import { btn, icon, box } from './controls'
import type { View } from './ui'

const counter = (w: W.Workshop) => W.recipes.filter((_, i) => W.marked(w, i)).length
const due = (s: R.State, t: W.Ticket) => (t.due === s.day ? '今日收摊前' : '第 ' + t.due + ' 天收摊前')
const spare = (w: W.Workshop) => W.limit(w) - w.used
const tile = (i: number) => icon('ware' + i)
const unlockedOn = (i: number) => Math.max(...W.recipes[i].parts.map(([id]) => R.unlockDay(id)))
export function badge(s: R.State) {
  const w = s.workshop!,
    t = w.ticket,
    ready = W.ready(w)
  return btn(
    t ? 'workshop:1' : 'workshop',
    ready ? '交单' : t?.due === s.day ? '急单' : '工坊',
    'ware11',
    'mini kiosk ' + (ready || t?.due === s.day || (!w.used && s.day === 1) ? 'gold' : ''),
    false,
    '灯火工坊（B）',
  )
}
export function news(s: R.State) {
  const p = W.promoted(s)
  return p
    ? `<div class="mill-news"><div><b>${R.goods[p.cheap]}</b> 进货 −2　<b>${R.goods[p.wanted]}</b> 顾客出价 +3</div>${btn('workshop:2', '行情', 'ware8')}</div>`
    : ''
}
export function freight(s: R.State) {
  const w = s.workshop
  if (!w || w.route !== 0) return ''
  const fee = W.freight(s)
  const can = W.truck(s)
  const title = w.rushed ? '今日货车已送达' : can ? '任选一种，送到仓库' : '今天散卖一件后可叫车'
  return `<div class="mill-truck"><div><b>加急货车 · ${fee} 币</b><small>${title} · 每天 1 趟</small></div>${
    can
      ? '<div>' +
        R.goods
          .slice(0, 3)
          .map((name, i) =>
            btn(
              'freight:' + i,
              name + ' +2',
              R.icons[i],
              R.count(s, i) < R.need(s)[i] ? 'gold' : '',
              s.cash < fee,
            ),
          )
          .join('') +
        '</div>'
      : ''
  }</div>`
}
export function deadline(s: R.State) {
  const w = s.workshop,
    t = w?.ticket
  return w && t
    ? `<div class="story-slip"><div><strong>${W.orderNames[t.kind]} · ${due(s, t)}</strong><small class="${t.due === s.day ? 'danger' : ''}">${W.ready(w) ? '已备齐，记得手动交单。' : '工坊为你留好了已有的成品。'}${t.due === s.day ? '今晚失约扣 2 口碑。' : ''}</small></div>${btn('workshop:1', W.ready(w) ? '去交单' : '去工坊', 'ware11', 'gold')}</div>`
    : ''
}
export function history(s: R.State) {
  const w = s.workshop
  return w
    ? `<div class="mill-ledger"><b>灯火工坊 · ${W.routes[w.route]?.[0] ?? '自由经营'}</b><small>加工 ${w.crafted} 件　散卖 ${w.sold} 件　交单 ${w.filled} 次　失约 ${w.missed} 次</small><small>交货印记 ${counter(w)} / 8　工坊总收入 ${w.earned} 币</small></div>`
    : ''
}
export function guide() {
  return `<div class="note">百日开店和无尽经营可用。点左上角工坊或按 B，第一天就能煮汤、做提灯。雪夜专列每日挑战沿用原规则。</div>
  <div class="row"><div><b>先留今晚的口粮</b><small>加工先用仓库，再取货架。成品可过夜，不抵扣生存物资。每天有 2 次基础加工机会，收摊后重置。</small></div></div>
  <div class="row"><div><b>接单或赶集</b><small>散卖同一款，下一件少收 4 币，最多降 8 币。接单就锁价，按时手动交付。每天最多交 1 单，过期扣 2 口碑，成品保留。工坊交易不推进顾客队伍。</small></div></div>
  <div class="row"><div><b>和好友合开工坊</b><small>房主决定接单、经营路线与扩建。队友都能采购、加工、散卖和交单。加工次数全店共享。交齐 8 种成品的订单后，解锁灯火夜市大单。</small></div></div>`
}

function recipeButton(s: R.State, i: number, selected: number) {
  const w = s.workshop!,
    r = W.recipes[i],
    can = W.unlocked(s, i),
    held = W.reserved(w, i)
  const mark = held ? '订单' : W.marked(w, i) ? '✓' : ''
  return btn(
    'recipe:' + i,
    `${tile(i)}<b>${r.name}</b><small>${can ? '存 ' + w.stock[i] + ' 件' : '第 ' + unlockedOn(i) + ' 天'}</small>${mark ? '<em>' + mark + '</em>' : ''}`,
    '',
    'formula' + (can ? '' : ' later') + (i === selected ? ' chosen' : ''),
  )
}
function detail(s: R.State, i: number) {
  const w = s.workshop!,
    r = W.recipes[i],
    known = W.unlocked(s, i),
    left = spare(w)
  const price = W.quote(s, i, R.sky(s)),
    later = W.quote(s, i, R.tomorrow(s), true)
  const have = r.parts.every(([k, n]) => R.count(s, k) >= n)
  const low: string[] = []
  let replacement = 0,
    availableToday = true
  const materials = r.parts
    .map(([k, n], idx) => {
      const back = idx === 0 && W.refund(w)
      const available = k < s.bag.length,
        owned = available ? R.count(s, k) : 0
      const cost = R.buyPrice(s, k)
      const used = n - Number(back)
      if (!available || s.stock[k] < used) availableToday = false
      for (let m = 0; m < used; m++) replacement += R.buyPrice(s, k, m)
      const after = owned - used
      if (known && after < (R.need(s)[k] ?? 0)) low.push(R.goods[k])
      return `<div class="mill-material">${icon(R.icons[k])}<div><b>${R.goods[k]} ×${n}</b><small class="${n > owned ? 'danger' : ''}">${available ? '有 ' + owned + (back ? ' · 返 1' : '') : '第 ' + R.unlockDay(k) + ' 天到货'}</small></div>${available ? btn('buy:' + k, s.stock[k] ? '进 1 · ' + cost + ' 币' : '售罄', '', '', !s.stock[k] || s.cash < cost) : ''}</div>`
    })
    .join('')
  const held = W.reserved(w, i)
  const warning = !known
    ? '第 ' + unlockedOn(i) + ' 天原料到齐后开放。'
    : !left
      ? '今天的加工次数已用完。'
      : !have
        ? '还缺原料，可以直接在上方进货。'
        : low.length
          ? '加工后，今晚的' + low.join('、') + '不足。'
          : r.parts.some(([k, n]) => s.bag[k] < n)
            ? '将动用货架上的原料。'
            : '先用仓库，再取货架。成品可过夜。'
  const diff = price.pay - replacement
  const margin =
    known && left
      ? availableToday
        ? '按现价补料 ' + replacement + ' 币，散卖价差 ' + (diff > 0 ? '+' : '') + diff + ' 币'
        : '今日进货额度不够补回用料。'
      : ''
  const info = held ? '订单 ' + Math.min(held, w.stock[i]) + '/' + held : '库存 ' + w.stock[i]
  return `<section class="mill-card focus-recipe">
  <div class="mill-heading">${tile(i)}<div><strong>${r.name}</strong><small>${info}　${W.marked(w, i) ? '已集印' : known ? '待集印' : '未解锁'}</small></div></div>
  ${materials}
  <small class="mill-warning ${known && have && left && low.length ? 'danger' : ''}">${warning}</small>
  <div class="mill-pay"><span>街市 ${price.pay} 币</span><span>明日 ${later.pay} 币</span></div>
  ${margin ? `<small class="mill-margin ${diff < 0 && availableToday ? 'danger' : ''}">${margin}</small>` : ''}
  <div class="mill-actions">${btn('craft:' + i, known ? '加工 1 件' : '未开放', 'hammer', 'gold', !known || !left || !have)}${btn('retail:' + i, held && w.stock[i] <= held ? '订单预留' : '散卖 1 件', 'coin', '', w.stock[i] <= held)}</div>
  </section>`
}
function studio(s: R.State, n: number) {
  const w = s.workshop!,
    t = w.ticket
  const sub = t
    ? W.ready(w)
      ? '已备齐，交付可获口碑'
      : due(s, t) + '交货'
    : w.last === s.day
      ? '明早更新订单'
      : '挑一张订单'
  const desc = t
    ? t.needs.map(([i, q]) => W.recipes[i].name + ' ' + Math.min(q, w.stock[i]) + '/' + q).join('　')
    : w.last === s.day
      ? '今天已交单'
      : s.day === 1
        ? '新手推荐 · 番茄浓汤急单'
        : '每日更新 · 接单锁价'
  return `<div class="mill-studio"><section class="cookbook"><div class="shelf-title"><b>配方簿</b><span>交货印记　${counter(w)} / 8</span></div>
  <div class="mill-grid">${W.recipes.map((_, i) => recipeButton(s, i, n)).join('')}</div>
  <div class="mill-orderline">${icon('mail')}<div><b>${desc}</b><small>${sub}</small></div>${t && W.ready(w) ? btn('deliver:' + t.kind, '交单 +' + t.coins + ' 币', '', 'gold') : btn('tab:1', '看订单', 'right')}</div>
  </section>${detail(s, n)}</div>${freight(s)}`
}
function ticket(s: R.State, t: W.Ticket, host: boolean) {
  const w = s.workshop!,
    taken = !!w.ticket,
    done = W.ready(w, t),
    feasible = W.possible(s, t)
  const r = W.recipes[t.needs[0][0]]
  const who = t.kind === 2 ? 8 : r.client
  const line = t.kind === 2 ? '今晚沿街摆摊，给你留了个好位置。' : r.line
  const todo = t.needs.find(([k, n]) => w.stock[k] < n)
  const action = taken
    ? done
      ? btn('deliver:' + t.kind, '交付订单', 'check', 'gold')
      : btn('recipe:' + todo![0], '去做' + W.recipes[todo![0]].name, 'hammer', 'gold')
    : btn(
        'acceptOrder:' + t.kind,
        !host ? '由房主接单' : feasible ? '接下订单' : '加工次数不足',
        'mail',
        t.kind === 0 ? 'gold' : '',
        !host || !feasible,
      )
  return `<section class="mill-card ticket"><div class="ticket-top">${portrait(customer(who))}<div><strong>${W.orderNames[t.kind]}</strong><small>${R.people[who]}</small></div></div>
  <div class="mill-speech">“${line}”</div>
  <div class="ticket-lines">${t.needs.map(([i, n]) => btn('recipe:' + i, `<b>${W.recipes[i].name}</b><span>${Math.min(w.stock[i], n)} / ${n}</span>${icon('right')}`, 'ware' + i, 'ticket-good' + (w.stock[i] >= n ? ' packed' : ''))).join('')}</div>
  <div class="ticket-reward">${icon('coin')}${t.coins} 币　${icon('star')}口碑 +${t.rep + (w.route === 2 ? 2 : 0)}${w.route === 2 ? ' · 修复 1' : ''}</div>
  <div class="mill-due">${due(s, t)}　${taken ? '已锁价' : '交货'}</div>${action}</section>`
}
function orders(s: R.State, host: boolean) {
  const w = s.workshop!
  const list = w.ticket ? [w.ticket] : W.board(s)
  const stamps = `<div class="mill-stamps"><div>${W.recipes.map((r, i) => `<span class="${W.marked(w, i) ? 'stamped' : ''}" title="${r.name}">${tile(i)}</span>`).join('')}</div><b>${W.festival(w) ? '夜市已开放' : '交齐 8 种成品，解锁夜市大单'} · ${counter(w)}/8</b></div>`
  if (!list.length)
    return (
      `<div class="mill-complete">${tile(10)}<strong>今日已交单</strong><p>明早再来看看街坊们的新委托。</p>${btn('tab:0', '继续加工', 'hammer', 'gold')}</div>` +
      stamps
    )
  return (
    `<p class="mill-note">${w.ticket ? '已为订单预留成品。备齐后点「交付订单」。' : '每天最多交一单，接下后不能换单。'}过期扣 2 口碑，成品保留。</p><div class="mill-cards">${list.map((t) => ticket(s, t, host)).join('')}</div>` +
    stamps
  )
}
function market(s: R.State) {
  const w = s.workshop!,
    weather = R.sky(s),
    tomorrow = R.tomorrow(s)
  const list = W.recipes
    .map((r, i) => {
      if (!W.unlocked(s, i)) return ''
      const a = W.quote(s, i, weather),
        b = W.quote(s, i, tomorrow, true)
      const delta = b.pay - a.pay
      const signal = delta > 0 ? '↑ ' + delta : delta < 0 ? '↓ ' + Math.abs(delta) : '持平'
      const effect = [
        a.seasonal ? '当季 +3' : '',
        a.weather ? '天气 +3' : '',
        a.bonus ? '商人 +5' : '',
        a.drop ? '饱和 −' + a.drop : '',
      ]
        .filter(Boolean)
        .join('　')
      return btn(
        'recipe:' + i,
        `<b>${r.name}<small>${effect || '库存 ' + w.stock[i]}</small></b><span>${a.pay} 币</span><span>${b.pay} 币</span><em class="${delta > 0 ? 'up' : ''}">${signal}</em>${icon('right')}`,
        'ware' + i,
        'mill-rate',
      )
    })
    .join('')
  const promo = W.promoted(s)
  return `<div class="mill-note">${promo ? '今日原料 · ' + R.goods[promo.cheap] + '进货每件少 2 币，顾客收购' + R.goods[promo.wanted] + '每件多付 3 币。' : '明天起会有原料特价与顾客加价。'}</div>${freight(s)}<div class="mill-card rates"><div class="rate-head"><b>成品散卖</b><span>今 · ${R.weather[weather]}</span><span>明 · ${R.weather[tomorrow]}</span><span>走势</span></div>${list}</div>
  <small class="mill-tip">每卖一件同款降 4 币，最多降 8 币，次日恢复。表中展示当前售价与按现有路线预估的明早首件售价。</small>`
}
function strategy(s: R.State, host: boolean) {
  const w = s.workshop!,
    change = W.canChange(s)
  const tip = !host
    ? '房主决定经营路线和扩建，全队共享效果。'
    : w.switchDay > s.day
      ? '第 ' + w.switchDay + ' 天起可改选，请在无委托、未加工和未收款时切换。'
      : change
        ? '选择一条全店共享的路线，7 天后可改选。个人职业仍然保留。'
        : '换路线需要在当天营业前，先完成手上的委托。'
  const cards = W.routes
    .map(([name, skill, tag], i) => {
      const selected = w.route === i
      return `<section class="mill-card vocation ${selected ? 'chosen' : ''}">${tile(8 + i)}<strong>${name}</strong><small>${tag}</small><p>${skill}</p>${btn('route:' + i, selected ? '经营中' : !host ? '由房主选择' : change ? '选择路线' : '暂不可选', selected ? 'check' : '', selected ? 'gold' : '', selected || !host || !change)}</section>`
    })
    .join('')
  const u = W.improvements[w.level]
  const upgrade = u
    ? `<div class="mill-orderline">${tile(11)}<div><b>${u.name} · 已交 ${w.filled}/${u.done} 单</b><small>${u.desc}</small></div>${btn('bench:' + w.level, '扩建 ' + u.cost + ' 币', '', 'gold', !host || s.cash < u.cost || w.filled < u.done)}</div>`
    : '<div class="mill-note">工作台和补给车已全部建成。</div>'
  return `<p class="mill-note">${tip}</p><div class="mill-cards">${cards}</div>${upgrade}${history(s)}`
}
export function panel(v: View) {
  const s = v.s!,
    w = s.workshop!,
    host = v.id === 0
  const n = v.recipe ?? 0
  const tabs = ['加工台', '特殊订单', '街市行情', '经营路线']
    .map((label, i) => btn('tab:' + i, label, '', i === v.tab ? 'active' : ''))
    .join('')
  const page =
    v.tab === 1 ? orders(s, host) : v.tab === 2 ? market(s) : v.tab === 3 ? strategy(s, host) : studio(s, n)
  const hero = `<div class="mill-banner" style="background-image:linear-gradient(90deg,#181222f2 0%,#211a2ad6 31%,#23182a55 55%,transparent 75%),url('${art('workshop')}')">
    <div><b>第 ${s.day} 天　·　${R.weather[R.sky(s)]}</b>${v.fromGuild ? btn('guild:0', icon('back') + '返回商会', '', 'route-short') : btn('tab:3', (W.routes[w.route]?.[0] ?? '选经营路线') + icon('right'), '', 'route-short')}</div>
    <div><strong>加工 ${spare(w)} / ${W.limit(w)}</strong><span>${icon('coin')} ${s.cash} 币</span></div></div>`
  return box('灯火工坊', 'ware11', hero + '<div class="tabs">' + tabs + '</div>' + page, true, 'mill')
}
