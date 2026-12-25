export const held=new Set<string>(),taps=new Set<string>()
export function release(){held.clear();taps.clear()}
export function gamepadMask(i:number){
 const pad=typeof navigator!=='undefined'&&navigator.getGamepads?.()[i]
 if(!pad||!pad.connected)return 0
 const pressed=(n:number)=>!!pad.buttons[n]?.pressed
 const x=pad.axes[0]||0
 return (x<-.35||pressed(14)?1:0)|(x>.35||pressed(15)?2:0)|(pressed(0)?4:0)|(pressed(2)?8:0)|(pressed(1)?16:0)|(pressed(3)?32:0)|(pressed(13)?64:0)
}
export function mask(i:number){
 const down=(k:string)=>held.has(k)||taps.has(k)
 const keys=i?['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyK','KeyL','ShiftRight']:['KeyA','KeyD','KeyW','KeyE','KeyF','KeyG','KeyS']
 return keys.reduce((m,k,j)=>m|(down(k)?1<<j:0),(!i&&down('Space')?4:0)|gamepadMask(i))
}
