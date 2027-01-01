// The names of the composed pieces and which stage plays which. No notes in here: the page loads this, and only the music
// worker loads the rest.
export const pieces = ['courtyard', 'brassworks', 'aqueduct', 'moonspire', 'rift', 'hall', 'bastion', 'abyss', 'glacier', 'executioner', 'volcano', 'lasers', 'gap', 'hourglass', 'tower', 'showdown', 'triumph'] as const
export type Piece = (typeof pieces)[number]
// By number of the stage.
export const scores = pieces.slice(0, 15)
export const RATE = 32000
export const pieceNames: Record<Piece, string> = {
  courtyard: 'Under the Great Bell',
  brassworks: 'Pressure Line',
  aqueduct: 'Water over Stone',
  moonspire: 'Glass Tower',
  rift: 'Split Ground',
  hall: 'Falling Arches',
  bastion: 'Sand and Timber',
  abyss: 'Leaves over the Drop',
  glacier: 'Thin Ice',
  executioner: 'The Engine Wakes',
  volcano: 'Heart of the Mountain',
  lasers: 'Red Grid',
  gap: 'No Floor',
  hourglass: 'Turning Sand',
  tower: 'Above the Clouds',
  showdown: 'Only One Crown',
  triumph: 'The Last One Standing',
}
