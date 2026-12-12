// Original small pixel patterns. Every piece shares the same palette and grid.
const ink = '#211d2b',
  shadow = '#412635',
  skin = '#f5b77c',
  lit = '#ffe0a0',
  red = '#e85437'
const coats = [
  ['#224451', '#2b847d', '#62c3a7'],
  ['#77362d', '#be5140', '#fa9460'],
  ['#6a4131', '#c78a3a', '#f8c963'],
  ['#3a4068', '#6269a2', '#a3a3eb'],
  ['#415365', '#7593ab', '#bfdae2'],
  ['#693e47', '#965564', '#f89689'],
  ['#4b4734', '#7b8644', '#c0c56a'],
  ['#594439', '#9a664a', '#d6996c'],
]
export function paint(kind: string, id = 0, pose = 0, back = false) {
  const c = document.createElement('canvas')
  c.width = 40
  c.height = 44
  const g = c.getContext('2d')!
  const box = (x: number, y: number, w: number, h: number, col: string) => {
    g.fillStyle = col
    g.fillRect(x, y, w, h)
  }
  const out = (x: number, y: number, w: number, h: number, col: string) => {
    box(x - 1, y - 1, w + 2, h + 2, ink)
    box(x, y, w, h, col)
  }
  const p = coats[id % 8],
    step = pose === 1 ? 1 : pose === 2 ? -1 : 0
  if (kind === 'person') {
    // boots, cuffed trousers, stockings
    for (const side of [-1, 1]) {
      const x = side === -1 ? 13 - step * 2 : 21 + step * 2,
        y = 36 - (side * step === 1 ? 2 : 0)
      out(x, y - 7, 5, 10, '#34364c')
      box(x + 3, y - 6, 2, 6, '#535374')
      out(x, y + 1, 6, 3, '#533137')
      box(x + 2, y + 1, 4, 1, '#b56e47')
      box(x, y + 4, 6, 1, ink)
    }
    g.translate(0, step ? -1 : 0)
    // jacket, little canvas pack
    out(11, 20, 17, 12, p[0])
    out(10, 22, 19, 7, p[0])
    box(12, 20, 15, 10, p[1])
    box(12, 20, 15, 2, p[2])
    box(20, 22, 1, 10, p[0])
    box(21, 23, 1, 7, p[2])
    for (let i = 0; i < 3; i++) box(22, 24 + i * 3, 1, 1, lit)
    if (id > 3 || back) {
      const x = back ? 13 : 6
      out(x, 20, back ? 13 : 5, 11, '#824534')
      box(x, 21, back ? 12 : 5, 6, '#b96839')
      box(x, 21, back ? 12 : 5, 1, '#f2af50')
      out(x + 2, 25, 2, 3, '#e3b966')
    }
    for (const side of [1, -1]) {
      const x = (side === 1 ? 26 : 10) + step * side * 2
      const y = 22 + side * step
      out(x, y + 6, 4, 4, skin)
      out(x - 1, y, 6, 7, p[0])
      box(x, y, 4, 6, p[1])
      box(x, y, 4, 2, p[2])
      box(x, y + 6, 4, 1, id === 0 ? '#e6ac4b' : p[2])
    }
    // ears, hair and face
    const hair = [ink, '#643b2c', '#353146', '#843f31', '#695156', '#292334', '#7a4b39', '#432e34'][id % 8]
    if (id === 3 || id === 6) out(6, 8, 6, 10, hair)
    out(11, 5, 18, 14, hair)
    out(13, 3, 14, 4, hair)
    box(11, 6, 16, 2, id % 2 ? '#ac6344' : '#504053')
    box(14, 4, 6, 1, '#77534a')
    if (!back) {
      out(14, 10, 16, 9, '#bc6955')
      box(15, 10, 15, 8, skin)
      box(20, 11, 9, 6, lit)
      box(15, 10, 2, 3, hair)
      box(16, 9, 9, 2, hair)
      box(17, 10, 4, 2, hair)
      box(12, 13, 3, 4, skin)
      box(19, 13, 2, 3, ink)
      box(27, 13, 2, 3, ink)
      box(18, 16, 3, 1, '#e38962')
      if (id === 0 || id === 4) {
        box(16, 18, 13, 2, hair)
        box(18, 19, 9, 2, hair)
        box(22, 18, 4, 1, skin)
        box(16, 16, 1, 2, hair)
      }
      if (id === 5 || id === 7) {
        box(17, 12, 13, 1, ink)
        box(17, 16, 6, 1, ink)
        box(25, 16, 5, 1, ink)
        box(17, 13, 1, 3, ink)
        box(23, 13, 1, 3, ink)
        box(25, 13, 1, 3, ink)
      }
    } else {
      box(12, 16, 16, 3, ink)
      box(14, 17, 11, 2, hair)
    }
    if ([1, 2, 5, 7].includes(id)) {
      out(10, 6, 20, 3, p[0])
      out(12, 3, 16, 4, p[1])
      box(14, 2, 12, 3, p[1])
      box(15, 3, 8, 1, p[2])
      box(10, 7, 20, 2, p[2])
      if (!back) out(21, 8, 12, 1, p[0])
    }
  } else if (kind === 'cat') {
    const f = '#e58536',
      a = '#ffbd58',
      b = '#ad542c'
    out(7, 29, 6, 7, f)
    out(4, 25 + step, 4, 7, a)
    out(3, 22 + step, 4, 3, lit)
    for (const x of [12, 23]) {
      out(x + step, 36, 4, 5, f)
      box(x + step, 39, 4, 2, lit)
    }
    out(10, 29, 18, 9, f)
    box(11, 29, 16, 4, a)
    box(14, 29, 2, 5, b)
    box(18, 29, 2, 3, b)
    box(18, 36, 10, 2, lit)
    out(20, 20, 3, 5, a)
    out(30, 20, 3, 5, a)
    out(19, 24, 15, 9, a)
    box(21, 25, 13, 6, a)
    box(25, 24, 2, 3, b)
    box(29, 24, 1, 2, b)
    box(22, 28, 2, 2, ink)
    box(31, 28, 2, 2, ink)
    box(25, 30, 6, 3, lit)
    box(27, 30, 2, 1, shadow)
  } else {
    const wood = '#a85732',
      gold = '#ffb849',
      teal = '#59b3af'
    if (id === 0) {
      out(8, 17, 24, 21, '#287086')
      box(10, 17, 7, 21, teal)
      box(28, 17, 4, 21, '#174154')
      for (const y of [17, 31, 37]) out(7, y, 26, 2, '#4b5c72')
      box(10, 16, 21, 2, '#8fe7ff')
      out(27, 26, 7, 2, '#de9854')
      box(32, 29, 2, 3, lit)
    }
    if (id === 1) {
      for (let k = 0; k < 3; k++) {
        out(4, 20 + k * 6, 32, 6, k === 0 ? shadow : wood)
        box(5, 26 + k * 6, 30, 1, gold)
      }
      for (let k = 0; k < 4; k++) {
        const x = 8 + k * 7,
          y = 15 + (k % 2) * 4
        out(x, y, 2, 8, '#4d7936')
        out(x - 3, y - 2, 6, 4, '#65943b')
        box(x - 2, y - 2, 4, 1, '#c3da4e')
        out(x + 1, y + 1, 3, 3, red)
      }
    }
    if (id === 2) {
      for (const x of [6, 28]) out(x, 24, 5, 15, wood)
      out(4, 10, 30, 15, '#564152')
      box(5, 11, 28, 2, gold)
      for (const x of [10, 16, 27]) {
        out(x, 16, 2, 8, '#a8b7b8')
        out(x - 2, 15, 6, 3, teal)
      }
      out(2, 24, 35, 5, wood)
      box(3, 24, 33, 2, '#e69349')
      out(10, 30, 17, 7, '#754533')
      box(14, 32, 9, 1, gold)
    }
    if (id === 3) {
      for (const x of [10, 27]) out(x, 21, 3, 18, wood)
      out(4, 8, 32, 19, '#9d342a')
      box(5, 9, 30, 17, '#e9502d')
      box(6, 10, 28, 15, '#692438')
      for (const x of [10, 18, 26]) {
        box(x, 13, 4, 9, gold)
        box(x - 2, 16, 8, 3, lit)
      }
    }
    if (id === 4) {
      for (const x of [14, 23]) out(x, 16, 3, 21, '#57566a')
      out(10, 36, 21, 4, shadow)
      out(12, 10, 17, 9, gold)
      box(14, 10, 13, 6, '#fff9ba')
      out(9, 7, 23, 2, red)
      out(14, 4, 13, 2, wood)
      box(19, 1, 3, 4, ink)
      for (const y of [22, 27, 32]) out(13, y, 14, 1, '#aa6d43')
    }
    for (let i = 0; i < pose; i++) out(17 + i * 5, 36, 3, 3, gold)
  }
  return c
}
