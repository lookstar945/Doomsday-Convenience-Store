import { apply, fresh, type State } from '../src/rules.ts'
export type Seat = { id: number; name: string; x: number; y: number; token: string }
export type Room = { state: State; seats: Seat[]; updated: number }
export interface Wire {
  send: (s: string) => void
  close: () => void
}
export const starts = [
  [772, 523],
  [650, 576],
  [850, 440],
  [610, 492],
]
export class Table {
  online = new Map<Wire, Seat>()
  constructor(
    public room: Room = {
      state: fresh(crypto.getRandomValues(new Uint32Array(1))[0]),
      seats: [],
      updated: Date.now(),
    },
  ) {}
  send(ws: Wire, data: object) {
    ws.send(JSON.stringify(data))
  }
  broadcast(data: object) {
    const msg = JSON.stringify(data)
    for (const ws of this.online.keys()) ws.send(msg)
  }
  roster() {
    return [...this.online.values()].map(({ id, name, x, y }) => ({ id, name, x, y }))
  }
  enter(ws: Wire, name: string, token: string) {
    let seat = this.room.seats.find((p) => p.token === token)
    if (!seat) {
      const id = starts.findIndex((_, n) => !this.room.seats.some((p) => p.id === n))
      if (id === -1) return this.send(ws, { err: '房间已满，房主可以移除离线玩家。', stop: true })
      const [x, y] = starts[id]
      seat = {
        id,
        x,
        y,
        token: crypto.randomUUID(),
        name:
          String(name)
            .replace(/[^a-zA-Z0-9\u3400-\u9fff]/g, '')
            .slice(0, 7) || '店员' + (id + 1),
      }
      this.room.seats.push(seat)
    }
    for (const [old, p] of this.online)
      if (seat === p) {
        this.send(old, { err: '此席位已在其他页面登录', stop: true })
        this.online.delete(old)
        old.close()
      }
    this.online.set(ws, seat)
    this.room.updated = Date.now()
    this.send(ws, { welcome: { token: seat.token, id: seat.id }, state: this.room.state })
    this.people()
  }
  people() {
    this.broadcast({ peers: this.roster(), seats: this.room.seats.map(({ id, name }) => ({ id, name })) })
  }
  leave(ws: Wire) {
    if (this.online.delete(ws)) this.people()
  }
  handle(ws: Wire, m: any): boolean {
    const p = this.online.get(ws)
    if (!p) return false
    if (m?.move) {
      const { x, y } = m.move
      if (Number.isFinite(x) && Number.isFinite(y) && x >= 330 && x <= 1250 && y >= 320 && y <= 740) {
        p.x = x
        p.y = y
        this.broadcast({ move: { id: p.id, x, y } })
      }
    } else if (m?.remove && p.id === 0 && [1, 2, 3].includes(m.remove)) {
      for (const [conn, seat] of this.online)
        if (seat.id === m.remove) {
          this.send(conn, { err: '房主已移除你的席位', stop: true })
          this.online.delete(conn)
          conn.close()
        }
      this.room.seats = this.room.seats.filter((a) => a.id !== m.remove)
      this.people()
      return true
    } else if (m?.action) {
      if (p.id !== 0 && ['night', 'perk', 'endless', 'fire'].includes(m.action.type)) {
        this.send(ws, { err: '这项操作需由房主决定。' })
        return false
      }
      if (m.rev !== this.room.state.rev) {
        this.send(ws, { state: this.room.state, err: '店里刚有变化，请确认后再操作。' })
        return false
      }
      const next = apply(this.room.state, m.action)
      if (!next) {
        this.send(ws, { err: '当前无法操作' })
        return false
      }
      this.room.state = next
      this.room.updated = Date.now()
      this.broadcast({ state: next, by: p.id, action: m.action.type })
      return true
    }
    return false
  }
}
