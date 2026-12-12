import Phaser from 'phaser'
import { outfits, shopkeepers } from './art'
import { sky, trip, type State } from './rules'
import { has, spots, extraItem } from './lanes'
import * as V from './voyage'
type Point = { x: number; y: number }
export type Expedition = { place: number; mask: number }
const clamp = (x: number, y: number) => ({
  x: Phaser.Math.Clamp(x, 221, 1379),
  y: Phaser.Math.Clamp(y, 348, 720),
})
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

// Field movement is local. The room consumes a single, validated pack on return.
export class Field {
  private avatar: Phaser.GameObjects.Image
  private base: Phaser.GameObjects.Image
  private objects: Phaser.GameObjects.Image[] = []
  private shadows: Phaser.GameObjects.Image[] = []
  private points: Point[]
  private look: number
  private goal: Point = { x: 800, y: 666 }
  private target = -1
  private carry = 0
  mask = 0
  constructor(
    private scene: Phaser.Scene,
    s: State,
    readonly place: number,
    readonly player: number,
  ) {
    this.look = shopkeepers[player]
    this.points = spots(s, place)
    this.base = scene.add.image(800, 659, 'contact').setDisplaySize(141, 43)
    this.avatar = scene.add
      .image(800, 666, outfits[Math.floor(this.look / 3)], 'f' + (this.look % 3) * 6)
      .setOrigin(0.5, 1)
    const t = trip(s, V.distant(place) ? 0 : place)
    const remote = V.distant(place) ? V.preview(s, place, sky(s)) : undefined
    const loot: [string, number, number][] = remote
      ? [
          ['furnish', 9 + remote.item, 106],
          remote.other < 3 ? ['objects', 8 + remote.other, 78] : ['stock', remote.other - 3, 84],
          ['items', 8, 79],
          V.found(s, place - 4) ? ['items', 7, 81] : ['furnish', 8, 88],
          ['objects', 11, 106],
        ]
      : [
          place === 0 ? ['objects', 8 + t.item, 85] : ['furnish', 8 + place, 111],
          ['objects', 8 + extraItem(s, place, t.item), 78],
          ['items', 8, 79],
          ['furnish', 8, 88],
          ['objects', 11, 106],
        ]
    this.points.forEach(({ x, y }, i) => {
      const [sheet, index, max] = loot[i]
      const o = scene.add.image(x, y, sheet, 'f' + index).setOrigin(0.5, 1)
      o.setScale(Math.min(max / o.frame.height, 155 / o.frame.width)).setDepth(y - 1)
      this.objects.push(o)
      this.shadows.push(
        scene.add
          .image(x, y - 8, 'contact')
          .setDisplaySize(o.displayWidth * 1.55, 48)
          .setDepth(y - 2),
      )
    })
  }
  sync(mask: number) {
    if ((mask & ~this.mask) !== 0) this.carry = this.scene.time.now + 530
    this.mask = mask
    this.objects.forEach((o, i) => {
      o.visible = this.shadows[i].visible = !has(mask, i)
    })
  }
  destroy() {
    for (const item of [this.avatar, this.base, ...this.objects, ...this.shadows]) item.destroy()
  }
  approach(i: number) {
    if (!this.points[i] || has(this.mask, i)) return
    this.target = i
    const p = this.points[i]
    this.goal = clamp(p.x + (this.avatar.x > p.x ? 47 : -47), p.y + 14)
  }
  nearest() {
    const id = this.points
      .map((p, i) => ({ i, d: distance(p, this.avatar) }))
      .filter((p) => !has(this.mask, p.i))
      .sort((a, b) => a.d - b.d)[0]?.i
    if (id !== undefined) this.approach(id)
  }
  click(x: number, y: number) {
    const i = this.points.findIndex(
      (p, k) => !has(this.mask, k) && Math.abs(p.x - x) < 85 && p.y - y < 134 && p.y - y > -25,
    )
    if (i >= 0) this.approach(i)
    else {
      this.target = -1
      this.goal = clamp(x, y)
    }
  }
  tick(
    s: State,
    t: number,
    dt: number,
    keys: Set<string>,
    fx: Phaser.GameObjects.Graphics,
    onPick: (i: number) => void,
  ) {
    const im = this.avatar
    const axis = (dir: string, key: string) => Number(keys.has('Arrow' + dir) || keys.has('Key' + key))
    const dx = axis('Right', 'D') - axis('Left', 'A'),
      dy = axis('Down', 'S') - axis('Up', 'W')
    if (dx || dy) {
      this.target = -1
      this.goal = clamp(im.x + dx * 26, im.y + dy * 26)
    }
    const left = distance(im, this.goal),
      moving = left > 1
    const back = this.goal.y < im.y - 8
    if (moving) {
      const f = Math.min(1, (Math.min(dt, 55) * 0.55) / left)
      if (Math.abs(this.goal.x - im.x) > 1) im.flipX = this.goal.x < im.x
      im.setPosition(im.x + f * (this.goal.x - im.x), im.y + f * (this.goal.y - im.y))
      if (left > 32) {
        for (let i = 33; i < left - 20; i += 29) {
          fx.fillStyle(0xffeeb0, 0.75).fillCircle(
            im.x + ((this.goal.x - im.x) * i) / left,
            im.y + ((this.goal.y - im.y) * i) / left,
            3,
          )
        }
      }
    }
    const step = Math.floor(t / 106) % 4
    const pose = t < this.carry ? 5 : moving ? (back ? 3 + (step % 2) : [0, 1, 0, 2][step]) : 0
    im.setFrame('f' + ((this.look % 3) * 6 + pose)).setScale(164 / im.frame.height)
    im.setOrigin(
      pose === 5 ? (im.flipX ? 0.6 : 0.4) : 0.5,
      1 + Math.sin(t / (moving ? 68 : 420)) * (moving ? 0.014 : 0.005),
    )
    im.setDepth(im.y)
    this.base.setPosition(im.x, im.y - 4).setDepth(im.y - 1)
    const mark = im.y - 182 + 4 * Math.sin(t / 260)
    fx.fillStyle(0xffc757, 1).fillTriangle(im.x - 11, mark - 11, im.x + 11, mark - 11, im.x, mark + 1)
    fx.lineStyle(2, 0x5a311a, 1).strokeTriangle(im.x - 11, mark - 11, im.x + 11, mark - 11, im.x, mark + 1)
    this.points.forEach(({ x, y }, i) => {
      if (has(this.mask, i)) return
      const c = i === 4 ? 0xff8d55 : i === 3 ? 0x82f8e0 : 0xffe196
      const d = 6 * Math.sin(t / 310 + i)
      fx.lineStyle(this.target === i ? 5 : 3, c, this.target === i ? 0.95 : 0.72).strokeEllipse(
        x,
        y - 3,
        153 + d,
        47 + d / 2,
      )
      for (let k = 0; k < 5; k++) {
        const phase = (t * 0.00052 + k * 0.24 + i * 0.33) % 1
        const xx = x + Math.sin(k * 4.4 + i) * 62,
          yy = y - 9 - phase * 114
        const r = ((k % 2) + 1) * 2
        fx.fillStyle(c, Math.sin(phase * Math.PI) * 0.92)
          .fillRect(xx - r, yy - 1, r * 2, 3)
          .fillRect(xx - 1, yy - r, 3, r * 2)
      }
    })
    const weather = sky(s)
    if ([1, 5, 6, 7].includes(weather)) {
      for (let k = 0; k < (weather === 5 ? 228 : 100); k++) {
        const rain = weather === 1 || weather === 5
        const y = (k * 187 + t * (rain ? 0.48 : 0.052)) % 930,
          x = (k * 677 + (weather === 6 ? t * 0.24 : 30 * Math.sin(t / 870 + k)) - y * 0.18 + 1600) % 1600
        if (weather === 7) fx.fillStyle(0xe0f6ff, 0.74).fillCircle(x, y, 2 + (k % 3))
        else
          fx.lineStyle(2, rain ? 0xc5e7ff : 0xffcc81, 0.48).lineBetween(
            x,
            y,
            x + (rain ? -3 : 25),
            y + (rain ? 17 : 1),
          )
      }
    }
    if (this.target >= 0 && distance(im, this.goal) < 2) {
      const id = this.target
      this.target = -1
      if (!has(this.mask, id)) onPick(id)
    }
  }
}
