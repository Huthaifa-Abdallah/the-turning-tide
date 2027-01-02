// Who can be played, and in which clothes. One number names both.
// In the Arena a fighter is champion + 8 × outfit. In the other modes a courier belongs to a side (0 fire, 1 water),
// and the number is place on that side + 4 × outfit. Numbers below 3 (or 6) mean what they meant before outfits existed,
// so saved couriers stay the same.
export const CHAMPIONS = 8,
  OUTFITS = 4,
  LOOKS = CHAMPIONS * OUTFITS
export const people = ['Cinder', 'Vulcan', 'Sol', 'Ripple', 'Marina', 'Glacier', 'Pyra', 'Koi'] as const
export const champOf = (code: number) => code % CHAMPIONS
export const outfitOf = (code: number) => Math.floor(code / CHAMPIONS)
export const sideOf = (code: number) => {
  const i = champOf(code)
  return i < 6 ? +(i > 2) : i - 6
}
export const placeOf = (code: number) => {
  const i = champOf(code)
  return i < 6 ? i % 3 : 3
}
export const codeOf = (side: number, skin: number) => {
  const j = skin % 4
  return (j < 3 ? side * 3 + j : 6 + side) + CHAMPIONS * Math.floor(skin / 4)
}
// The order of the pickers: a whole side together.
export const roster = [0, 1, 2, 6, 3, 4, 5, 7]
// The first one is what they always wear.
export const wardrobes: string[][] = [
  ['Ember Fox', 'Snow Fox', 'Night Lantern', 'Maple Fair'],
  ['Forge Knight', 'Jade General', 'Bone Oni', 'Storm Ronin'],
  ['Sun Mage', 'Moon Mage', 'Harvest', 'Rose Comet'],
  ['Tidal Sprite', 'Lotus Pond', 'Spilled Ink', 'Honey Rain'],
  ['Reef Corsair', 'Coral Raider', 'Ghost Admiral', 'Royal Fleet'],
  ['Frost Princess', 'Rose Quartz', 'Aurora', 'Obsidian'],
  ['Phoenix Dancer', 'Peacock', 'White Crane', 'Nightjar'],
  ['River Angler', 'Golden Scale', 'Moss Hermit', 'Midnight Carp'],
]
