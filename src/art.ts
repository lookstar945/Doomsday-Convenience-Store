import atlas from './frames.json'
import { routes } from './lanes'
import type { State } from './rules'
export type Sheet = keyof typeof atlas
import * as V from './voyage'
export const releaseMode = import.meta.env.MODE === 'release'
export const carnivalMode = releaseMode || import.meta.env.MODE === 'carnival'
export const guildMode = carnivalMode || import.meta.env.MODE === 'guild'
export const voyageMode = guildMode || import.meta.env.MODE === 'voyage'
export const workshopMode = voyageMode || import.meta.env.MODE === 'workshop'
export const expressMode = workshopMode || import.meta.env.MODE === 'express'
const expanded = expressMode || import.meta.env.MODE === 'lanes'
const atlases = (Object.keys(atlas) as Sheet[]).filter((k) =>
  k === 'pins' ? guildMode : k === 'wares' ? workshopMode : expanded || k !== 'furnish',
)
export const pictures = [
  'title',
  ...(carnivalMode ? ['carnival', 'fete', 'annex'] : []),
  ...(guildMode ? ['guild', 'shops'] : []),
  ...(voyageMode ? ['voyage', ...V.places.map((p) => p.scene)] : []),
  ...(workshopMode ? ['workshop'] : []),
  ...(expressMode ? ['express'] : []),
  'town',
  'early',
  'shop',
  'market',
  ...atlases,
  ...(expanded ? routes : []),
]
// The offline edition embeds each sheet once. Keep large data URLs out of DOM fragments.
const sources = new Map<string, string>()
export function art(name: string) {
  if (!sources.has(name)) {
    const data = (window as any).SHOP_ART?.[name]
    let url = new URL('./' + name + '.png', document.baseURI).href
    if (data) {
      const raw = atob(data.split(',')[1]),
        bytes = new Uint8Array(raw.length)
      for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
      url = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }))
      delete (window as any).SHOP_ART[name]
    }
    sources.set(name, url)
  }
  return sources.get(name)!
}
export function installArt() {
  for (const k of atlases) document.documentElement.style.setProperty('--atlas-' + k, `url("${art(k)}")`)
}
export const rankNames = ['街角旧铺', '温馨杂货铺', '社区便利店', '灯火超市', '繁华灯火街']
export const thresholds = [0, 1, 4, 8, 13]
export const points = (s: State) => s.levels.reduce((a, b) => a + b, s.district)
export const rank = (s: State) => thresholds.filter((n) => points(s) >= n).length
export const room = (s: State) => (rank(s) === 5 ? 'market' : rank(s) >= 3 ? 'shop' : 'early')
export const outfits: Sheet[] = [
  'staff',
  'neighbors',
  'locals',
  'friends',
  'traders',
  'radio',
  'craft',
  'nightshift',
]
export const staff = [1, 2, 11]
export const shopkeepers = [0, 1, 2, 11]
export const customer = (who: number) => who + (who >= 8 ? 4 : 3)
export function assignFrames(scene: Phaser.Scene) {
  for (const name of atlases) {
    const sheet = atlas[name]
    const texture = scene.textures.get(name)
    sheet.rects.forEach(([x, y, w, h], i) => texture.add('f' + i, 0, x, y, w, h))
  }
}
const symbols = [
  'shop',
  'box',
  'map',
  'hammer',
  'users',
  'book',
  'moon',
  'mail',
  'coin',
  'heart',
  'star',
  'sun',
  'rain',
  'lamp',
  'cog',
  'cat',
]
function stamp(name: Sheet, i: number, cls: string, head = false) {
  const sheet = atlas[name]
  const [x, y, w, h] = sheet.rects[i]
  const height = head ? Math.ceil(h * 0.51) : h
  const size = Math.max(w, height)
  const style = `background-image:var(--atlas-${name});background-size:${(100 * sheet.w) / w}% ${(100 * sheet.h) / height}%;background-position:${(100 * x) / (sheet.w - w)}% ${(100 * y) / (sheet.h - height)}%;width:${(100 * w) / size}%;height:${(100 * height) / size}%`
  return `<i class="${cls} tile" aria-hidden="true"><i style="${style}"></i></i>`
}
export function portrait(look: number, head = true) {
  return look < 0
    ? stamp(look === -2 ? 'kitten' : 'orange', 4, 'portrait')
    : stamp(outfits[Math.floor(look / 3)], (look % 3) * 6, 'portrait', head)
}
export function symbol(k: string) {
  const i = symbols.indexOf(k)
  if (i >= 0) return stamp('items', i, 'ico')
  const item = ['food', 'water', 'gear', 'bag'].indexOf(k)
  if (item >= 0) return stamp('objects', item + 8, 'ico')
  if (k.startsWith('pin')) return stamp('pins', Number(k.slice(3)), 'ico')
  if (k.startsWith('ware')) return stamp('wares', Number(k.slice(4)), 'ico')
  if (k.startsWith('furn')) return stamp('furnish', Number(k.slice(4)), 'ico facility')
  if (k.startsWith('stock')) return stamp('stock', Number(k.slice(5)), 'ico')
  if (k.startsWith('prop')) return stamp('objects', Number(k.slice(4)), 'ico facility')
  return ''
}
