import { using } from '../input.ts'
import { putText } from '../i18n/dom.ts'
import { grip, hideTouch, offer, showTouch, thumb, type Key, type Kit } from '../ui/touch.ts'
import { aimed, within } from './aim.ts'
import { spell } from './balance.ts'
import { powers, stampEmblem } from './emblems.ts'
import { ABILITY, colors, DASH, DROP, FALLBACK, FIRE, JUMP, RELOAD, TAKE, type Match, type Player } from './model.ts'
import { abilities } from './power.ts'
import { RAIL, weapons } from './weapons.ts'

// The buttons. Two players on one screen have half of it each, and no room for a second stick.
const fire: Key = { bit: FIRE, label: 'Fire', icon: 'fire' },
  jump: Key = { bit: JUMP, label: 'Jump', icon: 'jump' },
  dash: Key = { bit: DASH, label: 'Dash', icon: 'dash' },
  ability: Key = { bit: ABILITY, label: 'Ability', icon: 'star' },
  take: Key = { bit: TAKE, label: 'Collect', icon: 'take' },
  rest: Key[] = [
    { bit: RELOAD, label: 'Reload', icon: 'reload' },
    { bit: FALLBACK, label: 'Throw', icon: 'toss' },
  ]
let worn = ''
export function kits(s: Match, mine: Player[]): Kit[] {
  const power = s.rules.abilities ? [ability] : []
  return mine.length > 1
    ? mine.map((p) => ({ color: colors[p.slot], keys: [jump, fire, dash, take, ...power] }))
    : mine.map((p) => ({ color: colors[p.slot], keys: [jump, dash, take, ...rest, ...power], aim: FIRE, up: JUMP, down: DROP, cast: aimed(p.kit) ? ABILITY : undefined }))
}
export function overlay(s: Match, mine: Player[]) {
  if (using[0] !== 'touch' || !mine.length) {
    if (worn) hideTouch()
    worn = ''
    return
  }
  const key = [s.epoch, s.rules.abilities, ...mine.map((p) => p.id + ':' + p.kit)].join()
  if (key !== worn) {
    worn = key
    showTouch(kits(s, mine))
    grip()
    mine.forEach((p, i) => {
      const b = thumb(ABILITY, i)
      if (!b) return
      b.querySelector('svg,canvas')?.remove()
      const face = document.createElement('canvas'),
        c = face.getContext('2d')!
      face.width = face.height = 72
      c.setTransform(1, 0, 0, 1, 36, 36)
      stampEmblem(c, powers[p.kit], 72)
      b.prepend(face)
      b.title = abilities[p.kit].name
      b.style.setProperty('--power', abilities[p.kit].color)
    })
  }
  mine.forEach((p, i) => {
    const w = weapons[p.gun],
      near = within(s, p)
    offer(TAKE, near.ask, '', i)
    if (mine.length < 2) {
      offer(RELOAD, !!w.speed && !p.reload && !!p.reserve && p.ammo < w.capacity)
      offer(FALLBACK, !!p.gun && p.gun !== RAIL)
    }
    const b = thumb(ABILITY, i)
    if (!b) return
    const left = p.spell || p.cool,
      // Rounded, so the page is only written to when the dial has moved.
      full = String(p.spell ? 1 : p.cool ? Math.round((1 - p.cool / spell.cool) * 40) / 40 : 1)
    if (b.dataset.full !== full) {
      b.dataset.full = full
      b.style.setProperty('--full', full)
    }
    b.classList.toggle('wait', !!p.cool && !p.spell)
    b.classList.toggle('lit', !!p.spell)
    putText(b.querySelector('b')!, left ? String(Math.ceil(left / 60)) : 'Ability')
  })
}
export const undress = () => (worn = '')
