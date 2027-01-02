import { LOOKS } from '../cast.ts'
/** All simulation durations are at 60 ticks/second. Distances use the 1280 x 720 play plane. */
export const balance = {
  hp: 150,
  tonic: 30,
  power: 12 * 60,
  shield: 25,
  shieldLife: 360,
  featherLife: 480,
  sparkLife: 420,
  dashGap: 16,
  tap: 6,
  pickStep: 25,
  crate: 70,
  crumble: 60,
  tideDamage: 12,
  eventWarning: 84,
  eventLife: 360,
} as const
// What each weapon does to ice, per hit. Wood takes the weapon's own damage, except from the pickaxe.
export const chip = [10, 5, 7, 68, 78, 10, 115, 32, 0, 6, 5, 0, 7, 90, 0] as const
// How hard each weapon pushes loose crates and hanging platforms, per hit.
export const punch = [1.1, 0.55, 0.95, 6.5, 7.5, 0.9, 2.6, 7, 0, 1, 1.3, 0, 0.7, 6, 0] as const
export const TONIC = -1,
  GUARD = -2,
  FEATHER = -3,
  SPARK = -4
// Falling supplies. Ticks since the round went live.
export const supply = {
  first: 7 * 60, // The first weapon.
  gap: [5 * 60, 8 * 60], // Then one after a random wait in this range.
  gifts: [14 * 60, 20 * 60], // Tonics and bonuses, when the host allows them.
  boxes: [20 * 60, 30 * 60], // Mystery boxes: these two and no more.
  life: 15 * 60, // How long something waits on the ground.
  most: 7, // The oldest goes when there are more.
  fall: 4.2,
  reward: { weapon: 45, heal: 35, trap: 20 },
  heal: 57, // 38% of full health.
  repeat: 0.25, // How likely the last two weapons are, compared with the others.
} as const
// How often each weapon is drawn. Strong ones are rarer.
export const weight = [0, 10, 10, 8, 8, 10, 8, 8, 5, 7, 9, 6, 6]
// Opened from a mystery box.
export const special = [8, 9, 11, 12, 3]
// Abilities, by number. The first seven share one cooldown with the four older ones.
export const SHIELD = 0,
  ORB = 1,
  PHANTOM = 2,
  HOLE = 3,
  FROST = 4,
  OVER = 5,
  PRISM = 6,
  EMBER = 7,
  SLAM = 8,
  BUBBLE = 9,
  HOOK = 10
// What each courier brings along, by look: Cinder, Vulcan, Sol, Ripple, Marina, Glacier, Pyra, Koi, and the same for
// every outfit. The lobby lets anyone pick another.
const own = [OVER, SHIELD, PRISM, HOLE, PHANTOM, FROST, EMBER, HOOK]
export const signature = Array.from({ length: LOOKS }, (_, i) => own[i % own.length])
export const spell = {
  cool: 15 * 60,
  shield: { life: 7 * 60, keep: 0.5, deal: 0.8 }, // Half of every blow is taken away. What its owner hits for is 20% weaker.
  orb: { speed: 13, r: 11, bounces: 3, life: 156, blast: 112, core: 94, edge: 15, kick: 12 },
  phantom: { life: 4 * 60 },
  hole: { life: 5 * 60, form: 16, r: 200, reach: 430, pull: 1, self: 0.35, crush: 45 },
  frost: { life: 5 * 60, hp: 90, w: 132, h: 16, rise: 92, wall: 24, tall: 112 },
  over: { life: 4 * 60, run: 1.45, fire: 1.7, reload: 1.35, melee: 1.4, hurt: 1.1 },
  prism: { life: 7 * 60, shots: 3, mirrors: 4, length: 2400, r: 5 },
} as const
export const gifts = [
  { name: 'Tonic', color: '#65ffd1', life: 0, sound: 'coin' },
  { name: 'Tideguard', color: '#60e5ff', life: balance.shieldLife, sound: 'shell' },
  { name: 'Gale Feather', color: '#d5adff', life: balance.featherLife, sound: 'gale' },
  { name: 'Forge Spark', color: '#ffc15d', life: balance.sparkLife, sound: 'spark' },
] as const
export const gift = (code: number) => gifts[-code - 1]
// Not a gift: nobody knows what is inside.
export const BOX = -5
