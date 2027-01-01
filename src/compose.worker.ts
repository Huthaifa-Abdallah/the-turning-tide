import { render } from './compose.ts'
import type { Piece } from './tracks.ts'

addEventListener('message', (e: MessageEvent<Piece>) => {
  const v = render(e.data)
  postMessage(v, { transfer: v.map((c) => c.buffer) })
})
