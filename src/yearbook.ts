import * as R from './rules'
import * as Y from './year'
import * as F from './carnival'
import { btn, icon, box } from './controls'
import { portrait, customer, art } from './art'
import type { View } from './ui'
const pageArt = (ref: string) =>
  `style="background-image:linear-gradient(90deg,#150f23dc,#26123273 65%,#150e2515),url('${art(ref)}')"`
const meter = (n: number, max: number) =>
  `<span class="yb-meter"><i style="width:${Math.min(100, (n / max) * 100)}%"></i></span>`
const ready = (s: R.State) =>
  Y.surprise(s) || Y.finale(s) || (Y.available(s) && s.year!.page!.branch === -1)
const archive = (v: View) => v.s?.year?.archive ?? v.archive
const back = (i: number, t: string, pic: string, cls = '') => btn('yearbook:' + i, t, pic, cls)
function banner(ref: string, top: string, title: string, hint: string, who?: number) {
  return `<div class="yb-scene" ${pageArt(ref)}>${who === undefined ? '' : portrait(customer(who), false)}<div><b>${top}</b><h3>${title}</h3><span>${hint}</span></div></div>`
}
export function badge(v: View) {
  const s = v.s,
    bright = !!s && ready(s)
  const prize = Y.awards[v.charm]
  const available = Y.size(archive(v).medals) >= prize[2]
  const text = bright ? '新信' : '年鉴'
  return btn(
    'yearbook',
    `<span>${text}</span>`,
    available ? prize[1] : 'pin1',
    'yb-key ' + (bright ? 'gold yb-glow' : 'claret'),
    false,
    '灯火年鉴（J）',
  )
}
export function teaser(s: R.State, night = false) {
  if (!Y.active(s)) return ''
  const y = s.year!,
    p = y.page!
  if (!p) return ''
  const slip = (text: string, note: string, k = 0) =>
    `<div class="story-slip yb-slip"><div><strong>${icon('mail')}${text}</strong><small>${note}</small></div>${back(k, k ? '共建' : '年鉴', k ? 'hammer' : 'pin1', 'jade')}</div>`
  if (Y.finale(s)) return slip('隐藏终章 · 第五盏灯', '四季故事已经集齐。百日收摊前决定它的去向。')
  if (Y.surprise(s))
    return slip('罕见奇遇 · ' + Y.wonders[y.rareId][0], '第 ' + (y.rareDay + 2) + ' 天收摊前可回应。')
  if (Y.available(s) && (p.branch < 0 || s.day === p.due)) {
    const b = Y.books[p.id],
      path = b.paths[p.branch]
    return slip(
      '新故事 · ' + b.name,
      (path ? Y.jobs[path.job] + ' ' + p.progress + '/' + path.goal : '选一条路线，写下这家店的故事。') +
        '　第 ' +
        p.due +
        ' 天截止',
    )
  }
  if (!night && s.day === 31) return slip('街坊开始重建了', '仓库富余的物资，可以送去食堂、水站和驿站。', 1)
  if (night && y.auto && s.day >= 31)
    return slip(
      '已开启定期配送',
      '扣除过夜用量后，每种最多送 8 件。仓库每种保留至少 ' + Y.floors[y.auto] + ' 件。',
      1,
    )
  if (!night && s.day === 2 && y.start === 1)
    return slip('第一个清晨', '点年鉴查看第一封信的抵达时间，每一季都有新故事。')
  return ''
}
function rare(v: View) {
  const s = v.s!,
    y = s.year!
  if (!Y.surprise(s)) return ''
  const e = Y.wonders[y.rareId]
  return `<div class="yb-flash"><b>${icon(e[6])}罕见奇遇 · ${e[0]}</b><small>第 ${y.rareDay + 2} 天收摊前 · ${e[1]}</small>
 <div class="yb-pair">${[0, 1].map((i) => btn('findRare:' + i, `<span>${e[2 + i * 2]}<small>${e[3 + i * 2]}</small></span>`, '', i ? 'gold' : 'jade', !!v.id)).join('')}</div></div>`
}
function epilogue(v: View) {
  const s = v.s!,
    y = s.year!
  if (y.ending >= 0) {
    const [name, , text, image] = Y.secret[y.ending]
    return banner(image, '隐藏终章 · 第五盏灯', name, text)
  }
  if (!Y.finale(s)) return ''
  return (
    banner(
      'town',
      '隐藏终章 · 第五盏灯',
      '四封信，一条街',
      '纸张只够印一份。你会让这段日子留在街上，还是送它去更远的地方？',
    ) +
    `<div class="yb-pair">${Y.secret.map(([title, note], j) => btn('publish:' + j, `<span>${title}<small>${note}</small></span>`, j ? 'mail' : 'lamp', j ? 'gold' : 'jade', !!v.id)).join('')}</div>`
  )
}
function route(v: View) {
  const s = v.s!,
    y = s.year!,
    p = y.page!
  if (!Y.active(s) || !p)
    return `<p class="note">今天按原来的方式经营，第 ${y.start} 天起开始记录新故事。</p>`
  const b = Y.books[p.id],
    path = b.paths[p.branch]
  const preview = s.day < p.open,
    late = !p.done && s.day > p.due
  const tag = preview
    ? '来信预告 · 第 ' + p.open + ' 天抵达'
    : p.done
      ? '已收录 · ' + path.title
      : late
        ? '本季已落幕'
        : '第 ' + p.due + ' 天收摊前'
  const where = {
    sale: ['deal', '去柜台'],
    trip: ['map', '去探索'],
    craft: ['workshop', '去工坊'],
    visit: ['festival:1', '看来客'],
  }
  let content = ''
  if (Y.available(s)) {
    if (path) {
      const [id, name] = where[path.job]
      content = `<div class="yb-progress"><div><b>${path.title}　${p.progress} / ${path.goal}</b>${meter(p.progress, path.goal)}<small>${Y.jobs[path.job]} · ${Y.rewards[path.reward]}</small></div>${btn(id, name, path.pic, 'jade', (path.job === 'sale' && s.step >= s.total) || (path.job === 'trip' && !s.energy))}</div>`
    } else
      content = `<div class="yb-pair">${b.paths.map((path, j) => btn('chapterPath:' + j, `<span>${path.title}<small>${Y.jobs[path.job]} ${path.goal} 次</small><small>${Y.rewards[path.reward]}</small></span>`, path.pic, j ? 'gold' : 'jade', !!v.id)).join('')}</div>`
  }
  const tip = p.done
    ? '已存入「回忆」，另一条路线可在下个百日尝试。'
    : late
      ? '下季将收到新信。错过不扣物资。'
      : preview
        ? '新信抵达后可以选路线。先照看好店里的生意吧。'
        : path
          ? '接受后才开始计数，全店共同推进。完成后自动领奖。'
          : v.id
            ? '由房主选择路线，队友也能帮忙完成。'
            : '两条路线只能选一条。现在选定后开始计数。'
  const visible = Y.lastWeek(s.day) && y.seals === 15
  return (
    rare(v) +
    epilogue(v) +
    (visible
      ? ''
      : banner(b.scene, tag, b.name, p.done ? path.story : b.start, b.person) +
        content +
        `<small class="fe-note">${tip}</small>`) +
    `<div class="yb-seals"><strong>四季来信 · ${Y.size(y.seals)} / 4</strong>${Y.books.map((a, k) => `<span class="${Y.has(y.seals, k) ? '' : 'dim'}">${icon(a.paths[0].pic)}${['渡口', '茶坡', '电台', '纸灯'][k]}</span>`).join('')}</div>
 <small class="fe-note">每 25 天有一封新信。同一百日集齐四章，可在最后 8 天打开隐藏终章。${y.rareChoice >= 0 ? '本季奇遇 · ' + Y.wonders[y.rareId][0] + '，' + Y.wonders[y.rareId][2 + y.rareChoice * 2] + '。' : ''}</small>`
  )
}

