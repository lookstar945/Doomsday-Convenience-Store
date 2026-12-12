import type { View } from './ui'
import * as R from './rules'
import * as G from './guild'
import { canRescue } from './carnival'
import * as W from './workshop'
import { size, has } from './lanes'
import { btn, box, icon } from './controls'
import { art } from './art'

const pin = (i: number) => icon('pin' + i)
const signed = (n: number) => (n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '±0')
const tally = (a: number, b: number) => (a === b ? '持平' : a > b ? '领先 ' + (a - b) : '落后 ' + (b - a))
const toGuild = (tab: number, text: string) => btn('guild:' + tab, text, 'pin' + [2, 4, 5, 8][tab], 'jade')
function strip(title: string, line: string, tab: number, label: string) {
  return `<div class="story-slip fair-note"><div><b>${title}</b><small>${line}</small></div>${toGuild(tab, label)}</div>`
}
export function badge(s: R.State) {
  if (!s.guild) return ''
  const help = G.urgent(s),
    finale = G.active(s) && G.turn(s.day) === 5 && !s.guild.move
  return btn(
    'guild',
    help ? '救急' : '商会',
    help ? 'heart' : 'pin2',
    'mini guild-btn ' + (help || finale ? 'gold' : 'claret'),
    false,
    help ? '商会救急（H）' : '长街商会（H）',
  )
}
export function guide() {
  return `<p class="note">按 H 或点「商会」参加街市赛。百日和无尽经营都能参加，专列挑战不计入。</p>
 <div class="row"><div><strong>五天一轮，领先两街就赢</strong><small>对手早晨公开去向，收摊才加分。选一条街，再挑一种招客办法。每天全店一次。第五晚按三条街各自的客流分胜负，平分不算领先。赛后客流清零，后期对手自带起始客流。</small></div></div>
 <div class="row"><div><strong>四种办法</strong><small>成交够数可免费揽客。调货用过夜之外的余货，包场花钱，联展需要未给订单预留的成品。每轮最多包场两次、联展一次。合作时房主定方案，队友可提建议和救急。</small></div></div>
 <div class="row"><div><strong>供需和突发事件</strong><small>销售和调货影响明天的价格。第三轮起每轮有一天需要救急，独立于商会行动。点「行情」查看具体需求和延误代价。</small></div></div>
 <div class="row"><div><strong>珍藏和心愿</strong><small>对每家商店赢下 1、3、5 轮可得不同徽章。百日内达标可选心愿，决定商会结局。第 100 天收摊前可改选。</small></div></div>`
}
export function journal(s: R.State) {
  if (!s.guild) return ''
  return strip(
    '长街商会 · ' + G.wins(s.guild) + ' 胜',
    '救急 ' + s.guild.rescues + ' 次　联展 ' + s.guild.exhibits + ' 次　徽章 ' + size(s.guild.pins) + '/9',
    3,
    '看心愿',
  )
}
export function receipt(s: R.State, item: number, qty: number) {
  const change = G.shift(s, item).sell
  return change ? ' · 已含商会调价 ' + signed(change * qty) + ' 币' : ''
}
export function stock(s: R.State) {
  if (!G.active(s) || s.guild!.heat.every((n) => !n)) return ''
  return strip(
    '商会行情 · 已计入进货价',
    s
      .guild!.heat.map((n, i) => (n ? R.goods[i] + signed(G.shift(s, i).buy) : ''))
      .filter(Boolean)
      .join('　'),
    1,
    '看明日',
  )
}
export function notice(s: R.State, night: boolean) {
  if (!G.active(s)) return ''
  const g = s.guild!,
    h = G.hazard(s),
    last = g.archive[0]
  if (h && G.urgent(s))
    return strip(
      h.hazard + ' · 今晚截止',
      '未解决将损失最多 2 口碑，明日' + R.goods[h.item] + '少进 2 件。',
      1,
      '去救急',
    )
  if (night && G.turn(s.day) === 5) {
    if (R.damage(s) >= s.hp && !canRescue(s))
      return strip('商会决胜夜 · 店况告急', '保住小店才会结算本轮。请在收摊前补足物资或修理。', 0, '看赛局')
    const n = G.leads(g.ours, G.projected(g))
    return (
      strip(
        '商会决胜夜 · 预计领先 ' + n + ' 街',
        (g.move ? '今天已行动。' : '今天还能行动。') +
          (n >= 2 ? '预计赢得 ' + G.prize(s) + ' 币和 3 口碑。' : '领先两条街才能获胜。'),
        0,
        '看赛局',
      ) +
      (s.day === 100
        ? strip(
            '百日心愿 · ' + G.endings[G.ending(g, n >= 2)].name,
            g.future >= 0 ? '已选定，收摊前还可以改选。' : '根据今晚的预计战果自动选择。',
            3,
            '选心愿',
          )
        : '')
    )
  }
  if (!night && last?.day === s.day - 1)
    return strip(
      (last.won ? '胜过' : '本轮惜败于') + G.rivals[last.rival].name,
      last.pin >= 0 ? '新徽章 · ' + G.rivals[last.rival].pins[last.pin % 3] : '新一轮已开市，来看看对手。',
      last.pin >= 0 ? 2 : 0,
      last.pin >= 0 ? '看珍藏' : '看赛局',
    )
  if (!night && s.day === g.start)
    return strip('长街商会开市了', '五天一轮，争取两条街的客流。', 0, '去商会')
  if (!night && h && s.day + 1 === h.day)
    return strip(
      '明日预警 · ' + h.hazard,
      '可备好' + R.goods[h.item] + ' ×' + h.n + ' 或 ' + h.cash + ' 币。',
      1,
      '看详情',
    )
  return ''
}

