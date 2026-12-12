import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { execFile } from 'node:child_process'
import { randomInt } from 'node:crypto'
import {
  existsSync,
  readFileSync,
  writeFileSync,
  renameSync,
  mkdirSync,
  statSync,
  createReadStream,
} from 'node:fs'
import { WebSocketServer } from 'ws'
import { Table, type Room } from './room.ts'
import { startStreet } from '../src/street.ts'

import { begin } from '../src/lanes.ts'
import { challenge, enable, today } from '../src/express.ts'
import { fresh } from '../src/rules.ts'
import * as W from '../src/workshop.ts'
import * as V from '../src/voyage.ts'
import * as G from '../src/guild.ts'
import * as F from '../src/carnival.ts'
import * as Y from '../src/year.ts'
const release = process.argv.includes('--release')
const carnival = release || process.argv.includes('--carnival')
const guild = carnival || process.argv.includes('--guild')
const voyage = guild || process.argv.includes('--voyage')
const workshop = voyage || process.argv.includes('--workshop')
const express = workshop || process.argv.includes('--express')
const lanes = process.argv.includes('--lanes')
const stories = process.argv.includes('--stories')
const verify = release && process.argv.includes('--verify')
const port = verify
    ? 0
    : release
      ? process.argv.includes('--lan')
        ? 4189
        : 4188
      : carnival
        ? process.argv.includes('--lan')
          ? 4187
          : 4186
        : guild
          ? process.argv.includes('--lan')
            ? 4185
            : 4184
          : voyage
            ? process.argv.includes('--lan')
              ? 4183
              : 4182
            : workshop
              ? process.argv.includes('--lan')
                ? 4181
                : 4180
              : express
                ? process.argv.includes('--lan')
                  ? 4179
                  : 4178
                : lanes
                  ? process.argv.includes('--lan')
                    ? 4177
                    : 4176
                  : stories
                    ? 4175
                    : Number(process.env.PORT || 4173),
  host = verify
    ? '127.0.0.1'
    : express || lanes
      ? process.argv.includes('--lan')
        ? '0.0.0.0'
        : '127.0.0.1'
      : stories
        ? '127.0.0.1'
        : process.env.HOST || '127.0.0.1'
const server = createServer((req, res) => {
  let path = (req.url || '/').split('?')[0]
  if (path === '/') path = '/index.html'
  const file =
    (release
      ? 'dist-release'
      : carnival
        ? 'dist-carnival'
        : guild
          ? 'dist-guild'
          : voyage
            ? 'dist-voyage'
            : workshop
              ? 'dist-workshop'
              : express
                ? 'dist-express'
                : lanes
                  ? 'dist-lanes'
                  : stories
                    ? 'dist-stories'
                    : 'dist') + path
  if (
    !/^\/(assets\/)?[a-zA-Z0-9_-]+\.(html|js|css|png)$/.test(path) ||
    !existsSync(file) ||
    !statSync(file).isFile()
  ) {
    res.writeHead(404)
    res.end()
    return
  }
  const types: Record<string, string> = {
    html: 'text/html',
    js: 'application/javascript',
    css: 'text/css',
    png: 'image/png',
  }
  res.setHeader('Content-Type', types[path.split('.').pop()!] + '; charset=utf-8')
  res.setHeader('Cache-Control', 'no-cache')
  createReadStream(file).pipe(res)
})
const roomDir = port === 4173 ? '.room-data' : '.room-data/port-' + port
mkdirSync(roomDir, { recursive: true })
const tables = new Map<string, Table>()
const filename = (key: string) => roomDir + '/' + key + '.json'
function createTable(key: string, room?: Room) {
  const path = filename(key)
  return new Table(room, (next) => {
    writeFileSync(path + '.tmp', JSON.stringify(next))
    renameSync(path + '.tmp', path)
  })
}
const rooms = new WebSocketServer({ server, path: '/room', maxPayload: 2048 })
rooms.on('connection', (ws, req) => {
  const origin = req.headers.origin
  if (
    origin !== 'http://' + req.headers.host &&
    origin !== 'https://' + req.headers.host &&
    !['http://127.0.0.1:5173', 'http://localhost:5173'].includes(origin || '')
  ) {
    ws.close(1008)
    return
  }
  let table: Table | undefined,
    key = '',
    burst = 0,
    time = 0
  const timeout = setTimeout(() => {
    if (!table) ws.close()
  }, 8000)
  ws.on('close', () => {
    clearTimeout(timeout)
    table?.leave(ws)
    if (!table?.online.size && tables.get(key) === table) tables.delete(key)
  })
  ws.on('error', () => ws.close())
  ws.on('message', (buf) => {
    if (Date.now() - time > 1000) {
      time = Date.now()
      burst = 0
    }
    if (++burst > 45) {
      ws.close()
      return
    }
    try {
      const msg = JSON.parse(buf.toString())
      if (table) {
        table.handle(ws, msg)
        return
      }
      if (msg.create === true) {
        do {
          key = String(randomInt(100000, 1000000))
        } while (tables.has(key) || existsSync(filename(key)))
        table = createTable(key)
        if (express && msg.daily === true) table.room.state = challenge(fresh(today()))
      } else {
        key = String(msg.join)
        if (!/^\d{6}$/.test(key) || !(tables.has(key) || existsSync(filename(key)))) {
          ws.send(JSON.stringify({ err: '没找到房间，请检查邀请码。', stop: true }))
          return
        }
        table = tables.get(key) ?? createTable(key, JSON.parse(readFileSync(filename(key), 'utf8')))
      }
      if (release)
        table.room.state = Y.begin(table.room.state, undefined, msg.create === true ? msg.path : undefined)
      else if (carnival)
        table.room.state = F.begin(table.room.state, undefined, msg.create === true ? msg.path : undefined)
      else if (guild) table.room.state = G.begin(table.room.state)
      else if (voyage) table.room.state = V.begin(table.room.state)
      else if (workshop) table.room.state = W.begin(table.room.state)
      else if (express) table.room.state = enable(table.room.state)
      else if (lanes) table.room.state = begin(table.room.state)
      else if (stories) table.room.state = startStreet(table.room.state)
      tables.set(key, table)
      ws.send(JSON.stringify({ code: key }))
      table.enter(ws, msg.name, msg.token)
    } catch {
      ws.send(JSON.stringify({ err: '房间异常，检查服务和存档。', stop: true }))
      ws.close()
    }
  })
})
function launchBrowser(url: string) {
  if (release && !verify && process.platform === 'win32' && process.argv.includes('--open'))
    execFile('explorer.exe', [url], { windowsHide: true }, () => {})
}
server.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code !== 'EADDRINUSE') throw error
  console.error(
    '端口 ' + port + ' 已被使用。若游戏正在运行，请直接在浏览器访问 http://127.0.0.1:' + port + '/',
  )
  process.exitCode = 1
})
server.listen(port, host, () => {
  const address = server.address()
  if (!address || typeof address === 'string') return
  const url = 'http://127.0.0.1:' + address.port + '/'
  console.log('末日小卖部 ' + url)
  if (release && !verify) {
    if (host === '0.0.0.0') {
      console.log(
        '仅在可信的家庭或局域网内使用。队友用浏览器打开同一网络对应的地址，再输入房主的六位邀请码。',
      )
      for (const group of Object.values(networkInterfaces()))
        for (const n of group ?? []) {
          if (!n.internal && n.family === 'IPv4')
            console.log('同网地址　http://' + n.address + ':' + port + '/')
        }
    }
    console.log('请保留此窗口。关闭窗口或按 Ctrl+C 结束服务。')
    launchBrowser(url)
  }
})
