import { apply, fresh, type State } from '../src/rules.ts'
import * as V from '../src/voyage.ts'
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
  // Presence is transient and must not consume a revision or survive a disconnect.
  private away = new Map<Wire, number>()
  constructor(
    public room: Room = {
      state: fresh(crypto.getRandomValues(new Uint32Array(1))[0]),
      seats: [],
      updated: Date.now(),
    },
    private readonly persist?: (next: Room) => void,
  ) {}
  // A client may close the host as soon as it sees an update. Never acknowledge an unsaved turn.
  private commit(state: State, seats = this.room.seats) {
    const next = { state, seats, updated: Date.now() }
    this.persist?.(next)
    this.room = next
  }
  send(ws: Wire, data: object) {
    ws.send(JSON.stringify(data))
  }
  broadcast(data: object) {
    const msg = JSON.stringify(data)
    for (const ws of this.online.keys()) ws.send(msg)
  }
  roster() {
    return [...this.online].map(([ws, { id, name, x, y }]) => ({
      id,
      name,
      x,
      y,
      ...(this.away.has(ws) ? { away: this.away.get(ws) } : {}),
    }))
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
      this.commit(this.room.state, [...this.room.seats, seat])
    } else this.commit(this.room.state)
    for (const [old, p] of this.online)
      if (seat === p) {
        this.send(old, { err: '此席位已在其他页面登录', stop: true })
        this.away.delete(old)
        this.online.delete(old)
        old.close()
      }
    this.online.set(ws, seat)
    this.send(ws, {
      ...(this.room.state.carnival ? { clock: Date.now() } : {}),
      welcome: { token: seat.token, id: seat.id },
      state: this.room.state,
    })
    this.people()
  }
  people() {
    this.broadcast({ peers: this.roster(), seats: this.room.seats.map(({ id, name }) => ({ id, name })) })
  }
  leave(ws: Wire) {
    this.away.delete(ws)
    if (this.online.delete(ws)) this.people()
  }
  handle(ws: Wire, m: any): boolean {
    const p = this.online.get(ws)
    if (!p) return false
    if (this.room.state.lanes && Number.isInteger(m?.away)) {
      const s = this.room.state
      if (m.away === -1) this.away.delete(ws)
      else if (
        m.away >= 0 &&
        (m.away < 4 || V.available(s, m.away)) &&
        s.energy &&
        s.mode === 'open' &&
        !s.visited.includes(m.away) &&
        m.day === s.day
      )
        this.away.set(ws, m.away)
      else return false
      this.people()
      return false
    }
    if (m?.move) {
      const { x, y } = m.move
      if (Number.isFinite(x) && Number.isFinite(y) && x >= 330 && x <= 1250 && y >= 320 && y <= 740) {
        p.x = x
        p.y = y
        this.broadcast({ move: { id: p.id, x, y } })
      }
    } else if (m?.remove && p.id === 0 && [1, 2, 3].includes(m.remove)) {
      const s = structuredClone(this.room.state)
      const letter = s.voyage?.pending
      const handover = letter && letter.actor === m.remove
      if (
        s.lanes &&
        ((s.guild?.votes[m.remove] ?? -1) >= 0 ||
          handover ||
          s.lanes.jobs[m.remove] !== -1 ||
          (s.rail?.votes[m.remove] ?? -1) >= 0)
      ) {
        // A replacement in this seat did not bring the letter back.
        if (handover) letter.actor = 0
        s.lanes.jobs[m.remove] = -1
        if (s.rail) s.rail.votes[m.remove] = -1
        if (s.guild) s.guild.votes[m.remove] = -1
        s.rev++
      }
      const changed = s.rev !== this.room.state.rev
      this.commit(
        s,
        this.room.seats.filter((a) => a.id !== m.remove),
      )
      for (const [conn, seat] of this.online)
        if (seat.id === m.remove) {
          this.send(conn, { err: '房主已移除你的席位', stop: true })
          this.away.delete(conn)
          this.online.delete(conn)
          conn.close()
        }
      if (changed) this.broadcast({ state: s, by: -1, action: 'vacate' })
      this.people()
      return true
    } else if (m?.action) {
      if (
        p.id !== 0 &&
        [
          'night',
          'perk',
          'endless',
          'fire',
          'ride',
          'route',
          'bench',
          'acceptOrder',
          'lightRoad',
          'signal',
          'extend',
          'visitCart',
          'publish',
          'contribute',
          'dispatchAid',
          'chapterPath',
          'findRare',
          'openFete',
          'cashFete',
          'talent',
          'redraw',
          'relight',
          'compete',
          'future',
        ].includes(m.action.type)
      ) {
        this.send(ws, { err: '这项操作需由房主决定。' })
        return false
      }
      // Simultaneous orders on independent counters are safe. The server checks
      // day, ticket id and input version in mix before accepting any ingredient.
      const independent =
        m.action.type === 'mix' &&
        !!this.room.state.carnival?.rush &&
        Number.isSafeInteger(m.rev) &&
        m.rev >= 0 &&
        m.rev < this.room.state.rev
      if (m.rev !== this.room.state.rev && !independent) {
        this.send(ws, { state: this.room.state, err: '店里刚有变化，请确认后再操作。' })
        return false
      }
      const next = apply(this.room.state, m.action, p.id, Date.now(), this.online.size)
      if (!next) {
        this.send(ws, { err: '当前无法操作' })
        return false
      }
      const previous = this.away.size
      const day = this.room.state.day
      this.commit(next)
      for (const [conn, place] of this.away)
        if (
          !next.energy ||
          next.mode !== 'open' ||
          next.day !== day ||
          next.visited.includes(place) ||
          (V.distant(place) && next.voyage?.last === next.day)
        )
          this.away.delete(conn)
      this.broadcast({
        state: next,
        by: p.id,
        action: m.action.type,
        ...(m.action.type === 'openFete' ? { clock: Date.now() } : {}),
      })
      if (previous !== this.away.size) this.people()
      return true
    }
    return false
  }
}
