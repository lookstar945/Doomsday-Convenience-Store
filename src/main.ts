import './style.css'
import './storefront.css'
import { atCounter, startStreet } from './street'
import { art, installArt, rank, rankNames } from './art'
import { Shop, startEngine, spawn } from './world'
import { fresh, apply, offer, need, count, shelfTab, type State, type Action } from './rules'
import { type View, modal, marks, hud, title, mapView, btn } from './ui'
import { enable, play, mute } from './sound'

installArt()
const el = (id: string) => document.getElementById(id)!
const scene = new Shop()
el('game').style.setProperty('--street', 'url("' + art('title') + '")')
// Chromium may let unrelated file URLs share one storage area. The original
// offline build must never receive a save with the longer story inventory.
const storyFile = import.meta.env.MODE === 'stories' && location.protocol === 'file:'
const prefix = storyFile ? 'dhs3:' : 'dhs1:'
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
const saved = read('auto'),
  manual = read('manual')
const v: View = {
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
  const t = el('toast')
  t.textContent = msg
  t.classList.add('show')
  clearTimeout(timer)
  timer = window.setTimeout(() => t.classList.remove('show'), 2800)
}
function auto() {
  if (v.code || !v.s) return
  v.saved = v.s
  write('auto', JSON.stringify(v.s))
}
function sync() {
  const map = ['map', 'visit'].includes(v.modal)
  scene.sync(
    v.s,
    v.peers,
    v.id,
    !v.s ? 'title' : map ? 'town' : 'shop',
    !!v.modal || v.placing >= 0 || v.s?.mode !== 'open',
  )
}
function render() {
  const s = v.s,
    map = ['map', 'visit'].includes(v.modal)
  const prev = el('panels').querySelector('.content')
  const scroll = prev && prev.getAttribute('data-p') === v.modal ? prev.scrollTop : 0
  el('game').className =
    (s ? 'inside' : 'outside') + (map ? ' map' : '') + (v.placing >= 0 ? ' placing' : '')
  el('hud').innerHTML = !s
    ? title(v)
    : map
      ? mapView(v)
      : v.placing >= 0
        ? `<div class="maphead panel">选择位置 · 点击已有设施可交换${btn('close', '取消', 'close')}</div>`
        : hud(v)
  el('marks').innerHTML = s && !map && s.mode === 'open' ? marks(v) : ''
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
  v.modal = p
  v.tab = tab
  v.placing = -1
  render()
}
const operate = (type: string, i?: number, j?: number) => {
  if (!v.s) return
  const action: Action = { type, i, j }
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
  auto()
  if (type === 'night' || type === 'perk' || type === 'endless' || before?.day !== next.day) {
    v.placing = -1
    v.modal = next.mode === 'open' ? 'report' : ''
  } else if (
    (type === 'deal' && (mine || v.modal === 'deal')) ||
    (mine && ['cat', 'trip', 'event', 'reply', 'chapter', 'place'].includes(type)) ||
    (!mine &&
      ((v.modal === 'event' && next.eventDone) || (v.modal === 'visit' && next.visited.includes(v.where))))
  ) {
    v.modal = ''
    v.placing = -1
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
  if (before && rank(next) > rank(before)) notify('店铺焕新 · ' + rankNames[rank(next) - 1])
  else if (next.mode === 'open' && v.modal !== 'report') notify(next.log[0])
}
function single(s: State) {
  v.s = import.meta.env.MODE === 'stories' ? startStreet(s) : s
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
  open('')
}
function connect(code: string, again = false) {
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
      code ? { join: code, token: store('token-' + code), name: v.name } : { create: true, name: v.name },
    )
  socket.onmessage = (e) => {
    if (ws !== socket) return
    const m = JSON.parse(e.data)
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
        v.s = m.state
        open('')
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
    single(fresh(crypto.getRandomValues(new Uint32Array(1))[0]))
    return
  }
  if (type === 'continue' && v.saved) {
    single(v.saved)
    return
  }
  if (type === 'save' && v.s) {
    v.manual = v.s
    write('manual', JSON.stringify(v.s))
    render()
    if (v.storage) notify('手动备份已保存')
    return
  }
  if (type === 'load' && v.manual) {
    single(v.manual)
    notify('已读取手动备份')
    return
  }
  if (type === 'create' || type === 'join') {
    const code = type === 'join' ? (el('joincode') as HTMLInputElement).value.trim() : ''
    if (type === 'join' && !/^\d{6}$/.test(code)) return notify('请输入六位数字邀请码')
    v.name = (el('nick') as HTMLInputElement).value.replace(/[^a-zA-Z0-9\u3400-\u9fff]/g, '').slice(0, 7)
    write('name', v.name)
    connect(code)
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
  if (e.isComposing || e.repeat || e.ctrlKey || e.metaKey) return
  if (e.key === 'Escape') {
    if (el('panels').querySelector('[data-a="close"]') || v.modal === 'map' || v.placing >= 0) act('close')
    else if (!v.modal && v.s?.mode === 'open') act('pause')
    return
  }
  if (v.modal || v.placing >= 0 || v.s?.mode !== 'open') return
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
scene.onReady = () => {
  el('loading').remove()
  render()
}
startEngine(scene)
