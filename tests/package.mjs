import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { mkdtempDisposableSync, readdirSync, readFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { createHash } from 'node:crypto'
import { resolve, join, dirname, basename } from 'node:path'
import { pathToFileURL } from 'node:url'
import { once } from 'node:events'
import { chromium } from 'playwright'
import WebSocket from 'ws'
const root = resolve('release-v1'),
  zip = join(root, '末日小卖部-万家灯火1.0-Windows联机包.zip')
const offline = join(root, '末日小卖部-万家灯火1.0.html')
for (const line of readFileSync(join(root, 'SHA256.txt'), 'utf8').trim().split(/\r?\n/)) {
  const [hash, file] = line.split('  ')
  assert.equal(
    createHash('sha256')
      .update(readFileSync(join(root, file)))
      .digest('hex'),
    hash,
  )
}
// Extract outside the source tree to prevent Node from using the development dependencies.
const parent = resolve(tmpdir())
const temp = mkdtempDisposableSync(join(parent, 'lastshop-1.0-'))
const dest = temp.path
assert.equal(dirname(dest), parent)
assert.match(basename(dest), /^lastshop-1\.0-[a-zA-Z0-9]{6}$/)
process.once('exit', () => temp.remove())
execFileSync(
  'powershell.exe',
  [
    '-NoProfile',
    '-NonInteractive',
    '-Command',
    `
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::ExtractToDirectory($env:LASTSHOP_ZIP,$env:LASTSHOP_DEST)
`,
  ],
  { windowsHide: true, env: { ...process.env, LASTSHOP_ZIP: zip, LASTSHOP_DEST: dest } },
)
const dir = join(dest, 'LastShop-1.0')
for (const path of [
  'runtime/node.exe',
  'runtime/LICENSE-node.txt',
  'server.cjs',
  '本机开店.cmd',
  '局域网开店.cmd',
  '先读我.txt',
])
  assert(existsSync(join(dir, path)), path)
for (const path of ['.room-data', 'node_modules', 'test-results', '.git', '.env'])
  assert(!existsSync(join(dir, path)), path)
assert.match(readFileSync(join(dir, '局域网开店.cmd'), 'utf8'), /server.cjs --release --lan --open/)
assert.doesNotMatch(readFileSync(join(dir, '本机开店.cmd'), 'utf8'), /--lan/)
// Verify the entire game, including artwork for locations not seen in the opening tour.
const standalone = readFileSync(offline, 'utf8')
const sources = readdirSync('public').filter((name) => name.endsWith('.png'))
assert(sources.length > 0)
const html = readFileSync('dist-release/index.html', 'utf8')
const assets = Array.from(html.matchAll(/\.\/(assets\/[\w.-]+)/g), (m) => m[1])
assert.equal(assets.length, 2)
for (const file of ['index.html', ...assets, ...sources]) {
  const data = readFileSync(join('dist-release', file))
  assert(data.equals(readFileSync(join(dir, 'dist-release', file))), file)
  if (file.endsWith('.png')) {
    assert(data.equals(readFileSync(join('public', file))), file)
    assert(standalone.includes(data.toString('base64')), file)
  } else if (file !== 'index.html') {
    assert(standalone.includes(data.toString().replace(/<\/script/gi, '<\\/script')), file)
  }
}
console.log('Host and offline resources checked:', sources.length, 'images plus script and stylesheet')
let proc, base
async function host() {
  proc = spawn(
    join(dir, 'runtime/node.exe'),
    ['--no-global-search-paths', 'server.cjs', '--release', '--lan', '--verify'],
    { cwd: dir, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] },
  )
  proc.stderr.on('data', (b) => console.error(b.toString()))
  const [out] = await once(proc.stdout, 'data', { signal: AbortSignal.timeout(14000) })
  base = out.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0]
  const home = await fetch(base)
  assert.equal(await home.text(), readFileSync('dist-release/index.html', 'utf8'))
}
const sockets = []
async function stop() {
  for (const ws of sockets.splice(0)) ws.terminate()
  if (proc && proc.exitCode === null) {
    const exit = once(proc, 'exit')
    proc.kill()
    await exit
  }
  proc = undefined
}
function client() {
  const ws = new WebSocket(base.replace('http', 'ws') + '/room', { origin: base })
  sockets.push(ws)
  const queue = []
  ws.on('message', (msg) => queue.push(JSON.parse(msg.toString())))
  const wait = async (fn) => {
    for (let k = 0; k < 600; k++) {
      const i = queue.findIndex(fn)
      if (i >= 0) return queue.splice(i, 1)[0]
      await new Promise((r) => setTimeout(r, 10))
    }
    throw Error('No room update')
  }
  return { wait, send: (m) => ws.send(JSON.stringify(m)), open: once(ws, 'open') }
}
async function cycle(n) {
  const crew = Array.from({ length: 4 }, client)
  await Promise.all(crew.map((c) => c.open))
  const owner = crew[0]
  owner.send({ create: true, path: 1, name: '掌柜' + n })
  const { code } = await owner.wait((m) => m.code)
  const { welcome, state } = await owner.wait((m) => m.welcome)
  assert(state.year)
  await Promise.all(
    crew.slice(1).map(async (c, i) => {
      c.send({ join: code, name: '帮工' + i })
      await c.wait((m) => m.welcome)
    }),
  )
  await owner.wait((m) => m.peers?.length === 4)
  let rev = state.rev
  owner.send({ rev, action: { type: 'openFete', i: 0, at: 1 } })
  let round = (await owner.wait((m) => m.action === 'openFete')).state
  assert.equal(round.carnival.rush.team, 4)
  for (let step = 0; step < 2; step++) {
    for (let i = 0; i < 4; i++) {
      const t = round.carnival.rush.tickets[i]
      crew[i].send({
        rev: round.rev,
        action: { type: 'mix', at: 1, i, j: t.items[t.pos], x: t.id, y: t.version },
      })
    }
    const goal = round.rev + 4
    const results = await Promise.all(crew.map((c) => c.wait((m) => m.state?.rev === goal)))
    round = results[0].state
    for (const m of results) assert.deepEqual(m.state, round)
  }
  assert.equal(round.carnival.rush.served, 3)
  return { code, token: welcome.token, round }
}
const browser = await chromium.launch()
async function launch(target) {
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status())
  })
  if (target.startsWith('file:')) await p.context().setOffline(true)
  await p.goto(target)
  await p.locator('[data-a=new]').click()
  await p.locator('[data-a="startStore:0"]').click()
  await p.locator('[data-a=yearbook]').click()
  await p.locator('.yb-scene').waitFor()
  assert.deepEqual(errors, [])
  await p.close()
}
try {
  await host()
  await launch(base)
  await launch(pathToFileURL(offline).href)
  const rooms = await Promise.all([0, 1, 2, 3].map(cycle))
  assert.equal(new Set(rooms.map((r) => r.code)).size, 4)
  await stop()
  await host()
  for (const { code, token, round } of rooms) {
    const returning = client()
    await returning.open
    returning.send({ join: code, token })
    const m = await returning.wait((m) => m.welcome)
    assert.equal(m.welcome.id, 0)
    assert.deepEqual(m.state, round)
  }
  console.log(
    'Hashes, clean Windows extraction, packaged offline and host UIs, 16 simultaneous clients in 4 rooms, recovery after server restart OK',
  )
} finally {
  await stop()
  await browser.close()
}
