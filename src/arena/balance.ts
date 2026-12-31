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
  dropWarning: 60,
  dropLife: 1080,
  dropLock: 550,
  eventWarning: 84,
  eventLife: 360,
} as const
// What each weapon does to ice, per hit. Wood takes the weapon's own damage, except from the pickaxe.
export const chip = [10, 5, 7, 68, 78, 10, 115, 32] as const
// How hard each weapon pushes loose crates and hanging platforms, per hit.
export const punch = [1.1, 0.55, 0.95, 6.5, 7.5, 0.9, 2.6, 7] as const
export const TONIC = -1,
  GUARD = -2,
  FEATHER = -3,
  SPARK = -4
export const gifts = [
  { name: 'Tonic', color: '#65ffd1', life: 0, sound: 'coin' },
  { name: 'Tideguard', color: '#60e5ff', life: balance.shieldLife, sound: 'shell' },
  { name: 'Gale Feather', color: '#d5adff', life: balance.featherLife, sound: 'gale' },
  { name: 'Forge Spark', color: '#ffc15d', life: balance.sparkLife, sound: 'spark' },
] as const
export const gift = (code: number) => gifts[-code - 1]
