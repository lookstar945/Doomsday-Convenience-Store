import { createServer } from 'node:http'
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
import { Table } from './room.ts'
import { startStreet } from '../src/street.ts'

import { begin } from '../src/lanes.ts'
import { challenge, enable, today } from '../src/express.ts'
import { fresh } from '../src/rules.ts'
import * as W from '../src/workshop.ts'
import * as V from '../src/voyage.ts'
import * as G from '../src/guild.ts'
import * as F from '../src/carnival.ts'
const carnival = process.argv.includes('--carnival')
const guild = carnival || process.argv.includes('--guild')
const voyage = guild || process.argv.includes('--voyage')
const workshop = voyage || process.argv.includes('--workshop')
const express = workshop || process.argv.includes('--express')
const lanes = process.argv.includes('--lanes')
const stories = process.argv.includes('--stories')
const port = carnival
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
  host =
    express || lanes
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
    (carnival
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
  const filename = () => roomDir + '/' + key + '.json'
  const save = () => {
    const path = filename()
    writeFileSync(path + '.tmp', JSON.stringify(table!.room))
    renameSync(path + '.tmp', path)
  }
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
        if (table.handle(ws, msg)) save()
        return
      }
      if (msg.create === true) {
        do {
          key = String(randomInt(100000, 1000000))
        } while (tables.has(key) || existsSync(filename()))
        table = new Table()
        if (express && msg.daily === true) table.room.state = challenge(fresh(today()))
      } else {
        key = String(msg.join)
        if (!/^\d{6}$/.test(key) || !(tables.has(key) || existsSync(filename()))) {
          ws.send(JSON.stringify({ err: '没找到房间，请检查邀请码。', stop: true }))
          return
        }
        table = tables.get(key) ?? new Table(JSON.parse(readFileSync(filename(), 'utf8')))
      }
      if (carnival)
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
      save()
    } catch {
      ws.send(JSON.stringify({ err: '房间异常，检查服务和存档。', stop: true }))
      ws.close()
    }
  })
})
server.listen(port, host, () => console.log('末日小卖部 http://' + host + ':' + port + '/'))
