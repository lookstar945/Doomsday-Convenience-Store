import type { State } from './rules'
import { quarter } from './seasons'

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
// The paper map, the valley and the shop windows share the same season.
export function drift(g: Phaser.GameObjects.Graphics, t: number, page: string, s?: State) {
  if (reduced.matches || (!s?.voyage && page !== 'title')) return
  if (page === 'title') {
    const phase = t % 8100
    if (phase < 1250) {
      const u = phase / 1250
      for (let n = 0; n < 16; n++) {
        const f = Math.max(0, u - n * 0.011)
        g.fillStyle(n ? 0xffdaa1 : 0xfffff2, Math.sin(Math.PI * u) * (1 - n / 16)).fillRect(
          1420 - 368 * f,
          32 + 143 * f,
          6 - n * 0.28,
          4 - n * 0.18,
        )
      }
    }
  }
  const q = page === 'title' ? 0 : quarter(s!.day),
    summer = q === 1
  for (let i = 0; i < (summer ? 26 : 46); i++) {
    const p = (t * (0.000054 + (i % 4) * 0.000009) + i * 0.0737) % 1
    const sway = t * 0.001 + i * 2.47
    const y = summer ? 880 - p * 765 : p * 945 - 25
    const x = (i * 317 + p * 110 + Math.sin(sway) * 32) % 1600
    if (page === 'title' && (x < 850 || y < 120)) continue
    if (
      page === 'shop' &&
      x > 220 &&
      x < 1390 &&
      y > Math.abs(x - 800) * 0.31 - 24 &&
      y < 838 - Math.abs(x - 800) * 0.42
    )
      continue
    const a = 0.68 * Math.sin(p * Math.PI)
    if (summer) {
      const glow = (0.54 + 0.46 * Math.sin(sway * 2)) * a
      g.fillStyle(0xb5ff61, glow * 0.26).fillCircle(x, y, 9)
      g.fillStyle(0xfffb94, glow + 0.16).fillRect(x - 2, y - 2, 5, 5)
    } else if (q === 3) {
      g.fillStyle(0xeefaff, a).fillCircle(x, y, i % 2 ? 1.7 : 3)
    } else {
      const lean = Math.cos(sway) * 3
      g.fillStyle(q === 0 ? 0xff9ca8 : 0xff9935, a).fillEllipse(x, y, 4 + Math.abs(lean) * 2, 6)
      g.fillStyle(q === 0 ? 0xffedd7 : 0xffd961, a + 0.08).fillRect(x - lean, y - 2, 4, 3)
    }
  }
}
