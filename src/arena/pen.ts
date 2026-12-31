// A tiny vector pen. Each figure is drawn in passes: a wide band in the player's colour, a dark outline, then the fill.
// The same drawing code also gives solid silhouettes, used for the hit flash and for dash echoes.
export type Ctx = CanvasRenderingContext2D
export const INK = '#0b1024'
export const HALO = 0,
  OUTLINE = 1,
  FILL = 2,
  SOLID = 3
// halo is how far the player's colour reaches past the body.
export const pen = { c: null as unknown as Ctx, mode: FILL, color: '#fff', halo: 3 }
type Path = number[]
// Closed shape. With soft on, corners are rounded by passing through the middle of each edge.
function run(p: Path, soft: boolean) {
  const c = pen.c
  c.beginPath()
  if (!soft) {
    c.moveTo(p[0], p[1])
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  } else {
    const n = p.length
    c.moveTo((p[n - 2] + p[0]) / 2, (p[n - 1] + p[1]) / 2)
    for (let i = 0; i < n; i += 2) {
      const j = (i + 2) % n
      c.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[j]) / 2, (p[i + 1] + p[j + 1]) / 2)
    }
  }
  c.closePath()
}
function finish(fill: string) {
  const c = pen.c
  if (pen.mode === FILL) {
    c.fillStyle = fill
    c.fill()
  } else if (pen.mode === SOLID) {
    c.fillStyle = pen.color
    c.fill()
  } else {
    c.lineJoin = 'round'
    c.strokeStyle = pen.mode === HALO ? pen.color : INK
    c.lineWidth = pen.mode === HALO ? 4.4 + pen.halo : 4.4
    c.stroke()
  }
}
export function shape(p: Path, fill: string, soft = false) {
  run(p, soft)
  finish(fill)
}
export function oval(x: number, y: number, rx: number, ry: number, fill: string, turn = 0) {
  pen.c.beginPath()
  pen.c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2)
  finish(fill)
}
export function slab(x: number, y: number, w: number, h: number, r: number, fill: string) {
  pen.c.beginPath()
  pen.c.roundRect(x, y, w, h, r)
  finish(fill)
}
// A limb or a strap: a line with round ends that takes part in every pass.
export function limb(p: Path, width: number, fill: string) {
  const c = pen.c
  c.beginPath()
  c.moveTo(p[0], p[1])
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = pen.mode === FILL ? fill : pen.mode === OUTLINE ? INK : pen.color
  c.lineWidth = width + (pen.mode === HALO ? 4.4 + pen.halo : pen.mode === OUTLINE ? 4.4 : 0)
  c.stroke()
}
// Interior details belong to the fill pass only, so they never thicken the silhouette.
export const inside = () => pen.mode === FILL
export function dab(p: Path, fill: string, soft = false) {
  if (!inside()) return
  run(p, soft)
  pen.c.fillStyle = fill
  pen.c.fill()
}
export function dot(x: number, y: number, rx: number, ry: number, fill: string, turn = 0) {
  if (!inside()) return
  pen.c.beginPath()
  pen.c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2)
  pen.c.fillStyle = fill
  pen.c.fill()
}
export function stroke(p: Path, width: number, color: string, curve = false) {
  if (!inside()) return
  const c = pen.c
  c.beginPath()
  c.moveTo(p[0], p[1])
  if (curve) c.quadraticCurveTo(p[2], p[3], p[4], p[5])
  else for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
