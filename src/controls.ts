import { symbol } from './art'
const pict: Record<string, string> = {
  train:
    '<path fill="#1b121a" d="M6 1h12v2h3v15h-3v2l3 3h-5l-2-3h-4l-2 3H3l3-3v-2H3V3h3z"/><path fill="#ffd081" d="M7 2h10v2h3v13H4V4h3zM7 18h3l-3 4H4zm7 0h3l3 4h-3z"/><path fill="#37736c" d="M5 5h14v10H5z"/><path fill="#162b42" d="M6 6h5v5H6zm7 0h5v5h-5z"/><path fill="#fff2cb" d="M6 12h3v2H6zm9 0h3v2h-3zM10 3h4v1h-4z"/><path fill="#c65a3c" d="M5 15h14v2H5z"/>',
  coin: '<path fill="#ee962a" d="M8 2h8v2h4v4h2v9h-3v3h-3v2H8v-2H5v-3H2V8h2V4h4z"/><path fill="#ffda60" d="M8 4h8v2h2v9h-2v3H7v-2H5V7h3z"/><path fill="#a6522b" d="M10 8h5v6h-5z"/>',
  food: '<path fill="#d44436" d="M5 4h14v16H5z"/><path fill="#ffdf9c" d="M5 10h14v5H5z"/><path fill="#c2d0c3" d="M4 2h16v4H4zm0 16h16v4H4z"/><path fill="#9c4033" d="M10 11h4v3h-4z"/>',
  water:
    '<path fill="#75d7fc" d="M9 4h6v3l4 4v10H5V11l4-4z"/><path fill="#2781d5" d="M8 1h8v4H8zM5 13h14v5H5z"/><path fill="white" d="M8 10h2v5H8z"/>',
  gear: '<path fill="#a7bcc9" fill-rule="evenodd" d="M9 2h6v3l2 1 3-1 2 5-3 2 1 2 2 2-3 4-3-1-2 1v3H9v-3l-2-1-3 1-3-5 3-2v-2l-3-2 3-5 3 2 2-1zM9 10v5h6v-5z"/>',
  heart:
    '<path fill="#f36a58" d="M2 6h2V4h6v2h4V4h6v2h2v8h-3v3h-3v2h-3v3h-2v-3H8v-2H5v-3H2z"/><path fill="#ffd7ab" d="M5 7h4v3H5z"/>',
  star: '<path fill="#ffcf56" d="M10 2h4v4h2v2h6v4h-3v3h-2v6h-3v-2h-4v2H6v-7H4v-2H2V8h6V6h2z"/>',
  bolt: '<path fill="#ffd95c" d="M12 1h7l-5 8h6L8 23l2-9H4z"/>',
  sun: '<path fill="#ffcb58" d="M7 7h10v10H7zM11 1h2v4h-2zm0 18h2v4h-2zM1 11h4v2H1zm18 0h4v2h-4zM4 4h2v2H4zm14 0h2v2h-2zM4 18h2v2H4zm14 0h2v2h-2z"/>',
  lamp: '<path fill="#ffbe58" d="M8 4h8v3h4v13H4V7h4z"/><path fill="#e15839" d="M4 6h16v3H4zm0 11h16v4H4z"/><path fill="#fff5cd" d="M10 10h4v6h-4z"/>',
  play: '<path fill="currentColor" d="M6 3v18l14-9z"/>',
  pause: '<path fill="currentColor" d="M5 4h5v16H5zm9 0h5v16h-5z"/>',
}
const paths: Record<string, string> = {
  snow: 'M12 2v20M4 7l16 10M20 7L4 17M9 4l3 3 3-3M9 20l3-3 3 3M4 11l4-2V5M20 11l-4-2V5M4 13l4 2v4M20 13l-4 2v4',
  wind: 'M2 8h11c5-1 1-8-2-4M3 12h16c5 0 3-8-1-5M4 16h9c5 0 4 7-1 4',
  users: 'M3 20v-3q0-4 6-4t6 4v3M9 4a3 3 0 1 0 .01 0 M16 4a3 3 0 0 1 0 6m1 3q5 0 5 5v2',
  book: 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
  bag: 'M5 21V9l3-4h8l3 4v12zM9 5V2h6v3m-6 9h6v4H9zM2 13v6m20-6v6',
  map: 'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6 3V6',
  hammer: 'M3 21l-1-2L13 8l-3-3 3-3 8 4 1 4-4 4-3-3z',
  moon: 'M20 15A9 9 0 1 1 9 3Q6 17 20 15Z M17 2v6m-3-3h6',
  close: 'M5 5l14 14M5 19 19 5',
  right: 'M8 5l7 7-7 7',
  back: 'M20 12H4l7-7M4 12l7 7',
  audio: 'M2 9h5l5-5v16l-5-5H2zM16 8q4 4 0 8m3-11q7 7 0 14',
  mute: 'M2 9h5l5-5v16l-5-5H2zM16 9l6 6m0-6-6 6',
  save: 'M3 3h14l4 4v14H3zM7 3v6h9V3M8 21v-7h8v7',
  shop: 'M2 10l2-7h16l2 7-3 2-4-2-3 2-4-2-3 2zM5 12v9h14v-9m-9 9v-6h4v6',
  box: 'M2 7l10-5 10 5v10l-10 5-10-5zM2 7l10 5 10-5m-10 5v10M7 5l10 5',
  mail: 'M2 5h20v14H2zM3 6l9 7 9-7',
  rain: 'M6 15H5A4 4 0 0 1 5 7a6 6 0 0 1 12 0 4 4 0 0 1 1 8h-1M9 15l-2 5m7-5-2 5',
  check: 'M3 12l6 6L21 5',
  plus: 'M12 4v16M4 12h16',
  minus: 'M4 12h16',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
  cat: 'M4 8V3l6 4h4l6-4v8q4 10-8 10T4 8M8 12v1m8-1v1m-5 3h2',
  flag: 'M5 22V3l14 2-3 4 3 5-14-2',
}
export function icon(k: string) {
  if (!k) return ''
  const graphic = symbol(k)
  if (graphic) return graphic
  return `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">${pict[k] || `<path d="${paths[k]}" stroke="currentColor" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`}</svg>`
}
export function btn(id: string, label: string, pic = '', cls = '', disabled = false, title = '') {
  return `<button data-a="${id}" class="${cls}" ${disabled ? 'disabled' : ''} ${title ? 'title="' + title + '" aria-label="' + title + '"' : ''}>${icon(pic)}${label}</button>`
}
export const square = (id: string, pic: string, title: string) => btn(id, '', pic, 'square', false, title)
export function box(title: string, pic: string, body: string, close = true, cls = '') {
  return `<div class="overlay"><section class="panel popup ${cls}" role="dialog" aria-label="${title}">
 <div class="head">${icon(pic)}<h2>${title}</h2>${close ? square('close', 'close', '关闭') : ''}</div>
 <div class="content">${body}</div></section></div>`
}
