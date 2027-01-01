import { arm, grips } from './gear.ts'
import { clamp } from './move.ts'
import { FILL, OUTLINE, pen, type Ctx } from './pen.ts'

// Small drawing helpers that several pictures share.
export const TAU = Math.PI * 2
export const box = (c: Ctx, x: number, y: number, w: number, h: number, color: string) => {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
export function ring(c: Ctx, x: number, y: number, r: number, color: string, width = 3, start = 0, end = TAU) {
  c.beginPath()
  c.arc(x, y, Math.max(0, r), start, end)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
export function disc(c: Ctx, x: number, y: number, r: number, color: string) {
  c.beginPath()
  c.arc(x, y, Math.max(0, r), 0, TAU)
  c.fillStyle = color
  c.fill()
}
// Soft light, rendered once per colour and then stamped additively.
const halos = new Map<string, HTMLCanvasElement>()
export function shine(c: Ctx, x: number, y: number, r: number, color: string, alpha: number) {
  let im = halos.get(color)
  if (!im) {
    im = document.createElement('canvas')
    im.width = im.height = 128
    const g = im.getContext('2d')!,
      v = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    v.addColorStop(0, color)
    v.addColorStop(0.35, color + '66')
    v.addColorStop(1, color + '00')
    g.fillStyle = v
    g.fillRect(0, 0, 128, 128)
    halos.set(color, im)
  }
  // Light is a hint, not a subject: small, faint, and never enough to hide an outline.
  const was = c.globalAlpha
  r *= 0.72
  c.globalCompositeOperation = 'lighter'
  c.globalAlpha = was * clamp(alpha, 0, 1) * 0.4
  c.drawImage(im, x - r, y - r, r * 2, r * 2)
  c.globalAlpha = was
  c.globalCompositeOperation = 'source-over'
}
// A weapon on its own, outlined like one in a hand.
export function tool(c: Ctx, k: number, size = 1) {
  c.save()
  c.scale(size, size)
  c.translate(-grips[k].length / 2 + 4, 0)
  pen.c = c
  for (const mode of [OUTLINE, FILL]) {
    pen.mode = mode
    arm(k)
  }
  c.restore()
}
