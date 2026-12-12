import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
mkdirSync('test-results', { recursive: true })
const browser = await chromium.launch()
try {
  const p = await browser.newPage({ viewport: { width: 1360, height: 768 } })
  p.on('pageerror', console.error)
  p.on('console', (m) => console.log(m.text().slice(0, 140)))
  const snap = async (n) => {
    await p.waitForTimeout(300)
    await p.screenshot({ path: 'test-results/' + n + '.jpg', quality: 87 })
  }
  const click = async (id) =>
    p
      .locator('#hud [data-a="' + id + '"]')
      .first()
      .or(p.locator('#panels [data-a="' + id + '"]').first())
      .last()
      .click({ timeout: 4000 })
  await p.goto('http://127.0.0.1:4173')
  await p.locator('[data-a="new"]').waitFor()
  await snap('title')
  await click('new')
  await p.waitForTimeout(2900)
  await snap('game')
  await click('deal')
  await snap('sale')
  await click('deal:0')
  await click('map')
  await p.waitForTimeout(2900)
  await snap('map')
  await click('close')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForTimeout(2300)
  await snap('phone')
  await click('stock')
  await snap('goods')
  await click('close')
  await p.setViewportSize({ width: 844, height: 390 })
  await snap('wide')
} finally {
  await browser.close()
}
