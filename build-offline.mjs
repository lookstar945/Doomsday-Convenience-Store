import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
const html = readFileSync('dist/index.html', 'utf8')
const js = readFileSync('dist/' + html.match(/src="([^"]+\.js)"/)[1], 'utf8')
const css = readFileSync('dist/' + html.match(/href="([^"]+\.css)"/)[1], 'utf8')
const art = Object.fromEntries(
  readdirSync('public')
    .filter((n) => n.endsWith('.png'))
    .map((n) => n.slice(0, -4))
    .map((name) => [
      name,
      'data:image/png;base64,' + readFileSync('public/' + name + '.png').toString('base64'),
    ]),
)
const license = readFileSync('THIRD_PARTY_NOTICES.md', 'utf8')
const page = html
  .replace(
    /<script .*?<\/script>/,
    () =>
      `<script>window.SHOP_ART=${JSON.stringify(art)}</script><script type="module">/*${license}*/\n${js.replace(/<\/script/gi, '<\\/script')}</script>`,
  )
  .replace(/<link rel="stylesheet".*?>/, () => '<style>' + css + '</style>')
writeFileSync('末日小卖部-单机版.html', page)
