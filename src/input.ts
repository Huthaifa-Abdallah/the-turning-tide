export const held=new Set<string>(),taps=new Set<string>()
export function release(){held.clear();taps.clear()}
export function mask(i:number){
 const down=(k:string)=>held.has(k)||taps.has(k)
 const keys=i?['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyK','KeyL','ShiftRight']:['KeyA','KeyD','KeyW','KeyE','KeyF','KeyG','KeyS']
 return keys.reduce((m,k,j)=>m|(down(k)?1<<j:0),!i&&down('Space')?4:0)
}
