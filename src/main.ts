import './style.css'
import './storefront.css'
import './lanes.css'
import './express.css'
import * as X from './express'
import { guildMode, expressMode, workshopMode, voyageMode } from './art'
import * as V from './voyage'
import * as G from './guild'
import * as F from './carnival'
import * as Festival from './festival'
import * as Q from './rush'
import { carnivalMode, releaseMode } from './art'
import * as Y from './year'
import './yearbook.css'
import './festival.css'
import './workshop.css'
import './voyage.css'
import './guild.css'
import * as W from './workshop'
import * as L from './lanes'
import { atCounter, startStreet } from './street'
import { art, installArt, rank, rankNames } from './art'
import { Shop, startEngine, spawn } from './world'
import {
  fees,
  fresh,
  apply,
  orderPlan,
  offer,
  need,
  count,
  shelfTab,
  type State,
  type Action,
} from './rules'
import { type View, modal, marks, hud, title, mapView, btn, fieldHud, fieldMarks, designHud } from './ui'
import { enable, play, mute } from './sound'

installArt()
const el = (id: string) => document.getElementById(id)!
const scene = new Shop()
el('game').style.setProperty('--street', 'url("' + art('title') + '")')
// Chromium may let unrelated file URLs share one storage area. The original
// offline build must never receive a save with the longer story inventory.
const storyFile = import.meta.env.MODE === 'stories' && location.protocol === 'file:'
const lanesMode = expressMode || import.meta.env.MODE === 'lanes'
const prefix = releaseMode
  ? 'dhs10:'
  : carnivalMode
    ? 'dhs9:'
    : guildMode
      ? 'dhs8:'
      : voyageMode
        ? 'dhs7:'
        : workshopMode
          ? 'dhs6:'
          : expressMode
            ? 'dhs5:'
            : lanesMode
              ? 'dhs4:'
              : storyFile
                ? 'dhs3:'
                : 'dhs1:'
const store = (key: string) => {
  try {
    const own = localStorage.getItem(prefix + key)
    if (own !== null) return own
    if (storyFile && (key === 'auto' || key === 'manual')) {
      const old = localStorage.getItem('dhs1:' + key)
      if (old && JSON.parse(old)?.street) return old
    }
    return ''
  } catch {
    return ''
  }
}
const read = (key: string): State | undefined => {
  try {
    const s = JSON.parse(store(key))
    if (s?.version === 1 && Array.isArray(s.bag) && Array.isArray(s.levels)) return { district: 0, ...s }
  } catch {}
}
function previousEdition(): State | undefined {
  if (lanesMode && (releaseMode || location.protocol === 'file:')) {
    try {
      for (const key of releaseMode
        ? [
            'dhs9:auto',
            'dhs8:auto',
            'dhs7:auto',
            'dhs6:auto',
            'dhs5:auto',
            'dhs4:auto',
            'dhs3:auto',
            'dhs1:auto',
          ]
        : carnivalMode
          ? ['dhs8:auto', 'dhs7:auto', 'dhs6:auto', 'dhs5:auto', 'dhs4:auto', 'dhs3:auto', 'dhs1:auto']
          : guildMode
            ? ['dhs7:auto', 'dhs6:auto', 'dhs5:auto', 'dhs4:auto', 'dhs3:auto', 'dhs1:auto']
            : voyageMode
              ? ['dhs6:auto', 'dhs5:auto', 'dhs4:auto', 'dhs3:auto', 'dhs1:auto']
              : workshopMode
                ? ['dhs5:auto', 'dhs4:auto', 'dhs3:auto', 'dhs1:auto']
                : expressMode
                  ? ['dhs4:auto', 'dhs3:auto', 'dhs1:auto']
                  : ['dhs3:auto', 'dhs1:auto']) {
        const prev = JSON.parse(localStorage.getItem(key) || 'null')
        if (
          prev?.version === 1 &&
          prev.street &&
          !prev.year &&
          (!prev.carnival || releaseMode) &&
          (!prev.guild || carnivalMode) &&
          (!prev.voyage || guildMode) &&
          (!prev.workshop || voyageMode) &&
          (!prev.rail || (workshopMode && !prev.rail.daily)) &&
          (!prev.lanes || expressMode) &&
          Array.isArray(prev.bag) &&
          Array.isArray(prev.levels)
        )
          return prev
      }
    } catch {}
  }
}
function collection() {
  try {
    const a = JSON.parse(store('album') || '{}')
    return { badges: a.badges & 4095, keepsakes: a.keepsakes & 4095 }
  } catch {
    return { badges: 0, keepsakes: 0 }
  }
}
const saved = read('auto'),
  manual = read('manual')
