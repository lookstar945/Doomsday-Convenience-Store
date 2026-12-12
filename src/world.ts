import Phaser from 'phaser'
import {
  expressMode,
  workshopMode,
  voyageMode,
  guildMode,
  carnivalMode,
  releaseMode,
  art,
  assignFrames,
  pictures,
  room,
  shopkeepers,
  customer,
  staff,
  outfits,
} from './art'
import { Decor } from './decor'
import * as V from './voyage'
import { drift } from './drift'
import { Field, type Expedition } from './field'
import { jobs, routes, furniture, placementIssue, type Placement } from './lanes'
export type Draft = Placement & { i: number }
import { isDone } from './episodes'
import { offer, sky, type State } from './rules'
export type XY = { x: number; y: number }
export type Peer = XY & { id: number; name: string; away?: number }
const door = { x: 780, y: 731 },
  desk = { x: 1023, y: 537 },
  shelves = { x: 649, y: 494 }
export const spawn = (id: number) => ({ x: [772, 650, 850, 610][id], y: [523, 576, 440, 492][id] })
export function floor(x: number, y: number) {
  const yy = Math.min(723, Math.max(383, y))
  const width = Math.min(344, (yy - 263) * 2.25, (756 - yy) * 2)
  // Stay in the walkable aisles beside the table and along the counter.
  const left = yy > 449 && yy < 610 ? 646 : yy <= 449 ? 540 : 621
  const right = yy < 455 ? 1070 : yy > 569 ? 975 : 1159
  return {
    x: Math.round(Phaser.Math.Clamp(x, Math.max(790 - width, left), Math.min(790 + width, right))),
    y: Math.round(yy),
  }
}
type Walker = {
  sprite: Phaser.GameObjects.Image
  base: Phaser.GameObjects.Image
  look: number
  goal: XY
  label?: Phaser.GameObjects.Text
  face: boolean
  carryUntil: number
  restUntil: number
}
export class Shop extends Phaser.Scene {
  bg!: Phaser.GameObjects.Image
  decor!: Decor
  fx!: Phaser.GameObjects.Graphics

  actors = new Map<number, Walker>()
  me = 0
  seedKey = ''

  state?: State

