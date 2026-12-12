import { build } from 'esbuild'
import { copyFileSync, readFileSync, mkdirSync, existsSync, writeFileSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'

// Pack an allowlist. Never walk a running host's directory, which can contain private room data.
const root = resolve('release-v1'),
  name = 'LastShop-1.0',
  base = join(root, name)
const output = join(root, '末日小卖部-万家灯火1.0-Windows联机包.zip')
const files = []
const digest = (path) => createHash('sha256').update(readFileSync(path)).digest('hex')
function emit(dest, body) {
  const path = join(base, dest)
  mkdirSync(resolve(path, '..'), { recursive: true })
  writeFileSync(path, body)
  files.push(name + '/' + dest)
}
const text = (dest, body) => emit(dest, body.trim().replace(/\r?\n/g, '\r\n') + '\r\n')
assert(
  process.platform === 'win32' && process.arch === 'x64' && process.version === 'v24.15.0',
  'Run this packaging target with Windows x64 Node v24.15.0.',
)
assert.equal(
  digest(process.execPath),
  '3331e1ffe19874215472217c5e94f5a0c6d8e18c4ac7111d3937aa0ad5e9b4a5',
  'Unexpected runtime, check version and signature before packaging',
)
const license = join(root, 'runtime/LICENSE-node.txt')
if (!existsSync(license)) {
  mkdirSync(join(root, 'runtime'), { recursive: true })
  execFileSync('curl.exe', [
    '--fail',
    '--silent',
    '--show-error',
    '--max-time',
    '35',
    'https://raw.githubusercontent.com/nodejs/node/v24.15.0/LICENSE',
    '--output',
    license,
  ])
}
assert.equal(digest(license), '4573185d56580da2b890ba34a85a409257640f1c5632eade4300137266194d18')
emit('runtime/node.exe', readFileSync(process.execPath))
emit('runtime/LICENSE-node.txt', readFileSync(license))
const host = await build({
  entryPoints: ['server/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'cjs',
  write: false,
  external: ['bufferutil', 'utf-8-validate'],
  legalComments: 'inline',
})
emit('server.cjs', host.outputFiles[0].contents)
const html = readFileSync('dist-release/index.html', 'utf8')
assert(html.includes('dhs1-launcher'))
const assets = Array.from(html.matchAll(/\.\/(assets\/[\w.-]+)/g), (m) => m[1])
assert.equal(assets.length, 2)
for (const file of [
  'index.html',
  ...assets,
  ...readdirSync('dist-release').filter((n) => /^[a-z0-9]+\.png$/i.test(n)),
]) {
  const path = 'dist-release/' + file
  emit(path, readFileSync(path))
}
emit('THIRD_PARTY_NOTICES.md', readFileSync('THIRD_PARTY_NOTICES.md'))
for (const [file, mode] of [
  ['本机开店.cmd', ''],
  ['局域网开店.cmd', '--lan'],
]) {
  text(
    file,
    `@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
title Last Shop 1.0
if not exist "runtime\\node.exe" goto missing
if not exist "dist-release\\index.html" goto missing
"runtime\\node.exe" server.cjs --release ${mode} --open
if errorlevel 1 pause
exit /b
:missing
echo Please extract the entire folder first.
pause`,
  )
}
text(
  '先读我.txt',
  `末日小卖部 · 万家灯火 1.0
Windows x64 房主包

1　先把整个 LastShop-1.0 文件夹解压到自己可写的目录。
2　双击「本机开店.cmd」可在本机浏览器游玩。地址为 http://127.0.0.1:4188/
3　同网合作请由一人双击「局域网开店.cmd」，在好友联机里建房。将窗口显示的同网地址和六位邀请码告诉好友。队友只需浏览器，不需要运行这个包。
4　只在可信的家庭或局域网中使用。房主窗口关闭后所有人掉线。再次运行相同的启动文件，选择好友联机，使用原邀请码重返房间。换设备或清除浏览器数据可能导致席位丢失。
5　单人存档和年鉴存在当前浏览器与当前地址下。合作房间保存在本文件夹下的 .room-data 中。请保留此目录，分享时只发送原始压缩包。

第一次开店推荐「街坊互助」。先做一单，再去屋顶菜园和水塔。按 F 去庆典，按 J 查看来信和共建。点击暂停可查看首日指引。按 Esc 返回。

本包附有 Node.js v24.15.0 Windows x64 运行环境。许可见 runtime/LICENSE-node.txt 及 THIRD_PARTY_NOTICES.md。无需联网下载组件。`,
)
assert(!files.some((file) => file.includes('.room-data')))
// The Windows tar build writes local code-page filenames. Force UTF-8 in both ZIP headers.
execFileSync(
  'powershell.exe',
  [
    '-NoProfile',
    '-NonInteractive',
    '-Command',
    `
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$stream=[IO.File]::Open($env:LASTSHOP_ZIP,[IO.FileMode]::Create)
try {
  $zip=[IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Create,$false,[Text.Encoding]::UTF8)
  try {
    foreach($n in (ConvertFrom-Json $env:LASTSHOP_FILES)){
      [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,(Join-Path (Get-Location) $n),$n,[IO.Compression.CompressionLevel]::Fastest)
    }
  } finally {$zip.Dispose()}
} finally {$stream.Dispose()}
`,
  ],
  {
    cwd: root,
    windowsHide: true,
    env: { ...process.env, LASTSHOP_FILES: JSON.stringify(files), LASTSHOP_ZIP: output },
  },
)
const single = '末日小卖部-万家灯火1.0.html'
copyFileSync(single, join(root, single))
writeFileSync(
  join(root, 'SHA256.txt'),
  [single, '末日小卖部-万家灯火1.0-Windows联机包.zip']
    .map((file) => digest(join(root, file)) + '  ' + file + '\n')
    .join(''),
)
console.log('Release packaged:', output, files.length, 'files')
