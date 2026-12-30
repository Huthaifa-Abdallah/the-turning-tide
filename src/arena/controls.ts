import { held, taps, mask, owner, pads, padMask, release, stick } from '../input.ts'
import { DASH, FIRE, TAKE, RELOAD, DROP, FALLBACK, L, R, type Match, type Player } from './model.ts'
import { el } from './lobby.ts'

export function controls(canvas: HTMLCanvasElement, active: () => boolean, cycle: () => void) {
  let cursor: number[] | null = null,
    shoot = false,
    tap = false,
    padCycle = false,
    blocked = true
  const open = () => active() && !(el('panel') as HTMLDialogElement).open && !document.hidden
  function clear() {
    shoot = tap = false
    cursor = null
    blocked = true
    release()
    document.body.classList.remove('aiming')
  }
  const pointer = (e: PointerEvent) => {
    if (!open()) return
    const b = canvas.getBoundingClientRect(),
      x = ((e.clientX - b.left) * 1280) / b.width,
      y = ((e.clientY - b.top) * 720) / b.height
    if (x < 0 || x > 1280 || y < 0 || y > 720) {
      clear()
      return
    }
    cursor = [x, y]
    document.body.classList.add('aiming')
    if (!(e.buttons & 1)) shoot = false
  }
  canvas.addEventListener('pointermove', pointer)
  canvas.addEventListener('pointerdown', (e) => {
    if (!open()) return
    pointer(e)
    if (e.button === 0) {
      e.preventDefault()
      shoot = tap = true
      canvas.setPointerCapture(e.pointerId)
      cycle()
    } else if (owner('Mouse' + e.button)) {
      e.preventDefault()
      held.add('Mouse' + e.button)
      taps.add('Mouse' + e.button)
    }
  })
  window.addEventListener('pointerup', (e) => {
    if (e.button === 0) shoot = false
  })
  for (const event of ['pointercancel', 'pointerleave'])
    canvas.addEventListener(event, () => {
      if (active()) clear()
    })
  canvas.addEventListener('lostpointercapture', () => {
    shoot = false
  })
  window.addEventListener('blur', () => {
    if (active()) clear()
  })
  document.addEventListener('visibilitychange', () => {
    if (active()) clear()
  })
  window.addEventListener('keydown', (e) => {
    if (!open() || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.code === 'Tab') {
      e.preventDefault()
      if (!e.repeat) cycle()
      return
    }
    if (!owner(e.code) && !['KeyR', 'ShiftLeft', 'KeyU'].includes(e.code)) return
    e.preventDefault()
    if (!e.repeat) {
      held.add(e.code)
      taps.add(e.code)
    }
  })
  const down = (k: string) => !owner(k) && (held.has(k) || taps.has(k))
  function read(s: Match, p: Player, local: boolean) {
    if (!open()) return { angle: p.angle, bits: 0 }
    const second = local && p.slot === 1
    const pad = pads()[0],
      controller = (!local || second) && pad
    let bits = mask(second ? 1 : 0),
      angle = p.angle
    if (second) {
      bits =
        (bits & 55) |
        (bits & TAKE ? FIRE : 0) |
        (bits & DROP ? TAKE : 0) |
        (bits & 128 ? DROP : 0) |
        (down('KeyU') ? FALLBACK : 0)
    } else {
      bits = (bits & 127) | (bits & 128 ? FALLBACK : 0) | (down('KeyR') ? RELOAD : 0) | (down('ShiftLeft') ? DASH : 0)
      if (shoot || tap) bits |= FIRE
    }
    let manual = false
    if (controller) {
      const m = padMask(controller)
      const [x, y] = stick(controller.axes[2] || 0, controller.axes[3] || 0)
      const fire = controller.buttons[7]?.pressed
      if (!m && !fire) blocked = false
      if (!blocked)
        bits |=
          (m & ~(TAKE | 128)) |
          (controller.buttons[2]?.pressed ? TAKE : 0) |
          (fire ? FIRE : 0) |
          (controller.buttons[6]?.pressed ? FALLBACK : 0)
      if (x || y) {
        angle = Math.atan2(y, x)
        manual = true
        if (!second) {
          cursor = null
          document.body.classList.remove('aiming')
        }
      }
    }
    if (!second && cursor) {
      angle = Math.atan2(cursor[1] - p.y + 22, cursor[0] - p.x)
      manual = true
    }
    if (!manual) {
      const sign = bits & L ? -1 : bits & R ? 1 : Math.sign(Math.cos(angle))
      angle = sign < 0 ? Math.PI : 0
      if (second) {
        const target = s.players.find((a) => a.hp && a.id !== p.id && (a.x - p.x) * sign >= 0)
        if (target) angle = Math.atan2(target.y - p.y, target.x - p.x)
      }
    }
    return { bits, angle }
  }
  return {
    read,
    clear,
    cursor: () => cursor,
    consume: () => {
      taps.clear()
      tap = false
      const pressed = !!pads()[0]?.buttons[5]?.pressed
      if (!padCycle && pressed) cycle()
      padCycle = pressed
    },
  }
}