  ready = false
  page = 'title'
  catAt = 0
  catPose = 4
  catFollow = 0
  registerUntil = 0
  route: XY[] = []
  cursor?: XY
  lastMove = 0
  lastTap = 0
  lock = false
  keys = new Set<string>()
  moved = (_: XY) => {}
  tap = (_: string) => {}
  positionPiece = (_x: number, _y: number) => {}
  field?: Field
  draft?: Draft
  onReady = () => {}
  preload() {
    this.load.on('progress', (progress: number) => {
      const status = document.getElementById('loading')
      if (status) status.textContent = '正在点亮灯火街　' + Math.round(progress * 100) + '%'
    })
    // These large landscapes appear only as CSS panels. Load them on demand in the release.
    for (const k of pictures)
      if (!releaseMode || !['fete', 'annex', 'guild', 'shops', 'voyage', 'express', 'workshop'].includes(k))
        this.load.image(k, art(k))
  }
  create() {
    assignFrames(this)
    this.bg = this.add
      .image(
        800,
        450,
        carnivalMode
          ? 'carnival'
          : guildMode
            ? 'guild'
            : voyageMode
              ? 'voyage'
              : workshopMode
                ? 'workshop'
                : expressMode
                  ? 'express'
                  : 'title',
      )
      .setDisplaySize(1600, 900)
    this.decor = new Decor(this)
    this.fx = this.add.graphics().setDepth(1200)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.state) return
      const { x, y } = pointer
      if (this.draft) return this.positionPiece(Math.round(x), Math.round(y))
      if (this.lock) return
      if (this.field) return this.field.click(x, y)
      if (this.page !== 'shop') return
      const cat = this.actors.get(11)?.sprite,
        npc = this.actors.get(10)?.sprite
      const hit = (o?: Phaser.GameObjects.Image) => o && o.getBounds().contains(x, y)
      if (hit(npc)) return this.tap('deal')
      if (hit(cat) || hit(this.actors.get(13)?.sprite)) return this.tap('cat')
      for (const id of [21, 22, 23]) if (hit(this.actors.get(id)?.sprite)) return this.tap('crew')
      const use = this.decor.hit(x, y)
      if (use) return this.tap(use)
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
  actor(id: number, look: number, p: XY) {
    const key = look < 0 ? (look === -2 ? 'kitten' : 'orange') : outfits[Math.floor(look / 3)]
    const sprite = this.add.image(p.x, p.y, key, 'f' + (look < 0 ? 4 : (look % 3) * 6)).setOrigin(0.5, 1)
    const base = this.add
      .image(p.x, p.y - 5, 'contact')
      .setDisplaySize(look < 0 ? (id === 11 ? 100 : 75) : 136, look < 0 ? 30 : 43)
    const a: Walker = { sprite, base, goal: p, look, face: false, carryUntil: 0, restUntil: 0 }
    this.actors.set(id, a)
    return a
  }
  gesture(type: string, by: number, served: boolean) {
    const player = this.actors.get(by),
      now = this.time.now
    if (['stock', 'take', 'buy'].includes(type)) this.decor.fridgeAt = now
    if (
      (served ||
        ['buy', 'stock', 'take', 'trip', 'build', 'event', 'reply', 'chapter', 'district'].includes(
          type,
        )) &&
      player
    ) {
      player.carryUntil = now + 980
      if (served) {
        player.sprite.flipX = player.sprite.x > desk.x
        this.registerUntil = now + 920
        const npc = this.actors.get(10)
        if (npc) {
          npc.carryUntil = now + 1220
          npc.restUntil = now + 580
        }
      }
    }
    if (type === 'cat') {
      this.catFollow = now + 10400
      this.catAt = 0
    }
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
  sync(
    s: State | undefined,
    peers: Peer[],
    me: number,
    page: string,
    lock: boolean,
    outing?: Expedition,
    draft?: Draft,
  ) {
    if (!this.ready) return
    this.lock = lock
    if (lock) this.keys.clear()
    this.me = me
    const freshShop = s?.seed !== this.state?.seed
    this.state = s
    if (freshShop) {
      for (const id of this.actors.keys()) this.remove(id)
      this.seedKey = ''
      this.route = []
      this.catAt = this.time.now + 3400
      this.catPose = 4
      this.catFollow = 0
    }
    if (page !== 'shop' && this.page === 'shop') {
      for (const object of this.children.list.slice()) {
        if (object.name === 'payout') {
          this.tweens.killTweensOf(object)
          object.destroy()
        }
      }
    }
    this.page = page
    const visible = page === 'shop' && !!s
    this.draft = draft
    if (
      this.field &&
      (!outing || this.field.place !== outing.place || freshShop || this.field.player !== me)
    ) {
      this.field.destroy()
      this.field = undefined
    }
    if (outing && s) {
      this.field ??= new Field(this, s, outing.place, me)
      this.field.sync(outing.mask)
    }
    const backdrop = outing
      ? V.distant(outing.place)
        ? V.places[outing.place - 4].scene
        : routes[outing.place]
      : visible
        ? room(s!)
        : page === 'title' && carnivalMode
          ? 'carnival'
          : page === 'title' && guildMode
            ? 'guild'
            : page === 'title' && voyageMode
              ? 'voyage'
              : page === 'title' && workshopMode
                ? 'workshop'
                : page === 'title' && expressMode
                  ? 'express'
                  : page
    if (this.bg.texture.key !== backdrop) this.bg.setTexture(backdrop).setDisplaySize(1600, 900)
    if (s?.lanes && draft) {
      const layout = s.lanes.layout.slice()
      layout[draft.i] = draft
      this.decor.display({ ...s, lanes: { ...s.lanes, layout } }, visible)
    } else this.decor.display(s, visible)
    if (s) {
      s.hired.forEach((yes, i) => {
        if (yes && !this.actors.has(i + 21)) {
          const a = this.actor(21 + i, staff[i], { x: [546, 687, 1147][i], y: [472, 595, 480][i] })
          a.sprite.flipX = i === 2
        }
        if (!yes) this.remove(i + 21)
      })
      if (!this.actors.has(11)) this.actor(11, -1, { x: 721, y: 626 })
      if (isDone(s, 'kitten') && !this.actors.has(13)) this.actor(13, -2, { x: 846, y: 639 })
      if (!isDone(s, 'kitten')) this.remove(13)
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
          const a = this.actor(10, customer(offer(s).who), door)
          a.goal = s.lanes?.layout[8]
            ? floor(s.lanes.layout[8]!.x + 130, s.lanes.layout[8]!.y - 94)
            : shelves
          this.route = [desk]
        }
      }
      for (let id = 0; id < 4; id++) if (!peers.some((p) => p.id === id)) this.remove(id)
      for (const p of peers) {
        const a = this.actors.get(p.id) ?? this.actor(p.id, shopkeepers[p.id], p)
        if (p.id !== me) a.goal = p
        if (!a.label)
          a.label = this.add
            .text(0, 0, '', {
              font: 'bold 19px "Microsoft YaHei", sans-serif',
              color: p.id === me ? '#ffe89d' : '#b2ffed',
              backgroundColor: '#321b1ad9',
              padding: { x: 8, y: 3 },
            })
            .setOrigin(0.5, 1)
        const job = s.lanes?.jobs[p.id] ?? -1
        a.label.setText(peers.length > 1 ? p.name + (job >= 0 ? ' · ' + jobs[job][0] : '') : '')
      }
    }
    this.actors.forEach((a, id) => {
      const present =
        visible && !draft && !peers.some((p) => p.id === id && id !== me && p.away !== undefined)
      a.sprite.setVisible(present)
      a.base.setVisible(present)
      a.label?.setVisible(present && peers.length > 1)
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
      .setName('payout')
      .setDepth(1100)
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
        .setName('payout')
        .setDepth(1101)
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
  private still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  update(t: number, dt: number) {
    if (!this.ready) return
    const fx = this.fx.clear(),
      s = this.state
    if (releaseMode && this.page === 'title' && !this.still) {
      // Small sparks rise from the pot, then disperse as they cool.
      for (let k = 0; k < 18; k++) {
        const u = (t / (2300 + 65 * k) + k * 0.377) % 1
        const x = 1204 + Math.sin(13 * k) * 53 + Math.sin(6 * u + k) * u * 21
        const y = 772 - 164 * u + 37 * u * u
        fx.fillStyle(0xfff1ba, 0.68 * Math.sin(Math.PI * u)).fillRect(Math.round(x), Math.round(y), 3, 3)
      }
      for (const [x, y, phase] of [
        [720, 97, 0],
        [1190, 103, 1800],
        [1020, 48, 3400],
      ]) {
        const age = ((t + phase) % 5700) / 1000
        if (age > 1.4) continue
        for (let i = 0; i < 25; i++) {
          const a = (i * 2 * Math.PI) / 25,
            r = (1 - Math.exp(-age * 1.9)) * (45 + (i % 4) * 13)
          const dx = r * Math.cos(a),
            dy = r * Math.sin(a) + age * age * 28
          fx.fillStyle(i % 2 ? 0xffc05c : 0xffede0, 0.82 * (1 - age / 1.4)).fillRect(
            Math.round(x + dx),
            Math.round(y + dy),
            4,
            4,
          )
        }
      }
    }
    const inShop = this.page === 'shop' && s
    if (this.field && s) {
      this.field.tick(s, t, dt, this.keys, fx, (i) => this.tap('collect:' + i))
    }
    if (inShop) {
      this.decor.tick(t, s!, fx)
      if (this.draft) {
        const { x, y, i } = this.draft
        const bad = !!placementIssue(s!, i, this.draft)
        const color = bad ? 0xff594e : 0x81ffcf
        fx.lineStyle(2, 0xffdf90, 0.41)
        for (let xx = 421; xx <= 1225; xx += 47) {
          for (let yy = 375; yy <= 739; yy += 27) {
            const d = Math.abs(xx - 790)
            if (
              yy < 371 + 0.32 * d ||
              yy > 746 - 0.36 * d ||
              (xx > 1035 && yy > 524) ||
              (xx < 530 && yy < 480)
            )
              continue
            fx.fillStyle(0xffedb7, 0.55).fillCircle(xx, yy, 2.6)
          }
        }
        const w = furniture[i].w + 36
        fx.lineStyle(7, 0x321c21, 0.7).strokeEllipse(x, y - 6, w, 61)
        fx.lineStyle(4, color, 0.95).strokeEllipse(x, y - 6, w, 61)
        fx.fillStyle(color, 0.14).fillEllipse(x, y - 6, w, 61)
        return
      }
      if (t < this.registerUntil) {
        fx.fillStyle(0xffe781, 1).fillRect(1201, 494, 23, 9)
        const h = Math.round(21 * Math.sin(((this.registerUntil - t) * Math.PI) / 920))
        fx.fillStyle(0xffefbe, 1).fillRect(1186, 514 - h, 15, h)
        fx.lineStyle(1, 0x703e29, 0.9)
        for (let i = 3; i < h; i += 4) fx.lineBetween(1189, 514 - i, 1198, 514 - i)
      }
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
        if (t < this.catFollow && w) {
          cat.goal = floor(w.sprite.x + (w.sprite.x > 820 ? -75 : 75), w.sprite.y + 40)
          this.catAt = t + 580
          this.catPose = 5
        } else {
          this.catPose = [4, 5, 6, 7, 4, 5][Math.floor(Math.random() * 6)]
          this.catAt = t + (this.catPose === 6 ? 2500 : 5800)
          const basket = s!.lanes?.layout[4]
          if (basket && (this.catPose === 7 || this.catPose === 5)) {
            cat.goal = { x: basket.x, y: basket.y - 8 }
            this.catPose = 7
          } else if (this.catPose !== 6)
            cat.goal = floor(655 + Math.random() * 305, 566 + Math.random() * 85)
        }
      }
      const kitten = this.actors.get(13)
      if (kitten && Math.hypot(kitten.sprite.x - cat.sprite.x, kitten.sprite.y - cat.sprite.y) > 122)
        kitten.goal = floor(cat.sprite.x + (cat.sprite.x < 805 ? 77 : -77), cat.sprite.y + 16)
      for (const [id, a] of this.actors) {
        const im = a.sprite,
          dx = a.goal.x - im.x,
          dy = a.goal.y - im.y,
          len = Math.hypot(dx, dy)
        const isCat = id === 11 || id === 13,
          holding = t < a.carryUntil
        const moving = len > 1 && t >= a.restUntil
        const travel = moving
          ? Math.min(len, ((isCat ? 135 : id === 10 ? 390 : 428) * Math.min(dt, 50)) / 1000)
          : 0
        if (moving) {
          im.x += (dx / len) * travel
          im.y += (dy / len) * travel
          if (Math.abs(dx) > 1) im.flipX = dx < 0
          a.face = dy < -5
        } else if (t >= a.restUntil) {
          a.face = false
          if (id === 10 && this.route.length) {
            a.goal = this.route.shift()!
            a.restUntil = t + 360
            im.flipX = true
          } else if (id === 12) {
            this.remove(12)
            continue
          }
          if (id === 10) im.flipX = true
        }
        let frame = 0
        if (isCat) {
          frame = moving
            ? (Math.floor(t / 115) % 4) + (a.face ? 8 : 0)
            : id === 13
              ? [4, 5, 7, 4][Math.floor(t / 4100) % 4]
              : this.catPose
        } else {
          const stocking = id === 21 && Math.sin(t / 1800) > 0.55
          const gait = Math.floor(t / 114) % 4
          frame =
            (a.look % 3) * 6 +
            (holding || stocking ? 5 : moving ? (a.face ? 3 + (gait % 2) : [0, 1, 0, 2][gait]) : 0)
        }
        const name = 'f' + frame
        if (im.frame.name !== name) im.setFrame(name)
        const size = isCat
          ? id === 13
            ? 0.215
            : 0.31
          : (id < 4 ? 170 : id >= 21 ? 147 : 157) / im.frame.height
        // Anchor each stance at the boot soles. Shift the balancing point for a carried parcel.
        const reach = holding && !isCat ? (im.flipX ? 0.6 : 0.4) : 0.5
        const rise = moving ? Math.abs(Math.sin((t * Math.PI) / 228)) * 3 : Math.sin(t / 450 + id) * 1
        im.setScale(size)
          .setDepth(im.y)
          .setOrigin(reach, 1 + (rise - 2) / im.displayHeight)
        a.base
          .setPosition(im.x, im.y - 6)
          .setDepth(im.y - 1)
          .setAlpha(0.84)
        a.label?.setPosition(im.x, im.y - 174).setDepth(980)
        if (id === this.me) {
          if (!a.label?.visible) {
            fx.lineStyle(3, 0xffea91, 0.92)
            fx.beginPath()
            fx.moveTo(im.x - 10, im.y - 192 + Math.sin(t / 300) * 3)
            fx.lineTo(im.x + 10, im.y - 192 + Math.sin(t / 300) * 3)
            fx.lineTo(im.x, im.y - 181 + Math.sin(t / 300) * 3)
            fx.closePath()
            fx.fillStyle(0xffd070, 1)
            fx.fillPath()
            fx.lineStyle(2, 0x522617, 1)
            fx.strokePath()
          }
          fx.lineStyle(2, 0xffdf9e, 0.87)

          if (this.cursor && t - this.lastTap < 640)
            fx.strokeEllipse(this.cursor.x, this.cursor.y, 28 + (t - this.lastTap) / 14, 16)
        }
        if (id === 10) {
          const mark = document.querySelector<HTMLElement>('.mark.sale')
          if (mark) {
            const px = im.x / 16 + '%',
              py = (im.y - 165) / 9 + '%'
            if (mark.style.left !== px) mark.style.left = px
            if (mark.style.top !== py) mark.style.top = py
          }
        }
        if (isCat && s!.cat) {
          fx.fillStyle(0xef5338, 1)
          const y = im.y - im.displayHeight - 13 + Math.sin(t / 300) * 4
          fx.fillRect(im.x - 6, y, 5, 5)
          fx.fillRect(im.x + 1, y, 5, 5)
          fx.fillRect(im.x - 4, y + 4, 8, 4)
          fx.fillRect(im.x - 2, y + 8, 4, 3)
        }
      }
    }
    if (voyageMode) drift(fx, t, this.page, s)
    const winterTitle = !workshopMode && expressMode && this.page === 'title'
    if ((!expressMode && this.page === 'title') || (inShop && [1, 5].includes(sky(s!)))) {
      const heavy = inShop && sky(s!) === 5
      fx.lineStyle(2, 0xadd6ed, heavy ? 0.46 : 0.27)
      for (let i = 1; i < (heavy ? 370 : 142); i++) {
        const y = ((i * 93 + t * (0.47 + (i % 5) * 0.06)) % 940) - 20,
          x = (i * 617 - y * 0.21 + 1600) % 1600
        if (!inShop || y > 790 - Math.abs(x - 800) * 0.41 || y < Math.abs(x - 800) * 0.31 - 10)
          fx.lineBetween(x, y, x - 3, y + 13 + (i % 9))
      }
    }
    if (winterTitle || (inShop && sky(s!) >= 6)) {
      const snow = winterTitle || sky(s!) === 7
      for (let i = 0; i < 130; i++) {
        const y = snow
          ? (i * 93 + t * (0.034 + (i % 4) * 0.009)) % 910
          : (i * 247 + 9 * Math.sin(t / 460 + i)) % 900
        const x = snow
          ? (i * 571 + 23 * Math.cos(i + t / 1050) + 1600) % 1600
          : (i * 419 + t * (0.23 + (i % 3) * 0.07)) % 1600
        if (winterTitle || y > 790 - Math.abs(x - 800) * 0.41 || y < Math.abs(x - 800) * 0.31 - 10) {
          if (snow) fx.fillStyle(0xe0f6ff, 0.65).fillCircle(x, y, 1 + (i % 3))
          else fx.lineStyle(2, 0xeed5a0, 0.38).lineBetween(x, y, x + 11 + (i % 22), y + 1)
        }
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
    pixelArt: false,
    roundPixels: true,
    backgroundColor: '#121928',
    audio: { noAudio: true },
    banner: false,
    fps: { target: 60 },
    input: { keyboard: false },
  })
}
