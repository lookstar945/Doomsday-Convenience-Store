// Measure the actual silhouettes, do not modify the atlas pixels.
import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'
const browser = await chromium.launch()
const atlas = {}
try {
  const page = await browser.newPage()
  for (const name of [
    'staff',
    'friends',
    'neighbors',
    'locals',
    'orange',
    'objects',
    'items',
    'traders',
    'radio',
    'craft',
    'nightshift',
    'kitten',
    'stock',
    'furnish',
    'wares',
    'pins',
  ]) {
    const url = 'data:image/png;base64,' + readFileSync('public/' + name + '.png').toString('base64')
    const info = await page.evaluate(
      async ({ name, url }) => {
        const image = new Image()
        image.src = url
        await image.decode()
        const c = document.createElement('canvas'),
          w = (c.width = image.width),
          h = (c.height = image.height)
        const ctx = c.getContext('2d')
        ctx.drawImage(image, 0, 0)
        const px = ctx.getImageData(0, 0, w, h).data
        const columns =
            name === 'pins'
              ? 3
              : ['items', 'objects', 'orange', 'kitten', 'stock', 'furnish', 'wares'].includes(name)
                ? 4
                : 6,
          rows = name === 'items' ? 4 : 3
        const ys =
          name === 'objects'
            ? [0, 371, 730, h]
            : name === 'items'
              ? [0, 334, 618, 913, h]
              : Array.from({ length: rows + 1 }, (_, i) => Math.round((i * h) / rows))
        const rects = []
        for (let j = 0; j < rows; j++)
          for (let i = 0; i < columns; i++) {
            const xs =
              name === 'objects'
                ? [0, j === 1 ? 319 : 362, j === 1 ? 748 : 731, j === 1 ? 1051 : 1080, w]
                : name === 'items'
                  ? [0, 326, 624, 931, w]
                  : Array.from({ length: columns + 1 }, (_, k) => Math.round((k * w) / columns))
            let l = w,
              r = 0,
              t = h,
              b = 0,
              count = 0
            for (let y = ys[j]; y < ys[j + 1]; y++)
              for (let x = xs[i]; x < xs[i + 1]; x++) {
                if (px[4 * (y * w + x) + 3] < 157) continue
                count++
                l = Math.min(x, l)
                r = Math.max(r, x)
                t = Math.min(t, y)
                b = Math.max(b, y)
              }
            l = Math.max(xs[i], l - 2)
            t = Math.max(ys[j], t - 2)
            r = Math.min(xs[i + 1], r + 3)
            b = Math.min(ys[j + 1], b + 3)
            if (count < 5500) throw new Error(name + ' empty ' + j + '/' + i)
            rects.push([l, t, r - l, b - t])
          }
        return { w, h, rects }
      },
      { name, url },
    )
    console.log(name, JSON.stringify(info.rects))
    atlas[name] = info
  }
  writeFileSync('src/frames.json', JSON.stringify(atlas) + '\n')
} finally {
  await browser.close()
}
