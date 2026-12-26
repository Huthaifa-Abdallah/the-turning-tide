import {LEFT,RIGHT,JUMP,USE,DASH,WARD,DROP} from './sim.ts'

// Keyboard, controller and touch all end as the same action bits the simulation reads.
export const held=new Set<string>(),taps=new Set<string>()
export const touch={mask:0}
export function release(){held.clear();taps.clear();touch.mask=0}
export function mask(i:number){
 const down=(k:string)=>held.has(k)||taps.has(k)
 const keys=i?['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyK','KeyL','ShiftRight']:['KeyA','KeyD','KeyW','KeyE','KeyF','KeyG','KeyS']
 return keys.reduce((m,k,j)=>m|(down(k)?1<<j:0),!i&&down('Space')?4:0)
}

// Radial deadzone: nothing inside it, then a ramp from zero at its edge so small pushes stay small.
export function stick(x:number,y:number,dead=.25):[number,number]{
 const size=Math.hypot(x,y)
 if(!(size>dead))return [0,0]
 const scaled=Math.min((size-dead)/(1-dead),1)
 return [x/size*scaled,y/size*scaled]
}
// Buttons by position on the standard layout: 0 south, 1 east, 2 west, 3 north, 4 and 5 shoulders,
// 7 right trigger, 8 back, 9 start, 12 to 15 the d-pad.
export type PadLike={buttons:readonly{pressed:boolean}[],axes:readonly number[]}
const on=(p:PadLike,n:number)=>!!p.buttons[n]?.pressed
export function padMask(p:PadLike){
 const [x]=stick(p.axes[0]||0,p.axes[1]||0)
 return (x<-.3||on(p,14)?LEFT:0)|(x>.3||on(p,15)?RIGHT:0)|(on(p,0)||on(p,12)?JUMP:0)|(on(p,2)||on(p,7)?USE:0)|(on(p,1)?DASH:0)|(on(p,3)?WARD:0)|(on(p,4)||on(p,13)?DROP:0)
}
export type Family='x'|'p'
export const family=(id:string):Family=>/054c|playstation|dualsense|dualshock|^wireless controller/i.test(id)?'p':'x'

export type Device='keys'|'pad'|'touch'
// What each courier's player last used. In single player and online both entries follow the one player.
export const using:Device[]=['keys','keys']
export const families:Family[]=['x','x']
let shared=true,notify=()=>{}
export function watch(changed:()=>void){notify=changed}
export function share(one:boolean){shared=one}
export function used(i:number,d:Device,f?:Family){
 let dirty=false
 for(const k of shared?[0,1]:[i]){
  if(using[k]!==d||(f&&families[k]!==f)){using[k]=d;if(f)families[k]=f;dirty=true}
 }
 if(dirty)notify()
}
export const pads=()=>typeof navigator==='undefined'||!navigator.getGamepads?[]:[...navigator.getGamepads()].filter((p):p is Gamepad=>!!p&&p.connected)
// Controller bits for one courier. The first pad drives Fire and the second Water, unless one player has both couriers.
export function padBits(i:number){
 let bits=0
 pads().forEach((p,k)=>{
  if(!shared&&k!==i)return
  const m=padMask(p)
  if(m&&(shared||k<2))used(shared?0:k,'pad',family(p.id))
  bits|=m
 })
 return bits
}

// Presses that act once: menu moves, confirm, cancel, pause, restart and the single-player switch.
// A held direction repeats after a pause so a list can be walked without tapping.
export type Press='up'|'down'|'left'|'right'|'ok'|'cancel'|'start'|'back'|'switch'
const before=new Map<number,Map<Press,number>>()
export function presses(now:number){
 const out:Press[]=[]
 pads().forEach((p,k)=>{
  const [x,y]=stick(p.axes[0]||0,p.axes[1]||0,.4)
  const now_:Record<Press,boolean>={up:y<-.5||on(p,12),down:y>.5||on(p,13),left:x<-.5||on(p,14),right:x>.5||on(p,15),ok:on(p,0),cancel:on(p,1),start:on(p,9),back:on(p,8),switch:on(p,5)}
  const was=before.get(p.index)??new Map<Press,number>()
  before.set(p.index,was)
  for(const key of Object.keys(now_) as Press[]){
   if(!now_[key]){was.delete(key);continue}
   const since=was.get(key)
   if(since===undefined){was.set(key,now+400);out.push(key);if(shared||k<2)used(shared?0:k,'pad',family(p.id))}
   else if(now>=since&&(key==='up'||key==='down'||key==='left'||key==='right')){was.set(key,now+140);out.push(key)}
  }
 })
 return out
}