function archive() {
  try {
    return Y.merge(JSON.parse(store('archive') || '{}'), saved?.year?.archive)
  } catch {
    return Y.merge(saved?.year?.archive)
  }
}
const v: View = {
  archive: archive(),
  training: releaseMode && store('training') !== 'done',
  charm: [0, 1, 2, 3].includes(Number(store('charm'))) ? Number(store('charm')) : 0,
  legacy: previousEdition(),
  offset: 0,
  zone: 0,
  pins: guildMode ? Number(store('pins')) & 511 : 0,
  daily: expressMode ? read('daily') : undefined,
  best: expressMode ? Number(store('best-' + X.today())) : 0,
  album: lanesMode ? collection() : { badges: 0, keepsakes: 0 },
  modal: '',
  tab: 0,
  where: 0,
  code: '',
  id: 0,
  peers: [],
  seats: [],
  saved,
  manual,
  connected: false,
  lastRoom: store('room').replace(/\D/g, '').slice(0, 6),
  name: store('name')
    .replace(/[^a-zA-Z0-9\u3400-\u9fff]/g, '')
    .slice(0, 7),
  storage: true,
  placing: -1,
  tip: '',
  online: location.protocol !== 'file:',
}
function write(key: string, data: string) {
  try {
    localStorage.setItem(prefix + key, data)
  } catch {
    v.storage = false
    notify('存档不可用，请检查浏览器权限。')
  }
}
let timer = 0
function notify(msg: string) {
  const heading = el('panels').querySelector<HTMLElement>(
    '.mill .head h2, .road-dialog .head h2, .guild-panel .head h2, .festival .head h2',
  )
  if (heading && heading.offsetWidth) {
    const label = heading.closest('[role="dialog"]')!.getAttribute('aria-label')!
    clearTimeout(timer)
    el('toast').classList.remove('show')
    heading.setAttribute('aria-live', 'polite')
    heading.classList.add('mill-feedback')
    heading.textContent = msg
    timer = window.setTimeout(() => {
      heading.textContent = label
      heading.classList.remove('mill-feedback')
    }, 2800)
    return
  }
  const t = el('toast')
  t.textContent = msg
  t.classList.add('show')
  clearTimeout(timer)
  timer = window.setTimeout(() => t.classList.remove('show'), 2800)
}
function auto() {
  if (v.code || !v.s) return
  if (v.s.rail?.daily) {
    v.daily = v.s
    write('daily', JSON.stringify(v.s))
    if (v.s.mode === 'won' || v.s.mode === 'lost') {
      const key = 'best-' + v.s.rail.daily
      v.best = Math.max(X.score(v.s), Number(store(key)) || 0)
      write(key, String(v.best))
    }
    return
  }
  if (v.s.year) {
    const book = Y.merge(v.archive, v.s.year.archive)
    if (JSON.stringify(book) !== JSON.stringify(v.archive)) write('archive', JSON.stringify(book))
    v.archive = book
    v.s.year.archive = book
  }
  if (v.s.guild && (v.s.guild.pins | v.pins) !== v.pins) {
    v.pins |= v.s.guild.pins
    write('pins', String(v.pins))
  }
  if (v.s.lanes) {
    const a = v.s.lanes
    const next = { badges: v.album.badges | a.badges, keepsakes: v.album.keepsakes | a.keepsakes }
    if (next.badges !== v.album.badges || next.keepsakes !== v.album.keepsakes)
      write('album', JSON.stringify(next))
    v.album = next
  }
  v.saved = v.s
  write('auto', JSON.stringify(v.s))
}
function sync() {
  const map = ['map', 'visit'].includes(v.modal)
  scene.sync(
    v.s,
    v.peers,
    v.id,
    !v.s ? 'title' : v.outing ? 'field' : map ? 'town' : 'shop',
    (!!v.modal && !v.outing) || v.placing >= 0 || v.s?.mode !== 'open',
    v.outing,
    v.draft,
  )
}
let away = -1
function render() {
  const dest = v.outing?.place ?? -1
  if (v.s?.lanes && v.code && v.connected && dest !== away) send({ away: dest, day: v.s.day })
  away = dest
  const s = v.s,
    map = ['map', 'visit'].includes(v.modal)
  const prev = el('panels').querySelector('.content')
  const scroll = prev && prev.getAttribute('data-p') === v.modal ? prev.scrollTop : 0
  el('game').className =
    (s ? 'inside' : 'outside') + (map ? ' map' : '') + (v.placing >= 0 ? ' placing' : '')
  if (releaseMode) {
    el('game').classList.add('release')
    scene.decor.charm = v.code ? 0 : v.charm
  }
  if (lanesMode) el('game').classList.add('lanes')
  if (expressMode) el('game').classList.add('express')
  if (guildMode) el('game').classList.add('has-guild')
  if (s?.carnival) el('game').classList.add('has-fete')
  if (voyageMode) el('game').classList.add('roving')
  if (workshopMode) el('game').classList.add('kiln')
  if (v.outing) el('game').classList.add('outing')
  if (v.draft) el('game').classList.add('designing')
  el('hud').innerHTML = v.outing
    ? fieldHud(v)
    : v.draft
      ? designHud(v)
      : !s
        ? title(v)
        : map
          ? mapView(v)
          : v.placing >= 0
            ? `<div class="maphead panel">选择位置 · 点击已有设施可交换${btn('close', '取消', 'close')}</div>`
            : hud(v)
  el('marks').innerHTML = v.outing
    ? fieldMarks(v)
    : s && !v.draft && !map && s.mode === 'open'
      ? marks(v)
      : ''
  el('panels').dataset.screen = v.modal
  el('panels').innerHTML = modal(v)
  const content = el('panels').querySelector('.content')
  if (content) {
    content.setAttribute('data-p', v.modal)
    content.scrollTop = scroll
  }
  sync()
}
function open(p: string, tab = 0) {
  el('toast').classList.remove('show')
  v.outing = undefined
  v.draft = undefined
  scene.keys.clear()
  v.fromGuild = p === 'workshop' && (v.modal === 'guild' || (v.modal === 'workshop' && v.fromGuild))
  if (p !== 'festival') v.sponsor = 0
  v.modal = p
  v.tab = tab
  v.placing = -1
  render()
}
const operate = (type: string, i?: number, j?: number, extra: Pick<Action, 'at' | 'x' | 'y'> = {}) => {
  if (!v.s) return
  const action: Action = { type, i, j, ...extra }
  if (v.code) {
    if (!v.connected || pending) {
      notify('正在同步，请稍等')
      return
    }
    pending = true
    send({ action, rev: v.s.rev })
    return
  }
  const next = apply(v.s, action)
  if (!next) return notify('物资或条件不足')
  changed(next, type, true)
}
function changed(next: State, type: string, mine: boolean, by = v.id) {
  el('toast').classList.remove('show')
  const before = v.s
  v.s = next
  if (next.year && before?.day === 1 && next.day > 1 && !v.code && v.training) {
    v.training = false
    write('training', 'done')
  }
  auto()
  const expired =
    v.outing &&
    (!next.energy ||
      next.visited.includes(v.outing.place) ||
      before?.day !== next.day ||
      (V.distant(v.outing.place) && next.voyage?.last === next.day))
  if (expired || next.mode !== 'open' || before?.day !== next.day) {
    v.outing = undefined
    v.draft = undefined
    if (['roam', 'design'].includes(v.modal)) v.modal = ''
    scene.keys.clear()
  }
  if (mine && ['furnish', 'storePiece'].includes(type)) {
    v.draft = undefined
    v.modal = ''
  }
  if (type === 'journey' && mine && next.voyage?.pending) {
    v.modal = 'roadEvent'
    v.tab = 0
  }
  if (type === 'respondRoad' && v.modal === 'roadEvent') {
    v.modal = next.voyage && V.secret(next.voyage) ? 'voyage' : ''
    v.tab = v.modal ? 2 : 0
  }
  if (type === 'signal' && v.modal === 'voyage') v.tab = 2
  if (type === 'compete' && next.guild?.move) v.zone = next.guild.move.street
  if (type === 'ride' && v.modal === 'express') v.tab = -1
  if (v.modal === 'crisis' && L.crisis(next)?.done) v.modal = ''
  if (type === 'night' || type === 'perk' || type === 'endless' || before?.day !== next.day) {
    v.placing = -1
    v.zone = 0
    v.sponsor = 0
    v.modal = next.mode === 'open' ? 'report' : ''
  } else if (
    (type === 'deal' && (mine || v.modal === 'deal')) ||
    (mine && ['cat', 'trip', 'forage', 'event', 'reply', 'chapter', 'place'].includes(type)) ||
    (!mine &&
      ((v.modal === 'event' && next.eventDone) || (v.modal === 'visit' && next.visited.includes(v.where))))
  ) {
    v.modal = ''
    v.placing = -1
  }
  if (type === 'openFete') {
    v.counter = undefined
    v.sponsor = 0
  }
  if (type === 'mix' && next.carnival) {
    const r = next.carnival.rush
    play(
      !r
        ? 'cashFete'
        : r.flash?.bad
          ? 'mismatch'
          : r.served !== (before?.carnival?.rush?.served ?? 0)
            ? 'completeOrder'
            : 'mix',
    )
    if (r && v.modal === 'festival' && v.tab === 0) {
      const live = document.querySelector('.fe-live')
      if (live) {
        live.outerHTML = Festival.live(v, r)
        return
      }
    }
    render()
    return
  }
  play(type)
  if (before)
    scene.gesture(
      type,
      by,
      (type === 'deal' && next.shelf.some((n, i) => n < before.shelf[i])) || next.sales > before.sales,
    )
  if (before && type === 'deal' && next.cash > before.cash) scene.payment(next.cash - before.cash)
  render()
  const achievement =
    next.lanes &&
    L.medals.find((_, k) => L.has(next.lanes!.badges, k) && !L.has(before?.lanes?.badges ?? 0, k))
  if (next.year && before?.year) {
    const y = next.year,
      old = before.year
    if (y.complete > old.complete) {
      play('publish')
      return notify('故事收录 · ' + Y.books[y.page!.id].name + '　可在年鉴回看')
    }
    if (y.archive.medals !== old.archive.medals && next.mode === 'open') {
      const k = Y.medals.findIndex((_, k) => Y.has(y.archive.medals, k) && !Y.has(old.archive.medals, k))
      if (k >= 0) {
        play('charm')
        return notify('年鉴勋章 · ' + Y.medals[k][0])
      }
    }
  }
  if (type === 'journey' && mine && v.modal === 'roadEvent') return
  if (expired && !mine && next.mode === 'open' && before?.day === next.day)
    notify('队友已完成探索，店内物资已同步。')
  else if (type === 'forage' && next.mode === 'open')
    notify(next.log[0] + (achievement ? ' · 成就「' + achievement[0] + '」' : ''))
  else if (achievement && next.mode === 'open') notify('解锁成就 · ' + achievement[0] + '　' + next.log[0])
  else if (before && rank(next) > rank(before)) notify('店铺焕新 · ' + rankNames[rank(next) - 1])
  else if (next.mode === 'open' && v.modal !== 'report') notify(next.log[0])
}
function single(s: State, kind = 0) {
  v.counter = undefined
  v.zone = 0
  v.recipe = 0
  v.s = releaseMode
    ? Y.begin(s, v.album, kind)
    : carnivalMode
      ? F.begin(s, v.album, kind)
      : guildMode
        ? G.begin(s, v.album)
        : voyageMode
          ? V.begin(s, v.album)
          : workshopMode
            ? W.begin(s, v.album)
            : expressMode
              ? X.enable(s, v.album)
              : lanesMode
                ? L.begin(s, v.album)
                : import.meta.env.MODE === 'stories'
                  ? startStreet(s)
                  : s
  if (v.s.lanes && !v.s.rail?.daily) {
    v.s = {
      ...v.s,
      lanes: {
        ...v.s.lanes,
        badges: v.s.lanes.badges | v.album.badges,
        keepsakes: v.s.lanes.keepsakes | v.album.keepsakes,
      },
    }
  }
  v.id = 0
  v.code = ''
  v.peers = [{ id: 0, name: '店主', ...spawn(0) }]
  auto()
  open('')
}
let ws: WebSocket | undefined,
  pending = false,
  retry = 0,
  attempt = 0
