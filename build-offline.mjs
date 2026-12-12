import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
const stories = process.argv.includes('--stories')
const release = process.argv.includes('--release')
const carnival = release || process.argv.includes('--carnival')
const guild = carnival || process.argv.includes('--guild')
const voyage = guild || process.argv.includes('--voyage')
const workshop = voyage || process.argv.includes('--workshop')
const express = workshop || process.argv.includes('--express')
const lanes = process.argv.includes('--lanes')
const dir = release
  ? 'dist-release/'
  : carnival
    ? 'dist-carnival/'
    : guild
      ? 'dist-guild/'
      : voyage
        ? 'dist-voyage/'
        : workshop
          ? 'dist-workshop/'
          : express
            ? 'dist-express/'
            : lanes
              ? 'dist-lanes/'
              : stories
                ? 'dist-stories/'
                : 'dist/'
const html = readFileSync(dir + 'index.html', 'utf8')
const js = readFileSync(dir + html.match(/src="([^"]+\.js)"/)[1], 'utf8')
const css = readFileSync(dir + html.match(/href="([^"]+\.css)"/)[1], 'utf8')
const art = Object.fromEntries(
  readdirSync('public')
    .filter(
      (n) =>
        n.endsWith('.png') &&
        (carnival || !['carnival.png', 'fete.png', 'annex.png'].includes(n)) &&
        (guild || !['guild.png', 'shops.png', 'pins.png'].includes(n)) &&
        (voyage || !['ferry.png', 'teaestate.png', 'stardome.png', 'voyage.png'].includes(n)) &&
        (workshop || !['wares.png', 'workshop.png'].includes(n)) &&
        (express || n !== 'express.png') &&
        (express ||
          lanes ||
          !['furnish.png', 'platform.png', 'cistern.png', 'garage.png', 'terrace.png'].includes(n)),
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
  release
    ? '末日小卖部-万家灯火1.0.html'
    : carnival
      ? '末日小卖部-灯火狂欢节试玩.html'
      : guild
        ? '末日小卖部-长街商会试玩.html'
        : voyage
          ? '末日小卖部-四季远行试玩.html'
          : workshop
            ? '末日小卖部-灯火工坊试玩.html'
            : express
              ? '末日小卖部-雪夜专列试玩.html'
              : lanes
                ? '末日小卖部-街巷寻宝试玩.html'
                : stories
                  ? '末日小卖部-人情冷暖试玩.html'
                  : '末日小卖部-单机版.html',
  page,
)
