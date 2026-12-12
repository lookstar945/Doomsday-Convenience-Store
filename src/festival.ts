import type { View } from './ui'
import { btn, box, icon } from './controls'
import { art, portrait, customer } from './art'
import * as R from './rules'
import * as F from './carnival'
import * as Q from './rush'

export const clock = (v: View) => Date.now() + (v.code ? v.offset : 0)
const lantern = icon('pin1')
const tab = (n: number, label: string, cls = 'jade') => btn('tab:' + n, label, 'right', cls)
const artStyle = (id: number) =>
  `background-image:url('${art('fete')}');background-position:center ${(id * 100) / 3}%`
function scene(id: number, top: string, name: string, line: string) {
  return `<div class="fe-scene" style="${artStyle(id)}"><div><small>${top}</small><strong>${name}</strong><span>${line}</span></div></div>`
}
export function opening(online: boolean) {
  const modes = F.starts
    .map(([name, kind, line, pic], i) =>
      btn(
        (online ? 'hostStore:' : 'startStore:') + i,
        `<span><b>${name} <em>${kind}</em></b><small>${line}</small></span>${icon('right')}`,
        pic,
        'fe-mode ' + (i ? '' : 'jade'),
      ),
    )
    .join('')
  return box(
    online ? '选一种开局 · 好友联机' : '选一种开局',
    'pin1',
    scene(0, '灯火街　·　百日经营', '今晚，一起开摊', '每天都有新面孔，灯火街的故事由你来写。') +
      '<div class="fe-paths">' +
      modes +
      '</div><small class="fe-note">选好后立即开店。第一天点「庆典」可体验配单，随时能回店经营。</small>',
    true,
    'festival fe-opening',
  )
}
export function badge(s: R.State) {
  const f = s.carnival
  if (!f) return ''
  const on = F.active(s) && Q.scheduled(s.day) && f.last?.day !== s.day,
    event = F.visiting(s)
  return btn(
    'festival',
    f.rush ? '开摊中' : event ? '来客' : '庆典',
    'pin1',
    'mini fe-badge ' + (on || event ? 'gold' : 'claret'),
    false,
    '灯火狂欢节（F）',
  )
}
export function guide() {
  return `<p class="note">进店按 F 或点「庆典」。商会、远行和庆典都能参加，雪夜专列每日挑战沿用原规则。</p>
 <div class="row"><div><b>营业第一天就能开摊</b><small>第 1 天和每逢 10 的倍数开市。点一位顾客，按亮起的图案依次选材料，或按数字键 1、2、3。方向键切换顾客。材料由主办方供应，选错只会清空这单进度和连单。</small></div></div>
 <div class="row"><div><b>悠闲场与限时场</b><small>全店当日只能开一场，接力做完订单有额外分数。限时场达标多 2 灯花。时间用完可结算，返回店内、暂停或离线都不会停表。收摊会自动结算已完成的单子。</small></div></div>
 <div class="row"><div><b>灯花与守夜灯</b><small>庆典和奇遇可得灯花。用它扩建后街，或花 6 朵备一盏守夜灯，店况归零时自动恢复至 2 点。同时最多存一盏。</small></div></div>
 <div class="row"><div><b>第 20 天起可赞助花车</b><small>普通场免费。赞助后多出第 4 种材料，开摊时扣费。完成全部订单且失误不超过一次可获得 100 分和一枚花车印记。集齐三款可在战报解锁「灯火满城」。</small></div></div>
 <div class="row"><div><b>每局不同的经营搭配</b><small>每 5 天有一天来客，每 10 天获得 1 次研习机会。五条路线可混搭，最多选 8 次本领。房主负责决策，配单全员可参与。</small></div></div>`
}
export function notice(s: R.State, night: boolean) {
  if (!F.active(s)) return ''
  const f = s.carnival!,
    e = F.visitor(s)
  const strip = (title: string, detail: string, k: number, label: string) =>
    `<div class="story-slip"><div><b>${title}</b><small>${detail}</small></div>${btn('festival:' + k, label, 'pin1', 'jade')}</div>`
  if (night && R.damage(s) >= s.hp)
    return f.guards
      ? strip('守夜灯 · 今晚将自动点亮', '店况归零后恢复到 2 点，也可先修理省下灯油。', 4, '看记录')
      : f.stars >= F.guardCost
        ? strip('店况告急 · 可备守夜灯', '用 6 灯花换一次紧急抢修。', 4, '去备灯')
        : ''
  if (f.rush) return strip('庆典还在进行', '收摊将按已完成的订单结算。', 0, '回摊位')
  if (Q.scheduled(s.day) && f.last?.day !== s.day)
    return strip(
      '今日开摊 · ' + Q.themes[Q.theme(s.seed, s.day)].name,
      '材料由主办方提供，完成配单可赚灯花。',
      0,
      '去庆典',
    )
  if (e && F.visiting(s))
    return strip('今日奇遇 · ' + e.name, '可选两种回应，今晚收摊后离开。', 1, '见来客')
  if (!night && f.offers.length && (s.day - f.start) % 10 === 0)
    return strip('可以研习新本领了', '从三种经营本领中任选一种，可以混搭。', 2, '选本领')
  if (!night && Q.scheduled(s.day + 1))
    return strip(
      '明日开摊 · ' + Q.themes[Q.theme(s.seed, s.day + 1)].name,
      '在庆典看明天的玩法。',
      0,
      '看预告',
    )
  return ''
}
export function result(s: R.State) {
  const f = s.carnival
  if (!f || s.day < f.start) return ''
  return `<div class="mill-ledger"><b>灯火狂欢节 · ${F.starts[f.path][0]}　${f.points} 分</b><small>庆典达标 ${f.wins} / ${f.played} 场　配单 ${f.totalServed} 次　接力 ${f.relay} 次</small><small>奇遇 ${f.resolved} 次　扩建 ${f.levels.reduce((a, b) => a + b, 0)} / 9　守夜灯救店 ${f.saved} 次</small>${collection(s)}</div>`
}
export function slot(v: View, r: Q.Round) {
  const k = v.counter ?? v.id
  return r.tickets[k] ? k : r.tickets.findIndex((t) => !!t)
}
export function live(v: View, r: Q.Round) {
  const th = Q.themes[r.theme],
    now = clock(v),
    done = Q.expired(r, now),
    key = slot(v, r)
  const items = r.float >= 0 ? [...th.items, Q.floats[r.float].slice(0, 2)] : th.items
  const cards = r.tickets
    .map((t, i) => {
      if (!t) return '<div class="fe-empty">' + icon('check') + '已送完</div>'
      const next = Q.index(t)
      const list = t.items
        .map((item, j) => {
          const picked = t.reverse ? j > next : j < next
          const hidden = (r.theme === 2 || r.float === 2) && !picked && j !== next
          return `<i class="${picked ? 'picked' : j === next ? 'next' : ''}">${hidden ? '?' : icon(items[item][0])}${hidden ? '' : '<em>' + (item + 1) + '</em>'}</i>`
        })
        .join('')
      const marker = t.reverse
        ? t.urgent
          ? '← 逆序急单'
          : '← 逆序'
        : t.urgent
          ? '急单'
          : '第 ' + (i + 1) + ' 台'
      return btn(
        'counter:' + i,
        `<span class="fe-client">${portrait(customer(t.who))}<b>${R.people[t.who]}</b><em>${marker}</em></span><span class="fe-items">${list}</span>`,
        '',
        'fe-ticket ' + (key === i ? 'chosen' : ''),
        done,
      )
    })
    .join('')
  const time = r.deadline ? Math.max(0, Math.ceil((r.deadline - now) / 1000)) + ' 秒' : '悠闲场'
  const keys = items
    .map(([pic, name], i) =>
      btn('mix:' + i, `<kbd>${i + 1}</kbd>${icon(pic)}<b>${name}</b>`, '', 'fe-key fe-k' + i, done),
    )
    .join('')
  const feedback = r.flash
  return `<div class="fe-live"><div class="fe-race"><span data-countdown>${time}</span><strong>${th.name}</strong><span>${r.points} 分</span></div>
 <div class="fe-field" style="${artStyle(r.theme)}"><div class="fe-streak"><b>${r.served} / ${r.limit} 单</b><b>${r.served >= r.target ? '已达标' : r.target + ' 单达标'}</b><b>${r.streak} 连单</b><b>接力 ${r.relay}</b></div>
 <div class="fe-queue q${r.tickets.length}">${cards}</div></div>
 <div class="fe-progress"><i style="width:${(100 * r.served) / r.limit}%"></i><b style="left:${(100 * r.target) / r.limit}%"></b></div>
 ${
   done
     ? `<div class="fe-bar fe-timeup"><b>时间到 · 已完成 ${r.served} 单</b>${btn('cashFete', v.id ? '等房主结算' : '结算庆典', 'star', 'gold', !!v.id)}</div>`
     : `<div class="fe-bar fe-hint"><b>正在配第 ${key + 1} 台</b><span aria-live="polite" class="${feedback?.bad ? 'fe-red' : ''}">${feedback?.text ?? '点顾客切换订单'}</span></div>
 <div class="fe-keys ${r.float >= 0 ? 'four' : ''}">${keys}</div>
 <small class="fe-note">${r.float >= 0 ? '巡游 · ' + Q.floats[r.float][1] + '，全部完成且失误不超过一次可点亮。' : '按图案顺序点下方材料。'}${th.note} 选错只重做这单并中断连单。${r.deadline ? '离开仍计时。' : ''}</small>`
 }</div>`
}
function collection(s: R.State) {
  const medals = Q.stamps(s),
    n = medals.filter((x) => x > 0).length
  return `<div class="fe-medals"><strong>${n === 3 ? '灯火满城' : '花车 ' + n + ' / 3'}</strong>${Q.floats.map(([pic, name], i) => `<span class="${medals[i] ? '' : 'unlit'}">${icon(pic)}${name}${medals[i] ? ' ×' + medals[i] : ''}</span>`).join('')}</div>`
}
function parade(v: View, p: ReturnType<typeof Q.parade>) {
  if (!p.ready) return ''
  const [pic, name, note] = Q.floats[p.k],
    k = v.sponsor ?? 0
  const missing = v.s!.carnival!.stars < p.stars
  const options = ['普通 · 免费', p.cash + ' 币', '三种各 ' + p.qty + ' 件']
  const help =
    k === 0
      ? '默认免费。赞助需 ' + p.stars + ' 灯花，另付钱币或捐三种物资。'
      : k === 1
        ? '开摊扣 ' + p.stars + ' 灯花、' + p.cash + ' 币。'
        : '开摊扣 ' + p.stars + ' 灯花，罐头、净水、零件各 ' + p.qty + ' 件。'
  return `<div class="fe-parade"><b>${icon(pic)}巡游 · ${name}　${note}</b><small>赞助后加第 4 种材料。全部完成且失误 ≤ 1 次，点亮花车并加 100 分。</small>
 <div>${options.map((label, j) => btn('sponsor:' + j, (k === j ? '✓ ' : '') + label, '', k === j ? 'jade' : 'claret', !!v.id || (j === 1 && !p.pay) || (j === 2 && !p.donate))).join('')}</div>
 <small>${v.id ? '由房主选择是否赞助。' : help + (missing ? '灯花不足。' : !p.pay || !p.donate ? '已预留工资与过夜物资。' : '')}</small></div>`
}
function lobby(v: View) {
  const s = v.s!,
    f = s.carnival!,
    r = f.rush
  if (r) return live(v, r)
  const m = f.last
  if (m?.day === s.day)
    return (
      scene(
        m.theme,
        '今日战报　·　' + Q.themes[m.theme].name,
        m.won ? (m.errors === 0 && m.served === m.limit ? '完美收摊！' : '开摊成功！') : '辛苦了，下次再来',
        m.served + ' / ' + m.limit + ' 单　' + m.points + ' 分　最高 ' + m.streak + ' 连单',
      ) +
      `<div class="fe-prize">${lantern}<div><strong>灯花 +${m.stars}　钱币 +${m.coins}${m.won ? '　口碑 +2' : ''}${m.heal ? '　店况 +1' : ''}</strong><small>${m.timed ? '限时场' : '悠闲场'}　接力 ${m.relay} 次　失误 ${m.errors} 次${m.speed ? '　提前完成 +' + m.speed + ' 分' : ''}</small></div></div>
 ${m.float >= 0 ? `<div class="fe-prize">${icon(Q.floats[m.float][0])}<b>${Q.floats[m.float][1]} · ${m.earned ? '已点亮！额外 100 分已计入总分' : '未点亮，下次巡游再试'}</b></div>${collection(s)}` : ''}
 <div class="fe-buttons">${tab(2, '去学本领')}${tab(3, '扩建后街', 'gold')}</div>
 <small class="fe-note">下次开摊在第 ${Math.ceil((s.day + 1) / 10) * 10} 天。收集 6 朵灯花可在「战报」里备一盏守夜灯。</small>`
    )
  const d = Q.nextDate(s),
    today = d === s.day
  const p = Q.parade(s, R.need(s), R.fees(s))
  const blocked = !!v.id || (v.sponsor === 1 && !p.pay) || (v.sponsor === 2 && !p.donate)
  const { id, target, limit, team, seconds } = Q.schedule(s, v.peers.length || 1, d),
    th = Q.themes[id]
  return (
    scene(id, (today ? '今日营业' : '下场预告') + '　·　第 ' + d + ' 天', th.name, th.note) +
    `<div class="fe-summary"><span>${icon('users')}${team} 人 · ${limit} 单</span><span>${icon('star')}${target} 单达标</span><span>${lantern}达标送灯花</span></div>
 ${p.ready ? '' : `<div class="fe-prize">${portrait(customer([9, 5, 8, 19][id]))}<div><b>看准顺序，给街坊配单</b><small>点顾客选单，按亮起的图案点材料，或按数字 1、2、3。材料由摊主提供。多人可以分台，也能接力。</small></div></div>`}
 ${parade(v, p)}${
   today
     ? `<div class="fe-buttons">${btn('openFete:0', '悠闲场 · 不限时', 'pin6', 'jade', blocked)}${btn('openFete:1', '限时场 · ' + seconds + ' 秒', 'pin4', 'gold', blocked)}</div>
 <small class="fe-note">${v.id ? '等房主开摊，所有人都能配单。' : '今天全店只能选一场。'}限时场达标多 2 灯花，离开页面仍计时。</small>`
     : `<div class="fe-buttons">${tab(1, '街头奇遇')}${tab(2, '经营本领', 'gold')}</div><small class="fe-note">每逢第 10、20、30 天等整十日开摊。第 100 天有跨年狂欢夜。</small>`
 }`
  )
}
function event(v: View) {
  const s = v.s!,
    f = s.carnival!,
    e = F.visitor(s)
  const parcel = f.parcel
    ? `<div class="fe-prize">${icon('bag')}<div><b>${F.events[f.parcel.id][0]} · 已寄售</b><small>第 ${f.parcel.due} 天早晨结算，刷新或读档不改变结果。</small></div></div>`
    : ''
  if (!e || e.day < s.day)
    return (
      scene(
        2,
        '街头奇遇　·　已回应 ' + f.resolved + ' 次',
        '等下一位来客',
        '每五天有一位来客，下一轮从第 ' + (Math.ceil(s.day / 5) * 5 + 1) + ' 天开始。',
      ) + parcel
    )
  const offers = F.choices(s, R.goods, R.need(s), R.fees(s))
  return (
    `<div class="fe-scene fe-guest" style="${artStyle(e.kind % 3)}">${portrait(customer(e.who), false)}<div><small>第 ${e.day} 天　·　${R.people[e.who]}</small><strong>${e.name}</strong><span>${e.line}</span></div></div>` +
    parcel +
    (f.choice
      ? `<div class="fe-prize">${icon('check')}<div><strong>已选 · ${offers[f.choice.option].label}</strong><small>${offers[f.choice.option].desc}</small></div></div>`
      : `<div class="fe-choices">${offers.map((o, j) => btn('visitCart:' + j, `<b>${o.label}</b><small>${o.desc}</small>${o.reason ? '<em>' + o.reason + '</em>' : ''}`, '', j ? 'gold' : 'jade', !!v.id || !!o.reason || e.day !== s.day)).join('')}</div><small class="fe-note">${e.day !== s.day ? '来客将在第 ' + e.day + ' 天抵达。' : v.id ? '由房主决定。' : '今天只能选一次，也可不接待。'} 留足过夜物资和工资。</small>`)
  )
}
function lessons(v: View) {
  const s = v.s!,
    f = s.carnival!,
    ready = f.offers.length > 0
  const redraw = !f.rerolled && f.talents.filter((x) => x < 3).length > 3
  const draws = ready
    ? `<div class="fe-cards">${f.offers
        .map((k) => {
          const a = F.schools[k],
            n = f.talents[k]
          return btn(
            'talent:' + k,
            `${icon(a.pic)}<span><b>${a.name} · ${n + 1}</b><small>${a.perks[n]}</small></span>`,
            '',
            'jade',
            !!v.id,
          )
        })
        .join('')}</div>`
    : ''
  const list = F.schools
    .map(
      (a, k) =>
        `<div class="fe-school">${icon(a.pic)}<b>${a.name}</b><span class="fe-dots">${[0, 1, 2].map((i) => (i < f.talents[k] ? '◆' : '◇')).join('')}</span><span>${a.perks.map((p, i) => `<small class="${i < f.talents[k] ? 'fe-has' : ''}">${i < f.talents[k] ? '✓ ' : ''}${p}</small>`).join('')}</span></div>`,
    )
    .join('')
  return `<div class="fe-bar"><b>已研习 ${f.trained} / 8　${ready ? '可选 ' + F.credits(s) + ' 次' : f.trained === 8 ? '本局已学满' : '第 ' + (f.start + 10 * f.trained) + ' 天再选'}</b>${ready && redraw ? btn('redraw', '换一批 · 1 灯花', '', '', !!v.id || !f.stars) : ''}</div>${draws}
 <small class="fe-note">${v.id ? '由房主研习。' : '点选即学会。'}每 10 天多一次机会，可以攒着。各流派能混搭，效果逐级叠加。</small><div class="fe-ledger">${list}</div>`
}
function expand(v: View) {
  const s = v.s!,
    f = s.carnival!
  const tiles = F.wings
    .map((wing, i) => {
      const k = F.build(s, i, R.need(s), R.fees(s)),
        p = k.p
      return `<div class="fe-wing"><div class="fe-place ${k.l ? 'fe-lit' : ''}" style="background-image:url('${art('annex')}');background-position:${i * 50}% center"><b>${wing.name} · ${k.l} 级</b></div><div><span>${wing.benefit.map((line, n) => `<small class="${n < k.l ? 'fe-has' : ''}">${n < k.l ? '✓' : n + 1}　${line}</small>`).join('')}</span>
    ${p ? `<b class="fe-price">${icon('coin')}${p.price} ${icon('gear')}${p.qty} ${lantern}${p.stars}</b>` : ''}
    ${btn('extend:' + i, k.reason || (v.id ? '由房主扩建' : '升至 ' + (k.l + 1) + ' 级'), '', 'jade', !!k.reason || !!v.id)}</div></div>`
    })
    .join('')
  return `<div class="fe-bar"><b>后街扩建</b><span>可用 ${Math.max(0, s.cash - R.fees(s))} 币　零件 ${Math.max(0, R.count(s, 2) - R.need(s)[2])}　灯花 ${f.stars}</span></div>
 <div class="fe-wings">${tiles}</div><small class="fe-note">已预留今晚的工资和零件。第 3、20、48 天开放各级扩建，庆典的柜台加成从下次开摊生效。</small>`
}
function scores(v: View) {
  const s = v.s!,
    f = s.carnival!
  const best = f.best
    .map(
      (n, k) =>
        `<div style="${artStyle(k)}"><b>${Q.themes[k].name}</b><strong>${n ? n + ' 分' : '待开摊'}</strong></div>`,
    )
    .join('')
  return `<div class="fe-bar"><b>${F.starts[f.path][0]} · ${f.points} 分</b><span>达标 ${f.wins} / ${f.played} 场　接力 ${f.relay} 次</span></div>
 <div class="fe-prize">${icon('lamp')}<div><b>守夜灯 · ${f.guards ? '已备好' : '待添油'}</b><small>店况归零，自动恢复到 2 点。已救店 ${f.saved} 次。</small></div>${btn('relight', f.guards ? '已点亮' : v.id ? '房主备灯' : '添油 · 6 灯花', '', 'jade', !!f.guards || !!v.id || f.stars < F.guardCost)}</div>
 ${collection(s)}<div class="fe-high">${best}</div><div class="fe-ledger"><b>最近六场　·　累计配单 ${f.totalServed} 次</b>
 ${f.history.map((m) => `<div class="fe-bar"><span>第 ${m.day} 天</span><b>${Q.themes[m.theme].name}</b><span>${m.served}/${m.limit} 单</span><b>${m.points} 分</b></div>`).join('') || '<small class="fe-note">完成第一场后可查看战报。</small>'}</div>`
}
export function panel(v: View) {
  const s = v.s!,
    f = s.carnival!,
    live = !!f.rush && v.tab === 0
  const tabs = [
    '开摊',
    '奇遇' + (F.visiting(s) ? '•' : ''),
    '本领' + (f.offers.length ? '•' : ''),
    '扩建',
    '战报',
  ]
  const nav = `<div class="tabs">${tabs.map((t, i) => btn('tab:' + i, t, '', i === v.tab ? 'active' : '')).join('')}</div>`
  const body = !F.active(s)
    ? `<p class="note">已接手旧店，今天的经营条件保持不变。第 ${f.start} 天解锁新玩法。</p>${guide()}`
    : nav + [lobby, event, lessons, expand, scores][v.tab](v)
  return box('灯火狂欢节　·　灯花 ' + f.stars, 'pin1', body, true, 'festival ' + (live ? 'fe-playing' : ''))
}
