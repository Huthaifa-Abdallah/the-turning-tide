import { ends } from './combat.ts'
import { colors, type Match } from './model.ts'
import { BALL } from './weapons.ts'
import type { Fx, Show } from './show.ts'

// Short lines for the moments people talk about afterwards. Worked out from the events everybody gets, so every screen
// says the same. One at a time, near the top, and never while the round card is up.
export type Call = { text: string; color: string; at: number; rank: number }
const together = 4000 // Two defeats count as a pair within this many milliseconds.
export function say(h: Show, text: string, color: string, rank: number) {
  const now = h.call
  if (now && h.now - now.at < 900 && now.rank > rank) return
  h.call = { text, color, at: h.now, rank }
}
export function call(h: Show, e: Fx, s: Match, view: number) {
  if (e.type === 'beam' || (e.type === 'bounce' && e.target === BALL)) h.bank = { owner: e.owner, at: h.now, turned: e.type === 'bounce' || e.target > 0 }
  if (e.type === 'box' && e.value === 0) h.trap = h.now
  if (e.type !== 'kill' || e.value < 0) return
  const victim = s.players.find((p) => p.id === e.owner),
    killer = e.target && e.target !== e.owner ? s.players.find((p) => p.id === e.target) : undefined,
    first = !h.fallen++
  if (!victim) return
  if (!killer) {
    if (h.now - h.trap < 250) return say(h, 'THE BOX BITES BACK', '#c9a8ff', 3)
    if (e.how === ends.abyss) return say(h, 'LOST TO THE DEPTHS', '#a99bff', 1)
    if (e.how === ends.fire || e.how === ends.energy) return say(h, 'THE ARENA STRIKES', '#ffb347', 2)
    return
  }
  const col = colors[killer.slot],
    old = h.tally.get(killer.id),
    n = old && h.now - old.at < together ? old.n + 1 : 1
  h.tally.set(killer.id, { n, at: h.now })
  if (n > 1) return say(h, ['', '', 'DOUBLE ELIMINATION', 'TRIPLE ELIMINATION', 'QUADRUPLE ELIMINATION'][Math.min(4, n)], col, 2 + n)
  if (h.bank.turned && h.bank.owner === killer.id && h.now - h.bank.at < 400 && (e.how === ends.energy || e.how === ends.blast)) return say(h, 'RICOCHET', col, 3)
  if (e.how === ends.abyss) return say(h, 'KNOCKED OUT', col, 2)
  if (e.how === ends.fire) return say(h, 'INTO THE FIRE', col, 2)
  if (first && s.players.length > 2) say(h, 'FIRST ELIMINATION', col, 1)
  void view
}
