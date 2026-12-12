import * as X from './express'
import * as R from './rules'
import type { View } from './ui'
import { art } from './art'
import { btn, icon, box } from './controls'

const strip = (body: string) =>
  `<div class="train-art" style="background-image:linear-gradient(90deg,#0c172fde,transparent 70%),url('${art('express')}')">${body}</div>`
const buttons = (...items: string[]) => `<div class="actions">${items.join('')}</div>`
const slip = (title: string, info: string, button = '') =>
  `<div class="story-slip"><div><strong>${title}</strong><small>${info}</small></div>${button}</div>`
const pill = (title: string, info: string) => `<div><b>${title}</b><small>${info}</small></div>`
export function intro(v: View) {
  const daily = v.daily
  const ongoing = daily?.rail?.daily && daily.mode !== 'won' && daily.mode !== 'lost'
  const today = X.today()
  return box(
    '雪夜专列 · 每日挑战',
    'train',
    strip(
      `<small>${X.dateLabel(today)}　每日同图</small><strong>五夜归途</strong><span>第 96 至 100 天</span>`,
    ) +
      `<div class="rail-figures">${pill('5 天', '守住小店')}${pill('4 站', '每天最多一站')}${pill('10 户', '接回街坊')}</div>` +
      `<p class="note">岚姐发来电报，山口要封了。接手一家备好货的老店，选路线、备物资。每笔收款抵一户车费。每天收满四单，罐头、净水和零件各可多进两份。</p>` +
      `<p class="note">走完四站，接回至少十户，守过第 100 夜才算成功。每天北京时间零点换图，可反复挑战。单独自动存档，百日进度不受影响。</p>` +
      (v.best ? `<div class="rail-record">${icon('star')} 今日单人最佳　${v.best} 分</div>` : '') +
      (ongoing
        ? buttons(
            btn(
              'dailyResume',
              '继续 ' + X.dateLabel(daily.rail!.daily!) + ' · 第 ' + (daily.day - 95) + ' 天',
              'play',
              'gold',
            ),
          ) + buttons(btn('replaceDaily', '重新挑战今日路线', 'train'))
        : buttons(btn('dailyNew', '出发 · 挑战今日路线', 'train', 'gold')) +
          (daily?.rail?.daily ? buttons(btn('dailyResume', '上次战报', 'book')) : '')),
    true,
    'rail-intro',
  )
}
export function confirm() {
  return box(
    '重新出发？',
    'train',
    '<p class="note">这会替换尚未结束的五日挑战。百日经营和今日最佳分数会保留。</p>' +
      buttons(btn('dailyMenu', '返回', 'back'), btn('dailyNew', '确认出发', 'train', 'gold')),
  )
}
export function guide() {
  return (
    slip(
      '五天四站，一天可以留给备货',
      '百日经营第 15、29、43、57、71、85、96 天开行，之后每 14 天一趟。按 T 或点「专列」看线路。',
    ) +
    slip(
      '由左向右选站',
      '每一列选一站，沿连线平走或斜走一格。每趟目标为 8 至 10 户。三户大站还有当日任务，需在发车当天完成。',
    ) +
    slip(
      '补给和车费',
      '从仓库和货架扣货。当天每成交一单抵一户车费。收到四笔货款，三种过夜物资当天各可多进 2 份。小站还会回赠物资。队友可提议路线，房主发车。',
    ) +
    slip(
      '守住街坊',
      '取暖物资已计入过夜消耗。达标后不再扣取暖物资，口碑按户增加，店况 +2。未达标时最后一晚损失 2 至 4 点店况。第 71 天起，每少一站再扣 1 点，最多额外扣 2 点。',
    ) +
    slip(
      '每日挑战计分',
      '守住第 100 夜并达标得 1000 分，提前到站再得 100 分。到站每户 100 分，未到站每户 25 分。每点店况 25 分，每单生意 5 分。',
    )
  )
}
export function badge(s: R.State) {
  const r = s.rail
  if (!r || !X.active(s)) return ''
  const label = X.arrived(s) ? (X.met(s) ? '已到站' : '未达标') : '专列 ' + r.path.length + '/4'
  return btn(
    'express',
    label,
    'train',
    'mini winter' + (X.openTrack(s) ? ' whistle' : ''),
    false,
    '雪夜专列 · ' + label,
  )
}
export function stats(r: X.Railway) {
  return slip(
    '专列已达标 ' + X.totalWins(r) + ' 趟',
    '历次结算共接回 ' + X.passengers(r) + ' 户。百日内七趟全达标解锁「七盏归灯」。',
  )
}
export function entry(s: R.State) {
  return slip(
    '雪夜专列 · ' +
      (X.active(s) ? '第 ' + (s.day - s.rail!.start + 1) + ' 天' : '第 ' + X.nextStart(s.day) + ' 天发车'),
    X.active(s)
      ? '这趟已接 ' + s.rail!.boarded + ' 户，目标 ' + X.target(s.rail!.start) + ' 户。'
      : '达标 ' + X.totalWins(s.rail!) + ' 趟，已接回 ' + X.passengers(s.rail!) + ' 户。',
    btn('express', '路线', 'train', 'winter'),
  )
}
export function notice(s: R.State, night: boolean) {
  if (!s.rail) return ''
  if (!X.active(s))
    return night && X.nextStart(s.day) === s.day + 1
      ? slip(
          '明晨开行 · 雪夜专列',
          '预留罐头、净水和零件。五天之内接回 ' + X.target(s.day + 1) + ' 户。',
          btn('express', '预览', 'train', 'winter'),
        )
      : ''
  const r = s.rail
  const left = 4 - r.path.length,
    days = r.start + 4 - s.day
  const lead =
    '专列第 ' +
    (s.day - r.start + 1) +
    ' 夜 · ' +
    r.path.length +
    '/4 站 · ' +
    r.boarded +
    '/' +
    X.target(r.start) +
    ' 户'
  const heat = X.heating(s)
    .map((n, i) => (n ? R.goods[i] + ' +' + n : ''))
    .filter(Boolean)
    .join('、')
  let hint = !X.onTime(s)
    ? '剩余天数已不够走完四站。'
    : X.arrived(s)
      ? '已到站，接回户数不足。'
      : X.openTrack(s)
        ? days < left
          ? '今天必须发车才能按时到站。'
          : '今日还可发车一次。'
        : '今日已发车。'
  if (X.met(s)) hint = '接站达标，取暖负担已解除。'
  else if (X.deadline(s)) hint += '当前结算将扣 ' + X.lateDamage(s) + ' 点店况。'
  else if (r.start >= 71 && left > 1) hint += '截止时若没走满三站，会扣 6 点店况。'
  if (heat) hint += '取暖已计入今晚，' + heat + '。'
  if (r.daily && night && X.deadline(s) && !X.met(s)) hint += '现在过夜将挑战失败。'
  return slip(
    lead,
    hint,
    btn('express', X.openTrack(s) ? '选站' : '查看', 'train', X.openTrack(s) ? 'gold' : 'winter'),
  )
}
export function result(v: View) {
  const s = v.s!,
    r = s.rail!,
    win = s.mode === 'won'
  const stops = X.board(s.seed, r.start)
  const route = r.path.map((i) => stops[i].name).join(' → ')
  const reason = win
    ? '岚姐把最后一本点名册交到你手里。灯火街的窗，一扇一扇亮了。'
    : !s.hp
      ? '店况归零。' +
        (X.lateDamage(s)
          ? '未完成接站，最后一晚另扣 ' + X.lateDamage(s) + ' 点店况。'
          : '先留足过夜物资，早些修补店面。')
      : !X.arrived(s)
        ? '没能走完四站。五天里至多能停运一天。'
        : '接回的街坊不足十户。下次试试多停靠三户的大站。'
  return box(
    '雪夜专列 · ' + (win ? '挑战成功' : '挑战未完成'),
    'train',
    strip(
      `<small>${X.dateLabel(r.daily!)}　${v.code ? '合作' : '单人'}战报</small><strong>${X.result(s)}</strong><span>${X.score(s)} 分</span>`,
    ) +
      `<div class="rail-figures">${pill(r.path.length + ' / 4 站', '已行驶')}${pill(r.boarded + ' 户', X.arrived(s) ? '已接回' : '在车上')}${pill(s.hp + ' / 6', '店况')}</div>` +
      `<p class="note">${reason}</p>` +
      slip(
        route || '尚未发车',
        '累计成交 ' +
          s.sales +
          ' 单' +
          (win && r.last === 99 ? ' · 提早抵达 +100 分' : '') +
          (!v.code ? ' · 当日最佳 ' + v.best + ' 分' : ''),
      ) +
      buttons(
        btn('resultCopy', '复制战报', 'save'),
        !v.code ? btn('dailyAgain', '再试同一局', 'train', 'gold') : '',
      ) +
      buttons(btn('main', '返回主菜单', 'back')),
    false,
    'rail-intro',
  )
}