function send(data: any) {
  if (ws?.readyState === 1) ws.send(JSON.stringify(data))
}
function main() {
  clearTimeout(retry)
  v.connected = false
  pending = false
  const old = ws
  ws = undefined
  old?.close()
  v.code = ''
  v.s = undefined
  v.id = 0
  v.peers = []
  v.seats = []
  v.saved = read('auto')
  if (expressMode) {
    v.daily = read('daily')
    v.best = Number(store('best-' + X.today())) || 0
  }
  open('')
}
function connect(code: string, again = false, daily = false, path = 0) {
  if (!again) attempt = 0
  v.connected = false
  pending = false
  open('connecting')
  const socket = (ws = new WebSocket(
    (location.protocol === 'https:' ? 'wss:' : 'ws:') + '//' + location.host + '/room',
  ))
  const deadline = setTimeout(() => {
    if (!v.connected && socket === ws) socket.close()
  }, 9000)
  socket.onopen = () =>
    send(
      code
        ? { join: code, token: store('token-' + code), name: v.name }
        : { create: true, name: v.name, daily, path },
    )
  socket.onmessage = (e) => {
    if (ws !== socket) return
    const m = JSON.parse(e.data)
    if (Number.isFinite(m.clock)) v.offset = m.clock - Date.now()
    if (m.stop) {
      main()
      open('lobby')
      notify(m.err)
      return
    }
    if (m.code) {
      v.code = m.code
      return
    }
    if (m.welcome) {
      clearTimeout(deadline)
      v.connected = true
      attempt = 0
      v.zone = 0
      v.counter = undefined
      v.id = m.welcome.id
      v.s = m.state
      v.lastRoom = v.code
      write('token-' + v.code, m.welcome.token)
      write('room', v.code)
      v.modal = again ? '' : 'seats'
      return
    }
    if (m.peers) {
      v.peers = m.peers
      v.seats = m.seats
      render()
      return
    }
    if (m.move) {
      if (m.move.id !== v.id) {
        const peer = v.peers.find((p) => p.id === m.move.id)
        if (peer) {
          Object.assign(peer, m.move)
          sync()
        }
      }
      return
    }
    if (m.err) {
      pending = false
      if (m.state) {
        const sameDay = v.s?.day === m.state.day
        v.s = m.state
        if (
          (sameDay &&
            ['workshop', 'festival'].includes(v.modal) &&
            v.s?.workshop &&
            v.s?.mode === 'open') ||
          (sameDay &&
            v.outing &&
            m.state.mode === 'open' &&
            m.state.energy &&
            !m.state.visited.includes(v.outing.place) &&
            (!V.distant(v.outing.place) || m.state.voyage?.last !== m.state.day))
        )
          render()
        else open('')
      }
      notify(m.err)
      return
    }
    if (m.state) {
      if (m.by === v.id) pending = false
      changed(m.state, m.action, m.by === v.id, m.by)
    }
  }
  socket.onclose = () => {
    clearTimeout(deadline)
    if (ws !== socket) return
    v.connected = false
    if (v.code && attempt++ < 6) {
      open('connecting')
      retry = window.setTimeout(() => connect(v.code, true), Math.min(5000, 900 * attempt))
    } else {
      main()
      open('lobby')
      notify('连接失败，请检查联机服务。')
    }
  }
}
scene.moved = (move) => {
  if (v.code) send({ move })
}
scene.tap = (cmd) => {
  enable()
  play()
  act(cmd)
}
function act(cmd: string) {
  const [type, val] = cmd.split(':'),
    i = Number(val)
  if (type === 'sound') {
    const nickname = document.querySelector<HTMLInputElement>('#nick')?.value
    mute()
    render()
    if (nickname !== undefined) (el('nick') as HTMLInputElement).value = nickname
    return
  }
  if (type === 'fullscreen') {
    if (document.fullscreenElement) void document.exitFullscreen()
    else if (document.documentElement.requestFullscreen)
      document.documentElement.requestFullscreen().catch(() => notify('当前环境无法全屏'))
    else notify('请使用浏览器的全屏模式')
    return
  }
  if (releaseMode) {
    if (type === 'yearbook') return open('yearbook', val !== undefined ? i : v.s ? 0 : 2)
    if (type === 'skipTips' || type === 'showTips') {
      v.training = type === 'showTips'
      write('training', v.training ? 'show' : 'done')
      return open('')
    }
    if (type === 'charm' && !v.code && Y.awards[i] && Y.size(v.archive.medals) >= Y.awards[i][2]) {
      v.charm = i
      write('charm', String(i))
      play('charm')
      return render()
    }
    if (v.s?.year) {
      const s = v.s,
        y = s.year!,
        at = s.day
      if (type === 'chapterPath') return operate(type, y.page?.id, i, { at })
      if (type === 'findRare') return operate(type, y.rareId, i, { at })
      if (type === 'publish') return operate(type, y.page?.block, i, { at })
      if (type === 'dispatchAid') return operate(type, i, y.auto, { at })
      if (type === 'contribute' || type === 'fund') {
        const q = Y.quota(s, i, need(s), fees(s))
        return operate('contribute', i, Number(type === 'fund'), {
          at,
          x: y.supply[i],
          y: type === 'fund' ? q.purchase : q.goods,
        })
      }
    }
  }
  if (carnivalMode && type === 'startStore')
    return single(fresh(crypto.getRandomValues(new Uint32Array(1))[0]), i)
  if (carnivalMode && type === 'hostStore') return connect('', false, false, i)
  if (v.s?.carnival) {
    const s = v.s,
      f = s.carnival!,
      r = f.rush
    if (type === 'festival') return open('festival', val === undefined ? Number(!r && F.visiting(s)) : i)
    if (type === 'counter' && r?.tickets[i]) {
      v.counter = i
      return render()
    }
    if (type === 'mix' && r) {
      const k = Festival.slot(v, r),
        t = r.tickets[k]
      if (t && !Q.expired(r, Festival.clock(v)))
        return operate(type, k, i, { at: s.day, x: t.id, y: t.version })
      return render()
    }
    if (type === 'visitCart') return operate(type, F.visitor(s)?.id, i, { at: s.day })
    if (type === 'talent') return operate(type, i, f.trained, { at: s.day })
    if (type === 'redraw') return operate(type, f.trained, undefined, { at: s.day })
    if (type === 'extend') return operate(type, i, f.levels[i], { at: s.day })
    if (type === 'sponsor') {
      v.sponsor = i
      return render()
    }
    if (type === 'openFete') return operate(type, i, v.sponsor ?? 0, { at: s.day })
    if (['cashFete', 'relight'].includes(type))
      return operate(type, val === undefined ? undefined : i, undefined, { at: s.day })
  }
  if (v.s?.guild) {
    const s = v.s,
      g = s.guild!
    if (type === 'guild') {
      v.zone = g.move?.street ?? v.zone
      return open('guild', val === undefined ? Number(G.urgent(s)) : i)
    }
    if (type === 'districtPick' && G.streets[i]) {
      v.zone = i
      render()
      return
    }
    if (type === 'compete') return operate(type, v.zone, i, { at: s.day })
    if (type === 'guildAid') return operate(type, G.hazard(s)?.street, i, { at: s.day })
    if (type === 'guildVote' || type === 'future') return operate(type, i, undefined, { at: s.day })
  }
  if (v.s?.voyage) {
    const s = v.s,
      world = s.voyage!
    if (type === 'voyage') return open('voyage', val === undefined ? 0 : i)
    if (type === 'radio' && V.complete(world)) return play('radio')
    if (type === 'roadEvent') return open(world.pending ? 'roadEvent' : 'voyage')
    if (type === 'depart') {
      if (!V.available(s, i)) return notify('今天暂时不能前往这里。')
      v.where = i
      v.outing = { place: i, mask: 0 }
      v.modal = 'roam'
      el('toast').classList.remove('show')
      scene.keys.clear()
      return render()
    }
    if (type === 'respondRoad' && world.pending) return operate(type, world.pending.card, i, { at: s.day })
    if (type === 'lightRoad' || type === 'signal') return operate(type, i, undefined, { at: s.day })
  }
  if (expressMode) {
    if (v.s?.workshop) {
      if (type === 'workshop') return open('workshop', val === undefined ? 0 : i)
      if (type === 'recipe') {
        v.recipe = i
        el('panels').querySelector('.content')?.scrollTo(0, 0)
        return open('workshop')
      }
      if (['craft', 'retail', 'freight', 'route', 'acceptOrder', 'deliver', 'bench'].includes(type))
        return operate(type, i, undefined, { at: v.s.day })
    }
    if (type === 'prepare' && v.s) {
      const plan = orderPlan(v.s)
      if (plan) operate('prepare', v.s.step, plan.cost, { at: v.s.day })
      return
    }
    if (type === 'dailyMenu') {
      v.best = Number(store('best-' + X.today())) || 0
      return open('dailyMenu')
    }
    if (type === 'dailyNew' || type === 'dailyAgain') {
      const seed = type === 'dailyAgain' && v.s?.rail?.daily ? v.s.rail.daily : X.today()
      single(X.challenge(fresh(seed)))
      return open('express', -1)
    }
    if (type === 'dailyResume' && v.daily?.rail?.daily) {
      single(v.daily)
      if (v.s?.mode === 'open') open('express', -1)
      return
    }
    if (type === 'resultCopy' && v.s?.rail?.daily) {
      const s = v.s,
        r = s.rail!
      const text =
        '《末日小卖部》雪夜专列 · ' +
        X.dateLabel(r.daily!) +
        ' · ' +
        (v.code ? '合作' : '单人') +
        ' · ' +
        X.result(s) +
        ' · ' +
        X.score(s) +
        ' 分 · ' +
        (X.arrived(s) ? '接回' : '车上') +
        r.boarded +
        ' 户 · 店况 ' +
        s.hp +
        '/6 · ' +
        s.sales +
        ' 单'
      if (navigator.clipboard)
        navigator.clipboard.writeText(text).then(
          () => notify('战报已复制'),
          () => notify(text),
        )
      else notify(text)
      return
    }
    if (type === 'express' && v.s?.rail) return open('express', -1)
    if (type === 'station' && v.s?.rail) {
      v.tab = i
      render()
      return
    }
    if ((type === 'ride' || type === 'suggest') && v.s?.rail)
      return operate(type, i, undefined, { at: v.s.day })
  }
  if (type === 'importStory' && v.legacy && !v.saved) {
    single(v.legacy)
    notify('进度已复制，原来的存档仍然保留。')
    return
  }
  if (type === 'album' && lanesMode) return open('album', i === 1 ? 1 : 0)
  if (v.s?.lanes) {
    const s = v.s
    if (type === 'explore' && s.mode === 'open' && s.energy && !s.visited.includes(v.where)) {
      v.outing = { place: v.where, mask: 0 }
      v.modal = 'roam'
      el('toast').classList.remove('show')
      render()
      return
    }
    if (v.outing) {
      const r = v.outing
      if (type === 'abandon' || type === 'close') return open(V.distant(r.place) ? 'voyage' : 'visit')
      if (type === 'reach') return scene.field?.approach(i)
      if (type === 'collect' && !L.has(r.mask, i)) {
        if (L.size(r.mask) >= L.packSize(s, v.id)) return notify('背包满了，点已装入的物品可以放回。')
        el('toast').classList.remove('show')
        r.mask |= 1 << i
        play('collect')
        render()
      }
      if (type === 'drop') {
        r.mask &= ~(1 << i)
        render()
      }
      if (type === 'bring' && r.mask)
        return operate(V.distant(r.place) ? 'journey' : 'forage', r.place, r.mask, { at: s.day })
      return
    }
    if (type === 'design') {
      if (!L.canOwn(s, i)) return
      v.draft = { ...L.preferred(s, i), i }
      v.modal = 'design'
      el('toast').classList.remove('show')
      render()
      return
    }
    if (v.draft) {
      const d = v.draft
      if (type === 'cancelDesign' || type === 'close') return open('interior')
      if (type === 'flip') {
        d.flip = !d.flip
        render()
      }
      if (type === 'storePiece') return operate(type, d.i)
      if (type === 'arrange' && !L.placementIssue(s, d.i, d))
        return operate('furnish', d.i, Number(d.flip), { x: d.x, y: d.y })
      return
    }
  }
  if (type === 'close') {
    open(v.modal === 'visit' ? 'map' : '')
    return
  }
  if (type === 'main') {
    main()
    return
  }
  if (type === 'tab') {
    v.tab = i
    el('panels').querySelector('.content')?.scrollTo(0, 0)
    render()
    return
  }
  if (type === 'new') {
    if (carnivalMode) return open('opening')
    single(fresh(crypto.getRandomValues(new Uint32Array(1))[0]))
    return
  }
  if (type === 'continue' && v.saved) {
    single(v.saved)
    return
  }
  if (type === 'save' && v.s && !v.code && !v.s.rail?.daily) {
    v.manual = v.s
    write('manual', JSON.stringify(v.s))
    render()
    if (v.storage) notify('手动备份已保存')
    return
  }
  if (type === 'load' && v.manual && !v.code && !v.s?.rail?.daily) {
    single(v.manual)
    notify('已读取手动备份')
    return
  }
  if (type === 'create' || type === 'createDaily' || type === 'join') {
    const code = type === 'join' ? (el('joincode') as HTMLInputElement).value.trim() : ''
    if (type === 'join' && !/^\d{6}$/.test(code)) return notify('请输入六位数字邀请码')
    v.name = (el('nick') as HTMLInputElement).value.replace(/[^a-zA-Z0-9\u3400-\u9fff]/g, '').slice(0, 7)
    write('name', v.name)
    if (type === 'create' && carnivalMode) return open('hostOpening')
    connect(code, false, type === 'createDaily')
    return
  }
  if (type === 'copy') {
    if (navigator.clipboard)
      navigator.clipboard.writeText(v.code).then(
        () => notify('邀请码已复制'),
        () => notify('邀请码 ' + v.code),
      )
    else notify('邀请码 ' + v.code)
    return
  }
  if (type === 'remove') {
    send({ remove: i })
    return
  }
  if (type === 'move') {
    v.modal = ''
    v.placing = i
    render()
    return
  }
  if (type === 'place') {
    operate('place', v.placing, i)
    return
  }
  if (type === 'chapters' && v.s?.street?.book) {
    open('journal', 4)
    return
  }
  if (type === 'beacon') {
    open('build', 1)
    return
  }
  if (type === 'visit') {
    v.where = i
    open('visit')
    return
  }
  if (val !== undefined || type === 'endless') {
    operate(
      type,
      val === undefined ? undefined : type === 'trip' ? v.where : i,
      type === 'trip'
        ? i
        : type === 'deal'
          ? v.s?.step
          : ['reply', 'chapter'].includes(type)
            ? v.s?.day
            : undefined,
    )
    return
  }
  if (type === 'quick' && v.s) {
    const s = v.s,
      o = offer(s)
    if (s.step >= s.total) return
    scene.go(904, 559)
    if (atCounter(s)) return open('deal')
    if (s.shelf[o.item] < o.qty) {
      if (s.bag[o.item]) operate('stock', o.item)
      else open('deal')
    } else if (count(s, o.item) - o.qty < (need(s)[o.item] ?? 0)) open('deal')
    else operate('deal', 0, s.step)
    return
  }
  if (type === 'stock') {
    scene.go(673, 474)
    scene.decor.fridgeAt = scene.time.now
  }
  if (type === 'deal') scene.go(904, 559)
  if (type === 'build') scene.go(1110, 468)
  open(type, type === 'stock' && v.s?.street && v.s.step < v.s.total ? shelfTab(offer(v.s).item) : 0)
}
scene.positionPiece = (x, y) => {
  if (!v.draft) return
  v.draft.x = Math.min(1450, Math.max(150, x))
  v.draft.y = Math.min(790, Math.max(120, y))
  render()
}
document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement,
    b = t.closest<HTMLButtonElement>('button[data-a]')
  if (!b) {
    if (t.classList.contains('overlay') && el('panels').querySelector('[data-a="close"]')) act('close')
    return
  }
  enable()
  play()
  act(b.dataset.a!)
})
document.addEventListener('keydown', (e) => {
  if (e.isComposing || e.ctrlKey || e.metaKey) return
  if (v.draft || v.outing) {
    if (e.key === 'Escape') return act('close')
    if (v.outing) {
      if (e.code === 'Space' || e.code === 'KeyE') {
        e.preventDefault()
        if (!e.repeat) scene.field?.nearest()
      }
      return
    }
    const d = v.draft!
    const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'),
      dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
    if (dx || dy) {
      e.preventDefault()
      scene.positionPiece(d.x + dx * 8, d.y + dy * 5)
    }
    if (e.key === 'Enter' && !e.repeat) {
      e.preventDefault()
      act('arrange')
    }
    return
  }
  if (e.repeat) return
  if (e.key === 'Escape') {
    if (el('panels').querySelector('[data-a="close"]') || v.modal === 'map' || v.placing >= 0) act('close')
    else if (!v.modal && v.s?.mode === 'open') act('pause')
    return
  }
  const rush = v.s?.carnival?.rush
  if (v.modal === 'festival' && !v.tab && rush) {
    const n = ['Digit1', 'Digit2', 'Digit3', ...(rush.float >= 0 ? ['Digit4'] : [])].indexOf(e.code)
    if (n >= 0) {
      e.preventDefault()
      enable()
      return act('mix:' + n)
    }
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault()
      const step = e.code === 'ArrowRight' ? 1 : -1,
        len = rush.tickets.length
      let k = Festival.slot(v, rush)
      for (let i = 0; i < len; i++) {
        k = (k + step + len) % len
        if (rush.tickets[k]) return act('counter:' + k)
      }
    }
  }
  if (v.modal || v.placing >= 0 || v.s?.mode !== 'open') return
  if (e.code === 'KeyJ' && v.s.year) {
    enable()
    return act('yearbook')
  }
  if (e.code === 'KeyF' && v.s.carnival) {
    enable()
    return act('festival')
  }
  if (e.code === 'KeyH' && v.s?.guild) {
    enable()
    act('guild')
    return
  }
  if (e.code === 'KeyG' && v.s?.voyage) {
    enable()
    act(v.s.voyage.pending ? 'roadEvent' : V.secret(v.s.voyage) ? 'voyage:2' : 'voyage')
    return
  }
  if (e.code === 'KeyB' && v.s?.workshop) {
    enable()
    act('workshop')
    return
  }
  if (e.code === 'KeyT' && v.s?.rail) {
    enable()
    act('express')
    return
  }
  if (e.code === 'Space') {
    e.preventDefault()
    enable()
    act('quick')
    return
  }
  const i = ['KeyE', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].indexOf(e.code)
  if (i !== -1) {
    enable()
    play()
    act(['deal', 'stock', 'map', 'build', 'crew', 'journal', 'night'][i])
  }
})
if (carnivalMode)
  window.setInterval(() => {
    const r = v.s?.carnival?.rush
    if (!r?.deadline || v.modal !== 'festival' || v.tab) return
    const label = document.querySelector<HTMLElement>('[data-countdown]')
    if (!label) return
    const remaining = Math.max(0, Math.ceil((r.deadline - Festival.clock(v)) / 1000))
    if (!remaining && !document.querySelector('.fe-timeup')) return render()
    const value = remaining + ' 秒'
    if (label.textContent !== value) label.textContent = value
    label.classList.toggle('low', remaining <= 10)
  }, 150)
scene.onReady = () => {
  el('loading').remove()
  render()
}
startEngine(scene)
