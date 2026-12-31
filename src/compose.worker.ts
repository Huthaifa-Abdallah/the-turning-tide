import { render, type Piece } from './compose.ts'

addEventListener('message', (e: MessageEvent<Piece>) => {
  const v = render(e.data)
  postMessage(v, { transfer: v.map((c) => c.buffer) })
})
