declare module 'zzfx'{
 export const ZZFX:{
  volume:number
  sampleRate:number
  audioContext:AudioContext
  buildSamples(...parameters:(number|undefined)[]):number[]
 }
}