function projects(v: View) {
  const s = v.s!,
    y = s.year!,
    early = s.day < 31 || !Y.active(s)
  const cards = Y.projects
    .map(([name, pic, ...text], i) => {
      const n = y.supply[i],
        level = Y.tier(n),
        goal = Y.milestones[level] ?? Y.limit(s),
        q = Y.quota(s, i, R.need(s), R.fees(s))
      return `<article class="yb-service"><div class="yb-place" style="background-image:url('${art('annex')}');background-position:${i * 50}% center"><b>${icon(pic)}${name}</b></div>
    <section><strong>${level === 3 ? '已建成' : level + ' 级'}　${n} / ${goal}</strong>${meter(n, goal)}
    <small>${level ? text[level - 1] : '等待第一批物资。'}</small><small>仓库 · ${R.goods[i]} ${s.bag[i]} 件</small></section>
    <div>${btn('contribute:' + i, '捐 ' + R.goods[i] + ' ×' + q.goods, '', 'jade', !!v.id || early || !q.goods)}
    ${btn('fund:' + i, q.price + ' 币换 ' + q.purchase + ' 件', '', '', !!v.id || early || !q.purchase)}</div></article>`
    })
    .join('')
  return `<div class="yb-line"><b>${early ? '第 31 天起可共建' : '街区共建 · 钱币 ' + s.cash}</b><span>每升一级 +15 口碑、3 灯花</span></div>
 <div class="yb-projects">${cards}</div>
 <small class="fe-note">手动捐赠只用仓库，每次最多 40 件，预留今晚用量和 12 件。代购直接送到街区，每件 18 币，预留工资与 100 币。</small>
 <div class="yb-schedule"><b>定期配送</b>${Y.floors.map((n, i) => btn('dispatchAid:' + i, (i === y.auto ? '✓ ' : '') + (n ? '留 ' + n + ' 件' : '关闭'), '', i === y.auto ? 'jade' : '', !!v.id || early || i === y.auto)).join('')}</div>
 <small class="fe-note">${v.id ? '房主负责捐赠和配送。' : ''}开启后，每晚结算完从仓库各送至多 8 件，低于保留量不送。每处每百日增加 260 件接收额度。第 31 天起，某种库存满 60 件时，街区探索该物资的基础收获降为 1 件。</small>`
}
function medals(v: View) {
  const a = archive(v),
    count = Y.size(a.medals)
  return `<div class="yb-line"><b>店主挂饰　·　收集成就解锁</b><strong>${count} / 16</strong></div>
 <div class="yb-trinkets">${Y.awards.map(([name, pic, cost], i) => btn('charm:' + i, `<span>${name}<small>${count < cost ? cost + ' 枚解锁' : v.charm === i ? '✓ 已佩戴' : '点选佩戴'}</small></span>`, pic, i === v.charm && count >= cost ? 'jade' : '', count < cost || !!v.code)).join('')}</div>
 <div class="yb-medals">${Y.medals.map(([name, desc, pic], i) => `<div class="${Y.has(a.medals, i) ? 'won' : 'dim'}">${icon(pic)}<span><b>${name}${Y.has(a.medals, i) ? ' ✓' : ''}</b><small>${desc}</small></span></div>`).join('')}</div>
 <small class="fe-note">${v.code ? '年鉴在房间内共享，联机成就与单机分开记录。' : '本机单人年鉴会保留到下一家店。挂饰会显示在年鉴入口和店内。'}</small>`
}
function memories(v: View) {
  const a = archive(v)
  const row = (yes: boolean, pic: string, name: string, desc: string) =>
    `<div class="yb-item ${yes ? '' : 'dim'}">${icon(pic)}<span><b>${name}</b><small>${desc}</small></span></div>`
  return `<div class="yb-line"><b>开局通关印记</b><b>${Y.size(a.paths)} / 4</b></div>
 <div class="yb-seals">${F.starts.map(([name, , , pic], k) => `<span class="${Y.has(a.paths, k) ? '' : 'dim'}">${icon(pic)}${name}${Y.has(a.paths, k) ? ' ✓' : ''}</span>`).join('')}</div>
 <div class="yb-line"><b>四季来信</b><b>${Y.size(a.pages)} / 8</b></div>
 ${Y.books.map((book, i) => `<details class="yb-tale"><summary>${book.name}　${Y.size((a.pages >> (i * 2)) & 3)} / 2</summary>${book.paths.map((path, j) => row(Y.has(a.pages, 2 * i + j), path.pic, path.title, Y.has(a.pages, 2 * i + j) ? path.story : Y.jobs[path.job] + ' ' + path.goal + ' 次后解锁')).join('')}</details>`).join('')}
 <div class="yb-line"><b>罕见奇遇</b><b>${Y.size(a.rare)} / 4</b></div>
 ${Y.wonders.map(([title, desc, , , , , pic], i) => row(Y.has(a.rare, i), pic, Y.has(a.rare, i) ? title : '未发现', Y.has(a.rare, i) ? desc : '每季有机会遇到，停留三天。')).join('')}
 <div class="yb-line"><b>隐藏终章</b><b>${Y.size(a.finales)} / 2</b></div>
 ${Y.secret.map(([title, , desc], i) => row(Y.has(a.finales, i), i ? 'mail' : 'lamp', Y.has(a.finales, i) ? title : '第五盏灯', Y.has(a.finales, i) ? desc : '在同一百日集齐四章，选择信件的去向。')).join('')}`
}

