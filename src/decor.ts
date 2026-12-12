import Phaser from 'phaser'
import { rank } from './art'
import { active } from './carnival'
import { scheduled } from './rush'
import { awards, tier } from './year'
import { sky, type State } from './rules'

import { affected, fittings, furniture } from './lanes'

const festivalDay = (s: State) => active(s) && scheduled(s.day)
// Fixed utility locations retain their original IDs. Furniture uses floor coordinates.
export const slots = fittings
type Piece = Phaser.GameObjects.Image
export class Decor {
  private detail: Phaser.GameObjects.Graphics
  charm = 0
  fridgeAt = -5000
  pieces: Piece[] = []
  lamps: Piece[] = []
  shade: Piece
  key = ''
  constructor(private scene: Phaser.Scene) {
    this.detail = scene.add.graphics().setDepth(228)
    const gradient = (key: string, rgb: string) => {
      const tex = scene.textures.createCanvas(key, 160, 160)!
      const g = tex.context,
        fill = g.createRadialGradient(80, 80, 1, 80, 80, 80)
      fill.addColorStop(0, `rgba(${rgb},1)`)
      fill.addColorStop(0.46, `rgba(${rgb},.55)`)
      fill.addColorStop(1, `rgba(${rgb},0)`)
      g.fillStyle = fill
      g.fillRect(0, 0, 160, 160)
      tex.refresh()
    }
    gradient('contact', '65,26,21')
    gradient('amber', '255,164,48')
    gradient('light', '255,233,164')
    gradient('aqua', '111,213,255')
    const dusk = scene.textures.createCanvas('dusk', 800, 450)!
    const ctx = dusk.context
    ctx.fillStyle = '#0c1130'
    ctx.fillRect(0, 0, 800, 450)
    ctx.globalCompositeOperation = 'destination-out'
    // Lit islands keep the door, lamp, till and faces readable after sunset.
    for (const [x, y, r] of [
      [798, 152, 285],
      [796, 470, 425],
      [282, 250, 176],
      [1300, 310, 168],
      [1154, 592, 197],
      [1530, 483, 142],
    ]) {
      const fill = ctx.createRadialGradient(x / 2, y / 2, 0, x / 2, y / 2, r / 2)
      fill.addColorStop(0, 'rgba(0,0,0,.92)')
      fill.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = fill
      ctx.fillRect(0, 0, 800, 450)
    }
    dusk.refresh()
    this.shade = scene.add.image(800, 450, 'dusk').setScale(2).setDepth(990).setVisible(false)
  }
  private light(x: number, y: number, w: number, h: number, type = 'amber', strength = 0.38) {
    const obj = this.scene.add
      .image(x, y, type)
      .setDisplaySize(w, h)
      .setDepth(991)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setData('strength', strength)
    this.lamps.push(obj)
  }
  private prop(index: number, x: number, y: number, h: number, key: string, depth = y) {
    const obj = this.scene.add
      .image(
        x,
        y,
        index >= 36 ? 'wares' : index >= 24 ? 'furnish' : index >= 12 ? 'stock' : 'objects',
        'f' + (index >= 36 ? index - 36 : index >= 24 ? index - 24 : index >= 12 ? index - 12 : index),
      )
      .setOrigin(0.5, 1)
    obj
      .setScale(h / obj.frame.height)
      .setDepth(depth)
      .setName(key)
    const shade = this.scene.add
      .image(x + 1, y - h * 0.09, 'contact')
      .setDepth(depth - 0.1)
      .setDisplaySize(obj.displayWidth * 1.35, Math.min(60, h * 0.45))
      .setAlpha(0.85)
    this.pieces.push(shade, obj)
    return obj
  }
  hit(x: number, y: number) {
    const top = this.pieces
      .filter((p) => p.name && p.getBounds().contains(x, y))
      .sort((a, b) => b.depth - a.depth)[0]
    return top?.name
  }
  private populate(s: State) {
    const level = rank(s)
    for (const a of [...this.lamps, ...this.pieces]) a.destroy()
    this.lamps = []
    this.pieces = []
    for (const [x, y, diameter] of [
      [801, 145, 190],
      [283, 250, 120],
      [1325, 310, 130],
      [1523, 469, 108],
      [1078, 588, 86],
    ])
      this.light(x, y, diameter, diameter)
    this.light(796, 446, 645, 338, 'light', 0.12)
    this.light(605, 624, 275, 102, 'amber', 0.12)
    if (s.year) {
      const key = awards[this.charm][1].slice(3)
      const token = this.scene.add
        .image(1120, 204, 'pins', 'f' + key)
        .setName('yearbook')
        .setDepth(230)
      token.setScale(61 / token.frame.height)
      this.pieces.push(token)
      this.light(1120, 204, 115, 115, 'amber', 0.29)
      s.year.supply.forEach((n, i) => {
        if (!tier(n)) return
        const x = 1182 + i * 56,
          y = 224 + i * 18
        const piece = this.scene.add
          .image(x, y, 'pins', 'f' + [2, 6, 5][i])
          .setName('yearbook:1')
          .setDepth(230)
        piece.setScale((30 + tier(n) * 7) / piece.frame.height)
        this.pieces.push(piece)
        this.light(x, y, 82, 82, 'amber', 0.14 * tier(n))
      })
    }
    if (festivalDay(s)) {
      for (const [x, y, h] of [
        [540, 187, 56],
        [620, 153, 46],
        [700, 124, 44],
        [900, 124, 44],
        [980, 153, 46],
        [1060, 187, 56],
      ]) {
        const lamp = this.scene.add.image(x, y, 'pins', 'f1').setName('festival').setDepth(240)
        lamp.setScale(h / lamp.frame.height)
        this.pieces.push(lamp)
        this.light(x, y, 90, 90, 'amber', 0.32)
      }
    }
    // The front display holds the exact shelf inventory, back wall the bulk reserves.
    const stand = s.lanes?.layout[8] ?? { x: 519, y: 588, flip: false }
    const tx = (x: number) => stand.x + (x - 519) * (stand.flip ? -1 : 1)
    const ty = (y: number) => stand.y + y - 588
    this.prop(5, stand.x, stand.y, 164, 'stock', ty(550)).setFlipX(stand.flip)
    s.lanes?.layout.forEach((p, i) => {
      if (!p || i === 8) return
      const { x, y, flip } = p
      const { h, w } = furniture[i]
      const piece = this.prop(24 + i, x, y, h, 'interior', i === 3 ? 81 : y - 15).setFlipX(flip)
      if (piece.displayWidth > w) piece.setScale(w / piece.frame.width)
      if (i === 1) this.light(x, y - 124, 240, 230, 'amber', 0.61)
      if (i === 6) this.light(x, y - 55, 142, 105, 'aqua', 0.39)
    })
    // A sample of each finished batch on the back shelf opens its recipe when tapped.
    s.workshop?.stock
      .map((n, i) => ({ n, i }))
      .filter((row) => row.n > 0)
      .slice(0, 2)
      .forEach(({ i }, j) => {
        const x = 584 + j * 61,
          y = 239 - j * 23
        this.prop(36 + i, x, y, i === 1 || i === 5 ? 43 : 36, 'recipe:' + i, 111 + j)
        if (i === 1 || i === 5) this.light(x, y - 23, 74, 74, 'amber', 0.47)
      })
    const heights = [37, 52, 33]
    s.shelf.slice(0, 3).forEach((n, i) => {
      for (let k = n - 1; k >= 0; k--) {
        const u = k % 3,
          v = Math.floor(k / 3)
        const x = 459 + i * 54 + u * 13 - v * 20,
          y = 459 + i * 21 - u * 7 + v * 10
        this.prop(i + 8, tx(x), ty(y), heights[i], 'stock', ty(551) + y / 100)
      }
    })
    // Rotate the extra display stock without overlapping the staple inventory.
    s.shelf
      .map((n, i) => ({ n, i }))
      .filter((a) => a.i >= 3 && a.n > 0)
      .slice(0, 3)
      .forEach(({ i }, slot) =>
        this.prop(12 + i - 3, tx(506 + slot * 49), ty(441 + slot * 19), 36, 'stock', ty(550.2)),
      )
    if (level < 3) {
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < Math.min(4, s.bag[i]); k++) {
          this.prop(
            8 + i,
            316 + i * 108 + k * 20,
            351 - i * 40 - k * 7,
            [26, 36, 24][i],
            'stock',
            105 + k * 0.01,
          )
        }
    }
    if (level >= 2) {
      this.prop(6, 349, 474, 157, 'stock', 426)
      this.light(346, 404, 118, 129, 'aqua', 0.22)
    }
    if (level >= 4) this.prop(7, 1365, 520, 122, 'stock', 482)
    if (level === 5)
      for (const [x, y] of [
        [144, 301],
        [292, 243],
        [519, 168],
        [926, 125],
        [1286, 215],
        [1454, 288],
      ])
        this.light(x, y, 128, 141, 'amber', 0.5)
    for (let i = 0; i < 5; i++) {
      const n = s.levels[i]
      if (!n) continue
      const [x, y] = slots[s.slots[i]]
      const height = [111, 99, 97, 108, 142][i] + (n - 1) * 15
      const o = this.prop(i, x, y, height, i === 4 ? 'beacon' : 'build', y - 17)
      if (i === 3 || i === 4) this.light(x, y - height * 0.72, 115 + 22 * n, 115 + 22 * n)
      if (i === 0) this.light(x, y - height * 0.59, 65, 32, 'aqua', 0.25)
      for (let j = 0; j < n; j++)
        this.pieces.push(
          this.scene.add
            .image(x + (j - (n - 1) / 2) * 18, y - 10, 'items', 'f10')
            .setDisplaySize(17, 17)
            .setDepth(o.depth + 1),
        )
    }
  }
  display(s: State | undefined, active: boolean) {
    const k =
      s &&
      [
        rank(s),
        festivalDay(s),
        this.charm,
        s.year?.supply.map(tier).join(),
        ...s.levels,
        ...s.slots,
        ...s.bag,
        ...s.shelf,
        s.workshop?.stock.join('/'),
        JSON.stringify(s.lanes?.layout),
      ].join(',')
    if (s && k && this.key !== k) {
      this.key = k
      this.populate(s)
    }
    for (const a of this.pieces) a.setVisible(active)
    for (const a of this.lamps) a.setVisible(active)
    this.detail.setVisible(active)
    this.shade.setVisible(active)
    if (s && active)
      this.shade.setAlpha(
        affected(s, 0)
          ? 0.84
          : 0.08 + 0.6 * (s.step / s.total) ** 1.6 + ([1, 3, 5].includes(sky(s)) ? 0.15 : 0),
      )
  }
  tick(t: number, s: State, fx: Phaser.GameObjects.Graphics) {
    const g = this.detail.clear()
    const dusk = s.step / s.total
    const outage = affected(s, 0)
    // A small electric fan on the worktop. Rotor turns within a stationary guard.
    const cx = 1209,
      cy = 282
    g.fillStyle(0x261b1d, 1).fillEllipse(cx, cy + 31, 34, 10)
    g.fillStyle(0x647661, 1)
      .fillEllipse(cx, cy + 29, 32, 8)
      .fillRect(cx - 3, cy + 8, 6, 21)
    g.fillStyle(0x2e3d35, 0.92).fillCircle(cx, cy, 23)
    for (let i = 0; i < 3; i++) {
      const angle = (outage ? 0 : t * 0.006) + (i * Math.PI * 2) / 3
      const point = (r: number, offset: number) => ({
        x: cx + r * Math.cos(angle + offset),
        y: cy + r * Math.sin(angle + offset),
      })
      g.fillStyle(0x8cb89e, 0.9).fillPoints(
        [point(2, 0), point(18, -0.4), point(19, 0.2), point(15, 0.62)],
        true,
      )
    }
    g.lineStyle(2, 0x26161a, 1).strokeCircle(cx, cy, 23)
    g.lineStyle(1, 0xffd894, 0.9).strokeCircle(cx, cy, 21).strokeCircle(cx, cy, 14)
    for (let i = 0; i < 12; i++)
      g.lineBetween(cx, cy, cx + 21 * Math.cos((i * Math.PI) / 6), cy + 21 * Math.sin((i * Math.PI) / 6))
    g.fillStyle(0xe9ac69, 1).fillCircle(cx, cy, 5)
    if (rank(s) >= 2) {
      // Hinge around the left edge, turning the glass toward the aisle on restocking.
      const phase = Math.max(0, Math.min(1, (t - this.fridgeAt) / 1550))
      const angle = Math.min(1, Math.sin(Math.PI * phase) * 1.45) * 1.85
      const x = 299 + 65 * Math.cos(angle) - 29 * Math.sin(angle)
      const y = 343 + 17 * Math.cos(angle) + 32 * Math.sin(angle)
      const pts = [
        { x: 299, y: 343 },
        { x, y },
        { x, y: y + 95 },
        { x: 299, y: 438 },
      ]
      g.setDepth(429)
      g.fillStyle(0xabedef, 0.11).fillPoints(pts, true)
      g.lineStyle(3, 0x594b34, 0.93).strokePoints(pts, true, true)
      g.lineStyle(1, 0xffe3a3, 0.94).strokePoints(pts, true, true)
      g.lineStyle(4, 0xf2b563, 1).lineBetween(x, y + 34, x, y + 58)
    } else g.setDepth(228)
    if ([1, 5].includes(sky(s))) {
      for (let i = 0; i < 24; i++) {
        const x = 979 + i * 13
        const y = 145 + (x - 979) * 0.375 + ((t * 0.06 + i * 31) % 79)
        g.lineStyle(2, 0xc0eaff, 0.34).lineBetween(x, y, x - 1, y + 6)
      }
    }
    this.lamps.forEach((a, i) => {
      const intensity = a.getData('strength') * (outage ? 0.09 : 0.5 + 0.7 * dusk)
      a.alpha = intensity * (1 + 0.11 * Math.sin(0.0034 * t + i * 2) + 0.07 * Math.cos(0.007 * t + i))
    })
    // Register lamps and clock hands are tied to game time.
    fx.fillStyle(outage ? 0x291d18 : 0x87ff9b, 0.85)
    fx.fillRect(1204, 497, 17, 5)
    const time = ((8 + 12 * dusk) * Math.PI) / 6
    const min = 12 * dusk * 2 * Math.PI
    fx.fillStyle(0xe7ad56, 1)
    fx.fillCircle(751, 82, 18)
    fx.fillStyle(0xffd893, 1)
    fx.fillCircle(751, 82, 15)
    fx.lineStyle(2, 0x522627, 1)
    fx.lineBetween(751, 82, 751 + Math.sin(time) * 10, 82 - Math.cos(time) * 10)
    fx.lineBetween(751, 82, 751 + Math.sin(min) * 14, 82 - Math.cos(min) * 14)
  }
}
