export const weapons = [
  // Damage, cooldown in ticks, reach, speed (zero for melee), capacity, reload, spread in radians, knockback, wind-up
  arm('Pistol', 10, 14, 850, 22, 14, 36, 0, 2, 0, '#fff09b', 'pistol'),
  arm('SMG', 6, 5, 670, 20, 30, 49, 0.12, 1, 0, '#65fff1', 'rapid'),
  arm('Shotgun', 8, 42, 342, 18, 5, 57, 0.35, 1, 0, '#ff9666', 'blast', 8),
  arm('Sniper', 75, 78, 1520, 54, 4, 63, 0, 7, 9, '#ff6782', 'rail'),
  arm('Heavy axe', 60, 45, 100, 0, 0, 0, 1.2, 8, 13, '#ffb451', 'heavy'),
  arm('Burst rifle', 12, 33, 900, 24, 18, 51, 0.028, 2, 0, '#c5a1ff', 'pulse', 1, 3),
  arm('Pickaxe', 50, 36, 104, 0, 0, 0, 0.95, 5, 8, '#a4edff', 'hook'),
  arm('Spear', 38, 28, 165, 0, 0, 0, 0, 4, 6, '#baff8e', 'thrust'),
  arm('RPG', 84, 30, 1500, 15, 1, 84, 0, 12, 0, '#ff8f5a', 'rocket', 1, 1, { mode: 'rocket', reserve: 3, r: 5 }),
  arm('Snake Bow', 24, 32, 1100, 15, 3, 54, 0, 3, 0, '#7be36b', 'bow', 1, 1, { mode: 'snake', reserve: 6, drop: 0.24, r: 4 }),
  arm('Snowball Gun', 16, 15, 760, 17, 6, 48, 0.02, 3, 0, '#d8f4ff', 'snow', 1, 1, { mode: 'snow', reserve: 18, drop: 0.1, r: 6 }),
  arm('Grenade Launcher', 86, 32, 2000, 14.5, 2, 72, 0, 15, 0, '#c8e05a', 'launch', 1, 1, { mode: 'grenade', reserve: 4, drop: 0.38, r: 6 }),
  arm('Minigun', 4, 3, 760, 24, 80, 90, 0.075, 0.7, 0, '#ffd24a', 'mini', 1, 1, { reserve: 0 }),
  // The last two belong to abilities. They never drop.
  arm('Prism Railgun', 38, 42, 2400, 90, 3, 0, 0, 6, 14, '#e6c8ff', 'prism', 1, 1, { mode: 'beam', reserve: 0 }),
  arm('Ricochet Orb', 94, 0, 9000, 13, 0, 0, 0, 12, 0, '#8ff0ff', 'orb', 1, 1, { mode: 'orb', reserve: 0, r: 11 }),
]
export const RPG = 8,
  BOW = 9,
  SNOW = 10,
  LAUNCHER = 11,
  MINI = 12,
  RAIL = 13,
  BALL = 14
export const arsenal = 13 // How many of them a fighter can find.
type Mode = 'shot' | 'melee' | 'rocket' | 'snake' | 'snow' | 'grenade' | 'beam' | 'orb'
// What an explosion does: full damage in its middle, and how far and how hard it reaches.
export const bursts = {
  rocket: { r: 112, core: 84, edge: 12, kick: 12, pop: 10, self: 0.4 },
  grenade: { r: 132, core: 86, edge: 14, kick: 15, pop: 13, self: 0.55 },
  trap: { r: 120, core: 48, edge: 14, kick: 11, pop: 12, self: 1 },
} as const
export const grenade = { fuse: 90, bounce: 0.58, slide: 0.84 }
export const serpent = { life: 300, most: 3, speed: 3.3, bite: 45, slow: 0.25, chill: 75, sense: 300 }
export const snowball = { slow: 0.3, chill: 105 }
export const minigun = { spin: 15, full: 30, walk: 0.8, lift: 1.35 }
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
  sound: 'pistol' | 'rapid' | 'blast' | 'rail' | 'heavy' | 'pulse' | 'hook' | 'thrust' | 'rocket' | 'bow' | 'snow' | 'launch' | 'mini' | 'prism' | 'orb',
  pellets = 1,
  burst = 1,
  more: { mode?: Mode; reserve?: number; drop?: number; r?: number } = {},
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
    reserve: more.reserve ?? (name === 'Pistol' ? -1 : capacity * 4),
    mode: more.mode ?? ((speed ? 'shot' : 'melee') as Mode),
    drop: more.drop ?? 0, // Gravity on what it fires.
    r: more.r ?? 0,
    active: speed ? 0 : name === 'Spear' ? 6 : 10,
  }
}
// Speed the shooter is pushed back with, by weapon. Aim a shotgun at the floor to stretch a jump.
export const push = [0, 0.3, 6.5, 5, 0, 1.1, 0, 0, 5.5, 0.4, 0.6, 3.4, 0.62, 3.4, 0]
export const toss = { speed: 15, range: 660, damage: 15, kick: 5, stun: 16, drop: 0.24 }
export const pools = { all: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], standard: [1, 2, 3, 4, 5], heavy: [8, 9, 10, 11, 12], melee: [4, 6, 7], pistols: [] as number[] }
