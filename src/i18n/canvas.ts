import { arabic, translate } from './index.ts'
type Context = CanvasRenderingContext2D
const fonts = new Map<string, string>()
function arabicFont(font: string) {
  let v = fonts.get(font)
  if (!v) {
    const size = Number(font.match(/([\d.]+)px/)?.[1] || 16)
    const weight = Number(font.match(/\b([1-9]00)\b/)?.[1] || 600)
    v = Math.min(800, weight) + ' ' + size + 'px "Tide Arabic",sans-serif'
    fonts.set(font, v)
  }
  return v
}
function paint(
  c: Context,
  method: 'fillText' | 'strokeText' | 'measureText',
  raw: string,
  x = 0,
  y = 0,
  max?: number,
) {
  const value = translate(raw)
  const rtl = /\p{Script=Arabic}/u.test(value)
  const previous = rtl ? c.font : '',
    direction = rtl ? c.direction : 'ltr'
  if (rtl) {
    c.font = arabicFont(previous)
    c.direction = 'rtl'
  }
  const result = method === 'measureText' ? c.measureText(value) : c[method](value, x, y, max)
  if (rtl) {
    c.font = previous
    c.direction = direction
  }
  return result
}
export function fill(c: Context, s: string, x: number, y: number, max?: number) {
  paint(c, 'fillText', s, x, y, max)
}
export function stroke(c: Context, s: string, x: number, y: number, max?: number) {
  paint(c, 'strokeText', s, x, y, max)
}
export function measure(c: Context, s: string) {
  return paint(c, 'measureText', s) as TextMetrics
}
export function banner(s: string) {
  return arabic ? translate(s) : s.toUpperCase().split('').join('\u2009')
}