function header(s: R.State) {
  const g = s.guild!,
    id = G.opponent(s.seed, s.day),
    r = G.rivals[id],
    d = G.turn(s.day),
    p = g.plan
  return `<div class="g-marquee" style="background-image:linear-gradient(90deg,#11162bf0,#18152bcb 45%,#150d207d),url('${art('guild')}')">
 <div><small>第 ${G.round(s.day) + 1} 轮　·　${d === 5 ? '决胜夜' : '第 ' + d + ' / 5 天'}</small>
 <strong>对阵 ${r.name}</strong><span>${r.strategy}</span></div>
 <div class="g-plan">${pin(id * 3)}<div><small>对手今晚出招</small><b>${G.streets[p.street].name} +${p.points}</b></div></div></div>`
}
function district(s: R.State, k: number, selected: number) {
  const g = s.guild!,
    p = G.streets[k],
    a = g.ours[k],
    b = g.theirs[k],
    focus = g.plan.street === k
  const visitors = g.votes.filter((n) => n === k).length
  const intent = focus ? '今晚 +' + g.plan.points : visitors ? visitors + ' 人建议' : ''
  const atRisk = focus && a > b && a <= b + g.plan.points
  const status = atRisk ? (a === b + g.plan.points ? '将被追平' : '将被反超') : tally(a, b)
  return btn(
    'districtPick:' + k,
    `<span class="g-scene" style="background-image:url('${art('shops')}');background-position:center ${k * 50}%">
 <b>${p.name}</b>${intent ? '<em>' + intent + '</em>' : ''}</span>
 <span class="g-duel"><span class="g-numbers"><b>${a}</b><span class="${atRisk ? 'g-risk' : ''}">${status}</span><b>${b}</b></span>
 <span class="g-meter"><i style="width:${a + b ? (100 * a) / (a + b) : 50}%"></i></span>
 <small><span>本店</span><span>对手</span></small></span>`,
    '',
    'g-street ' + (selected === k ? 'chosen' : ''),
    false,
    p.name +
      ' 客流 ' +
      a +
      ' 比 ' +
      b +
      '，' +
      status +
      (intent ? '，' + intent : '') +
      (selected === k ? '，已选中' : ''),
  )
}
function tactics(v: View) {
  const s = v.s!,
    g = s.guild!,
    k = v.zone,
    p = G.streets[k],
    m = g.move
  const points = G.projected(g),
    n = G.leads(g.ours, points)
  const duel = `<div class="g-duels">${G.streets.map((_, i) => district(s, i, k)).join('')}</div>`
  const rules = `<div class="g-rule"><span>第五晚领先 <b>2 条街</b> 就赢，平分不计</span><span>${icon('coin')}${G.prize(s)} 币　${icon('star')}口碑 +3</span></div>`
  const vote = g.votes.flatMap((street, id) =>
    street < 0 ? [] : [(v.seats.find((p) => p.id === id)?.name ?? '店员') + '选' + G.streets[street].name],
  )
  const votes = vote.length ? `<small class="g-votes">${vote.join('　')}</small>` : ''
  const final = G.turn(s.day) === 5
  const overview = `<div class="g-tactic"><strong>${p.name}</strong><span>预计今晚 ${tally(g.ours[k], points[k])}</span><b>${final ? '预计领先 ' + n + ' 街' : '每天选一招'}</b></div>`
  if (m)
    return (
      rules +
      duel +
      `<div class="g-confirm">${pin(m.street * 3 + 1)}<div><strong>${G.streets[m.street].name} · ${G.methods[m.method]}　客流 +${m.points}</strong><small>本店得分已计入。对手出招后，预计共领先 ${n} 条街。</small></div>
 ${btn('tab:1', G.urgent(s) ? '去救急' : '看行情', 'right', G.urgent(s) ? 'gold' : 'jade')}</div>` +
      snapshot(s, k)
    )
  const c = G.costs(s, k, R.need(s), R.fees(s))
  const labels = [
    ['users', '成交 ' + s.sold + '/' + c.customers + ' 单', '免费，不扣物资'],
    [R.icons[c.item], R.goods[c.item] + ' ×' + c.n, '可调 ' + Math.max(0, c.spare) + ' 件'],
    ['coin', c.coins + ' 币', '本轮剩 ' + (2 - g.booths) + ' 次'],
    ['ware' + c.ware, W.recipes[c.ware].name + ' ×' + c.units, '本轮限 1 次'],
  ]
  const actions = c.choices
    .map((x, j) => {
      const [pic, cost, detail] = labels[j]
      const projectedLeads = n + Number(g.ours[k] <= points[k] && g.ours[k] + x.points > points[k])
      const hint = final
        ? projectedLeads >= 2
          ? '可赢下本轮'
          : '还差 ' + (2 - projectedLeads) + ' 条街'
        : detail
      return btn(
        'compete:' + j,
        `<b>${G.methods[j]} <em>+${x.points}</em></b><span>${icon(pic)}${cost}</span><small>${x.ok ? hint : x.reason}</small>`,
        '',
        'g-play ' + (x.ok && !v.id ? 'jade' : ''),
        !!v.id || !x.ok,
      )
    })
    .join('')
  const next = v.id
    ? btn('guildVote:' + k, g.votes[v.id] === k ? '收回建议' : '建议选这里', 'flag', 'gold')
    : btn('recipe:' + c.ware, '去加工', 'hammer')
  return (
    rules +
    duel +
    overview +
    '<div class="g-moves">' +
    actions +
    '</div>' +
    votes +
    `<div class="g-foot"><span>${v.id ? '房主出招，店员可建议目标或救急。' : '点街景选街，再选招式。预留过夜物资、工资和订单用货。'}</span>${next}</div>`
  )
}
function snapshot(s: R.State, k: number) {
  const p = G.streets[k],
    t = G.shift(s, p.item)
  return `<div class="g-foot"><span>${p.name} · ${R.goods[p.item]}${t.name}，进货 ${signed(t.buy)}，成交 ${signed(t.sell)} 币。</span>${btn('stock', '去货架', 'box')}</div>`
}
function prices(v: View) {
  const s = v.s!,
    g = s.guild!,
    h = G.hazard(s)
  const rows = G.streets
    .map((p, k) => {
      const t = G.shift(s, p.item),
        m = G.market(s, k)
      return `<div class="g-price"><b>${icon(R.icons[p.item])}${R.goods[p.item]}</b>
   <span>${t.name}<small>${signed(t.buy)} / ${signed(t.sell)}</small></span>
   <span>${m.supplied} / ${m.demand}<small>售出 ${g.sales[p.item]} 件</small></span>
   <b class="forecast-${m.heat}">${m.shock ? '缺货 · ' : ''}${G.shifts[m.heat + 1].name}</b></div>`
    })
    .join('')
  const table = `<div class="g-table"><div class="g-price"><span>物资</span><span>进 / 售调价</span><span>供应 / 需求</span><span>明日预计</span></div>${rows}</div>
 <small class="g-note">每售出 1 件算 1 份供应，调货算 2 份，对手出招算 1 份。供少则抢手，进货 +2、成交 +4 币。供多则滞销，进货 −1、成交 −2 币。持平不调价。</small>`
  if (!h)
    return (
      table +
      `<div class="g-confirm">${pin(4)}<div><strong>街市如常</strong><small>第三轮起，每轮都有一天需要街坊一起救急。</small></div>${btn('stock', '去备货', 'box')}</div>`
    )
  const a = h.day === s.day,
    done = a && g.aided,
    passed = h.day < s.day,
    spare = R.count(s, h.item) - R.need(s)[h.item]
  const status = done ? '已化解' : passed ? '本轮已结束' : a ? '今晚截止' : '第 ' + h.day + ' 天'
  return (
    table +
    `<div class="g-alert ${a && !done ? 'urgent' : ''}"><strong>${icon('heart')}${h.hazard} · ${h.name}<span>${status}</span></strong>
 <p>${done ? '街坊送来谢礼，口碑 +3，这条街的客流 +1。' : passed ? '下一轮的预警会在开市时公布。' : h.story}</p>
 ${
   done || passed
     ? ''
     : `<small>救急不占商会行动，口碑 +3、当地客流 +1。错过最多扣 2 口碑，明天${R.goods[h.item]}转为抢手、少进 2 件。</small>
 <div class="g-aid">${btn('guildAid:0', R.goods[h.item] + ' ×' + h.n + ' · 余量 ' + Math.max(0, spare), R.icons[h.item], 'gold', !a || spare < h.n)}${btn('guildAid:1', '出资 ' + h.cash + ' 币', 'coin', 'jade', !a || s.cash - R.fees(s) < h.cash)}</div>`
 }
 </div>`
  )
}
function collection(v: View) {
  const s = v.s!,
    g = s.guild!,
    mask = g.pins | (v.code ? 0 : v.pins)
  return `<div class="g-shelf-head"><strong>${v.code ? '房间' : '单机'}珍藏　${size(mask)} / 9</strong><span>本局 ${size(g.pins)} 枚</span></div>
 <div class="g-case">${G.rivals
   .map(
     (
       r,
       k,
     ) => `<div class="g-rack"><div class="g-dealer"><b>${r.name}</b><small>本局 ${g.victories[k]} 胜</small></div>
 ${r.pins
   .map((name, j) => {
     const n = k * 3 + j,
       now = has(g.pins, n),
       ever = has(mask, n)
     return `<div class="g-pin ${ever ? 'acquired' : ''}">${pin(n)}<b>${name}</b><small>${now ? '本局获得' : ever ? '往期珍藏' : G.pinGoals[j] + ' 胜解锁'}</small></div>`
   })
   .join('')}</div>`,
   )
   .join('')}</div>
 <small class="g-note">在一局里分别胜过每家商店 1、3、5 次，获得三档珐琅徽章。${v.code ? '联机珍藏在本房间共享。' : '单机解锁过的徽章跨局陈列，每局胜场重新累计。'}</small>`
}
function wishes(v: View) {
  const s = v.s!,
    g = s.guild!,
    selected = G.ending(g, s.day === 100 && G.leads(g.ours, G.projected(g)) >= 2)
  const usable = G.progress(g)
    .map((n, i) => {
      const e = G.endings[i],
        unlocked = n >= e.goal
      return `<div class="g-wish ${selected === i ? 'signed' : ''}">${pin(e.pin)}<div><strong>${e.name}</strong><small>${n} / ${e.goal} ${e.unit}</small></div>
   ${btn('future:' + i, g.future === i ? '已选定' : !unlocked ? '未达成' : s.endless ? '已结局' : v.id ? '房主选' : '选心愿', '', unlocked ? 'jade' : '', !unlocked || !!v.id || g.future === i || s.endless)}</div>`
    })
    .join('')
  return `<div class="g-shelf-head"><strong>商会 ${G.wins(g)} 胜 / ${g.fairs} 轮</strong><span>累计出资 ${g.paid} 币</span></div>
 <div class="g-wishes">${usable}</div>
 <small class="g-note">${s.endless ? (g.sealed === undefined ? '' : '百日故事 · ' + G.endings[g.sealed].name + '。') + '无尽经营可继续赢取徽章。' : '守过百日，看到所选心愿的故事。收摊前可改选，未选时从上到下取首个达成项。都未达成则是「初升的灯」。'}</small>
 <div class="g-history"><b>最近五轮</b>${g.archive.length ? g.archive.map((m) => `<div><span>第 ${m.day} 天</span><span>${G.rivals[m.rival].name}</span><b>${G.leads(m.ours, m.theirs)} 街领先</b><em>${m.won ? '胜 · +' + m.prize + ' 币' : '未胜'}</em></div>`).join('') : '<small>第一场结算后，这里会出现战报。</small>'}</div>`
}
export function result(s: R.State) {
  const g = s.guild
  if (!g || (g.start > 100 && s.mode === 'won')) return ''
  if (s.mode === 'lost') return `<p class="note">商会 ${G.wins(g)} 胜 · 珍藏 ${size(g.pins)} 枚</p>`
  const e = G.endings[G.ending(g)]
  return `<div class="g-confirm g-end">${pin(e.pin)}<div><strong>商会结局 · ${e.name}</strong><small>${e.line}</small><small>${G.wins(g)} 胜　救急 ${g.rescues} 次　联展 ${g.exhibits} 次　徽章 ${size(g.pins)} 枚</small></div></div>`
}
export function panel(v: View) {
  const s = v.s!,
    g = s.guild!
  const tabs = ['争街', '行情' + (G.urgent(s) ? ' ●' : ''), '珍藏', '百日心愿']
    .map((text, k) => btn('tab:' + k, text, '', v.tab === k ? 'active' : ''))
    .join('')
  const waiting = !G.active(s) && v.tab < 2
  const body = waiting
    ? `<p class="note">承接旧店，保留当前行情。第 ${g.start} 天起参与完整的五日赛。</p>${guide()}`
    : v.tab === 0
      ? tactics(v)
      : v.tab === 1
        ? prices(v)
        : v.tab === 2
          ? collection(v)
          : wishes(v)
  return box(
    '长街商会',
    'pin2',
    (G.active(s) && v.tab === 0 ? header(s) : '') + '<div class="tabs">' + tabs + '</div>' + body,
    true,
    'guild-panel',
  )
}
