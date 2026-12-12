import Phaser from 'phaser'
import { paint } from './pixels'
import { offer, sky, type State } from './rules'
export type XY = { x: number; y: number }
export type Peer = XY & { id: number; name: string }
export const slots = [
  [370, 502],
  [580, 434],
  [745, 360],
  [911, 394],
  [1080, 455],
  [524, 579],
  [700, 643],
  [909, 658],
]
const door = { x: 780, y: 736 },
  desk = { x: 1018, y: 566 },
  shelves = { x: 496, y: 480 }
export const spawn = (id: number) => ({ x: [772, 650, 850, 610][id], y: [523, 576, 440, 492][id] })
export function floor(x: number, y: number) {
  const yy = Math.min(740, Math.max(320, y))
  const edge = Math.min(450, (yy - 280) * 2.5, (780 - yy) * 2.15)
  return { x: Math.round(Phaser.Math.Clamp(x, 790 - edge, 790 + edge)), y: Math.round(yy) }
}
type Walker = {
  sprite: Phaser.GameObjects.Image
  base: Phaser.GameObjects.Ellipse
  look: string
  goal: XY
  label?: Phaser.GameObjects.Text
  face: boolean
}
export class Shop extends Phaser.Scene {
  bg!: Phaser.GameObjects.Image
  tint!: Phaser.GameObjects.Rectangle
  fx!: Phaser.GameObjects.Graphics
  props: Phaser.GameObjects.Image[] = []
  actors = new Map<number, Walker>()
  me = 0
  seedKey = ''
  dayKey = ''
  state?: State
  guests: Peer[] = []
  ready = false
  page = 'title'
  catAt = 0
  route: XY[] = []
  cursor?: XY
  lastMove = 0
  lastTap = 0
  lock = false
  keys = new Set<string>()
  moved = (_: XY) => {}
  tap = (_: string) => {}
  onReady = () => {}
  preload() {
    for (const k of ['title', 'shop', 'town'])
      this.load.image(k, (window as any).SHOP_ART?.[k] || './' + k + '.png')
  }
  create() {
    for (let id = 0; id < 8; id++)
      for (const back of [true, false])
        for (let j = 0; j < 3; j++)
          this.textures.addCanvas('p' + id + Number(back) + j, paint('person', id, j, back))
    for (let j = 0; j < 3; j++) this.textures.addCanvas('cat0' + j, paint('cat', 0, j))
    for (let id = 0; id < 5; id++)
      for (let n = 1; n <= 3; n++) this.textures.addCanvas('b' + id + n, paint('building', id, n))
    this.bg = this.add.image(800, 450, 'title').setDisplaySize(1600, 900)
    this.tint = this.add.rectangle(800, 450, 1600, 900, 0x171332, 0).setDepth(1000)
    this.fx = this.add.graphics().setDepth(1200)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.state || this.lock || this.page !== 'shop') return
      const { x, y } = pointer
      const cat = this.actors.get(11)?.sprite,
        npc = this.actors.get(10)?.sprite
      const hit = (o: Phaser.GameObjects.Image | undefined) =>
        o && Math.abs(o.x - x) < 52 && Math.abs(o.y - 50 - y) < 65
      if (hit(npc)) return this.tap('deal')
      if (hit(cat)) return this.tap('cat')
      if (y < 423 && x < 667) return this.tap('stock')
      if (y < 415 && x > 1080) return this.tap('build')
      if (x > 1060 && x < 1340 && y > 459 && y < 680) return this.tap('deal')
      if (y > 693 && Math.abs(x - 780) < 155) return this.tap('map')
      this.go(x, y)
      this.lastTap = this.time.now
    })
    window.addEventListener('keydown', (e) => {
      if (!this.lock && !e.ctrlKey && !e.metaKey) this.keys.add(e.code)
    })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
    window.addEventListener('blur', () => this.keys.clear())
    this.ready = true
    this.onReady()
  }
  go(x: number, y: number) {
    const a = this.actors.get(this.me)
    if (a) {
      this.cursor = a.goal = floor(x, y)
      this.moved(a.goal)
    }
  }
  actor(id: number, look: string, p: XY) {
    const sprite = this.add
      .image(p.x, p.y, look + '00')
      .setOrigin(0.5, 1)
      .setScale(id === 11 ? 2.25 : 3.1)
    const base = this.add.ellipse(p.x, p.y - 4, id === 11 ? 64 : 83, id === 11 ? 16 : 24, 0x31182b, 0.4)
    const a: Walker = { sprite, base, goal: p, look, face: false }
    this.actors.set(id, a)
    return a
  }
  remove(id: number) {
    const a = this.actors.get(id)
    if (a) {
      a.sprite.destroy()
      a.base.destroy()
      a.label?.destroy()
      this.actors.delete(id)
    }
  }
  sync(s: State | undefined, peers: Peer[], me: number, page: string, lock: boolean) {
    if (!this.ready) return
    this.lock = lock
    if (lock) this.keys.clear()
    this.me = me
    this.state = s
    if (page !== 'shop' && this.page === 'shop') {
      for (const object of this.children.list.slice()) {
        if (object.name === 'payout') {
          this.tweens.killTweensOf(object)
          object.destroy()
        }
      }
    }
    this.page = page
    this.bg.setTexture(page).setDisplaySize(1600, 900)
    const visible = page === 'shop' && !!s
    if (!s) {
      for (const id of this.actors.keys()) this.remove(id)
      this.seedKey = this.dayKey = ''
      this.route = []
    }
    if (this.dayKey !== (s ? JSON.stringify([s.levels, s.slots]) : '')) {
      this.dayKey = s ? JSON.stringify([s.levels, s.slots]) : ''
      this.props.forEach((o) => o.destroy())
      this.props = []
      s?.levels.forEach((n, i) => {
        if (n) {
          const [x, y] = slots[s.slots[i]]
          this.props.push(
            this.add
              .image(x, y, 'b' + i + n)
              .setOrigin(0.5, 1)
              .setScale(3.35)
              .setDepth(y - 4),
          )
        }
      })
    }
    this.props.forEach((o) => o.setVisible(visible))
    this.tint.setAlpha(
      visible ? Math.min(0.29, (s!.step / s!.total) ** 2 * 0.23 + Number(sky(s!) === 5) * 0.08) : 0,
    )
    if (s) {
      s.hired.forEach((yes, i) => {
        if (yes && !this.actors.has(i + 21)) {
          const a = this.actor(i + 21, 'p' + [5, 4, 3][i], {
            x: [585, 615, 1163][i],
            y: [422, 613, 486][i],
          })
          a.sprite.flipX = i === 2
        }
        if (!yes) this.remove(i + 21)
      })
      if (!this.actors.has(11)) this.actor(11, 'cat', { x: 554, y: 620 })
      const key = [s.seed, s.day, s.step].join('/')
      if (this.seedKey !== key) {
        this.seedKey = key
        const old = this.actors.get(10)
        if (old) {
          this.remove(12)
          this.actors.delete(10)
          this.actors.set(12, old)
          old.goal = door
        }
        this.route = []
        if (s.step < s.total) {
          const a = this.actor(10, 'p' + (1 + (offer(s).who % 7)), door)
          a.goal = shelves
          this.route = [desk]
        }
      }
      for (let id = 0; id < 4; id++) if (!peers.some((p) => p.id === id)) this.remove(id)
      for (const p of peers) {
        const a = this.actors.get(p.id) ?? this.actor(p.id, 'p' + p.id, p)
        if (p.id !== me) a.goal = p
        if (!a.label)
          a.label = this.add
            .text(0, 0, '', {
              font: 'bold 21px "Microsoft YaHei", sans-serif',
              color: p.id === me ? '#ffe89d' : '#b2ffed',
              backgroundColor: '#1b2032cc',
              padding: { x: 8, y: 3 },
            })
            .setOrigin(0.5, 1)
        a.label.setText(p.name)
      }
    }
    this.actors.forEach((a) => {
      a.sprite.setVisible(visible)
      a.base.setVisible(visible)
      a.label?.setVisible(visible)
    })
  }
  payment(n: number) {
    if (this.page !== 'shop' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const label = this.add
      .text(1188, 510, '+' + n + ' 币', {
        font: 'bold 37px "Microsoft YaHei", sans-serif',
        color: '#ffe589',
        stroke: '#492634',
        strokeThickness: 7,
      })
      .setName('payout').setDepth(1100)
    this.tweens.add({
      targets: label,
      y: 404,
      alpha: 0,
      delay: 180,
      duration: 1450,
      ease: 'Sine.Out',
      onComplete: () => label.destroy(),
    })
    for (let i = 0; i < 5; i++) {
      const coin = this.add
        .ellipse(1135 + i * 9, 535, 14, 17, 0xffcc46)
        .setStrokeStyle(3, 0xb05928)
        .setName('payout').setDepth(1101)
      this.tweens.add({
        targets: coin,
        y: 430 + 14 * i,
        x: 1090 + 22 * i,
        scaleX: 0.2,
        alpha: 0,
        delay: i * 65,
        duration: 900,
        ease: 'Quad.Out',
        onComplete: () => coin.destroy(),
      })
    }
  }
  update(t: number, dt: number) {
    if (!this.ready) return
    const fx = this.fx.clear(),
      s = this.state
    const inShop = this.page === 'shop' && s
    if (inShop) {
      const w = this.actors.get(this.me)
      if (w && !this.lock) {
        const k = (dir: string, c: string) =>
          Number(this.keys.has('Arrow' + dir) || this.keys.has('Key' + c))
        const dx = k('Right', 'D') - k('Left', 'A'),
          dy = k('Down', 'S') - k('Up', 'W')
        if (dx || dy) {
          this.cursor = undefined
          w.goal = floor(w.sprite.x + dx * 15, w.sprite.y + dy * 15)
          if (t - this.lastMove > 90) {
            this.lastMove = t
            this.moved(w.goal)
          }
        }
      }
      const cat = this.actors.get(11)!
      if (t > this.catAt) {
        this.catAt = t + 5400
        cat.goal = floor(450 + Math.random() * 460, 550 + Math.random() * 137)
      }
      for (const [id, a] of this.actors) {
        const im = a.sprite,
          dx = a.goal.x - im.x,
          dy = a.goal.y - im.y,
          len = Math.hypot(dx, dy)
        const travel = Math.min(len, ((id === 11 ? 130 : id === 10 ? 382 : 455) * Math.min(dt, 50)) / 1000)
        const moving = len > 1
        if (moving) {
          im.x += (dx / len) * travel
          im.y += (dy / len) * travel
          if (Math.abs(dx) > 1) im.flipX = dx < 0
          if (id !== 11) a.face = dy < -5
        } else {
          a.face = false
          if (id === 10 && this.route.length) a.goal = this.route.shift()!
          else if (id === 12) {
            this.remove(12)
            continue
          }
          if (id === 10) im.flipX = false
        }
        im.setTexture(a.look + Number(a.face) + (moving ? 1 + (Math.floor(t / 126) % 2) : 0)).setDepth(im.y)
        im.setOrigin(0.5, 0.957 + (!moving ? Math.sin(t / 365 + id) * 0.009 : 0))
        a.base.setPosition(im.x, im.y - 5).setDepth(im.y - 1)
        a.label?.setPosition(im.x, im.y - 128).setDepth(980)
        if (id === this.me) {
          fx.lineStyle(3, 0xffea91, 0.92)
          fx.strokeEllipse(im.x, im.y - 4, 87, 24)
          if (this.cursor && t - this.lastTap < 640)
            fx.strokeEllipse(this.cursor.x, this.cursor.y, 28 + (t - this.lastTap) / 14, 16)
        }
        if (id === 10) {
          const mark = document.querySelector<HTMLElement>('.mark.sale')
          if (mark) {
            const px = im.x / 16 + '%',
              py = (im.y - 132) / 9 + '%'
            if (mark.style.left !== px) mark.style.left = px
            if (mark.style.top !== py) mark.style.top = py
          }
        }
        if (id === 11 && s!.cat) {
          fx.fillStyle(0xef5338, 1)
          const y = im.y - 57 + Math.sin(t / 300) * 4
          fx.fillRect(im.x - 6, y, 5, 5)
          fx.fillRect(im.x + 1, y, 5, 5)
          fx.fillRect(im.x - 4, y + 4, 8, 4)
          fx.fillRect(im.x - 2, y + 8, 4, 3)
        }
      }
    }
    if (this.page === 'title' || (inShop && [1, 5].includes(sky(s!)))) {
      const heavy = inShop && sky(s!) === 5
      fx.lineStyle(2, 0xadd6ed, heavy ? 0.46 : 0.27)
      for (let i = 1; i < (heavy ? 370 : 142); i++) {
        const y = ((i * 93 + t * (0.47 + (i % 5) * 0.06)) % 940) - 20,
          x = (i * 617 - y * 0.21 + 1600) % 1600
        if (!inShop || y > 790 - Math.abs(x - 800) * 0.41 || y < Math.abs(x - 800) * 0.31 - 10)
          fx.lineBetween(x, y, x - 3, y + 13 + (i % 9))
      }
    }
    for (let i = 0; i < 42; i++) {
      const x = (i * 379 + Math.sin(i + t / 1300) * 18 + 1600) % 1600,
        y = 900 - ((i * 79 + t * 0.021) % 900)
      fx.fillStyle(0xffda78, 0.24 + Math.sin(t / 580 + i) * 0.21)
      fx.fillRect(x, y, 3, 3)
    }
  }
}
export function startEngine(shop: Shop) {
  return new Phaser.Game({
    type: Phaser.CANVAS,
    width: 1600,
    height: 900,
    parent: 'scene',
    scene: shop,
    pixelArt: true,
    backgroundColor: '#121928',
    audio: { noAudio: true },
    banner: false,
    fps: { target: 60 },
    input: { keyboard: false },
  })
}