export function panel(v: View) {
  const playing = !!v.s?.year
  const tabs = playing ? ['来信', '共建', '勋章', '回忆'] : ['', '', '勋章', '回忆']
  const nav = `<div class="tabs">${tabs.map((name, i) => (name ? btn('tab:' + i, name, '', i === v.tab ? 'active' : '') : '')).join('')}</div>`
  const body =
    playing && v.tab < 2 ? (v.tab === 1 ? projects(v) : route(v)) : v.tab === 3 ? memories(v) : medals(v)
  return box(
    '灯火年鉴 · ' + (v.code ? '房间共享' : '本机珍藏'),
    'pin1',
    nav + body,
    true,
    'festival yearbook',
  )
}
export function result(s: R.State) {
  if (!s.year) return ''
  const y = s.year
  return `<div class="mill-ledger"><b>万家灯火 · ${y.ending >= 0 ? Y.secret[y.ending][0] : '街区年鉴'}</b><small>故事 ${y.complete} 章　共建 ${y.supply.reduce((a, b) => a + b, 0)} 件　年鉴勋章 ${Y.size(y.archive.medals)} / 16 枚</small><small>${y.ending >= 0 ? Y.secret[y.ending][2] : '在年鉴中可回看已收录的故事。'}</small></div>`
}
export function tip(v: View) {
  const s = v.s!
  if (!s.year || s.day !== 1 || s.year.start > 1 || v.code || s.mode !== 'open' || !v.training) return ''
  const f = s.carnival!
  const stage = !s.sold && s.step < s.total ? 0 : !s.visited.length && s.energy ? 1 : !f.played ? 2 : 3
  const [target, name, desc] = [
    ['deal', '先做第一单', '点「直接成交」，或者去柜台看看。'],
    ['map', '出门补物资', '去屋顶菜园或水塔，选稳妥返回。'],
    ['festival:0', '免费开摊', '试试悠闲场，不用自家库存。'],
    ['night', '检查今晚', '先看缺口，备好物资后再收摊。'],
  ][stage]
  return `<aside class="yb-coach">${btn(target, `<span><b>${stage + 1} / 4　${name}</b><small>${desc}</small></span>`, 'pin2', 'yb-task')}${btn('skipTips', '', 'close', 'square', false, '跳过首日引导')}</aside>`
}
export function guide(v: View) {
  return box(
    '第一晚怎么过',
    'pin2',
    banner('early', '新店第一天', '先留足今晚的口粮', '只要小店还有灯光，明天就有新客人。') +
      `<div class="yb-medals">${[
        ['coin', '01　柜台成交', '货架有货，点「直接成交」。货不够时，先补货或谢绝。'],
        ['map', '02　出门探索', '屋顶菜园找罐头，水塔找净水，修车厂找零件。'],
        ['pin1', '03　免费开摊', '点庆典选悠闲场，按亮起的图案配单。去「本领」选一个加成。'],
        ['moon', '04　留足物资', '点「收摊」检查缺口。用 6 朵灯花在庆典战报里备一盏守夜灯。'],
      ]
        .map(
          ([pic, name, detail]) =>
            `<div>${icon(pic)}<span><b>${name}</b><small>${detail}</small></span></div>`,
        )
        .join('')}</div>
 <small class="fe-note">打开年鉴（J）查看每季的来信。第 31 天起，可以把富余的物资送去共建。</small>
 <div class="fe-buttons">${btn('help', '详细手册', 'book')}${v.s?.day === 1 && !v.code && v.s.year ? btn('showTips', '打开首日引导', 'check', 'jade') : btn('close', '知道了', 'check', 'jade')}</div>`,
    true,
    'festival yearbook',
  )
}
