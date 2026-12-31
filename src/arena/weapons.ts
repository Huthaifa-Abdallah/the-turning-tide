export const weapons = [
  // Damage, cooldown in ticks, reach, speed (zero for melee), capacity, reload, spread in radians, knockback, wind-up
  arm('Pistol', 14, 14, 850, 22, 14, 36, 0, 2, 0, '#fff09b', 'pistol'),
  arm('SMG', 6, 5, 670, 20, 30, 49, 0.12, 1, 0, '#65fff1', 'rapid'),
  arm('Shotgun', 8, 42, 342, 18, 5, 57, 0.35, 1, 0, '#ff9666', 'blast', 8),
  arm('Sniper', 75, 78, 1520, 54, 4, 63, 0, 7, 9, '#ff6782', 'rail'),
  arm('Heavy axe', 60, 45, 100, 0, 0, 0, 1.2, 8, 13, '#ffb451', 'heavy'),
  arm('Burst rifle', 12, 33, 900, 24, 18, 51, 0.028, 2, 0, '#c5a1ff', 'pulse', 1, 3),
  arm('Pickaxe', 50, 36, 104, 0, 0, 0, 0.95, 5, 8, '#a4edff', 'hook'),
  arm('Spear', 38, 28, 165, 0, 0, 0, 0, 4, 6, '#baff8e', 'thrust'),
]
function arm(
  name: string,
  damage: number,
  interval: number,
  range: number,
  speed: number,
  capacity: number,
  reload: number,
  spread: number,
  kick: number,
  wind: number,
  color: string,
  sound: 'pistol' | 'rapid' | 'blast' | 'rail' | 'heavy' | 'pulse' | 'hook' | 'thrust',
  pellets = 1,
  burst = 1,
) {
  return {
    name,
    damage,
    interval,
    range,
    speed,
    capacity,
    reload,
    spread,
    kick,
    wind,
    color,
    sound,
    pellets,
    burst,
    reserve: name === 'Pistol' ? -1 : capacity * 4,
    active: speed ? 0 : name === 'Spear' ? 6 : 10,
  }
}
// Speed the shooter is pushed back with, by weapon. Aim a shotgun at the floor to stretch a jump.
export const push = [0, 0.3, 6.5, 5, 0, 1.1, 0, 0]
export const toss = { speed: 15, range: 660, damage: 15, kick: 5, stun: 16, drop: 0.24 }
export const pools = { standard: [1, 2, 3, 4], all: [1, 2, 3, 4, 5, 6, 7], melee: [4, 6, 7], pistols: [] }