function task(stop: X.Stop) {
  return stop.task === 4
    ? '赠送一单商品'
    : stop.task === 5
      ? '投喂橘子'
      : stop.task === 6
        ? '完成四笔收款'
        : '探索' + R.places[stop.task]
}
function diagram(s: R.State, stops: X.Stop[], selected: number) {
  const r = s.rail!,
    x = (id: number) => 12.5 + 25 * Math.floor(id / 3),
    y = (id: number) => 16.67 + 33.33 * (id % 3)
  const lines: string[] = [],
    used: string[] = []
  for (const a of stops)
    for (const b of stops) {
      if (Math.floor(b.id / 3) !== Math.floor(a.id / 3) + 1 || !X.connects(a.id, b.id)) continue
      const took = r.path.includes(a.id) && r.path.includes(b.id)
      const next =
        (r.path.at(-1) === a.id && b.id === selected) || (selected === a.id && X.reachable(r.path, a.id))
      const line = `<line x1="${x(a.id)}%" y1="${y(a.id)}%" x2="${x(b.id)}%" y2="${y(b.id)}%" class="${took ? 'took' : next ? 'linked' : ''}"/>`
      ;(took || next ? used : lines).push(line)
    }
  const nodes = stops
    .map((n) => {
      const ok = X.reachable(r.path, n.id)
      const taken = r.path.includes(n.id)
      const votes = r.votes.filter((i) => i === n.id).length
      const cl = [taken ? 'taken' : ok ? 'now' : 'later', selected === n.id ? 'focus' : ''].join(' ')
      return btn(
        'station:' + n.id,
        `<span>${taken ? '✓ ' : ''}${n.name}</span><small>${n.homes}户 ${icon(R.icons[n.cargo])}${n.qty}</small>${votes ? '<b>' + votes + '票</b>' : ''}`,
        '',
        'halt ' + cl,
        false,
        n.name + ' · ' + n.homes + ' 户 · ' + R.goods[n.cargo] + ' ×' + n.qty,
      )
    })
    .join('')
  return `<div class="switchboard"><svg width="100%" height="100%" aria-hidden="true">${[...lines, ...used].join('')}</svg>${nodes}</div>`
}
function detail(v: View, n: X.Stop, stops: X.Stop[]) {
  const s = v.s!,
    r = s.rail!,
    q = X.quote(s, n.id)
  const name = R.goods[n.cargo]
  const title = `<b>${n.name}　接 ${n.homes} 户</b>`
  const job = n.task >= 0 ? '当日需' + task(n) : ''
  const canReach = X.reachable(r.path, n.id)
  if (!q) {
    if (r.path.includes(n.id))
      return `<div class="depot-story"><b>${n.name} · 已接 ${n.homes} 户</b>　${n.tale}</div>`
    const state = canReach
      ? X.deadline(s)
        ? '已到最后一夜，无法再次发车。'
        : '今日已发车，明天可选。'
      : Math.floor(n.id / 3) > r.path.length
        ? '可预看后续站点，沿连线前进。'
        : '这条支线无法从当前位置抵达。'
    return `<div class="depot-story">${title}　${state}<small>需 ${name} ×${n.qty}。${job}${n.homes < 3 ? '回赠' + R.goods[n.gift] + ' ×' + (n.homes === 1 ? 3 : 1) : ''}</small></div>`
  }
  const enough = q.owned >= n.qty,
    canPay = q.fee <= s.cash
  const done = X.stamp(s, n),
    host = !v.code || v.id === 0
  const projected = X.ceiling(stops, [...r.path, n.id])
  const unsafe = projected < X.target(r.start)
  const gift = q.gift ? '回赠' + R.goods[n.gift] + ' ×' + q.gift : ''
  const release = r.path.length === 3 && r.boarded + n.homes >= X.target(r.start)
  const shortage = R.need(s)[n.cargo] - (release ? X.heating(s)[n.cargo] : 0) - q.owned + n.qty
  const left = s.cash - q.fee
  const fare = q.fee ? '车费 ' + q.fee + ' 币' : '免车费'
  const warn = !enough
    ? '还缺 ' + (n.qty - q.owned) + ' 份' + name
    : !canPay
      ? '车费还缺 ' + -left + ' 币'
      : shortage > 0
        ? '过夜将缺 ' + name + ' ' + shortage + ' 份'
        : left < R.fees(s)
          ? '会动用伙计工资'
          : ''
  const ask = !done
    ? n.task === 5
      ? 'cat'
      : n.task < 4
        ? 'visit:' + n.task
        : 'deal'
    : !enough
      ? 'visit:' + (1 + n.cargo)
      : 'deal'
  const help = !done
    ? n.task === 5
      ? '去投喂'
      : n.task < 4
        ? '去探索'
        : '去接待'
    : !enough
      ? '去找货'
      : '去接待'
  const possible = ask.startsWith('visit:')
    ? s.energy && !s.visited.includes(Number(ask.slice(6)))
    : ask === 'cat' || s.step < s.total
  const votes = v.seats
    .filter((p) => r.votes[p.id] === n.id)
    .map((p) => p.name)
    .join('、')
  return `<div class="manifest">
    <div class="provisions"><div>${title}<em class="${unsafe ? 'danger' : ''}">此路最多 ${projected} 户</em></div>
    <div>${icon(R.icons[n.cargo])} 交${name} ${n.qty}（有 ${q.owned}） · ${icon('coin')} ${fare}</div>
    <div class="${done ? 'stamped' : 'unstamped'}">${job ? (done ? '✓ 已完成 · ' : '今日任务 · ') + task(n) : gift}${warn ? '　<span class="danger">' + warn + '</span>' : ''}</div>
    ${votes ? '<div>提议 · ' + votes + '</div>' : ''}</div>
    <div class="dispatch-buttons">${host ? btn('ride:' + n.id, unsafe ? '仍要发车' : '确认发车', 'train', 'gold', !q.can) : btn('suggest:' + n.id, r.votes[v.id] === n.id ? '撤回建议' : '建议此站', 'flag', 'gold')}
    ${!q.can && possible ? btn(ask, help, 'right') : btn('close', '回店', 'back')}</div></div>`
}

