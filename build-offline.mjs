import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
const stories = process.argv.includes('--stories')
const lanes = process.argv.includes('--lanes')
const dir = lanes ? 'dist-lanes/' : stories ? 'dist-stories/' : 'dist/'
const html = readFileSync(dir + 'index.html', 'utf8')
const js = readFileSync(dir + html.match(/src="([^"]+\.js)"/)[1], 'utf8')
const css = readFileSync(dir + html.match(/href="([^"]+\.css)"/)[1], 'utf8')
const art = Object.fromEntries(
  readdirSync('public')
    .filter(
      (n) =>
        n.endsWith('.png') &&
        (lanes || !['furnish.png', 'platform.png', 'cistern.png', 'garage.png', 'terrace.png'].includes(n)),
    )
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
writeFileSync(
  lanes
    ? '末日小卖部-街巷寻宝试玩.html'
    : stories
      ? '末日小卖部-人情冷暖试玩.html'
      : '末日小卖部-单机版.html',
  page,
)
