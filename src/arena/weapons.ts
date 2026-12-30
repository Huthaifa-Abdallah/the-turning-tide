export const weapons = [
  // Damage, cooldown in ticks, reach, speed (zero for melee), capacity, reload, spread in radians, knockback, wind-up
  arm('Pistol', 14, 17, 850, 19, 12, 61, 0, 2, 0, '#fff09b', 'shot'),
  arm('SMG', 6, 5.4, 670, 17, 24, 84, 0.094, 1, 0, '#65fff1', 'shot'),
  arm('Shotgun', 7, 51, 342, 16, 5, 86, 0.35, 1.1, 0, '#ff9666', 'heavy', 7),
  arm('Sniper', 50, 84, 1520, 36, 3, 114, 0, 7, 17, '#ff6782', 'heavy'),
  arm('Heavy axe', 42, 57, 91, 0, 0, 0, 1.12, 8, 14, '#ffb451', 'swing'),
  arm('Burst rifle', 10, 42, 900, 21, 15, 80, 0.028, 2, 0, '#c5a1ff', 'shot', 1, 3),
  arm('Pickaxe', 34, 45, 78, 0, 0, 0, 0.89, 6, 9, '#a4edff', 'swing'),
  arm('Spear', 24, 33, 119, 0, 0, 0, 0.42, 4, 7, '#baff8e', 'swing'),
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
  sound: 'shot' | 'swing' | 'heavy',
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
    reserve: name === 'Pistol' ? -1 : capacity * 2,
    cue: speed ? 'flash' : 'arc',
  }
}
export const pools = { standard: [1, 2, 3, 4], all: [1, 2, 3, 4, 5, 6, 7], melee: [4, 6, 7], pistols: [] }