export function panel(v: View) {
  const s = v.s!,
    r = s.rail!
  if (!X.active(s)) {
    const start = X.nextStart(s.day)
    const history = r.history
      .slice(-7)
      .reverse()
      .map((h) =>
        pill(
          '第 ' + h.start + ' 天 · ' + (X.success(h) ? '已达标' : h.reached ? '未达标' : '未到站'),
          (h.reached ? '接回 ' : '上车 ') + h.boarded + ' 户',
        ),
      )
      .join('')
    return box(
      '雪夜专列 · 时刻表',
      'train',
      strip(
        `<small>下一趟 · 接回 ${X.target(start)} 户</small><strong>第 ${start} 天</strong><span>至第 ${start + 4} 天收摊</span>`,
      ) +
        stats(r) +
        (history ? '<div class="past-trains">' + history + '</div>' : '') +
        guide() +
        buttons(btn('close', '回店', 'back', 'gold')),
      true,
      'rail-intro',
    )
  }
  const stops = X.board(s.seed, r.start)
  const next = stops.filter((n) => X.reachable(r.path, n.id)).sort((a, b) => b.homes - a.homes)
  const suggested = next.find((n) => X.ceiling(stops, [...r.path, n.id]) >= X.target(r.start))
  const selected = stops[v.tab] ?? (X.openTrack(s) ? (suggested ?? next[0]) : stops[r.path.at(-1)!])
  const goal = X.target(r.start)
  const spent = r.last === s.day
  const label = X.met(s)
    ? '已抵达灯火街 · 取暖结束'
    : X.arrived(s)
      ? '已到站 · 接站户数不足'
      : !X.onTime(s)
        ? '时间不足，无法按时抵达'
        : spent
          ? '今日已发车 · 明天继续'
          : r.start + 4 - s.day < 4 - r.path.length
            ? '今天务必发车'
            : '今日可发车 · 可休整一天'
  const helper = X.met(s)
    ? '店况已修复，继续守店到第 ' + (r.start + 4) + ' 夜。'
    : X.arrived(s)
      ? '未达到本趟接站目标，记得在收摊时查看损耗。'
      : '沿线向右，每天一站。每笔收款抵一户车费，满四单可多进货。'
  const footer = X.arrived(s) || spent ? buttons(btn('close', '回到店里', 'shop', 'gold')) : ''
  const cols = ['起点', '第二站', '第三站', '终点']
    .map(
      (text, i) =>
        `<b class="${i === r.path.length ? 'next' : i < r.path.length ? 'passed' : ''}">${i < r.path.length ? '✓ ' : ''}${text}</b>`,
    )
    .join('')
  return box(
    '雪夜专列 · 第 ' + (s.day - r.start + 1) + ' 天',
    'train',
    strip(
      `<small>${label}</small><strong>${r.boarded} <i>/ ${goal} 户</i></strong><span>第 ${r.start + 4} 夜截止</span>`,
    ) +
      `<div class="dispatch-info"><span>${icon('train')} ${r.path.length}/4 站<b class="wide-goal"> · ${r.boarded}/${goal} 户</b></span><span>${icon('coin')} ${s.cash} 币</span><span>${icon('shop')} 今日 ${s.sold} 单</span></div>
    <div class="track-labels">${cols}</div>${diagram(s, stops, selected.id)}
    ${detail(v, selected, stops)}
    <div class="rail-hint">${helper}</div>${footer}`,
    true,
    'rail-panel',
  )
}
