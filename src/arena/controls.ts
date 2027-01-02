import { held, taps, mask, owner, pads, padMask, release, spent, stick, used, using } from '../input.ts'
import { ABILITY, DASH, FIRE, TAKE, RELOAD, DROP, FALLBACK, L, R, type Match, type Player } from './model.ts'
import { el } from './lobby.ts'
import { read as thumbs, type Spot } from './aim.ts'

export function controls(
  canvas: HTMLCanvasElement,
  active: () => boolean,
  cycle: () => void,
  world: (at: number[]) => number[],
) {
  let cursor: number[] | null = null,
    shoot = false,
    tap = false,
    cancel = false,
    padCycle = false,
    usingPad = false,
    blocked = true,
    spot: Spot = null // Where the thumbs point, for the reticle.
  // The right mouse button is the courier ability unless the player bound it to something else.
  let power = false
  canvas.addEventListener('contextmenu', (e) => {
    if (active()) e.preventDefault()
  })
  const open = () => active() && !(el('panel') as HTMLDialogElement).open && !document.hidden
  function unpoint() {
    shoot = tap = power = false
    cancel = true
    cursor = null
    document.body.classList.remove('aiming')
  }
  function clear() {
    unpoint()
    blocked = true
    release()
  }
  const pointer = (e: PointerEvent) => {
    // A finger on the picture is not a mouse. Its controls lie above the picture.
    if (!open() || e.pointerType === 'touch') return
    used(0, 'keys')
    const b = canvas.getBoundingClientRect(),
      x = (e.clientX - b.left) * 1280 / b.width,
      y = (e.clientY - b.top) * 720 / b.height
    if (x < 0 || x > 1280 || y < 0 || y > 720) {
      unpoint()
      return
    }
    cursor = [x, y]
    usingPad = false
    document.body.classList.add('aiming')
    if (!(e.buttons & 1)) shoot = false
  }
  canvas.addEventListener('pointermove', pointer)
  canvas.addEventListener('pointerdown', (e) => {
    if (!open()) return
    if (e.pointerType === 'touch') return cycle()
    pointer(e)
    if (!cursor) return
    if (e.button === 0) {
      e.preventDefault()
      shoot = tap = true
      canvas.setPointerCapture(e.pointerId)
      cycle()
    } else if (owner('Mouse' + e.button)) {
      e.preventDefault()
      held.add('Mouse' + e.button)
      taps.add('Mouse' + e.button)
    } else if (e.button === 2) {
      e.preventDefault()
      power = true
    }
  })
  window.addEventListener('pointerup', (e) => {
    if (e.button === 0) shoot = false
  })
  for (const event of ['pointercancel', 'pointerleave'])
    canvas.addEventListener(event, (e) => {
      if (active() && (e as PointerEvent).pointerType !== 'touch') unpoint()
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
    usingPad = false
    if (!owner(e.code) && !['KeyR', 'ShiftLeft', 'KeyU', 'KeyC', 'KeyI'].includes(e.code)) return
    e.preventDefault()
    used(0, 'keys')
    if (!e.repeat) {
      held.add(e.code)
      taps.add(e.code)
    }
  })
  const down = (k: string) => !owner(k) && (held.has(k) || taps.has(k))
  function read(s: Match, p: Player, local: boolean) {
    if (!open()) return { angle: p.angle, bits: cancel ? 512 : 0, far: 300 }
    const second = local && p.slot === 1
    const pad = pads()[0],
      controller = (!local || second) && pad
    let bits = mask(second ? 1 : 0),
      angle = p.angle,
      // How far away the crosshair is. A stick pushed half way aims half as far.
      far = 300
    if (second) {
      bits =
        (bits & 55) |
        (bits & TAKE ? FIRE : 0) |
        (bits & DROP ? TAKE : 0) |
        (bits & 128 ? DROP : 0) |
        (down('KeyU') ? FALLBACK : 0) |
        (down('KeyI') ? ABILITY : 0)
    } else {
      bits = (bits & 127) | (bits & 128 ? FALLBACK : 0) | (down('KeyR') ? RELOAD : 0) | (down('ShiftLeft') ? DASH : 0)
      if (shoot || tap) bits |= FIRE
      if (power || down('KeyC')) bits |= ABILITY
    }
    let manual = false
    if (controller) {
      const m = padMask(controller)
      const [x, y] = stick(controller.axes[2] || 0, controller.axes[3] || 0)
      const fire = controller.buttons[7]?.pressed
      if (m || fire || x || y) usingPad = true
      if (!m && !fire) blocked = false
      if (!blocked)
        bits |=
          (m & ~(TAKE | 128)) |
          (controller.buttons[2]?.pressed ? TAKE : 0) |
          (fire ? FIRE : 0) |
          (controller.buttons[6]?.pressed ? FALLBACK : 0) |
          (controller.buttons[5]?.pressed ? ABILITY : 0)
      if (x || y) {
        angle = Math.atan2(y, x)
        far = 430 * Math.min(1, Math.hypot(x, y))
        manual = true
        if (!second) {
          cursor = null
          document.body.classList.remove('aiming')
        }
      }
    }
    if (using[0] === 'touch' && !(second && pad)) {
      const b = canvas.getBoundingClientRect(),
        t = thumbs(s, p, second ? 1 : 0, (b.width / 1280) * (720 / (b.height || 720)))
      bits |= t.bits
      angle = t.angle
      far = t.far
      if (!second) {
        spot = t.spot
        cursor = null
      }
      manual = true
    } else if (!second) spot = null
    if (!second && cursor) {
      const [x, y] = world(cursor)
      angle = Math.atan2(y - p.y + 22, x - p.x)
      far = Math.round(Math.hypot(y - p.y + 22, x - p.x))
      manual = true
    }
    if (!manual) {
      const sign = bits & L ? -1 : bits & R ? 1 : Math.sign(Math.cos(angle))
      angle = sign < 0 ? Math.PI : 0
      if (second) {
        const target = s.players.find((a) => a.hp && a.id !== p.id && (a.x - p.x) * sign >= 0)
        if (target) {
          angle = Math.atan2(target.y - p.y, target.x - p.x)
          far = Math.round(Math.hypot(target.y - p.y, target.x - p.x))
        }
      }
    }
    if (cancel) bits |= 512
    return { bits, angle, far: Math.min(2000, far) }
  }
  return {
    read,
    clear,
    cursor: () => cursor,
    spot: () => spot,
    controllerActive: () => usingPad && !!pads()[0],
    consume: () => {
      cancel = power = false
      spent()
      tap = false
      const pressed = !!pads()[0]?.buttons[5]?.pressed
      if (!padCycle && pressed) cycle()
      padCycle = pressed
    },
  }
}
